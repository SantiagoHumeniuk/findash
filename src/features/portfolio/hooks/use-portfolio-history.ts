import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AssetHistorical } from '../../../types/dashboard';
import type { Holding, PortfolioCedearVariation } from '../../../types/portfolio';
import { fetchYahooHistory } from '../../../services/api/yahoo-finance-api';
import { mapYahooHistory } from '../../../services/api/yahoo-finance-mappers';
import { calculatePerformanceMetrics, type PerformanceMetrics } from '../../../utils/performance-metrics';
import { toDollarCedearTicker } from '../../../data/cedear-ratio-lookup';

interface FetchedLocalHistory {
    history: AssetHistorical[];
    currency: string | null;
    error?: string;
}

export type LocalHistoryBySymbol = Record<string, FetchedLocalHistory>;

interface HistoryRequest {
    holdingSymbol: string;
    ticker: string;
    kind: 'stock' | 'cedear';
}

interface PortfolioHistoryResult {
    portfolioHistory: AssetHistorical[];
    historyCoveragePercent: number;
    historyUnavailableSymbols: string[];
}

function getCurrentHoldingValue(
    holding: Holding,
    cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
): number {
    const variation = cedearVariations?.get(holding.symbol);
    if (
        holding.assetData?.localMarket?.kind === 'cedear' &&
        variation &&
        Number.isFinite(variation.ratio) &&
        variation.ratio > 0 &&
        Number.isFinite(variation.usdPrice) &&
        variation.usdPrice > 0
    ) {
        return holding.quantity * variation.usdPrice * variation.ratio;
    }

    return holding.quantity * (holding.assetData?.quote?.price ?? 0);
}

/**
 * Reconstructs the current holdings over the dates where each included asset has historical prices.
 * Local-stock Yahoo prices in ARS are converted at the current CCL; historical FX changes are not modeled.
 */
export function buildPortfolioHistory(
    holdings: Holding[],
    fetchedLocalHistory: LocalHistoryBySymbol = {},
    cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
): PortfolioHistoryResult {
    const totalCurrentValue = holdings.reduce((total, holding) => {
        const value = getCurrentHoldingValue(holding, cedearVariations);
        return total + (Number.isFinite(value) ? value : 0);
    }, 0);

    const histories = holdings.flatMap((holding) => {
        const savedHistory = holding.assetData?.historicalReturns ?? [];
        const localMarket = holding.assetData?.localMarket;
        const fetched = fetchedLocalHistory[holding.symbol];
        const hasCedearUsdHistory = localMarket?.kind === 'cedear' &&
            typeof localMarket.cedearRatio === 'number' &&
            Number.isFinite(localMarket.cedearRatio) &&
            localMarket.cedearRatio > 0 &&
            fetched?.currency?.toUpperCase() === 'USD' &&
            (fetched.history?.length ?? 0) >= 2;
        const sourceHistory = hasCedearUsdHistory
            ? fetched.history
            : savedHistory.length >= 2
                ? savedHistory
                : localMarket?.kind === 'stock'
                    ? fetched?.history ?? []
                    : [];
        const shouldConvertFromArs = localMarket?.kind === 'stock' &&
            fetched !== undefined &&
            fetched.currency?.toUpperCase() !== 'USD';
        const ccl = localMarket?.ccl ?? 0;
        const cedearRatio = hasCedearUsdHistory ? localMarket?.cedearRatio ?? 1 : 1;

        if (shouldConvertFromArs && !(ccl > 0)) return [];

        const pointsByDate = new Map<string, AssetHistorical>();
        for (const point of sourceHistory) {
            const date = point.date.slice(0, 10);
            const close = (shouldConvertFromArs ? point.close / ccl : point.close) * cedearRatio;
            if (!date || !Number.isFinite(Date.parse(date)) || !Number.isFinite(close) || close <= 0) continue;
            pointsByDate.set(date, { ...point, date, close });
        }
        const history = [...pointsByDate.values()].sort((a, b) => a.date.localeCompare(b.date));
        if (history.length < 2) return [];

        return [{ holding, history }];
    });

    const includedSymbols = new Set(histories.map(({ holding }) => holding.symbol));
    const historyUnavailableSymbols = holdings
        .filter((holding) => !includedSymbols.has(holding.symbol))
        .map(({ symbol }) => symbol);
    const coveredCurrentValue = histories.reduce((total, { holding }) => {
        const value = getCurrentHoldingValue(holding, cedearVariations);
        return total + (Number.isFinite(value) ? value : 0);
    }, 0);
    const historyCoveragePercent = totalCurrentValue > 0
        ? Math.min(100, (coveredCurrentValue / totalCurrentValue) * 100)
        : 0;

    if (histories.length === 0) {
        return { portfolioHistory: [], historyCoveragePercent, historyUnavailableSymbols };
    }

    const dates = [...new Set(histories.flatMap(({ history }) => history.map(({ date }) => date)))]
        .sort((a, b) => a.localeCompare(b));
    const latestStartDate = histories.reduce(
        (latest, { history }) => Math.max(latest, Date.parse(history[0].date)),
        -Infinity,
    );
    const cursors = histories.map(() => 0);
    const portfolioHistory: AssetHistorical[] = [];

    for (const date of dates) {
        if (Date.parse(date) < latestStartDate) continue;

        let totalValue = 0;
        let hasPriceForEveryIncludedHolding = true;
        histories.forEach(({ holding, history }, index) => {
            while (cursors[index] + 1 < history.length && history[cursors[index] + 1].date <= date) {
                cursors[index] += 1;
            }
            const point = history[cursors[index]];
            if (point.date > date) {
                hasPriceForEveryIncludedHolding = false;
                return;
            }
            totalValue += holding.quantity * point.close;
        });

        if (!hasPriceForEveryIncludedHolding) continue;
        portfolioHistory.push({
            symbol: 'PORTFOLIO',
            date,
            close: totalValue,
            open: totalValue,
            high: totalValue,
            low: totalValue,
            volume: 0,
            change: 0,
            changePercent: 0,
            vwap: totalValue,
        });
    }

    return { portfolioHistory, historyCoveragePercent, historyUnavailableSymbols };
}

/** Builds a historical series for the current holdings using USD CEDEAR history when available. */
export function usePortfolioHistory(
    holdings: Holding[],
    cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
) {
    const historyRequests = useMemo<HistoryRequest[]>(() => {
        const requests: HistoryRequest[] = [];
        for (const holding of holdings) {
            const localMarket = holding.assetData?.localMarket;
            if (
                localMarket?.kind === 'cedear' &&
                localMarket.cedearSymbol &&
                typeof localMarket.cedearRatio === 'number' &&
                Number.isFinite(localMarket.cedearRatio) &&
                localMarket.cedearRatio > 0
            ) {
                requests.push({
                    holdingSymbol: holding.symbol,
                    ticker: `${toDollarCedearTicker(localMarket.cedearSymbol)}.BA`,
                    kind: 'cedear',
                });
                continue;
            }
            if (
                localMarket?.kind === 'stock' &&
                (holding.assetData?.historicalReturns?.length ?? 0) < 2
            ) {
                requests.push({ holdingSymbol: holding.symbol, ticker: holding.symbol, kind: 'stock' });
            }
        }
        return requests.sort((left, right) => left.holdingSymbol.localeCompare(right.holdingSymbol));
    }, [holdings]);
    const localHistoryQuery = useQuery({
        queryKey: ['portfolio-local-history', historyRequests] as const,
        enabled: historyRequests.length > 0,
        staleTime: 60 * 60 * 1000,
        queryFn: async (): Promise<LocalHistoryBySymbol> => {
            const results = await Promise.all(historyRequests.map(async (request) => {
                try {
                    const response = await fetchYahooHistory(request.ticker, '5y', '1wk');
                    if (request.kind === 'cedear' && response.currency?.toUpperCase() !== 'USD') {
                        console.warn(`Se omitió el historial CEDEAR ${request.ticker}: Yahoo no lo devolvió en USD.`);
                        return [request.holdingSymbol, {
                            history: [],
                            currency: response.currency,
                            error: 'El historial CEDEAR no está cotizado en USD.',
                        }] as const;
                    }
                    return [request.holdingSymbol, {
                        history: mapYahooHistory(request.holdingSymbol, response.history),
                        currency: response.currency,
                    }] as const;
                } catch (error) {
                    console.warn(`No se pudo consultar el historial de ${request.ticker}:`, error);
                    return [request.holdingSymbol, {
                        history: [],
                        currency: null,
                        error: error instanceof Error ? error.message : 'Error desconocido',
                    }] as const;
                }
            }));
            return Object.fromEntries(results);
        },
    });

    const historyResult = useMemo(
        () => buildPortfolioHistory(holdings, localHistoryQuery.data, cedearVariations),
        [holdings, localHistoryQuery.data, cedearVariations],
    );
    const metrics: PerformanceMetrics = useMemo(
        () => calculatePerformanceMetrics(historyResult.portfolioHistory),
        [historyResult.portfolioHistory],
    );

    return {
        ...historyResult,
        metrics,
        isLoading: localHistoryQuery.isLoading,
    };
}
