import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, ExternalLink, Newspaper, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { useConfig } from '../../../hooks/use-config';
import { fetchYahooMarketQuotes } from '../../../services/api/yahoo-finance-api';
import { fetchNewsByCategory } from '../../../services/api/news-api';
import { S_AND_P_500_LEADERS } from '../../market-movers/services/market-movers-service';

const FEATURED_SYMBOLS = ['NVDA', 'AAPL', 'MSFT', 'AMZN', 'META'];

/**
 * Public market widgets with fresh quotes for widely followed large-cap stocks.
 * Every quote and mover links to the corresponding asset detail page.
 */
export const LandingWidgets: React.FC = () => {
  const config = useConfig();
  const quotes = useQuery({
    queryKey: ['landing-popular-market-quotes'],
    queryFn: () => fetchYahooMarketQuotes([...S_AND_P_500_LEADERS]),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const news = useQuery({
    queryKey: ['landing-financial-news'],
    queryFn: () => fetchNewsByCategory('stock', config, 0, 3),
    staleTime: 15 * 60_000,
  });

  const popularMovers = useMemo(() => {
    const data = (quotes.data?.quotes ?? []).filter((quote) => quote.changePercent.value !== null);
    return {
      gainers: [...data].sort((a, b) => (b.changePercent.value ?? 0) - (a.changePercent.value ?? 0)).slice(0, 4),
      losers: [...data].sort((a, b) => (a.changePercent.value ?? 0) - (b.changePercent.value ?? 0)).slice(0, 4),
    };
  }, [quotes.data]);
  const quoteRows = FEATURED_SYMBOLS.flatMap((symbol) => {
    const quote = quotes.data?.quotes.find((item) => item.symbol === symbol);
    return quote ? [{ symbol, quote }] : [];
  });

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8" aria-label="Widgets de mercado">
      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr_1.15fr]">
        <Card className="overflow-hidden border-border/70 bg-card/80">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="size-4 text-primary" />Acciones más seguidas</CardTitle>
            <p className="text-xs text-muted-foreground">Cotizaciones actualizadas cada minuto</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {quotes.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las cotizaciones.</p>}
            {quotes.isLoading && <p className="text-sm text-muted-foreground">Cargando cotizaciones…</p>}
            {!quotes.isLoading && !quotes.isError && quoteRows.length === 0 && <p className="text-sm text-muted-foreground">No hay cotizaciones disponibles por el momento.</p>}
            {quoteRows.map(({ symbol, quote }) => (
              <Link key={symbol} to={`/asset/${symbol}`} className="group flex items-center justify-between rounded-xl border bg-background/60 px-3 py-2.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/[0.04]">
                <span>
                  <span className="block font-semibold group-hover:text-primary">{symbol}</span>
                  <span className="block max-w-[130px] truncate text-[11px] text-muted-foreground">{quote.name ?? 'Ver activo'}</span>
                </span>
                <span className="text-right">
                  <span className="block text-sm font-bold tabular-nums">{quote.price.value === null ? '—' : `US$ ${quote.price.value.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}</span>
                  <span className={`block text-xs font-medium ${(quote.changePercent.value ?? 0) >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {quote.changePercent.value === null ? '—' : `${quote.changePercent.value > 0 ? '+' : ''}${quote.changePercent.value.toFixed(2)}%`}
                  </span>
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-border/70 bg-card/80">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Mayor movimiento</CardTitle>
            <p className="text-xs text-muted-foreground">Entre las 20 acciones líderes del S&amp;P 500</p>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            {[
              { label: 'Suben', items: popularMovers.gainers, icon: ArrowUpRight, tone: 'text-emerald-500' },
              { label: 'Bajan', items: popularMovers.losers, icon: ArrowDownRight, tone: 'text-rose-500' },
            ].map(({ label, items, icon: Icon, tone }) => (
              <div key={label} className="rounded-xl border bg-background/50 p-2.5">
                <p className={`mb-2 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide ${tone}`}><Icon className="size-3.5" />{label}</p>
                {quotes.isError && <p className="text-xs text-destructive">Sin datos</p>}
                {quotes.isLoading && <p className="text-xs text-muted-foreground">Cargando…</p>}
                <div className="space-y-1">
                  {items.map((quote) => (
                    <Link key={quote.symbol} to={`/asset/${quote.symbol}`} className="flex items-center justify-between gap-1 rounded px-1 py-1 text-xs transition-colors hover:bg-muted/70">
                      <span className="font-medium">{quote.symbol}</span>
                      <span className={`tabular-nums ${tone}`}>{(quote.changePercent.value ?? 0) > 0 ? '+' : ''}{(quote.changePercent.value ?? 0).toFixed(2)}%</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-border/70 bg-card/80">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Newspaper className="size-4 text-primary" />Noticias relevantes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {news.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las noticias.</p>}
            {news.isLoading && <p className="text-sm text-muted-foreground">Cargando noticias…</p>}
            {(news.data ?? []).slice(0, 3).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-xl border bg-background/60 p-3 transition-colors hover:border-primary/40"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Badge variant="outline" className="max-w-[120px] truncate text-[10px]">{item.source}</Badge>
                  <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
                </div>
                <p className="line-clamp-2 text-sm font-medium leading-5 group-hover:text-primary">{item.title}</p>
              </a>
            ))}
            {!news.isLoading && !news.isError && (news.data?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">No hay noticias disponibles.</p>}
          </CardContent>
        </Card>
      </div>
    </section>
  );
};
