import { fileURLToPath } from 'node:url';

import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

const fixture = (path: string) =>
  fileURLToPath(new URL(`../../api/test/fixtures/${path}`, import.meta.url));

/** Nove empresas aptas com os parâmetros padrão em 30/10/2026 (`test/fixtures/README.md`). */
const FIXTURES = [
  fixture('e2e/cvm/cad_cia_aberta.csv'),
  fixture('e2e/cvm/fca_cia_aberta_2026.zip'),
  fixture('e2e/cvm/dfp_cia_aberta_2025.zip'),
  fixture('e2e/cvm/itr_cia_aberta_2026.zip'),
  fixture('e2e/b3/COTAHIST_A2026.ZIP'),
  fixture('b3/ClassifSetorial.zip'),
];

const PLAN_URL = '/api/v1/portfolio-plan';
const HOLIDAYS_URL = '/api/v1/b3-holidays';

/** Livro p. 104, Passo 6: cada posição é mantida por 12 meses. */
const HOLDING_PERIOD_MONTHS = 12;
/** SCH-05: 100.000 em 5 lotes de 6 ações. */
const TRANCHE_SIZE = 6;
const TRANCHE_CAPITAL = 20_000;

/** RNF-LEG-01, palavra por palavra. */
const RNF_LEG_01 =
  "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.";

/** O plano de SCH-05, começando hoje (o padrão da API). */
const A_PLAN_REQUEST = {
  totalCapital: '100000',
  targetPortfolioSize: 30,
  trancheIntervalMonths: 2,
  taxRegime: 'BR',
  additionalContributionPerReplacement: '0',
  keepIfStillTopRanked: true,
  allowFractionalShares: true,
  isAcknowledged: true,
};

/** WEB-03 e WEB-04 medem as telas de um plano com o lote 1 recomendado, criado pela API. */
async function ensureRecommendedTranche(request: APIRequestContext) {
  const plan = await request.get(PLAN_URL);
  if (plan.status() === 404) {
    expect((await request.post(PLAN_URL, { data: A_PLAN_REQUEST })).status()).toBe(201);
  }
  const tranche = await request.get(`${PLAN_URL}/tranches/1`);
  const body = (await tranche.json()) as { readonly recommendation: unknown };
  if (body.recommendation !== null) return;
  expect((await request.post(`${PLAN_URL}/tranches/1/recommendation`)).status()).toBe(201);
}

/** WEB-07 cria o plano pela tela: o plano que outro teste deixou (sem compras) sai antes. */
async function removePlanWithoutPurchases(request: APIRequestContext) {
  const response = await request.delete(PLAN_URL);
  expect([204, 404], 'o plano existente já tem compras e não pode ser excluído').toContain(
    response.status(),
  );
}

/** `R$ 19.987,50` (pt-BR) em 19987.5. */
function moneyValue(text: string): number {
  return Number(text.replace(/[^\d,]/g, '').replace(',', '.'));
}

/** `dd/mm/aaaa` da tela em `aaaa-mm-dd`. */
function isoDate(shown: string): string {
  const [day, month, year] = shown.trim().split('/');
  return `${year ?? ''}-${month ?? ''}-${day ?? ''}`;
}

/** Como `LocalDate.plusMonths`: o dia que não existe no mês de destino vira o último dia dele. */
function plusMonths(date: string, months: number): Date {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay)));
}

async function holidaysOf(request: APIRequestContext, years: readonly number[]) {
  const dates = new Set<string>();
  for (const year of years) {
    const response = await request.get(`${HOLIDAYS_URL}?year=${String(year)}`);
    const holidays = (await response.json()) as readonly { readonly date: string }[];
    for (const { date } of holidays) dates.add(date);
  }
  return dates;
}

/** BUY-02: a venda prevista é a compra + 12 meses, movida para o próximo dia útil da B3. */
async function expectedPlannedSale(request: APIRequestContext, purchaseDate: string) {
  const date = plusMonths(purchaseDate, HOLDING_PERIOD_MONTHS);
  const year = date.getUTCFullYear();
  const holidays = await holidaysOf(request, [year, year + 1]);
  const isBusinessDay = (day: Date) =>
    day.getUTCDay() !== 0 && day.getUTCDay() !== 6 && !holidays.has(day.toISOString().slice(0, 10));
  while (!isBusinessDay(date)) date.setUTCDate(date.getUTCDate() + 1);
  const iso = date.toISOString().slice(0, 10);
  const [isoYear, month, day] = iso.split('-');
  return `${day ?? ''}/${month ?? ''}/${isoYear ?? ''}`;
}

async function expectNoHorizontalPageScroll(page: Page, route: string) {
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth, route).toBeLessThanOrEqual(360);
}

/** Cada tabela rola dentro do próprio contêiner, nunca a página. */
async function tableContainers(page: Page) {
  return page.locator('[data-slot="table-container"]').evaluateAll((elements) =>
    elements.map((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
      overflowX: getComputedStyle(element).overflowX,
    })),
  );
}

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
  await page.close();
});

test('WEB-07 creates the plan, generates tranche 1, confirms it with the suggested values and sees the active positions', async ({
  page,
  request,
}) => {
  await removePlanWithoutPurchases(request);
  await page.goto('/');
  await page.getByRole('link', { name: 'Carteira', exact: true }).click();
  await page.getByRole('link', { name: 'Criar plano' }).click();

  await page.getByLabel('Capital total (R$)').fill('100000');
  await expect(page.getByLabel('Número de ações')).toHaveValue('30');
  await expect(page.getByRole('combobox', { name: 'Intervalo entre lotes' })).toHaveText('2 meses');
  await page.getByRole('checkbox', { name: 'Li e entendi os pontos acima' }).check();
  await page.getByRole('button', { name: 'Criar plano' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Carteira' })).toBeVisible();
  await page.getByRole('link', { name: 'Lote 1', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar recomendação' }).click();
  const recommendation = page.getByRole('table', { name: 'Recomendação do lote' });
  await expect(recommendation).toBeVisible({ timeout: 30_000 });
  await expect(recommendation.getByRole('row')).toHaveCount(TRANCHE_SIZE + 1);
  const summary = (label: string) =>
    page
      .locator('dt', { hasText: new RegExp(`^${label}$`) })
      .locator('xpath=following-sibling::dd');
  await expect(summary('Capital do lote')).toHaveText(/^R\$\s20\.000,00$/);
  const total = moneyValue(await summary('Total').innerText());
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(TRANCHE_CAPITAL);

  await page.getByRole('button', { name: 'Confirmar lote com os valores sugeridos' }).click();
  await expect(page.getByRole('table', { name: 'Compras confirmadas' })).toBeVisible();
  await page.getByRole('link', { name: 'Voltar para a carteira' }).click();

  const positions = page.getByRole('table', { name: 'Posições ativas' });
  await expect(positions.getByRole('row')).toHaveCount(TRANCHE_SIZE + 1);
  await expect(
    page.getByRole('table', { name: 'Cronograma de lotes' }).getByRole('row').nth(1),
  ).toContainText('Comprado');
  const [purchaseCell, saleCell] = await Promise.all([
    positions.getByRole('row').nth(1).getByRole('cell').nth(2).innerText(),
    positions.getByRole('row').nth(1).getByRole('cell').nth(6).innerText(),
  ]);
  expect(saleCell.trim()).toBe(await expectedPlannedSale(request, isoDate(purchaseCell)));
});

test('WEB-03 shows the legal disclaimer on /carteira, /carteira/novo-plano and /carteira/lotes/1', async ({
  page,
  request,
}) => {
  await ensureRecommendedTranche(request);

  for (const route of ['/carteira', '/carteira/novo-plano', '/carteira/lotes/1']) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await expect(page.getByRole('note'), route).toHaveText(RNF_LEG_01);
  }
});

test('WEB-04 has no horizontal page scroll on /carteira and /carteira/lotes/1 at 360 px; tables scroll inside their container', async ({
  page,
  request,
}) => {
  await ensureRecommendedTranche(request);
  await page.setViewportSize({ width: 360, height: 800 });

  await page.goto('/carteira');
  await expect(page.getByRole('table', { name: 'Cronograma de lotes' })).toBeVisible();
  await expectNoHorizontalPageScroll(page, '/carteira');
  for (const container of await tableContainers(page)) {
    expect(container.overflowX).toBe('auto');
  }

  await page.goto('/carteira/lotes/1');
  const recommendation = page.getByRole('table', { name: 'Recomendação do lote' });
  await expect(recommendation).toBeVisible();
  await expectNoHorizontalPageScroll(page, '/carteira/lotes/1');
  const table = await recommendation.locator('xpath=..').evaluate((element) => ({
    slot: element.getAttribute('data-slot'),
    scroll: element.scrollWidth,
    client: element.clientWidth,
    overflowX: getComputedStyle(element).overflowX,
  }));
  expect(table.slot).toBe('table-container');
  expect(table.scroll).toBeGreaterThan(table.client);
  expect(table.overflowX).toBe('auto');
});
