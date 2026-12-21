import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { Input } from '../../../../components/ui/input';
import { useWatchlist, useWatchlistMutations } from '../../../../hooks/use-watchlist';
import { useWatchlistQuotes } from '../../../watchlist/hooks/use-watchlist-quotes';
import { Trash2, Plus } from 'lucide-react';

const SYMBOL_PATTERN = /^[A-Z0-9.^=-]{1,15}$/;

function formatPrice(value: number | null): string {
  return value === null ? '—' : `US$ ${value.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
}

/**
 * Shows the account watchlist with refreshed quotes and quick add/remove controls.
 */
export function WatchlistWidget() {
  const [newSymbol, setNewSymbol] = useState('');
  const { data: watchlist = [], isLoading, isError } = useWatchlist();
  const symbols = watchlist.map(({ symbol }) => symbol);
  const quotes = useWatchlistQuotes(symbols);
  const { addToWatchlist, removeFromWatchlist } = useWatchlistMutations();

  const addSymbol = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const symbol = newSymbol.trim().toUpperCase();
    if (!SYMBOL_PATTERN.test(symbol)) {
      toast.error('Ingresá un ticker válido.');
      return;
    }
    addToWatchlist.mutate({ symbol });
    setNewSymbol('');
  };

  return (
    <CardContent className="space-y-3">
      <form onSubmit={addSymbol} className="flex gap-2">
        <Input
          aria-label="Agregar a la watchlist"
          placeholder="Ticker, por ej. GGAL"
          value={newSymbol}
          onChange={(event) => setNewSymbol(event.target.value)}
        />
        <Button type="submit" size="icon" variant="outline" aria-label="Agregar a la watchlist" disabled={addToWatchlist.isPending}>
          <Plus className="size-4" />
        </Button>
      </form>

      {isError && <p role="alert" className="text-sm text-destructive">No se pudo cargar tu watchlist.</p>}
      {isLoading && <p className="text-sm text-muted-foreground">Cargando watchlist…</p>}
      {quotes.isError && <p role="alert" className="text-sm text-destructive">No se pudieron actualizar algunas cotizaciones.</p>}
      {quotes.isLoading && symbols.length > 0 && <p className="text-sm text-muted-foreground">Actualizando cotizaciones…</p>}
      {!isLoading && !isError && watchlist.length === 0 && (
        <p className="text-sm text-muted-foreground">Tu watchlist está vacía. Agregá un ticker para seguirlo acá.</p>
      )}

      <div className="space-y-2">
        {watchlist.map((item) => {
          const symbol = item.symbol.toUpperCase();
          const quote = quotes.data?.quotes.get(symbol);
          const change = quote?.changePercent.value;
          return (
            <div key={item.id} className="flex items-center gap-3 rounded-lg border bg-background/60 px-3 py-2">
              <Link to={`/asset/${symbol}`} className="font-semibold hover:text-primary">{symbol}</Link>
              <div className="ml-auto text-right">
                <p className="text-sm font-bold tabular-nums">{formatPrice(quote?.price.value ?? null)}</p>
                <p className={`text-xs font-medium ${change === null || change === undefined ? 'text-muted-foreground' : change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {change === null || change === undefined ? '—' : `${change > 0 ? '+' : ''}${change.toFixed(2)}%`}
                </p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8"
                aria-label={`Quitar ${symbol} de la watchlist`}
                onClick={() => removeFromWatchlist.mutate(symbol)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Seguimiento en la watchlist de tu cuenta. <Link to="/watchlist" className="underline underline-offset-2">Administrar lista</Link>
      </p>
    </CardContent>
  );
}
