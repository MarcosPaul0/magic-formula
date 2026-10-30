import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DisclaimerBanner } from './disclaimer-banner';

/** RNF-LEG-01, citado literalmente em WEB-01. */
const RNF_LEG_01 =
  "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.";

describe('WEB-01 DisclaimerBanner', () => {
  it('shows the exact RNF-LEG-01 text as a note', () => {
    render(<DisclaimerBanner />);

    expect(screen.getByRole('note').textContent).toBe(RNF_LEG_01);
  });
});
