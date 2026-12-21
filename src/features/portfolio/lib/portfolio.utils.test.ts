import { describe, expect, it } from 'vitest';
import type { AssetData } from '../../../types/dashboard';
import type { Holding } from '../../../types/portfolio';
import { calculateHoldingValuation, calculatePortfolioMetrics } from './portfolio.utils';

describe('portfolio valuations', () => {
  it('uses the underlying US stock quote and daily variation for a holding', () => {
    const assetData = {
      quote: { price: 10, changePercentage: 5 },
      localMarket: { kind: 'cedear' },
    } as AssetData;
    const holding: Holding = {
      symbol: 'NVDA',
      quantity: 0.1,
      totalCost: 0.8,
      avgPurchasePrice: 8,
      assetData,
    };

    const valuation = calculateHoldingValuation(holding);
    const metrics = calculatePortfolioMetrics([holding], { NVDA: assetData });

    expect(valuation.currentPrice).toBe(10);
    expect(valuation.marketValue).toBe(1);
    expect(metrics.dailyPL).toBeCloseTo(0.1 * (10 - 10 / 1.05));
    expect(metrics.currentPL).toBeCloseTo(0.2);
    expect(metrics.currentPLPercent).toBeCloseTo(25);
  });
});
