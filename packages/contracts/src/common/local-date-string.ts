import { z } from 'zod';

/** backend-nestjs.md: data de negócio viaja como `YYYY-MM-DD`. */
export const LocalDateStringSchema = z.iso.date();
