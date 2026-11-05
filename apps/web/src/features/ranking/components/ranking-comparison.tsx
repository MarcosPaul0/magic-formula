import { Link } from 'react-router';

import type {
  ComparedCompanyDto,
  PositionChangeDto,
  RankingComparisonDto,
  RankingSnapshotSummaryDto,
} from '@mf/contracts';

import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, formatInteger } from '@/lib/format';

const NO_VALUE = '—';

/** CMP-02: positiva quando a empresa subiu; o sinal de menos é o tipográfico. */
function variationText(variation: number): string {
  if (variation > 0) return `+${formatInteger(variation)}`;
  if (variation < 0) return `−${formatInteger(Math.abs(variation))}`;
  return formatInteger(0);
}

function positionText(position: number | null): string {
  return position === null ? NO_VALUE : formatInteger(position);
}

type Sides = {
  readonly from: RankingSnapshotSummaryDto;
  readonly to: RankingSnapshotSummaryDto;
};

type SectionProps = Sides & {
  readonly title: string;
  readonly companies: readonly (ComparedCompanyDto | PositionChangeDto)[];
  /** O detalhe abre no snapshot em que a empresa está; "para", quando está nos dois. */
  readonly linkSnapshotId: string;
};

function hasVariation(
  company: ComparedCompanyDto | PositionChangeDto,
): company is PositionChangeDto {
  return 'variation' in company;
}

function CompanySection({ title, companies, from, to, linkSnapshotId }: SectionProps) {
  const showsVariation = companies.some(hasVariation);
  return (
    <Card>
      <CardContent className="flex min-w-0 flex-col gap-3">
        <h2 className="text-title-md">{title}</h2>
        {companies.length === 0 ? (
          <p className="text-body-sm text-muted-foreground">Nenhuma empresa.</p>
        ) : (
          <Table aria-label={title}>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Ticker</TableHead>
                <TableHead scope="col">Nome</TableHead>
                <TableHead scope="col" className="text-right">
                  Em {formatDate(from.asOf)}
                </TableHead>
                <TableHead scope="col" className="text-right">
                  Em {formatDate(to.asOf)}
                </TableHead>
                {showsVariation && (
                  <TableHead scope="col" className="text-right">
                    Variação
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.map((company) => (
                <TableRow key={company.cnpj}>
                  <TableCell className="font-semibold">
                    <Link
                      to={`/ranking/${encodeURIComponent(company.ticker)}?snapshot=${encodeURIComponent(linkSnapshotId)}`}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {company.ticker}
                    </Link>
                  </TableCell>
                  <TableCell>{company.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {positionText(company.fromPosition)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {positionText(company.toPosition)}
                  </TableCell>
                  {hasVariation(company) && (
                    <TableCell className="text-right tabular-nums">
                      {variationText(company.variation)}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

type Props = { readonly comparison: RankingComparisonDto };

/** RF-RNK-03 CA2: a comparação como a API calculou (CMP-01..04, CMP-07). */
export function RankingComparison({ comparison }: Props) {
  const { from, to, movers } = comparison;
  const sides = { from, to };
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <CompanySection
          {...sides}
          title="Entraram no Top 30"
          companies={comparison.enteredTopRanked}
          linkSnapshotId={to.id}
        />
        <CompanySection
          {...sides}
          title="Saíram do Top 30"
          companies={comparison.leftTopRanked}
          linkSnapshotId={to.id}
        />
        <CompanySection
          {...sides}
          title="Subiram"
          companies={movers.filter((mover) => mover.variation > 0)}
          linkSnapshotId={to.id}
        />
        <CompanySection
          {...sides}
          title="Desceram"
          companies={movers.filter((mover) => mover.variation < 0)}
          linkSnapshotId={to.id}
        />
      </div>
      <CompanySection
        {...sides}
        title="Mesma posição"
        companies={movers.filter((mover) => mover.variation === 0)}
        linkSnapshotId={to.id}
      />
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <CompanySection
          {...sides}
          title={`Só em ${formatDate(comparison.onlyInFrom.asOf)}`}
          companies={comparison.onlyInFrom.companies}
          linkSnapshotId={from.id}
        />
        <CompanySection
          {...sides}
          title={`Só em ${formatDate(comparison.onlyInTo.asOf)}`}
          companies={comparison.onlyInTo.companies}
          linkSnapshotId={to.id}
        />
      </div>
    </div>
  );
}
