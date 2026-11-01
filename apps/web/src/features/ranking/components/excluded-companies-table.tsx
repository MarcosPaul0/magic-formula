import { useState } from 'react';

import {
  type ExcludedCompanyDto,
  type ExclusionReasonEntryDto,
  ExclusionReasonSchema,
} from '@mf/contracts';

import { ALL_REASONS, filterByReason, type ReasonFilter } from '../lib/filter-by-reason';
import { reasonOptions } from '../lib/reason-options';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatInteger } from '@/lib/format';

const NO_VALUE = '—';
const PAGE_SIZE = 50;

function CompanyRow({ company }: { readonly company: ExcludedCompanyDto }) {
  return (
    <TableRow>
      <TableCell className="font-semibold">{company.ticker ?? NO_VALUE}</TableCell>
      <TableCell>{company.name}</TableCell>
      <TableCell>{company.reasonText}</TableCell>
      <TableCell>
        <ul className="flex flex-col gap-1">
          {company.evidence.map(({ label, value }) => (
            <li key={label}>
              {label}: <span className="tabular-nums">{value}</span>
            </li>
          ))}
        </ul>
      </TableCell>
    </TableRow>
  );
}

function CompaniesPage({ companies }: { readonly companies: readonly ExcludedCompanyDto[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Ticker</TableHead>
          <TableHead scope="col">Nome</TableHead>
          <TableHead scope="col">Motivo</TableHead>
          <TableHead scope="col">Valores</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {companies.map((company) => (
          <CompanyRow key={company.cnpj} company={company} />
        ))}
      </TableBody>
    </Table>
  );
}

type PaginationProps = {
  readonly page: number;
  readonly totalPages: number;
  readonly onPageChange: (page: number) => void;
};

function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  return (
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
  );
}

type FilterProps = {
  readonly reasons: readonly ExclusionReasonEntryDto[];
  readonly companies: readonly ExcludedCompanyDto[];
  readonly value: ReasonFilter;
  readonly onChange: (filter: ReasonFilter) => void;
};

function ReasonSelect({ reasons, companies, value, onChange }: FilterProps) {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        const reason = ExclusionReasonSchema.safeParse(next);
        onChange(reason.success ? reason.data : ALL_REASONS);
      }}
    >
      <SelectTrigger aria-label="Filtrar por motivo" className="w-full max-w-full sm:w-96">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_REASONS}>
          Todos os motivos ({formatInteger(companies.length)})
        </SelectItem>
        {reasonOptions(reasons, companies).map(({ reason, text, count }) => (
          <SelectItem key={reason} value={reason}>
            {text} ({formatInteger(count)})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type Props = {
  readonly companies: readonly ExcludedCompanyDto[];
  readonly reasons: readonly ExclusionReasonEntryDto[];
};

/** WEB-04 e WEB-09: filtro por motivo e 50 empresas por página, sobre a lista já recebida. */
export function ExcludedCompaniesTable({ companies, reasons }: Props) {
  const [filter, setFilter] = useState<ReasonFilter>(ALL_REASONS);
  const [requestedPage, setPage] = useState(1);
  const [pagedCompanies, setPagedCompanies] = useState(companies);
  // Trocar para uma data-base em cache muda a lista sem desmontar a tabela.
  if (pagedCompanies !== companies) {
    setPagedCompanies(companies);
    setPage(1);
  }
  const filtered = filterByReason(companies, filter);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const page = Math.min(requestedPage, Math.max(totalPages, 1));
  const pageStart = (page - 1) * PAGE_SIZE;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ReasonSelect
        reasons={reasons}
        companies={companies}
        value={filter}
        onChange={(next) => {
          setFilter(next);
          setPage(1);
        }}
      />
      {filtered.length === 0 ? (
        <p className="text-body-md">Nenhuma empresa excluída por este motivo</p>
      ) : (
        <>
          <CompaniesPage companies={filtered.slice(pageStart, pageStart + PAGE_SIZE)} />
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
