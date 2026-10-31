/**
 * AD-007 [Adaptação B3]: CNPJ → código do emissor no COTAHIST, para casos em que o FCA traz código
 * inválido (CSN `4030`, BTG `000000`, Marfrig `ADR`), data de fim errada (C&A) ou mercado errado
 * (Brisanet). Incluir um caso novo é uma linha.
 */
export const FCA_TICKER_CORRECTIONS: ReadonlyMap<string, string> = new Map([
  ['33042730000104', 'CSNA'],
  ['08902291000115', 'CMIN'],
  ['30306294000145', 'BPAC'],
  ['03853896000140', 'MBRF'],
  ['45242914000105', 'CEAB'],
  ['04601397000128', 'BRST'],
]);
