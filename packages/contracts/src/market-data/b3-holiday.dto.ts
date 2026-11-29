import { z } from 'zod';

import { LocalDateStringSchema } from '../common/local-date-string.js';

const MAX_DESCRIPTION_LENGTH = 100;

/** RF-CFG-02: `GET /api/v1/b3-holidays?year=AAAA`. */
export const B3HolidaysQuerySchema = z.object({
  year: z.coerce.number().int().min(1).max(9999),
});

export type B3HolidaysQuery = z.infer<typeof B3HolidaysQuerySchema>;

export const B3HolidaySchema = z.object({
  date: LocalDateStringSchema,
  description: z.string().trim().min(1).max(MAX_DESCRIPTION_LENGTH),
});

export type B3HolidayDto = z.infer<typeof B3HolidaySchema>;

export const B3HolidayListSchema = z.array(B3HolidaySchema);

/** HOL-02: `POST /api/v1/b3-holidays`. */
export const AddB3HolidayRequestSchema = B3HolidaySchema;

export type AddB3HolidayRequest = z.infer<typeof AddB3HolidayRequestSchema>;

/** HOL-03: `DELETE /api/v1/b3-holidays/:date`. */
export const B3HolidayDateParamSchema = LocalDateStringSchema;
