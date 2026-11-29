/** Nota 43 (p. 147): Brasil (padrão) ou a regra didática dos EUA do livro (p. 102, p. 104). */
export const TAX_REGIMES = ['BR', 'US_DIDACTIC'] as const;

export type TaxRegime = (typeof TAX_REGIMES)[number];
