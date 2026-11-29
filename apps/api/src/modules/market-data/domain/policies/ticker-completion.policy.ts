import type { ShareClass } from '../model/ticker-listing.entity.js';

const ISSUER_CODE_LENGTH = 4;
/** TKR-02: finais de ON, PN e UNIT. `AZUL53` e `AZUL97` ficam de fora (TKR-04). */
const SHARE_TICKER_SUFFIX = /^(3|4|5|6|7|8|11)$/;
const BOLSA_MARKET = 'Bolsa';

/** TKR-03: a ordem não importa, porque nenhum prefixo contém outro. */
const SHARE_CLASS_BY_SPECIFICATION_PREFIX: readonly (readonly [string, ShareClass])[] = [
  ['ON', 'ON'],
  ['PN', 'PN'],
  ['UNT', 'UNIT'],
];

export interface ListedTicker {
  readonly ticker: string;
  readonly shareClass: ShareClass;
  readonly isActive: boolean;
  readonly market: string | undefined;
}

export interface QuotedTicker {
  readonly ticker: string;
  readonly specification: string;
}

export interface TickerCompletionInput {
  readonly cnpj: string;
  readonly listings: readonly ListedTicker[];
  readonly quotedTickers: readonly QuotedTicker[];
  /** TKR-01: CNPJ → código do emissor; a tabela é da ACL do FCA. */
  readonly issuerCodeCorrections: ReadonlyMap<string, string>;
}

export function issuerCodeOf(ticker: string): string {
  return ticker.slice(0, ISSUER_CODE_LENGTH);
}

function shareClassOf(specification: string): ShareClass | undefined {
  return SHARE_CLASS_BY_SPECIFICATION_PREFIX.find(([prefix]) =>
    specification.startsWith(prefix),
  )?.[1];
}

function hasShareTickerSuffix(ticker: string): boolean {
  return SHARE_TICKER_SUFFIX.test(ticker.slice(ISSUER_CODE_LENGTH));
}

function quotedShareTickers(
  issuerCodes: ReadonlySet<string>,
  quotedTickers: readonly QuotedTicker[],
): readonly ListedTicker[] {
  return quotedTickers.flatMap(({ ticker, specification }) => {
    const shareClass = shareClassOf(specification);
    if (!shareClass || !issuerCodes.has(issuerCodeOf(ticker)) || !hasShareTickerSuffix(ticker)) {
      return [];
    }
    return [{ ticker, shareClass, isActive: true, market: BOLSA_MARKET }];
  });
}

/** O emissor corrigido ignora `isActive` e `market` do FCA, e o que não é dele não entra. */
function correctedListings(
  input: TickerCompletionInput,
  issuerCode: string,
): readonly ListedTicker[] {
  return input.listings
    .filter(({ ticker }) => issuerCodeOf(ticker) === issuerCode)
    .map((listing) => ({ ...listing, isActive: true, market: BOLSA_MARKET }));
}

function mergeByTicker(
  listings: readonly ListedTicker[],
  completion: readonly ListedTicker[],
): readonly ListedTicker[] {
  const byTicker = new Map(completion.map((listing) => [listing.ticker, listing]));
  // O FCA vence: seus tickers conservam classe, situação e mercado.
  for (const listing of listings) byTicker.set(listing.ticker, listing);
  return [...byTicker.values()].sort((left, right) => (left.ticker < right.ticker ? -1 : 1));
}

/** AD-007 [Adaptação B3]: corrige o FCA e completa as classes pelo COTAHIST, só na leitura. */
export const TickerCompletionPolicy = {
  complete(input: TickerCompletionInput): readonly ListedTicker[] {
    const correctedIssuerCode = input.issuerCodeCorrections.get(input.cnpj);
    if (correctedIssuerCode !== undefined) {
      return mergeByTicker(
        correctedListings(input, correctedIssuerCode),
        quotedShareTickers(new Set([correctedIssuerCode]), input.quotedTickers),
      );
    }
    const activeIssuerCodes = new Set(
      input.listings.filter(({ isActive }) => isActive).map(({ ticker }) => issuerCodeOf(ticker)),
    );
    return mergeByTicker(
      input.listings,
      quotedShareTickers(activeIssuerCodes, input.quotedTickers),
    );
  },
};
