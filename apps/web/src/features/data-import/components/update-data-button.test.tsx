import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  aDataStatus,
  anImportRun,
  aProblem,
  dataImportUrls,
  dataPageHandlers,
} from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';

/** O polling real é de 2 segundos: o segundo estado da execução chega depois disso. */
const AFTER_NEXT_POLL = { timeout: 4_000 };

const startAccepted = () =>
  http.post(dataImportUrls.updates, () => HttpResponse.json({ runId: 'run-1' }, { status: 202 }));

const button = () => screen.findByRole('button', { name: 'Atualizar dados' });

const sourceRow = (name: string): HTMLElement => {
  const progress = screen.getByRole('list', { name: 'Andamento por fonte' });
  const row = within(progress).getByText(name).closest('li');
  if (!row) throw new Error(`sem linha para ${name}`);
  return row;
};

describe('UpdateDataButton', () => {
  describe('REG-08 update in progress', () => {
    it('disables the button, shows progress per source until the end and refreshes the status', async () => {
      const inProgress = anImportRun({
        sources: [
          { id: 's0', source: 'cad_cia_aberta.csv', result: 'SUCCEEDED', message: null },
          { id: 's1', source: 'COTAHIST', result: 'RUNNING', message: null },
          { id: 's2', source: 'CDI', result: 'PENDING', message: null },
        ],
      });
      const finished = anImportRun({
        status: 'SUCCEEDED',
        finishedAt: '2026-10-30T12:05:00.000Z',
        sources: [
          { id: 's0', source: 'cad_cia_aberta.csv', result: 'SUCCEEDED', message: null },
          { id: 's1', source: 'COTAHIST', result: 'SUCCEEDED', message: null },
          { id: 's2', source: 'CDI', result: 'NOT_MODIFIED', message: null },
        ],
      });
      let polls = 0;
      let isDone = false;
      server.use(
        startAccepted(),
        http.get(dataImportUrls.run('run-1'), () => {
          polls += 1;
          if (polls === 1) return HttpResponse.json(inProgress);
          isDone = true;
          return HttpResponse.json(finished);
        }),
        http.get(dataImportUrls.status, () =>
          HttpResponse.json(aDataStatus({ lastSession: isDone ? '2026-10-29' : '2026-10-27' })),
        ),
        ...dataPageHandlers().slice(1),
      );
      renderRoute('/dados');
      const update = await button();
      expect(await screen.findByText('27/10/2026')).toBeVisible();

      await userEvent.click(update);

      expect(await screen.findByText('Importação em andamento')).toBeVisible();
      expect(update).toBeDisabled();
      expect(within(sourceRow('COTAHIST')).getByText('Em andamento')).toBeVisible();
      expect(within(sourceRow('CDI')).getByText('Na fila')).toBeVisible();
      expect(within(sourceRow('cad_cia_aberta.csv')).getByText('Importado')).toBeVisible();

      expect(await screen.findByText('Importação concluída', {}, AFTER_NEXT_POLL)).toBeVisible();
      expect(update).toBeEnabled();
      expect(within(sourceRow('CDI')).getByText('Sem novidade')).toBeVisible();
      expect(await screen.findByText('29/10/2026')).toBeVisible();
      expect(polls).toBe(2);
    }, 10_000);

    it('shows the detail in a toast when another run is in progress, and stays enabled', async () => {
      server.use(
        http.post(dataImportUrls.updates, () =>
          HttpResponse.json(
            aProblem(409, 'MARKET_DATA_UPDATE_CONFLICT', 'Já existe uma atualização em andamento.'),
            { status: 409 },
          ),
        ),
        ...dataPageHandlers(),
      );
      renderRoute('/dados');
      const update = await button();

      await userEvent.click(update);

      expect(await screen.findByText('Já existe uma atualização em andamento.')).toBeVisible();
      expect(update).toBeEnabled();
    });
  });

  describe('REG-09 failed source', () => {
    it('shows the message of the source and a link to the upload steps', async () => {
      const failed = anImportRun({
        status: 'FAILED',
        finishedAt: '2026-10-30T12:05:00.000Z',
        sources: [
          { id: 's0', source: 'CDI', result: 'NOT_MODIFIED', message: null },
          {
            id: 's1',
            source: 'itr_cia_aberta_2026.zip',
            result: 'FAILED',
            message:
              'Fonte fora do ar. Envie itr_cia_aberta_2026.zip manualmente em /dados#envio-manual.',
          },
        ],
      });
      server.use(
        startAccepted(),
        http.get(dataImportUrls.run('run-1'), () => HttpResponse.json(failed)),
        ...dataPageHandlers(),
      );
      renderRoute('/dados');

      await userEvent.click(await button());

      expect(await screen.findByText('Importação concluída com falhas')).toBeVisible();
      const row = sourceRow('itr_cia_aberta_2026.zip');
      expect(within(row).getByText('Falhou')).toBeVisible();
      expect(row).toHaveTextContent(
        'Fonte fora do ar. Envie itr_cia_aberta_2026.zip manualmente em envio manual.',
      );
      expect(within(row).getByRole('link', { name: 'envio manual' })).toHaveAttribute(
        'href',
        '#envio-manual',
      );
      expect(screen.queryByText(/\/dados#envio-manual/)).not.toBeInTheDocument();
    });
  });
});
