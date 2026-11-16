import { useFormContext } from 'react-hook-form';

import type { CreatePortfolioPlanRequest, TaxRegimeDto } from '@mf/contracts';

import { Checkbox } from '@/components/ui/checkbox';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { formatMoney } from '@/lib/format';

type Values = CreatePortfolioPlanRequest;
type MoneyName = 'totalCapital' | 'additionalContributionPerReplacement';
type SwitchName = 'keepIfStillTopRanked' | 'allowFractionalShares';

type LabeledProps<Name> = { readonly name: Name; readonly label: string };

const INTERVALS = [
  { value: '2', months: 2, label: '2 meses' },
  { value: '3', months: 3, label: '3 meses' },
] as const;

const TAX_REGIMES: readonly { readonly value: TaxRegimeDto; readonly label: string }[] = [
  { value: 'BR', label: 'Brasil' },
  { value: 'US_DIDACTIC', label: 'EUA didático' },
];

/** O valor digitado aparece em R$, para quem digitar "100.000" ver que leu R$ 100,00. */
function MoneyPreview({ value }: { readonly value: string }) {
  const preview = formatMoney(value);
  if (preview === value) return null;
  return <FormDescription className="text-caption tabular-nums">{preview}</FormDescription>;
}

export function MoneyField({ name, label }: LabeledProps<MoneyName>) {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input inputMode="decimal" className="tabular-nums" {...field} />
          </FormControl>
          <MoneyPreview value={field.value} />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function PortfolioSizeField() {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name="targetPortfolioSize"
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>Número de ações</FormLabel>
          <FormControl>
            <Input
              type="number"
              className="tabular-nums"
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              value={Number.isNaN(field.value) ? '' : field.value}
              onChange={(event) => {
                field.onChange(event.target.valueAsNumber);
              }}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function TrancheIntervalField() {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name="trancheIntervalMonths"
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>Intervalo entre lotes</FormLabel>
          <Select
            value={String(field.value)}
            onValueChange={(value) => {
              const interval = INTERVALS.find((option) => option.value === value);
              if (interval) field.onChange(interval.months);
            }}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {INTERVALS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function StartDateField() {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name="startDate"
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>Data de início</FormLabel>
          <FormControl>
            <Input type="date" className="tabular-nums" {...field} value={field.value ?? ''} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function TaxRegimeField() {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name="taxRegime"
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>Regime fiscal</FormLabel>
          <Select
            value={field.value}
            onValueChange={(value) => {
              const regime = TAX_REGIMES.find((option) => option.value === value);
              if (regime) field.onChange(regime.value);
            }}
          >
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {TAX_REGIMES.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function SwitchField({ name, label }: LabeledProps<SwitchName>) {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-row items-center gap-3">
          <FormControl>
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </FormControl>
          <FormLabel>{label}</FormLabel>
        </FormItem>
      )}
    />
  );
}

/** PLN-08: "Criar plano" só se habilita com a caixa marcada. */
export function AcknowledgementField() {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name="isAcknowledged"
      render={({ field }) => (
        <FormItem className="flex flex-row items-center gap-3">
          <FormControl>
            <Checkbox
              checked={field.value}
              onCheckedChange={(checked) => {
                field.onChange(checked === true);
              }}
            />
          </FormControl>
          <FormLabel>Li e entendi os pontos acima</FormLabel>
        </FormItem>
      )}
    />
  );
}
