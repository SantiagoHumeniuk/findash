import { useState } from 'react';
import {
  Activity,
  BarChart3,
  BellRing,
  BriefcaseBusiness,
  GripVertical,
  Landmark,
  LayoutGrid,
  Newspaper,
  Star,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../../../components/ui/button';
import { Card, CardHeader, CardTitle } from '../../../../components/ui/card';
import { useAuth } from '../../../../hooks/use-auth';
import { DashboardWidgetContent } from './dashboard-widget-content';
import { useDashboardWidgetPreferences, WIDGETS, type WidgetId } from './use-dashboard-widget-preferences';

const WIDGET_ICONS: Record<WidgetId, LucideIcon> = {
  watchlist: Star,
  movers: Activity,
  news: Newspaper,
  portfolio: BriefcaseBusiness,
  'fixed-income': Landmark,
  alerts: BellRing,
  indices: BarChart3,
};

/**
 * Personalized dashboard cards with account data and persistent layout.
 * Widgets can be placed by dragging their header handle or using keyboard controls.
 */
export function DashboardWidgetsBoard() {
  const { user, profile } = useAuth();
  const { preferences, setPreferences, loaded } = useDashboardWidgetPreferences(profile?.id ?? user?.id);
  const [draggedWidget, setDraggedWidget] = useState<WidgetId | null>(null);

  const moveWidget = (widget: WidgetId, direction: -1 | 1) => {
    setPreferences((current) => {
      const index = current.order.indexOf(widget);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.order.length) return current;
      const order = [...current.order];
      [order[index], order[target]] = [order[target], order[index]];
      return { ...current, order };
    });
  };

  const reorderWidget = (targetWidget: WidgetId, after: boolean) => {
    if (!draggedWidget || draggedWidget === targetWidget) return;
    setPreferences((current) => {
      const order = current.order.filter((widget) => widget !== draggedWidget);
      const targetIndex = order.indexOf(targetWidget);
      order.splice(targetIndex + (after ? 1 : 0), 0, draggedWidget);
      return { ...current, order };
    });
    setDraggedWidget(null);
  };

  const moveDraggedWidgetToEnd = () => {
    if (!draggedWidget) return;
    setPreferences((current) => ({
      ...current,
      order: [...current.order.filter((widget) => widget !== draggedWidget), draggedWidget],
    }));
    setDraggedWidget(null);
  };

  const addFixedIncomeFavorite = (symbol: string) => {
    if (preferences.fixedIncomeSymbols.length >= 20) {
      toast.error('Podés guardar hasta 20 favoritos de renta fija.');
      return;
    }
    setPreferences((current) => {
      if (current.fixedIncomeSymbols.includes(symbol)) return current;
      if (current.fixedIncomeSymbols.length >= 20) return current;
      return { ...current, fixedIncomeSymbols: [...current.fixedIncomeSymbols, symbol] };
    });
  };

  const removeFixedIncomeFavorite = (symbol: string) => {
    setPreferences((current) => ({
      ...current,
      fixedIncomeSymbols: current.fixedIncomeSymbols.filter((item) => item !== symbol),
    }));
  };

  return (
    <section className="space-y-4" aria-label="Widgets personalizables">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Tu mercado, a tu manera</h2>
          <p className="text-sm text-muted-foreground">
            Arrastrá cada widget desde su asa para ubicarlo. También podés ordenarlos con las flechas; se guarda en este dispositivo.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Agregar widget</span>
          <select
            aria-label="Agregar widget"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value=""
            onChange={(event) => {
              if (!event.target.value) return;
              const widget = event.target.value as WidgetId;
              setPreferences((current) => current.order.includes(widget)
                ? current
                : { ...current, order: [...current.order, widget] });
            }}
          >
            <option value="">Agregar widget…</option>
            {WIDGETS.filter(({ id }) => !preferences.order.includes(id)).map(({ id, title }) => (
              <option key={id} value={id}>{title}</option>
            ))}
          </select>
          <LayoutGrid className="size-4 text-muted-foreground" />
        </label>
      </div>

      {!loaded ? (
        <Card className="animate-pulse"><div className="py-10 text-center text-sm text-muted-foreground">Cargando tus widgets…</div></Card>
      ) : preferences.order.length === 0 ? (
        <Card className="border-dashed"><div className="py-10 text-center text-sm text-muted-foreground">No tenés widgets visibles. Agregá uno para armar tu inicio.</div></Card>
      ) : (
        <div className="grid auto-rows-min gap-4 md:grid-cols-2 xl:grid-cols-3">
          {preferences.order.map((widget, index) => {
            const title = WIDGETS.find((item) => item.id === widget)?.title ?? widget;
            const Icon = WIDGET_ICONS[widget];
            return (
              <Card
                key={widget}
                data-widget-card={widget}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  const bounds = event.currentTarget.getBoundingClientRect();
                  reorderWidget(widget, event.clientY > bounds.top + bounds.height / 2);
                }}
                className={`min-w-0 overflow-hidden border-border/70 bg-card/85 transition-all ${draggedWidget === widget ? 'scale-[0.98] opacity-40' : ''}`}
              >
                <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 cursor-grab active:cursor-grabbing"
                    aria-label={`Arrastrar ${title} para cambiar su ubicación`}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', widget);
                      setDraggedWidget(widget);
                    }}
                    onDragEnd={() => setDraggedWidget(null)}
                  >
                    <GripVertical className="size-4 text-muted-foreground" />
                  </Button>
                  <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <CardTitle role="heading" aria-level={3} className="min-w-0 flex-1 text-base">{title}</CardTitle>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Mover ${title} hacia arriba`} disabled={index === 0} onClick={() => moveWidget(widget, -1)}><span aria-hidden="true">↑</span></Button>
                    <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Mover ${title} hacia abajo`} disabled={index === preferences.order.length - 1} onClick={() => moveWidget(widget, 1)}><span aria-hidden="true">↓</span></Button>
                    <Button type="button" size="icon" variant="ghost" className="size-8" aria-label={`Quitar widget ${title}`} onClick={() => setPreferences((current) => ({ ...current, order: current.order.filter((item) => item !== widget) }))}><span aria-hidden="true">×</span></Button>
                  </div>
                </CardHeader>
                <DashboardWidgetContent
                  widget={widget}
                  fixedIncomeSymbols={preferences.fixedIncomeSymbols}
                  onAddFixedIncomeSymbol={addFixedIncomeFavorite}
                  onRemoveFixedIncomeSymbol={removeFixedIncomeFavorite}
                />
              </Card>
            );
          })}
          {draggedWidget && (
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                event.stopPropagation();
                moveDraggedWidgetToEnd();
              }}
              className="col-span-full grid min-h-16 place-items-center rounded-lg border border-dashed border-primary/50 bg-primary/5 text-sm text-primary"
            >
              Soltar al final
            </div>
          )}
        </div>
      )}
    </section>
  );
}
