import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Skeleton } from '../../../components/ui/skeleton';
import { getMarketMovement, type MarketQuoteSnapshot, type UsMarketSession } from '../../../lib/us-market-session';
import { UsMarketStatus } from '../../../components/ui/us-market-status';

export interface MarketVariationItem extends MarketQuoteSnapshot {
  symbol: string;
  name: string | null;
}

interface MarketVariationSectionProps {
  title?: string;
  description?: string;
  items: MarketVariationItem[];
  isLoading?: boolean;
  error?: boolean;
  session: UsMarketSession;
  showStatus?: boolean;
}

function formatPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/D';
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function colorClass(value: number | null): string {
  if (value === null || value === 0) return 'text-muted-foreground';
  return value > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400';
}

/**
 * Lists daily changes using pre-market or post-market values when the current US session supports them.
 */
export function MarketVariationSection({
  title = 'Variación diaria',
  description = 'Cambios de los activos durante la rueda actual.',
  items,
  isLoading = false,
  error = false,
  session,
  showStatus = true,
}: MarketVariationSectionProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {showStatus && <UsMarketStatus session={session} />}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></div>
        ) : error ? (
          <p className="py-3 text-sm text-destructive">No se pudo cargar la variación de mercado.</p>
        ) : items.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">No hay cotizaciones disponibles.</p>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item) => {
              const movement = getMarketMovement(item, session.phase);
              const period = movement.isExtended
                ? session.phase === 'pre-market' ? 'Pre-market' : 'Post-market'
                : 'Última rueda';
              return (
                <li key={item.symbol} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{item.symbol}</span>
                    <span className="block truncate text-xs text-muted-foreground">{item.name ?? period}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className={`block text-sm font-semibold tabular-nums ${colorClass(movement.changePercent)}`}>
                      {formatPercent(movement.changePercent)}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{period}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
