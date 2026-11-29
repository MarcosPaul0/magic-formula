import { crc32, deflateRawSync } from 'node:zlib';

export interface ZipEntrySpec {
  readonly name: string;
  readonly data: Buffer;
  /** Por padrão, as entradas vêm comprimidas com deflate. */
  readonly isStored?: boolean;
  /** Tamanho mentiroso no cabeçalho, para simular um zip-bomb que esconde o tamanho real. */
  readonly declaredUncompressedSize?: number;
  /** CRC-32 errado no cabeçalho, para simular um arquivo corrompido (UPL-07). */
  readonly declaredCrc32?: number;
}

const DEFLATE = 8;
const STORED = 0;
/** Bit 11: nome em UTF-8. */
const UTF8_FLAG = 0x0800;

function localHeader(entry: ZipEntrySpec, payload: Buffer, name: Buffer): Buffer {
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(UTF8_FLAG, 6);
  header.writeUInt16LE(entry.isStored === true ? STORED : DEFLATE, 8);
  header.writeUInt32LE(entry.declaredCrc32 ?? crc32(entry.data), 14);
  header.writeUInt32LE(payload.length, 18);
  header.writeUInt32LE(entry.declaredUncompressedSize ?? entry.data.length, 22);
  header.writeUInt16LE(name.length, 26);
  return Buffer.concat([header, name]);
}

function centralHeader(entry: ZipEntrySpec, payload: Buffer, name: Buffer, offset: number): Buffer {
  const header = Buffer.alloc(46);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(UTF8_FLAG, 8);
  header.writeUInt16LE(entry.isStored === true ? STORED : DEFLATE, 10);
  header.writeUInt32LE(entry.declaredCrc32 ?? crc32(entry.data), 16);
  header.writeUInt32LE(payload.length, 20);
  header.writeUInt32LE(entry.declaredUncompressedSize ?? entry.data.length, 24);
  header.writeUInt16LE(name.length, 28);
  header.writeUInt32LE(offset, 42);
  return Buffer.concat([header, name]);
}

/** Monta o ZIP byte a byte: bibliotecas de ZIP não geram nomes `../x` nem tamanhos falsos. */
export function buildZip(entries: readonly ZipEntrySpec[]): Buffer {
  const bodies: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const payload = entry.isStored === true ? entry.data : deflateRawSync(entry.data);
    const body = Buffer.concat([localHeader(entry, payload, name), payload]);
    directory.push(centralHeader(entry, payload, name, offset));
    bodies.push(body);
    offset += body.length;
  }
  const centralDirectory = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...bodies, centralDirectory, end]);
}
