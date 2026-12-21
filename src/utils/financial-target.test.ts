import { describe, expect, it } from 'vitest';
import { calculateTargetPotential } from './financial-target';

describe('calculateTargetPotential', () => {
  it('calculates positive and negative target potential', () => {
    expect(calculateTargetPotential(100, 120)).toBe(20);
    expect(calculateTargetPotential(100, 80)).toBe(-20);
  });

  it('returns null for missing or invalid prices', () => {
    expect(calculateTargetPotential(null, 120)).toBeNull();
    expect(calculateTargetPotential(0, 120)).toBeNull();
    expect(calculateTargetPotential(100, Number.NaN)).toBeNull();
  });
});
