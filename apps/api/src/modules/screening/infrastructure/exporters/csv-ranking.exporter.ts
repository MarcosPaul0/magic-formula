import { LEGAL_DISCLAIMER } from '@mf/contracts';
import { Decimal } from '@mf/shared-kernel';

import {
  CSV_CONTENT_TYPE,
  csvDate,
  csvDecimal,
  encodeCsv,
} from '../../../../shared/infrastructure/files/csv-writer.js';
import type { RankingExportContent } from '../../application/ports/ranking-exporter.port.js';
import type {
  RankedCompanyReadModel,
  RankingSnapshotReadModel,
} from '../../application/read-models/ranking-snapshot.read-model.js';
import { type ExportCellType, RANKING_EXPORT_COLUMNS } from './ranking-export.columns.js';

const MONEY_PLACES = 2;
const PERCENT_PLACES = 2;
const ONE_HUNDRED = Decimal.fromInteger(100);

function storedDecimal(value: string): Decimal {
  const decimal = Decimal.fromString(value);
  if (!decimal.ok) throw decimal.error;
  return decimal.value;
}

// EXP-04: decimal com vírgula e data `DD/MM/AAAA`, pelo `csv-writer`.
const FORMATTERS: Readonly<Record<ExportCellType, (value: string) => string>> = {
  integer: (value) => value,
  text: (value) => value,
  money: (value) => csvDecimal(storedDecimal(value), MONEY_PLACES),
  // EXP-04: a fração 0,1667 vira o número 16,67.
  percent: (value) => csvDecimal(storedDecimal(value).times(ONE_HUNDRED), PERCENT_PLACES),
  date: csvDate,
};

function companyFields(company: RankedCompanyReadModel): readonly string[] {
  return RANKING_EXPORT_COLUMNS.map(({ type, valueOf }) => {
    const value = valueOf(company);
    return value === undefined ? '' : FORMATTERS[type](value);
  });
}

/** RF-EXP-01: CSV que abre certo no Excel em pt-BR (EXP-04), com o aviso legal na 1ª linha. */
export class CsvRankingExporter {
  export(snapshot: RankingSnapshotReadModel): Promise<RankingExportContent> {
    // EXP-07: na ordem da posição final, mesmo que a leitura venha em outra ordem.
    const companies = [...snapshot.companies].sort(
      (left, right) => left.finalPosition - right.finalPosition,
    );
    return Promise.resolve({
      contentType: CSV_CONTENT_TYPE,
      content: encodeCsv([
        [LEGAL_DISCLAIMER],
        RANKING_EXPORT_COLUMNS.map(({ header }) => header),
        ...companies.map(companyFields),
      ]),
    });
  }
}
