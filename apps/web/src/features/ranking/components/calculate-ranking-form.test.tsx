import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { useCalculateRanking } from '../api/mutations';
import { CalculateRankingForm } from './calculate-ranking-form';

import { createQueryClient } from '@/lib/query-client';
import { server } from '@/test/msw-server';
import { aRankingSnapshot, rankingUrls } from '@/test/screening-api';

/** O formulário ligado ao cálculo de verdade, como a página faz. */
function CalculateHarness() {
  const calculation = useCalculateRanking();
  return (
    <>
      <CalculateRankingForm
        isPending={calculation.isPending}
        onCalculate={(request) => {
          calculation.mutate(request);
        }}
      />
      {calculation.data && <p>{`Snapshot de ${calculation.data.snapshot.asOf}`}</p>}
    </>
  );
}

function renderForm() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <CalculateHarness />
    </QueryClientProvider>,
  );
}

function answerCalculation(onBody: (body: unknown) => void) {
  server.use(
    http.post(rankingUrls.snapshots, async ({ request }) => {
      const body: unknown = await request.json();
      onBody(body);
      await delay(50);
      const asOf =
        typeof body === 'object' && body !== null && 'asOf' in body && typeof body.asOf === 'string'
          ? body.asOf
          : '2026-10-30';
      return HttpResponse.json(aRankingSnapshot({ asOf }), { status: 201 });
    }),
  );
}

describe('RF-RNK-03 CalculateRankingForm', () => {
  it('WEB-12 calculates for the typed as-of date, showing "Calculando…" until the answer', async () => {
    const bodies: unknown[] = [];
    answerCalculation((body) => bodies.push(body));
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Data-base do cálculo'), '2026-09-30');
    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));

    const pending = await screen.findByRole('button', { name: 'Calculando…' });
    expect(pending).toBeDisabled();
    expect(await screen.findByText('Snapshot de 2026-09-30')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Calcular ranking' })).toBeEnabled();
    expect(bodies).toEqual([{ asOf: '2026-09-30' }]);
  });

  it('WEB-12 sends no as-of date when the field is empty, so the API uses the last session', async () => {
    const bodies: unknown[] = [];
    answerCalculation((body) => bodies.push(body));
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));

    expect(await screen.findByText('Snapshot de 2026-10-30')).toBeVisible();
    expect(bodies).toEqual([{}]);
  });

  it('WEB-12 ignores a second click while the calculation runs', async () => {
    const bodies: unknown[] = [];
    answerCalculation((body) => bodies.push(body));
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));
    await user.click(await screen.findByRole('button', { name: 'Calculando…' }));

    expect(await screen.findByText('Snapshot de 2026-10-30')).toBeVisible();
    expect(bodies).toHaveLength(1);
  });

  it('WEB-22 calculates with the keyboard only', async () => {
    const bodies: unknown[] = [];
    answerCalculation((body) => bodies.push(body));
    const user = userEvent.setup();
    renderForm();

    await user.tab();
    expect(screen.getByLabelText('Data-base do cálculo')).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Snapshot de 2026-10-30')).toBeVisible();
  });
});
