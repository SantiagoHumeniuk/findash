import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, ExternalLink, Newspaper } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { useConfig } from '../../../hooks/use-config';
import { fetchYahooMarketQuotes } from '../../../services/api/yahoo-finance-api';
import { fetchGainers, fetchLosers } from '../../market-movers/services/market-movers-service';
import { fetchNewsByCategory } from '../../../services/api/news-api';

const WATCHED_SYMBOLS = ['NVDA', 'AAPL', 'MELI', 'SPY'];

/**
 * Live market widgets for the public landing page.
 *
 * Uses existing Yahoo-backed Edge Functions and never exposes private API keys.
 */
export const LandingWidgets: React.FC = () => {
  const config = useConfig();
  const quotes = useQuery({
    queryKey: ['landing-watched-quotes', WATCHED_SYMBOLS],
    queryFn: () => fetchYahooMarketQuotes([...WATCHED_SYMBOLS]),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const movers = useQuery({
    queryKey: ['landing-market-movers'],
    queryFn: async () => ({
      gainers: (await fetchGainers()).slice(0, 4),
      losers: (await fetchLosers()).slice(0, 4),
    }),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const news = useQuery({
    queryKey: ['landing-financial-news'],
    queryFn: () => config ? fetchNewsByCategory('stock', config, 0, 3) : [],
    enabled: !!config,
    staleTime: 15 * 60 * 1000,
  });

  const quoteRows = WATCHED_SYMBOLS.flatMap((symbol) => {
    const quote = quotes.data?.quotes.find((item) => item.symbol === symbol);
    return quote ? [{
      symbol,
      price: quote.price.value,
      change: quote.changePercent.value,
    }] : [];
  });

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr_1.15fr]">
        <Card className="border-border/70 bg-card/70">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Mercado en vivo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {quoteRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Cargando cotizaciones…</p>
            ) : quoteRows.map((row) => (
              <div key={row.symbol} className="flex items-center justify-between rounded-lg border bg-background/50 px-3 py-2">
                <span className="font-semibold">{row.symbol}</span>
                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums">{row.price == null ? '—' : `US$ ${row.price.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}</p>
                  {row.change != null && (
                    <p className={`text-xs font-medium ${row.change >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {row.change >= 0 ? '+' : ''}{row.change.toFixed(2)}%
                    </p>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/70">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Mayor movimiento</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                <ArrowUpRight className="size-3.5" />Suben
              </p>
              <div className="space-y-2">
                {(movers.data?.gainers ?? []).map((item) => (
                  <div key={item.symbol} className="flex items-center justify-between text-sm">
                    <span className="font-medium">{item.symbol}</span>
                    <span className="text-emerald-600 dark:text-emerald-400">+{item.changesPercentage.toFixed(2)}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400">
                <ArrowDownRight className="size-3.5" />Bajan
              </p>
              <div className="space-y-2">
                {(movers.data?.losers ?? []).map((item) => (
                  <div key={item.symbol} className="flex items-center justify-between text-sm">
                    <span className="font-medium">{item.symbol}</span>
                    <span className="text-rose-600 dark:text-rose-400">{item.changesPercentage.toFixed(2)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/70">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base"><Newspaper className="size-4 text-primary" />Noticias relevantes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {(news.data ?? []).slice(0, 3).map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-lg border bg-background/50 p-3 transition-colors hover:border-primary/40"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Badge variant="outline" className="max-w-[120px] truncate text-[10px]">{item.source}</Badge>
                  <ExternalLink className="size-3 shrink-0 text-muted-foreground" />
                </div>
                <p className="line-clamp-2 text-sm font-medium leading-5 group-hover:text-primary">{item.title}</p>
              </a>
            ))}
            {news.isLoading && <p className="text-sm text-muted-foreground">Cargando noticias…</p>}
            {!news.isLoading && (news.data?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">No hay noticias disponibles.</p>}
          </CardContent>
        </Card>
      </div>
    </section>
  );
};
