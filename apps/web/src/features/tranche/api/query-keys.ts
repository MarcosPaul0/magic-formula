export const trancheKeys = {
  byNumber: (trancheNumber: number) => ['tranche', trancheNumber] as const,
};

/**
 * A chave da consulta do plano em `/carteira`: depois de cada alteração no lote, a carteira relê
 * a situação dos lotes e as posições. Repetida aqui porque uma feature não importa a outra.
 */
export const PORTFOLIO_PLAN_KEY = ['portfolio-plan'] as const;
