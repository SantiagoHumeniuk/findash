import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Holding, PortfolioCedearVariation } from '../../../types/portfolio';
import { fetchIolMarketData, type IolMarketDataRequest } from '../../../services/api/iol-market-data-api';
import { useCclRate } from '../../../hooks/use-ccl-rate';
import { getReliableIolPrice } from '../lib/local-assets';

/**
 * Loads fresh BYMA CEDEAR quotes and converts their daily price movement to USD.
 */
export function usePortfolioCedearVariations(holdings: Holding[]) {
  const { data: cclQuote } = useCclRate();
  const requests = useMemo<IolMarketDataRequest[]>(() => {
    const requestsBySymbol = new Map<string, IolMarketDataRequest>();
    for (const holding of holdings) {
      if (holding.localMarketCostBasis == null) continue;
      const { assetData } = holding;
      const localMarket = assetData.localMarket;
      if (localMarket?.kind !== 'cedear' || !localMarket.cedearSymbol) continue;
      requestsBySymbol.set(localMarket.cedearSymbol, {
        symbol: localMarket.cedearSymbol,
        market: 'BCBA',
        term: 'T0',
      });
    }
    return [...requestsBySymbol.values()];
  }, [holdings]);
  const query = useQuery({
    queryKey: ['portfolio-cedear-variation', requests],
    queryFn: () => fetchIolMarketData(requests),
    enabled: requests.length > 0,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });
  const variations = useMemo(() => {
    const quotesBySymbol = new Map((query.data ?? []).flatMap((result) =>
      'error' in result ? [] : [[result.request.symbol, result] as const],
    ));

    return new Map<string, PortfolioCedearVariation>(holdings.flatMap((holding) => {
      if (holding.localMarketCostBasis == null) return [];
      const localMarket = holding.assetData.localMarket;
      if (
        localMarket?.kind !== 'cedear' ||
        !localMarket.cedearSymbol ||
        !localMarket.cedearRatio
      ) return [];

      const quote = quotesBySymbol.get(localMarket.cedearSymbol);
      const currentPrice = quote
        ? getReliableIolPrice(quote)?.price ?? quote.quote.currentPrice
        : localMarket.arsPrice;
      const changePercent = quote?.quote.changePercent ?? localMarket.dailyChangePercent;
      const ccl = cclQuote?.rate ?? localMarket.ccl;
      if (
        typeof currentPrice !== 'number' ||
        typeof changePercent !== 'number' ||
        !Number.isFinite(currentPrice) ||
        !Number.isFinite(changePercent) ||
        !(ccl > 0)
      ) return [];

      return [[holding.symbol, {
        cedearSymbol: localMarket.cedearSymbol,
        currentPrice,
        changePercent,
        ccl,
        ratio: localMarket.cedearRatio,
      }] as const];
    }));
  }, [holdings, query.data, cclQuote?.rate]);

  return {
    variations,
    isError: query.isError,
    hasQuoteErrors: query.data?.some((result) => 'error' in result) ?? false,
  };
}
