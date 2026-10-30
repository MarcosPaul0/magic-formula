import { z } from 'zod';

import { status } from './status.js';

export const HealthResponseSchema = z.object({ status });
