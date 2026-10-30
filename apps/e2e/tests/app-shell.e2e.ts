import { expect, type Page, type Request, test } from '@playwright/test';

const APP_ORIGIN = 'http://localhost:5173';
const LOCAL_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1']);

/** RNF-LEG-01, citado literalmente em WEB-01. */
const RNF_LEG_01 =
  "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.";

/** Tabela "Theme: design system → shadcn variables" de `.claude/rules/frontend-react.md`. */
const THEME_COLORS: ReadonlyArray<readonly [variable: string, hex: string]> = [
  ['--background', '#ffffff'],
  ['--foreground', '#0a0b0d'],
  ['--card', '#ffffff'],
  ['--popover', '#ffffff'],
  ['--primary', '#0052ff'],
  ['--primary-foreground', '#ffffff'],
  ['--secondary', '#eef0f3'],
  ['--muted', '#eef0f3'],
  ['--muted-foreground', '#7c828a'],
  ['--accent', '#f7f7f7'],
  ['--destructive', '#cf202f'],
  ['--border', '#dee1e6'],
  ['--input', '#dee1e6'],
  ['--ring', '#0052ff'],
  ['--success', '#05b169'],
  ['--warning', '#f4b000'],
];

const MOBILE_VIEWPORT = { width: 360, height: 800 };

function hexToRgb(hex: string): string {
  const channels = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${channels.join(', ')})`;
}

/** Resolve cada variável CSS de `:root` para a cor computada `rgb(...)`. */
async function computedRootColors(page: Page, variables: readonly string[]): Promise<string[]> {
  return page.evaluate((names) => {
    const probe = document.createElement('div');
    document.body.append(probe);
    const colors = names.map((name) => {
      probe.style.color = `var(${name})`;
      return getComputedStyle(probe).color;
    });
    probe.remove();
    return colors;
  }, variables);
}

async function pressTabUntilFocused(page: Page, target: ReturnType<Page['getByRole']>) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
}

test('MONO-04 the Vite proxy forwards /api/health to the API', async ({ request }) => {
  const response = await request.get(`${APP_ORIGIN}/api/health`);

  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok', database: 'up' });
});

test('WEB-01 shows the exact legal disclaimer on the home and on an unknown route', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('note')).toHaveText(RNF_LEG_01);

  await page.goto('/rota-que-nao-existe');
  await expect(page.getByRole('note')).toHaveText(RNF_LEG_01);
});

test('WEB-02 shows the app shell with "Início" as the current item and the home', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByRole('main').locator('header')).toContainText('Fórmula Mágica B3');
  await expect(page.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1, name: 'Início' })).toBeVisible();
  await expect(page.getByText('Importe os dados da CVM e da B3 para começar.')).toBeVisible();
});

test('WEB-03 an unknown route shows "Página não encontrada" and links back home', async ({
  page,
}) => {
  await page.goto('/rota-que-nao-existe');
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();

  await page.getByRole('link', { name: 'Voltar ao início' }).click();

  await expect(page).toHaveURL(`${APP_ORIGIN}/`);
  await expect(page.getByRole('heading', { level: 1, name: 'Início' })).toBeVisible();
});

test('WEB-04 the theme variables on :root match the design-system tokens', async ({ page }) => {
  await page.goto('/');

  const colors = await computedRootColors(
    page,
    THEME_COLORS.map(([variable]) => variable),
  );
  const radius = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--radius').trim(),
  );

  expect(colors).toEqual(THEME_COLORS.map(([, hex]) => hexToRgb(hex)));
  expect(radius).toBe('12px');
});

test('WEB-05 renders Inter served by the app origin and calls no third-party host', async ({
  page,
}) => {
  const requests: Request[] = [];
  page.on('request', (request) => requests.push(request));

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const isInterLoaded = await page.evaluate(() => document.fonts.check('16px "Inter Variable"'));

  const fontRequests = requests.filter((request) => /inter.*\.woff2/.test(request.url()));
  expect(isInterLoaded).toBe(true);
  expect(fontRequests.length).toBeGreaterThan(0);
  for (const fontRequest of fontRequests) {
    expect(new URL(fontRequest.url()).origin).toBe(APP_ORIGIN);
  }
  for (const request of requests) {
    expect(LOCAL_HOSTS.has(new URL(request.url()).hostname), request.url()).toBe(true);
  }
});

test('WEB-06 at 360 px hides the sidebar behind "Abrir menu" with no horizontal scroll', async ({
  page,
}) => {
  await page.setViewportSize(MOBILE_VIEWPORT);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Início' })).toBeVisible();

  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Início' })).toBeHidden();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(MOBILE_VIEWPORT.width);
});

test('WEB-07 "Abrir menu" opens the sidebar and "Início" is reachable by keyboard', async ({
  page,
}) => {
  await page.setViewportSize(MOBILE_VIEWPORT);
  await page.goto('/');
  const menuButton = page.getByRole('button', { name: 'Abrir menu' });
  await pressTabUntilFocused(page, menuButton);
  await expect(menuButton).toBeFocused();

  await page.keyboard.press('Enter');

  const homeLink = page.getByRole('dialog').getByRole('link', { name: 'Início' });
  await expect(homeLink).toBeVisible();
  await pressTabUntilFocused(page, homeLink);
  await expect(homeLink).toBeFocused();
});

test('WEB-08 the document is in pt-BR and titled "Fórmula Mágica B3"', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page).toHaveTitle('Fórmula Mágica B3');
});
