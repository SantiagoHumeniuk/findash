import React from 'react';
import { Activity, Filter, RefreshCw, Shapes } from 'lucide-react';

/** Indicadores técnicos honestos de cobertura y frecuencia de datos. */
export const LandingMetrics: React.FC = () => {
  const metrics = [
    { value: '+5.000', label: 'Activos', detail: 'Acciones de EE. UU., ETFs y ADRs argentinos', icon: Activity },
    { value: 'CEDEAR', label: 'Filtro', detail: 'Identificación rápida y ratios de conversión', icon: Filter },
    { value: '5', label: 'Dimensiones', detail: 'Valuación, rentabilidad, crecimiento, solvencia y sentimiento', icon: Shapes },
    { value: 'Diaria', label: 'Actualización', detail: 'Fundamentales, precios objetivos y consenso', icon: RefreshCw },
  ];

  return (
    <section className="border-y border-border/60 bg-muted/20">
      <div className="mx-auto grid max-w-7xl grid-cols-1 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="flex gap-4 border-border/60 px-2 py-8 sm:border-r lg:px-6">
              <Icon className="mt-1 size-5 shrink-0 text-primary" />
              <div>
                <p className="text-2xl font-bold">{metric.value}</p>
                <p className="font-medium">{metric.label}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{metric.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
