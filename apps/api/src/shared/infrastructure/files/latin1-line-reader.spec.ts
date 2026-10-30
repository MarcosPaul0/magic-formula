import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';

import { describe, expect, it } from 'vitest';

import { Latin1LineReader } from './latin1-line-reader.js';

const FIXTURES = new URL('../../../../test/fixtures/', import.meta.url);

async function collect(source: AsyncIterable<Buffer>, reader = new Latin1LineReader()) {
  const lines: string[] = [];
  for await (const line of reader.lines(source)) lines.push(line);
  return lines;
}

function chunks(...parts: readonly Buffer[]): Readable {
  return Readable.from(parts, { objectMode: true });
}

const latin1 = (text: string): Buffer => Buffer.from(text, 'latin1');

describe('REL-07 Latin1LineReader reads as a stream', () => {
  it('yields the first line before pulling the rest of the source', async () => {
    let pulledChunks = 0;
    async function* source(): AsyncGenerator<Buffer> {
      for (let index = 0; index < 1_000; index += 1) {
        pulledChunks += 1;
        yield await Promise.resolve(latin1(`linha ${String(index)}\r\n`));
      }
    }

    const lines = new Latin1LineReader().lines(source());
    const first = await lines.next();
    await lines.return(undefined);

    expect(first.value).toBe('linha 0');
    expect(pulledChunks).toBe(1);
  });

  it('never reads ahead: each line arrives while its own chunk is the last one pulled', async () => {
    const linesPerChunk = 1_000;
    const chunkText = `${'x'.repeat(99)}\n`.repeat(linesPerChunk);
    let pulledChunks = 0;
    async function* source(): AsyncGenerator<Buffer> {
      for (let index = 0; index < 20; index += 1) {
        pulledChunks += 1;
        yield await Promise.resolve(latin1(chunkText));
      }
    }
    let lineCount = 0;
    let misplacedLines = 0;

    for await (const line of new Latin1LineReader().lines(source())) {
      if (line.length !== 99) misplacedLines += 1;
      if (pulledChunks !== Math.floor(lineCount / linesPerChunk) + 1) misplacedLines += 1;
      lineCount += 1;
    }

    expect(lineCount).toBe(20_000);
    expect(misplacedLines).toBe(0);
  });

  it('fails instead of accumulating an entry without line breaks', async () => {
    const reader = new Latin1LineReader(10);

    const reading = collect(chunks(latin1('123456'), latin1('789012')), reader);

    await expect(reading).rejects.toMatchObject({ code: 'FILE_LINE_TOO_LONG' });
  });

  it('accepts a line exactly at the limit', async () => {
    const reader = new Latin1LineReader(10);

    expect(await collect(chunks(latin1('12345'), latin1('67890\r\n')), reader)).toEqual([
      '1234567890',
    ]);
  });
});

describe('REL-06 Latin1LineReader decodes Latin-1', () => {
  it('turns the accented bytes of the real cadastre into correct text', async () => {
    const content = await readFile(new URL('cvm/cad_cia_aberta.csv', FIXTURES));

    const lines = await collect(chunks(content));

    expect(lines[0]?.startsWith('CNPJ_CIA;DENOM_SOCIAL;')).toBe(true);
    expect(lines.some((line) => line.includes('AÇOS VILLARES SA'))).toBe(true);
    expect(lines.some((line) => line.includes('BALCÃO ORGANIZADO'))).toBe(true);
    expect(lines.some((line) => line.endsWith('\r'))).toBe(false);
  });
});

describe('Latin1LineReader line boundaries', () => {
  it('reads the same lines whatever the chunk boundaries, even inside CRLF', async () => {
    const content = latin1('AÇÃO;1\r\nsegunda\nterceira\r\n');

    const lines = await collect(chunks(...Array.from(content, (byte) => Buffer.from([byte]))));

    expect(lines).toEqual(['AÇÃO;1', 'segunda', 'terceira']);
  });

  it('keeps a blank line in the middle and ignores an empty last line', async () => {
    expect(await collect(chunks(latin1('a\r\n\r\nb\r\n')))).toEqual(['a', '', 'b']);
  });

  it('yields a last line without a line break', async () => {
    expect(await collect(chunks(latin1('a\r\nb')))).toEqual(['a', 'b']);
  });

  it('yields nothing for an empty source', async () => {
    expect(await collect(chunks())).toEqual([]);
  });
});
