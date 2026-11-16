export const screeningParametersKeys = {
  all: ['screening-parameters'] as const,
};

export const b3HolidayKeys = {
  all: ['b3-holidays'] as const,
  byYear: (year: number) => ['b3-holidays', year] as const,
};

/**
 * HOL-06: incluir ou remover um feriado muda as datas dos lotes pendentes em `/carteira`. Repetida
 * aqui porque uma feature não importa a outra.
 */
export const PORTFOLIO_PLAN_KEY = ['portfolio-plan'] as const;
