import { describe, expect, it } from 'vitest';
import { formatCurrency } from './retirement.utils';

describe('formatCurrency', () => {
  it('formats NaN as zero instead of infinity', () => {
    expect(formatCurrency(Number.NaN)).toBe('$0');
  });
});
