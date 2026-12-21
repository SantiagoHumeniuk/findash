import cedearRatios from './cedear-ratios.json';

/**
 * Maintained CEDEAR metadata for the main Argentine-market examples.
 * Ratios come from the broader synchronized ratios dataset.
 */
export const CEDEAR_EXAMPLES: Record<string, { ratio: number; underlying: string }> = {
  NVDA: { ratio: 24, underlying: 'NVDA' },
  AMD: { ratio: 10, underlying: 'AMD' },
  AAPL: { ratio: 20, underlying: 'AAPL' },
  MELI: { ratio: 120, underlying: 'MELI' },
  KO: { ratio: 5, underlying: 'KO' },
  SPY: { ratio: 20, underlying: 'SPY' },
  GGAL: { ratio: 1, underlying: 'GGAL' },
  YPF: { ratio: 1, underlying: 'YPF' },
};

/** Returns true for an underlying symbol or BYMA CEDEAR present in the ratio dataset. */
export function getCedearMetadata(symbol: string): { ratio: number; underlying: string } | null {
  const normalized = symbol.trim().toUpperCase();
  const example = CEDEAR_EXAMPLES[normalized];
  if (example) return example;
  const ratio = (cedearRatios as Record<string, number | undefined>)[normalized];
  return typeof ratio === 'number' && ratio > 0 ? { ratio, underlying: normalized } : null;
}
