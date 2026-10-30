import { join } from 'node:path';

import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';

import { APP_VERSION } from '../config/app-version.js';
import type { Env } from '../config/env.schema.js';
import { SystemClock } from './infrastructure/clock/system-clock.js';
import { NestDomainEventPublisher } from './infrastructure/events/nest-domain-event-publisher.js';
import { FileStorage } from './infrastructure/files/file-storage.js';
import { HttpDownloader } from './infrastructure/http/http-downloader.js';
import { PrismaService } from './infrastructure/prisma/prisma.service.js';
import { PrismaUnitOfWork } from './infrastructure/prisma/transaction.js';
import { HealthController } from './presentation/http/health.controller.js';
import {
  CLOCK,
  DATABASE_PROBE,
  DOMAIN_EVENT_PUBLISHER,
  FILE_STORAGE,
  HTTP_DOWNLOADER,
  UNIT_OF_WORK,
} from './shared.tokens.js';

/** backend-nestjs.md: infraestrutura transversal disponível para todos os contextos. */
@Global()
@Module({
  controllers: [HealthController],
  providers: [
    {
      provide: PrismaService,
      useFactory: (config: ConfigService<Env, true>) =>
        new PrismaService(config.get('DATABASE_URL', { infer: true })),
      inject: [ConfigService],
    },
    { provide: DATABASE_PROBE, useExisting: PrismaService },
    {
      provide: UNIT_OF_WORK,
      useFactory: (prisma: PrismaService) => new PrismaUnitOfWork(prisma),
      inject: [PrismaService],
    },
    { provide: CLOCK, useFactory: () => new SystemClock() },
    {
      provide: DOMAIN_EVENT_PUBLISHER,
      useFactory: (emitter: EventEmitter2) => new NestDomainEventPublisher(emitter),
      inject: [EventEmitter2],
    },
    {
      provide: HTTP_DOWNLOADER,
      useFactory: (config: ConfigService<Env, true>) =>
        new HttpDownloader({
          version: APP_VERSION,
          directory: join(config.get('RAW_DATA_DIR', { infer: true }), 'downloads'),
        }),
      inject: [ConfigService],
    },
    {
      provide: FILE_STORAGE,
      useFactory: (config: ConfigService<Env, true>) =>
        new FileStorage(config.get('RAW_DATA_DIR', { infer: true })),
      inject: [ConfigService],
    },
  ],
  exports: [
    PrismaService,
    UNIT_OF_WORK,
    CLOCK,
    DOMAIN_EVENT_PUBLISHER,
    HTTP_DOWNLOADER,
    FILE_STORAGE,
  ],
})
export class SharedModule {}
