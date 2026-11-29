/** A API manda este caminho dentro da mensagem (DL-09); a tela o mostra como link (REG-09). */
const UPLOAD_STEPS_PATH = '/dados#envio-manual';

export type SourceMessageParts =
  | { readonly hasUploadLink: false; readonly text: string }
  | { readonly hasUploadLink: true; readonly before: string; readonly after: string };

export function splitSourceMessage(message: string): SourceMessageParts {
  const start = message.indexOf(UPLOAD_STEPS_PATH);
  if (start < 0) return { hasUploadLink: false, text: message };
  return {
    hasUploadLink: true,
    before: message.slice(0, start),
    after: message.slice(start + UPLOAD_STEPS_PATH.length),
  };
}
