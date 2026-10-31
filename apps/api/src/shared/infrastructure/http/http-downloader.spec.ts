import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import {
  createServer,
  type IncomingHttpHeaders,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { type DownloadOutcome, HttpDownloader } from './http-downloader.js';

type Respond = (response: ServerResponse, requestNumber: number) => void;

interface ReceivedRequest {
  readonly headers: IncomingHttpHeaders;
  readonly path: string | undefined;
}

const plainStatus =
  (status: number): Respond =>
  (response) => {
    response.writeHead(status).end();
  };

const fileBody =
  (body: string | Buffer, headers: Readonly<Record<string, string>> = {}): Respond =>
  (response) => {
    response.writeHead(200, headers).end(body);
  };

/** Relógio virtual: `sleep` avança o tempo e registra a espera, sem esperar de verdade. */
class VirtualTime {
  private currentMillis = 1_000_000;
  readonly sleeps: number[] = [];

  now = (): number => this.currentMillis;

  sleep = (milliseconds: number): Promise<void> => {
    this.sleeps.push(milliseconds);
    this.currentMillis += milliseconds;
    return Promise.resolve();
  };

  advance(milliseconds: number): void {
    this.currentMillis += milliseconds;
  }
}

describe('HttpDownloader', () => {
  let directory: string;
  let server: Server;
  let port: number;
  let requests: ReceivedRequest[];
  let responses: readonly Respond[];
  let time: VirtualTime;
  let downloader: HttpDownloader;

  const url = (path = '/arquivo.zip', host = '127.0.0.1') =>
    `http://${host}:${String(port)}${path}`;

  const downloaderWith = (requestTimeoutMs = 5_000) =>
    new HttpDownloader({
      version: '1.2.3',
      directory,
      requestTimeoutMs,
      now: time.now,
      sleep: time.sleep,
    });

  const expectOutcome = (
    result: Awaited<ReturnType<HttpDownloader['download']>>,
  ): DownloadOutcome => {
    if (!result.ok) throw result.error;
    return result.value;
  };

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mf-download-'));
    requests = [];
    responses = [];
    time = new VirtualTime();
    server = createServer((request, response) => {
      requests.push({ headers: request.headers, path: request.url });
      const respond = responses[requests.length - 1] ?? responses.at(-1) ?? plainStatus(500);
      respond(response, requests.length);
    });
    await new Promise<void>((resolve) => server.listen(0, '0.0.0.0', resolve));
    const address: AddressInfo | string | null = server.address();
    if (address === null || typeof address === 'string') throw new Error('sem porta local');
    port = address.port;
    downloader = downloaderWith();
  });

  afterEach(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });

  describe('saving the file', () => {
    it('writes the body to a file and returns the validators of the response', async () => {
      const body = Buffer.alloc(3_000_000, 'á');
      responses = [
        fileBody(body, { etag: '"v1"', 'last-modified': 'Mon, 26 Oct 2026 10:00:00 GMT' }),
      ];

      const outcome = expectOutcome(await downloader.download(url(), {}));

      expect(outcome.kind).toBe('file');
      if (outcome.kind !== 'file') return;
      expect(outcome.fileName).toBe('arquivo.zip');
      expect(outcome.etag).toBe('"v1"');
      expect(outcome.lastModified).toBe('Mon, 26 Oct 2026 10:00:00 GMT');
      expect((await readFile(outcome.path)).equals(body)).toBe(true);
    });

    it('returns no validators when the server sends none', async () => {
      responses = [fileBody('x')];

      const outcome = expectOutcome(await downloader.download(url(), {}));

      expect(outcome).toMatchObject({ kind: 'file', etag: undefined, lastModified: undefined });
    });

    it('keeps two downloads of the same URL in different files', async () => {
      responses = [fileBody('primeiro'), fileBody('segundo')];

      const first = expectOutcome(await downloader.download(url(), {}));
      const second = expectOutcome(await downloader.download(url(), {}));

      if (first.kind !== 'file' || second.kind !== 'file') throw new Error('esperava arquivos');
      expect(await readFile(first.path, 'utf8')).toBe('primeiro');
      expect(await readFile(second.path, 'utf8')).toBe('segundo');
    });
  });

  describe('DL-03 conditional request', () => {
    it('sends the stored ETag as If-None-Match and Last-Modified as If-Modified-Since', async () => {
      responses = [plainStatus(304)];
      const lastModified = 'Mon, 26 Oct 2026 10:00:00 GMT';

      await downloader.download(url(), { etag: '"v1"', lastModified });

      expect(requests[0]?.headers['if-none-match']).toBe('"v1"');
      expect(requests[0]?.headers['if-modified-since']).toBe(lastModified);
    });

    it('sends neither header on the first download', async () => {
      responses = [fileBody('x')];

      await downloader.download(url(), {});

      expect(requests[0]?.headers['if-none-match']).toBeUndefined();
      expect(requests[0]?.headers['if-modified-since']).toBeUndefined();
    });

    it('sends only the validator it has', async () => {
      responses = [plainStatus(304)];

      await downloader.download(url(), { etag: '"v1"' });

      expect(requests[0]?.headers['if-none-match']).toBe('"v1"');
      expect(requests[0]?.headers['if-modified-since']).toBeUndefined();
    });

    it('returns not-modified on 304, leaving no file', async () => {
      responses = [plainStatus(304)];

      const outcome = expectOutcome(await downloader.download(url(), { etag: '"v1"' }));

      expect(outcome).toEqual({ kind: 'not-modified' });
      expect(await readdir(directory)).toEqual([]);
    });
  });

  describe('DL-05 User-Agent', () => {
    it('identifies the application and version on every request, including retries', async () => {
      responses = [plainStatus(503), fileBody('x')];

      await downloader.download(url(), {});

      expect(requests.map((request) => request.headers['user-agent'])).toEqual([
        'magic-formula/1.2.3',
        'magic-formula/1.2.3',
      ]);
    });
  });

  describe('DL-06 interval per host', () => {
    it('waits 1 second before a second request to the same host', async () => {
      responses = [fileBody('x')];

      await downloader.download(url('/a.zip'), {});
      await downloader.download(url('/b.zip'), {});

      expect(time.sleeps).toEqual([1_000]);
      expect(requests).toHaveLength(2);
    });

    it('waits only what is left of the second', async () => {
      responses = [fileBody('x')];

      await downloader.download(url('/a.zip'), {});
      time.advance(300);
      await downloader.download(url('/b.zip'), {});

      expect(time.sleeps).toEqual([700]);
    });

    it('does not wait when a second has already passed', async () => {
      responses = [fileBody('x')];

      await downloader.download(url('/a.zip'), {});
      time.advance(1_000);
      await downloader.download(url('/b.zip'), {});

      expect(time.sleeps).toEqual([]);
    });

    it('does not wait between different hosts', async () => {
      responses = [fileBody('x')];

      await downloader.download(url('/a.zip', '127.0.0.1'), {});
      await downloader.download(url('/b.zip', 'localhost'), {});

      expect(time.sleeps).toEqual([]);
      expect(requests).toHaveLength(2);
    });

    it('spaces concurrent downloads of the same host, one slot each', async () => {
      responses = [fileBody('x')];

      await Promise.all([
        downloader.download(url('/a.zip'), {}),
        downloader.download(url('/b.zip'), {}),
        downloader.download(url('/c.zip'), {}),
      ]);

      // Cada `sleep` virtual já avança o relógio, então a terceira espera só o que falta da vaga.
      expect(time.sleeps).toEqual([1_000, 1_000]);
    });
  });

  describe('DL-07 retries', () => {
    it.each([500, 502, 503])('retries 3 times with exponential backoff on %i', async (status) => {
      responses = [plainStatus(status)];

      const result = await downloader.download(url(), {});

      expect(requests).toHaveLength(4);
      expect(time.sleeps).toEqual([1_000, 2_000, 4_000]);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('DOWNLOAD_FAILED');
      expect(result.error.message).toContain(String(status));
      expect(result.error.message).toContain(url());
    });

    it('succeeds on the last retry', async () => {
      responses = [plainStatus(500), plainStatus(500), plainStatus(500), fileBody('enfim')];

      const outcome = expectOutcome(await downloader.download(url(), {}));

      expect(requests).toHaveLength(4);
      if (outcome.kind !== 'file') throw new Error('esperava arquivo');
      expect(await readFile(outcome.path, 'utf8')).toBe('enfim');
    });

    it('retries when a request times out', async () => {
      const neverAnswers: Respond = () => undefined;
      responses = [neverAnswers, fileBody('ok')];

      const outcome = expectOutcome(await downloaderWith(50).download(url(), {}));

      expect(requests).toHaveLength(2);
      expect(time.sleeps).toEqual([1_000]);
      expect(outcome.kind).toBe('file');
    });

    it('gives up after the retries when every request times out', async () => {
      const neverAnswers: Respond = () => undefined;
      responses = [neverAnswers];

      const result = await downloaderWith(20).download(url(), {});

      expect(requests).toHaveLength(4);
      expect(result.ok).toBe(false);
    });

    it('retries when the connection drops in the middle of the body, removing the partial file', async () => {
      const dropsMidBody: Respond = (response) => {
        response.writeHead(200, { 'content-length': '1000' });
        response.write('parcial', () => {
          response.destroy();
        });
      };
      responses = [dropsMidBody, fileBody('completo')];

      const outcome = expectOutcome(await downloader.download(url(), {}));

      expect(requests).toHaveLength(2);
      if (outcome.kind !== 'file') throw new Error('esperava arquivo');
      expect(await readFile(outcome.path, 'utf8')).toBe('completo');
      expect(await readdir(directory)).toHaveLength(1);
    });

    it('fails after the retries when nothing listens on the port', async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));

      const result = await downloader.download(url(), {});

      expect(time.sleeps).toEqual([1_000, 2_000, 4_000]);
      expect(result.ok).toBe(false);
      await new Promise<void>((resolve) => server.listen(0, '0.0.0.0', resolve));
    });
  });

  describe('DL-13 redirect that changes the protocol or host', () => {
    const redirectTo =
      (location: string): Respond =>
      (response) => {
        response.writeHead(302, { location }).end();
      };

    it.each([
      ['protocol', () => url('/arquivo.zip').replace('http://', 'https://')],
      ['host', () => url('/fora.zip', 'localhost')],
    ])('fails at once without contacting the target when the %s changes', async (_case, target) => {
      responses = [redirectTo(target()), fileBody('nunca')];

      const result = await downloader.download(url(), {});

      expect(requests).toHaveLength(1);
      expect(result).toMatchObject({ ok: false, error: { code: 'DOWNLOAD_FAILED' } });
      if (result.ok) return;
      expect(result.error.message).toContain('outro servidor');
    });
  });

  describe('DL-10 redirects', () => {
    const redirectTo =
      (location: string): Respond =>
      (response) => {
        response.writeHead(302, { location }).end();
      };

    it('refuses a redirect to another host without contacting it', async () => {
      responses = [redirectTo(url('/fora.zip', 'localhost')), fileBody('nunca')];

      const result = await downloader.download(url(), {});

      expect(requests).toHaveLength(1);
      expect(result).toMatchObject({ ok: false, error: { code: 'DOWNLOAD_FAILED' } });
      if (result.ok) return;
      expect(result.error.message).toContain('outro servidor');
      expect(await readdir(directory)).toEqual([]);
    });

    it('follows a redirect within the same host, waiting the interval between requests', async () => {
      responses = [redirectTo('/novo.zip'), fileBody('conteúdo')];

      const outcome = expectOutcome(await downloader.download(url(), {}));

      expect(requests.map((request) => request.path)).toEqual(['/arquivo.zip', '/novo.zip']);
      expect(outcome).toMatchObject({ kind: 'file', fileName: 'arquivo.zip' });
      expect(time.sleeps).toEqual([1_000]);
    });

    it('gives up on an endless redirect within the host', async () => {
      responses = [redirectTo('/arquivo.zip')];

      const result = await downloader.download(url(), {});

      expect(result.ok).toBe(false);
      expect(requests).toHaveLength(6);
    });
  });

  describe('DL-08 client errors', () => {
    it.each([400, 401, 403, 410, 429])('fails on %i without retrying', async (status) => {
      responses = [plainStatus(status)];

      const result = await downloader.download(url(), {});

      expect(requests).toHaveLength(1);
      expect(time.sleeps).toEqual([]);
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.code).toBe('DOWNLOAD_FAILED');
      expect(result.error.message).toContain(String(status));
      expect(await readdir(directory)).toEqual([]);
    });

    it('returns not-found on 404 without retrying, so the caller decides if it tolerates it', async () => {
      responses = [plainStatus(404)];

      const outcome = expectOutcome(await downloader.download(url(), {}));

      expect(outcome).toEqual({ kind: 'not-found' });
      expect(requests).toHaveLength(1);
      expect(await readdir(directory)).toEqual([]);
    });
  });
});
