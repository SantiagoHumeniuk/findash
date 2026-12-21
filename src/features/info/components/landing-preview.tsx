import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, Radar } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { fetchYahooMarketQuotes, type YahooFinanceQuote } from '../../../services/api/yahoo-finance-api';

const DEMO_SYMBOLS = ['NVDA', 'AMD', 'AVGO'] as const;
const DEMO_COLORS = ['#818cf8', '#22d3ee', '#fbbf24'];
const RADAR_AXES = [
  { key: 'day', label: 'Cambio diario', raw: (quote: YahooFinanceQuote) => quote.changePercent.value, score: (value: number) => clamp((value + 5) / 10 * 100) },
  { key: 'dayRange', label: 'Rango del día', raw: (quote: YahooFinanceQuote) => {
    const price = quote.price.value;
    const low = quote.dayLow.value;
    const high = quote.dayHigh.value;
    return price !== null && low !== null && high !== null && high > low ? (price - low) / (high - low) * 100 : null;
  }, score: (value: number) => clamp(value) },
  { key: 'yearRange', label: 'Rango 52 sem.', raw: (quote: YahooFinanceQuote) => {
    const price = quote.price.value;
    const low = quote.yearLow.value;
    const high = quote.yearHigh.value;
    return price !== null && low !== null && high !== null && high > low ? (price - low) / (high - low) * 100 : null;
  }, score: (value: number) => clamp(value) },
  { key: 'avg50', label: 'Vs. media 50d', raw: (quote: YahooFinanceQuote) => {
    const price = quote.price.value;
    const average = quote.priceAvg50.value;
    return price !== null && average !== null && average > 0 ? (price / average - 1) * 100 : null;
  }, score: (value: number) => clamp((value + 20) / 40 * 100) },
  { key: 'avg200', label: 'Vs. media 200d', raw: (quote: YahooFinanceQuote) => {
    const price = quote.price.value;
    const average = quote.priceAvg200.value;
    return price !== null && average !== null && average > 0 ? (price / average - 1) * 100 : null;
  }, score: (value: number) => clamp((value + 40) / 80 * 100) },
] as const;

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function formatMetric(axisKey: string, value: number): string {
  if (axisKey === 'dayRange' || axisKey === 'yearRange') return `${value.toFixed(1)}% del rango`;
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function getPoint(index: number, score: number, centerX: number, centerY: number, radius: number, total: number) {
  const angle = -Math.PI / 2 + (Math.PI * 2 * index) / total;
  const distance = radius * score / 100;
  return { x: centerX + Math.cos(angle) * distance, y: centerY + Math.sin(angle) * distance };
}

/**
 * Live, interactive public radar preview using current quote and fundamentals snapshots.
 * The scores only normalize reported metrics for chart display; they are not ratings.
 */
export function LandingPreview() {
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>([...DEMO_SYMBOLS]);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['landing-radar-quotes', DEMO_SYMBOLS],
    queryFn: () => fetchYahooMarketQuotes([...DEMO_SYMBOLS]),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });

  const quotes = useMemo(
    () => selectedSymbols.flatMap((symbol) => {
      const quote = data?.quotes.find((item) => item.symbol === symbol);
      return quote ? [{ symbol, quote }] : [];
    }),
    [data?.quotes, selectedSymbols],
  );
  const visibleAxes = useMemo(
    () => RADAR_AXES.filter((axis) => quotes.length > 0 && quotes.every(({ quote }) => {
      const value = axis.raw(quote);
      return value !== null && Number.isFinite(value);
    })),
    [quotes],
  );
  const chartData = useMemo(() => visibleAxes.map((axis) => ({
    ...axis,
    values: quotes.map(({ quote }) => {
      const rawValue = axis.raw(quote);
      return rawValue === null ? null : { rawValue, score: axis.score(rawValue) };
    }),
  })), [quotes, visibleAxes]);

  const toggleSymbol = (symbol: string) => {
    setSelectedSymbols((current) => current.includes(symbol)
      ? current.length > 1 ? current.filter((item) => item !== symbol) : current
      : [...current, symbol]);
  };

  const centerX = 180;
  const centerY = 138;
  const radius = 84;
  const labelRadius = 117;

  return (
    <Card id="demo-en-vivo" className="relative overflow-hidden border-cyan-400/20 bg-slate-950/95 text-white shadow-2xl shadow-cyan-950/30">
      <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-indigo-500/10 blur-3xl" />
      <CardHeader className="relative flex flex-row items-start justify-between gap-3 pb-2">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-cyan-300"><Radar className="size-4" />Demo con datos de mercado</div>
          <CardTitle className="text-xl text-white">Compará y elegí qué analizar</CardTitle>
          <p className="mt-1 text-sm text-slate-400">Elegí entre tres empresas conocidas y compará sus cotizaciones.</p>
        </div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">Datos actuales</span>
      </CardHeader>
      <CardContent className="relative">
        <div className="mb-3 grid grid-cols-3 gap-2">
          {DEMO_SYMBOLS.map((symbol, index) => {
            const quote = data?.quotes.find((item) => item.symbol === symbol);
            const selected = selectedSymbols.includes(symbol);
            return (
              <button
                key={symbol}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleSymbol(symbol)}
                className={`rounded-xl border p-2.5 text-left transition-all hover:-translate-y-0.5 ${selected ? 'border-white/30 bg-white/10' : 'border-white/10 bg-white/[0.03] opacity-70 hover:opacity-100'}`}
              >
                <span className="flex items-center justify-between gap-1">
                  <span className="font-semibold" style={{ color: DEMO_COLORS[index] }}>{symbol}</span>
                  <span className={`text-xs ${(quote?.changePercent.value ?? 0) >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {quote?.changePercent.value == null ? '—' : `${quote.changePercent.value > 0 ? '+' : ''}${quote.changePercent.value.toFixed(2)}%`}
                  </span>
                </span>
                <span className="mt-1 block text-xs text-slate-400">{quote?.price.value == null ? 'Cargando precio' : `US$ ${quote.price.value.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}</span>
              </button>
            );
          })}
        </div>

        <div className="min-h-[270px] rounded-xl border border-white/10 bg-slate-900/80 p-2">
          {isLoading ? (
            <div className="flex min-h-[250px] items-center justify-center gap-2 text-sm text-slate-400"><Loader2 className="size-4 animate-spin" />Cargando indicadores reales…</div>
          ) : isError ? (
            <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm text-slate-300">No se pudieron cargar los datos del radar.</p>
              <Button variant="outline" size="sm" onClick={() => void refetch()} className="border-white/20 bg-white/5 text-white hover:bg-white/10">Reintentar</Button>
            </div>
          ) : chartData.length < 3 ? (
            <div className="flex min-h-[250px] flex-col items-center justify-center gap-2 text-center">
              <p className="text-sm text-slate-300">Aún no hay suficientes métricas comunes para trazar el radar.</p>
              <p className="text-xs text-slate-500">Las métricas ausentes no se estiman ni se muestran como cero.</p>
            </div>
          ) : (
            <svg viewBox="0 0 360 276" role="img" aria-label={`Radar de métricas reales para ${quotes.map(({ symbol }) => symbol).join(', ')}`} className="mx-auto h-[270px] w-full max-w-[410px]">
              {[25, 50, 75, 100].map((level) => {
                const points = chartData.map((_, index) => {
                  const point = getPoint(index, level, centerX, centerY, radius, chartData.length);
                  return `${point.x},${point.y}`;
                }).join(' ');
                return <polygon key={level} points={points} fill="none" stroke="#334155" strokeWidth="1" />;
              })}
              {chartData.map((axis, index) => {
                const outer = getPoint(index, 100, centerX, centerY, radius, chartData.length);
                const label = getPoint(index, 100, centerX, centerY, labelRadius, chartData.length);
                return (
                  <g key={axis.key}>
                    <line x1={centerX} y1={centerY} x2={outer.x} y2={outer.y} stroke="#475569" strokeWidth="1" />
                    <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" fill="#cbd5e1" fontSize="10">{axis.label}</text>
                  </g>
                );
              })}
              {quotes.map(({ symbol }, quoteIndex) => {
                const symbolIndex = DEMO_SYMBOLS.indexOf(symbol as (typeof DEMO_SYMBOLS)[number]);
                const points = chartData.flatMap((axis, axisIndex) => {
                  const value = axis.values[quoteIndex];
                  if (!value) return [];
                  const point = getPoint(axisIndex, value.score, centerX, centerY, radius, chartData.length);
                  return [{ ...point, axis, rawValue: value.rawValue }];
                });
                const path = points.length > 2
                  ? `${points.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x},${y}`).join(' ')} Z`
                  : '';
                return (
                  <g key={symbol}>
                    {path && <path d={path} fill={DEMO_COLORS[symbolIndex]} fillOpacity="0.13" stroke={DEMO_COLORS[symbolIndex]} strokeWidth="2" />}
                    {points.map(({ x, y, axis, rawValue }) => (
                      <circle key={axis.key} cx={x} cy={y} r="3" fill={DEMO_COLORS[symbolIndex]}>
                        <title>{`${symbol} · ${axis.label}: ${formatMetric(axis.key, rawValue)}`}</title>
                      </circle>
                    ))}
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3 text-xs text-slate-300">
            {quotes.map(({ symbol }) => <span key={symbol} className="flex items-center gap-1.5"><i className="size-2 rounded-full" style={{ backgroundColor: DEMO_COLORS[DEMO_SYMBOLS.indexOf(symbol as (typeof DEMO_SYMBOLS)[number])] }} />{symbol}</span>)}
          </div>
          <Button asChild size="sm" className="gap-2">
            <Link to={quotes[0] ? `/asset/${quotes[0].symbol}` : '/login'}>Ver análisis{quotes[0] ? ` de ${quotes[0].symbol}` : ''}<ArrowRight className="size-4" /></Link>
          </Button>
        </div>
        <p className="mt-2 text-[11px] leading-5 text-slate-500">El radar usa cambio diario, rangos de precio y distancia frente a medias móviles para normalizar cotizaciones reales. Las cotizaciones pueden tener demora según la plaza. No es una recomendación de compra ni envía órdenes.</p>
      </CardContent>
    </Card>
  );
}
