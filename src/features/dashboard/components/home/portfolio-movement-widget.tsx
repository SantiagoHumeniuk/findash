import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, BriefcaseBusiness } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { usePortfolio } from '../../../../hooks/use-portfolio';
import { calculateDailyPlPercent, calculatePortfolioMetrics } from '../../../portfolio/lib/portfolio.utils';

function formatUsd(value: number): string {
  return `US$ ${value.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`;
}

/**
 * Summarizes the signed-in user's current portfolio value and daily movement.
 */
export function PortfolioMovementWidget() {
  const { holdings, portfolioData, loading, error, currentPortfolio } = usePortfolio();
  const metrics = useMemo(
    () => calculatePortfolioMetrics(holdings, portfolioData),
    [holdings, portfolioData],
  );
  const hasDailyMarketData = holdings.some((holding) => {
    const quote = portfolioData[holding.symbol]?.quote ?? holding.assetData.quote;
    return typeof quote?.changePercentage === 'number' && Number.isFinite(quote.changePercentage);
  });
  const dailyPercent = calculateDailyPlPercent(metrics.currentValue, metrics.dailyPL);
  const positive = metrics.dailyPL >= 0;
  const portfolioLabel = currentPortfolio?.name ?? 'Todos los portafolios';

  return (
    <CardContent className="space-y-4">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading && <p className="text-sm text-muted-foreground">Actualizando tu portafolio…</p>}
      {!loading && !error && holdings.length === 0 && (
        <div className="rounded-lg border border-dashed p-4 text-center">
          <BriefcaseBusiness className="mx-auto mb-2 size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Todavía no hay posiciones para mostrar.</p>
          <Button asChild variant="link" className="mt-1 h-auto p-0"><Link to="/portfolio">Cargar una operación</Link></Button>
        </div>
      )}
      {!loading && !error && holdings.length > 0 && (
        <>
          <p className="text-xs text-muted-foreground">{portfolioLabel} · {metrics.positionsCount} posiciones</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border bg-background/60 p-3">
              <p className="text-xs text-muted-foreground">Valor actual</p>
              <p className="mt-1 text-lg font-bold tabular-nums">{formatUsd(metrics.currentValue)}</p>
            </div>
            <div className={`rounded-lg border p-3 ${positive ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-rose-500/20 bg-rose-500/5'}`}>
              <p className="text-xs text-muted-foreground">Variación de hoy</p>
              {hasDailyMarketData ? (
                <>
                  <p className={`mt-1 flex items-center gap-1 text-lg font-bold tabular-nums ${positive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {positive ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                    {formatUsd(Math.abs(metrics.dailyPL))}
                  </p>
                  <p className={`text-xs tabular-nums ${positive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {positive ? '+' : '-'}{Math.abs(dailyPercent).toFixed(2)}%
                  </p>
                </>
              ) : <p className="mt-1 text-lg font-bold text-muted-foreground">Sin cotización</p>}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Estimación basada en las variaciones de mercado disponibles.</p>
          <Button asChild variant="outline" className="w-full"><Link to="/portfolio">Ver detalle del portafolio</Link></Button>
        </>
      )}
    </CardContent>
  );
}
