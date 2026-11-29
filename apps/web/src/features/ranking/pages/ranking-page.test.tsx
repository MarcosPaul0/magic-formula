import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import type { RankingSnapshotDto } from '@mf/contracts';

import { aProblem } from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';
import {
  aRankedCompany,
  aRankingSnapshot,
  aRankingSnapshotSummary,
  rankingUrls,
} from '@/test/screening-api';

const LATEST = aRankingSnapshot({
  id: 'snapshot-2',
  asOf: '2026-10-30',
  createdAt: '2026-10-31T13:00:00.000Z',
  companies: [aRankedCompany({ ticker: 'WEGE3' })],
});
const OLDER = aRankingSnapshot({
  id: 'snapshot-1',
  asOf: '2026-09-30',
  createdAt: '2026-10-01T13:00:00.000Z',
  companies: [aRankedCompany({ ticker: 'VALE3', name: 'Vale SA' })],
});

function summaryOf(snapshot: RankingSnapshotDto) {
  return aRankingSnapshotSummary({
    id: snapshot.id,
    asOf: snapshot.asOf,
    createdAt: snapshot.createdAt,
    universeSize: snapshot.universeSize,
  });
}

function savedSnapshots(...snapshots: RankingSnapshotDto[]) {
  const [latest] = snapshots;
  return [
    http.get(rankingUrls.snapshots, () => HttpResponse.json(snapshots.map(summaryOf))),
    http.get(rankingUrls.latest, () =>
      latest === undefined
        ? HttpResponse.json(
            aProblem(404, 'RANKING_SNAPSHOT_NOT_FOUND', 'Nenhum ranking calculado.'),
            { status: 404 },
          )
        : HttpResponse.json(latest),
    ),
    ...snapshots.map((snapshot) =>
      http.get(rankingUrls.snapshot(snapshot.id), () => HttpResponse.json(snapshot)),
    ),
  ];
}

function asOfShown(): string | null {
  return screen.getByText('Data-base', { selector: 'dt' }).nextElementSibling?.textContent ?? null;
}

describe('RF-RNK-02 RankingPage', () => {
  it('WEB-01 shows the most recent snapshot on /ranking', async () => {
    server.use(...savedSnapshots(LATEST, OLDER));

    renderRoute('/ranking');

    expect(await screen.findByRole('link', { name: 'WEGE3' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Ranking' })).toBeVisible();
    expect(asOfShown()).toBe('30/10/2026');
  });

  it('WEB-01 shows the snapshot of ?snapshot=<id>', async () => {
    server.use(...savedSnapshots(LATEST, OLDER));

    renderRoute('/ranking?snapshot=snapshot-1');

    expect(await screen.findByRole('link', { name: 'VALE3' })).toBeVisible();
    expect(asOfShown()).toBe('30/09/2026');
    expect(screen.queryByRole('link', { name: 'WEGE3' })).not.toBeInTheDocument();
  });

  it('CMP-08 opens the comparison from the ranking page', async () => {
    server.use(...savedSnapshots(LATEST, OLDER));
    const user = userEvent.setup();
    const router = renderRoute('/ranking');
    await screen.findByRole('link', { name: 'WEGE3' });

    await user.click(screen.getByRole('link', { name: 'Comparar rankings' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Comparar rankings' }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe('/ranking/comparacao');
  });

  it('WEB-11 shows the snapshot chosen in the selector and puts its id in ?snapshot', async () => {
    server.use(...savedSnapshots(LATEST, OLDER));
    const user = userEvent.setup();
    const router = renderRoute('/ranking');
    await screen.findByRole('link', { name: 'WEGE3' });

    await user.click(await screen.findByRole('combobox', { name: 'Ranking calculado' }));
    await user.click(await screen.findByRole('option', { name: /^30\/09\/2026/ }));

    expect(await screen.findByRole('link', { name: 'VALE3' })).toBeVisible();
    expect(asOfShown()).toBe('30/09/2026');
    expect(router.state.location.search).toBe('?snapshot=snapshot-1');
  });

  it('WEB-12 shows the snapshot the calculation returned', async () => {
    const calculated = aRankingSnapshot({
      id: 'snapshot-3',
      asOf: '2026-10-29',
      companies: [aRankedCompany({ ticker: 'ABEV3', name: 'Ambev SA' })],
    });
    server.use(
      ...savedSnapshots(LATEST),
      http.post(rankingUrls.snapshots, () => HttpResponse.json(calculated, { status: 201 })),
    );
    const user = userEvent.setup();
    const router = renderRoute('/ranking');
    await screen.findByRole('link', { name: 'WEGE3' });

    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));

    expect(await screen.findByRole('link', { name: 'ABEV3' })).toBeVisible();
    expect(asOfShown()).toBe('29/10/2026');
    expect(router.state.location.search).toBe('?snapshot=snapshot-3');
  });

  it('WEB-13 tells when the calculation returned an existing snapshot, with its creation date', async () => {
    server.use(
      ...savedSnapshots(LATEST),
      http.post(rankingUrls.snapshots, () => HttpResponse.json(LATEST, { status: 200 })),
    );
    const user = userEvent.setup();
    renderRoute('/ranking');
    await screen.findByRole('link', { name: 'WEGE3' });

    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));

    expect(
      await screen.findByText('Os dados não mudaram: este é o mesmo ranking de 31/10/2026'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'WEGE3' })).toBeVisible();
  });

  it('WEB-14 shows the Problem Details detail in a toast and keeps the snapshot on screen', async () => {
    const detail = 'A data-base não pode ser posterior a hoje.';
    server.use(
      ...savedSnapshots(LATEST),
      http.post(rankingUrls.snapshots, () =>
        HttpResponse.json(aProblem(422, 'SCREENING_FUTURE_AS_OF', detail), { status: 422 }),
      ),
    );
    const user = userEvent.setup();
    const router = renderRoute('/ranking');
    await screen.findByRole('link', { name: 'WEGE3' });

    await user.type(screen.getByLabelText('Data-base do cálculo'), '2027-01-04');
    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));

    expect(await screen.findByText(detail)).toBeVisible();
    expect(screen.getByRole('link', { name: 'WEGE3' })).toBeVisible();
    expect(asOfShown()).toBe('30/10/2026');
    expect(router.state.location.search).toBe('');
  });

  it('WEB-15 shows "Nenhum ranking calculado ainda" with "Calcular ranking" when there is no snapshot', async () => {
    server.use(
      ...savedSnapshots(),
      http.post(rankingUrls.snapshots, () => HttpResponse.json(LATEST, { status: 201 })),
    );
    const user = userEvent.setup();
    renderRoute('/ranking');

    expect(await screen.findByText('Nenhum ranking calculado ainda')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Calcular ranking' }));

    expect(await screen.findByRole('link', { name: 'WEGE3' })).toBeVisible();
    expect(screen.queryByText('Nenhum ranking calculado ainda')).not.toBeInTheDocument();
  });

  it('WEB-16 shows skeletons in place of the header and the table while the snapshot loads', async () => {
    server.use(
      http.get(rankingUrls.latest, async () => {
        await delay('infinite');
        return HttpResponse.json(LATEST);
      }),
    );

    renderRoute('/ranking');

    expect(await screen.findByRole('status', { name: 'Carregando o ranking' })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('Data-base', { selector: 'dt' })).not.toBeInTheDocument();
  });

  it('WEB-17 shows the read error with "Tentar novamente", which reads again', async () => {
    let calls = 0;
    server.use(
      http.get(rankingUrls.snapshots, () => HttpResponse.json([summaryOf(LATEST)])),
      http.get(rankingUrls.latest, () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json(aProblem(500, 'INTERNAL', 'Falha ao ler o ranking.'), {
            status: 500,
          });
        }
        return HttpResponse.json(LATEST);
      }),
    );
    const user = userEvent.setup();
    renderRoute('/ranking');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Não foi possível carregar o ranking');
    expect(alert).toHaveTextContent('Falha ao ler o ranking.');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('link', { name: 'WEGE3' })).toBeVisible();
  });

  it('WEB-17 shows the read error when the snapshot of ?snapshot does not exist', async () => {
    server.use(
      ...savedSnapshots(LATEST),
      http.get(rankingUrls.snapshot('sumiu'), () =>
        HttpResponse.json(aProblem(404, 'RANKING_SNAPSHOT_NOT_FOUND', 'Ranking não encontrado.'), {
          status: 404,
        }),
      ),
    );

    renderRoute('/ranking?snapshot=sumiu');

    expect(await screen.findByRole('alert')).toHaveTextContent('Ranking não encontrado.');
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  });

  it('shows "Nenhuma empresa elegível nesta data-base" for a snapshot with zero rows', async () => {
    server.use(...savedSnapshots(aRankingSnapshot({ companies: [] })));

    renderRoute('/ranking');

    expect(await screen.findByText('Nenhuma empresa elegível nesta data-base')).toBeVisible();
    expect(within(screen.getByRole('table')).getAllByRole('columnheader')).toHaveLength(13);
  });

  it('LEG-01 shows the legal disclaimer on /ranking', async () => {
    server.use(...savedSnapshots(LATEST));

    renderRoute('/ranking');

    await screen.findByRole('link', { name: 'WEGE3' });
    expect(screen.getByRole('note')).toHaveTextContent(
      /^Ferramenta educacional.*Não constitui recomendação de investimento/,
    );
  });
});
