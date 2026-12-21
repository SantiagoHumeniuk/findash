// src/features/dashboard/components/analysis/radar-comparison.tsx

import * as React from "react"
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "../../../../components/charts/lazy-recharts"
import { AssetData } from "../../../../types/dashboard"
import { indicatorConfig } from "../../../../utils/financial"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../components/ui/card"
import { ChartContainer, ChartTooltip } from "../../../../components/ui/chart"
import { Checkbox } from "../../../../components/ui/checkbox"
import { Button } from "../../../../components/ui/button"
import { Zap } from "lucide-react"

// --- Props del Componente ---
interface RadarComparisonProps {
    assets: AssetData[];
}

// --- CONFIGURACIÓN PARA EL GRÁFICO RADAR ---
// Las claves deben coincidir con las definidas en indicatorConfig
const radarKeys = ['valuation', 'profitability', 'growth', 'health', 'momentum'] as const;
const radarMetricLabels: Record<(typeof radarKeys)[number], string> = {
    valuation: 'Valuación',
    profitability: 'Rentabilidad',
    growth: 'Crecimiento',
    health: 'Solvencia',
    momentum: 'Sentimiento',
};

// --- Helper: Resolver valor desde la estructura de AssetData ---
const resolveValue = (asset: AssetData, key: string): number | null => {
    const config = indicatorConfig[key];
    if (!config) return null;

    let value: number | null = null;

    // Buscar en las fuentes de datos disponibles
    const sources = [asset.keyMetrics, asset.profile, asset.quote];

    for (const field of config.apiFields) {
        for (const source of sources) {
            if (source && typeof source === 'object' && field in source) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const val = (source as any)[field];
                if (
                    typeof val === 'number' &&
                    Number.isFinite(val) &&
                    ((key !== 'PER' && key !== 'evToEbitda') || val > 0)
                ) {
                    value = val;
                    break;
                }
            }
        }
        if (value !== null) break;
    }

    // Si no se encuentra, intentar calcular (fallback)
    if (value === null && config.compute) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rawContext: any = {
            ...(asset.profile as any), // eslint-disable-line @typescript-eslint/no-explicit-any
            ...(asset.quote as any), // eslint-disable-line @typescript-eslint/no-explicit-any
            ...(asset.keyMetrics as any), // eslint-disable-line @typescript-eslint/no-explicit-any
        };
        const computed = config.compute(rawContext);
        if (computed !== null && Number.isFinite(computed)) value = computed;
    }

    return value;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const normalizeLowerBetter = (value: number, min: number, max: number) =>
    clamp01(1 - (value - min) / (max - min));
const normalizeHigherBetter = (value: number, min: number, max: number) =>
    clamp01((value - min) / (max - min));

interface CategoryResult { score: number | null; raw: string }

const resolveCategory = (asset: AssetData, category: (typeof radarKeys)[number]): CategoryResult => {
    if (category === 'valuation') {
        const values = [resolveValue(asset, 'PER'), resolveValue(asset, 'evToEbitda')].filter((value): value is number =>
            value !== null && Number.isFinite(value) && value > 0
        );
        if (values.length === 0) return { score: null, raw: 'Sin dato' };
        const scores = values.map(value => normalizeLowerBetter(value, 5, 40));
        const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;
        return { score: Math.round(score * 100), raw: values.map(value => `${value.toFixed(2)}x`).join(' · ') };
    }
    if (category === 'profitability') {
        const roe = resolveValue(asset, 'roic');
        const operating = resolveValue(asset, 'operatingMargin');
        const values = [roe, operating].filter((value): value is number => value !== null && Number.isFinite(value));
        if (values.length === 0) return { score: null, raw: 'Sin dato' };
        const average = values.reduce((sum, value) => sum + value, 0) / values.length;
        return {
            score: Math.round(normalizeHigherBetter(average, 0, 0.3) * 100),
            raw: values.map(value => `${(value * 100).toFixed(1)}%`).join(' · '),
        };
    }
    if (category === 'growth') {
        const forward = asset.quote?.forwardEPS;
        const trailing = asset.quote?.trailingEPS;
        if (!Number.isFinite(forward) || !Number.isFinite(trailing) || !forward || !trailing || trailing <= 0) {
            return { score: null, raw: 'Sin dato' };
        }
        const growth = (forward / trailing - 1);
        return { score: Math.round(normalizeHigherBetter(growth, -0.2, 0.3) * 100), raw: `${(growth * 100).toFixed(1)}%` };
    }
    if (category === 'health') {
        const debt = resolveValue(asset, 'netDebtToEBITDA');
        const current = resolveValue(asset, 'currentRatio');
        const scores: number[] = [];
        if (debt !== null) scores.push(normalizeLowerBetter(debt, 0, 5));
        if (current !== null) scores.push(normalizeHigherBetter(current, 0.5, 2));
        if (scores.length === 0) return { score: null, raw: 'Sin dato' };
        const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;
        const raw = [
            debt !== null ? `Deuda/EBITDA ${debt.toFixed(2)}x` : null,
            current !== null ? `Liquidez ${current.toFixed(2)}x` : null,
        ].filter(Boolean).join(' · ');
        return { score: Math.round(score * 100), raw };
    }
    const target = asset.priceTargetConsensus?.targetConsensus;
    const price = asset.quote?.price;
    const ma50 = asset.quote?.priceAvg50;
    const ma200 = asset.quote?.priceAvg200;
    const scores: number[] = [];
    if (target > 0 && price > 0) scores.push(normalizeHigherBetter((target / price - 1), -0.2, 0.25));
    if (ma50 > 0 && price > 0) scores.push(normalizeHigherBetter(price / ma50 - 1, -0.1, 0.15));
    if (ma200 > 0 && price > 0) scores.push(normalizeHigherBetter(price / ma200 - 1, -0.15, 0.20));
    if (scores.length === 0) return { score: null, raw: 'Sin dato' };
    const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;
    return { score: Math.round(score * 100), raw: `${scores.length} señal(es) de momentum` };
};

const countAvailableMetrics = (asset: AssetData) =>
    radarKeys.filter(key => resolveCategory(asset, key).score !== null).length;

// --- Componente Principal ---
export const RadarComparison = React.memo(function RadarComparison({ assets }: RadarComparisonProps) {
    // An asset needs at least three resolvable axes to draw a meaningful shape.
    const hasRadarCoverage = (asset: AssetData) =>
        countAvailableMetrics(asset) >= 3;
    const fallbackAssets = React.useMemo(
        () => assets.filter(asset => !hasRadarCoverage(asset)),
        [assets]
    );
    const chartAssets = React.useMemo(
        () => assets.filter(hasRadarCoverage).slice(0, 4),
        [assets]
    );

    // Estado de visibilidad por activo
    const [visibleAssets, setVisibleAssets] = React.useState<Record<string, boolean>>(() =>
        Object.fromEntries(chartAssets.map(a => [a.profile.symbol, true]))
    );

    // Sincroniza el mapa de visibilidad cuando cambian los assets
    React.useEffect(() => {
        setVisibleAssets(prev => {
            const next = { ...prev } as Record<string, boolean>;
            chartAssets.forEach(a => {
                next[a.profile.symbol] ??= true;
            });
            Object.keys(next).forEach(k => {
                if (!chartAssets.some(a => a.profile.symbol === k)) delete next[k];
            });
            return next;
        });
    }, [chartAssets]);

    function toggleAsset(symbol: string) {
        setVisibleAssets(prev => ({ ...prev, [symbol]: !prev[symbol] }));
    }

    const chartData = React.useMemo(() => {
        return radarKeys.map(key => {
            const label = radarMetricLabels[key] || indicatorConfig[key]?.label || key;
            const metricData: { metric: string, [ticker: string]: number | string | null } = {
                metric: label,
            };

            chartAssets.forEach(asset => {
                const category = resolveCategory(asset, key);
                const symbol = asset.profile.symbol;
                metricData[symbol] = category.score;
                metricData[`${symbol}_original`] = category.raw;
            });

            return metricData;
        });
    }, [chartAssets]);

    type ChartConfig = Record<string, { label: string }>;
    const chartConfig: ChartConfig = React.useMemo(() => {
        const config: ChartConfig = {};
        chartAssets.forEach(asset => {
            config[asset.profile.symbol] = { label: asset.profile.symbol };
        });
        return config;
    }, [chartAssets]);
    const hasVisibleAssets = chartAssets.some(asset => visibleAssets[asset.profile.symbol] ?? true);

    if (chartAssets.length === 0) {
        return (
            <Card className="flex items-center justify-center h-64 sm:h-96">
                <div className="text-center text-muted-foreground px-4">
                    <p className="font-semibold text-sm sm:text-base">
                        {fallbackAssets.length > 0 ? 'No hay métricas suficientes para generar el radar' : 'Sin activos para comparar'}
                    </p>
                    <p className="text-xs sm:text-sm">
                        {fallbackAssets.length > 0
                            ? `Se requieren al menos 3 de las 5 dimensiones del radar. Sin cobertura suficiente: ${fallbackAssets.map(asset => asset.profile.symbol).join(', ')}.`
                            : 'Agregá al menos un activo para ver el gráfico radar.'}
                    </p>
                </div>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="space-y-2 sm:space-y-3 p-4 sm:p-6">
                <div className="flex items-center gap-2 sm:gap-3">
                    <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                    <div>
                        <CardTitle className="text-lg sm:text-xl">Perfiles por activo</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">
                            Cinco dimensiones normalizadas de 0 a 100. Más cercano a 100 indica mejor desempeño. Los activos se muestran hasta un máximo de 4.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">
                <div className="w-full flex gap-1.5 sm:gap-2 overflow-x-auto pb-2 mb-4">
                    {chartAssets.map((asset, index) => {
                        const symbol = asset.profile.symbol;
                        const color = `var(--chart-${(index % 12) + 1})`;
                        return (
                            <label key={symbol} className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 rounded-md border bg-muted/30 whitespace-nowrap h-8 sm:h-10 cursor-pointer hover:bg-muted/50 transition-colors">
                                <Checkbox
                                    checked={visibleAssets[symbol] ?? true}
                                    onCheckedChange={() => toggleAsset(symbol)}
                                    className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                                />
                                <span className="flex items-center gap-1.5 sm:gap-2">
                                    <span style={{ width: 8, height: 8, background: color, display: 'inline-block', borderRadius: 2 }} className="sm:w-[10px] sm:h-[10px]" />
                                    <span className="text-xs sm:text-sm font-medium">
                                        {symbol} <span className="text-muted-foreground">({countAvailableMetrics(asset)}/5)</span>
                                    </span>
                                </span>
                            </label>
                        );
                    })}
                </div>
                {!hasVisibleAssets ? (
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 text-center">
                        <p className="text-sm text-muted-foreground">Ocultaste todos los activos del radar.</p>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setVisibleAssets(Object.fromEntries(chartAssets.map(asset => [asset.profile.symbol, true])))}
                        >
                            Mostrar todos los activos
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                        {chartAssets.map((asset, index) => {
                            const symbol = asset.profile.symbol;
                            if (visibleAssets[symbol] === false) return null;
                            const color = `var(--chart-${(index % 12) + 1})`;

                            return (
                                <Card key={symbol} className="min-w-0 overflow-hidden">
                                    <CardHeader className="p-4 pb-0">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <CardTitle className="text-base">{symbol}</CardTitle>
                                                <CardDescription className="mt-1 truncate text-xs">
                                                    {asset.profile.companyName || 'Nombre de empresa no disponible'}
                                                </CardDescription>
                                            </div>
                                            <span className="shrink-0 rounded-full border bg-muted/40 px-2 py-1 text-[10px] font-medium text-muted-foreground">
                                                {countAvailableMetrics(asset)}/5 dimensiones
                                            </span>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-2 sm:p-3">
                                        <ChartContainer config={chartConfig} className="h-[250px] w-full">
                                            <RadarChart data={chartData} outerRadius="62%">
                                                <PolarGrid />
                                                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 9 }} />
                                                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                                                <ChartTooltip
                                                    content={({ payload, label }: { payload?: unknown[]; label?: React.ReactNode }) => {
                                                        interface RadarTooltipItem {
                                                            payload?: Record<string, unknown>;
                                                        }
                                                        const item = payload?.[0] as RadarTooltipItem | undefined;
                                                        if (!item) return null;
                                                        const original = item.payload?.[`${symbol}_original`];
                                                        const score = item.payload?.[symbol];

                                                        return (
                                                            <Card className="border-none bg-background/95 p-2 shadow-lg backdrop-blur-sm">
                                                                <CardHeader className="p-1 pb-2">
                                                                    <span className="text-xs text-muted-foreground">{symbol}</span>
                                                                    <span className="font-semibold">{label}</span>
                                                                </CardHeader>
                                                                <CardContent className="p-1 text-sm">
                                                                    <p className="font-bold">{typeof score === 'number' ? `Score ${score}/100` : 'Sin dato'}</p>
                                                                    <p className="mt-1 text-xs text-muted-foreground">{typeof original === 'string' ? original : 'Sin dato'}</p>
                                                                </CardContent>
                                                            </Card>
                                                        );
                                                    }}
                                                />
                                                <Radar
                                                    name={symbol}
                                                    dataKey={symbol}
                                                    stroke={color}
                                                    fill={color}
                                                    fillOpacity={0.18}
                                                />
                                            </RadarChart>
                                        </ChartContainer>
                                        <div className="grid grid-cols-2 gap-2 px-2 pb-2">
                                            {chartData.map(metric => {
                                                const rawValue = metric[`${symbol}_original`];
                                                return (
                                                    <div key={metric.metric} className="flex min-w-0 items-center justify-between gap-2 rounded-md bg-muted/40 px-2 py-1.5">
                                                        <span className="truncate text-[10px] text-muted-foreground">{metric.metric}</span>
                                                        <span className="shrink-0 text-[10px] font-semibold tabular-nums">
                                                            {typeof rawValue === 'string' ? rawValue : 'Sin dato'}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
                <p className="mt-3 text-xs text-muted-foreground">
                    Cada eje se normaliza de 0 a 100 y mayor puntuación siempre significa mejor desempeño. Los valores originales aparecen debajo del gráfico; los ejes faltantes se excluyen y no se convierten en cero.
                    {fallbackAssets.length > 0 && ` Omitidos por cobertura insuficiente: ${fallbackAssets.map(asset => asset.profile.symbol).join(', ')}.`}
                </p>
            </CardContent>
        </Card>
    );
});