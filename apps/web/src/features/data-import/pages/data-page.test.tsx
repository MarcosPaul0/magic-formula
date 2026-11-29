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
  dataPageHandlers,
} from '@/test/data-import-api';
import { server } from '@/test/msw-server';
import { renderRoute } from '@/test/render-route';

const QUOTES_ALERT = 'Cotações desatualizadas';
const STATEMENTS_ALERT = 'Demonstrações desatualizadas';

describe('/dados status', () => {
  describe('REG-02 dates', () => {
    it('shows the last session, the last ITR/DFP and the last cadastre import in DD/MM/AAAA', async () => {
      server.use(...dataPageHandlers());

      renderRoute('/dados');

      const session = await screen.findByText('Último pregão');
      expect(session.nextElementSibling).toHaveTextContent('27/10/2026');
      expect(screen.getByText('Último ITR/DFP recebido').nextElementSibling).toHaveTextContent(
        '21/10/2026',
      );
      expect(
        screen.getByText('Última importação do cadastro').nextElementSibling,
      ).toHaveTextContent('30/10/2026');
    });

    it('shows no alert when the data is fresh', async () => {
      server.use(...dataPageHandlers());

      renderRoute('/dados');
      await screen.findByText('Último pregão');

      expect(screen.queryByText(QUOTES_ALERT)).not.toBeInTheDocument();
      expect(screen.queryByText(STATEMENTS_ALERT)).not.toBeInTheDocument();
    });
  });

  describe('REG-03 quotes alert', () => {
    it('shows only the quotes alert when the API flags the quotes', async () => {
      server.use(...dataPageHandlers(aDataStatus({ isQuotesStale: true })));

      renderRoute('/dados');

      expect(await screen.findByText(QUOTES_ALERT)).toBeVisible();
      expect(screen.getByRole('alert')).toHaveTextContent('mais de 5 dias úteis');
      expect(screen.queryByText(STATEMENTS_ALERT)).not.toBeInTheDocument();
    });
  });

  describe('REG-04 statements alert', () => {
    it('shows only the statements alert when the API flags the statements', async () => {
      server.use(...dataPageHandlers(aDataStatus({ isStatementsStale: true })));

      renderRoute('/dados');

      expect(await screen.findByText(STATEMENTS_ALERT)).toBeVisible();
      expect(screen.getByRole('alert')).toHaveTextContent('prazo da CVM');
      expect(screen.queryByText(QUOTES_ALERT)).not.toBeInTheDocument();
    });
  });

  describe('REG-05 empty database', () => {
    it('points to "Atualizar dados" and to the upload', async () => {
      server.use(
        ...dataPageHandlers(
          aDataStatus({
            isEmpty: true,
            lastSession: null,
            lastStatementReceivedAt: null,
            lastCadastreImportDate: null,
          }),
        ),
      );

      renderRoute('/dados');

      const heading = await screen.findByRole('heading', { name: 'A base ainda não tem dados' });
      const card = heading.parentElement as HTMLElement;
      expect(card).toHaveTextContent('Atualizar dados');
      expect(within(card).getByRole('link', { name: 'envio manual' })).toHaveAttribute(
        'href',
        '#envio-manual',
      );
      expect(screen.queryByText('Último pregão')).not.toBeInTheDocument();
    });
  });

  describe('REG-06 loading', () => {
    it('shows a skeleton while the status is loading', async () => {
      const response = Promise.withResolvers<undefined>();
      server.use(
        http.get(dataImportUrls.status, async () => {
          await response.promise;
          return HttpResponse.json(aDataStatus());
        }),
        ...dataPageHandlers().slice(1),
      );

      renderRoute('/dados');

      const skeleton = await screen.findByRole('status', {
        name: 'Carregando a situação dos dados',
      });
      expect(skeleton.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
      expect(screen.queryByText('Último pregão')).not.toBeInTheDocument();
      response.resolve(undefined);
      expect(await screen.findByText('Último pregão')).toBeVisible();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('REG-07 failure', () => {
    it('shows the error and "Tentar novamente" repeats the request and shows the dates', async () => {
      let requests = 0;
      server.use(
        http.get(dataImportUrls.status, () => {
          requests += 1;
          if (requests === 1) {
            return HttpResponse.json(aProblem(500, 'INTERNAL_ERROR', 'Erro interno'), {
              status: 500,
            });
          }
          return HttpResponse.json(aDataStatus());
        }),
        ...dataPageHandlers().slice(1),
      );
      renderRoute('/dados');
      const retry = await screen.findByRole('button', { name: 'Tentar novamente' });
      expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar');

      await userEvent.click(retry);

      expect(await screen.findByText('Último pregão')).toBeVisible();
      expect(requests).toBe(2);
      expect(screen.queryByRole('button', { name: 'Tentar novamente' })).not.toBeInTheDocument();
    });
  });

  describe('REG-11 sidebar', () => {
    it('opens /dados from the "Dados" item and marks it as the current page', async () => {
      server.use(...dataPageHandlers());
      renderRoute('/');
      const item = await screen.findByRole('link', { name: 'Dados' });

      await userEvent.click(item);

      expect(await screen.findByRole('heading', { level: 1, name: 'Dados' })).toBeVisible();
      expect(item).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('REG-12 360 px wide', () => {
    it('lets the page shrink, with no fixed width and no scroll of its own', async () => {
      server.use(...dataPageHandlers());

      renderRoute('/dados');

      const page = await screen.findByTestId('data-page');
      expect(page).toHaveClass('min-w-0');
      expect(page.className).not.toMatch(/overflow|w-\[/);
    });

    it('scrolls sideways only inside the history table', async () => {
      server.use(
        http.get(dataImportUrls.status, () => HttpResponse.json(aDataStatus())),
        http.get(dataImportUrls.history, () =>
          HttpResponse.json(
            aHistoryPage({ items: [aHistoryItem()], totalItems: 1, totalPages: 1 }),
          ),
        ),
      );

      renderRoute('/dados');

      const table = await screen.findByRole('table');
      expect(table.parentElement).toHaveClass('overflow-x-auto');
      expect(screen.getByTestId('data-page').querySelectorAll('.overflow-x-auto')).toHaveLength(1);
    });
  });
});
