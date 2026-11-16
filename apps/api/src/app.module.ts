import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';

import { type DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ServeStaticModule, type ServeStaticModuleOptions } from '@nestjs/serve-static';
import { LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';

import type { Env } from './config/env.schema.js';
import { MarketDataModule } from './modules/market-data/index.js';
import { PortfolioModule } from './modules/portfolio/index.js';
import { ScreeningModule } from './modules/screening/index.js';
import { SharedModule } from './shared/shared.module.js';

export type LogDestination = DestinationStream;

export interface AppModuleOptions {
  /** Destino das linhas de log; padrão é o stdout. Os testes passam um coletor. */
  readonly logDestination?: LogDestination;
}

const REQUEST_ID_HEADER = 'x-request-id';

/** API-13: reaproveita o id enviado pelo cliente ou gera um, e devolve no header da resposta. */
function requestIdOf(request: IncomingMessage, response: ServerResponse): string {
  const sent = request.headers[REQUEST_ID_HEADER];
  const requestId = typeof sent === 'string' && sent.length > 0 ? sent : randomUUID();
  response.setHeader(REQUEST_ID_HEADER, requestId);
  return requestId;
}

/** API-15: em produção a API serve a web compilada, com fallback SPA fora de `/api`. */
function webAppServing(config: ConfigService<Env, true>): ServeStaticModuleOptions[] {
  if (config.get('NODE_ENV', { infer: true }) !== 'production') return [];
  return [
    {
      rootPath: resolve(config.get('WEB_DIST_DIR', { infer: true })),
      exclude: ['/api/{*path}'],
    },
  ];
}

/** Raiz da composição. O env chega já validado por `parseEnv` (API-11). */
@Module({})
export class AppModule {
  static forRoot(env: Env, options: AppModuleOptions = {}): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [() => env],
        }),
        LoggerModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (config: ConfigService<Env, true>) => {
            const httpLogOptions = {
              level: config.get('LOG_LEVEL', { infer: true }),
              genReqId: requestIdOf,
            };
            return {
              pinoHttp: options.logDestination
                ? [httpLogOptions, options.logDestination]
                : httpLogOptions,
            };
          },
        }),
        EventEmitterModule.forRoot(),
        ServeStaticModule.forRootAsync({ inject: [ConfigService], useFactory: webAppServing }),
        SharedModule,
        MarketDataModule,
        ScreeningModule,
        PortfolioModule,
      ],
    };
  }
}
