import { describe, expect, it } from 'vitest';

import { type SectorExclusionInput, SectorExclusionPolicy } from './sector-exclusion.policy.js';

const BOOK_INPUT: SectorExclusionInput = {
  b3EconomicSector: undefined,
  cvmSector: undefined,
  excludedSectors: ['FINANCIAL', 'UTILITIES'],
};

function evaluate(overrides: Partial<SectorExclusionInput>) {
  return SectorExclusionPolicy.evaluate({ ...BOOK_INPUT, ...overrides });
}

const KEPT = { kind: 'kept', isUndefinedSector: false };
const FINANCIAL = { kind: 'excluded', group: 'FINANCIAL' };
const UTILITIES = { kind: 'excluded', group: 'UTILITIES' };

describe('RF-UNI-02 SectorExclusionPolicy', () => {
  it('UNI-06 excludes the B3 Financeiro sector', () => {
    expect(evaluate({ b3EconomicSector: 'Financeiro' })).toEqual(FINANCIAL);
  });

  it('UNI-06 keeps the B3 Financeiro sector when it is reincluded', () => {
    const result = evaluate({ b3EconomicSector: 'Financeiro', excludedSectors: ['UTILITIES'] });

    expect(result).toEqual(KEPT);
  });

  it('UNI-06 lets the B3 classification win over the CVM sector', () => {
    const result = evaluate({ b3EconomicSector: 'Bens Industriais', cvmSector: 'Bancos' });

    expect(result).toEqual(KEPT);
  });

  it('UNI-07 excludes the B3 Utilidade Pública sector', () => {
    expect(evaluate({ b3EconomicSector: 'Utilidade Pública' })).toEqual(UTILITIES);
  });

  it('UNI-07 keeps the B3 Utilidade Pública sector when it is reincluded', () => {
    const result = evaluate({
      b3EconomicSector: 'Utilidade Pública',
      excludedSectors: ['FINANCIAL'],
    });

    expect(result).toEqual(KEPT);
  });

  it.each([
    ['Bancos'],
    ['Seguradoras e Corretoras'],
    ['Intermediação Financeira'],
    ['Securitização de Recebíveis'],
    ['Arrendamento Mercantil'],
    ['Crédito Imobiliário'],
    ['Bolsas de Valores/Mercadorias e Futuros'],
    ['Factoring'],
  ])('UNI-08 excludes the CVM sector %s and its holding variant as financial', (sector) => {
    expect(evaluate({ cvmSector: sector })).toEqual(FINANCIAL);
    expect(evaluate({ cvmSector: `Emp. Adm. Part. - ${sector}` })).toEqual(FINANCIAL);
  });

  it.each([['Energia Elétrica'], ['Saneamento, Serv. Água e Gás']])(
    'UNI-08 excludes the CVM sector %s and its holding variant as utilities',
    (sector) => {
      expect(evaluate({ cvmSector: sector })).toEqual(UTILITIES);
      expect(evaluate({ cvmSector: `Emp. Adm. Part. - ${sector}` })).toEqual(UTILITIES);
    },
  );

  it('UNI-08 keeps a CVM group when it is reincluded', () => {
    const financial = evaluate({ cvmSector: 'Bancos', excludedSectors: ['UTILITIES'] });
    const utilities = evaluate({ cvmSector: 'Energia Elétrica', excludedSectors: ['FINANCIAL'] });

    expect(financial).toEqual(KEPT);
    expect(utilities).toEqual(KEPT);
  });

  it.each([
    ['Metalurgia e Siderurgia'],
    ['Emp. Adm. Part. - Const. Civil, Mat. Const. e Decoração'],
    ['Emp. Adm. Part. - Metalurgia e Siderurgia'],
  ])('UNI-08 keeps the CVM sector %s, which is not on the list', (cvmSector) => {
    expect(evaluate({ cvmSector })).toEqual(KEPT);
  });

  it('UNI-08 keeps a company without any sector', () => {
    expect(evaluate({})).toEqual(KEPT);
  });

  it('UNI-20 keeps and marks the sector without a main one when there is no B3 classification', () => {
    const result = evaluate({ cvmSector: 'Emp. Adm. Part. - Sem Setor Principal' });

    expect(result).toEqual({ kind: 'kept', isUndefinedSector: true });
  });

  it('UNI-20 does not mark the company when it has a B3 classification', () => {
    const result = evaluate({
      b3EconomicSector: 'Bens Industriais',
      cvmSector: 'Emp. Adm. Part. - Sem Setor Principal',
    });

    expect(result).toEqual(KEPT);
  });
});
