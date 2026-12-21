import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GripVertical, LayoutGrid, Newspaper, RefreshCw, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../../../components/ui/button';
import { Card, CardHeader, CardTitle } from '../../../../components/ui/card';
import { useAuth } from '../../../../hooks/use-auth';
import { useConfig } from '../../../../hooks/use-config';
import { fetchNewsByCategory } from '../../../../services/api/news-api';
import { fetchYahooMarketQuotes } from '../../../../services/api/yahoo-finance-api';
import { S_AND_P_500_LEADERS } from '../../../market-movers/services/market-movers-service';
import { DashboardWidgetContent } from './dashboard-widget-content';
import { useDashboardWidgetPreferences, WIDGETS, type WidgetId } from './use-dashboard-widget-preferences';

const SYMBOL_PATTERN = /^[A-Z0-9.^=-]{1,15}$/;

/**
 * Personalized dashboard cards with persistent layout and live market data.
 * Widgets can be added, removed, reordered by dragging, or moved with controls.
 */
export function DashboardWidgetsBoard() {
  const { user, profile } = useAuth();
  const config = useConfig();
  const { preferences, setPreferences, loaded } = useDashboardWidgetPreferences(profile?.id ?? user?.id);
  const [draggedWidget, setDraggedWidget] = useState<WidgetId | null>(null);

  const watchlist = useQuery({
    queryKey: ['dashboard-home-quotes', preferences.symbols],
    queryFn: () => fetchYahooMarketQuotes(preferences.symbols),
    enabled: loaded && preferences.order.includes('watchlist') && preferences.symbols.length > 0,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const popularQuotes = useQuery({
    queryKey: ['dashboard-home-popular-quotes'],
    queryFn: () => fetchYahooMarketQuotes([...S_AND_P_500_LEADERS]),
    enabled: loaded && preferences.order.some((widget) => widget === 'movers' || widget === 'market'),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const news = useQuery({
    queryKey: ['dashboard-home-news'],
    queryFn: () => fetchNewsByCategory('stock', config, 0, 4),
    enabled: loaded && preferences.order.includes('news'),
    staleTime: 15 * 60_000,
  });

  const popularMovers = useMemo(() => {
    const quotes = (popularQuotes.data?.quotes ?? []).filter((quote) => quote.changePercent.value !== null);
    return {
      gainers: [...quotes].sort((a, b) => (b.changePercent.value ?? 0) - (a.changePercent.value ?? 0)).slice(0, 5),
      losers: [...quotes].sort((a, b) => (a.changePercent.value ?? 0) - (b.changePercent.value ?? 0)).slice(0, 5),
    };
  }, [popularQuotes.data]);
  const breadth = useMemo(() => (popularQuotes.data?.quotes ?? []).reduce((result, quote) => {
    const change = quote.changePercent.value;
    if (change === null) result.unknown += 1;
    else if (change > 0) result.up += 1;
    else if (change < 0) result.down += 1;
    else result.flat += 1;
    return result;
  }, { up: 0, down: 0, flat: 0, unknown: 0 }), [popularQuotes.data]);

  const addSymbol = (rawSymbol: string): boolean => {
    const symbol = rawSymbol.trim().toUpperCase();
    if (!SYMBOL_PATTERN.test(symbol)) {
      toast.error('Ingresá un ticker válido.');
      return false;
    }
    if (preferences.symbols.includes(symbol)) {
      toast.info(`${symbol} ya está en tu lista.`);
      return false;
    }
    if (preferences.symbols.length >= 20) {
      toast.error('La lista admite hasta 20 tickers.');
      return false;
    }
    setPreferences((current) => ({ ...current, symbols: [...current.symbols, symbol] }));
    return true;
  };

  const moveWidget = (widget: WidgetId, direction: -1 | 1) => {
    setPreferences((current) => {
      const index = current.order.indexOf(widget);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.order.length) return current;
      const order = [...current.order];
      [order[index], order[target]] = [order[target], order[index]];
      return { ...current, order };
    });
  };

  const reorderWidget = (targetWidget: WidgetId) => {
    if (!draggedWidget || draggedWidget === targetWidget) return;
    setPreferences((current) => {
      const order = current.order.filter((widget) => widget !== draggedWidget);
      order.splice(order.indexOf(targetWidget), 0, draggedWidget);
      return { ...current, order };
    });
    setDraggedWidget(null);
  };

  return (
    <section className="space-y-4" aria-label="Widgets personalizables">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Tu mercado, a tu manera</h2>
          <p className="text-sm text-muted-foreground">Agregá, quitá y ordená tus carteles. La distribución se guarda en este dispositivo.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Agregar widget</span>
          <select
            aria-label="Agregar widget"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value=""
            onChange={(event) => {
              if (event.target.value) {
                const widget = event.target.value as WidgetId;
                setPreferences((current) => current.order.includes(widget)
                  ? current
                  : { ...current, order: [...current.order, widget] });
              }
            }}
          >
            <option value="">Agregar widget…</option>
            {WIDGETS.filter(({ id }) => !preferences.order.includes(id)).map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </select>
          <LayoutGrid className="size-4 text-muted-foreground" />
        </label>
      </div>

      {!loaded ? (
        <Card className="animate-pulse"><div className="py-10 text-center text-sm text-muted-foreground">Cargando tus widgets…</div></Card>
      ) : preferences.order.length === 0 ? (
        <Card className="border-dashed"><div className="py-10 text-center text-sm text-muted-foreground">No tenés widgets visibles. Agregá uno para armar tu inicio.</div></Card>
      ) : (
        <div className="grid auto-rows-min gap-4 md:grid-cols-2 xl:grid-cols-3">
          {preferences.order.map((widget, index) => {
            const title = WIDGETS.find((item) => item.id === widget)?.title ?? widget;
            const Icon = widget === 'news' ? Newspaper : widget === 'market' ? TrendingUp : LayoutGrid;
            return (
              <Card
                key={widget}
                draggable
                onDragStart={() => setDraggedWidget(widget)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => reorderWidget(widget)}
                onDragEnd={() => setDraggedWidget(null)}
                className={`min-w-0 overflow-hidden border-border/70 bg-card/85 transition-opacity ${draggedWidget === widget ? 'opacity-50' : ''}`}
              >
                <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
                  <GripVertical className="size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden="true" />
                  <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <CardTitle role="heading" aria-level={3} className="min-w-0 flex-1 text-base">{title}</CardTitle>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Mover ${title} hacia arriba`} disabled={index === 0} onClick={() => moveWidget(widget, -1)}><span aria-hidden="true">↑</span></Button>
                    <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Mover ${title} hacia abajo`} disabled={index === preferences.order.length - 1} onClick={() => moveWidget(widget, 1)}><span aria-hidden="true">↓</span></Button>
                    <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Quitar widget ${title}`} onClick={() => setPreferences((current) => ({ ...current, order: current.order.filter((item) => item !== widget) }))}><span aria-hidden="true">×</span></Button>
                  </div>
                </CardHeader>
                <DashboardWidgetContent
                  widget={widget}
                  symbols={preferences.symbols}
                  watchlist={watchlist.data}
                  watchlistLoading={watchlist.isLoading}
                  watchlistError={watchlist.isError}
                  popularLoading={popularQuotes.isLoading}
                  popularError={popularQuotes.isError}
                  movers={popularMovers}
                  breadth={breadth}
                  news={news.data}
                  newsLoading={news.isLoading}
                  newsError={news.isError}
                  onAddSymbol={addSymbol}
                  onRemoveSymbol={(symbol) => setPreferences((current) => ({ ...current, symbols: current.symbols.filter((item) => item !== symbol) }))}
                />
              </Card>
            );
          })}
        </div>
      )}
      {popularQuotes.isFetching && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><RefreshCw className="size-3 animate-spin" />Actualizando datos de mercado</span>}
      {breadth.unknown > 0 && preferences.order.includes('market') && <p className="text-xs text-muted-foreground">{breadth.unknown} activos no tienen variación disponible en este momento.</p>}
    </section>
  );
}
