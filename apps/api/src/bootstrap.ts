import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import type { Env } from './config/env.schema.js';
import { configureApp } from './configure-app.js';

/** Cria o app com a config já validada e escuta em `HOST:PORT`. */
export async function bootstrap(env: Env): Promise<INestApplication<Server>> {
  const app = await NestFactory.create<INestApplication<Server>>(AppModule.forRoot(env), {
    bufferLogs: true,
  });
  configureApp(app, env);
  // API-12: sem HOST, escuta só em 127.0.0.1 (padrão do env.schema).
  await app.listen(env.PORT, env.HOST);
  return app;
}
