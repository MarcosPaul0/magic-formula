import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

import type { ImportRunResponse } from '@mf/contracts';

import { fixturePath } from '../../builders/fixtures.js';
import { type FakeSourceServer, fileWithEtag, type SourceRoute } from './fake-source-server.js';

const RUN_END_TIMEOUT_MS = 20_000;
const RUN_POLL_INTERVAL_MS = 20;

export async function fetchRun(baseUrl: string, runId: string): Promise<ImportRunResponse> {
  const response = await fetch(`${baseUrl}/api/v1/data-imports/runs/${runId}`);
  return (await response.json()) as ImportRunResponse;
}

/** O processamento é em segundo plano: todo teste espera o fim antes de desmontar o banco. */
export async function waitForRunEnd(baseUrl: string, runId: string): Promise<ImportRunResponse> {
  const deadline = Date.now() + RUN_END_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const run = await fetchRun(baseUrl, runId);
    if (run.status !== 'RUNNING') return run;
    await sleep(RUN_POLL_INTERVAL_MS);
  }
  throw new Error(`A execução ${runId} não terminou a tempo`);
}

const CVM = '/dados/CIA_ABERTA';

export const CADASTRE_PATH = `${CVM}/CAD/DADOS/cad_cia_aberta.csv`;

/** Rotas das 10 fontes de uma atualização em 2026-10-28, sobre uma base vazia. */
export function officialSourceRoutes(): ReadonlyMap<string, SourceRoute> {
  const file = (relativePath: string): SourceRoute =>
    fileWithEtag(readFileSync(fixturePath(relativePath)), `"${relativePath}"`);
  const statements = [2026, 2025, 2024].flatMap<[string, SourceRoute]>((year) => [
    [
      `${CVM}/DOC/ITR/DADOS/itr_cia_aberta_${String(year)}.zip`,
      file('cvm/itr_cia_aberta_2026.zip'),
    ],
    [
      `${CVM}/DOC/DFP/DADOS/dfp_cia_aberta_${String(year)}.zip`,
      file('cvm/dfp_cia_aberta_2025.zip'),
    ],
  ]);
  return new Map<string, SourceRoute>([
    [CADASTRE_PATH, file('cvm/cad_cia_aberta.csv')],
    [`${CVM}/DOC/FCA/DADOS/fca_cia_aberta_2026.zip`, file('cvm/fca_cia_aberta_2026.zip')],
    ...statements,
    ['/InstDados/SerHist/COTAHIST_A2026.ZIP', file('b3/COTAHIST_D27102026.ZIP')],
    [
      '/dados/serie/bcdata.sgs.12/dados?formato=json&dataInicial=01/01/2024&dataFinal=28/10/2026',
      file('bcb/sgs-12-2026-09.json'),
    ],
  ]);
}

export function useRoutes(
  server: FakeSourceServer,
  routes: ReadonlyMap<string, SourceRoute>,
): void {
  for (const [path, route] of routes) server.routes.set(path, route);
}

/** Segura a resposta de uma rota: enquanto isso, a execução continua em `RUNNING`. */
export function heldRoute(route: SourceRoute): { route: SourceRoute; release: () => void } {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  return {
    route: (response, request) => {
      void gate.then(() => {
        route(response, request);
      });
    },
    release: () => {
      release();
    },
  };
}
