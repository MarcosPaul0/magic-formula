/** RNF-LEG-01: aviso legal exibido em toda tela que mostra ranking ou recomendação. */
const LEGAL_DISCLAIMER =
  "Ferramenta educacional que aplica de forma automatizada a metodologia publicada no livro 'A Fórmula Mágica' (Joel Greenblatt). Não constitui recomendação de investimento, análise de valores mobiliários ou consultoria nos termos das Resoluções CVM 19 e 20. Rentabilidade passada não garante rentabilidade futura. Decisões de investimento são de responsabilidade exclusiva do usuário.";

export function DisclaimerBanner() {
  return (
    <p
      role="note"
      className="border-b border-border bg-accent px-4 py-2 text-caption text-foreground"
    >
      {LEGAL_DISCLAIMER}
    </p>
  );
}
