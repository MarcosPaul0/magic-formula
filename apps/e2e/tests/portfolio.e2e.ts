import { fileURLToPath } from 'node:url';

import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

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

const PLAN_URL = '/api/v1/portfolio-plan';
const PARAMETERS_URL = '/api/v1/screening-parameters';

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

/**
 * As fixtures têm uma empresa no universo, WEGE3, com resultado entregue em 21/10/2026: a 6 dias
 * do pregão de 27/10, ela fica marcada como resultado recente e o padrão a bloqueia (REC-02).
 */
async function allowRecentResults(request: APIRequestContext) {
  const current = (await (await request.get(PARAMETERS_URL)).json()) as {
    readonly values: Record<string, unknown>;
  };
  const data = { ...current.values, blockRecentResults: false };
  expect((await request.put(PARAMETERS_URL, { data })).status()).toBe(200);
}

async function restoreDefaultParameters(request: APIRequestContext) {
  expect((await request.post(`${PARAMETERS_URL}/restore-defaults`)).status()).toBeLessThan(300);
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

// SPEC_DEVIATION: WEB-07 pede 6 posições ativas; o teste espera 1 e o aviso de REC-09.
// Reason: as fixtures (RNF-QUA-03) têm uma só empresa apta no universo, WEGE3, e ela só entra na
// recomendação com "Bloquear compra com resultado recente" desligado.
test('WEB-07 creates the plan, generates tranche 1, confirms it with the suggested values and sees the active positions', async ({
  page,
  request,
}) => {
  await removePlanWithoutPurchases(request);
  await allowRecentResults(request);
  try {
    await page.goto('/');
    await page.getByRole('link', { name: 'Carteira', exact: true }).click();
    await page.getByRole('link', { name: 'Criar plano' }).click();

    await page.getByLabel('Capital total (R$)').fill('100000');
    await expect(page.getByLabel('Número de ações')).toHaveValue('30');
    await expect(page.getByRole('combobox', { name: 'Intervalo entre lotes' })).toHaveText(
      '2 meses',
    );
    await page.getByRole('checkbox', { name: 'Li e entendi os pontos acima' }).check();
    await page.getByRole('button', { name: 'Criar plano' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Carteira' })).toBeVisible();
    await page.getByRole('link', { name: 'Lote 1', exact: true }).click();
    await page.getByRole('button', { name: 'Gerar recomendação' }).click();
    const recommendation = page.getByRole('table', { name: 'Recomendação do lote' });
    await expect(recommendation).toBeVisible({ timeout: 30_000 });
    await expect(recommendation.getByRole('row')).toHaveCount(2);
    await expect(recommendation.getByRole('row').nth(1)).toContainText('WEGE3');
    await expect(
      page.getByText('Só 1 empresas aptas no ranking; o lote fica com 1 ações'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Confirmar lote com os valores sugeridos' }).click();
    await expect(page.getByRole('table', { name: 'Compras confirmadas' })).toBeVisible();
    await page.getByRole('link', { name: 'Voltar para a carteira' }).click();

    const positions = page.getByRole('table', { name: 'Posições ativas' });
    await expect(positions.getByRole('row')).toHaveCount(2);
    await expect(positions.getByRole('row').nth(1)).toContainText('WEGE3');
    await expect(
      page.getByRole('table', { name: 'Cronograma de lotes' }).getByRole('row').nth(1),
    ).toContainText('Comprado');
  } finally {
    await restoreDefaultParameters(request);
  }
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
