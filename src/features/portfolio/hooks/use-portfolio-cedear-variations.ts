import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Holding, PortfolioCedearVariation } from '../../../types/portfolio';
import { fetchIolMarketData, type IolMarketDataRequest } from '../../../services/api/iol-market-data-api';
import { getReliableIolPrice } from '../lib/local-assets';
import { toDollarCedearTicker } from '../../../data/cedear-ratio-lookup';

/**
 * Loads fresh BYMA CEDEAR quotes and converts their daily price movement to USD.
 */
export function usePortfolioCedearVariations(holdings: Holding[]) {
  const requests = useMemo<IolMarketDataRequest[]>(() => {
    const requestsBySymbol = new Map<string, IolMarketDataRequest>();
    for (const holding of holdings) {
      const { assetData } = holding;
      const localMarket = assetData.localMarket;
      if (localMarket?.kind !== 'cedear' || !localMarket.cedearSymbol) continue;
      const dollarTicker = toDollarCedearTicker(localMarket.cedearSymbol);
      requestsBySymbol.set(dollarTicker, {
        symbol: dollarTicker,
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
      const localMarket = holding.assetData.localMarket;
      if (
        localMarket?.kind !== 'cedear' ||
        !localMarket.cedearSymbol ||
        !localMarket.cedearRatio ||
        !Number.isFinite(localMarket.cedearRatio)
      ) return [];

      const dollarTicker = toDollarCedearTicker(localMarket.cedearSymbol);
      const quote = quotesBySymbol.get(dollarTicker);
      if (!quote || quote.quote.currency.toUpperCase() !== 'USD') return [];
      const usdPrice = getReliableIolPrice(quote)?.price;
      const usdChangePercent = quote.quote.changePercent;
      if (
        typeof usdPrice !== 'number' ||
        typeof usdChangePercent !== 'number' ||
        !Number.isFinite(usdPrice) ||
        usdPrice <= 0 ||
        !Number.isFinite(usdChangePercent) ||
        usdChangePercent <= -100
      ) return [];

      return [[holding.symbol, {
        cedearSymbol: dollarTicker,
        usdPrice,
        usdChangePercent,
        ratio: localMarket.cedearRatio,
      }] as const];
    }));
  }, [holdings, query.data]);

  return {
    variations,
    isError: query.isError,
    hasQuoteErrors: query.data?.some((result) => 'error' in result) ?? false,
  };
}
