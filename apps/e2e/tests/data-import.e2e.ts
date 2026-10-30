import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

const CADASTRE_FIXTURE = fileURLToPath(
  new URL('../../api/test/fixtures/cvm/cad_cia_aberta.csv', import.meta.url),
);

// O histórico do segundo teste é o que o primeiro importou.
test.describe.configure({ mode: 'serial' });

test('END-05 uploads a fixture on /dados, confirms it and sees the result in the history', async ({
  page,
}) => {
  await page.goto('/dados');
  await expect(page.getByRole('heading', { level: 1, name: 'Dados' })).toBeVisible();
  const confirm = page.getByRole('button', { name: 'Confirmar importação' });
  await expect(confirm).toBeDisabled();

  await page.getByLabel('Selecionar arquivos').setInputFiles(CADASTRE_FIXTURE);

  const row = page
    .getByRole('list', { name: 'Arquivos enviados' })
    .getByRole('listitem')
    .filter({ hasText: 'cad_cia_aberta.csv' });
  await expect(row).toContainText('Cadastro da CVM');
  await expect(row).toContainText('empresas');
  await expect(confirm).toBeEnabled();

  await confirm.click();

  await expect(page.getByText('Importação concluída', { exact: true })).toBeVisible();
  const historyRow = page.getByRole('table').getByRole('row', { name: /cad_cia_aberta\.csv/ });
  await expect(historyRow).toContainText('Cadastro da CVM');
  await expect(historyRow).toContainText('Importado');
  await expect(page.getByText('Última importação do cadastro')).toBeVisible();
});

test('REG-12 has no horizontal page scroll at 360 px, and the history table scrolls', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });

  await page.goto('/dados');
  await expect(page.getByRole('table')).toBeVisible();

  const widths = await page.evaluate(() => {
    const container = document.querySelector('[data-slot="table-container"]');
    return {
      page: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      tableScroll: container?.scrollWidth ?? 0,
      tableBox: container?.clientWidth ?? 0,
    };
  });
  expect(widths.page).toBeLessThanOrEqual(widths.viewport);
  expect(widths.tableScroll).toBeGreaterThan(widths.tableBox);
});
