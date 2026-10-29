import { Controller } from '@nestjs/common';

import type { HealthResponse } from '@mf/contracts';

import { createSample } from '../../application/use-cases/create-sample.use-case.js';
import { SampleNotFoundError } from '../../domain/errors/sample-not-found.error.js';

export type SampleResponse = HealthResponse;
export const controller = [Controller, createSample, SampleNotFoundError];
