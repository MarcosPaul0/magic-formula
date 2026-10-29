import { Controller, Get, HttpStatus, Inject, Res, VERSION_NEUTRAL } from '@nestjs/common';
import type { Response } from 'express';

import { type HealthResponse, HealthResponseSchema } from '@mf/contracts';

import { DATABASE_PROBE } from '../../shared.tokens.js';

/** Verificação de conectividade com o banco, implementada pela infraestrutura via DI. */
export interface DatabaseProbe {
  ping(): Promise<void>;
}

/** API-01/API-02: `GET /api/health`, fora do versionamento de URI. */
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(@Inject(DATABASE_PROBE) private readonly database: DatabaseProbe) {}

  @Get()
  async check(@Res({ passthrough: true }) response: Response): Promise<HealthResponse> {
    try {
      await this.database.ping();
      return HealthResponseSchema.parse({ status: 'ok', database: 'up' });
    } catch {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
      return HealthResponseSchema.parse({ status: 'error', database: 'down' });
    }
  }
}
