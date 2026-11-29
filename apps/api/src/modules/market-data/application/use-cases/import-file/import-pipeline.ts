import type { Cnpj, LocalDate, Result } from '@mf/shared-kernel';
import { ok } from '@mf/shared-kernel';

import type { Company } from '../../../domain/model/company.aggregate.js';
import type { FinancialStatement } from '../../../domain/model/financial-statement.aggregate.js';
import type { TickerListing } from '../../../domain/model/ticker-listing.entity.js';
import { StatementVersionPolicy } from '../../../domain/policies/statement-version.policy.js';
import type {
  FinancialStatementRepository,
  StatementDocumentKey,
} from '../../../domain/repositories/financial-statement.repository.js';
import type { MarketRecordsRepository } from '../../../domain/repositories/market-records.repository.js';
import type { BenchmarkPoint } from '../../../domain/value-objects/benchmark-point.vo.js';
import type { ImportSource } from '../../../domain/value-objects/import-source.vo.js';
import type { Quote } from '../../../domain/value-objects/quote.vo.js';
import type { SectorClassification } from '../../../domain/value-objects/sector-classification.vo.js';
import type { FileParser, ParsedFile } from '../../ports/file-parser.port.js';

/** UPL-03: o que a prévia mostra de um arquivo, sem gravar nada. */
export interface ImportSummary {
  readonly coveredPeriod: { readonly start: LocalDate; readonly end: LocalDate } | undefined;
  readonly companyCount: number | undefined;
  readonly tickerCount: number | undefined;
}

/** Arquivo já lido e validado até o fim: falta só gravar (design: analisar e depois gravar). */
export interface PreparedImport {
  readonly recordCount: number;
  readonly warningCount: number;
  readonly summary: ImportSummary;
  write(): Promise<void>;
}

export interface ImportPipeline {
  readonly parserVersion: string;
  prepare(filePath: string): Promise<Result<PreparedImport>>;
}

export type ImportPipelines = Readonly<Record<ImportSource, ImportPipeline>>;

export interface ImportParsers {
  readonly companies: FileParser<Company>;
  readonly tickers: FileParser<TickerListing>;
  readonly statements: FileParser<FinancialStatement>;
  readonly quotes: FileParser<Quote>;
  readonly ibovespa: FileParser<BenchmarkPoint>;
  readonly cdi: FileParser<BenchmarkPoint>;
  readonly sectors: FileParser<SectorClassification>;
}

export interface ImportRepositories {
  readonly statements: FinancialStatementRepository;
  readonly records: MarketRecordsRepository;
}

interface PipelineSteps<TRecord> {
  readonly summarize: (records: readonly TRecord[]) => ImportSummary;
  readonly write: (records: readonly TRecord[], parsed: ParsedFile<TRecord>) => Promise<void>;
}

function pipelineOf<TRecord>(
  parser: FileParser<TRecord>,
  steps: PipelineSteps<TRecord>,
): ImportPipeline {
  return {
    parserVersion: parser.parserVersion,
    prepare: async (filePath) => {
      const parsed = await parser.parse(filePath);
      if (!parsed.ok) return parsed;
      const { records, warningCount } = parsed.value;
      return ok({
        recordCount: records.length,
        warningCount,
        summary: steps.summarize(records),
        write: () => steps.write(records, parsed.value),
      });
    },
  };
}

function periodOf(dates: readonly LocalDate[]): ImportSummary['coveredPeriod'] {
  const [first, ...others] = dates;
  if (!first) return undefined;
  let start = first;
  let end = first;
  for (const date of others) {
    if (date.isBefore(start)) start = date;
    if (date.isAfter(end)) end = date;
  }
  return { start, end };
}

function distinctCount(values: readonly string[]): number {
  return new Set(values).size;
}

const summaryOf = (summary: Partial<ImportSummary>): ImportSummary => ({
  coveredPeriod: undefined,
  companyCount: undefined,
  tickerCount: undefined,
  ...summary,
});

function summarizeStatements(statements: readonly FinancialStatement[]): ImportSummary {
  return summaryOf({
    coveredPeriod: periodOf(statements.map((statement) => statement.referenceDate)),
    companyCount: distinctCount(statements.map((statement) => statement.cnpj.value)),
  });
}

function summarizeQuotes(quotes: readonly Quote[]): ImportSummary {
  return summaryOf({
    coveredPeriod: periodOf(quotes.map((quote) => quote.sessionDate)),
    tickerCount: distinctCount(quotes.map((quote) => quote.ticker)),
  });
}

function summarizeBenchmark(points: readonly BenchmarkPoint[]): ImportSummary {
  return summaryOf({ coveredPeriod: periodOf(points.map((point) => point.date)) });
}

function documentsOf(statements: readonly FinancialStatement[]): readonly StatementDocumentKey[] {
  const documents = new Map<string, StatementDocumentKey>();
  for (const { cnpj, referenceDate, type } of statements) {
    documents.set([cnpj.value, referenceDate, type].join('|'), { cnpj, referenceDate, type });
  }
  return [...documents.values()];
}

/** STM-04 e STM-05: a versão vigente considera o que está guardado mais o que chegou. */
async function writeStatements(
  repository: FinancialStatementRepository,
  incoming: readonly FinancialStatement[],
): Promise<void> {
  const stored = await repository.findVersionsOfDocuments(documentsOf(incoming));
  await repository.saveAll(StatementVersionPolicy.reconcile(stored, incoming));
}

/** FCA-06: cada empresa do arquivo fica só com o que ele traz; as ausentes não mudam. */
async function replaceTickersOfCompanies(
  repository: MarketRecordsRepository,
  listings: readonly TickerListing[],
  companies: readonly Cnpj[],
): Promise<void> {
  await repository.deleteTickerListingsOf(companies);
  await repository.saveTickerListings(listings);
}

export function createImportPipelines(
  parsers: ImportParsers,
  { statements, records }: ImportRepositories,
): ImportPipelines {
  const statementSteps: PipelineSteps<FinancialStatement> = {
    summarize: summarizeStatements,
    write: (incoming) => writeStatements(statements, incoming),
  };
  const benchmarkSteps: PipelineSteps<BenchmarkPoint> = {
    summarize: summarizeBenchmark,
    write: (points) => records.saveBenchmarkPoints(points),
  };
  return {
    CVM_COMPANIES: pipelineOf(parsers.companies, {
      summarize: (companies) => summaryOf({ companyCount: companies.length }),
      write: (companies) => records.saveCompanies(companies),
    }),
    CVM_TICKERS: pipelineOf(parsers.tickers, {
      summarize: (listings) =>
        summaryOf({
          companyCount: distinctCount(listings.map((listing) => listing.cnpj.value)),
          tickerCount: listings.length,
        }),
      write: (listings, { companiesInFile = [] }) =>
        replaceTickersOfCompanies(records, listings, companiesInFile),
    }),
    CVM_QUARTERLY: pipelineOf(parsers.statements, statementSteps),
    CVM_ANNUAL: pipelineOf(parsers.statements, statementSteps),
    B3_QUOTES: pipelineOf(parsers.quotes, {
      summarize: summarizeQuotes,
      write: (quotes) => records.saveQuotes(quotes),
    }),
    B3_IBOVESPA: pipelineOf(parsers.ibovespa, benchmarkSteps),
    BCB_CDI: pipelineOf(parsers.cdi, benchmarkSteps),
    B3_SECTORS: pipelineOf(parsers.sectors, {
      summarize: (classifications) => summaryOf({ companyCount: classifications.length }),
      write: (classifications) => records.replaceSectorClassifications(classifications),
    }),
  };
}
