import { BellRing, CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../../components/ui/button';
import { CardContent } from '../../../../components/ui/card';
import { usePriceAlerts } from '../../../alerts/hooks/use-alerts';

function describeAlert(condition: 'above' | 'below' | 'move', target: number): string {
  const formattedTarget = target.toLocaleString('es-AR', { maximumFractionDigits: 2 });
  if (condition === 'above') return `Avisar al superar ${formattedTarget}`;
  if (condition === 'below') return `Avisar al bajar de ${formattedTarget}`;
  return `Avisar ante un movimiento de ${formattedTarget}%`;
}

/**
 * Lists active price alerts and links to the full alert manager.
 */
export function ActiveAlertsWidget() {
  const query = usePriceAlerts();
  const activeAlerts = (query.data ?? []).filter((alert) => alert.active);

  return (
    <CardContent className="space-y-3">
      {query.isError && <p role="alert" className="text-sm text-destructive">No se pudieron cargar tus alertas.</p>}
      {query.isLoading && <p className="text-sm text-muted-foreground">Cargando alertas…</p>}
      {!query.isLoading && !query.isError && activeAlerts.length === 0 && (
        <div className="rounded-lg border border-dashed p-4 text-center">
          <CircleCheck className="mx-auto mb-2 size-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No tenés alertas activas.</p>
        </div>
      )}
      {!query.isLoading && !query.isError && activeAlerts.slice(0, 6).map((alert) => (
        <div key={alert.id} className="flex items-center gap-3 rounded-lg border bg-background/60 px-3 py-2">
          <BellRing className="size-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{alert.symbol}</span>
            <span className="block truncate text-xs text-muted-foreground">{describeAlert(alert.condition, alert.target)}</span>
          </span>
        </div>
      ))}
      {!query.isLoading && !query.isError && activeAlerts.length > 6 && (
        <p className="text-center text-xs text-muted-foreground">Y {activeAlerts.length - 6} alertas activas más</p>
      )}
      <Button asChild variant="outline" className="w-full"><Link to="/alertas">Administrar alertas</Link></Button>
    </CardContent>
  );
}
