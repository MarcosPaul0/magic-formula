import { type DynamicModule, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';

import type { Env } from './config/env.schema.js';
import { SharedModule } from './shared/shared.module.js';

/** Raiz da composição. O env chega já validado por `parseEnv` (API-11). */
@Module({})
export class AppModule {
  static forRoot(env: Env): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          skipProcessEnv: true,
          load: [() => env],
        }),
        EventEmitterModule.forRoot(),
        SharedModule,
      ],
    };
  }
}
