import { useState, type FormEvent } from 'react';
import { ArrowDownRight, ArrowUpRight, Newspaper, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../../components/ui/badge';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { Input } from '../../../../components/ui/input';
import { fetchNewsByCategory } from '../../../../services/api/news-api';
import type { YahooFinanceQuote, YahooFinanceResponse } from '../../../../services/api/yahoo-finance-api';
import type { WidgetId } from './use-dashboard-widget-preferences';

type NewsItems = Awaited<ReturnType<typeof fetchNewsByCategory>>;
interface MarketMovers {
  gainers: YahooFinanceQuote[];
  losers: YahooFinanceQuote[];
}
interface MarketBreadth {
  up: number;
  down: number;
  flat: number;
  unknown: number;
}

interface DashboardWidgetContentProps {
  widget: WidgetId;
  symbols: string[];
  watchlist?: YahooFinanceResponse;
  watchlistLoading: boolean;
  watchlistError: boolean;
  popularLoading: boolean;
  popularError: boolean;
  movers: MarketMovers;
  breadth: MarketBreadth;
  news?: NewsItems;
  newsLoading: boolean;
  newsError: boolean;
  onAddSymbol: (symbol: string) => boolean;
  onRemoveSymbol: (symbol: string) => void;
}

function formatPrice(value: number | null): string {
  return value === null ? '—' : `US$ ${value.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
}

/**
 * Renders the data and controls inside one dashboard home widget.
 */
export function DashboardWidgetContent(props: DashboardWidgetContentProps) {
  const [newSymbol, setNewSymbol] = useState('');
  const addSymbol = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (props.onAddSymbol(newSymbol)) setNewSymbol('');
  };

  if (props.widget === 'watchlist') {
    const quoteRows = props.symbols.flatMap((symbol) => {
      const quote = props.watchlist?.quotes.find((item) => item.symbol === symbol);
      return quote ? [{ symbol, quote }] : [];
    });
    return (
      <CardContent className="space-y-2">
        <form onSubmit={addSymbol} className="flex gap-2">
          <Input aria-label="Agregar ticker a mis activos" placeholder="Ej.: GGAL" value={newSymbol} onChange={(event) => setNewSymbol(event.target.value)} />
          <Button type="submit" size="icon" variant="outline" aria-label="Agregar ticker"><Plus className="size-4" /></Button>
        </form>
        {props.watchlistError && <p role="alert" className="text-sm text-destructive">No se pudieron actualizar tus cotizaciones. Probá de nuevo más tarde.</p>}
        {props.watchlistLoading && <p className="text-sm text-muted-foreground">Cargando cotizaciones…</p>}
        {!props.watchlistLoading && !props.watchlistError && quoteRows.length === 0 && <p className="text-sm text-muted-foreground">Agregá un ticker para empezar tu lista.</p>}
        {quoteRows.map(({ symbol, quote }) => (
          <div key={symbol} className="flex items-center justify-between gap-3 rounded-lg border bg-background/60 px-3 py-2">
            <Link to={`/asset/${symbol}`} className="font-semibold hover:text-primary">{symbol}</Link>
            <div className="ml-auto text-right">
              <p className="text-sm font-bold tabular-nums">{formatPrice(quote.price.value)}</p>
              <p className={`text-xs font-medium ${(quote.changePercent.value ?? 0) >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {quote.changePercent.value === null ? '—' : `${quote.changePercent.value > 0 ? '+' : ''}${quote.changePercent.value.toFixed(2)}%`}
              </p>
            </div>
            <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Quitar ${symbol}`} onClick={() => props.onRemoveSymbol(symbol)}><Trash2 className="size-4" /></Button>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">Cotizaciones de mercado; pueden tener demoras según la plaza.</p>
      </CardContent>
    );
  }

  if (props.widget === 'movers') {
    return (
      <CardContent>
        {props.popularError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar los movimientos.</p>}
        {props.popularLoading && <p className="text-sm text-muted-foreground">Actualizando movimientos…</p>}
        {!props.popularLoading && !props.popularError && (
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Suben', items: props.movers.gainers, icon: ArrowUpRight, tone: 'text-emerald-500' },
              { label: 'Bajan', items: props.movers.losers, icon: ArrowDownRight, tone: 'text-rose-500' },
            ].map(({ label, items, icon: Icon, tone }) => (
              <div key={label}>
                <p className={`mb-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide ${tone}`}><Icon className="size-3.5" />{label}</p>
                <div className="space-y-2">
                  {items.map((quote) => (
                    <Link key={quote.symbol} to={`/asset/${quote.symbol}`} className="flex justify-between gap-2 rounded px-1 text-sm hover:bg-muted/60">
                      <span className="font-medium">{quote.symbol}</span>
                      <span className={tone}>{(quote.changePercent.value ?? 0) > 0 ? '+' : ''}{(quote.changePercent.value ?? 0).toFixed(2)}%</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Movimientos de las 20 principales acciones del S&amp;P 500.</p>
      </CardContent>
    );
  }

  if (props.widget === 'news') {
    return (
      <CardContent className="space-y-2">
        {props.newsError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las noticias.</p>}
        {props.newsLoading && <p className="text-sm text-muted-foreground">Buscando noticias…</p>}
        {(props.news ?? []).map((item) => (
          <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border bg-background/60 p-3 transition-colors hover:border-primary/40">
            <div className="mb-1 flex items-center justify-between gap-2"><Badge variant="outline" className="max-w-[150px] truncate text-[10px]">{item.source}</Badge><Newspaper className="size-3.5 text-muted-foreground" /></div>
            <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
          </a>
        ))}
        {!props.newsLoading && !props.newsError && (props.news?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">No hay noticias disponibles por el momento.</p>}
      </CardContent>
    );
  }

  return (
    <CardContent className="space-y-4">
      {props.popularError && <p role="alert" className="text-sm text-destructive">No se pudo consultar la amplitud del mercado.</p>}
      {props.popularLoading && <p className="text-sm text-muted-foreground">Actualizando el mercado…</p>}
      {!props.popularLoading && !props.popularError && (
        <>
          <div className="flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${props.breadth.up} suben, ${props.breadth.down} bajan, ${props.breadth.flat} sin cambios`}>
            <span className="bg-emerald-500 transition-all" style={{ width: `${props.breadth.up / Math.max(1, props.breadth.up + props.breadth.down + props.breadth.flat) * 100}%` }} />
            <span className="bg-slate-400 transition-all" style={{ width: `${props.breadth.flat / Math.max(1, props.breadth.up + props.breadth.down + props.breadth.flat) * 100}%` }} />
            <span className="bg-rose-500 transition-all" style={{ width: `${props.breadth.down / Math.max(1, props.breadth.up + props.breadth.down + props.breadth.flat) * 100}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg bg-emerald-500/10 p-3"><p className="text-xl font-bold text-emerald-500">{props.breadth.up}</p><p className="text-xs text-muted-foreground">Suben</p></div>
            <div className="rounded-lg bg-muted p-3"><p className="text-xl font-bold">{props.breadth.flat}</p><p className="text-xs text-muted-foreground">Sin cambio</p></div>
            <div className="rounded-lg bg-rose-500/10 p-3"><p className="text-xl font-bold text-rose-500">{props.breadth.down}</p><p className="text-xs text-muted-foreground">Bajan</p></div>
          </div>
          <Button asChild variant="outline" className="w-full"><Link to="/market-map">Explorar el mapa de mercado</Link></Button>
        </>
      )}
    </CardContent>
  );
}
