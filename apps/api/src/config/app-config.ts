import { type Env, parseEnv } from './env.schema.js';

/** backend-nestjs.md: só `config/` lê `process.env`. */
export function loadAppConfig(): Env {
  return parseEnv(process.env);
}
