import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import type { RankingComparisonDto, RankingSnapshotSummaryDto } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';
import { aRankingComparison, aRankingSnapshotSummary, rankingUrls } from '@/test/screening-api';

const NEWEST = aRankingSnapshotSummary({
  id: 'snapshot-3',
  asOf: '2026-10-30',
  createdAt: '2026-10-31T13:00:00.000Z',
});
const MIDDLE = aRankingSnapshotSummary({
  id: 'snapshot-2',
  asOf: '2026-09-30',
  createdAt: '2026-10-01T13:00:00.000Z',
});
const OLDEST = aRankingSnapshotSummary({
  id: 'snapshot-1',
  asOf: '2026-08-31',
  createdAt: '2026-09-01T13:00:00.000Z',
});

function company(ticker: string, fromPosition: number | null, toPosition: number | null) {
  return { cnpj: `cnpj-${ticker}`, ticker, name: `${ticker} SA`, fromPosition, toPosition };
}

function mover(ticker: string, fromPosition: number, toPosition: number) {
  return { ...company(ticker, fromPosition, toPosition), fromPosition, toPosition };
}

function aComparison(from: RankingSnapshotSummaryDto, to: RankingSnapshotSummaryDto) {
  return aRankingComparison({
    from,
    to,
    enteredTopRanked: [company('ENTR3', 31, 12)],
    leftTopRanked: [company('SAIU3', 28, 40)],
    movers: [
      { ...mover('ENTR3', 31, 12), variation: 19 },
      { ...mover('SAIU3', 28, 40), variation: -12 },
      { ...mover('FIXA3', 5, 5), variation: 0 },
    ],
    onlyInFrom: { asOf: from.asOf, companies: [company('VELH3', 50, null)] },
    onlyInTo: { asOf: to.asOf, companies: [company('NOVA3', null, 60)] },
  });
}

type CompareRequest = { readonly from: string | null; readonly to: string | null };

/** Guarda cada pedido de comparação, para o teste conferir o que a tela pediu. */
function savedSnapshots(snapshots: readonly RankingSnapshotSummaryDto[]) {
  const requests: CompareRequest[] = [];
  server.use(
    http.get(rankingUrls.snapshots, () => HttpResponse.json(snapshots)),
    http.get(rankingUrls.compare, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const fromId = params.get('from');
      const toId = params.get('to');
      requests.push({ from: fromId, to: toId });
      const from = snapshots.find((snapshot) => snapshot.id === fromId);
      const to = snapshots.find((snapshot) => snapshot.id === toId);
      if (from === undefined || to === undefined) {
        return HttpResponse.json(aProblem(404, 'RANKING_SNAPSHOT_NOT_FOUND', 'Não existe.'), {
          status: 404,
        });
      }
      const comparison: RankingComparisonDto = aComparison(from, to);
      return HttpResponse.json(comparison);
    }),
  );
  return requests;
}

function tickersIn(sectionName: string): string[] {
  const table = screen.getByRole('table', { name: sectionName });
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.querySelector('td, th')?.textContent ?? '');
}

describe('RF-RNK-03 RankingComparisonPage', () => {
  it('CMP-01 shows who entered and left the Top 30, who rose and fell, and who is in only one', async () => {
    savedSnapshots([NEWEST, MIDDLE]);

    renderRoute('/ranking/comparacao?de=snapshot-2&para=snapshot-3');

    expect(await screen.findByRole('table', { name: 'Entraram no Top 30' })).toBeVisible();
    expect(tickersIn('Entraram no Top 30')).toEqual(['ENTR3']);
    expect(tickersIn('Saíram do Top 30')).toEqual(['SAIU3']);
    expect(tickersIn('Subiram')).toEqual(['ENTR3']);
    expect(tickersIn('Desceram')).toEqual(['SAIU3']);
    expect(tickersIn('Mesma posição')).toEqual(['FIXA3']);
    expect(tickersIn('Só em 30/09/2026')).toEqual(['VELH3']);
    expect(tickersIn('Só em 30/10/2026')).toEqual(['NOVA3']);
  });

  it('CMP-01 shows the positions in both snapshots and the variation with its sign', async () => {
    savedSnapshots([NEWEST, MIDDLE]);

    renderRoute('/ranking/comparacao?de=snapshot-2&para=snapshot-3');

    const rose = await screen.findByRole('table', { name: 'Subiram' });
    const fell = screen.getByRole('table', { name: 'Desceram' });
    expect(within(rose).getByRole('row', { name: /ENTR3/ })).toHaveTextContent(/31\s*12\s*\+19/);
    expect(within(fell).getByRole('row', { name: /SAIU3/ })).toHaveTextContent(/28\s*40\s*−12/);
  });

  it('CMP-08 opens the comparison from ?de=<id>&para=<id>', async () => {
    const requests = savedSnapshots([NEWEST, MIDDLE, OLDEST]);

    renderRoute('/ranking/comparacao?de=snapshot-1&para=snapshot-2');

    expect(await screen.findByRole('table', { name: 'Só em 31/08/2026' })).toBeVisible();
    expect(requests).toEqual([{ from: 'snapshot-1', to: 'snapshot-2' }]);
  });

  it('CMP-08 puts the chosen ids in ?de and ?para and shows that comparison', async () => {
    const requests = savedSnapshots([NEWEST, MIDDLE, OLDEST]);
    const user = userEvent.setup();
    const router = renderRoute('/ranking/comparacao');
    await screen.findByRole('table', { name: 'Só em 30/09/2026' });

    await user.click(screen.getByRole('combobox', { name: 'Comparar de' }));
    await user.click(await screen.findByRole('option', { name: /^31\/08\/2026/ }));

    expect(await screen.findByRole('table', { name: 'Só em 31/08/2026' })).toBeVisible();
    expect(router.state.location.search).toBe('?de=snapshot-1&para=snapshot-3');
    expect(requests.at(-1)).toEqual({ from: 'snapshot-1', to: 'snapshot-3' });
  });

  it('CMP-05 shows "Escolha dois rankings diferentes" for the same snapshot, without calling the API', async () => {
    const requests = savedSnapshots([NEWEST, MIDDLE]);

    renderRoute('/ranking/comparacao?de=snapshot-3&para=snapshot-3');

    expect(await screen.findByText('Escolha dois rankings diferentes')).toBeVisible();
    expect(requests).toEqual([]);
  });

  it('CMP-05 shows the message when the user picks the same snapshot on both sides', async () => {
    const requests = savedSnapshots([NEWEST, MIDDLE]);
    const user = userEvent.setup();
    renderRoute('/ranking/comparacao?de=snapshot-2&para=snapshot-3');
    await screen.findByRole('table', { name: 'Subiram' });

    await user.click(screen.getByRole('combobox', { name: 'Comparar para' }));
    await user.click(await screen.findByRole('option', { name: /^30\/09\/2026/ }));

    expect(await screen.findByText('Escolha dois rankings diferentes')).toBeVisible();
    expect(screen.queryByRole('table', { name: 'Subiram' })).not.toBeInTheDocument();
    expect(requests).toEqual([{ from: 'snapshot-2', to: 'snapshot-3' }]);
  });

  it('CMP-09 asks for two calculated rankings when there is only one', async () => {
    const requests = savedSnapshots([NEWEST]);

    renderRoute('/ranking/comparacao');

    expect(
      await screen.findByText('É preciso ter dois rankings calculados para comparar'),
    ).toBeVisible();
    expect(screen.queryByRole('combobox', { name: 'Comparar de' })).not.toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  it('CMP-09 asks for two calculated rankings when there is none', async () => {
    savedSnapshots([]);

    renderRoute('/ranking/comparacao');

    expect(
      await screen.findByText('É preciso ter dois rankings calculados para comparar'),
    ).toBeVisible();
  });

  it('CMP-06 shows the API error when a snapshot of the URL does not exist', async () => {
    savedSnapshots([NEWEST, MIDDLE]);

    renderRoute('/ranking/comparacao?de=sumiu&para=snapshot-3');

    expect(await screen.findByRole('alert')).toHaveTextContent('Não existe.');
  });
});
