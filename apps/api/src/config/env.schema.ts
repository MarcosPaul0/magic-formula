import { validateCronExpression } from 'cron';
import { z } from 'zod';

/** SCH-05: a expressão é validada aqui, para o boot falhar em vez do job nunca disparar. */
const cronExpression = (defaultExpression: string) =>
  z
    .string()
    .default(defaultExpression)
    .refine((expression) => validateCronExpression(expression).valid, {
      error: 'expressão cron inválida',
    });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // RNF-SEG-02: sem HOST, a API escuta só na interface local.
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  // Relativo a apps/api: o banco fica em <raiz>/data/app.db.
  DATABASE_URL: z.string().startsWith('file:').default('file:../../data/app.db'),
  // Relativo a apps/api: os arquivos brutos ficam em <raiz>/data/raw.
  RAW_DATA_DIR: z.string().min(1).default('../../data/raw'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  WEB_DIST_DIR: z.string().min(1).default('../web/dist'),
  // SCH-03: `z.coerce.boolean` leria a string "false" como verdadeira.
  MARKET_DATA_SCHEDULE_ENABLED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  // SCH-01 e SCH-02: no fuso America/Sao_Paulo.
  MARKET_DATA_QUOTES_CRON: cronExpression('30 21 * * 1-5'),
  MARKET_DATA_CDI_CRON: cronExpression('45 21 * * *'),
  MARKET_DATA_CVM_CRON: cronExpression('0 6 * * 6'),
  MARKET_DATA_CVM_WINDOW_CRON: cronExpression('0 6 * * *'),
});

export type Env = z.infer<typeof EnvSchema>;

export type RawEnv = Readonly<Record<string, string | undefined>>;

/** API-11: env inválido impede o boot com uma mensagem que nomeia a variável. */
export function parseEnv(raw: RawEnv): Env {
  const result = EnvSchema.safeParse(raw);
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => `${issue.path.join('.')} (${issue.message})`);
  throw new Error(`Variável de ambiente inválida: ${problems.join('; ')}. Corrija o .env.`);
}
