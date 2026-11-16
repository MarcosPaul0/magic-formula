import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { toast } from 'sonner';
import { afterEach, describe, expect, it } from 'vitest';

import type { B3HolidayDto } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { aB3Holiday, portfolioUrls } from '@/test/portfolio-api';
import { renderRoute } from '@/test/render-route';
import { screeningUrls, someParameters } from '@/test/screening-api';

const CURRENT_YEAR = new Date().getFullYear();

/** A API de feriados em memória, por ano, como o `market-data` guarda. */
function holidaysApi(initial: readonly B3HolidayDto[]) {
  let holidays = [...initial];
  const askedYears: string[] = [];
  const removed: string[] = [];
  server.use(
    http.get(screeningUrls.parameters, () => HttpResponse.json(someParameters())),
    http.get(portfolioUrls.holidays, ({ request }) => {
      const year = new URL(request.url).searchParams.get('year') ?? '';
      askedYears.push(year);
      return HttpResponse.json(holidays.filter((holiday) => holiday.date.startsWith(year)));
    }),
    http.post(portfolioUrls.holidays, async ({ request }) => {
      const holiday = (await request.json()) as B3HolidayDto;
      holidays = [...holidays, holiday];
      return HttpResponse.json(holiday, { status: 201 });
    }),
    http.delete(portfolioUrls.holiday, ({ params }) => {
      const date = String(params.date);
      removed.push(date);
      holidays = holidays.filter((holiday) => holiday.date !== date);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return { askedYears, removed };
}

async function openSettings() {
  renderRoute('/configuracoes');
  await screen.findByRole('heading', { level: 2, name: 'Feriados B3' });
  return userEvent.setup();
}

function holidayRows(year: number): string[] {
  const table = screen.getByRole('table', { name: `Feriados B3 de ${String(year)}` });
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent.replace('Remover', '').trim());
}

async function addHoliday(user: ReturnType<typeof userEvent.setup>, date: string, text: string) {
  const form = screen.getByRole('form', { name: 'Incluir feriado' });
  await user.type(within(form).getByLabelText('Data'), date);
  await user.type(within(form).getByLabelText('Descrição'), text);
  await user.click(within(form).getByRole('button', { name: 'Incluir feriado' }));
}

describe('RF-CFG-02 B3HolidaysSection', () => {
  afterEach(() => {
    toast.dismiss();
  });

  it('HOL-02 lists the holidays of the current year in date order', async () => {
    const api = holidaysApi([
      aB3Holiday({ date: `${String(CURRENT_YEAR)}-12-25`, description: 'Natal' }),
      aB3Holiday({ date: `${String(CURRENT_YEAR)}-01-01`, description: 'Confraternização' }),
    ]);
    await openSettings();

    await screen.findByRole('table', { name: `Feriados B3 de ${String(CURRENT_YEAR)}` });

    expect(holidayRows(CURRENT_YEAR)).toEqual([
      `01/01/${String(CURRENT_YEAR)}Confraternização`,
      `25/12/${String(CURRENT_YEAR)}Natal`,
    ]);
    expect(api.askedYears).toEqual([String(CURRENT_YEAR)]);
  });

  it('HOL-02 lists the holidays of the year the user picks', async () => {
    const nextYear = CURRENT_YEAR + 1;
    holidaysApi([aB3Holiday({ date: `${String(nextYear)}-02-08`, description: 'Carnaval' })]);
    const user = await openSettings();
    await screen.findByText(`Nenhum feriado cadastrado em ${String(CURRENT_YEAR)}.`);

    await user.click(screen.getByRole('combobox', { name: 'Ano' }));
    await user.click(await screen.findByRole('option', { name: String(nextYear) }));

    await screen.findByRole('table', { name: `Feriados B3 de ${String(nextYear)}` });
    expect(holidayRows(nextYear)).toEqual([`08/02/${String(nextYear)}Carnaval`]);
  });

  it('HOL-02 adds a date with its description and shows it in the list of its year', async () => {
    holidaysApi([aB3Holiday({ date: `${String(CURRENT_YEAR)}-12-25`, description: 'Natal' })]);
    const user = await openSettings();
    await screen.findByRole('table', { name: `Feriados B3 de ${String(CURRENT_YEAR)}` });

    await addHoliday(user, `${String(CURRENT_YEAR)}-12-24`, 'Véspera de Natal');

    await waitFor(() => {
      expect(holidayRows(CURRENT_YEAR)).toEqual([
        `24/12/${String(CURRENT_YEAR)}Véspera de Natal`,
        `25/12/${String(CURRENT_YEAR)}Natal`,
      ]);
    });
    const form = screen.getByRole('form', { name: 'Incluir feriado' });
    expect(within(form).getByLabelText('Descrição')).toHaveValue('');
  });

  it('HOL-03 removes a holiday from the list', async () => {
    const date = `${String(CURRENT_YEAR)}-12-25`;
    const api = holidaysApi([
      aB3Holiday({ date, description: 'Natal' }),
      aB3Holiday({ date: `${String(CURRENT_YEAR)}-12-31`, description: 'Último pregão' }),
    ]);
    const user = await openSettings();

    await user.click(
      await screen.findByRole('button', {
        name: `Remover feriado de 25/12/${String(CURRENT_YEAR)}`,
      }),
    );

    await waitFor(() => {
      expect(holidayRows(CURRENT_YEAR)).toEqual([`31/12/${String(CURRENT_YEAR)}Último pregão`]);
    });
    expect(api.removed).toEqual([date]);
  });

  it('HOL-04 shows the 409 detail of a repeated date in a toast', async () => {
    const detail = `25/12/${String(CURRENT_YEAR)} já é feriado`;
    holidaysApi([]);
    server.use(
      http.post(portfolioUrls.holidays, () =>
        HttpResponse.json(aProblem(409, 'MARKET_DATA_HOLIDAY_EXISTS_CONFLICT', detail), {
          status: 409,
        }),
      ),
    );
    const user = await openSettings();

    await addHoliday(user, `${String(CURRENT_YEAR)}-12-25`, 'Natal');

    await waitFor(() => {
      expect(document.querySelector('[data-sonner-toast]')).toHaveTextContent(detail);
    });
  });

  it('HOL-05 shows the 422 detail of a weekend date in a toast', async () => {
    const detail = '06/12/2026 é fim de semana; não precisa ser cadastrado';
    holidaysApi([]);
    server.use(
      http.post(portfolioUrls.holidays, () =>
        HttpResponse.json(aProblem(422, 'MARKET_DATA_HOLIDAY_ON_WEEKEND', detail), {
          status: 422,
        }),
      ),
    );
    const user = await openSettings();

    await addHoliday(user, '2026-12-06', 'Domingo');

    await waitFor(() => {
      expect(document.querySelector('[data-sonner-toast]')).toHaveTextContent(detail);
    });
  });
});
