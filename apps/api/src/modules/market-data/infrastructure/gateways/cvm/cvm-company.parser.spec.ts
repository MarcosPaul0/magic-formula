import { afterEach, describe, expect, it } from 'vitest';

import { fixturePath, readLatin1Fixture } from '../../../../../../test/builders/fixtures.js';
import { removeTempFiles, writeTempFile } from '../../../../../../test/builders/temp-file.js';
import type { Company } from '../../../domain/model/company.aggregate.js';
import { CvmCompanyParser } from './cvm-company.parser.js';

const CADASTRE = 'cvm/cad_cia_aberta.csv';

async function parseFixture(): Promise<readonly Company[]> {
  const result = await new CvmCompanyParser().parse(fixturePath(CADASTRE));
  if (!result.ok) throw result.error;
  return result.value.records;
}

async function parseAltered(replace: (csv: string) => string) {
  const csv = replace(await readLatin1Fixture(CADASTRE));
  const path = await writeTempFile('cad_cia_aberta.csv', Buffer.from(csv, 'latin1'));
  return new CvmCompanyParser().parse(path);
}

afterEach(removeTempFiles);

describe('CAD-01 CvmCompanyParser', () => {
  it('reads each BOLSA line with every cadastre field', async () => {
    const companies = await parseFixture();

    const weg = companies.find((company) => company.id === '84429695000111');
    expect(weg?.cvmCode).toBe('5410');
    expect(weg?.legalName).toBe('WEG SA');
    expect(weg?.tradeName).toBe('WEG SA');
    expect(weg?.sector).toBe('Emp. Adm. Part. - Máqs., Equip., Veíc. e Peças');
    expect(weg?.status).toBe('ATIVO');
    expect(weg?.issuerStatus).toBe('FASE OPERACIONAL');
  });

  it('keeps a cancelled company and decodes its Latin-1 name', async () => {
    const companies = await parseFixture();

    const villares = companies.find((company) => company.id === '60664810000174');
    expect(villares?.legalName).toBe('AÇOS VILLARES SA');
    expect(villares?.isCancelled).toBe(true);
  });

  it('reads an empty trade name as absent', async () => {
    const companies = await parseFixture();

    const aeris = companies.find((company) => company.id === '12528708000107');
    expect(aeris?.tradeName).toBeUndefined();
  });

  it('yields no warning for the official sample', async () => {
    const result = await new CvmCompanyParser().parse(fixturePath(CADASTRE));

    expect(result.ok && result.value.warningCount).toBe(0);
  });

  it('skips and counts a BOLSA line whose CNPJ is invalid', async () => {
    const result = await parseAltered((csv) =>
      csv.replace('84.429.695/0001-11', '84.429.695/0001-99'),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.warningCount).toBe(1);
    expect(result.value.records.map((company) => company.id)).not.toContain('84429695000111');
    expect(result.value.records).toHaveLength(2);
  });

  it('skips and counts a BOLSA line without a name', async () => {
    const result = await parseAltered((csv) =>
      csv.replace('84.429.695/0001-11;WEG SA;', '84.429.695/0001-11;;'),
    );

    expect(result.ok && result.value.warningCount).toBe(1);
  });

  it('REL-04 fails naming the missing column', async () => {
    const result = await parseAltered((csv) => csv.replace('SIT_EMISSOR', 'OUTRA'));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo cad_cia_aberta.csv mudou: coluna SIT_EMISSOR ausente',
    );
  });

  it('REL-04 fails on an empty file naming the first column', async () => {
    const result = await parseAltered(() => '');

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe(
      'Layout do arquivo cad_cia_aberta.csv mudou: coluna CNPJ_CIA ausente',
    );
  });

  it('REL-06 stores accented text in UTF-8', async () => {
    const companies = await parseFixture();

    const aeris = companies.find((company) => company.id === '12528708000107');
    expect(aeris?.sector).toBe('Máquinas, Equipamentos, Veículos e Peças');
  });
});

describe('CAD-02 CvmCompanyParser', () => {
  it('UNI-22 stores no non-active line of another market or with an empty market', async () => {
    const companies = await parseFixture();

    expect(companies.map((company) => company.id).sort()).toEqual([
      '12528708000107',
      '60664810000174',
      '84429695000111',
    ]);
  });

  it('UNI-22 does not count a non-active line of another market as a warning, even with an invalid CNPJ', async () => {
    const result = await parseAltered((csv) =>
      csv.replace('08.773.135/0001-00', '08.773.135/0001-99'),
    );

    expect(result.ok && result.value.warningCount).toBe(0);
  });
});

describe('UNI-22 CvmCompanyParser', () => {
  const ECOBANK = '08773135000100';
  const AERIS = '12528708000107';
  const aerisLine = (csv: string, market: string) =>
    csv.split('\n').find((line) => line.startsWith('12.528.708') && line.includes(`;${market};`));

  it('stores an active company with an empty market', async () => {
    const result = await parseAltered((csv) => csv.replace(/SUSPENSO\(A\) - DECIS.O ADM/, 'ATIVO'));

    if (!result.ok) throw result.error;
    const company = result.value.records.find(({ id }) => id === ECOBANK);
    expect(company?.status).toBe('ATIVO');
    expect(company?.market).toBeUndefined();
  });

  it('stores the market of a BOLSA line', async () => {
    const companies = await parseFixture();

    expect(companies.find(({ id }) => id === '84429695000111')?.market).toBe('BOLSA');
  });

  it('stores an active company of another market with that market', async () => {
    const result = await parseAltered((csv) =>
      csv.replace(aerisLine(csv, 'BOLSA') ?? '', '').replace(/\n\n/, '\n'),
    );

    if (!result.ok) throw result.error;
    expect(result.value.records.find(({ id }) => id === AERIS)?.market).toBe('BALCÃO ORGANIZADO');
  });

  it('prefers the BOLSA line when it comes after the other market', async () => {
    const companies = await parseFixture();

    expect(companies.find(({ id }) => id === AERIS)?.market).toBe('BOLSA');
  });

  it('prefers the BOLSA line when it comes before the other market', async () => {
    const result = await parseAltered((csv) => {
      const other = aerisLine(csv, 'BALCÃO ORGANIZADO') ?? '';
      const stock = aerisLine(csv, 'BOLSA') ?? '';
      return csv.replace(other, '@@').replace(stock, other).replace('@@', stock);
    });

    if (!result.ok) throw result.error;
    expect(result.value.records.find(({ id }) => id === AERIS)?.market).toBe('BOLSA');
  });

  it('stores one company per CNPJ', async () => {
    const companies = await parseFixture();

    expect(companies.filter(({ id }) => id === AERIS)).toHaveLength(1);
  });
});
