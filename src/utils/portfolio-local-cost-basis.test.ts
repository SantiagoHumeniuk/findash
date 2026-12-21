import { describe, expect, it } from 'vitest';
import type { AssetData } from '../types/dashboard';
import type { Holding, Transaction } from '../types/portfolio';
import { calculateHoldings, calculateTotalPerformance } from './portfolio-calculations';

describe('portfolio local cost basis', () => {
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
  it('preserves local purchase cost when deriving holdings', () => {
    const [holding] = calculateHoldings([transaction], { NVDA: assetData });

    expect(holding.localMarketCostBasis).toBe(50_000);
  });

  it('calculates total return from the underlying USD quote', () => {
    const holding: Holding = {
      symbol: 'NVDA',
      quantity: 1,
      totalCost: 50,
      avgPurchasePrice: 50,
      localMarketCostBasis: null,
      assetData,
    };

    const result = calculateTotalPerformance([transaction], [holding]);

    expect(result.pl).toBeCloseTo(49);
    expect(result.percent).toBeCloseTo(98);
  });
});
