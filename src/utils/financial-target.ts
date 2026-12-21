/** JSDoc: calculates the percentage upside or downside to a target price. */
export function calculateTargetPotential(currentPrice: number | null | undefined, targetPrice: number | null | undefined): number | null {
  if (
    typeof currentPrice !== 'number'
    || !Number.isFinite(currentPrice)
    || currentPrice <= 0
    || typeof targetPrice !== 'number'
    || !Number.isFinite(targetPrice)
    || targetPrice <= 0
  ) return null;
  return ((targetPrice - currentPrice) / currentPrice) * 100;
}
