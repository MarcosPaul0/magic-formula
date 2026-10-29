import type { ProblemDetails, ValidationIssue } from '@mf/contracts';

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';

const TITLE_BY_STATUS: Readonly<Record<number, string>> = {
  400: 'Requisição inválida',
  404: 'Recurso não encontrado',
  409: 'Conflito com o estado atual',
  422: 'Regra de negócio violada',
  500: 'Erro interno',
};

export interface ProblemInput {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly errors?: readonly ValidationIssue[];
}

/** RFC 9457: `type` é derivado do `code` (`PLAN_NOT_FOUND` → `/problems/plan-not-found`). */
export function buildProblemDetails(input: ProblemInput): ProblemDetails {
  const problem: ProblemDetails = {
    type: `/problems/${input.code.toLowerCase().replaceAll('_', '-')}`,
    title: TITLE_BY_STATUS[input.status] ?? 'Erro na requisição',
    status: input.status,
    detail: input.detail,
    code: input.code,
  };
  return input.errors ? { ...problem, errors: [...input.errors] } : problem;
}
