import { z } from 'zod';

/** backend-nestjs.md: decimal viaja como string, sem notação científica. */
export const DecimalStringSchema = z.string().regex(/^-?\d+(\.\d+)?$/);
