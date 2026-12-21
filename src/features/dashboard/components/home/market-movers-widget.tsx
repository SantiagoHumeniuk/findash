import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CardContent } from '../../../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../components/ui/tabs';
import { fetchYahooMarketScreener, type YahooFinanceMarketMover } from '../../../../services/api/yahoo-finance-api';

type MoverList = 'day_gainers' | 'day_losers' | 'most_actives';

const MOVER_LISTS: { id: MoverList; label: string }[] = [
  { id: 'day_gainers', label: 'Mayores subas' },
  { id: 'day_losers', label: 'Mayores bajas' },
  { id: 'most_actives', label: 'Más operadas' },
];

function isLiquidMover(mover: YahooFinanceMarketMover): boolean {
  return mover.price >= 5 && mover.volume >= 100_000;
}

function formatPrice(value: number): string {
  return `US$ ${value.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
}

function formatVolume(value: number): string {
  return new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/**
 * Shows the market's strongest daily gainers, losers and most-traded equities.
 */
export function MarketMoversWidget() {
  const query = useQuery({
    queryKey: ['dashboard-market-movers'],
    queryFn: async () => {
      const [gainers, losers, actives] = await Promise.all(
        MOVER_LISTS.map(({ id }) => fetchYahooMarketScreener(id, 30)),
      );
      return {
        day_gainers: gainers.filter(isLiquidMover).slice(0, 10),
        day_losers: losers.filter(isLiquidMover).slice(0, 10),
        most_actives: actives.filter(isLiquidMover).slice(0, 10),
      };
    },
    staleTime: 2 * 60_000,
    refetchInterval: 3 * 60_000,
  });

  return (
    <CardContent>
      {query.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar los movimientos del mercado.</p>}
      {query.isLoading && <p className="text-sm text-muted-foreground">Buscando los activos con mayor movimiento…</p>}
      {!query.isLoading && !query.isError && (
        <Tabs defaultValue="day_gainers">
          <TabsList className="grid h-auto w-full grid-cols-3">
            {MOVER_LISTS.map(({ id, label }) => <TabsTrigger key={id} value={id} className="px-1 text-xs">{label}</TabsTrigger>)}
          </TabsList>
          {MOVER_LISTS.map(({ id }) => {
            const movers = query.data?.[id] ?? [];
            return (
              <TabsContent key={id} value={id} className="mt-3 space-y-2">
                {movers.length > 0 ? movers.map((mover, index) => {
                  const positive = mover.changePercent >= 0;
                  return (
                    <Link
                      key={mover.symbol}
                      to={`/asset/${encodeURIComponent(mover.symbol)}`}
                      className="flex items-center gap-3 rounded-lg border bg-background/60 px-3 py-2 transition-colors hover:border-primary/40"
                    >
                      <span className="w-5 text-xs text-muted-foreground">{index + 1}</span>
                      {id === 'most_actives'
                        ? <Activity className="size-4 shrink-0 text-primary" />
                        : positive
                          ? <ArrowUpRight className="size-4 shrink-0 text-emerald-500" />
                          : <ArrowDownRight className="size-4 shrink-0 text-rose-500" />}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{mover.symbol}</span>
                        <span className="block truncate text-xs text-muted-foreground">{mover.name}</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-medium tabular-nums">{formatPrice(mover.price)}</span>
                        <span className={`block text-xs tabular-nums ${positive ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {positive ? '+' : ''}{mover.changePercent.toFixed(2)}%
                          {id === 'most_actives' && <span className="ml-1 text-muted-foreground">· Vol. {formatVolume(mover.volume)}</span>}
                        </span>
                      </span>
                    </Link>
                  );
                }) : <p className="py-5 text-center text-sm text-muted-foreground">No hay activos que cumplan el filtro de liquidez en este momento.</p>}
              </TabsContent>
            );
          })}
        </Tabs>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Hasta 10 por lista; se filtran cotizaciones menores a US$ 5 y volumen diario menor a 100 mil.
      </p>
    </CardContent>
  );
}
