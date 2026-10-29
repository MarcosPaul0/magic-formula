import { type INestApplication, VersioningType } from '@nestjs/common';
import { Logger } from 'nestjs-pino';

import { ProblemDetailsFilter } from './shared/presentation/http/problem-details.filter.js';

/** Mesmo bootstrap HTTP em `main.ts` e nos testes de integração. */
export function configureApp(app: INestApplication): INestApplication {
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalFilters(new ProblemDetailsFilter());
  return app;
}
