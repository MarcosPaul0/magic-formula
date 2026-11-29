import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CreatePortfolioPlanRequest } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { aPortfolioPlanDto, portfolioPlanHandler, portfolioUrls } from '@/test/portfolio-api';
import { renderRoute } from '@/test/render-route';

const CREATE = 'Criar plano';
const ACKNOWLEDGE = 'Li e entendi os pontos acima';

async function openForm() {
  renderRoute('/carteira/novo-plano');
  await screen.findByRole('heading', { level: 1, name: 'Novo plano' });
  return userEvent.setup();
}

function itemOf(field: HTMLElement): HTMLElement {
  const item = field.closest<HTMLElement>('[data-slot="form-item"]');
  if (!item) throw new Error('O campo está fora de um FormItem.');
  return item;
}

/** A API guarda o que recebe e responde com o plano criado ou com o erro dado. */
function createApi(failure?: { status: number; code: string; detail: string }) {
  const sent: CreatePortfolioPlanRequest[] = [];
  server.use(
    portfolioPlanHandler(aPortfolioPlanDto()),
    http.post(portfolioUrls.plan, async ({ request }) => {
      sent.push((await request.json()) as CreatePortfolioPlanRequest);
      if (failure) {
        return HttpResponse.json(aProblem(failure.status, failure.code, failure.detail), {
          status: failure.status,
        });
      }
      await delay(50);
      return HttpResponse.json(aPortfolioPlanDto(), { status: 201 });
    }),
  );
  return sent;
}

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole('textbox', { name: 'Capital total (R$)' }), '100000');
  await user.click(screen.getByRole('checkbox', { name: ACKNOWLEDGE }));
  await user.click(screen.getByRole('button', { name: CREATE }));
}

async function optionsOf(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('combobox', { name }));
  const options = (await screen.findAllByRole('option')).map((option) => option.textContent);
  await user.keyboard('{Escape}');
  return options;
}

describe('RF-CAR-01 PlanForm', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 0, 4, 10, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    toast.dismiss();
  });

  it('PLN-01 shows every field with the default of the book', async () => {
    const user = await openForm();

    expect(screen.getByRole('textbox', { name: 'Capital total (R$)' })).toHaveValue('');
    expect(screen.getByRole('spinbutton', { name: 'Número de ações' })).toHaveValue(30);
    expect(screen.getByRole('combobox', { name: 'Intervalo entre lotes' })).toHaveTextContent(
      '2 meses',
    );
    expect(screen.getByLabelText('Data de início')).toHaveValue('2027-01-04');
    expect(screen.getByRole('combobox', { name: 'Regime fiscal' })).toHaveTextContent('Brasil');
    const contribution = screen.getByRole('textbox', {
      name: 'Aporte adicional por reposição (R$)',
    });
    expect(contribution).toHaveValue('0.00');
    expect(itemOf(contribution).textContent.replace(/\s/g, ' ')).toContain('R$ 0,00');
    expect(screen.getByRole('switch', { name: 'Manter se ainda no topo' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Permite fracionário' })).toBeChecked();
    expect(await optionsOf(user, 'Intervalo entre lotes')).toEqual(['2 meses', '3 meses']);
    expect(await optionsOf(user, 'Regime fiscal')).toEqual(['Brasil', 'EUA didático']);
  });

  it('PLN-01 creates the plan with the typed capital and the defaults, then opens /carteira', async () => {
    const sent = createApi();
    const user = await openForm();

    await fillAndSubmit(user);

    expect(await screen.findByRole('heading', { level: 1, name: 'Carteira' })).toBeVisible();
    expect(sent).toEqual([
      {
        totalCapital: '100000',
        targetPortfolioSize: 30,
        trancheIntervalMonths: 2,
        startDate: '2027-01-04',
        taxRegime: 'BR',
        additionalContributionPerReplacement: '0.00',
        keepIfStillTopRanked: true,
        allowFractionalShares: true,
        isAcknowledged: true,
      },
    ]);
  });

  it('PLN-01 sends the options the user picked', async () => {
    const sent = createApi();
    const user = await openForm();
    const size = screen.getByRole('spinbutton', { name: 'Número de ações' });
    await user.clear(size);
    await user.type(size, '28');
    await user.click(screen.getByRole('combobox', { name: 'Intervalo entre lotes' }));
    await user.click(await screen.findByRole('option', { name: '3 meses' }));
    await user.click(screen.getByRole('combobox', { name: 'Regime fiscal' }));
    await user.click(await screen.findByRole('option', { name: 'EUA didático' }));
    await user.click(screen.getByRole('switch', { name: 'Permite fracionário' }));

    await fillAndSubmit(user);

    await screen.findByRole('heading', { level: 1, name: 'Carteira' });
    expect(sent[0]).toMatchObject({
      targetPortfolioSize: 28,
      trancheIntervalMonths: 3,
      taxRegime: 'US_DIDACTIC',
      allowFractionalShares: false,
    });
  });

  it('PLN-01 keeps the user on the form when the capital is empty', async () => {
    const sent = createApi();
    const user = await openForm();

    await user.click(screen.getByRole('checkbox', { name: ACKNOWLEDGE }));
    await user.click(screen.getByRole('button', { name: CREATE }));

    const capital = screen.getByRole('textbox', { name: 'Capital total (R$)' });
    expect(
      await within(itemOf(capital)).findByText(
        'Informe um valor em reais, com ponto para separar os decimais.',
      ),
    ).toBeVisible();
    expect(sent).toEqual([]);
  });

  it('PLN-02 shows the guidance of the book on the form', async () => {
    await openForm();

    expect(
      screen.getByText(
        'O livro recomenda manter 20 a 30 ações (p. 102), comprando 5 a 7 a cada 2–3 meses (p. 104)',
      ),
    ).toBeVisible();
  });

  it('PLN-08 enables "Criar plano" only while "Li e entendi os pontos acima" is checked', async () => {
    const user = await openForm();
    const button = screen.getByRole('button', { name: CREATE });
    const checkbox = screen.getByRole('checkbox', { name: ACKNOWLEDGE });
    expect(checkbox).not.toBeChecked();
    expect(button).toBeDisabled();

    await user.click(checkbox);

    expect(checkbox).toBeChecked();
    expect(button).toBeEnabled();

    await user.click(checkbox);

    expect(button).toBeDisabled();
  });

  it('PLN-08 disables "Criar plano" while the plan is being sent', async () => {
    createApi();
    const user = await openForm();

    await fillAndSubmit(user);

    expect(screen.getByRole('button', { name: CREATE })).toBeDisabled();
    await screen.findByRole('heading', { level: 1, name: 'Carteira' });
  });

  it('PLN-03 shows the 422 detail of the portfolio size on the "Número de ações" field', async () => {
    const detail = 'Tamanho da carteira deve estar entre 20 e 30 ações (livro p. 102)';
    createApi({ status: 422, code: 'PORTFOLIO_INVALID_SIZE', detail });
    const user = await openForm();

    await fillAndSubmit(user);

    const size = screen.getByRole('spinbutton', { name: 'Número de ações' });
    expect(await within(itemOf(size)).findByText(detail)).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Novo plano' })).toBeVisible();
  });

  it('PLN-04 shows the 422 detail of the combination on the "Intervalo entre lotes" field', async () => {
    const detail =
      'Com 29 ou 30 ações a cada 3 meses, o 5º lote cairia no mês 12. Use intervalo de 2 meses ou até 28 ações (livro p. 104)';
    createApi({ status: 422, code: 'PORTFOLIO_INVALID_COMBINATION', detail });
    const user = await openForm();

    await fillAndSubmit(user);

    const interval = screen.getByRole('combobox', { name: 'Intervalo entre lotes' });
    expect(await within(itemOf(interval)).findByText(detail)).toBeVisible();
  });

  it('PLN-11 shows the 409 detail in a toast and stays on the form', async () => {
    const detail = 'Já existe um plano de carteira. Exclua-o antes de criar outro';
    createApi({ status: 409, code: 'PORTFOLIO_PLAN_EXISTS_CONFLICT', detail });
    const user = await openForm();

    await fillAndSubmit(user);

    expect(await screen.findByText(detail)).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Novo plano' })).toBeVisible();
  });
});
