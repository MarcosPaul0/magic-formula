import { err, ok, type Result, ValueObject } from '@mf/shared-kernel';

import { InvalidUploadFileNameError } from '../errors/invalid-upload-file-name.error.js';

/** UPL-14: 255 é o limite do sistema de arquivos, que conta bytes e não caracteres. */
const MAX_NAME_BYTES = 255;
const CONTROL_CHARACTER = /\p{Cc}/u;
const UNUSABLE_NAMES: ReadonlySet<string> = new Set(['', '.', '..']);

function baseNameOf(name: string): string {
  return name.split(/[/\\]/).at(-1) ?? '';
}

/** Nome de um arquivo enviado, sem pastas: é o que fica guardado e aparece nas mensagens. */
export class UploadFileName extends ValueObject<{ readonly value: string }> {
  private constructor(props: { readonly value: string }) {
    super(props);
  }

  static create(name: string): Result<UploadFileName, InvalidUploadFileNameError> {
    const value = baseNameOf(name);
    if (UNUSABLE_NAMES.has(value.trim()) || CONTROL_CHARACTER.test(value)) {
      return err(new InvalidUploadFileNameError('o arquivo não tem um nome utilizável'));
    }
    if (new TextEncoder().encode(value).length > MAX_NAME_BYTES) {
      return err(new InvalidUploadFileNameError('o nome passa de 255 caracteres'));
    }
    return ok(new UploadFileName({ value }));
  }

  get value(): string {
    return this.props.value;
  }
}
