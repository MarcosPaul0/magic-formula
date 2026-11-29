import type { EligibleCompanyDto } from '@mf/contracts';

import { CompanyMarkers } from './company-markers';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatMoney, formatPercent } from '@/lib/format';

const NO_VALUE = '—';

function NumberCell({ value }: { readonly value: string }) {
  return <TableCell className="text-right tabular-nums">{value}</TableCell>;
}

function CompanyRow({ company }: { readonly company: EligibleCompanyDto }) {
  return (
    <TableRow>
      <TableCell className="font-semibold">{company.ticker}</TableCell>
      <TableCell>{company.name}</TableCell>
      <TableCell>{company.sector ?? NO_VALUE}</TableCell>
      <NumberCell value={formatMoney(company.marketCap)} />
      <NumberCell value={formatMoney(company.liquidity)} />
      <NumberCell value={formatPercent(company.returnOnCapital)} />
      <NumberCell value={formatPercent(company.earningsYield)} />
      <TableCell>
        <CompanyMarkers markers={company.markers} daysSinceResults={company.daysSinceResults} />
      </TableCell>
    </TableRow>
  );
}

type Props = { readonly companies: readonly EligibleCompanyDto[] };

/** WEB-02: a ordem é a da API (alfabética por ticker), porque outra sugeriria recomendação. */
export function EligibleCompaniesTable({ companies }: Props) {
  if (companies.length === 0) {
    return <p className="text-body-md">Nenhuma empresa elegível nesta data-base.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">Ticker</TableHead>
          <TableHead scope="col">Nome</TableHead>
          <TableHead scope="col">Setor</TableHead>
          <TableHead scope="col" className="text-right">
            Valor de mercado
          </TableHead>
          <TableHead scope="col" className="text-right">
            Liquidez
          </TableHead>
          <TableHead scope="col" className="text-right">
            ROC
          </TableHead>
          <TableHead scope="col" className="text-right">
            EY
          </TableHead>
          <TableHead scope="col">Marcações</TableHead>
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
