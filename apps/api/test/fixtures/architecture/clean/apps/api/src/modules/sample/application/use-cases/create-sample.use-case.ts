import type { UnitOfWork } from '@mf/shared-kernel';

import { sampleAggregate } from '../../domain/sample.aggregate.js';
import type { OtherProvider } from '../ports/other-provider.port.js';

export type CreateSampleDependencies = [UnitOfWork, OtherProvider];
export const createSample = sampleAggregate;
