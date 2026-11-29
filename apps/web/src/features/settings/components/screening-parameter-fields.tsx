import { TriangleAlertIcon } from 'lucide-react';
import { useId } from 'react';
import { useFormContext } from 'react-hook-form';

import type {
  ExcludableSectorDto,
  ScreeningParameterDescription,
  UpdateScreeningParametersRequest,
} from '@mf/contracts';

import {
  CUSTOM_PRESET,
  MARKET_CAP_PRESETS,
  marketCapOfPreset,
  marketCapPresetOf,
} from '../lib/market-cap-preset';
import { differsFromDefault } from '../lib/parameter-divergence';

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

type Values = UpdateScreeningParametersRequest;
type DecimalName = 'minDailyLiquidity' | 'minMarketCap';
type IntegerName =
  | 'liquidityWindowSessions'
  | 'maxStatementAgeDays'
  | 'recentResultsDays'
  | 'maxSessionsWithoutTrade';
type SwitchName =
  | 'blockRecentResults'
  | 'floorNegativeWorkingCapital'
  | 'includeLeasesInDebt'
  | 'includeMinorityInterestInEv'
  | 'excludeJudicialRecovery';

const SECTORS: readonly { readonly value: ExcludableSectorDto; readonly label: string }[] = [
  { value: 'FINANCIAL', label: 'Financeiro' },
  { value: 'UTILITIES', label: 'Utilidade Pública' },
];

type DescriptionProps = { readonly description: ScreeningParameterDescription };

/** CFG-10. */
function ParameterDetails({ description }: DescriptionProps) {
  return (
    <FormDescription className="text-caption">
      Padrão: {description.defaultDescription}. Faixa: {description.rangeDescription}. Referência:{' '}
      {description.reference}.
    </FormDescription>
  );
}

function DivergenceWarning({ text }: { readonly text: string }) {
  return (
    <p className="flex items-center gap-1 text-caption">
      <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0 text-warning" />
      {text}
    </p>
  );
}

/** CFG-08. */
function DefaultWarning({
  value,
  description,
}: DescriptionProps & { readonly value: boolean | number | string }) {
  if (!differsFromDefault(value, description.defaultValue)) return null;
  return <DivergenceWarning text="Diferente do padrão" />;
}

type DecimalProps = DescriptionProps & { readonly name: DecimalName };

export function DecimalParameterField({ name, description }: DecimalProps) {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{description.label}</FormLabel>
          <FormControl>
            <Input inputMode="decimal" className="tabular-nums" {...field} />
          </FormControl>
          <ParameterDetails description={description} />
          <DefaultWarning value={field.value} description={description} />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

type IntegerProps = DescriptionProps & { readonly name: IntegerName };

export function IntegerParameterField({ name, description }: IntegerProps) {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{description.label}</FormLabel>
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
          <ParameterDetails description={description} />
          <DefaultWarning value={field.value} description={description} />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

type SwitchProps = DescriptionProps & { readonly name: SwitchName };

export function SwitchParameterField({ name, description }: SwitchProps) {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <div className="flex items-center gap-3">
            <FormControl>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </FormControl>
            <FormLabel>{description.label}</FormLabel>
          </div>
          <ParameterDetails description={description} />
          <DefaultWarning value={field.value} description={description} />
        </FormItem>
      )}
    />
  );
}

/** CFG-05 e CFG-06: o preset é derivado do valor; Personalizado não se escolhe, aparece. */
export function MarketCapParameterField({ description }: DescriptionProps) {
  const { control } = useFormContext<Values>();
  return (
    <FormField
      control={control}
      name="minMarketCap"
      render={({ field }) => (
        <FormItem className="content-start">
          <FormLabel>{description.label}</FormLabel>
          <Select
            value={marketCapPresetOf(field.value)}
            onValueChange={(presetId) => {
              const value = marketCapOfPreset(presetId);
              if (value !== undefined) field.onChange(value);
            }}
          >
            <SelectTrigger aria-label="Preset de valor de mercado" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MARKET_CAP_PRESETS.map(({ id, label }) => (
                <SelectItem key={id} value={id}>
                  {label}
                </SelectItem>
              ))}
              <SelectItem value={CUSTOM_PRESET} disabled>
                Personalizado
              </SelectItem>
            </SelectContent>
          </Select>
          <FormControl>
            <Input inputMode="decimal" className="tabular-nums" {...field} />
          </FormControl>
          <ParameterDetails description={description} />
          <DefaultWarning value={field.value} description={description} />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function SectorSwitch({
  label,
  isExcluded,
  onChange,
}: {
  readonly label: string;
  readonly isExcluded: boolean;
  readonly onChange: (isExcluded: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={isExcluded} onCheckedChange={onChange} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

/** Ligado exclui o setor; desligado reinclui (RF-UNI-02), o que diverge do livro (CFG-09). */
export function SectorsParameterField({ description }: DescriptionProps) {
  const { control } = useFormContext<Values>();
  const titleId = useId();
  return (
    <FormField
      control={control}
      name="excludedSectors"
      render={({ field }) => (
        <FormItem className="content-start" role="group" aria-labelledby={titleId}>
          <span id={titleId} className="text-sm font-medium">
            {description.label}
          </span>
          {SECTORS.map(({ value, label }) => (
            <SectorSwitch
              key={value}
              label={label}
              isExcluded={field.value.includes(value)}
              onChange={(isExcluded) => {
                field.onChange(
                  SECTORS.map((sector) => sector.value).filter((sector) =>
                    sector === value ? isExcluded : field.value.includes(sector),
                  ),
                );
              }}
            />
          ))}
          <ParameterDetails description={description} />
          {differsFromDefault(field.value, description.defaultValue) && (
            <DivergenceWarning text="Diverge da metodologia do livro (p. 105)" />
          )}
        </FormItem>
      )}
    />
  );
}
