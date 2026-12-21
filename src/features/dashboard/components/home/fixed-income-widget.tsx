import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { fetchData912FixedIncome } from '../../../../services/api/data912-fixed-income-api';
import { fetchFixedIncomeSheet } from '../../../../services/api/fixed-income-sheet-api';
import { calculateCashFlowYield, getMarketPrice } from '../../../bonds/lib/fixed-income-yield';
import { normalizeFixedIncomeTicker } from '../../../bonds/lib/fixed-income-ticker';

interface FixedIncomeWidgetProps {
  favorites: string[];
  onAddFavorite: (symbol: string) => void;
  onRemoveFavorite: (symbol: string) => void;
}

function formatPrice(value: number | null, currency: 'USD' | 'ARS' | undefined): string {
  if (value === null) return '—';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: currency ?? 'ARS',
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMaturity(value: string | null | undefined): string | null {
  if (!value) return null;
  const timestamp = Date.parse(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toLocaleDateString('es-AR');
}

/**
 * Lets users pin sovereign bonds and corporate obligations from live DATA912 quotes.
 */
export function FixedIncomeWidget({ favorites, onAddFavorite, onRemoveFavorite }: FixedIncomeWidgetProps) {
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const query = useQuery({
    queryKey: ['data912-fixed-income'],
    queryFn: fetchData912FixedIncome,
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });
  const contractsQuery = useQuery({
    queryKey: ['fixed-income-sheet'],
    queryFn: fetchFixedIncomeSheet,
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });
  const availableQuotes = useMemo(() => [
    ...(query.data?.corporate ?? []),
    ...(query.data?.sovereign ?? []),
  ].sort((left, right) => left.symbol.localeCompare(right.symbol)), [query.data]);
  const favoritesBySymbol = useMemo(
    () => new Map(availableQuotes.map((quote) => [quote.symbol, quote])),
    [availableQuotes],
  );
  const contractsByPriceTicker = useMemo(
    () => new Map((contractsQuery.data?.contracts ?? []).map((contract) => [
      normalizeFixedIncomeTicker(contract.priceTicker, contract.currency),
      contract,
    ])),
    [contractsQuery.data],
  );
  const addFavorite = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedSymbol || favorites.includes(selectedSymbol)) return;
    onAddFavorite(selectedSymbol);
    setSelectedSymbol('');
  };

  return (
    <CardContent className="space-y-3">
      <form onSubmit={addFavorite} className="flex gap-2">
        <select
          aria-label="Elegir bono u ON favorita"
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm"
          value={selectedSymbol}
          onChange={(event) => setSelectedSymbol(event.target.value)}
          disabled={query.isLoading || availableQuotes.every((quote) => favorites.includes(quote.symbol))}
        >
          <option value="">Elegí un bono u ON…</option>
          {availableQuotes.filter((quote) => !favorites.includes(quote.symbol)).map((quote) => (
            <option key={quote.symbol} value={quote.symbol}>{quote.symbol}</option>
          ))}
        </select>
        <Button type="submit" size="icon" variant="outline" aria-label="Agregar bono favorito" disabled={!selectedSymbol}>
          <Plus className="size-4" />
        </Button>
      </form>

      {query.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar las cotizaciones de renta fija.</p>}
      {query.isLoading && <p className="text-sm text-muted-foreground">Consultando bonos y ONs…</p>}
      {!query.isLoading && !query.isError && availableQuotes.length === 0 && (
        <p className="text-sm text-muted-foreground">No hay cotizaciones de renta fija disponibles en este momento.</p>
      )}
      {!query.isError && (Boolean(query.data?.errors.corporate) || Boolean(query.data?.errors.sovereign)) && (
        <p role="status" className="text-xs text-muted-foreground">Una o más categorías de renta fija no pudieron actualizarse.</p>
      )}
      {!query.isLoading && !query.isError && favorites.length === 0 && (
        <div className="rounded-lg border border-dashed p-4 text-center">
          <Star className="mx-auto mb-2 size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Elegí bonos soberanos u ONs para seguirlos en tu inicio.</p>
        </div>
      )}
      {!query.isLoading && !query.isError && favorites.length > 0 && (
        <div className="space-y-2">
          {favorites.map((symbol) => {
            const quote = favoritesBySymbol.get(symbol);
            const contract = contractsByPriceTicker.get(symbol);
            const price = quote ? getMarketPrice(quote) : null;
            const change = quote?.pct_change;
            const calculatedYield = contract
              ? calculateCashFlowYield(
                quote ?? null,
                contract.cashFlows,
                undefined,
                quote ? undefined : contract.workbookPrice ?? undefined,
              )
              : null;
            const yieldPercent = calculatedYield ?? contract?.workbookYieldPercent ?? null;
            const maturity = formatMaturity(contract?.maturityDate);
            const instrumentKind = contract?.category === 'corporate'
              ? 'Obligación negociable'
              : contract?.category === 'sovereign'
                ? 'Bono soberano'
                : 'Renta fija';
            return (
              <div key={symbol} className="flex items-center gap-3 rounded-lg border bg-background/60 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{contract?.name ?? symbol}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {symbol} · {instrumentKind}{contract ? ` · ${contract.currency}` : ''}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-sm font-medium tabular-nums">{formatPrice(price, contract?.currency)}</span>
                  <span className={`block text-xs tabular-nums ${change === undefined ? 'text-muted-foreground' : change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {change === undefined ? 'Sin cotización' : `${change > 0 ? '+' : ''}${change.toFixed(2)}%`}
                  </span>
                  {yieldPercent !== null && <span className="block text-xs text-muted-foreground">TIR {yieldPercent.toFixed(2)}%</span>}
                  {maturity && <span className="block text-xs text-muted-foreground">Vence {maturity}</span>}
                </span>
                <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Quitar ${symbol} de favoritos`} onClick={() => onRemoveFavorite(symbol)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
      {contractsQuery.isError && <p className="text-xs text-muted-foreground">No se pudieron cargar vencimientos y TIR contractuales.</p>}
      <p className="text-xs text-muted-foreground">Cotizaciones DATA912. Tus favoritos se guardan por usuario en este dispositivo.</p>
      <Button asChild variant="outline" className="w-full"><Link to="/bonos">Explorar renta fija</Link></Button>
    </CardContent>
  );
}
