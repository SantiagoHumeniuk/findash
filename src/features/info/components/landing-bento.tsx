import React from 'react';
import { Brain, ChartNoAxesCombined, Grid3X3, Newspaper, Radar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';
import { useAuth } from '../../../hooks/use-auth';

/**
 * Grilla bento estática con las cinco herramientas nucleares de FinDash.
 */
export const LandingBento: React.FC = () => {
  const { user } = useAuth();
  const analysisPath = user ? '/dashboard' : '/login';
  const tools = [
    { title: 'Gráfico Radar Comparativo', description: 'Cinco dimensiones normalizadas para comparar activos de un vistazo.', icon: Radar, span: 'md:col-span-3', tone: 'text-indigo-400', href: '#demo-en-vivo', visual: 'radar' },
    { title: 'Matriz de Correlación', description: 'Retornos diarios para detectar concentración y diversificar mejor.', icon: Grid3X3, span: 'md:col-span-3', tone: 'text-cyan-400', href: analysisPath, visual: 'matrix' },
    { title: 'Análisis Fundamental Contextualizado', description: 'Valuación, rentabilidad y solvencia adaptadas por sector.', icon: ChartNoAxesCombined, span: 'md:col-span-2', tone: 'text-emerald-400', href: analysisPath, visual: 'bars' },
    { title: 'Síntesis Comparativa IA', description: 'Fortalezas, riesgos y liderazgos anclados en datos disponibles.', icon: Brain, span: 'md:col-span-2', tone: 'text-violet-400', href: analysisPath, visual: 'signals' },
    { title: 'Price Targets y cambios', description: 'Seguimiento de calificaciones y potencial implícito.', icon: Newspaper, span: 'md:col-span-2', tone: 'text-amber-400', href: '/asset/NVDA', visual: 'target' },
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
            <Link key={tool.title} to={tool.href} className={`${tool.span} group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
              <Card className="relative h-full overflow-hidden border-border/70 bg-card/75 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-xl group-hover:shadow-primary/5">
                <div className={`pointer-events-none absolute -right-14 -top-14 size-40 rounded-full opacity-0 blur-3xl transition-opacity group-hover:opacity-20 ${tool.tone.replace('text-', 'bg-')}`} />
                <CardHeader className="relative pb-3">
                  <div className="mb-4 flex size-11 items-center justify-center rounded-xl border border-border/60 bg-gradient-to-br from-background to-muted shadow-sm">
                    <Icon className={`size-5 ${tool.tone}`} />
                  </div>
                  <CardTitle className="text-lg sm:text-xl">{tool.title}</CardTitle>
                </CardHeader>
                <CardContent className="relative">
                  <p className="text-sm leading-6 text-muted-foreground">{tool.description}</p>
                  <div className="mt-5 h-24 overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-background/80 to-muted/70 p-3" aria-hidden="true">
                    {tool.visual === 'radar' && (
                      <svg viewBox="0 0 220 70" className="h-full w-full">
                        {[16, 29, 42].map((radius) => <polygon key={radius} points={`110,${35 - radius / 2} ${110 + radius},35 ${110 + radius / 2},${35 + radius / 2} ${110 - radius / 2},${35 + radius / 2} ${110 - radius},35`} fill="none" stroke="currentColor" className="text-border" />)}
                        <polygon points="110,18 151,33 135,53 91,53 76,36" fill="#818cf8" fillOpacity=".22" stroke="#818cf8" strokeWidth="2" />
                        <polygon points="110,25 139,34 129,48 99,47 86,37" fill="#22d3ee" fillOpacity=".2" stroke="#22d3ee" strokeWidth="2" />
                      </svg>
                    )}
                    {tool.visual === 'matrix' && (
                      <div className="grid h-full grid-cols-8 gap-1">
                        {Array.from({ length: 32 }).map((_, index) => {
                          const strength = ((index * 17 + 29) % 70) + 20;
                          const positive = (index + Math.floor(index / 8)) % 3 !== 0;
                          return <span key={index} className="rounded-sm" style={{ backgroundColor: positive ? `rgb(34 197 94 / ${strength}%)` : `rgb(239 68 68 / ${strength}%)` }} />;
                        })}
                      </div>
                    )}
                    {tool.visual === 'bars' && <div className="flex h-full items-end justify-center gap-2">{[38, 68, 48, 82, 59, 92, 72, 100, 64, 86].map((height, index) => <span key={index} className="w-full rounded-t-sm bg-gradient-to-t from-emerald-500/30 to-emerald-400/90" style={{ height: `${height}%` }} />)}</div>}
                    {tool.visual === 'signals' && <div className="flex h-full flex-col justify-center gap-2">{['Fortaleza', 'Valuación', 'Riesgo'].map((label, index) => <div key={label} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-violet-400" /><span className="w-16 text-[10px] text-muted-foreground">{label}</span><span className="h-1 flex-1 rounded bg-muted"><i className="block h-full rounded bg-violet-400" style={{ width: `${80 - index * 17}%` }} /></span></div>)}</div>}
                    {tool.visual === 'target' && <div className="flex h-full items-center justify-center gap-3"><div className="relative size-14 rounded-full border border-amber-400/50"><div className="absolute inset-2 rounded-full border border-amber-400/60" /><div className="absolute inset-4 rounded-full bg-amber-400/70" /></div><div className="space-y-2"><span className="block h-1.5 w-24 rounded bg-amber-400/60" /><span className="block h-1.5 w-16 rounded bg-muted-foreground/30" /><span className="block h-1.5 w-20 rounded bg-muted-foreground/20" /></div></div>}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-80 transition-all group-hover:gap-2 group-hover:opacity-100">Explorar herramienta <span aria-hidden="true">→</span></span>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
};
