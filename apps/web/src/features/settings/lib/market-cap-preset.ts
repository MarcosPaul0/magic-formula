import { normalizeDecimal } from './normalize-decimal';

export const CUSTOM_PRESET = 'custom';

/** CFG-05. */
export const MARKET_CAP_PRESETS = [
  { id: 'broad', label: 'Amplo (R$ 300 milhões)', value: '300000000' },
  { id: 'standard', label: 'Padrão (R$ 1 bilhão)', value: '1000000000' },
  { id: 'large', label: 'Grandes (R$ 5 bilhões)', value: '5000000000' },
] as const;

/** CFG-06: o preset sai do valor, e qualquer outro valor é Personalizado. */
export function marketCapPresetOf(minMarketCap: string): string {
  const normalized = normalizeDecimal(minMarketCap);
  const preset = MARKET_CAP_PRESETS.find(({ value }) => value === normalized);
  return preset?.id ?? CUSTOM_PRESET;
}

export function marketCapOfPreset(presetId: string): string | undefined {
  return MARKET_CAP_PRESETS.find(({ id }) => id === presetId)?.value;
}
