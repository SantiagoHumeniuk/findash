import { describe, expect, it } from 'vitest';
import type { AssetData } from '../types/dashboard';
import type { Holding, PortfolioCedearVariation, Transaction } from '../types/portfolio';
import { calculateHoldings, calculateTotalPerformance } from './portfolio-calculations';

describe('CEDEAR local cost basis', () => {
  const transaction: Transaction = {
    id: 1,
    user_id: 'user',
    portfolio_id: 1,
    symbol: 'NVDA',
    quantity: 1,
    purchase_price: 50,
    local_purchase_price_ars: 50_000,
    purchase_date: '2026-01-01',
    transaction_type: 'buy',
  };
  const assetData = {
    quote: { price: 99, change: 0, changePercentage: 0 },
    localMarket: {
      kind: 'cedear',
      arsPrice: 6_000,
      ccl: 3_000,
      cedearRatio: 10,
    },
  } as AssetData;
  const variation: PortfolioCedearVariation = {
    cedearSymbol: 'NVDA',
    currentPrice: 6_000,
    changePercent: 0,
    ccl: 3_000,
    ratio: 10,
  };

  it('preserves local purchase cost when deriving holdings', () => {
    const [holding] = calculateHoldings([transaction], { NVDA: assetData });

    expect(holding.localMarketCostBasis).toBe(50_000);
  });

  it('calculates total return from local CEDEAR prices at the current CCL', () => {
    const holding: Holding = {
      symbol: 'NVDA',
      quantity: 1,
      totalCost: 50,
      avgPurchasePrice: 50,
      localMarketCostBasis: 50_000,
      assetData,
    };

    const result = calculateTotalPerformance(
      [transaction],
      [holding],
      3_000,
      new Map([['NVDA', variation]]),
    );

    expect(result.pl).toBeCloseTo(20 - 50_000 / 3_000);
    expect(result.percent).toBeCloseTo(20);
  });
});
