import { z } from 'zod';

import { RecommendationItemSchema } from './recommendation-item.dto.js';

/** DEV-01, DEV-02: resposta de "Não comprei"; `null` quando não há outra empresa apta. */
export const NotBoughtResponseSchema = z.object({
  substitute: RecommendationItemSchema.nullable(),
});

export type NotBoughtResponse = z.infer<typeof NotBoughtResponseSchema>;
