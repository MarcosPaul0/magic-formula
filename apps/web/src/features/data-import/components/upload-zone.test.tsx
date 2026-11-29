import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  aHistoryItem,
  aHistoryPage,
  anImportRun,
  aPreview,
  aProblem,
  dataImportUrls,
  dataPageHandlers,
} from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';

const ITR = new File(['conteudo'], 'itr_cia_aberta_2026.zip');
const FCA = new File(['conteudo'], 'fca_cia_aberta_2026.zip');
const BAD = new File(['conteudo'], 'cad_cia_aberta.csv');

const VALID_ITR = aPreview();
const VALID_FCA = aPreview({
  previewId: 'preview-2',
  fileName: 'fca_cia_aberta_2026.zip',
  detectedType: 'CVM_TICKERS',
  coveredPeriod: null,
  companyCount: 2,
  tickerCount: 1,
  recordCount: 1,
  warningCount: 3,
});
const REJECTION = 'Layout do arquivo cad_cia_aberta.csv mudou: coluna CNPJ_CIA ausente';

/** O corpo multipart não é legível no jsdom: as respostas seguem a ordem dos envios. */
function uploadsAnswering(...answers: readonly Response[]) {
  const pending = [...answers];
  const received = { count: 0 };
  return {
    received,
    handler: http.post(dataImportUrls.uploads, () => {
      received.count += 1;
      const answer = pending.shift();
      if (!answer) throw new Error('envio inesperado');
      return answer;
    }),
  };
}

const accepted = (preview: ReturnType<typeof aPreview>) =>
  HttpResponse.json(preview, { status: 201 });
const rejected = () =>
  HttpResponse.json(aProblem(422, 'MARKET_DATA_LAYOUT_CHANGED', REJECTION), { status: 422 });

const previewRow = (name: string): HTMLElement => {
  const list = screen.getByRole('list', { name: 'Arquivos enviados' });
  const row = within(list).getByText(name).closest('li');
  if (!row) throw new Error(`sem linha para ${name}`);
  return row;
};

const selectFiles = async (...files: readonly File[]) => {
  await userEvent.upload(await screen.findByLabelText('Selecionar arquivos'), [...files]);
};

const confirmButton = () => screen.findByRole('button', { name: 'Confirmar importação' });

describe('UploadZone', () => {
  describe('UPL-02 send files', () => {
    it('sends each selected file and shows type, period, counts and warnings on its row', async () => {
      const uploads = uploadsAnswering(accepted(VALID_ITR), accepted(VALID_FCA));
      server.use(uploads.handler, ...dataPageHandlers());
      renderRoute('/dados');

      await selectFiles(ITR, FCA);

      await within(screen.getByRole('list', { name: 'Arquivos enviados' })).findByText(
        'FCA da CVM',
      );
      expect(uploads.received.count).toBe(2);
      const itrRow = previewRow('itr_cia_aberta_2026.zip');
      expect(within(itrRow).getByText('ITR da CVM')).toBeVisible();
      expect(itrRow).toHaveTextContent('31/03/2026 a 30/09/2026');
      expect(itrRow).toHaveTextContent('3 empresas');
      expect(itrRow).toHaveTextContent('9 registros');
      expect(itrRow).toHaveTextContent('Nenhum alerta de validação');
      const fcaRow = previewRow('fca_cia_aberta_2026.zip');
      expect(fcaRow).toHaveTextContent('1 ticker');
      expect(fcaRow).toHaveTextContent('3 alertas de validação');
    });

    it('sends the files dropped on the upload area', async () => {
      const uploads = uploadsAnswering(accepted(VALID_ITR));
      server.use(uploads.handler, ...dataPageHandlers());
      renderRoute('/dados');
      const zone = await screen.findByRole('group', { name: 'Área de envio de arquivos' });

      fireEvent.drop(zone, { dataTransfer: { files: [ITR] } });

      await within(await screen.findByRole('list', { name: 'Arquivos enviados' })).findByText(
        'ITR da CVM',
      );
      expect(uploads.received.count).toBe(1);
    });

    it('shows the rejection message on the row, once, and keeps confirmation disabled', async () => {
      const uploads = uploadsAnswering(rejected());
      server.use(uploads.handler, ...dataPageHandlers());
      renderRoute('/dados');

      await selectFiles(BAD);

      expect(await screen.findAllByText(REJECTION)).toHaveLength(1);
      expect(within(previewRow('cad_cia_aberta.csv')).getByText(REJECTION)).toBeVisible();
      expect(await confirmButton()).toBeDisabled();
    });

    it('keeps "Confirmar importação" disabled with no file', async () => {
      server.use(...dataPageHandlers());

      renderRoute('/dados');

      expect(await confirmButton()).toBeDisabled();
    });
  });

  describe('UPL-04 confirmation', () => {
    it('imports only the valid files, shows the result per file and refreshes the history', async () => {
      const uploads = uploadsAnswering(accepted(VALID_ITR), rejected());
      let confirmedIds: unknown;
      let isImported = false;
      server.use(
        uploads.handler,
        http.post(dataImportUrls.confirmations, async ({ request }) => {
          confirmedIds = await request.json();
          isImported = true;
          return HttpResponse.json({ runId: 'run-1' }, { status: 202 });
        }),
        http.get(dataImportUrls.run('run-1'), () =>
          HttpResponse.json(
            anImportRun({
              status: 'SUCCEEDED',
              finishedAt: '2026-10-30T12:05:00.000Z',
              sources: [
                { id: 's0', source: 'itr_cia_aberta_2026.zip', result: 'SUCCEEDED', message: null },
              ],
            }),
          ),
        ),
        http.get(dataImportUrls.history, () =>
          HttpResponse.json(
            isImported
              ? aHistoryPage({
                  items: [aHistoryItem({ fileName: 'importado-agora.zip' })],
                  totalItems: 1,
                  totalPages: 1,
                })
              : aHistoryPage(),
          ),
        ),
        ...dataPageHandlers().slice(0, 1),
      );
      renderRoute('/dados');
      await selectFiles(ITR, BAD);
      await screen.findByText(REJECTION);
      const confirm = await confirmButton();
      expect(confirm).toBeEnabled();

      await userEvent.click(confirm);

      expect(await screen.findByText('Importação concluída')).toBeVisible();
      expect(confirmedIds).toEqual({ previewIds: ['preview-1'] });
      const progress = screen.getByRole('list', { name: 'Andamento por fonte' });
      const result = within(progress).getByText('itr_cia_aberta_2026.zip').closest('li');
      expect(result).toHaveTextContent('Importado');
      const files = screen.getByRole('list', { name: 'Arquivos enviados' });
      expect(within(files).queryByText('itr_cia_aberta_2026.zip')).not.toBeInTheDocument();
      expect(within(files).getByText('cad_cia_aberta.csv')).toBeVisible();
      expect(confirm).toBeDisabled();
    });

    it('keeps the rows and shows the detail when the preview has expired', async () => {
      const uploads = uploadsAnswering(accepted(VALID_ITR));
      server.use(
        uploads.handler,
        http.post(dataImportUrls.confirmations, () =>
          HttpResponse.json(
            aProblem(404, 'MARKET_DATA_PREVIEW_NOT_FOUND', 'A prévia expirou. Envie de novo.'),
            { status: 404 },
          ),
        ),
        ...dataPageHandlers(),
      );
      renderRoute('/dados');
      await selectFiles(ITR);
      await within(await screen.findByRole('list', { name: 'Arquivos enviados' })).findByText(
        'ITR da CVM',
      );

      await userEvent.click(await confirmButton());

      expect(await screen.findByText('A prévia expirou. Envie de novo.')).toBeVisible();
      expect(previewRow('itr_cia_aberta_2026.zip')).toBeVisible();
    });
  });

  describe('UPL-05 remove', () => {
    it('removes the row and deletes the stored upload', async () => {
      const uploads = uploadsAnswering(accepted(VALID_ITR));
      let isDeleted = false;
      server.use(
        uploads.handler,
        http.delete(dataImportUrls.upload('preview-1'), () => {
          isDeleted = true;
          return new HttpResponse(null, { status: 204 });
        }),
        ...dataPageHandlers(),
      );
      renderRoute('/dados');
      await selectFiles(ITR);
      const remove = await screen.findByRole('button', {
        name: 'Remover itr_cia_aberta_2026.zip',
      });
      await within(screen.getByRole('list', { name: 'Arquivos enviados' })).findByText(
        'ITR da CVM',
      );

      await userEvent.click(remove);

      expect(await screen.findByRole('button', { name: 'Confirmar importação' })).toBeDisabled();
      expect(screen.queryByRole('list', { name: 'Arquivos enviados' })).not.toBeInTheDocument();
      expect(isDeleted).toBe(true);
    });

    it('removes a rejected row without calling the API', async () => {
      const uploads = uploadsAnswering(rejected());
      server.use(uploads.handler, ...dataPageHandlers());
      renderRoute('/dados');
      await selectFiles(BAD);
      await screen.findByText(REJECTION);

      await userEvent.click(screen.getByRole('button', { name: 'Remover cad_cia_aberta.csv' }));

      expect(screen.queryByText(REJECTION)).not.toBeInTheDocument();
    });

    it('keeps the row and shows the detail when the deletion fails', async () => {
      const uploads = uploadsAnswering(accepted(VALID_ITR));
      server.use(
        uploads.handler,
        http.delete(dataImportUrls.upload('preview-1'), () =>
          HttpResponse.json(aProblem(500, 'INTERNAL_ERROR', 'Erro interno ao apagar.'), {
            status: 500,
          }),
        ),
        ...dataPageHandlers(),
      );
      renderRoute('/dados');
      await selectFiles(ITR);
      await within(await screen.findByRole('list', { name: 'Arquivos enviados' })).findByText(
        'ITR da CVM',
      );

      await userEvent.click(
        screen.getByRole('button', { name: 'Remover itr_cia_aberta_2026.zip' }),
      );

      expect(await screen.findByText('Erro interno ao apagar.')).toBeVisible();
      expect(previewRow('itr_cia_aberta_2026.zip')).toBeVisible();
    });
  });
});
