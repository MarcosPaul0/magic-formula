import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { type DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { LoggerModule } from 'nestjs-pino';
import type { DestinationStream } from 'pino';

import type { Env } from './config/env.schema.js';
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
        SharedModule,
      ],
    };
  }
}
