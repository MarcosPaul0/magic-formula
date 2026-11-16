import { describe, expect, it } from 'vitest';

import {
  AddB3HolidayRequestSchema,
  B3HolidayDateParamSchema,
  B3HolidayListSchema,
  B3HolidaysQuerySchema,
} from './b3-holiday.dto.js';

describe('RF-CFG-02 B3 holiday DTOs', () => {
  it('coerces the year of the query string', () => {
    expect(B3HolidaysQuerySchema.parse({ year: '2027' })).toEqual({ year: 2027 });
  });

  it('rejects a missing or non-integer year', () => {
    expect(B3HolidaysQuerySchema.safeParse({}).success).toBe(false);
    expect(B3HolidaysQuerySchema.safeParse({ year: '2026.5' }).success).toBe(false);
    expect(B3HolidaysQuerySchema.safeParse({ year: 'abc' }).success).toBe(false);
  });

  it('accepts a request with an ISO date and a trimmed description', () => {
    expect(
      AddB3HolidayRequestSchema.parse({ date: '2028-01-03', description: '  Feriado local ' }),
    ).toEqual({ date: '2028-01-03', description: 'Feriado local' });
  });

  it('rejects a date outside AAAA-MM-DD, a nonexistent date and a blank description', () => {
    expect(
      AddB3HolidayRequestSchema.safeParse({ date: '03/01/2028', description: 'A' }).success,
    ).toBe(false);
    expect(
      AddB3HolidayRequestSchema.safeParse({ date: '2028-02-30', description: 'A' }).success,
    ).toBe(false);
    expect(
      AddB3HolidayRequestSchema.safeParse({ date: '2028-01-03', description: '   ' }).success,
    ).toBe(false);
  });

  it('validates the date of the path and the list response', () => {
    expect(B3HolidayDateParamSchema.safeParse('2026-12-25').success).toBe(true);
    expect(B3HolidayDateParamSchema.safeParse('25-12-2026').success).toBe(false);
    expect(B3HolidayListSchema.parse([{ date: '2026-12-25', description: 'Natal' }])).toEqual([
      { date: '2026-12-25', description: 'Natal' },
    ]);
  });
});
