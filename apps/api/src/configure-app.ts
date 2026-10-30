import { type INestApplication, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { cleanupOpenApiDoc } from 'nestjs-zod';

import type { Env } from './config/env.schema.js';
import { ProblemDetailsFilter } from './shared/presentation/http/problem-details.filter.js';

/** Mesmo bootstrap HTTP em `main.ts` e nos testes de integração. */
export function configureApp(app: INestApplication, env: Env): INestApplication {
  app.useLogger(app.get(Logger));
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalFilters(new ProblemDetailsFilter());
  if (env.NODE_ENV !== 'production') setUpOpenApiDocs(app);
  return app;
}

/** API-14 / backend-nestjs.md: documentação OpenAPI só fora de produção. */
function setUpOpenApiDocs(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Fórmula Mágica B3 — API')
    .setDescription('API local do sistema da Fórmula Mágica para a B3.')
    .setVersion('1')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, cleanupOpenApiDoc(document));
}
