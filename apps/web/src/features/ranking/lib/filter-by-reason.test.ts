import { describe, expect, it } from 'vitest';

import { ALL_REASONS, filterByReason } from './filter-by-reason';

import { anExcludedCompany } from '@/test/screening-api';

const COMPANIES = [
  anExcludedCompany({ cnpj: '1', reasonCode: 'baixa_liquidez' }),
  anExcludedCompany({ cnpj: '2', reasonCode: 'dados_incompletos' }),
  anExcludedCompany({ cnpj: '3', reasonCode: 'baixa_liquidez' }),
];

describe('RF-UNI-04 filterByReason', () => {
  it('WEB-04 keeps only the companies with the chosen reason, in the received order', () => {
    const filtered = filterByReason(COMPANIES, 'baixa_liquidez');

    expect(filtered.map(({ cnpj }) => cnpj)).toEqual(['1', '3']);
  });

  it('WEB-04 keeps every company when no reason is chosen', () => {
    expect(filterByReason(COMPANIES, ALL_REASONS)).toEqual(COMPANIES);
  });

  it('WEB-09 returns nothing when no company has the reason', () => {
    expect(filterByReason(COMPANIES, 'ev_nao_positivo')).toEqual([]);
  });
});
