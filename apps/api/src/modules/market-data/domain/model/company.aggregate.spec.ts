import { describe, expect, it } from 'vitest';

import { aCompany, companyProps } from '../../../../../test/builders/company.builder.js';
import { Company } from './company.aggregate.js';

describe('Company', () => {
  it('keeps the cadastre fields and uses the CNPJ as identity', () => {
    const company = aCompany();

    expect(company.id).toBe('84429695000111');
    expect(company.cnpj.toFormatted()).toBe('84.429.695/0001-11');
    expect(company.cvmCode).toBe('5410');
    expect(company.legalName).toBe('WEG SA');
    expect(company.tradeName).toBe('WEG SA');
    expect(company.sector).toBe('Emp. Adm. Part. - Máqs., Equip., Veíc. e Peças');
    expect(company.status).toBe('ATIVO');
    expect(company.issuerStatus).toBe('FASE OPERACIONAL');
  });

  it('tells a cancelled company from an active one', () => {
    expect(aCompany({ status: 'CANCELADA' }).isCancelled).toBe(true);
    expect(aCompany({ status: 'ATIVO' }).isCancelled).toBe(false);
  });

  it.each([
    ['legalName', { legalName: '' }],
    ['cvmCode', { cvmCode: '' }],
  ])('rejects an empty %s', (_field, overrides) => {
    const result = Company.create(companyProps(overrides));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_INVALID_COMPANY');
  });

  it('restores without validating', () => {
    expect(Company.restore(companyProps({ legalName: '' })).legalName).toBe('');
  });
});
