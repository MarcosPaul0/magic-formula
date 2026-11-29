import iconv from 'iconv-lite';

import { LineTooLongError } from './line-too-long.error.js';

/** Bem acima da maior linha real (CVM: menos de 2 KB; COTAHIST: 245 caracteres). */
const DEFAULT_MAX_LINE_LENGTH = 1024 * 1024;
const CARRIAGE_RETURN_AT_END = /\r$/;

/** REL-06 e REL-07: decodifica Latin-1 em streaming e guarda só a linha incompleta. */
export class Latin1LineReader {
  constructor(private readonly maxLineLength: number = DEFAULT_MAX_LINE_LENGTH) {}

  async *lines(source: AsyncIterable<Buffer>): AsyncGenerator<string, void, undefined> {
    let pending = '';
    for await (const chunk of source) {
      const parts = (pending + iconv.decode(chunk, 'latin1')).split('\n');
      pending = parts.pop() ?? '';
      if (pending.length > this.maxLineLength) throw new LineTooLongError(this.maxLineLength);
      for (const line of parts) yield this.withinLimit(line.replace(CARRIAGE_RETURN_AT_END, ''));
    }
    if (pending !== '') yield this.withinLimit(pending.replace(CARRIAGE_RETURN_AT_END, ''));
  }

  private withinLimit(line: string): string {
    if (line.length > this.maxLineLength) throw new LineTooLongError(this.maxLineLength);
    return line;
  }
}
