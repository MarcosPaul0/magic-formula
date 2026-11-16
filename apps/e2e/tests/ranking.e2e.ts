import { fileURLToPath } from 'node:url';

import { expect, type Page, test } from '@playwright/test';

const fixture = (path: string) =>
  fileURLToPath(new URL(`../../api/test/fixtures/${path}`, import.meta.url));

const FIXTURES = [
  fixture('cvm/cad_cia_aberta.csv'),
  fixture('cvm/fca_cia_aberta_2026.zip'),
  fixture('cvm/dfp_cia_aberta_2025.zip'),
  fixture('cvm/itr_cia_aberta_2026.zip'),
  fixture('b3/COTAHIST_D27102026.ZIP'),
  fixture('b3/ClassifSetorial.zip'),
];

/** O último pregão das fixtures: a data-base do cálculo sem data (SNP-10). */
const LAST_SESSION = '2026-10-27';

/** RNF-LEG-01, palavra por palavra. */
const RNF_LEG_01 =
  "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.";

const PERCENT = /\d+,\d{2}%/;

async function openRankingFromMenu(page: Page) {
  await page.goto('/');
  await page.getByRole('link', { name: 'Ranking', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ranking' })).toBeVisible();
}

async function calculateRanking(page: Page) {
  await page.getByRole('button', { name: 'Calcular ranking' }).click();
  await expect(page.getByText('Data-base', { exact: true })).toBeVisible({ timeout: 30_000 });
}

/** O ticker da primeira linha do ranking, que está no Top 30. */
async function firstTicker(page: Page): Promise<string> {
  const ticker = await page.getByRole('row').nth(1).getByRole('link').first().textContent();
  return ticker?.trim() ?? '';
}

// Os testes dividem os dados e o snapshot que o beforeAll importa e calcula.
test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage({ baseURL: 'http://localhost:5173' });
  await page.goto('/dados');
  await page.getByLabel('Selecionar arquivos').setInputFiles(FIXTURES);
  const confirm = page.getByRole('button', { name: 'Confirmar importação' });
  await expect(confirm).toBeEnabled({ timeout: 60_000 });
  await confirm.click();
  await expect(page.getByText('Importação concluída', { exact: true })).toBeVisible({
    timeout: 60_000,
  });
  // Cada teste roda sozinho (`-g`): o snapshot existe antes de qualquer um deles.
  await page.goto('/ranking');
  await calculateRanking(page);
  await page.close();
});

test('WEB-12 calculates the ranking, sees the Top 30 with ROC and EY, opens a memory and exports the CSV', async ({
  page,
}) => {
  await openRankingFromMenu(page);

  await calculateRanking(page);

  const topRow = page.getByRole('row').filter({ hasText: 'Top 30' }).first();
  await expect(topRow).toBeVisible();
  const topCells = await topRow.getByRole('cell').allTextContents();
  expect(topCells.filter((cell) => PERCENT.test(cell)).length).toBeGreaterThanOrEqual(2);

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Exportar CSV' }).click();
  expect((await download).suggestedFilename()).toBe(`ranking-${LAST_SESSION}.csv`);

  const ticker = await firstTicker(page);
  await page.getByRole('link', { name: ticker, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/ranking/${ticker}\\?snapshot=`));
  await expect(
    page.getByRole('heading', { level: 1, name: new RegExp(`^${ticker} · `) }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Passos do cálculo' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver na CVM' }).first()).toHaveAttribute(
    'target',
    '_blank',
  );
  await expect(page.getByRole('table', { name: 'Histórico de posição' })).toBeVisible();
});

test('WEB-20 has no horizontal page scroll on /ranking at 360 px, and the table scrolls inside its container', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/ranking');
  await expect(page.getByRole('row').nth(1)).toBeVisible();

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const container = page.locator('[data-slot="table-container"]').first();
  const table = await container.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
    overflowX: getComputedStyle(element).overflowX,
  }));

  expect(pageWidth).toBeLessThanOrEqual(360);
  expect(table.scroll).toBeGreaterThan(table.client);
  expect(table.overflowX).toBe('auto');

  const ticker = await firstTicker(page);
  for (const route of ['/ranking/comparacao', `/ranking/${ticker}`]) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[data-slot="card"]').first()).toBeVisible();

    const routeWidth = await page.evaluate(() => document.documentElement.scrollWidth);

    expect(routeWidth, route).toBeLessThanOrEqual(360);
  }
});

test('LEG-01 shows the legal disclaimer on /ranking, /ranking/comparacao and /ranking/:ticker', async ({
  page,
}) => {
  await page.goto('/ranking');
  await expect(page.getByRole('row').nth(1)).toBeVisible();
  const ticker = await firstTicker(page);
  const routes = ['/ranking', '/ranking/comparacao', `/ranking/${ticker}`];

  for (const route of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await expect(page.getByRole('note'), route).toHaveText(RNF_LEG_01);
  }
});
