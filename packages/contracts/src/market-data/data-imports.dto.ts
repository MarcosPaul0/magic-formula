import { z } from 'zod';

/** Tipo de dado de uma importação (REG-01). */
export const ImportSourceSchema = z.enum([
  'CVM_COMPANIES',
  'CVM_TICKERS',
  'CVM_QUARTERLY',
  'CVM_ANNUAL',
  'B3_QUOTES',
  'B3_IBOVESPA',
  'B3_SECTORS',
  'BCB_CDI',
]);

const LocalDateStringSchema = z.iso.date();
const TimestampStringSchema = z.iso.datetime();

/** DL-01: resposta 202 de `POST updates` e de `POST uploads/confirmations`. */
export const ImportRunStartedResponseSchema = z.object({ runId: z.string().min(1) });

/** DL-09 e REG-08: andamento por fonte; a mensagem pode citar o passo a passo de upload. */
export const ImportRunSourceSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  result: z.enum(['PENDING', 'RUNNING', 'SUCCEEDED', 'NOT_MODIFIED', 'SKIPPED', 'FAILED']),
  message: z.string().nullable(),
});

export const ImportRunResponseSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['RUNNING', 'SUCCEEDED', 'FAILED']),
  startedAt: TimestampStringSchema,
  finishedAt: TimestampStringSchema.nullable(),
  sources: z.array(ImportRunSourceSchema),
});

/** UPL-03: contagem nula quando não se aplica ao tipo do arquivo. */
export const UploadPreviewResponseSchema = z.object({
  previewId: z.string().min(1),
  fileName: z.string().min(1),
  detectedType: ImportSourceSchema,
  coveredPeriod: z.object({ start: LocalDateStringSchema, end: LocalDateStringSchema }).nullable(),
  companyCount: z.number().int().nonnegative().nullable(),
  tickerCount: z.number().int().nonnegative().nullable(),
  recordCount: z.number().int().nonnegative(),
  warningCount: z.number().int().nonnegative(),
});

/** UPL-04. */
export const ConfirmUploadsRequestSchema = z.object({
  previewIds: z.array(z.string().min(1)).min(1),
});

/** REG-02 a REG-05: a tela só formata as datas e escolhe o texto pelos booleanos. */
export const DataStatusResponseSchema = z.object({
  isEmpty: z.boolean(),
  lastSession: LocalDateStringSchema.nullable(),
  lastStatementReceivedAt: LocalDateStringSchema.nullable(),
  lastCadastreImportDate: LocalDateStringSchema.nullable(),
  isQuotesStale: z.boolean(),
  isStatementsStale: z.boolean(),
});

/** REG-01. */
export const DataImportHistoryItemSchema = z.object({
  id: z.string().min(1),
  source: ImportSourceSchema,
  fileName: z.string().min(1),
  sha256: z.string().min(1),
  importedAt: TimestampStringSchema,
  recordCount: z.number().int().nonnegative(),
  parserVersion: z.string(),
  result: z.enum(['RUNNING', 'SUCCEEDED', 'FAILED', 'SKIPPED']),
  errorMessage: z.string().nullable(),
});

/** REG-10. */
export const DataImportHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
});

export const DataImportHistoryResponseSchema = z.object({
  items: z.array(DataImportHistoryItemSchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export type ImportSourceDto = z.infer<typeof ImportSourceSchema>;
export type ImportRunStartedResponse = z.infer<typeof ImportRunStartedResponseSchema>;
export type ImportRunSourceDto = z.infer<typeof ImportRunSourceSchema>;
export type ImportRunResponse = z.infer<typeof ImportRunResponseSchema>;
export type UploadPreviewResponse = z.infer<typeof UploadPreviewResponseSchema>;
export type ConfirmUploadsRequest = z.infer<typeof ConfirmUploadsRequestSchema>;
export type DataStatusResponse = z.infer<typeof DataStatusResponseSchema>;
export type DataImportHistoryItem = z.infer<typeof DataImportHistoryItemSchema>;
export type DataImportHistoryResponse = z.infer<typeof DataImportHistoryResponseSchema>;
