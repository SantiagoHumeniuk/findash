import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { fetchYahooMarketQuotes } from '../../../../services/api/yahoo-finance-api';

const MARKET_INDICES = [
  { symbol: '^GSPC', label: 'S&P 500' },
  { symbol: '^IXIC', label: 'Nasdaq Composite' },
  { symbol: '^DJI', label: 'Dow Jones' },
  { symbol: '^MERV', label: 'S&P Merval' },
];

function formatPrice(value: number | null): string {
  return value === null ? '—' : value.toLocaleString('es-AR', { maximumFractionDigits: 2 });
}

/**
 * Displays daily performance for the main US and Argentine stock indices.
 */
export function MarketIndicesWidget() {
  const query = useQuery({
    queryKey: ['dashboard-market-indices'],
    queryFn: () => fetchYahooMarketQuotes(MARKET_INDICES.map(({ symbol }) => symbol)),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const quotesBySymbol = new Map((query.data?.quotes ?? []).map((quote) => [quote.symbol, quote]));

  return (
    <CardContent className="space-y-3">
      {query.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar los principales índices.</p>}
      {query.isLoading && <p className="text-sm text-muted-foreground">Actualizando índices…</p>}
      {!query.isLoading && !query.isError && (
        <div className="grid gap-2 sm:grid-cols-2">
          {MARKET_INDICES.map(({ symbol, label }) => {
            const quote = quotesBySymbol.get(symbol);
            const change = quote?.changePercent.value;
            const positive = (change ?? 0) >= 0;
            return (
              <div key={symbol} className="flex items-center gap-3 rounded-lg border bg-background/60 p-3">
                <BarChart3 className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{label}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">{formatPrice(quote?.price.value ?? null)}</span>
                </span>
                {change === null || change === undefined ? (
                  <span className="text-xs text-muted-foreground">—</span>
                ) : (
                  <span className={`flex items-center gap-0.5 text-sm font-semibold tabular-nums ${positive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {positive ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                    {positive ? '+' : ''}{change.toFixed(2)}%
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
      <Button asChild variant="outline" className="w-full"><Link to="/market-map">Abrir mapa de mercado</Link></Button>
      <p className="text-xs text-muted-foreground">Variación diaria; las cotizaciones pueden tener demora según la plaza.</p>
    </CardContent>
  );
}
