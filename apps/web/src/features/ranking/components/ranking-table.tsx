import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  type PaginationState,
  rowPaginationFeature,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { Link } from 'react-router';

import type { RankedCompanyDto } from '@mf/contracts';

import {
  matchesRankingSearch,
  pageLabel,
  RANKING_PAGE_SIZE,
  rankingComparators,
  type RankingSortColumn,
} from '../lib/ranking-table-model';
import { CompanyMarkers } from './company-markers';
import { WhyButton, type WhyTopic } from './why-button';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatInteger, formatMoney, formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';

const NO_VALUE = '—';
const MARKERS_COLUMN = 'markers';

type ColumnId = RankingSortColumn | typeof MARKERS_COLUMN;

type ColumnView = {
  readonly label: string;
  readonly isNumeric: boolean;
  readonly why?: WhyTopic;
  readonly render: (company: RankedCompanyDto, snapshotId: string) => ReactNode;
};

function PositionCell({ company }: { readonly company: RankedCompanyDto }) {
  return (
    <span className="inline-flex items-center justify-end gap-2">
      {company.isTopRanked && <Badge variant="secondary">Top 30</Badge>}
      {formatInteger(company.finalPosition)}
    </span>
  );
}

/** WEB-02: as colunas na ordem do critério; WEB-19: formatos de `lib/format.ts`. */
const COLUMN_VIEWS: Readonly<Record<ColumnId, ColumnView>> = {
  finalPosition: {
    label: 'Posição',
    isNumeric: true,
    why: 'finalPosition',
    render: (company) => <PositionCell company={company} />,
  },
  ticker: {
    label: 'Ticker',
    isNumeric: false,
    render: (company, snapshotId) => (
      <Link
        to={`/ranking/${encodeURIComponent(company.ticker)}?snapshot=${encodeURIComponent(snapshotId)}`}
        className="font-semibold text-primary underline-offset-4 hover:underline"
      >
        {company.ticker}
      </Link>
    ),
  },
  name: { label: 'Nome', isNumeric: false, render: (company) => company.name },
  sector: { label: 'Setor', isNumeric: false, render: (company) => company.sector ?? NO_VALUE },
  returnOnCapital: {
    label: 'ROC',
    isNumeric: true,
    why: 'returnOnCapital',
    render: (company) => formatPercent(company.returnOnCapital),
  },
  earningsYield: {
    label: 'EY',
    isNumeric: true,
    why: 'earningsYield',
    render: (company) => formatPercent(company.earningsYield),
  },
  rocPosition: {
    label: 'Pos. ROC',
    isNumeric: true,
    render: (company) => formatInteger(company.rocPosition),
  },
  eyPosition: {
    label: 'Pos. EY',
    isNumeric: true,
    render: (company) => formatInteger(company.eyPosition),
  },
  combinedRank: {
    label: 'Pontuação',
    isNumeric: true,
    why: 'combinedRank',
    render: (company) => formatInteger(company.combinedRank),
  },
  decile: { label: 'Decil', isNumeric: true, render: (company) => formatInteger(company.decile) },
  marketCap: {
    label: 'Valor de mercado',
    isNumeric: true,
    render: (company) => formatMoney(company.marketCap),
  },
  liquidity: {
    label: 'Liquidez',
    isNumeric: true,
    render: (company) => formatMoney(company.liquidity),
  },
  markers: {
    label: 'Marcações',
    isNumeric: false,
    render: (company) => <CompanyMarkers markers={company.markers} />,
  },
};

function isColumnId(id: string): id is ColumnId {
  return id in COLUMN_VIEWS;
}

/** As colunas da tabela são as de `COLUMN_VIEWS`; outro id é erro de programação. */
function viewOf(id: string): ColumnView {
  if (!isColumnId(id)) throw new Error(`Coluna sem apresentação: ${id}`);
  return COLUMN_VIEWS[id];
}

const SORTABLE_COLUMNS: readonly RankingSortColumn[] = [
  'finalPosition',
  'ticker',
  'name',
  'sector',
  'returnOnCapital',
  'earningsYield',
  'rocPosition',
  'eyPosition',
  'combinedRank',
  'decile',
  'marketCap',
  'liquidity',
];

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, RankedCompanyDto>();

/** WEB-07: as regras de ordenação são as de `ranking-table-model`, testadas à parte. */
const columns = helper.columns([
  ...SORTABLE_COLUMNS.map((id) =>
    helper.accessor((company) => company[id], {
      id,
      sortDescFirst: false,
      sortFn: (left, right) => rankingComparators[id](left.original, right.original),
    }),
  ),
  helper.display({ id: MARKERS_COLUMN, enableSorting: false }),
]);

const INITIAL_SORTING: SortingState = [{ id: 'finalPosition', desc: false }];
const FIRST_PAGE: PaginationState = { pageIndex: 0, pageSize: RANKING_PAGE_SIZE };

type AriaSort = 'ascending' | 'descending' | 'none';

function ariaSortOf(direction: false | 'asc' | 'desc'): AriaSort {
  if (direction === 'asc') return 'ascending';
  if (direction === 'desc') return 'descending';
  return 'none';
}

function SortIcon({ direction }: { readonly direction: false | 'asc' | 'desc' }) {
  if (direction === 'asc') return <ArrowUpIcon aria-hidden="true" />;
  if (direction === 'desc') return <ArrowDownIcon aria-hidden="true" />;
  return <ArrowUpDownIcon aria-hidden="true" className="text-muted-foreground" />;
}

function useRankingTable(companies: readonly RankedCompanyDto[]) {
  const [sorting, setSorting] = useState<SortingState>(INITIAL_SORTING);
  const [globalFilter, setGlobalFilter] = useState('');
  const [pagination, setPagination] = useState<PaginationState>(FIRST_PAGE);
  const table = useTable({
    features,
    columns,
    data: companies,
    state: { sorting, globalFilter, pagination },
    // WEB-10: busca ou ordenação nova volta para a página 1.
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination(FIRST_PAGE);
    },
    onPaginationChange: setPagination,
    enableSortingRemoval: false,
    getColumnCanGlobalFilter: (column) => column.id === 'ticker',
    globalFilterFn: (row, _columnId, query: string) => matchesRankingSearch(row.original, query),
  });
  const search = (query: string) => {
    setGlobalFilter(query);
    setPagination(FIRST_PAGE);
  };
  return { table, globalFilter, search };
}

function emptyMessage(totalRows: number, query: string): string {
  if (totalRows === 0) return 'Nenhuma empresa elegível nesta data-base';
  return `Nenhuma empresa encontrada para "${query}"`;
}

type Props = { readonly snapshotId: string; readonly companies: readonly RankedCompanyDto[] };

/** RF-RNK-02: ordenação, busca e paginação no cliente, sobre as linhas do snapshot. */
export function RankingTable({ snapshotId, companies }: Props) {
  const searchId = useId();
  const { table, globalFilter, search } = useRankingTable(companies);
  const rows = table.getRowModel().rows;
  const filteredCount = table.getPrePaginatedRowModel().rows.length;
  const columnIds = table.getAllLeafColumns().map((column) => column.id);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor={searchId}>Buscar empresa</Label>
          <Input
            id={searchId}
            type="search"
            placeholder="Ticker ou nome"
            className="w-64"
            value={globalFilter}
            onChange={(event) => {
              search(event.target.value);
            }}
          />
        </div>
        <p className="flex items-center gap-1 text-caption text-muted-foreground">
          <Badge variant="secondary">Top 30</Badge>
          as 30 primeiras sem EBIT negativo
          <WhyButton topic="topRanked" />
        </p>
      </div>
      <div className="min-w-0 overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const view = viewOf(header.column.id);
                  const canSort = header.column.getCanSort();
                  const direction = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      scope="col"
                      aria-sort={canSort ? ariaSortOf(direction) : undefined}
                      className={cn(view.isNumeric && 'text-right')}
                    >
                      <span
                        className={cn(
                          'inline-flex items-center gap-1',
                          view.isNumeric && 'justify-end',
                        )}
                      >
                        {canSort ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            aria-label={`Ordenar por ${view.label}`}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {view.label}
                            <SortIcon direction={direction} />
                          </Button>
                        ) : (
                          view.label
                        )}
                        {view.why !== undefined && <WhyButton topic={view.why} />}
                      </span>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnIds.length} className="text-body-md">
                  {emptyMessage(companies.length, globalFilter)}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id} className={cn(row.original.isTopRanked && 'bg-accent')}>
                  {columnIds.map((id) => {
                    const view = viewOf(id);
                    return (
                      <TableCell
                        key={id}
                        className={cn(view.isNumeric && 'text-right tabular-nums')}
                      >
                        {view.render(row.original, snapshotId)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button
          variant="secondary"
          aria-label="Página anterior"
          disabled={!table.getCanPreviousPage()}
          onClick={() => {
            table.previousPage();
          }}
        >
          Anterior
        </Button>
        <span className="text-body-sm tabular-nums">
          {pageLabel(table.state.pagination.pageIndex, filteredCount)}
        </span>
        <Button
          variant="secondary"
          aria-label="Próxima página"
          disabled={!table.getCanNextPage()}
          onClick={() => {
            table.nextPage();
          }}
        >
          Próxima
        </Button>
      </div>
    </div>
  );
}
