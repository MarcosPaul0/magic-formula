import { describe, expect, it } from 'vitest';

import { reasonOptions } from './reason-options';

import { anExcludedCompany } from '@/test/screening-api';

describe('RF-UNI-04 reasonOptions', () => {
  it('WEB-04 lists the 12 reasons, with the count derived from the list', () => {
    const options = reasonOptions([
      anExcludedCompany({ reasonCode: 'baixa_liquidez' }),
      anExcludedCompany({ reasonCode: 'baixa_liquidez' }),
      anExcludedCompany({ reasonCode: 'nao_listada', reasonText: 'Sem registro' }),
    ]);

    expect(options).toHaveLength(12);
    expect(options[0]).toEqual({ reason: 'nao_listada', text: 'Sem registro', count: 1 });
    expect(options.find(({ reason }) => reason === 'baixa_liquidez')?.count).toBe(2);
    expect(options.find(({ reason }) => reason === 'ev_nao_positivo')).toEqual({
      reason: 'ev_nao_positivo',
      text: 'Valor da empresa zero ou negativo',
      count: 0,
    });
  });
});
