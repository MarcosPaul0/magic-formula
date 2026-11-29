import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import type { CompanyCalculationDto } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';
import {
  aCalculationMemory,
  aPositionHistoryEntry,
  aRankedCompany,
  aRankingSnapshotSummary,
  rankingUrls,
  someCalculationSteps,
} from '@/test/screening-api';

const STEPS = {
  ebitTtm: '300000000',
  netWorkingCapital: '490000000',
  tangibleCapital: '1000000000',
  marketCap: '2040000000',
  netDebt: '-40000000',
  enterpriseValue: '2000000000',
};

function aCalculation(snapshotId: string, asOf: string, roc: string): CompanyCalculationDto {
  const steps = someCalculationSteps({ ...STEPS, returnOnCapital: roc, earningsYield: '0.15' });
  return {
    snapshot: aRankingSnapshotSummary({ id: snapshotId, asOf }),
    company: aRankedCompany({ memory: aCalculationMemory({ steps }) }),
  };
}

const IN_OLDER = aCalculation('snapshot-1', '2026-09-30', '0.25');
const IN_LATEST = aCalculation('snapshot-2', '2026-10-30', '0.3');

function savedCalculations() {
  return [
    http.get(rankingUrls.company('snapshot-1', 'WEGE3'), () => HttpResponse.json(IN_OLDER)),
    http.get(rankingUrls.company('latest', 'WEGE3'), () => HttpResponse.json(IN_LATEST)),
    http.get(rankingUrls.history('WEGE3'), () =>
      HttpResponse.json([aPositionHistoryEntry({ snapshotId: 'snapshot-2', finalPosition: 7 })]),
    ),
  ];
}

function stepValue(label: string): string {
  const term = screen.getByText(label, { selector: 'dt > span' });
  return term.closest('dt')?.parentElement?.querySelector('dd')?.textContent ?? '';
}

describe('RF-IND-05 CompanyCalculationPage', () => {
  it('DET-05 shows the calculation memory of the company in the snapshot of ?snapshot=<id>', async () => {
    server.use(...savedCalculations());

    renderRoute('/ranking/WEGE3?snapshot=snapshot-1');

    expect(await screen.findByRole('heading', { level: 1, name: 'WEGE3 · WEG SA' })).toBeVisible();
    expect(screen.getByText('Ranking de 30/09/2026 · versão 1.0.0')).toBeVisible();
    expect(stepValue('ROC')).toBe('25,00%');
  });

  it('DET-05 asks the API for the ticker in uppercase', async () => {
    server.use(...savedCalculations());

    renderRoute('/ranking/wege3?snapshot=snapshot-1');

    expect(await screen.findByRole('heading', { level: 1, name: 'WEGE3 · WEG SA' })).toBeVisible();
    expect(stepValue('ROC')).toBe('25,00%');
  });

  it('DET-06 uses the most recent snapshot when the URL has none', async () => {
    server.use(...savedCalculations());

    renderRoute('/ranking/WEGE3');

    expect(await screen.findByText('Ranking de 30/10/2026 · versão 1.0.0')).toBeVisible();
    expect(stepValue('ROC')).toBe('30,00%');
  });

  it('HIS-01 shows the position history of the company below the memory', async () => {
    server.use(...savedCalculations());

    renderRoute('/ranking/WEGE3');

    expect(await screen.findByRole('table', { name: 'Histórico de posição' })).toHaveTextContent(
      '30/10/2026',
    );
    expect(screen.getByRole('heading', { name: 'Histórico de posição' })).toBeVisible();
  });

  it('DET-08 shows "Empresa fora deste ranking" with a link back to /ranking', async () => {
    server.use(
      http.get(rankingUrls.company('snapshot-1', 'ABCD3'), () =>
        HttpResponse.json(
          aProblem(404, 'RANKED_COMPANY_NOT_FOUND', 'ABCD3 não está neste ranking.'),
          { status: 404 },
        ),
      ),
      http.get(rankingUrls.history('ABCD3'), () => HttpResponse.json([])),
      http.get(rankingUrls.snapshots, () => HttpResponse.json([])),
      http.get(rankingUrls.latest, () =>
        HttpResponse.json(aProblem(404, 'RANKING_SNAPSHOT_NOT_FOUND', 'Nenhum ranking.'), {
          status: 404,
        }),
      ),
    );
    const user = userEvent.setup();
    const router = renderRoute('/ranking/ABCD3?snapshot=snapshot-1');

    expect(await screen.findByText('Empresa fora deste ranking')).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Voltar ao ranking' }));

    expect(router.state.location.pathname).toBe('/ranking');
    expect(await screen.findByRole('heading', { level: 1, name: 'Ranking' })).toBeVisible();
  });

  it('DET-05 shows the skeleton while the memory loads', async () => {
    // A requisição tem de chegar a este handler antes do fim do teste, ou cai no do teste seguinte.
    let markRequested: () => void = () => undefined;
    const requested = new Promise<void>((resolve) => {
      markRequested = resolve;
    });
    server.use(
      http.get(rankingUrls.company('latest', 'WEGE3'), async () => {
        markRequested();
        await delay('infinite');
      }),
      http.get(rankingUrls.history('WEGE3'), () => HttpResponse.json([])),
    );

    renderRoute('/ranking/WEGE3');
    await requested;

    expect(
      await screen.findByRole('status', { name: 'Carregando a memória de cálculo' }),
    ).toBeVisible();
  });

  it('DET-05 shows the error with "Tentar novamente" and loads again on click', async () => {
    let calls = 0;
    server.use(
      http.get(rankingUrls.company('latest', 'WEGE3'), () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(aProblem(500, 'INTERNAL', 'Falha inesperada.'), { status: 500 })
          : HttpResponse.json(IN_LATEST);
      }),
      http.get(rankingUrls.history('WEGE3'), () => HttpResponse.json([])),
    );
    const user = userEvent.setup();
    renderRoute('/ranking/WEGE3');

    expect(await screen.findByText('Não foi possível carregar a memória de cálculo')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'WEGE3 · WEG SA' })).toBeVisible();
  });
});
