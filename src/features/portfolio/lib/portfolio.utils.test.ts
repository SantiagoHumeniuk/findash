import { describe, expect, it } from 'vitest';
import type { AssetData } from '../../../types/dashboard';
import type { Holding, PortfolioCedearVariation } from '../../../types/portfolio';
import { calculatePortfolioMetrics } from './portfolio.utils';

describe('calculatePortfolioMetrics', () => {
  it('uses the local CEDEAR variation for portfolio daily performance', () => {
    const assetData = {
      quote: { price: 10, changePercentage: 1 },
      localMarket: { kind: 'cedear' },
    } as AssetData;
    const holding: Holding = {
      symbol: 'NVDA',
      quantity: 0.1,
      totalCost: 0.8,
      avgPurchasePrice: 8,
      assetData,
    };
    const variation: PortfolioCedearVariation = {
      cedearSymbol: 'NVDA',
      currentPrice: 2_000,
      changePercent: 5,
      ccl: 2_000,
      ratio: 10,
    };

    const metrics = calculatePortfolioMetrics(
      [holding],
      { NVDA: assetData },
      new Map([['NVDA', variation]]),
    );

    expect(metrics.dailyPL).toBeCloseTo(0.1 * 10 / 2_000 * (2_000 - 2_000 / 1.05));
  });
});
