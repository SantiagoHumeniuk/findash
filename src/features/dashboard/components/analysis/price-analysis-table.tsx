// src/features/dashboard/components/analysis/price-analysis-table.tsx

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AssetData } from "../../../../types/dashboard";
import { Button } from "../../../../components/ui/button";
import { ArrowDown, ArrowUp, Download, BarChart2, ShoppingCart } from "lucide-react";
import { AssetLogo } from "../../../../components/ui/asset-logo";
import { LiveValue } from "../../../../components/ui/live-value";
import { exportToPdf } from "../../../../utils/export-pdf";
import { toast } from "sonner";
import { indicatorConfig } from "../../../../utils/financial";
import { computeSharpe, computeStdDevPct } from "../../../../utils/financial-formulas";
import { useTheme } from "../../../../components/ui/theme-provider";
import { Link } from "react-router-dom";
import { AddTransactionModal } from "../../../portfolio/components";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../../../components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../../components/ui/tooltip";
import { usePrefetchAsset } from "../../../../hooks/use-prefetch-asset";
import { usePlanFeature } from "../../../../hooks/use-plan-feature";
import { fetchYahooHistory } from "../../../../services/api/yahoo-finance-api";
import { mapYahooPeriodChange } from "../../../../services/api/yahoo-finance-mappers";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../../components/ui/select";
import { getMarketMovement } from "../../../../lib/us-market-session";
import { useUsMarketSession } from "../../../../hooks/use-us-market-session";
import type { MarketVariationItem } from "../../../market-movers/components/market-variation-section";
import type { CedearDailyVariation } from "../../../../types/dashboard";

// --- Tipos Auxiliares ---
interface PreparedAssetRow {
    symbol: string;
    companyName: string;
    image: string;
    currentPrice: number | null;
    dayChange: number | null;
    dayChangeLabel: string;
    dayPeriod: string;
    priceLabel: string;
    monthChange: number | null;
    monthChangeLabel: string;
    yearChange: number | null;
    yearChangeLabel: string;
    stdDev: number | null;
    volatilityLabel: string;
    sharpeRatio: number | null;
    sharpeLabel: string;
    targetConsensus: number | null;
    original: AssetData;
}

interface PriceAnalysisTableProps {
    assets: AssetData[];
    dailyQuotes?: MarketVariationItem[];
    dailyCedearQuotes?: CedearDailyVariation[];
}

type SortKey = 'symbol' | 'currentPrice' | 'dayChange' | 'monthChange' | 'yearChange' | 'stdDev' | 'sharpeRatio' | 'targetConsensus';
type PriceView = 'underlying' | 'cedear';
interface PriceHistory {
    date: string;
    close: number;
}

const sortOptions: { value: SortKey; label: string }[] = [
    { value: 'symbol', label: 'Activo' },
    { value: 'currentPrice', label: 'Precio' },
    { value: 'dayChange', label: 'Variación diaria' },
    { value: 'monthChange', label: 'Variación mensual' },
    { value: 'yearChange', label: 'Variación anual' },
    { value: 'stdDev', label: 'Volatilidad' },
    { value: 'sharpeRatio', label: 'Ratio Sharpe' },
    { value: 'targetConsensus', label: 'Precio objetivo' },
];

// --- Helpers de Formato ---
const formatCurrency = (v: number | null, currency: 'USD' | 'ARS' = 'USD') => (
    typeof v === "number" && Number.isFinite(v) && v > 0
        ? new Intl.NumberFormat(currency === 'ARS' ? 'es-AR' : 'en-US', {
            style: 'currency',
            currency,
            maximumFractionDigits: 2,
        }).format(v)
        : "—"
);
const formatNumber = (v: number | null) => (typeof v === "number" && Number.isFinite(v) ? v.toFixed(2) : "—");
const formatPercent = (value: number | null) =>
    typeof value === 'number' && Number.isFinite(value)
        ? `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
        : '—';
const formatMagnitudePercent = (value: number | null) =>
    typeof value === 'number' && Number.isFinite(value)
        ? `${value.toFixed(2)}%`
        : '—';

function getDailyReturns(history: PriceHistory[]): number[] {
    const chronologicalHistory = [...history].sort((left, right) => left.date.localeCompare(right.date));
    const returns: number[] = [];
    for (let index = 1; index < chronologicalHistory.length; index++) {
        const previous = chronologicalHistory[index - 1].close;
        const current = chronologicalHistory[index].close;
        if (previous > 0 && current > 0) returns.push(current / previous - 1);
    }
    return returns;
}

const getReturnColor = (value: number | null) =>
    typeof value !== 'number' || !Number.isFinite(value)
        ? 'text-muted-foreground'
        : value >= 0
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-rose-600 dark:text-rose-400';

// --- Componente Principal ---
export const PriceAnalysisTable = React.memo(function PriceAnalysisTable({ assets, dailyQuotes = [], dailyCedearQuotes = [] }: PriceAnalysisTableProps) {
    const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: "symbol", dir: "asc" });
    const [priceView, setPriceView] = useState<PriceView>('underlying');
    const { theme } = useTheme();
    const marketSession = useUsMarketSession();
    const [buyModalInfo, setBuyModalInfo] = useState({ isOpen: false, ticker: null as string | null, price: null as number | null });

    // Hooks de Optimización y UX
    const { prefetchAssetIfNotCached } = usePrefetchAsset();
    const { hasAccess: canExportPdf, upgradeMessage } = usePlanFeature('exportPdf');
    const dailyQuotesBySymbol = useMemo(
        () => new Map(dailyQuotes.map((quote) => [quote.symbol, quote])),
        [dailyQuotes],
    );
    const dailyCedearQuotesByUnderlying = useMemo(
        () => new Map(dailyCedearQuotes.map((quote) => [quote.underlyingSymbol, quote])),
        [dailyCedearQuotes],
    );
    const usdCedearQuotes = useMemo(
        () => dailyCedearQuotes.filter((quote) =>
            quote.priceUsd !== null &&
            Number.isFinite(quote.priceUsd) &&
            quote.priceUsd > 0 &&
            quote.changePercentUsd !== null &&
            Number.isFinite(quote.changePercentUsd) &&
            quote.changePercentUsd > -100,
        ),
        [dailyCedearQuotes],
    );
    const cedearHistoryQuery = useQuery({
        queryKey: ['dashboard-cedear-usd-history', usdCedearQuotes
            .map(({ underlyingSymbol, cedearSymbol }) => `${underlyingSymbol}:${cedearSymbol}`)
            .sort()],
        queryFn: async () => {
            const histories = await Promise.all(usdCedearQuotes.map(async (quote) => {
                try {
                    const response = await fetchYahooHistory(`${quote.cedearSymbol}.BA`, '1y', '1d');
                    if (response.currency?.toUpperCase() !== 'USD') {
                        console.warn(`Se omitió el historial de ${quote.cedearSymbol}: Yahoo no lo devolvió en USD.`);
                        return [quote.underlyingSymbol, null] as const;
                    }
                    return [quote.underlyingSymbol, response.history] as const;
                } catch (error) {
                    console.warn(`No se pudo consultar el historial USD de ${quote.cedearSymbol}:`, error);
                    return [quote.underlyingSymbol, null] as const;
                }
            }));
            return new Map(histories);
        },
        enabled: priceView === 'cedear' && usdCedearQuotes.length > 0,
        staleTime: 60 * 60 * 1000,
        gcTime: 6 * 60 * 60 * 1000,
    });

    // Preparación de datos y cálculos al vuelo
    const preparedAssets = useMemo((): PreparedAssetRow[] => {
        return assets.map(asset => {
            const history = asset.historicalReturns || [];
            const marketQuote = dailyQuotesBySymbol.get(asset.profile.symbol);
            const movement = marketQuote ? getMarketMovement(marketQuote, marketSession.phase) : null;
            const cedearQuote = dailyCedearQuotesByUnderlying.get(asset.profile.symbol);
            const hasCedearUsdQuote = cedearQuote?.priceUsd != null &&
                Number.isFinite(cedearQuote.priceUsd) &&
                cedearQuote.priceUsd > 0 &&
                cedearQuote.changePercentUsd != null &&
                Number.isFinite(cedearQuote.changePercentUsd) &&
                cedearQuote.changePercentUsd > -100;
            const useCedearView = priceView === 'cedear' && hasCedearUsdQuote;
            const underlyingPrice = movement?.price ?? asset.quote?.price ?? null;
            const underlyingChange = movement?.changePercent ?? asset.quote?.changePercentage ?? null;
            const usReturns = getDailyReturns(history);
            const cedearHistory = cedearHistoryQuery.data?.get(asset.profile.symbol) ?? [];
            const cedearReturns = getDailyReturns(cedearHistory);
            const usMonthChange = asset.dataSource === 'Yahoo Finance'
                ? mapYahooPeriodChange(history, 1) ?? asset.stockPriceChange["1M"] ?? null
                : asset.stockPriceChange["1M"] ?? null;
            const usYearChange = asset.dataSource === 'Yahoo Finance'
                ? mapYahooPeriodChange(history, 12) ?? asset.stockPriceChange["1Y"] ?? null
                : asset.stockPriceChange["1Y"] ?? null;
            const cedearMonthChange = mapYahooPeriodChange(cedearHistory, 1);
            const cedearYearChange = mapYahooPeriodChange(cedearHistory, 12);
            const cedearStdDev = cedearReturns.length >= 30
                ? computeStdDevPct(cedearReturns.slice(-30))
                : null;
            const cedearSharpe = computeSharpe(cedearReturns);
            const useCedearMonth = useCedearView && cedearMonthChange !== null;
            const useCedearYear = useCedearView && cedearYearChange !== null;
            const useCedearVolatility = useCedearView && cedearStdDev !== null;
            const useCedearSharpe = useCedearView && cedearSharpe !== null;
            return {
                symbol: asset.profile.symbol,
                companyName: asset.profile.companyName,
                image: asset.profile.image,
                currentPrice: useCedearView ? cedearQuote.priceUsd : underlyingPrice,
                dayChange: useCedearView ? cedearQuote.changePercentUsd : underlyingChange,
                dayChangeLabel: useCedearView ? 'Variación diaria · CEDEAR USD' : 'Variación diaria · Acción USA',
                dayPeriod: useCedearView
                    ? `${cedearQuote.cedearSymbol} · Última rueda BYMA`
                    : movement?.isExtended
                    ? marketSession.phase === 'pre-market' ? 'Pre-market' : 'Post-market'
                    : 'Última rueda',
                priceLabel: useCedearView
                    ? `Cotización CEDEAR ${cedearQuote.cedearSymbol} · USD`
                    : 'Cotización USA · USD',
                monthChange: useCedearMonth ? cedearMonthChange : usMonthChange,
                monthChangeLabel: useCedearMonth
                    ? 'Variación mensual · CEDEAR USD'
                    : 'Variación mensual · Acción USA',
                yearChange: useCedearYear ? cedearYearChange : usYearChange,
                yearChangeLabel: useCedearYear
                    ? 'Variación anual · CEDEAR USD'
                    : 'Variación anual · Acción USA',
                stdDev: useCedearVolatility
                    ? cedearStdDev
                    : computeStdDevPct(usReturns.slice(-30)) ?? null,
                volatilityLabel: useCedearVolatility
                    ? 'Volatilidad · CEDEAR USD'
                    : 'Volatilidad · Acción USA',
                sharpeRatio: useCedearSharpe ? cedearSharpe : computeSharpe(usReturns) ?? null,
                sharpeLabel: useCedearSharpe
                    ? 'Ratio Sharpe · CEDEAR USD'
                    : 'Ratio Sharpe · Acción USA',
                targetConsensus: asset.priceTargetConsensus?.targetConsensus ?? null,
                original: asset
            };
        });
    }, [assets, dailyQuotesBySymbol, dailyCedearQuotesByUnderlying, cedearHistoryQuery.data, marketSession.phase, priceView]);

    // Lógica de Ordenamiento
    const sortedAssets = useMemo(() => {
        return [...preparedAssets].sort((a, b) => {
            const valA = a[sort.key] ?? (sort.dir === 'asc' ? Infinity : -Infinity);
            const valB = b[sort.key] ?? (sort.dir === 'asc' ? Infinity : -Infinity);

            if (sort.key === 'symbol') {
                return sort.dir === 'asc' ? a.symbol.localeCompare(b.symbol) : b.symbol.localeCompare(a.symbol);
            }
            if (typeof valA === 'number' && typeof valB === 'number') {
                return sort.dir === 'asc' ? valA - valB : valB - valA;
            }
            return 0;
        });
    }, [preparedAssets, sort]);

    const handleSortChange = (key: string) => {
        const option = sortOptions.find(item => item.value === key);
        if (option) setSort(prev => ({ ...prev, key: option.value }));
    };

    const handlePriceViewChange = (value: string) => {
        if (value === 'underlying' || value === 'cedear') setPriceView(value);
    };

    const handlePdfExport = () => {
        const title = "Análisis de Precios y Volatilidad";
        const head = [[
            'Activo',
            'Precio (USD)',
            'Variación diaria',
            'Variación mensual',
            'Variación anual',
            'Volatilidad',
            'Ratio Sharpe',
            'Precio objetivo',
        ]];
        const body = sortedAssets.map(asset => [
            asset.symbol,
            formatCurrency(asset.currentPrice),
            typeof asset.dayChange === 'number' ? `${asset.dayChange.toFixed(2)}%` : '',
            typeof asset.monthChange === 'number' ? `${asset.monthChange.toFixed(2)}%` : '',
            typeof asset.yearChange === 'number' ? `${asset.yearChange.toFixed(2)}%` : '',
            typeof asset.stdDev === 'number' ? `${asset.stdDev.toFixed(2)}%` : '',
            formatNumber(asset.sharpeRatio),
            formatCurrency(asset.targetConsensus)
        ]);

        const assetsForExport = sortedAssets.map(p => ({
            ...p.original,
            symbol: p.symbol,
            currentPrice: p.currentPrice,
            dayChange: p.dayChange,
            monthChange: p.monthChange,
            yearChange: p.yearChange,
            stdDev: p.stdDev,
            sharpeRatio: p.sharpeRatio
        })) as unknown as AssetData[];

        void exportToPdf({
            title,
            subtitle: "Análisis de rendimiento y riesgo.",
            sections: [{ title: 'Tabla de Precios', head, body }],
            assets: assetsForExport,
            theme,
            indicatorConfig,
        }).catch((error: unknown) => {
            console.error('Error durante la exportación a PDF:', error);
            toast.error(`Error al exportar el PDF: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        });
    };

    if (assets.length === 0) return null;

    return (
        <>
            <Card className="overflow-hidden border-border/70 bg-card/95 shadow-sm">
                <div className="h-1 bg-gradient-to-r from-cyan-400 via-primary to-violet-500" aria-hidden="true" />
                <CardHeader className="gap-4 p-4 sm:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="rounded-xl border border-cyan-500/20 bg-gradient-to-br from-primary/15 to-cyan-500/10 p-2.5 text-primary shadow-sm">
                                <BarChart2 className="h-5 w-5 sm:h-6 sm:w-6" />
                            </div>
                            <div className="min-w-0">
                                <CardTitle className="text-lg sm:text-xl">Precios y volatilidad</CardTitle>
                                <CardDescription className="mt-1 text-xs sm:text-sm">
                                    Rendimiento, riesgo y cotización en una vista compacta.
                                </CardDescription>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2">
                                <span className="hidden text-xs font-medium text-muted-foreground sm:inline">Vista</span>
                                <Select
                                    value={priceView}
                                    onValueChange={handlePriceViewChange}
                                    disabled={usdCedearQuotes.length === 0}
                                >
                                    <SelectTrigger aria-label="Vista de cotización" className="h-9 w-full rounded-lg bg-background sm:w-[170px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="underlying">Acción USA</SelectItem>
                                        <SelectItem value="cedear">CEDEAR (USD)</SelectItem>
                                    </SelectContent>
                                </Select>
                                <span className="hidden text-xs font-medium text-muted-foreground sm:inline">Ordenar</span>
                                <Select value={sort.key} onValueChange={handleSortChange}>
                                    <SelectTrigger aria-label="Ordenar activos por" className="h-9 w-full rounded-lg bg-background sm:w-[170px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sortOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 shrink-0"
                                    aria-label={sort.dir === 'asc' ? 'Orden ascendente' : 'Orden descendente'}
                                    title={sort.dir === 'asc' ? 'Orden ascendente' : 'Orden descendente'}
                                    onClick={() => setSort(prev => ({ ...prev, dir: prev.dir === 'asc' ? 'desc' : 'asc' }))}
                                >
                                    {sort.dir === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                                </Button>
                            </div>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="outline" size="sm" className="w-full gap-2 sm:w-auto" disabled={!canExportPdf}>
                                                    <Download className="h-4 w-4" />
                                                    Exportar
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem onClick={handlePdfExport}>Exportar a PDF</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </TooltipTrigger>
                                {!canExportPdf && <TooltipContent><p className="text-xs">{upgradeMessage}</p></TooltipContent>}
                            </Tooltip>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
                        {sortedAssets.map(asset => {
                            const metrics: { label: string; value: string; className: string; caption?: string; isSelected?: boolean }[] = [
                                { label: asset.dayChangeLabel, value: formatPercent(asset.dayChange), className: getReturnColor(asset.dayChange), caption: asset.dayPeriod, isSelected: true },
                                { label: asset.monthChangeLabel, value: formatPercent(asset.monthChange), className: getReturnColor(asset.monthChange) },
                                { label: asset.yearChangeLabel, value: formatPercent(asset.yearChange), className: getReturnColor(asset.yearChange) },
                                { label: asset.volatilityLabel, value: formatMagnitudePercent(asset.stdDev), className: 'text-foreground' },
                                { label: asset.sharpeLabel, value: formatNumber(asset.sharpeRatio), className: 'text-foreground' },
                                { label: 'Precio objetivo', value: formatCurrency(asset.targetConsensus), className: 'text-foreground' },
                            ];

                            return (
                                <Card
                                    key={asset.symbol}
                                    className="group relative overflow-hidden border-border/70 bg-gradient-to-br from-card via-card to-primary/[0.03] transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                                >
                                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-cyan-400/70 via-primary/50 to-transparent opacity-70 transition-opacity group-hover:opacity-100" />
                                    <CardContent className="p-4 sm:p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <Link
                                                to={`/asset/${asset.symbol}`}
                                                className="flex min-w-0 items-center gap-3"
                                                onMouseEnter={() => prefetchAssetIfNotCached(asset.symbol)}
                                                onFocus={() => prefetchAssetIfNotCached(asset.symbol)}
                                            >
                                                <AssetLogo
                                                    morph
                                                    src={asset.image}
                                                    name={asset.companyName}
                                                    symbol={asset.symbol}
                                                    className="size-10 shrink-0"
                                                />
                                                <div className="min-w-0">
                                                    <p className="font-bold tracking-tight transition-colors group-hover:text-primary">{asset.symbol}</p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {asset.companyName || 'Empresa sin nombre disponible'}
                                                    </p>
                                                </div>
                                            </Link>
                                            <div className="shrink-0 text-right">
                                                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                                                    {asset.priceLabel}
                                                </p>
                                                <LiveValue value={asset.currentPrice}>
                                                    <p className="mt-0.5 text-lg font-bold tabular-nums">
                                                        {formatCurrency(asset.currentPrice)}
                                                    </p>
                                                </LiveValue>
                                            </div>
                                        </div>

                                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                            {metrics.map(metric => (
                                                <div key={metric.label} className={`min-w-0 rounded-xl border px-2.5 py-2 ${metric.isSelected ? 'border-primary/40 bg-primary/5' : 'border-border/60 bg-background/70'}`}>
                                                    <p className="truncate text-[10px] font-medium text-muted-foreground">{metric.label}</p>
                                                    <p className={`mt-1 truncate text-sm font-semibold tabular-nums ${metric.className}`}>
                                                        {metric.value}
                                                    </p>
                                                    {metric.caption && (
                                                        <p className="mt-0.5 truncate text-[9px] text-muted-foreground">{metric.caption}</p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-dashed pt-3">
                                            <span className="text-[10px] text-muted-foreground">Datos de mercado</span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 gap-1.5 border-primary/20 px-3 hover:border-primary/40 hover:bg-primary/5"
                                                aria-label={`Comprar ${asset.symbol}`}
                                                onClick={() => setBuyModalInfo({
                                                    isOpen: true,
                                                    ticker: asset.symbol,
                                                    price: asset.original.quote?.price ?? null,
                                                })}
                                            >
                                                <ShoppingCart className="h-3.5 w-3.5 text-primary" />
                                                Comprar
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>
            <AddTransactionModal
                isOpen={buyModalInfo.isOpen}
                onClose={() => setBuyModalInfo({ isOpen: false, ticker: null, price: null })}
                ticker={buyModalInfo.ticker}
                currentPrice={buyModalInfo.price}
            />
        </>
    );
});