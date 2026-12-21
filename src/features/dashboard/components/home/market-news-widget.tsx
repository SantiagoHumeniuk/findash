import { useState } from 'react';
import { ArrowUpRight, Newspaper } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../../../components/ui/badge';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { useConfig } from '../../../../hooks/use-config';
import { fetchNewsByCategory } from '../../../../services/api/news-api';

function formatPublishedAt(value: string): string {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? 'Reciente'
    : new Date(timestamp).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
}

/**
 * Combines general financial and stock-market headlines in one expandable feed.
 */
export function MarketNewsWidget() {
  const config = useConfig();
  const [visibleCount, setVisibleCount] = useState(8);
  const query = useQuery({
    queryKey: ['dashboard-market-news'],
    queryFn: async () => {
      const [general, stocks] = await Promise.all([
        fetchNewsByCategory('general', config, 0, 12),
        fetchNewsByCategory('stock', config, 0, 12),
      ]);
      return [...new Map([...general, ...stocks].map((item) => [item.id, item])).values()]
        .sort((left, right) => (Date.parse(right.date) || 0) - (Date.parse(left.date) || 0));
    },
    staleTime: 10 * 60_000,
    refetchInterval: 15 * 60_000,
  });
  const articles = query.data ?? [];

  return (
    <CardContent className="space-y-3">
      {query.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las noticias del mercado.</p>}
      {query.isLoading && <p className="text-sm text-muted-foreground">Buscando noticias relevantes…</p>}
      {!query.isLoading && !query.isError && articles.length === 0 && (
        <p className="text-sm text-muted-foreground">No hay noticias disponibles por el momento.</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {articles.slice(0, visibleCount).map((article) => (
          <a
            key={article.id}
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-h-24 gap-3 rounded-lg border bg-background/60 p-3 transition-colors hover:border-primary/40"
          >
            {article.image ? (
              <img src={article.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-16 shrink-0 rounded-md object-cover" />
            ) : (
              <div className="grid size-16 shrink-0 place-items-center rounded-md bg-primary/10"><Newspaper className="size-5 text-primary" /></div>
            )}
            <span className="min-w-0 flex-1">
              <span className="mb-1 flex flex-wrap items-center gap-1">
                <Badge variant="outline" className="max-w-28 truncate text-[10px]">{article.source}</Badge>
                {article.symbol && <Badge variant="secondary" className="text-[10px]">{article.symbol}</Badge>}
              </span>
              <span className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">{article.title}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{formatPublishedAt(article.date)}</span>
            </span>
          </a>
        ))}
      </div>
      {!query.isLoading && articles.length > visibleCount && (
        <Button type="button" variant="outline" className="w-full" onClick={() => setVisibleCount((count) => count + 8)}>
          Mostrar más noticias
        </Button>
      )}
      <Link to="/news" className="flex items-center justify-center gap-1 text-sm font-medium text-primary hover:underline">
        Ir a todas las noticias <ArrowUpRight className="size-4" />
      </Link>
    </CardContent>
  );
}
