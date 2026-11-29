import { describe, expect, it } from 'vitest';

import { anEbitTerm } from '../../../../../test/builders/company-facts.builder.js';
import { localDate } from '../../../../../test/builders/dates.js';
import { anEligibleCompany } from '../../../../../test/builders/eligible-company.builder.js';
import { aScreeningParameters } from '../../../../../test/builders/screening-parameters.builder.js';
import { aSourceDocument } from '../../../../../test/builders/source-document.builder.js';
import { decimal } from '../../../../../test/builders/statement-facts.builder.js';
import { aCalculationProvenance } from '../../../../../test/builders/universe-candidate.builder.js';
import type { RankPositions } from '../value-objects/ranking-marker.vo.js';
import type { EligibleCompany } from '../value-objects/universe-listing.vo.js';
import { CalculationMemoryFactory } from './calculation-memory.factory.js';

const POSITIONS: RankPositions = {
  rocPosition: 3,
  eyPosition: 1,
  combinedRank: 4,
  finalPosition: 1,
  decile: 2,
};

function memoryOf(
  company: EligibleCompany = anEligibleCompany(),
  parameters = aScreeningParameters(),
) {
  return CalculationMemoryFactory.build({ company, positions: POSITIONS, settings: parameters });
}

describe('RF-IND-05 CalculationMemoryFactory', () => {
  it('DET-01 keeps each CVM account with code, description, value and its document', () => {
    const memory = memoryOf();

    const cash = memory.accounts.find((account) => account.usedFor === 'cash');
    expect(cash).toEqual({
      usedFor: 'cash',
      accountCode: '1.01.01',
      description: 'Caixa e Equivalentes de Caixa',
      value: decimal('100'),
      document: {
        type: 'QUARTERLY',
        referenceDate: localDate('2026-06-30'),
        version: 1,
        receivedAt: localDate('2026-08-12'),
        link: 'http://www.rad.cvm.gov.br/itr',
      },
    });
  });

  it('DET-01 lists the EBIT term accounts first, then the balance sheet accounts in formula order', () => {
    const memory = memoryOf();

    expect(memory.accounts.map((account) => [account.usedFor, account.accountCode])).toEqual([
      ['ebitYtd', '3.05'],
      ['ebitAnnual', '3.05'],
      ['ebitPreviousYtd', '3.05'],
      ['currentAssets', '1.01'],
      ['cash', '1.01.01'],
    ]);
    const annual = memory.accounts.find((account) => account.usedFor === 'ebitAnnual');
    expect(annual?.document).toMatchObject({
      type: 'ANNUAL',
      link: 'http://www.rad.cvm.gov.br/dfp',
    });
    expect(annual?.value.toString()).toBe('400');
  });

  it('DET-02 keeps the price, session date and outstanding shares of each ticker in the market cap', () => {
    const memory = memoryOf();

    expect(memory.prices).toEqual([
      {
        ticker: 'WEGE3',
        shareClass: 'ON',
        price: decimal('10.04'),
        tradeDate: localDate('2026-10-30'),
        outstandingShares: decimal('1000'),
      },
    ]);
  });

  it('DET-03 keeps every formula step with the value obtained', () => {
    const memory = memoryOf();

    expect(memory.steps.map((step) => [step.name, step.value.toString()])).toEqual([
      ['ebitTtm', '300'],
      ['netWorkingCapital', '490'],
      ['tangibleCapital', '1000'],
      ['returnOnCapital', '0.3'],
      ['marketCap', '10040'],
      ['netDebt', '-40'],
      ['enterpriseValue', '10000'],
      ['earningsYield', '0.03'],
    ]);
    expect(memory.steps.find((step) => step.name === 'returnOnCapital')?.formula).toBe(
      'ROC = EBIT LTM ÷ capital tangível',
    );
    expect(memory.steps.find((step) => step.name === 'earningsYield')?.formula).toBe(
      'EY = EBIT LTM ÷ EV',
    );
  });

  it('DET-03 keeps the three LTM terms with their documents when the EBIT comes from an ITR', () => {
    const memory = memoryOf();

    expect(memory.ebitTerms.map((term) => [term.term, term.value.toString()])).toEqual([
      ['ebitYtd', '100'],
      ['ebitAnnual', '400'],
      ['ebitPreviousYtd', '200'],
    ]);
    expect(memory.ebitTerms[2]?.document.referenceDate.toString()).toBe('2025-06-30');
    expect(memory.steps[0]?.formula).toBe(
      'EBIT LTM = EBIT acumulado no ano + EBIT do último exercício − ' +
        'EBIT acumulado no mesmo período do ano anterior',
    );
  });

  it('DET-03 keeps a single annual term when the EBIT comes from a DFP', () => {
    const dfp = aSourceDocument({ type: 'ANNUAL', referenceDate: localDate('2025-12-31') });
    const company = anEligibleCompany({
      provenance: aCalculationProvenance({
        document: dfp,
        ebitTerms: [anEbitTerm({ document: dfp })],
      }),
    });

    const memory = memoryOf(company);

    expect(memory.ebitTerms).toEqual([
      { term: 'ebitAnnual', value: decimal('300'), document: dfp },
    ]);
    expect(memory.steps[0]?.formula).toBe('EBIT LTM = EBIT do exercício (DFP)');
  });

  it('DET-03 writes the tangible capital and net debt formulas the stored parameters used', () => {
    const defaults = memoryOf();
    const adjusted = memoryOf(
      anEligibleCompany(),
      aScreeningParameters({
        floorNegativeWorkingCapital: false,
        includeLeasesInDebt: true,
        includeMinorityInterestInEv: true,
      }),
    );

    const formulaOf = (memory: ReturnType<typeof memoryOf>, name: string) =>
      memory.steps.find((step) => step.name === name)?.formula;
    expect(formulaOf(defaults, 'tangibleCapital')).toBe(
      'Capital tangível = max(CGL; 0) + imobilizado',
    );
    expect(formulaOf(adjusted, 'tangibleCapital')).toBe('Capital tangível = CGL + imobilizado');
    expect(formulaOf(defaults, 'netDebt')).toBe(
      'Dívida líquida = empréstimos de curto prazo + empréstimos de longo prazo − caixa − ' +
        'aplicações financeiras',
    );
    expect(formulaOf(adjusted, 'netDebt')).toBe(
      'Dívida líquida = empréstimos de curto prazo + empréstimos de longo prazo − caixa − ' +
        'aplicações financeiras + arrendamentos + participação de minoritários',
    );
  });

  it('DET-04 keeps the ROC position, EY position, score, final position and decile', () => {
    const memory = memoryOf();

    expect(memory.positions).toEqual({
      rocPosition: 3,
      eyPosition: 1,
      combinedRank: 4,
      finalPosition: 1,
      decile: 2,
    });
  });
});
