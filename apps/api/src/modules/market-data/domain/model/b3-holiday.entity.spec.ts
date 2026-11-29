import { describe, expect, it } from 'vitest';

import { localDate } from '../../../../../test/builders/dates.js';
import { HolidayAlreadyExistsError } from '../errors/holiday-already-exists.error.js';
import { HolidayNotFoundError } from '../errors/holiday-not-found.error.js';
import { B3Holiday } from './b3-holiday.entity.js';

describe('RF-CFG-02 B3Holiday', () => {
  it('HOL-05 rejects a Saturday with "DD/MM/AAAA é fim de semana; não precisa ser cadastrado"', () => {
    const result = B3Holiday.create({ date: localDate('2026-11-21'), description: 'Sábado' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('MARKET_DATA_HOLIDAY_ON_WEEKEND');
    expect(result.error.message).toBe('21/11/2026 é fim de semana; não precisa ser cadastrado');
  });

  it('HOL-05 rejects a Sunday', () => {
    const result = B3Holiday.create({ date: localDate('2026-11-22'), description: 'Domingo' });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.message).toBe('22/11/2026 é fim de semana; não precisa ser cadastrado');
  });

  it('HOL-05 accepts a weekday and keeps date and description', () => {
    const result = B3Holiday.create({
      date: localDate('2026-11-20'),
      description: 'Dia da Consciência Negra',
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.id).toBe('2026-11-20');
    expect(result.value.date.toString()).toBe('2026-11-20');
    expect(result.value.description).toBe('Dia da Consciência Negra');
  });

  it('HOL-04 describes a repeated date as "DD/MM/AAAA já é feriado" with a conflict code', () => {
    const error = new HolidayAlreadyExistsError(localDate('2026-12-25'));

    expect(error.code).toBe('MARKET_DATA_HOLIDAY_CONFLICT');
    expect(error.message).toBe('25/12/2026 já é feriado');
  });

  it('HOL-03 describes a missing holiday with a not-found code', () => {
    const error = new HolidayNotFoundError(localDate('2026-12-26'));

    expect(error.code).toBe('MARKET_DATA_HOLIDAY_NOT_FOUND');
    expect(error.message).toBe('26/12/2026 não está cadastrado como feriado');
  });
});
