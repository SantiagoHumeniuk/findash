import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, BriefcaseBusiness, Sun } from 'lucide-react';
import { AssetLogo } from '../../../components/ui/asset-logo';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { LiveValue } from '../../../components/ui/live-value';
import { PageHeader } from '../../../components/ui/page-header';
import { Skeleton } from '../../../components/ui/skeleton';
import { usePortfolio } from '../../../hooks/use-portfolio';
import { useCclRate } from '../../../hooks/use-ccl-rate';
import { PortfolioSelector } from '../../portfolio/components/portfolio-selector';
import { fetchYahooMarketQuotes } from '../../../services/api/yahoo-finance-api';
import { getMarketMovement } from '../../../lib/us-market-session';
import { useUsMarketSession } from '../../../hooks/use-us-market-session';
import {
  buildPortfolioSummary,
  buildUnifiedTotal,
} from '../lib/daily-brief';

function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
}

function formatPercent(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
}

function changeColor(value: number): string {
  if (value === 0) return 'text-muted-foreground';
  return value > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400';
}

/**
 * Shows the selected portfolio's current-day performance and its positions.
 */
export default function DailyPage() {
  const { holdings, loading: portfolioLoading, currentPortfolio } = usePortfolio();
  const marketSession = useUsMarketSession();
  const holdingSymbols = useMemo(() => [...new Set(holdings.map(({ symbol }) => symbol))], [holdings]);
  const portfolioMarket = useQuery({
    queryKey: ['daily-portfolio-market', holdingSymbols],
    queryFn: async () => {
      const batches: string[][] = [];
      for (let index = 0; index < holdingSymbols.length; index += 20) {
        batches.push(holdingSymbols.slice(index, index + 20));
      }
      const responses = await Promise.all(batches.map((batch) => fetchYahooMarketQuotes(batch)));
      return responses.flatMap((response) => response.quotes);
    },
    enabled: holdingSymbols.length > 0,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });
  const marketBySymbol = useMemo(
    () => new Map((portfolioMarket.data ?? []).map((quote) => [quote.symbol, quote])),
    [portfolioMarket.data],
  );
  const summary = useMemo(
    () => buildPortfolioSummary(holdings, marketBySymbol, marketSession.phase),
    [holdings, marketBySymbol, marketSession.phase],
  );
  const positions = useMemo(() => holdings.map((holding) => {
    const snapshot = marketBySymbol.get(holding.symbol);
    const movement = snapshot ? getMarketMovement(snapshot, marketSession.phase) : null;
    const price = movement?.price ?? holding.assetData.quote?.price ?? 0;
    const change = movement?.change ?? holding.assetData.quote?.change ?? 0;
    const changePercent = movement?.changePercent ?? holding.assetData.quote?.changePercentage ?? 0;
    return {
      ...holding,
      price,
      marketValue: price * holding.quantity,
      dayChange: change * holding.quantity,
      dayChangePercent: changePercent,
    };
  }).sort((left, right) => Math.abs(right.dayChange) - Math.abs(left.dayChange)), [
    holdings,
    marketBySymbol,
    marketSession.phase,
  ]);
  const ccl = useCclRate();
  const unified = buildUnifiedTotal(summary, ccl.data?.rate);
  const isLoading = portfolioLoading || (holdingSymbols.length > 0 && portfolioMarket.isLoading);
  const selectedName = currentPortfolio?.name ?? 'todas tus inversiones';

  return (
    <div className="container-wide space-y-6">
      <PageHeader
        icon={<Sun className="h-8 w-8 text-primary" />}
        title="Tu día"
        description={`Así va ${selectedName} durante la jornada.`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">Portafolio</span>
        <PortfolioSelector />
      </div>

      {portfolioMarket.isError && holdings.length > 0 && (
        <Card role="status" className="border-amber-500/30">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <p className="text-sm text-muted-foreground">
              No pudimos actualizar las cotizaciones; el resultado podría no reflejar el mercado actual.
            </p>
            <Button variant="outline" size="sm" onClick={() => void portfolioMarket.refetch()}>
              Reintentar
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : holdings.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <BriefcaseBusiness className="h-10 w-10 text-primary" />
            <div>
              <p className="text-lg font-semibold">Este portafolio todavía no tiene inversiones</p>
              <p className="text-sm text-muted-foreground">Agregá activos para ver acá cómo te está yendo hoy.</p>
            </div>
            <Button asChild><Link to="/portfolio">Ir a mi portafolio</Link></Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <BriefcaseBusiness className="h-4 w-4 text-primary" />
                Resultado de hoy
              </CardTitle>
              <CardDescription>{currentPortfolio?.name ?? 'Todas tus inversiones'}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {summary.map((line) => (
                <div key={line.currency}>
                  <LiveValue value={line.value} className="text-2xl font-bold tabular-nums">
                    {formatMoney(line.value, line.currency)}
                  </LiveValue>
                  <p className={`text-sm font-medium tabular-nums ${changeColor(line.dayChange)}`}>
                    {line.dayChange > 0 ? '+' : ''}{formatMoney(line.dayChange, line.currency)}
                    {line.dayChangePercent !== null && ` (${formatPercent(line.dayChangePercent)})`} hoy
                  </p>
                </div>
              ))}
              {unified && (
                <p className="text-sm text-muted-foreground sm:col-span-2">
                  Total al dólar CCL: <b className="text-foreground">{formatMoney(unified.usd, 'USD')}</b>
                  {' · '}{formatMoney(unified.ars, 'ARS')}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Rendimiento de tus activos hoy</CardTitle>
              <CardDescription>Posiciones de {currentPortfolio?.name ?? 'todas tus inversiones'}, ordenadas por movimiento del día.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {positions.map((position) => {
                  const currency = position.assetData.profile?.currency || 'USD';
                  const Icon = position.dayChange >= 0 ? ArrowUpRight : ArrowDownRight;
                  return (
                    <li key={position.symbol}>
                      <Link to={`/asset/${position.symbol}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                        <AssetLogo
                          symbol={position.symbol}
                          name={position.assetData.profile.companyName}
                          src={position.assetData.profile.image}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{position.symbol}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {position.quantity} unidades · {formatMoney(position.marketValue, currency)}
                          </span>
                        </span>
                        <span className="text-right">
                          <LiveValue value={position.dayChange} className={`block text-sm font-medium tabular-nums ${changeColor(position.dayChange)}`}>
                            {position.dayChange > 0 ? '+' : ''}{formatMoney(position.dayChange, currency)}
                          </LiveValue>
                          <span className={`inline-flex items-center text-xs font-medium tabular-nums ${changeColor(position.dayChange)}`}>
                            <Icon className="h-3 w-3" />{formatPercent(position.dayChangePercent)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
