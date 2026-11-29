import { Decimal, type LocalDate } from '@mf/shared-kernel';

import { SectorExclusionPolicy } from '../policies/sector-exclusion.policy.js';
import { ShareCountJumpPolicy } from '../policies/share-count-jump.policy.js';
import { workingCapitalPolicyFor } from '../policies/working-capital.policy.js';
import type {
  CompanyFacts,
  CompanyStatementFacts,
  StatementFiguresFacts,
} from '../value-objects/company-facts.vo.js';
import type { ScreeningParameters } from '../value-objects/screening-parameters.vo.js';
import type { TickerFacts } from '../value-objects/ticker-facts.vo.js';
import type {
  CalculationProvenance,
  MarketCapPriceFacts,
  UniverseCandidate,
  UniverseMarker,
} from '../value-objects/universe-candidate.vo.js';
import { EarningsYieldCalculator } from './earnings-yield.calculator.js';
import { LiquidityCalculator } from './liquidity.calculator.js';
import {
  MarketCapCalculator,
  type MarketCapResult,
  type PricingQuote,
} from './market-cap.calculator.js';
import { ReturnOnCapitalCalculator } from './return-on-capital.calculator.js';

type RequiredFigures = {
  readonly [Name in Exclude<keyof StatementFiguresFacts, 'equity' | 'minorityInterest'>]: Decimal;
};

function requiredFiguresOf(figures: StatementFiguresFacts): RequiredFigures | undefined {
  const {
    currentAssets,
    cash,
    financialInvestments,
    currentLiabilities,
    currentLoans,
    nonCurrentLoans,
    fixedAssets,
  } = figures;
  if (
    !currentAssets ||
    !cash ||
    !financialInvestments ||
    !currentLiabilities ||
    !currentLoans ||
    !nonCurrentLoans ||
    !fixedAssets
  ) {
    return undefined;
  }
  return {
    currentAssets,
    cash,
    financialInvestments,
    currentLiabilities,
    currentLoans,
    nonCurrentLoans,
    fixedAssets,
    leaseLiabilities: figures.leaseLiabilities,
  };
}

function marketCapOf(facts: CompanyFacts): MarketCapResult {
  const statement = facts.statement;
  if (!statement?.shares) return { kind: 'no-shares' };
  return MarketCapCalculator.calculate({
    ...MarketCapCalculator.pricesFrom(facts.tickers),
    commonShares: statement.shares.commonOutstanding,
    preferredShares: statement.shares.preferredOutstanding,
    // UNI-10 não lista o PL: sem ele, IND-12 decide a escala pela quantidade negociada.
    equity: statement.figures.equity ?? Decimal.ZERO,
  });
}

function missingTermsOf(
  statement: CompanyStatementFacts | undefined,
  marketCap: MarketCapResult,
): readonly string[] {
  if (!statement) return [];
  const hasEbitTerm = statement.missingFigures.some((term) => term.startsWith('ebit'));
  return [
    ...statement.missingFigures,
    ...(statement.ebitTtm === undefined && !hasEbitTerm ? ['ebitTtm'] : []),
    ...(marketCap.kind === 'no-shares' ? ['shares'] : []),
    ...(marketCap.kind === 'no-price' ? ['price'] : []),
  ];
}

type Indicators = Partial<
  Pick<
    UniverseCandidate,
    | 'netWorkingCapital'
    | 'tangibleCapital'
    | 'returnOnCapital'
    | 'netDebt'
    | 'enterpriseValue'
    | 'earningsYield'
  >
>;

function indicatorsOf(
  statement: CompanyStatementFacts | undefined,
  marketCap: Decimal | undefined,
  parameters: ScreeningParameters,
): Indicators {
  const figures = statement && requiredFiguresOf(statement.figures);
  if (!statement?.ebitTtm || !figures) return {};
  const { ebitTtm } = statement;
  const returnOnCapital = ReturnOnCapitalCalculator.calculate(
    { ebitTtm, ...figures },
    workingCapitalPolicyFor(parameters),
  );
  if (!marketCap) return returnOnCapital;
  return {
    ...returnOnCapital,
    ...EarningsYieldCalculator.calculate(
      { ebitTtm, marketCap, minorityInterest: statement.figures.minorityInterest, ...figures },
      parameters,
    ),
  };
}

/** IND-18: compara o que a empresa informou; a inferência de AD-005 não entra na conta. */
function hasSuspectShareCount(statement: CompanyStatementFacts | undefined): boolean {
  if (!statement?.shares || !statement.previousTotalShares) return false;
  return ShareCountJumpPolicy.isSuspect({
    reportedShares: statement.shares.commonOutstanding.plus(statement.shares.preferredOutstanding),
    previousShares: statement.previousTotalShares,
  });
}

function markersOf(
  facts: CompanyFacts,
  marketCap: MarketCapResult,
  isUndefinedSector: boolean,
  isRecentResult: boolean,
): readonly UniverseMarker[] {
  const markers: readonly (UniverseMarker | false)[] = [
    isRecentResult && 'resultado_recente',
    marketCap.kind === 'calculated' && marketCap.isPriceEstimated && 'preco_estimado',
    marketCap.kind === 'calculated' &&
      marketCap.isShareCountInferred &&
      'quantidade_acoes_inferida',
    hasSuspectShareCount(facts.statement) && 'quantidade_acoes_suspeita',
    facts.statement?.hasEmptyCurrentVersion === true && 'versao_vigente_sem_linhas',
    isUndefinedSector && 'setor_indefinido',
  ];
  return markers.filter((marker) => marker !== false);
}

/** DET-02: sem preço da classe, vale o da outra, como no cálculo do valor de mercado. */
function marketCapPricesOf(
  tickers: readonly TickerFacts[],
  marketCap: MarketCapResult,
): readonly MarketCapPriceFacts[] {
  if (marketCap.kind !== 'calculated') return [];
  const { common, preferred } = MarketCapCalculator.quotesFrom(tickers);
  const classes: readonly {
    readonly shareClass: MarketCapPriceFacts['shareClass'];
    readonly quote: PricingQuote | undefined;
    readonly outstandingShares: MarketCapPriceFacts['outstandingShares'];
  }[] = [
    { shareClass: 'ON', quote: common ?? preferred, outstandingShares: marketCap.commonShares },
    { shareClass: 'PN', quote: preferred ?? common, outstandingShares: marketCap.preferredShares },
  ];
  return classes.flatMap(({ shareClass, quote, outstandingShares }) =>
    quote && outstandingShares.isPositive() ? [{ ...quote, shareClass, outstandingShares }] : [],
  );
}

/** RF-IND-05: documento, contas, termos do LTM e preços que formaram os indicadores. */
function provenanceOf(
  facts: CompanyFacts,
  marketCap: MarketCapResult,
): CalculationProvenance | undefined {
  const { statement } = facts;
  if (!statement) return undefined;
  return {
    document: statement.document,
    figureSources: statement.figureSources,
    ebitTerms: statement.ebitTerms,
    marketCapPrices: marketCapPricesOf(facts.tickers, marketCap),
  };
}

/** Fatos + parâmetros → candidato. Quem vai sair calcula só o que der, para mostrar a evidência. */
export const UniverseCandidateFactory = {
  build(
    facts: CompanyFacts,
    settings: { readonly parameters: ScreeningParameters; readonly asOf: LocalDate },
  ): UniverseCandidate {
    const { parameters, asOf } = settings;
    const sectorExclusion = SectorExclusionPolicy.evaluate({
      b3EconomicSector: facts.b3EconomicSector,
      cvmSector: facts.cvmSector,
      excludedSectors: parameters.excludedSectors,
    });
    const liquidity = LiquidityCalculator.calculate(facts.tickers);
    const marketCap = marketCapOf(facts);
    const marketCapValue = marketCap.kind === 'calculated' ? marketCap.marketCap : undefined;
    const daysSinceResults = facts.statement?.currentVersionReceivedAt.daysUntil(asOf);
    // 03 §1.5, livro p. 105: exatamente no limite ainda é recente, porque a regra é `≤`.
    const isRecentResult =
      daysSinceResults !== undefined && daysSinceResults <= parameters.recentResultsDays;
    const indicators = indicatorsOf(facts.statement, marketCapValue, parameters);
    return {
      cnpj: facts.cnpj,
      name: facts.name,
      status: facts.status,
      issuerStatus: facts.issuerStatus,
      market: facts.market,
      sector: facts.b3EconomicSector ?? facts.cvmSector,
      sectorExclusion,
      tickers: facts.tickers,
      representativeTicker: liquidity?.representativeTicker,
      statementReferenceDate: facts.statement?.referenceDate,
      missingTerms: missingTermsOf(facts.statement, marketCap),
      liquidity: liquidity?.liquidity,
      marketCap: marketCapValue,
      ebitTtm: facts.statement?.ebitTtm,
      netWorkingCapital: indicators.netWorkingCapital,
      tangibleCapital: indicators.tangibleCapital,
      netDebt: indicators.netDebt,
      enterpriseValue: indicators.enterpriseValue,
      returnOnCapital: indicators.returnOnCapital,
      earningsYield: indicators.earningsYield,
      markers: markersOf(
        facts,
        marketCap,
        sectorExclusion.kind === 'kept' && sectorExclusion.isUndefinedSector,
        isRecentResult,
      ),
      // UNI-19: a empresa continua no universo; quem impede a compra é a E4.
      isPurchaseBlocked: isRecentResult && parameters.blockRecentResults,
      daysSinceResults,
      provenance: provenanceOf(facts, marketCap),
    };
  },
};
