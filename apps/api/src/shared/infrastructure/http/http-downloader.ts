import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { setTimeout as sleepTimer } from 'node:timers/promises';

import { err, ok, type Result } from '@mf/shared-kernel';

import { DownloadFailedError } from './download-failed.error.js';

/** DL-06 (RNF-LEG-03). */
const MIN_INTERVAL_PER_HOST_MS = 1_000;
/** DL-07 (RNF-CON-04): 1 tentativa inicial + 3 retentativas. */
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10 * 60 * 1000;
const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES: readonly number[] = [301, 302, 303, 307, 308];

export interface DownloadValidators {
  readonly etag?: string | undefined;
  readonly lastModified?: string | undefined;
}

export type DownloadOutcome =
  | {
      readonly kind: 'file';
      readonly path: string;
      readonly fileName: string;
      readonly etag: string | undefined;
      readonly lastModified: string | undefined;
    }
  | { readonly kind: 'not-modified' }
  | { readonly kind: 'not-found' };

export interface HttpDownloaderOptions {
  readonly version: string;
  /** Onde os arquivos baixados ficam até quem chamou movê-los. */
  readonly directory: string;
  readonly requestTimeoutMs?: number;
  readonly now?: () => number;
  readonly sleep?: (milliseconds: number) => Promise<void>;
}

type AttemptResult =
  | { readonly kind: 'done'; readonly result: Result<DownloadOutcome, DownloadFailedError> }
  | { readonly kind: 'retry'; readonly reason: string };

/** Download condicional para arquivo: o corpo nunca fica inteiro na memória. */
export class HttpDownloader {
  private readonly nextSlotByHost = new Map<string, number>();
  private readonly requestTimeoutMs: number;
  private readonly now: () => number;
  private readonly sleep: (milliseconds: number) => Promise<void>;

  constructor(private readonly options: HttpDownloaderOptions) {
    this.requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((milliseconds) => sleepTimer(milliseconds));
  }

  /** Um 404 volta como `not-found`: cabe a quem chamou tolerar ou não (COT-09, ano do FCA). */
  async download(
    url: string,
    validators: DownloadValidators,
  ): Promise<Result<DownloadOutcome, DownloadFailedError>> {
    let lastReason = '';
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      if (attempt > 0) await this.sleep(RETRY_BASE_DELAY_MS * 2 ** (attempt - 1));
      await this.waitForHostSlot(new URL(url).host);
      const outcome = await this.attempt(url, validators);
      if (outcome.kind === 'done') return outcome.result;
      lastReason = outcome.reason;
    }
    return err(new DownloadFailedError(url, lastReason));
  }

  /** Reserva a vaga antes de esperar, para downloads simultâneos não caírem no mesmo instante. */
  private async waitForHostSlot(host: string): Promise<void> {
    const now = this.now();
    const slot = Math.max(now, this.nextSlotByHost.get(host) ?? now);
    this.nextSlotByHost.set(host, slot + MIN_INTERVAL_PER_HOST_MS);
    if (slot > now) await this.sleep(slot - now);
  }

  private async attempt(url: string, validators: DownloadValidators): Promise<AttemptResult> {
    try {
      return await this.followRedirectsWithinOrigin(url, validators);
    } catch (error) {
      return { kind: 'retry', reason: error instanceof Error ? error.message : String(error) };
    }
  }

  /**
   * DL-10 e DL-13: o `fetch` seguiria o redirect sozinho, contatando um host fora da lista fechada
   * ou lendo sem criptografia um dado pedido em https.
   */
  private async followRedirectsWithinOrigin(
    url: string,
    validators: DownloadValidators,
  ): Promise<AttemptResult> {
    const { host, origin } = new URL(url);
    let current = url;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      if (hop > 0) await this.waitForHostSlot(host);
      const response = await fetch(current, {
        headers: this.requestHeaders(validators),
        redirect: 'manual',
        signal: AbortSignal.timeout(this.requestTimeoutMs),
      });
      if (!REDIRECT_STATUSES.includes(response.status)) return this.handleResponse(url, response);
      await response.body?.cancel();
      const target = new URL(response.headers.get('location') ?? '', current);
      if (target.origin !== origin) {
        const reason = `a fonte redirecionou para outro servidor (${target.origin})`;
        return { kind: 'done', result: err(new DownloadFailedError(url, reason)) };
      }
      current = target.href;
    }
    const reason = 'a fonte redirecionou vezes demais';
    return { kind: 'done', result: err(new DownloadFailedError(url, reason)) };
  }

  private requestHeaders(validators: DownloadValidators): Record<string, string> {
    return {
      'User-Agent': `magic-formula/${this.options.version}`,
      ...(validators.etag === undefined ? {} : { 'If-None-Match': validators.etag }),
      ...(validators.lastModified === undefined
        ? {}
        : { 'If-Modified-Since': validators.lastModified }),
    };
  }

  private async handleResponse(url: string, response: Response): Promise<AttemptResult> {
    if (response.ok && response.body) return this.saveBody(url, response, response.body);
    await response.body?.cancel();
    if (response.status === 304) return { kind: 'done', result: ok({ kind: 'not-modified' }) };
    if (response.status === 404) return { kind: 'done', result: ok({ kind: 'not-found' }) };
    const reason = `a fonte respondeu HTTP ${String(response.status)}`;
    if (response.status >= 500) return { kind: 'retry', reason };
    return { kind: 'done', result: err(new DownloadFailedError(url, reason)) };
  }

  private async saveBody(
    url: string,
    response: Response,
    body: NonNullable<Response['body']>,
  ): Promise<AttemptResult> {
    await mkdir(this.options.directory, { recursive: true });
    const fileName = basename(new URL(url).pathname);
    const path = join(this.options.directory, `${randomUUID()}-${fileName}`);
    try {
      await pipeline(body, createWriteStream(path));
    } catch (error) {
      await rm(path, { force: true });
      throw error;
    }
    const etag = response.headers.get('etag') ?? undefined;
    const lastModified = response.headers.get('last-modified') ?? undefined;
    return { kind: 'done', result: ok({ kind: 'file', path, fileName, etag, lastModified }) };
  }
}
