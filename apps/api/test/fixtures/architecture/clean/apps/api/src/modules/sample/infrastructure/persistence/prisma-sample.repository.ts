import { PrismaClient } from '@prisma/client';

import { sampleAggregate } from '../../domain/sample.aggregate.js';

export const repository = [PrismaClient, sampleAggregate];
