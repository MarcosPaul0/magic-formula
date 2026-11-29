import ExcelJS from 'exceljs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  CompanyCalculationSchema,
  LEGAL_DISCLAIMER,
  PositionHistorySchema,
  ProblemDetailsSchema,
  RankingComparisonSchema,
  type RankingSnapshotDto,
  RankingSnapshotListSchema,
  RankingSnapshotSchema,
} from '@mf/contracts';
import { type Clock, Cnpj, type LocalDate, Ticker } from '@mf/shared-kernel';

import { TickerListing } from '../../src/modules/market-data/domain/model/ticker-listing.entity.js';
import { Quote } from '../../src/modules/market-data/domain/value-objects/quote.vo.js';
import { StatementLine } from '../../src/modules/market-data/domain/value-objects/statement-line.vo.js';
import { PrismaFinancialStatementRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-financial-statement.repository.js';
import { PrismaMarketRecordsRepository } from '../../src/modules/market-data/infrastructure/persistence/prisma-market-records.repository.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { CLOCK } from '../../src/shared/shared.tokens.js';
import { aCompany } from '../builders/company.builder.js';
import { localDate } from '../builders/dates.js';
import { aFinancialStatement } from '../builders/financial-statement.builder.js';
import { decimal } from '../builders/statement-facts.builder.js';
import { createTestApp, type TestApp } from './support/create-test-app.js';
import { clearMarketDataTables } from './support/market-data-tables.js';

const TODAY = localDate('2026-10-31');
const LAST_SESSION = '2026-10-30';
const SNAPSHOTS = '/api/v1/ranking-snapshots';
const PARAMETERS = '/api/v1/screening-parameters';

/** Cada leitura de `now()` anda um minuto: dois snapshots nunca têm a mesma data de criação. */
class TickingClock implements Clock {
  private ticks = 0;

  constructor(private readonly businessDate: LocalDate) {}

  today(): LocalDate {
    return this.businessDate;
  }

  now(): Date {
    this.ticks += 1;
    return new Date(Date.UTC(2026, 9, 31, 12, this.ticks));
  }
}

function checkDigit(digits: readonly number[]): number {
  const sum = digits.reduce((total, digit, index) => {
    const weight = ((digits.length - 1 - index) % 8) + 2;
    return total + digit * weight;
  }, 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

function cnpjFor(number: number): string {
  const base = Array.from(`${String(number).padStart(8, '0')}0001`, Number);
  const first = checkDigit(base);
  const second = checkDigit([...base, first]);
  return [...base, first, second].join('');
}

function unwrapCnpj(value: string): Cnpj {
  const cnpj = Cnpj.create(value);
  if (!cnpj.ok) throw cnpj.error;
  return cnpj.value;
}

/**
 * Mesmas contas do universo da E2: capital tangível 1 bi, EV 2 bi. Com EBIT 300 mi, ROC = 0,3 e
 * EY = 0,15; o EBIT de cada empresa muda as duas posições.
 */
const ACCOUNTS: Readonly<Record<string, string>> = {
  '1.01': '1000000000',
  '1.01.01': '100000000',
  '1.01.02': '50000000',
  '2.01': '400000000',
  '2.01.04': '40000000',
  '2.02.01': '70000000',
  '1.02.03': '510000000',
  '2.03': '900000000',
};

function aLine(accountCode: string, value: string): StatementLine {
  return StatementLine.of({
    scope: 'CONSOLIDATED',
    accountCode,
    periodOrder: 'LATEST',
    periodStart: localDate(accountCode === '3.05' ? '2025-07-01' : '2026-06-30'),
    periodEnd: localDate('2026-06-30'),
    description: accountCode === '3.05' ? 'Resultado Antes do Resultado Financeiro' : 'Conta',
    value: decimal(value),
  });
}

interface CompanySeed {
  readonly number: number;
  readonly name: string;
  readonly ticker: string;
  readonly ebit: string;
}

const COMPANIES: readonly CompanySeed[] = [
  { number: 1, name: 'Alfa SA', ticker: 'ALFA3', ebit: '300000000' },
  { number: 2, name: 'Beta SA', ticker: 'BETA3', ebit: '200000000' },
];

describe('RF-RNK-03 /api/v1/ranking-snapshots', () => {
  let testApp: TestApp;
  let prisma: PrismaService;
  let records: PrismaMarketRecordsRepository;
  let statements: PrismaFinancialStatementRepository;

  const api = () => request(testApp.baseUrl);
  const calculate = (body?: object) => api().post(SNAPSHOTS).send(body);

  async function seedStatement(
    seed: CompanySeed,
    options: { readonly version: number; readonly receivedAt: string },
  ): Promise<void> {
    const accounts = { ...ACCOUNTS, '3.05': seed.ebit };
    await statements.saveAll([
      aFinancialStatement()
        .withCnpj(cnpjFor(seed.number))
        .withType('ANNUAL')
        .withVersion(options.version)
        .withReferenceDate('2026-06-30')
        .withReceivedAt(options.receivedAt)
        .withShareCount('101488307')
        .withLines(Object.entries(accounts).map(([code, value]) => aLine(code, value)))
        .build(),
    ]);
  }

  async function seedCompany(seed: CompanySeed): Promise<void> {
    const cnpj = cnpjFor(seed.number);
    await records.saveCompanies([
      aCompany({ cnpj: unwrapCnpj(cnpj), legalName: seed.name, tradeName: seed.name }),
    ]);
    await seedStatement(seed, { version: 1, receivedAt: '2026-08-12' });
    const ticker = Ticker.create(seed.ticker);
    if (!ticker.ok) throw ticker.error;
    await records.saveTickerListings([
      TickerListing.of({
        ticker: ticker.value,
        cnpj: unwrapCnpj(cnpj),
        shareClass: 'ON',
        market: 'Bolsa',
        listingSegment: undefined,
        isActive: true,
      }),
    ]);
    await records.saveQuotes([
      Quote.of({
        ticker: seed.ticker,
        sessionDate: localDate(LAST_SESSION),
        close: decimal('20.4'),
        volume: decimal('2000000'),
        tradeCount: 1,
        quantity: decimal('10000'),
        specification: 'ON      NM',
        isin: `BR${seed.ticker}`,
      }),
    ]);
  }

  async function seedAll(): Promise<void> {
    for (const seed of COMPANIES) await seedCompany(seed);
  }

  async function snapshotRowCount(): Promise<{ snapshots: number; companies: number }> {
    return {
      snapshots: await prisma.client().rankingSnapshotRow.count(),
      companies: await prisma.client().rankedCompanyRow.count(),
    };
  }

  async function changeParameters(overrides: object): Promise<void> {
    const current = await api().get(PARAMETERS).expect(200);
    const { values } = current.body as { values: object };
    await api()
      .put(PARAMETERS)
      .send({ ...values, ...overrides })
      .expect(200);
  }

  beforeAll(async () => {
    testApp = await createTestApp({
      overrides: [{ provide: CLOCK, useValue: new TickingClock(TODAY) }],
    });
    prisma = testApp.app.get(PrismaService);
    records = new PrismaMarketRecordsRepository(prisma);
    statements = new PrismaFinancialStatementRepository(prisma);
  });

  beforeEach(async () => {
    await clearMarketDataTables(prisma);
  });

  afterAll(async () => {
    await testApp.close();
  });

  describe('POST', () => {
    it('SNP-06 answers 201 with the full snapshot for a new content hash, at the last session', async () => {
      await seedAll();

      const response = await calculate();

      expect(response.status).toBe(201);
      const snapshot = RankingSnapshotSchema.parse(response.body);
      expect(snapshot).toMatchObject({
        asOf: LAST_SESSION,
        algorithmVersion: '1.0.0',
        universeSize: 2,
        parameters: { values: { includeLeasesInDebt: false } },
      });
      expect(
        snapshot.companies.map(({ ticker, finalPosition }) => [ticker, finalPosition]),
      ).toEqual([
        ['ALFA3', 1],
        ['BETA3', 2],
      ]);
      expect(snapshot.companies[0]).toMatchObject({
        returnOnCapital: '0.3',
        earningsYield: '0.15',
        isTopRanked: true,
      });
    });

    it('SNP-06 creates a new snapshot after a parameter changes through the parameters endpoint', async () => {
      await seedAll();
      const first = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);

      await changeParameters({ includeLeasesInDebt: true });
      const second = await calculate({ asOf: LAST_SESSION });

      expect(second.status).toBe(201);
      const snapshot = RankingSnapshotSchema.parse(second.body);
      expect(snapshot.id).not.toBe(first.id);
      expect(snapshot.contentHash).not.toBe(first.contentHash);
      expect(snapshot.parameters.values.includeLeasesInDebt).toBe(true);
      expect(await snapshotRowCount()).toEqual({ snapshots: 2, companies: 4 });
    });

    it('SNP-06 creates a new snapshot when only a parameter changes and every row stays the same', async () => {
      await seedAll();
      const first = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);

      await changeParameters({ minDailyLiquidity: '500000' });
      const second = await calculate({ asOf: LAST_SESSION });

      expect(second.status).toBe(201);
      const snapshot = RankingSnapshotSchema.parse(second.body);
      expect(snapshot.id).not.toBe(first.id);
      expect(snapshot.contentHash).not.toBe(first.contentHash);
      expect(snapshot.parameters.values.minDailyLiquidity).toBe('500000');
      expect(snapshot.companies).toEqual(first.companies);
    });

    it('SNP-05 answers 200 with the same id and hash when nothing changed, without a new row', async () => {
      await seedAll();
      const first = await calculate({ asOf: LAST_SESSION });

      const second = await calculate({ asOf: LAST_SESSION });

      expect([first.status, second.status]).toEqual([201, 200]);
      const created = RankingSnapshotSchema.parse(first.body);
      const reused = RankingSnapshotSchema.parse(second.body);
      expect(reused.id).toBe(created.id);
      expect(reused.contentHash).toBe(created.contentHash);
      expect(reused).toEqual(created);
      expect(await snapshotRowCount()).toEqual({ snapshots: 1, companies: 2 });
    });

    it('SNP-08 answers 422 in pt-BR Problem Details for a future as-of date, without a snapshot', async () => {
      await seedAll();

      const response = await calculate({ asOf: '2026-11-01' });

      expect(response.status).toBe(422);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
        status: 422,
        code: 'SCREENING_AS_OF_IN_FUTURE',
        detail: 'A data-base 2026-11-01 está no futuro. Escolha uma data até 2026-10-31.',
      });
      expect(await snapshotRowCount()).toEqual({ snapshots: 0, companies: 0 });
    });

    it('SNP-09 answers 422 in pt-BR Problem Details without a quote up to the as-of date, without a snapshot', async () => {
      await seedAll();

      const response = await calculate({ asOf: '2026-10-29' });

      expect(response.status).toBe(422);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
        status: 422,
        code: 'SCREENING_NO_QUOTES',
        detail: 'Não há cotação importada até 2026-10-29. Importe as cotações em Dados.',
      });
      expect(await snapshotRowCount()).toEqual({ snapshots: 0, companies: 0 });
    });

    it('SNP-08 answers 400 in Problem Details for an as-of date in another format', async () => {
      const response = await calculate({ asOf: '30/10/2026' });

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(await snapshotRowCount()).toEqual({ snapshots: 0, companies: 0 });
    });

    it('SNP-14 ignores a statement version delivered after the as-of date', async () => {
      await seedAll();
      const [alfa] = COMPANIES;
      if (!alfa) throw new Error('seed sem empresas');
      await seedStatement(
        { ...alfa, ebit: '600000000' },
        { version: 2, receivedAt: TODAY.toString() },
      );

      const response = await calculate({ asOf: LAST_SESSION });

      const snapshot = RankingSnapshotSchema.parse(response.body);
      const company = snapshot.companies.find(({ ticker }) => ticker === 'ALFA3');
      const ebitStep = company?.memory.steps.find(({ name }) => name === 'ebitTtm');
      const ebitAccount = company?.memory.accounts.find(
        ({ accountCode }) => accountCode === '3.05',
      );
      expect(ebitStep?.value).toBe('300000000');
      expect(ebitAccount).toMatchObject({
        value: '300000000',
        document: { version: 1, receivedAt: '2026-08-12' },
      });
      expect(company?.returnOnCapital).toBe('0.3');
    });
  });

  describe('GET', () => {
    async function twoSnapshots(): Promise<readonly [RankingSnapshotDto, RankingSnapshotDto]> {
      await seedAll();
      const older = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);
      await changeParameters({ includeLeasesInDebt: true });
      const newer = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);
      return [older, newer];
    }

    it('SNP-12 lists the snapshots from the newest creation date with their summary', async () => {
      const [older, newer] = await twoSnapshots();

      const response = await api().get(SNAPSHOTS);

      expect(response.status).toBe(200);
      const summaryOf = ({
        id,
        asOf,
        createdAt,
        algorithmVersion,
        universeSize,
      }: RankingSnapshotDto) => ({
        id,
        asOf,
        createdAt,
        algorithmVersion,
        universeSize,
      });
      expect(RankingSnapshotListSchema.parse(response.body)).toEqual([
        summaryOf(newer),
        summaryOf(older),
      ]);
      expect(Date.parse(newer.createdAt)).toBeGreaterThan(Date.parse(older.createdAt));
    });

    it('SNP-12 reads the latest snapshot and one by id', async () => {
      const [older, newer] = await twoSnapshots();

      const latest = await api().get(`${SNAPSHOTS}/latest`);
      const byId = await api().get(`${SNAPSHOTS}/${older.id}`);

      expect(latest.status).toBe(200);
      expect(RankingSnapshotSchema.parse(latest.body)).toEqual(newer);
      expect(byId.status).toBe(200);
      expect(RankingSnapshotSchema.parse(byId.body)).toEqual(older);
    });

    it('SNP-13 answers 404 in pt-BR Problem Details for an unknown snapshot', async () => {
      const response = await api().get(`${SNAPSHOTS}/nao-existe`);

      expect(response.status).toBe(404);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
        status: 404,
        code: 'RANKING_SNAPSHOT_NOT_FOUND',
        detail: 'O ranking nao-existe não existe. Escolha outro na lista de rankings.',
      });
    });

    it('SNP-13 answers 404 for the latest snapshot while none was calculated', async () => {
      const response = await api().get(`${SNAPSHOTS}/latest`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        code: 'RANKING_SNAPSHOT_NOT_FOUND',
        detail: 'Nenhum ranking calculado ainda. Use "Calcular ranking" para criar o primeiro.',
      });
    });
  });

  describe('SNP-07 immutability', () => {
    it.each(['put', 'patch', 'delete'] as const)(
      'SNP-07 answers 404 to %s on a snapshot and leaves its rows unchanged',
      async (method) => {
        await seedAll();
        const created = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);

        const path = `${SNAPSHOTS}/${created.id}`;
        const response = await api()[method](path).send({ asOf: TODAY.toString() });

        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/problem+json');
        const after = await api().get(`${SNAPSHOTS}/${created.id}`);
        expect(RankingSnapshotSchema.parse(after.body)).toEqual(created);
        expect(await snapshotRowCount()).toEqual({ snapshots: 1, companies: 2 });
      },
    );

    it.each(['put', 'patch', 'delete'] as const)(
      'SNP-07 answers 404 to %s on the snapshot collection',
      async (method) => {
        const response = await api()[method](SNAPSHOTS);

        expect(response.status).toBe(404);
      },
    );
  });
  describe('company calculation and position history', () => {
    const GAMMA: CompanySeed = { number: 3, name: 'Gama SA', ticker: 'GAMA3', ebit: '250000000' };

    async function snapshotsBeforeAndAfterGamma(): Promise<
      readonly [RankingSnapshotDto, RankingSnapshotDto]
    > {
      await seedAll();
      const before = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);
      await seedCompany(GAMMA);
      const after = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);
      return [before, after];
    }

    const summaryOf = ({
      id,
      asOf,
      createdAt,
      algorithmVersion,
      universeSize,
    }: RankingSnapshotDto) => ({
      id,
      asOf,
      createdAt,
      algorithmVersion,
      universeSize,
    });

    it('DET-05 returns the stored row and memory of a company in the chosen snapshot', async () => {
      const [before] = await snapshotsBeforeAndAfterGamma();

      const response = await api().get(`${SNAPSHOTS}/${before.id}/companies/BETA3`);

      expect(response.status).toBe(200);
      const calculation = CompanyCalculationSchema.parse(response.body);
      expect(calculation.snapshot).toEqual(summaryOf(before));
      expect(calculation.company).toEqual(
        before.companies.find(({ ticker }) => ticker === 'BETA3'),
      );
      expect(calculation.company).toMatchObject({
        finalPosition: 2,
        memory: { positions: { finalPosition: 2 } },
      });
    });

    it('DET-06 uses the latest snapshot through the latest route', async () => {
      const [, after] = await snapshotsBeforeAndAfterGamma();

      const response = await api().get(`${SNAPSHOTS}/latest/companies/GAMA3`);

      expect(response.status).toBe(200);
      const calculation = CompanyCalculationSchema.parse(response.body);
      expect(calculation.snapshot).toEqual(summaryOf(after));
      expect(calculation.company).toEqual(after.companies.find(({ ticker }) => ticker === 'GAMA3'));
    });

    it('DET-08 answers 404 in Problem Details for a ticker outside the snapshot', async () => {
      const [before] = await snapshotsBeforeAndAfterGamma();

      const response = await api().get(`${SNAPSHOTS}/${before.id}/companies/GAMA3`);

      expect(response.status).toBe(404);
      expect(response.headers['content-type']).toContain('application/problem+json');
      expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
        status: 404,
        code: 'RANKED_COMPANY_NOT_FOUND',
        detail:
          'A empresa GAMA3 está fora deste ranking. Volte ao ranking e escolha uma empresa da lista.',
      });
    });

    it('DET-08 answers 404 with RANKING_SNAPSHOT_NOT_FOUND for an unknown snapshot', async () => {
      const response = await api().get(`${SNAPSHOTS}/nao-existe/companies/ALFA3`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ code: 'RANKING_SNAPSHOT_NOT_FOUND' });
    });

    it('HIS-01 lists one entry per snapshot, newest first, with the company outside one of them', async () => {
      const [before, after] = await snapshotsBeforeAndAfterGamma();

      const response = await api().get('/api/v1/ranked-companies/GAMA3/history');

      expect(response.status).toBe(200);
      const gamma = after.companies.find(({ ticker }) => ticker === 'GAMA3');
      expect(PositionHistorySchema.parse(response.body)).toEqual([
        {
          snapshotId: after.id,
          asOf: LAST_SESSION,
          createdAt: after.createdAt,
          isRanked: true,
          finalPosition: gamma?.finalPosition,
          decile: gamma?.decile,
          isTopRanked: true,
        },
        {
          snapshotId: before.id,
          asOf: LAST_SESSION,
          createdAt: before.createdAt,
          isRanked: false,
          finalPosition: null,
          decile: null,
          isTopRanked: false,
        },
      ]);
      expect(gamma?.finalPosition).toBe(2);
    });
  });
  describe('comparison and export', () => {
    const GAMMA: CompanySeed = { number: 3, name: 'Gama SA', ticker: 'GAMA3', ebit: '250000000' };

    /** "para" ganha GAMA3 e passa BETA3 a EBIT negativo: uma entrada e uma saída do Top 30. */
    async function fromAndTo(): Promise<readonly [RankingSnapshotDto, RankingSnapshotDto]> {
      await seedAll();
      const from = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);
      await seedCompany(GAMMA);
      const [, beta] = COMPANIES;
      if (!beta) throw new Error('seed sem empresas');
      await seedStatement(
        { ...beta, ebit: '-100000000' },
        { version: 2, receivedAt: LAST_SESSION },
      );
      const to = RankingSnapshotSchema.parse((await calculate({ asOf: LAST_SESSION })).body);
      return [from, to];
    }

    const binary = (
      response: request.Response,
      callback: (error: Error | null, body: Buffer) => void,
    ) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(chunk));
      response.on('end', () => {
        callback(null, Buffer.concat(chunks));
      });
    };

    it('CMP-07 returns the entries, exits and movers computed by the API', async () => {
      const [from, to] = await fromAndTo();

      const response = await api().get(`${SNAPSHOTS}/compare?from=${from.id}&to=${to.id}`);

      expect(response.status).toBe(200);
      const comparison = RankingComparisonSchema.parse(response.body);
      const alfa = { cnpj: cnpjFor(1), ticker: 'ALFA3', name: 'Alfa SA' };
      const beta = { cnpj: cnpjFor(2), ticker: 'BETA3', name: 'Beta SA' };
      const gamma = { cnpj: cnpjFor(3), ticker: 'GAMA3', name: 'Gama SA' };
      expect(comparison).toEqual({
        from: expect.objectContaining({ id: from.id, asOf: LAST_SESSION }) as unknown,
        to: expect.objectContaining({ id: to.id, asOf: LAST_SESSION }) as unknown,
        enteredTopRanked: [{ ...gamma, fromPosition: null, toPosition: 2 }],
        leftTopRanked: [{ ...beta, fromPosition: 2, toPosition: 3 }],
        movers: [
          { ...beta, fromPosition: 2, toPosition: 3, variation: -1 },
          { ...alfa, fromPosition: 1, toPosition: 1, variation: 0 },
        ],
        onlyInFrom: { asOf: LAST_SESSION, companies: [] },
        onlyInTo: {
          asOf: LAST_SESSION,
          companies: [{ ...gamma, fromPosition: null, toPosition: 2 }],
        },
      });
    });

    it('CMP-06 answers 404 in Problem Details when one of the snapshots does not exist', async () => {
      const [from] = await fromAndTo();

      const missingTo = await api().get(`${SNAPSHOTS}/compare?from=${from.id}&to=nao-existe`);
      const missingFrom = await api().get(`${SNAPSHOTS}/compare?from=nao-existe&to=${from.id}`);

      for (const response of [missingTo, missingFrom]) {
        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toContain('application/problem+json');
        expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({
          code: 'RANKING_SNAPSHOT_NOT_FOUND',
          detail: 'O ranking nao-existe não existe. Escolha outro na lista de rankings.',
        });
      }
    });

    it('CMP-06 answers 400 when a snapshot id is missing from the query', async () => {
      const response = await api().get(`${SNAPSHOTS}/compare?from=abc`);

      expect(response.status).toBe(400);
      expect(response.headers['content-type']).toContain('application/problem+json');
    });

    it('EXP-01 downloads ranking-AAAA-MM-DD.csv with the disclaimer and the rows', async () => {
      const [, to] = await fromAndTo();

      const response = await api().get(`${SNAPSHOTS}/${to.id}/export?format=csv`);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
      expect(response.headers['content-disposition']).toBe(
        'attachment; filename="ranking-2026-10-30.csv"',
      );
      const lines = response.text.replace(/^\uFEFF/, '').split(/\r?\n/);
      expect(lines[0]).toContain(LEGAL_DISCLAIMER);
      const tickers = ['ALFA3', 'GAMA3', 'BETA3'].map((ticker) =>
        lines.findIndex((line) => line.includes(ticker)),
      );
      expect(tickers.every((index) => index > 0)).toBe(true);
      expect([...tickers].sort((left, right) => left - right)).toEqual(tickers);
    });

    it('EXP-02 downloads ranking-AAAA-MM-DD.xlsx with the Ranking and Parâmetros sheets', async () => {
      const [, to] = await fromAndTo();

      const response = await api()
        .get(`${SNAPSHOTS}/${to.id}/export?format=xlsx`)
        .buffer(true)
        .parse(binary);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toBe(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      expect(response.headers['content-disposition']).toBe(
        'attachment; filename="ranking-2026-10-30.xlsx"',
      );
      const body: unknown = response.body;
      if (!Buffer.isBuffer(body)) throw new Error('a exportação não devolveu um arquivo');
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(new Uint8Array(body).buffer);
      expect(workbook.worksheets.map(({ name }) => name)).toEqual(['Ranking', 'Parâmetros']);
      expect(workbook.getWorksheet('Ranking')?.getCell('A1').value).toBe(LEGAL_DISCLAIMER);
    });

    it.each(['pdf', 'CSV', ''])(
      'EXP-08 answers 400 in Problem Details for the format %s',
      async (format) => {
        const [, to] = await fromAndTo();

        const response = await api().get(`${SNAPSHOTS}/${to.id}/export?format=${format}`);

        expect(response.status).toBe(400);
        expect(response.headers['content-type']).toContain('application/problem+json');
        expect(ProblemDetailsSchema.parse(response.body)).toMatchObject({ status: 400 });
      },
    );

    it('EXP-08 answers 404 when exporting an unknown snapshot', async () => {
      const response = await api().get(`${SNAPSHOTS}/nao-existe/export?format=csv`);

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ code: 'RANKING_SNAPSHOT_NOT_FOUND' });
    });
  });
});
