import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, describe, expect, it } from 'vitest';

import type { ScreeningParametersResponse, UpdateScreeningParametersRequest } from '@mf/contracts';

import { SettingsPage } from '../pages/settings-page';

import { AppProviders } from '@/app/providers';
import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { b3HolidaysHandler } from '@/test/portfolio-api';
import { screeningUrls, someParameters } from '@/test/screening-api';

const PRESET = 'Preset de valor de mercado';
const DIFFERENT = 'Diferente do padrão';
const DIVERGES = 'Diverge da metodologia do livro (p. 105)';

/** A API guarda o que recebe e devolve os padrões ao restaurar. */
function parametersApi(initial: ScreeningParametersResponse = someParameters()) {
  const saved: UpdateScreeningParametersRequest[] = [];
  let current = initial;
  const handlers = [
    b3HolidaysHandler(),
    http.get(screeningUrls.parameters, () => HttpResponse.json(current)),
    http.put(screeningUrls.parameters, async ({ request }) => {
      const body = (await request.json()) as ScreeningParametersResponse['values'];
      saved.push(body);
      current = { ...current, values: body };
      return HttpResponse.json(current);
    }),
    http.post(screeningUrls.restoreDefaults, () => {
      current = someParameters();
      return HttpResponse.json(current);
    }),
  ];
  return { saved, handlers };
}

async function openPage(initial?: ScreeningParametersResponse) {
  const api = parametersApi(initial);
  server.use(...api.handlers);
  render(
    <AppProviders>
      <SettingsPage />
    </AppProviders>,
  );
  await screen.findByRole('button', { name: 'Salvar' });
  return { api, user: userEvent.setup() };
}

function itemOf(field: HTMLElement): HTMLElement {
  const item = field.closest<HTMLElement>('[data-slot="form-item"]');
  if (!item) throw new Error('O campo está fora de um FormItem.');
  return item;
}

async function choosePreset(user: ReturnType<typeof userEvent.setup>, option: string) {
  await user.click(screen.getByRole('combobox', { name: PRESET }));
  await user.click(await screen.findByRole('option', { name: option }));
}

describe('RF-CFG-01 ScreeningParametersForm', () => {
  // Os toasts do sonner vivem no módulo e passariam para o próximo teste.
  afterEach(() => {
    toast.dismiss();
  });

  it.each([
    ['Amplo (R$ 300 milhões)', '300000000'],
    ['Grandes (R$ 5 bilhões)', '5000000000'],
  ])('CFG-05 fills the market cap when the user picks %s', async (option, value) => {
    const { user } = await openPage();

    await choosePreset(user, option);

    expect(screen.getByRole('textbox', { name: 'Valor de mercado mínimo' })).toHaveValue(value);
    expect(screen.getByRole('combobox', { name: PRESET })).toHaveTextContent(option);
  });

  it('CFG-05 fills R$ 1 bilhão when the user goes back to Padrão', async () => {
    const { user } = await openPage(someParameters({ minMarketCap: '300000000' }));

    await choosePreset(user, 'Padrão (R$ 1 bilhão)');

    expect(screen.getByRole('textbox', { name: 'Valor de mercado mínimo' })).toHaveValue(
      '1000000000',
    );
  });

  it('CFG-06 shows Personalizado when the user types another market cap', async () => {
    const { user } = await openPage();
    const trigger = screen.getByRole('combobox', { name: PRESET });
    const input = screen.getByRole('textbox', { name: 'Valor de mercado mínimo' });
    expect(trigger).toHaveTextContent('Padrão (R$ 1 bilhão)');

    await user.clear(input);
    await user.type(input, '1234567890');

    expect(trigger).toHaveTextContent('Personalizado');
  });

  it('CFG-06 keeps the preset when the typed value is the same decimal', async () => {
    const { user } = await openPage();
    const input = screen.getByRole('textbox', { name: 'Valor de mercado mínimo' });

    await user.type(input, '.00');

    expect(input).toHaveValue('1000000000.00');
    expect(screen.getByRole('combobox', { name: PRESET })).toHaveTextContent(
      'Padrão (R$ 1 bilhão)',
    );
  });

  it('CFG-07 shows the values the API returned after "Restaurar padrões do livro"', async () => {
    const { user } = await openPage(
      someParameters({
        minDailyLiquidity: '5000000',
        liquidityWindowSessions: 10,
        includeLeasesInDebt: true,
        excludedSectors: ['UTILITIES'],
      }),
    );
    expect(screen.getByRole('textbox', { name: 'Liquidez mínima diária' })).toHaveValue('5000000');
    expect(screen.getByText(DIVERGES)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Restaurar padrões do livro' }));

    expect(await screen.findByText('Padrões do livro restaurados.')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Liquidez mínima diária' })).toHaveValue('1000000');
    expect(screen.getByRole('spinbutton', { name: 'Janela de liquidez' })).toHaveValue(42);
    expect(
      screen.getByRole('switch', { name: 'Incluir arrendamento na dívida' }),
    ).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Financeiro' })).toBeChecked();
    expect(screen.queryByText(DIVERGES)).not.toBeInTheDocument();
    expect(screen.queryByText(DIFFERENT)).not.toBeInTheDocument();
  });

  it('CFG-07 discards what the user typed, even if the saved values were already the defaults', async () => {
    const { user } = await openPage();
    const input = screen.getByRole('spinbutton', { name: 'Janela de liquidez' });
    await user.clear(input);
    await user.type(input, '10');

    await user.click(screen.getByRole('button', { name: 'Restaurar padrões do livro' }));

    await screen.findByText('Padrões do livro restaurados.');
    expect(input).toHaveValue(42);
  });

  it('CFG-08 shows no warning while the values are the defaults', async () => {
    await openPage();

    expect(screen.queryByText(DIFFERENT)).not.toBeInTheDocument();
  });

  it('CFG-08 shows the warning next to the decimal the user changed, and removes it when undone', async () => {
    const { user } = await openPage();
    const input = screen.getByRole('textbox', { name: 'Liquidez mínima diária' });

    await user.type(input, '9');

    expect(within(itemOf(input)).getByText(DIFFERENT)).toBeVisible();
    expect(screen.getAllByText(DIFFERENT)).toHaveLength(1);

    await user.type(input, '{Backspace}');

    expect(screen.queryByText(DIFFERENT)).not.toBeInTheDocument();
  });

  it('CFG-08 shows no warning for 1000000.00, which is the default 1000000', async () => {
    const { user } = await openPage();
    const input = screen.getByRole('textbox', { name: 'Liquidez mínima diária' });

    await user.type(input, '.00');

    expect(input).toHaveValue('1000000.00');
    expect(screen.queryByText(DIFFERENT)).not.toBeInTheDocument();
  });

  it('CFG-08 shows the warning next to a changed number and a changed switch', async () => {
    const { user } = await openPage();
    const number = screen.getByRole('spinbutton', { name: 'Janela de liquidez' });
    const toggle = screen.getByRole('switch', { name: 'Incluir minoritários no EV' });

    await user.type(number, '0');
    await user.click(toggle);

    expect(number).toHaveValue(420);
    expect(toggle).toBeChecked();
    expect(within(itemOf(number)).getByText(DIFFERENT)).toBeVisible();
    expect(within(itemOf(toggle)).getByText(DIFFERENT)).toBeVisible();
  });

  it('CFG-09 shows the exact text while a sector is reincluded', async () => {
    const { user } = await openPage();
    const financial = screen.getByRole('switch', { name: 'Financeiro' });
    expect(financial).toBeChecked();
    expect(screen.queryByText(DIVERGES)).not.toBeInTheDocument();

    await user.click(financial);

    expect(financial).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Utilidade Pública' })).toBeChecked();
    expect(screen.getByText(DIVERGES)).toBeVisible();

    await user.click(financial);

    expect(financial).toBeChecked();
    expect(screen.queryByText(DIVERGES)).not.toBeInTheDocument();
  });

  it('CFG-10 shows the default, the range and the reference of each parameter from the API', async () => {
    await openPage();

    const input = screen.getByRole('spinbutton', { name: 'Idade máxima do balanço' });

    expect(itemOf(input)).toHaveTextContent(
      'Padrão: 200 dias. Faixa: de 1 a 730 dias. Referência: Adaptação B3.',
    );
    expect(screen.getByRole('group', { name: 'Setores excluídos' })).toHaveTextContent(
      'Referência: Livro.',
    );
    expect(screen.getAllByText(/^Padrão: /)).toHaveLength(12);
  });

  it('WEB-11 loads the saved parameters', async () => {
    await openPage(
      someParameters({
        minDailyLiquidity: '2500000',
        recentResultsDays: 3,
        blockRecentResults: false,
        excludedSectors: ['FINANCIAL'],
      }),
    );

    expect(screen.getByRole('textbox', { name: 'Liquidez mínima diária' })).toHaveValue('2500000');
    expect(screen.getByRole('spinbutton', { name: 'Dias de resultado recente' })).toHaveValue(3);
    expect(
      screen.getByRole('switch', { name: 'Bloquear compra com resultado recente' }),
    ).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'Utilidade Pública' })).not.toBeChecked();
  });

  it('WEB-11 confirms with a message when "Salvar" is clicked, and keeps the saved values', async () => {
    const { api, user } = await openPage();
    const liquidity = screen.getByRole('textbox', { name: 'Liquidez mínima diária' });
    const window = screen.getByRole('spinbutton', { name: 'Janela de liquidez' });
    await user.clear(liquidity);
    await user.type(liquidity, '2500000');
    await user.clear(window);
    await user.type(window, '21');
    await user.click(screen.getByRole('switch', { name: 'Financeiro' }));

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Parâmetros salvos.')).toBeVisible();
    expect(liquidity).toHaveValue('2500000');
    expect(window).toHaveValue(21);
    expect(api.saved).toEqual([
      {
        ...someParameters().values,
        minDailyLiquidity: '2500000',
        liquidityWindowSessions: 21,
        excludedSectors: ['UTILITIES'],
      },
    ]);
  });

  it('WEB-11 shows the API detail when it refuses the values with 422', async () => {
    const detail = 'Janela de liquidez deve estar de 1 a 252 pregões.';
    const { user } = await openPage();
    server.use(
      http.put(screeningUrls.parameters, () =>
        HttpResponse.json(aProblem(422, 'SCREENING_INVALID_PARAMETER', detail), { status: 422 }),
      ),
    );

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(detail);
    expect(screen.queryByText('Parâmetros salvos.')).not.toBeInTheDocument();
  });

  it.each([
    ['textbox', 'Liquidez mínima diária', 'abc'],
    ['spinbutton', 'Janela de liquidez', ''],
  ] as const)(
    'WEB-11 shows the field error in pt-BR and does not send invalid %s',
    async (role, name, typed) => {
      const { api, user } = await openPage();
      const input = screen.getByRole(role, { name });
      await user.clear(input);
      if (typed !== '') await user.type(input, typed);

      await user.click(screen.getByRole('button', { name: 'Salvar' }));

      expect(
        await within(itemOf(input)).findByText(
          'Informe um número válido, com ponto para separar os decimais.',
        ),
      ).toBeVisible();
      expect(api.saved).toEqual([]);
    },
  );

  it('WEB-11 shows a skeleton while the parameters load', async () => {
    server.use(
      b3HolidaysHandler(),
      http.get(screeningUrls.parameters, async () => {
        await delay(50);
        return HttpResponse.json(someParameters());
      }),
    );
    render(
      <AppProviders>
        <SettingsPage />
      </AppProviders>,
    );

    expect(screen.getByRole('status', { name: 'Carregando os parâmetros' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Salvar' })).toBeVisible();
  });

  it('WEB-11 shows the detail when loading fails, and "Tentar novamente" reads again', async () => {
    const detail = 'Falha ao ler os parâmetros.';
    let isApiDown = true;
    server.use(
      b3HolidaysHandler(),
      http.get(screeningUrls.parameters, () =>
        isApiDown
          ? HttpResponse.json(aProblem(500, 'INTERNAL', detail), { status: 500 })
          : HttpResponse.json(someParameters()),
      ),
    );
    const user = userEvent.setup();
    render(
      <AppProviders>
        <SettingsPage />
      </AppProviders>,
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(detail);
    isApiDown = false;

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('button', { name: 'Salvar' })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
