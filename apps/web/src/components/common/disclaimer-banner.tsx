import { LEGAL_DISCLAIMER } from '@mf/contracts';

/** RNF-LEG-01: aviso legal exibido em toda tela que mostra ranking ou recomendação. */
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
