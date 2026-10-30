import type { DataImportHistoryItem, DataImportHistoryResponse } from '@mf/contracts';

import { IMPORT_RESULT_LABELS, IMPORT_TYPE_LABELS } from '../lib/labels';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime, formatInteger } from '@/lib/format';

const SHORT_HASH_LENGTH = 12;

function HistoryRow({ item }: { readonly item: DataImportHistoryItem }) {
  return (
    <TableRow>
      <TableCell className="tabular-nums">{formatDateTime(item.importedAt)}</TableCell>
      <TableCell>{IMPORT_TYPE_LABELS[item.source]}</TableCell>
      <TableCell>{item.fileName}</TableCell>
      <TableCell className="text-right tabular-nums">{formatInteger(item.recordCount)}</TableCell>
      <TableCell>
        <Badge variant={item.result === 'FAILED' ? 'destructive' : 'secondary'}>
          {IMPORT_RESULT_LABELS[item.result]}
        </Badge>
        {item.errorMessage && <p className="mt-1 text-caption">{item.errorMessage}</p>}
      </TableCell>
      <TableCell>{item.parserVersion}</TableCell>
      <TableCell title={item.sha256} className="font-mono text-caption">
        {item.sha256.slice(0, SHORT_HASH_LENGTH)}
      </TableCell>
    </TableRow>
  );
}

type Props = {
  readonly history: DataImportHistoryResponse;
  readonly onPageChange: (page: number) => void;
};

/** REG-10 e REG-12: a ordem e as páginas vêm da API; só esta tabela rola para o lado. */
export function ImportHistoryTable({ history, onPageChange }: Props) {
  const { items, page, totalPages } = history;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Data e hora</TableHead>
            <TableHead scope="col">Fonte</TableHead>
            <TableHead scope="col">Arquivo</TableHead>
            <TableHead scope="col" className="text-right">
              Registros
            </TableHead>
            <TableHead scope="col">Resultado</TableHead>
            <TableHead scope="col">Versão do parser</TableHead>
            <TableHead scope="col">SHA-256</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <HistoryRow key={item.id} item={item} />
          ))}
        </TableBody>
      </Table>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-body-sm">
          Página {page} de {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            disabled={page <= 1}
            onClick={() => {
              onPageChange(page - 1);
            }}
          >
            Anterior
          </Button>
          <Button
            variant="secondary"
            disabled={page >= totalPages}
            onClick={() => {
              onPageChange(page + 1);
            }}
          >
            Próxima
          </Button>
        </div>
      </div>
    </div>
  );
}
