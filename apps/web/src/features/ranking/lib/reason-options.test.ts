import { describe, expect, it } from 'vitest';

import { reasonOptions } from './reason-options';

import { anExcludedCompany, aReasonCatalog } from '@/test/screening-api';

describe('RF-UNI-04 reasonOptions', () => {
  it('WEB-04 lists the reasons of the catalog, with the count derived from the list', () => {
    const options = reasonOptions(aReasonCatalog(), [
      anExcludedCompany({ reasonCode: 'baixa_liquidez' }),
      anExcludedCompany({ reasonCode: 'baixa_liquidez' }),
      anExcludedCompany({ reasonCode: 'nao_listada', reasonText: 'Texto da empresa' }),
    ]);

    expect(options).toHaveLength(12);
    expect(options[0]).toEqual({
      reason: 'nao_listada',
      text: 'Empresa sem registro ativo na CVM',
      count: 1,
    });
    expect(options.find(({ reason }) => reason === 'baixa_liquidez')?.count).toBe(2);
    expect(options.find(({ reason }) => reason === 'ev_nao_positivo')).toEqual({
      reason: 'ev_nao_positivo',
      text: 'Valor da empresa zero ou negativo',
      count: 0,
    });
  });
});
