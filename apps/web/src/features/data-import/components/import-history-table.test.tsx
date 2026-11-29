import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  aDataStatus,
  aHistoryItem,
  aHistoryPage,
  aProblem,
  dataImportUrls,
} from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';

const statusHandler = http.get(dataImportUrls.status, () => HttpResponse.json(aDataStatus()));

const pageItems = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) =>
    aHistoryItem({
      id: `import-${String(start + index)}`,
      fileName: `arquivo-${String(start + index)}.zip`,
    }),
  );

/** A API é quem ordena e pagina; aqui ela responde cada `?page=N` como a real responderia. */
const pagedHistory = () =>
  http.get(dataImportUrls.history, ({ request }) => {
    const page = Number(new URL(request.url).searchParams.get('page'));
    const items = page === 1 ? pageItems(1, 20) : pageItems(21, 5);
    return HttpResponse.json(aHistoryPage({ items, page, totalItems: 25, totalPages: 2 }));
  });

const fileNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[2]?.textContent);

describe('ImportHistoryTable', () => {
  describe('REG-10 history', () => {
    it('lists the page in the order of the API, with the fields of each import', async () => {
      server.use(
        statusHandler,
        http.get(dataImportUrls.history, () =>
          HttpResponse.json(
            aHistoryPage({
              items: [
                aHistoryItem({ id: 'novo', fileName: 'novo.zip' }),
                aHistoryItem({
                  id: 'velho',
                  fileName: 'velho.zip',
                  source: 'CVM_QUARTERLY',
                  importedAt: '2026-10-28T01:30:00.000Z',
                  recordCount: 4321,
                  result: 'FAILED',
                  errorMessage: 'Layout do arquivo velho.zip mudou',
                }),
              ],
              totalItems: 2,
              totalPages: 1,
            }),
          ),
        ),
      );

      renderRoute('/dados');

      await screen.findByRole('table');
      expect(fileNames()).toEqual(['novo.zip', 'velho.zip']);
      const row = screen.getByRole('row', { name: /velho\.zip/ });
      expect(row).toHaveTextContent('27/10/2026, 22:30');
      expect(row).toHaveTextContent('ITR da CVM');
      expect(row).toHaveTextContent('4.321');
      expect(row).toHaveTextContent('Falhou');
      expect(row).toHaveTextContent('Layout do arquivo velho.zip mudou');
      expect(row).toHaveTextContent('cotahist@1');
      expect(row).toHaveTextContent('0123456789ab');
    });

    it('moves with "Próxima" and back with "Anterior", disabling them at the ends', async () => {
      server.use(statusHandler, pagedHistory());
      renderRoute('/dados');
      await screen.findByRole('table');
      expect(fileNames()).toHaveLength(20);
      expect(screen.getByText('Página 1 de 2')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();

      await userEvent.click(screen.getByRole('button', { name: 'Próxima' }));

      await screen.findByText('Página 2 de 2');
      expect(fileNames()).toEqual([
        'arquivo-21.zip',
        'arquivo-22.zip',
        'arquivo-23.zip',
        'arquivo-24.zip',
        'arquivo-25.zip',
      ]);
      expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();

      await userEvent.click(screen.getByRole('button', { name: 'Anterior' }));

      await screen.findByText('Página 1 de 2');
      expect(fileNames()[0]).toBe('arquivo-1.zip');
    });

    it('shows the empty state when nothing was imported', async () => {
      server.use(
        statusHandler,
        http.get(dataImportUrls.history, () => HttpResponse.json(aHistoryPage())),
      );

      renderRoute('/dados');

      expect(await screen.findByText('Nenhuma importação registrada até agora.')).toBeVisible();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });

    it('shows the failure and "Tentar novamente" repeats the request', async () => {
      let requests = 0;
      server.use(
        statusHandler,
        http.get(dataImportUrls.history, () => {
          requests += 1;
          if (requests === 1) {
            return HttpResponse.json(aProblem(500, 'INTERNAL_ERROR', 'Erro'), { status: 500 });
          }
          return HttpResponse.json(
            aHistoryPage({ items: [aHistoryItem()], totalItems: 1, totalPages: 1 }),
          );
        }),
      );
      renderRoute('/dados');
      const retry = await screen.findByRole('button', { name: 'Tentar novamente' });

      await userEvent.click(retry);

      expect(await screen.findByRole('table')).toBeVisible();
    });
  });
});
