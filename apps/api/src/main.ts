import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';
import { loadAppConfig } from './config/app-config.js';
import { configureApp } from './configure-app.js';

// API-11: env inválido lança aqui e o processo não sobe.
const env = loadAppConfig();
const app = await NestFactory.create(AppModule.forRoot(env), { bufferLogs: true });
configureApp(app, env);
// API-12: sem HOST, escuta só em 127.0.0.1 (padrão do env.schema).
await app.listen(env.PORT, env.HOST);
