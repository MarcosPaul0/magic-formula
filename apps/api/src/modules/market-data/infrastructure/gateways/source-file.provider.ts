import { rm } from 'node:fs/promises';

import { err, type LocalDate, ok, type Result } from '@mf/shared-kernel';

import type {
  DownloadOutcome,
  HttpDownloader,
} from '../../../../shared/infrastructure/http/http-downloader.js';
import type {
  SourceFetch,
  SourceFile,
  SourceFileProvider,
  SourceRequest,
} from '../../application/ports/source-file-provider.port.js';
import type { DownloadValidatorRepository } from '../../domain/repositories/download-validator.repository.js';
import type { CdiRequestWindow } from '../../domain/services/cdi-request.planner.js';
import type { QuoteUpdatePlan } from '../../domain/services/quote-update.planner.js';
import type { ImportSource } from '../../domain/value-objects/import-source.vo.js';

export interface SourceBaseUrls {
  readonly cvm: string;
  readonly b3: string;
  readonly bcb: string;
}

/** DL-10 (RNF-CUS-01): a lista fechada de 02. Só testes passam outra base, com servidor local. */
export const OFFICIAL_SOURCE_BASE_URLS: SourceBaseUrls = {
  cvm: 'https://dados.cvm.gov.br',
  b3: 'https://bvmf.bmfbovespa.com.br',
  bcb: 'https://api.bcb.gov.br',
};

const CDI_FILE_NAME = 'sgs-12-cdi.json';
const STATEMENT_SOURCE = { QUARTERLY: 'CVM_QUARTERLY', ANNUAL: 'CVM_ANNUAL' } as const;
const STATEMENT_FOLDER = { QUARTERLY: 'ITR', ANNUAL: 'DFP' } as const;
const STATEMENT_PREFIX = { QUARTERLY: 'itr', ANNUAL: 'dfp' } as const;

export interface SourceFileProviderDependencies {
  readonly downloader: Pick<HttpDownloader, 'download'>;
  readonly validators: DownloadValidatorRepository;
  readonly baseUrls?: SourceBaseUrls;
}

function toBrazilianParts(date: LocalDate): { day: string; month: string; year: string } {
  const [year = '', month = '', day = ''] = date.toString().split('-');
  return { day, month, year };
}

function cotahistDailyName(date: LocalDate): string {
  const { day, month, year } = toBrazilianParts(date);
  return `COTAHIST_D${day}${month}${year}.ZIP`;
}

function sgsDate(date: LocalDate): string {
  const { day, month, year } = toBrazilianParts(date);
  return `${day}/${month}/${year}`;
}

export class OfficialSourceFileProvider implements SourceFileProvider {
  private readonly baseUrls: SourceBaseUrls;

  constructor(private readonly deps: SourceFileProviderDependencies) {
    this.baseUrls = deps.baseUrls ?? OFFICIAL_SOURCE_BASE_URLS;
  }

  fetch(request: SourceRequest): Promise<Result<SourceFetch>> {
    switch (request.kind) {
      case 'companies':
        return this.fetchCompanies();
      case 'tickers':
        return this.fetchTickers(request.year);
      case 'statements':
        return this.fetchStatements(request.statementType, request.year);
      case 'quotes':
        return this.fetchQuotes(request.plan);
      case 'cdi':
        return this.fetchCdi(request.windows);
    }
  }

  async confirmImported(file: SourceFile): Promise<void> {
    if (!file.receipt) return;
    const { url, etag, lastModified } = file.receipt;
    if (etag === undefined && lastModified === undefined) return;
    await this.deps.validators.save(url, { etag, lastModified });
  }

  private fetchCompanies(): Promise<Result<SourceFetch>> {
    const url = `${this.baseUrls.cvm}/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv`;
    return this.fetchSingle(url, 'CVM_COMPANIES');
  }

  /** Spec: o FCA do ano só aparece depois do início do ano; até lá vale o do ano anterior. */
  private async fetchTickers(year: number): Promise<Result<SourceFetch>> {
    const current = await this.fetchSingle(this.tickersUrl(year), 'CVM_TICKERS');
    if (!current.ok || current.value.kind !== 'not-published') return current;
    return this.fetchSingle(this.tickersUrl(year - 1), 'CVM_TICKERS');
  }

  private tickersUrl(year: number): string {
    return `${this.baseUrls.cvm}/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_${String(year)}.zip`;
  }

  private fetchStatements(
    statementType: keyof typeof STATEMENT_SOURCE,
    year: number,
  ): Promise<Result<SourceFetch>> {
    const folder = STATEMENT_FOLDER[statementType];
    const name = `${STATEMENT_PREFIX[statementType]}_cia_aberta_${String(year)}.zip`;
    const url = `${this.baseUrls.cvm}/dados/CIA_ABERTA/DOC/${folder}/DADOS/${name}`;
    return this.fetchSingle(url, STATEMENT_SOURCE[statementType]);
  }

  private async fetchSingle(url: string, source: ImportSource): Promise<Result<SourceFetch>> {
    const outcome = await this.downloadConditionally(url);
    if (!outcome.ok) return outcome;
    switch (outcome.value.kind) {
      case 'file':
        return ok({ kind: 'files', files: [this.toSourceFile(url, source, outcome.value)] });
      case 'not-modified':
        return ok({ kind: 'not-modified' });
      case 'not-found':
        return ok({ kind: 'not-published' });
    }
  }

  private fetchQuotes(plan: QuoteUpdatePlan): Promise<Result<SourceFetch>> {
    const base = `${this.baseUrls.b3}/InstDados/SerHist`;
    if (plan.kind === 'yearly') {
      return this.fetchSingle(`${base}/COTAHIST_A${String(plan.year)}.ZIP`, 'B3_QUOTES');
    }
    return this.fetchDays(plan.days.map((day) => `${base}/${cotahistDailyName(day)}`));
  }

  /** COT-09: 404 num dia de semana é dia sem pregão, e os dias seguintes continuam. */
  private async fetchDays(urls: readonly string[]): Promise<Result<SourceFetch>> {
    const files: SourceFile[] = [];
    let hasNotModified = false;
    for (const url of urls) {
      const outcome = await this.downloadConditionally(url);
      if (!outcome.ok) {
        await this.discard(files);
        return outcome;
      }
      if (outcome.value.kind === 'file') {
        files.push(this.toSourceFile(url, 'B3_QUOTES', outcome.value));
      }
      hasNotModified ||= outcome.value.kind === 'not-modified';
    }
    if (files.length > 0) return ok({ kind: 'files', files });
    return ok({ kind: hasNotModified ? 'not-modified' : 'no-new-data' });
  }

  /** Sem validadores: cada janela tem URL própria, e o hash do corpo já cobre a repetição. */
  private async fetchCdi(windows: readonly CdiRequestWindow[]): Promise<Result<SourceFetch>> {
    const files: SourceFile[] = [];
    for (const window of windows) {
      const outcome = await this.deps.downloader.download(this.cdiUrl(window), {});
      if (!outcome.ok) {
        await this.discard(files);
        return outcome;
      }
      if (outcome.value.kind === 'file') {
        files.push({
          importSource: 'BCB_CDI',
          filePath: outcome.value.path,
          fileName: CDI_FILE_NAME,
          receipt: undefined,
        });
      }
    }
    return ok(files.length > 0 ? { kind: 'files', files } : { kind: 'no-new-data' });
  }

  private cdiUrl({ start, end }: CdiRequestWindow): string {
    const range = `dataInicial=${sgsDate(start)}&dataFinal=${sgsDate(end)}`;
    return `${this.baseUrls.bcb}/dados/serie/bcdata.sgs.12/dados?formato=json&${range}`;
  }

  private async downloadConditionally(url: string): Promise<Result<DownloadOutcome>> {
    const stored = await this.deps.validators.find(url);
    const result = await this.deps.downloader.download(url, stored ?? {});
    return result.ok ? result : err(result.error);
  }

  private toSourceFile(
    url: string,
    importSource: ImportSource,
    file: Extract<DownloadOutcome, { kind: 'file' }>,
  ): SourceFile {
    return {
      importSource,
      filePath: file.path,
      fileName: file.fileName,
      receipt: { url, etag: file.etag, lastModified: file.lastModified },
    };
  }

  private async discard(files: readonly SourceFile[]): Promise<void> {
    await Promise.all(files.map((file) => rm(file.filePath, { force: true })));
  }
}
