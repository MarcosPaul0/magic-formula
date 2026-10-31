import { fileURLToPath } from 'node:url';

import { expect, type Locator, type Page, test } from '@playwright/test';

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

const ROUTES = ['/universo', '/configuracoes'];
const WIDTHS = [360, 1280];

function listNamed(page: Page, heading: string): Locator {
  return page
    .getByTestId('universe-page')
    .locator('> section')
    .filter({ has: page.getByRole('heading', { level: 2, name: heading }) });
}

async function chooseReason(page: Page, option: RegExp) {
  await page.getByRole('combobox', { name: 'Filtrar por motivo' }).click();
  await page.getByRole('option', { name: option }).click();
}

async function openFromMenu(page: Page, item: string, heading: string) {
  await page.getByRole('link', { name: item }).click();
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
}

// O segundo teste mede a tela com os dados que o beforeAll importou.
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
  await page.close();
});

test('WEB-04 filters by reason, changes a parameter, sees the lists change and restores the defaults', async ({
  page,
}) => {
  await page.goto('/universo');
  await expect(page.getByRole('heading', { level: 1, name: 'Universo' })).toBeVisible();
  await expect(page.getByLabel('Data-base')).toHaveValue('2026-10-27');
  const eligible = listNamed(page, 'Empresas elegíveis');
  const excluded = listNamed(page, 'Empresas excluídas');
  await expect(eligible.getByRole('row', { name: /WEGE3/ })).toBeVisible();

  await chooseReason(page, /^Liquidez abaixo do mínimo \(0\)$/);

  await expect(excluded.getByText('Nenhuma empresa excluída por este motivo')).toBeVisible();

  await openFromMenu(page, 'Configurações', 'Configurações');
  await page.getByRole('textbox', { name: 'Liquidez mínima diária' }).fill('999999999999');
  await expect(page.getByText('Diferente do padrão')).toBeVisible();
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText('Parâmetros salvos.')).toBeVisible();

  await openFromMenu(page, 'Universo', 'Universo');
  await expect(eligible.getByRole('row', { name: /WEGE3/ })).toBeHidden();
  await chooseReason(page, /^Liquidez abaixo do mínimo \(1\)$/);
  const row = excluded.getByRole('row', { name: /WEGE3/ });
  await expect(row).toContainText('Liquidez abaixo do mínimo');
  await expect(row).toContainText('Liquidez mínima: 999999999999');

  await openFromMenu(page, 'Configurações', 'Configurações');
  await page.getByRole('button', { name: 'Restaurar padrões do livro' }).click();
  await expect(page.getByText('Padrões do livro restaurados.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Liquidez mínima diária' })).toHaveValue(
    '1000000',
  );
  await expect(page.getByText('Diferente do padrão')).toBeHidden();

  await openFromMenu(page, 'Universo', 'Universo');
  await expect(eligible.getByRole('row', { name: /WEGE3/ })).toBeVisible();
});

test('WEB-12 has no horizontal page scroll at 360 px and 1280 px, and the lists scroll inside their container', async ({
  page,
}) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ROUTES) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
      await expect(page.getByRole('button', { name: /Salvar|Próxima/ }).first()).toBeVisible();

      const overflow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));

      expect(overflow.scroll, `${route} a ${String(width)} px`).toBeLessThanOrEqual(
        overflow.client,
      );
    }
  }
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/universo');
  const container = page.locator('[data-slot="table-container"]').first();
  await expect(container).toBeVisible();

  const table = await container.evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
    overflowX: getComputedStyle(element).overflowX,
  }));

  expect(table.scroll).toBeGreaterThan(table.client);
  expect(table.overflowX).toBe('auto');
});
