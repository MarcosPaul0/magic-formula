import { Decimal, err, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidScreeningParametersError } from '../errors/invalid-screening-parameters.error.js';

export const EXCLUDABLE_SECTORS = ['FINANCIAL', 'UTILITIES'] as const;
export type ExcludableSector = (typeof EXCLUDABLE_SECTORS)[number];

export interface ScreeningParametersProps {
  readonly minDailyLiquidity: Decimal;
  readonly liquidityWindowSessions: number;
  readonly minMarketCap: Decimal;
  readonly maxStatementAgeDays: number;
  readonly recentResultsDays: number;
  readonly blockRecentResults: boolean;
  readonly floorNegativeWorkingCapital: boolean;
  readonly includeLeasesInDebt: boolean;
  readonly includeMinorityInterestInEv: boolean;
  readonly maxSessionsWithoutTrade: number;
  readonly excludeJudicialRecovery: boolean;
  readonly excludedSectors: readonly ExcludableSector[];
}

export type ScreeningParametersInput = Omit<ScreeningParametersProps, 'excludedSectors'> & {
  readonly excludedSectors: readonly string[];
};

export type ScreeningParameterName = keyof ScreeningParametersProps;

export interface ScreeningParameterDescription {
  readonly label: string;
  readonly defaultDescription: string;
  readonly rangeDescription: string;
  readonly reference: 'Livro' | 'Adaptação B3';
}

const DESCRIPTIONS: Readonly<Record<ScreeningParameterName, ScreeningParameterDescription>> = {
  // [Adaptação B3] O livro só exclui "liquidez apenas limitada", sem fixar valor (nota 48).
  minDailyLiquidity: {
    label: 'Liquidez mínima diária',
    defaultDescription: 'R$ 1.000.000/dia',
    rangeDescription: 'a partir de R$ 0',
    reference: 'Adaptação B3',
  },
  // [Adaptação B3] 42 pregões são cerca de 2 meses; o livro não define a janela.
  liquidityWindowSessions: {
    label: 'Janela de liquidez',
    defaultDescription: '42 pregões',
    rangeDescription: 'de 1 a 252 pregões',
    reference: 'Adaptação B3',
  },
  // [Adaptação B3] R$ 1 bilhão compensa a liquidez menor da B3 (faixas do livro em dólar, p. 56).
  minMarketCap: {
    label: 'Valor de mercado mínimo',
    defaultDescription: 'R$ 1.000.000.000',
    rangeDescription: 'a partir de R$ 0',
    reference: 'Adaptação B3',
  },
  // Livro p. 148, nota 48: balanço mais recente.
  maxStatementAgeDays: {
    label: 'Idade máxima do balanço',
    defaultDescription: '200 dias',
    rangeDescription: 'de 1 a 730 dias',
    reference: 'Livro',
  },
  // Livro p. 105: aguardar depois de resultado recente.
  recentResultsDays: {
    label: 'Dias de resultado recente',
    defaultDescription: '7 dias',
    rangeDescription: 'de 0 a 60 dias',
    reference: 'Livro',
  },
  // Livro p. 105.
  blockRecentResults: {
    label: 'Bloquear compra com resultado recente',
    defaultDescription: 'Ligado',
    rangeDescription: 'ligado ou desligado',
    reference: 'Livro',
  },
  // [Adaptação B3] O livro não trata capital de giro negativo.
  floorNegativeWorkingCapital: {
    label: 'Zerar capital de giro negativo',
    defaultDescription: 'Ligado',
    rangeDescription: 'ligado ou desligado',
    reference: 'Adaptação B3',
  },
  // [Adaptação B3] Desligado fica próximo do livro.
  includeLeasesInDebt: {
    label: 'Incluir arrendamento na dívida',
    defaultDescription: 'Desligado',
    rangeDescription: 'ligado ou desligado',
    reference: 'Adaptação B3',
  },
  // [Adaptação B3] Desligado fica próximo do livro.
  includeMinorityInterestInEv: {
    label: 'Incluir minoritários no EV',
    defaultDescription: 'Desligado',
    rangeDescription: 'ligado ou desligado',
    reference: 'Adaptação B3',
  },
  // [Adaptação B3] O livro não define atraso de negociação.
  maxSessionsWithoutTrade: {
    label: 'Pregões sem negócio',
    defaultDescription: '5 pregões',
    rangeDescription: 'de 0 a 42 pregões',
    reference: 'Adaptação B3',
  },
  // [Adaptação B3] U9: o livro só cita dados não confiáveis (nota 48).
  excludeJudicialRecovery: {
    label: 'Excluir recuperação judicial',
    defaultDescription: 'Ligado',
    rangeDescription: 'ligado ou desligado',
    reference: 'Adaptação B3',
  },
  // Livro p. 105: financeiras e utilidades públicas ficam de fora.
  excludedSectors: {
    label: 'Setores excluídos',
    defaultDescription: 'Financeiro e Utilidade Pública',
    rangeDescription: 'Financeiro, Utilidade Pública ou nenhum',
    reference: 'Livro',
  },
};

const INTEGER_RANGES = {
  liquidityWindowSessions: { min: 1, max: 252 },
  maxStatementAgeDays: { min: 1, max: 730 },
  recentResultsDays: { min: 0, max: 60 },
  maxSessionsWithoutTrade: { min: 0, max: 42 },
} as const;

type IntegerParameterName = keyof typeof INTEGER_RANGES;

const INTEGER_PARAMETERS: readonly IntegerParameterName[] = [
  'liquidityWindowSessions',
  'maxStatementAgeDays',
  'recentResultsDays',
  'maxSessionsWithoutTrade',
];

const MINIMUM_PARAMETERS = ['minDailyLiquidity', 'minMarketCap'] as const;

function invalid(parameter: ScreeningParameterName): InvalidScreeningParametersError {
  const { label, rangeDescription } = DESCRIPTIONS[parameter];
  return new InvalidScreeningParametersError(parameter, label, rangeDescription);
}

function firstViolation(input: ScreeningParametersInput): ScreeningParameterName | undefined {
  const negative = MINIMUM_PARAMETERS.find((name) => input[name].isNegative());
  if (negative) return negative;
  const outOfRange = INTEGER_PARAMETERS.find((name) => {
    const value = input[name];
    const { min, max } = INTEGER_RANGES[name];
    return !Number.isInteger(value) || value < min || value > max;
  });
  if (outOfRange) return outOfRange;
  const isSubset = input.excludedSectors.every((sector) =>
    EXCLUDABLE_SECTORS.some((allowed) => allowed === sector),
  );
  return isSubset ? undefined : 'excludedSectors';
}

/** RF-CFG-01: parâmetros da triagem; `lookbackSessions` é detalhe do reader e não entra aqui. */
export class ScreeningParameters extends ValueObject<ScreeningParametersProps> {
  /** CFG-10: padrão, faixa e referência de cada parâmetro. */
  static readonly DESCRIPTIONS = DESCRIPTIONS;

  /** CFG-02: valores de 03 §1 e §2. */
  static readonly DEFAULTS = new ScreeningParameters({
    minDailyLiquidity: Decimal.fromInteger(1_000_000),
    liquidityWindowSessions: 42,
    minMarketCap: Decimal.fromInteger(1_000_000_000),
    maxStatementAgeDays: 200,
    recentResultsDays: 7,
    blockRecentResults: true,
    floorNegativeWorkingCapital: true,
    includeLeasesInDebt: false,
    includeMinorityInterestInEv: false,
    maxSessionsWithoutTrade: 5,
    excludeJudicialRecovery: true,
    excludedSectors: EXCLUDABLE_SECTORS,
  });

  private constructor(props: ScreeningParametersProps) {
    super(props);
  }

  static create(
    input: ScreeningParametersInput,
  ): Result<ScreeningParameters, InvalidScreeningParametersError> {
    const violation = firstViolation(input);
    if (violation) return err(invalid(violation));
    return ok(
      new ScreeningParameters({
        ...input,
        // Ordem canônica: os mesmos setores geram sempre o mesmo valor (PIT-07).
        excludedSectors: EXCLUDABLE_SECTORS.filter((sector) =>
          input.excludedSectors.includes(sector),
        ),
      }),
    );
  }

  get minDailyLiquidity(): Decimal {
    return this.props.minDailyLiquidity;
  }

  get liquidityWindowSessions(): number {
    return this.props.liquidityWindowSessions;
  }

  get minMarketCap(): Decimal {
    return this.props.minMarketCap;
  }

  get maxStatementAgeDays(): number {
    return this.props.maxStatementAgeDays;
  }

  get recentResultsDays(): number {
    return this.props.recentResultsDays;
  }

  get blockRecentResults(): boolean {
    return this.props.blockRecentResults;
  }

  get floorNegativeWorkingCapital(): boolean {
    return this.props.floorNegativeWorkingCapital;
  }

  get includeLeasesInDebt(): boolean {
    return this.props.includeLeasesInDebt;
  }

  get includeMinorityInterestInEv(): boolean {
    return this.props.includeMinorityInterestInEv;
  }

  get maxSessionsWithoutTrade(): number {
    return this.props.maxSessionsWithoutTrade;
  }

  get excludeJudicialRecovery(): boolean {
    return this.props.excludeJudicialRecovery;
  }

  get excludedSectors(): readonly ExcludableSector[] {
    return this.props.excludedSectors;
  }
}
