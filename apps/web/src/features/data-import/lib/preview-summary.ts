import type { UploadPreviewResponse } from '@mf/contracts';

import { formatDate, formatInteger } from '@/lib/format';

function counted(count: number, singular: string, plural: string): string {
  return `${formatInteger(count)} ${count === 1 ? singular : plural}`;
}

/** UPL-03: o que a linha de prévia mostra; os números vêm da API. */
export function previewSummary(preview: UploadPreviewResponse): readonly string[] {
  const { coveredPeriod, companyCount, tickerCount, recordCount, warningCount } = preview;
  return [
    coveredPeriod && `${formatDate(coveredPeriod.start)} a ${formatDate(coveredPeriod.end)}`,
    companyCount !== null && counted(companyCount, 'empresa', 'empresas'),
    tickerCount !== null && counted(tickerCount, 'ticker', 'tickers'),
    counted(recordCount, 'registro', 'registros'),
    warningCount > 0
      ? counted(warningCount, 'alerta de validação', 'alertas de validação')
      : 'Nenhum alerta de validação',
  ].filter((part): part is string => typeof part === 'string');
}
