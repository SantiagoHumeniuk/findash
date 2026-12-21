import { describe, expect, it } from 'vitest';
import { getCorrelationCellColors } from './correlation-colors';

describe('getCorrelationCellColors', () => {
  it('uses neutral, cyan, indigo, and amber bands by correlation semantics', () => {
    expect(getCorrelationCellColors(0).backgroundColor).toBe('var(--muted)');
    expect(getCorrelationCellColors(-0.9).backgroundColor).toContain('rgba(34, 211, 238');
    expect(getCorrelationCellColors(0.9).backgroundColor).toContain('rgba(245, 158, 11');
  });

  it('colors perfect self-correlation as strong and keeps unavailable values neutral', () => {
    expect(getCorrelationCellColors(1).backgroundColor).toContain('rgba(245, 158, 11');
    expect(getCorrelationCellColors(null).backgroundColor).toBe('var(--muted)');
  });
});
