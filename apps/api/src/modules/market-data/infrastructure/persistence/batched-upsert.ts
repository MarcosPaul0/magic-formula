import type { Prisma } from '../../../../shared/infrastructure/prisma/generated/client.js';

/** Design: gravação em lotes curtos, para o polling da tela não esperar a transação inteira. */
const BATCH_SIZE = 500;

export type SqlValue = string | number | null;

export interface UpsertTarget<TRow> {
  readonly table: string;
  readonly columns: readonly string[];
  readonly keyColumns: readonly string[];
  readonly toValues: (row: TRow) => readonly SqlValue[];
}

function buildSql<TRow>(target: UpsertTarget<TRow>, rowCount: number): string {
  const placeholders = `(${target.columns.map(() => '?').join(', ')})`;
  const values = Array.from({ length: rowCount }, () => placeholders).join(', ');
  const updates = target.columns
    .filter((column) => !target.keyColumns.includes(column))
    .map((column) => `${column} = excluded.${column}`)
    .join(', ');
  const onConflict = updates === '' ? 'DO NOTHING' : `DO UPDATE SET ${updates}`;
  return `INSERT INTO ${target.table} (${target.columns.join(', ')}) VALUES ${values} ON CONFLICT (${target.keyColumns.join(', ')}) ${onConflict}`;
}

/** Design: o Prisma não tem upsert em lote. Tabela e colunas vêm de constantes, nunca da entrada. */
export async function upsertInBatches<TRow>(
  client: Prisma.TransactionClient,
  target: UpsertTarget<TRow>,
  rows: readonly TRow[],
): Promise<void> {
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const batch = rows.slice(start, start + BATCH_SIZE);
    const values = batch.flatMap((row) => target.toValues(row));
    await client.$executeRawUnsafe(buildSql(target, batch.length), ...values);
  }
}
