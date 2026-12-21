import React from 'react';
import { Brain, ChartNoAxesCombined, Grid3X3, Newspaper, Radar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

/**
 * Grilla bento estática con las cinco herramientas nucleares de FinDash.
 */
export const LandingBento: React.FC = () => {
  const tools = [
    { title: 'Gráfico Radar Comparativo', description: 'Cinco dimensiones normalizadas para comparar 2 o 3 activos al instante.', icon: Radar, span: 'md:col-span-3', tone: 'text-indigo-400' },
    { title: 'Matriz de Correlación', description: 'Retornos diarios para detectar concentración oculta y diversificar mejor.', icon: Grid3X3, span: 'md:col-span-3', tone: 'text-cyan-400' },
    { title: 'Análisis Fundamental Contextualizado', description: 'Valuación, rentabilidad y solvencia adaptadas por sector e historial.', icon: ChartNoAxesCombined, span: 'md:col-span-2', tone: 'text-emerald-400' },
    { title: 'Síntesis Comparativa IA', description: 'Fortalezas, riesgos y liderazgos por categoría estrictamente anclados en datos.', icon: Brain, span: 'md:col-span-2', tone: 'text-violet-400' },
    { title: 'Price Targets y cambios', description: 'Seguimiento de upgrades, downgrades y potencial implícito.', icon: Newspaper, span: 'md:col-span-2', tone: 'text-amber-400' },
  ];

  return (
    <section id="herramientas" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-10 max-w-2xl">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Herramientas reales</p>
        <h2 className="text-3xl font-bold sm:text-4xl">Todo lo esencial, visible de un vistazo</h2>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Card key={tool.title} className={`${tool.span} overflow-hidden border-border/70 bg-card/60`}>
              <CardHeader className="pb-3">
                <div className={`mb-4 flex size-10 items-center justify-center rounded-xl bg-muted ${tool.tone}`}><Icon className="size-5" /></div>
                <CardTitle className="text-xl">{tool.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted-foreground">{tool.description}</p>
                {(tool.title.includes('Radar') || tool.title.includes('Correlación')) && (
                  <div className="mt-5 h-24 rounded-lg border border-border/50 bg-muted/30" aria-hidden="true">
                    {tool.title.includes('Radar') ? (
                      <div className="mx-auto mt-3 size-16 rounded-full border border-dashed border-primary/60 shadow-[0_0_0_10px_rgba(99,102,241,.08),0_0_0_22px_rgba(99,102,241,.04)]" />
                    ) : (
                      <div className="grid h-full grid-cols-5 gap-1 p-4">{Array.from({ length: 25 }).map((_, index) => <span key={index} className="rounded-sm bg-primary/15" />)}</div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
};
