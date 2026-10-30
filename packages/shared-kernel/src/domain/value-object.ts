interface Equatable {
  equals(other: unknown): boolean;
}

type PlainRecord = Readonly<Record<string, unknown>>;

/** ddd.md: VO é imutável e comparado por valor. */
export abstract class ValueObject<P extends object> {
  protected readonly props: Readonly<P>;

  protected constructor(props: P) {
    this.props = Object.freeze({ ...props });
  }

  equals(other: ValueObject<P>): boolean {
    if (other.constructor !== this.constructor) return false;
    return areEqual(this.props, other.props);
  }
}

function areEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (isEquatable(left)) return left.equals(right);
  if (Array.isArray(left) && Array.isArray(right)) return areArraysEqual(left, right);
  if (isPlainRecord(left) && isPlainRecord(right)) return areRecordsEqual(left, right);
  return false;
}

function areArraysEqual(left: readonly unknown[], right: readonly unknown[]): boolean {
  return left.length === right.length && left.every((item, index) => areEqual(item, right[index]));
}

function areRecordsEqual(left: PlainRecord, right: PlainRecord): boolean {
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => areEqual(left[key], right[key]));
}

function isEquatable(value: unknown): value is Equatable {
  return (
    typeof value === 'object' &&
    value !== null &&
    'equals' in value &&
    typeof value.equals === 'function'
  );
}

function isPlainRecord(value: unknown): value is PlainRecord {
  return typeof value === 'object' && value !== null;
}
