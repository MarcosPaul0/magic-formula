import { Decimal, err, LocalDate, ok, type Result } from '@mf/shared-kernel';

import { FileLayoutChangedError } from '../../../domain/errors/file-layout-changed.error.js';
import { Quote } from '../../../domain/value-objects/quote.vo.js';

const RECORD_LENGTH = 245;
/** COT-02: mercado à vista e lote padrão. */
const SPOT_MARKET = '010';
const STANDARD_LOT = '02';
const CENTS_PER_REAL = Decimal.fromInteger(100);

const DIGITS = /^\d+$/;
const CODE = /^[A-Z0-9]+$/;
const DATE = /^(\d{4})(\d{2})(\d{2})$/;

/** 02 §2: posições começando em 1, como no layout oficial da B3. */
function field(line: string, firstPosition: number, lastPosition: number): string {
  return line.slice(firstPosition - 1, lastPosition);
}

function readDate(line: string, fileName: string): Result<LocalDate> {
  const [, year, month, day] = DATE.exec(field(line, 3, 10)) ?? [];
  const date = LocalDate.parse(`${year ?? ''}-${month ?? ''}-${day ?? ''}`);
  return date.ok ? date : err(FileLayoutChangedError.invalidField(fileName, 'DATA'));
}

function readDigits(
  line: string,
  name: string,
  positions: readonly [number, number],
  fileName: string,
): Result<Decimal> {
  const raw = field(line, positions[0], positions[1]);
  const digits = DIGITS.test(raw) ? Decimal.fromString(raw) : undefined;
  return digits?.ok ? digits : err(FileLayoutChangedError.invalidField(fileName, name));
}

function fromCents(cents: Decimal): Result<Decimal> {
  return cents.dividedBy(CENTS_PER_REAL);
}

function readClose(line: string, fileName: string): Result<Decimal> {
  const lastPriceCents = readDigits(line, 'PREULT', [109, 121], fileName);
  if (!lastPriceCents.ok) return lastPriceCents;
  const quotationFactor = readDigits(line, 'FATCOT', [211, 217], fileName);
  if (!quotationFactor.ok) return quotationFactor;
  if (quotationFactor.value.isZero()) {
    return err(FileLayoutChangedError.invalidField(fileName, 'FATCOT'));
  }
  const lastPrice = fromCents(lastPriceCents.value);
  return lastPrice.ok ? lastPrice.value.dividedBy(quotationFactor.value) : lastPrice;
}

function readCode(
  line: string,
  name: string,
  positions: readonly [number, number],
  fileName: string,
): Result<string> {
  const code = field(line, positions[0], positions[1]).trim();
  return CODE.test(code) ? ok(code) : err(FileLayoutChangedError.invalidField(fileName, name));
}

function toQuote(line: string, sessionDate: LocalDate, fileName: string): Result<Quote> {
  const ticker = readCode(line, 'CODNEG', [13, 24], fileName);
  if (!ticker.ok) return ticker;
  const close = readClose(line, fileName);
  if (!close.ok) return close;
  const tradeCount = readDigits(line, 'TOTNEG', [148, 152], fileName);
  if (!tradeCount.ok) return tradeCount;
  const quantity = readDigits(line, 'QUATOT', [153, 170], fileName);
  if (!quantity.ok) return quantity;
  const volumeCents = readDigits(line, 'VOLTOT', [171, 188], fileName);
  if (!volumeCents.ok) return volumeCents;
  const volume = fromCents(volumeCents.value);
  if (!volume.ok) return volume;
  const isin = readCode(line, 'CODISI', [231, 242], fileName);
  if (!isin.ok) return isin;
  return ok(
    Quote.of({
      ticker: ticker.value,
      sessionDate,
      close: close.value,
      volume: volume.value,
      tradeCount: Number(field(line, 148, 152)),
      quantity: quantity.value,
      specification: field(line, 40, 49).trim(),
      isin: isin.value,
    }),
  );
}

/**
 * O arquivo é Latin-1, mas a B3 publicou nomes em UTF-8 (`OCEÂNIPNA`, COTAHIST_A2026): lidos como
 * Latin-1, viram um caractere a mais e deslocam os campos. Só o registro fora do tamanho é refeito.
 */
function realignUtf8Name(line: string): string {
  return line.length === RECORD_LENGTH ? line : Buffer.from(line, 'latin1').toString('utf8');
}

/** REL-05: confere o layout de todo registro `01`; `undefined` = fora dos filtros de COT-02. */
export function translateQuoteRecord(rawLine: string, fileName: string): Result<Quote | undefined> {
  const line = realignUtf8Name(rawLine);
  if (line.length !== RECORD_LENGTH) {
    return err(FileLayoutChangedError.invalidField(fileName, 'TAMANHO_DO_REGISTRO'));
  }
  const sessionDate = readDate(line, fileName);
  if (!sessionDate.ok) return sessionDate;
  const market = readDigits(line, 'TPMERC', [25, 27], fileName);
  if (!market.ok) return market;
  const isKept = field(line, 25, 27) === SPOT_MARKET && field(line, 11, 12) === STANDARD_LOT;
  return isKept ? toQuote(line, sessionDate.value, fileName) : ok(undefined);
}
