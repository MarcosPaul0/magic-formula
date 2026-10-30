import { afterEach, describe, expect, it } from 'vitest';

import {
  aBalanceRow,
  aDreRow,
  anIndexRow,
  aSharesRow,
  buildCvmStatementZip,
  type CvmStatementZipOptions,
} from '../../../../../../test/builders/cvm-statement-zip.builder.js';
import { fixturePath } from '../../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import type { FinancialStatement } from '../../../domain/model/financial-statement.aggregate.js';
import type { StatementLine } from '../../../domain/value-objects/statement-line.vo.js';
import { CvmStatementParser } from './cvm-statement.parser.js';

const WEG = '84429695000111';
const VIVARA = '33839910000111';
const BNDESPAR = '00383281000109';
const RETAINED_CODES = new Set([
  '3.05',
  '3.11',
  '3.11.01',
  '1',
  '1.01',
  '1.01.01',
  '1.01.02',
  '1.02.03',
  '1.02.04',
  '2.01',
  '2.01.04',
  '2.02.01',
  '2.03',
  '2.03.09',
]);

async function parseFixture(name: string): Promise<readonly FinancialStatement[]> {
  const result = await new CvmStatementParser().parse(fixturePath(`cvm/${name}`));
  if (!result.ok) throw result.error;
  return result.value.records;
}

async function parseBuilt(options: CvmStatementZipOptions, name = 'itr_cia_aberta_2026.zip') {
  const path = await writeTempFile(name, buildCvmStatementZip(options));
  return new CvmStatementParser().parse(path);
}

async function parseBuiltLines(options: CvmStatementZipOptions): Promise<readonly StatementLine[]> {
  const result = await parseBuilt(options);
  if (!result.ok) throw result.error;
  return result.value.records[0]?.lines ?? [];
}

function statementOf(
  statements: readonly FinancialStatement[],
  cnpj: string,
  referenceDate: string,
  version = 1,
): FinancialStatement {
  const statement = statements.find(
    (candidate) =>
      candidate.cnpj.value === cnpj &&
      candidate.referenceDate.toString() === referenceDate &&
      candidate.version === version,
  );
  if (!statement) throw new Error(`Documento ${cnpj} ${referenceDate} não encontrado`);
  return statement;
}

function linesOf(
  statement: FinancialStatement,
  scope: StatementLine['scope'],
  accountCode: string,
): readonly StatementLine[] {
  return statement.lines.filter((line) => line.scope === scope && line.accountCode === accountCode);
}

afterEach(removeTempFiles);

describe('STM-01 CvmStatementParser', () => {
  it('reads every document of the index with its fields', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    expect(statements).toHaveLength(9);
    const weg = statementOf(statements, WEG, '2026-06-30');
    expect(weg.cnpj.toFormatted()).toBe('84.429.695/0001-11');
    expect(weg.referenceDate.toString()).toBe('2026-06-30');
    expect(weg.version).toBe(1);
    expect(weg.receivedAt.toString()).toBe('2026-07-22');
    expect(weg.type).toBe('QUARTERLY');
    expect(weg.cvmCode).toBe('005410');
    expect(weg.link).toContain('http://www.rad.cvm.gov.br/ENETCONSULTA/frmDownloadDocumento.aspx');
  });

  it('keeps each index version, and the older one has no lines in real data', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const older = statementOf(statements, BNDESPAR, '2026-03-31', 1);
    const newer = statementOf(statements, BNDESPAR, '2026-03-31', 2);
    expect(older.receivedAt.toString()).toBe('2026-05-12');
    expect(older.lines).toEqual([]);
    expect(older.shareCount).toBeUndefined();
    expect(newer.lines.length).toBeGreaterThan(0);
  });

  it('fails when a line references a document absent from the index', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ version: 2 })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_DOCUMENT_NOT_IN_INDEX');
    expect(result.error.message).toContain('84.429.695/0001-11|2026-06-30|2');
    expect(result.error.message).toContain('itr_cia_aberta_DRE_con_2026.csv');
  });

  it('fails when a share count references a document absent from the index', async () => {
    const result = await parseBuilt({ shares: [aSharesRow(9)] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_DOCUMENT_NOT_IN_INDEX');
  });

  it('fails on an index CNPJ that is invalid instead of losing the document', async () => {
    const result = await parseBuilt({ index: [anIndexRow(1, '84.429.695/0001-99')] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('CNPJ_INVALID');
  });

  it('fails on a line with an invalid CNPJ', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ cnpj: '84.429.695/0001-99' })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_DOCUMENT_NOT_IN_INDEX');
  });

  it.each([
    ['DT_RECEB', anIndexRow().replace('2026-07-22', 'ontem')],
    ['DT_REFER', anIndexRow().replace('2026-06-30', '2026-13-01')],
    ['VERSAO', anIndexRow().replace(';1;WEG', ';0;WEG')],
  ])('fails on an index with an invalid %s', async (field, row) => {
    const result = await parseBuilt({ index: [row] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      `Layout do arquivo itr_cia_aberta_2026.csv mudou: campo ${field} inválido`,
    );
  });
});

describe('STM-02 CvmStatementParser', () => {
  it('multiplies a MIL line by 1000 in canonical decimal form', async () => {
    const lines = await parseBuiltLines({ dreCon: [aDreRow({ value: '1234.5000000000' })] });

    expect(lines[0]?.value.toString()).toBe('1234500');
  });

  it('stores an UNIDADE line unchanged', async () => {
    const lines = await parseBuiltLines({
      dreCon: [aDreRow({ scale: 'UNIDADE', value: '1234.5000000000' })],
    });

    expect(lines[0]?.value.toString()).toBe('1234.5');
  });

  it('keeps a negative value', async () => {
    const lines = await parseBuiltLines({ dreCon: [aDreRow({ value: '-12.0000000000' })] });

    expect(lines[0]?.value.toString()).toBe('-12000');
  });

  it('reads the real Vivara line in UNIDADE and the real WEG line in MIL', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const vivara = statementOf(statements, VIVARA, '2026-03-31');
    const weg = statementOf(statements, WEG, '2026-03-31');
    expect(linesOf(vivara, 'CONSOLIDATED', '1')[0]?.value.toString()).toBe('4675669996');
    expect(
      linesOf(weg, 'CONSOLIDATED', '3.05')
        .find((line) => line.periodOrder === 'LATEST')
        ?.value.toString(),
    ).toBe('1848752000');
  });

  it('fails on a value that is not a number, for a retained account', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ value: 'n/d' })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_DRE_con_2026.csv mudou: campo VL_CONTA inválido',
    );
  });
});

describe('STM-03 CvmStatementParser', () => {
  it('reads the WEG consolidated 3.05 of 2026-01-01 to 2026-06-30 with order LATEST', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    const line = linesOf(weg, 'CONSOLIDATED', '3.05').find(
      (candidate) =>
        candidate.periodOrder === 'LATEST' &&
        candidate.periodStart.toString() === '2026-01-01' &&
        candidate.periodEnd.toString() === '2026-06-30',
    );
    expect(line?.value.toString()).toBe('3805395000');
  });
});

describe('STM-06 CvmStatementParser', () => {
  it('stores only the listed accounts and the lease sub-accounts', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const stored = statements.flatMap((statement) => statement.lines);
    const outside = stored.filter((line) => !RETAINED_CODES.has(line.accountCode));
    // Conferido à parte, com outro leitor, sobre os CSVs da fixture.
    expect(stored).toHaveLength(235);
    expect(outside.length).toBeGreaterThan(0);
    for (const line of outside) {
      expect(line.accountCode).toMatch(/^(2\.01\.05|2\.02\.02)\./);
      expect(line.description.toLowerCase()).toContain('arrendamento');
    }
  });

  it('reads the real WEG lease sub-accounts', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    expect(linesOf(weg, 'CONSOLIDATED', '2.01.05.02.07')[0]?.value.toString()).toBe('183672000');
    expect(linesOf(weg, 'CONSOLIDATED', '2.02.02.02.05')[0]?.value.toString()).toBe('584717000');
  });

  it('reads consolidated and individual lines of DRE, BPA and BPP', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    for (const account of ['3.05', '1.01', '2.01']) {
      expect(linesOf(weg, 'CONSOLIDATED', account).length).toBeGreaterThan(0);
      expect(linesOf(weg, 'INDIVIDUAL', account).length).toBeGreaterThan(0);
    }
  });

  it('discards other accounts, the parent of the leases and non-lease sub-accounts', async () => {
    const lines = await parseBuiltLines({
      bpaCon: [
        aBalanceRow({ account: '1.02', description: 'Ativo Não Circulante' }),
        aBalanceRow({ account: '2.01.05', description: 'Arrendamentos' }),
        aBalanceRow({ account: '2.01.05.01', description: 'Passivos com Partes Relacionadas' }),
        aBalanceRow({ account: '2.03.01', description: 'Capital Social' }),
        aBalanceRow({ account: '2.02.02.02.01', description: 'Arrendamento mercantil' }),
      ],
    });

    expect(lines.map((line) => line.accountCode)).toEqual(['2.02.02.02.01']);
  });
});

describe('STM-07 CvmStatementParser', () => {
  it('keeps the quarter and the year-to-date lines of both orders', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    const lines = linesOf(weg, 'CONSOLIDATED', '3.05').map((line) => [
      line.periodOrder,
      line.periodStart.toString(),
      line.periodEnd.toString(),
      line.value.toString(),
    ]);
    expect(lines).toHaveLength(4);
    expect(lines).toEqual(
      expect.arrayContaining([
        ['PREVIOUS', '2025-01-01', '2025-06-30', '3965329000'],
        ['PREVIOUS', '2025-04-01', '2025-06-30', '2021942000'],
        ['LATEST', '2026-01-01', '2026-06-30', '3805395000'],
        ['LATEST', '2026-04-01', '2026-06-30', '1956643000'],
      ]),
    );
  });

  it('fails on an unknown order for a retained account', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ order: 'ANTEPENÚLTIMO' })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_DRE_con_2026.csv mudou: campo ORDEM_EXERC inválido',
    );
  });

  it('fails on an invalid period date', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ start: '01/01/2026' })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_DRE_con_2026.csv mudou: campo DT_INI_EXERC inválido',
    );
  });
});

describe('STM-08 CvmStatementParser', () => {
  it('discards PENÚLTIMO from BPA and BPP and keeps it in the DRE', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const stored = statements.flatMap((statement) => statement.lines);
    const previous = stored.filter((line) => line.periodOrder === 'PREVIOUS');
    expect(previous.length).toBeGreaterThan(0);
    expect(previous.every((line) => line.accountCode.startsWith('3.'))).toBe(true);
  });

  it('stores a balance line with start equal to end', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    const [line] = linesOf(weg, 'CONSOLIDATED', '1.01');
    expect(line?.periodStart.toString()).toBe('2026-06-30');
    expect(line?.periodEnd.toString()).toBe('2026-06-30');
    expect(linesOf(weg, 'CONSOLIDATED', '1.01')).toHaveLength(1);
  });
});

describe('STM-09 CvmStatementParser', () => {
  it('reads common and preferred shares, paid-in and treasury, per document version', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    expect(weg.shareCount?.commonPaidIn.toString()).toBe('4197317998');
    expect(weg.shareCount?.preferredPaidIn.toString()).toBe('0');
    expect(weg.shareCount?.commonTreasury.toString()).toBe('1488307');
    expect(weg.shareCount?.preferredTreasury.toString()).toBe('0');
    const bndespar = statementOf(statements, BNDESPAR, '2026-03-31', 2);
    expect(bndespar.shareCount?.commonPaidIn.toString()).toBe('1000000');
  });

  it('fails on an invalid quantity', async () => {
    const result = await parseBuilt({ shares: [aSharesRow(1, 'muitas')] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_composicao_capital_2026.csv mudou: campo QT_ACAO_ORDIN_CAP_INTEGR inválido',
    );
  });
});

describe('STM-10 CvmStatementParser', () => {
  it('records a DFP as ANNUAL with the same rules, and an ITR as QUARTERLY', async () => {
    const annual = await parseFixture('dfp_cia_aberta_2025.zip');
    const quarterly = await parseFixture('itr_cia_aberta_2026.zip');

    expect(annual.every((statement) => statement.type === 'ANNUAL')).toBe(true);
    expect(quarterly.every((statement) => statement.type === 'QUARTERLY')).toBe(true);
    const weg = statementOf(annual, WEG, '2025-12-31');
    expect(weg.receivedAt.toString().startsWith('2026-')).toBe(true);
    expect(linesOf(weg, 'CONSOLIDATED', '3.05').length).toBe(2);
    expect(weg.shareCount?.commonTreasury.toString()).toBe('1622025');
    expect(annual.filter((statement) => statement.cnpj.value === '00359742000108')).toHaveLength(2);
  });

  it('detects the type from the internal files, not from the ZIP name', async () => {
    const result = await parseBuilt({ prefix: 'dfp' }, 'renomeado.zip');

    expect(result.ok && result.value.records[0]?.type).toBe('ANNUAL');
  });
});

describe('STM-11 CvmStatementParser', () => {
  it('rejects a MOEDA other than REAL and names the value', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ currency: 'DOLAR' })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_UNSUPPORTED_VALUE');
    expect(result.error.message).toContain('"DOLAR"');
  });

  it('rejects an unknown ESCALA_MOEDA and names the value', async () => {
    const result = await parseBuilt({ dreCon: [aDreRow({ scale: 'MILHAO' })] });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_UNSUPPORTED_VALUE');
    expect(result.error.message).toContain('"MILHAO"');
  });

  it('rejects it even on an account that would not be stored', async () => {
    const result = await parseBuilt({
      dreCon: [aDreRow({ account: '3.01', currency: 'DOLAR' })],
    });

    expect(result.ok).toBe(false);
  });
});

describe('REL-04 CvmStatementParser', () => {
  it('fails naming the missing column and its internal file', async () => {
    const result = await parseBuilt({
      headerOf: (name, header) =>
        name.includes('BPP_ind') ? header.replace('VL_CONTA', 'VALOR') : header,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_BPP_ind_2026.csv mudou: coluna VL_CONTA ausente',
    );
  });

  it('requires DT_INI_EXERC in the DRE only', async () => {
    const result = await parseBuilt({
      headerOf: (name, header) =>
        name.includes('DRE_con') ? header.replace('DT_INI_EXERC', 'INICIO') : header,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_DRE_con_2026.csv mudou: coluna DT_INI_EXERC ausente',
    );
  });

  it('fails when the index lacks a column', async () => {
    const result = await parseBuilt({
      headerOf: (name, header) =>
        name === 'itr_cia_aberta_2026.csv' ? header.replace('DT_RECEB', 'ENTREGA') : header,
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_2026.csv mudou: coluna DT_RECEB ausente',
    );
  });

  it('fails when the ZIP lacks an internal file', async () => {
    const result = await parseBuilt({ omitEntry: 'itr_cia_aberta_BPA_con_2026.csv' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_2026.zip mudou: coluna itr_cia_aberta_BPA_con_2026.csv ausente',
    );
  });

  it('fails when the ZIP lacks the index', async () => {
    const result = await parseBuilt({ omitEntry: 'itr_cia_aberta_2026.csv' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo itr_cia_aberta_2026.zip mudou: coluna <itr|dfp>_cia_aberta_<ANO>.csv ausente',
    );
  });
});

describe('REL-06 CvmStatementParser', () => {
  it('decodes Latin-1 descriptions into correct text', async () => {
    const statements = await parseFixture('itr_cia_aberta_2026.zip');

    const weg = statementOf(statements, WEG, '2026-06-30');
    expect(linesOf(weg, 'CONSOLIDATED', '1.01')[0]?.description).toBe('Ativo Circulante');
    expect(linesOf(weg, 'CONSOLIDATED', '1.02.03')[0]?.description).toBe('Imobilizado');
    expect(linesOf(weg, 'CONSOLIDATED', '3.05')[0]?.description).toBe(
      'Resultado Antes do Resultado Financeiro e dos Tributos',
    );
    expect(linesOf(weg, 'CONSOLIDATED', '2.03')[0]?.description).toBe(
      'Patrimônio Líquido Consolidado',
    );
  });
});
