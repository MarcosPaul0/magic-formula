import { describe, expect, it } from 'vitest';

import { CUSTOM_PRESET, marketCapOfPreset, marketCapPresetOf } from './market-cap-preset';

describe('CFG-05 and CFG-06 market cap preset', () => {
  it.each([
    ['broad', '300000000'],
    ['standard', '1000000000'],
    ['large', '5000000000'],
  ])('CFG-05 fills %s with %s', (preset, value) => {
    expect(marketCapOfPreset(preset)).toBe(value);
  });

  it('CFG-05 has no value for the custom preset', () => {
    expect(marketCapOfPreset(CUSTOM_PRESET)).toBeUndefined();
  });

  it('CFG-06 recognizes a preset written with decimal zeros', () => {
    expect(marketCapPresetOf('1000000000.00')).toBe('standard');
  });

  it('CFG-06 calls any other value custom', () => {
    expect(marketCapPresetOf('1000000001')).toBe(CUSTOM_PRESET);
  });
});
