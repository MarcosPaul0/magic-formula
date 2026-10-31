import { createReadStream } from 'node:fs';
import { basename } from 'node:path';

import { Cnpj, ok, type Result } from '@mf/shared-kernel';

import type { FileParser, ParsedFile } from '../../../application/ports/file-parser.port.js';
import { Company } from '../../../domain/model/company.aggregate.js';
import { type CsvRow, forEachCsvRow } from './cvm-csv.reader.js';

/** O cadastro repete o CNPJ por mercado; a linha de bolsa vence as demais (UNI-22, AD-009). */
const STOCK_EXCHANGE_MARKET = 'BOLSA';
const ACTIVE_STATUS = 'ATIVO';

const REQUIRED_COLUMNS = [
  'CNPJ_CIA',
  'DENOM_SOCIAL',
  'DENOM_COMERC',
  'SIT',
  'CD_CVM',
  'SETOR_ATIV',
  'TP_MERC',
  'SIT_EMISSOR',
] as const;

function emptyToUndefined(value: string): string | undefined {
  return value === '' ? undefined : value;
}

function toCompany(row: CsvRow): Company | undefined {
  const cnpj = Cnpj.create(row('CNPJ_CIA'));
  if (!cnpj.ok) return undefined;
  const company = Company.create({
    cnpj: cnpj.value,
    cvmCode: row('CD_CVM'),
    legalName: row('DENOM_SOCIAL'),
    tradeName: emptyToUndefined(row('DENOM_COMERC')),
    sector: emptyToUndefined(row('SETOR_ATIV')),
    status: row('SIT'),
    issuerStatus: emptyToUndefined(row('SIT_EMISSOR')),
    market: emptyToUndefined(row('TP_MERC')),
  });
  return company.ok ? company.value : undefined;
}

/** RF-ING-02: lê `cad_cia_aberta.csv`. Uma linha ruim conta como alerta e não perde o arquivo. */
export class CvmCompanyParser implements FileParser<Company> {
  readonly parserVersion = 'cvm-company@2';

  async parse(filePath: string): Promise<Result<ParsedFile<Company>>> {
    const companies = new Map<string, Company>();
    let warningCount = 0;
    const result = await forEachCsvRow(
      {
        stream: createReadStream(filePath),
        fileName: basename(filePath),
        requiredColumns: REQUIRED_COLUMNS,
      },
      (row) => {
        const isStockExchangeLine = row('TP_MERC') === STOCK_EXCHANGE_MARKET;
        if (!isStockExchangeLine && row('SIT') !== ACTIVE_STATUS) return ok(undefined);
        const company = toCompany(row);
        if (!company) warningCount += 1;
        else if (isStockExchangeLine || !companies.has(company.id)) {
          companies.set(company.id, company);
        }
        return ok(undefined);
      },
    );
    if (!result.ok) return result;
    return ok({ records: [...companies.values()], warningCount });
  }
}
