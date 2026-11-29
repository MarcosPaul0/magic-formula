import { describe, expect, it } from 'vitest';

import { LEGAL_DISCLAIMER } from '../index.js';

describe('RNF-LEG-01 LEGAL_DISCLAIMER', () => {
  it('EXP-06 is the RNF-LEG-01 text word for word', () => {
    const expected =
      "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.";

    const text = LEGAL_DISCLAIMER;

    expect(text).toBe(expected);
  });
});
