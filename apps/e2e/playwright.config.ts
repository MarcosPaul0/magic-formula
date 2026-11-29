import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

/**
 * A API dos testes nunca toca em `data/app.db` nem nas fontes reais. Os workers relêem este
 * arquivo; a variável faz todos verem a mesma pasta temporária criada pelo processo principal.
 */
const e2eDataDir = (process.env.MF_E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'mf-e2e-')));

/** Fluxos críticos na web real: API e web em modo dev, só Chromium. */
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.ts',
  globalTeardown: './global-teardown.ts',
  // Os testes dividem a mesma API e o mesmo banco: importações e parâmetros não podem se cruzar.
  workers: 1,
  forbidOnly: isCI,
  reporter: isCI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  // A carteira importa as fixtures de `e2e/`, com o último pregão em 30/10/2026: depois delas, a
  // data-base padrão e as contagens que o ranking e o universo conferem mudariam. Com um worker,
  // os projetos rodam na ordem da lista, então a carteira vem por último.
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/portfolio.e2e.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'portfolio',
      testMatch: '**/portfolio.e2e.ts',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      // O script `dev` aplica as migrações no banco temporário antes de subir.
      command: 'pnpm --filter api dev',
      url: 'http://127.0.0.1:3000/api/health',
      // SPEC_DEVIATION: não reaproveita a API, ao contrário da web.
      // Reason: uma API de desenvolvimento já no ar gravaria o upload do teste em `data/app.db`.
      // Com a porta ocupada, o Playwright para e avisa.
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        DATABASE_URL: `file:${join(e2eDataDir, 'app.db')}`,
        RAW_DATA_DIR: join(e2eDataDir, 'raw'),
        MARKET_DATA_SCHEDULE_ENABLED: 'false',
      },
    },
    {
      command: 'pnpm --filter web dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
  ],
});
