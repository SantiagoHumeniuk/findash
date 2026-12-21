import React from 'react';
import { Check, Crown, Rocket, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/use-auth';
import { useConfig } from '../../../hooks/use-config';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';

/** Presenta los tres planes vigentes con límites y funciones diferenciados. */
export const PlansSection: React.FC = () => {
  const config = useConfig();
  const { user } = useAuth();
  const plans = [
    {
      name: 'Básico',
      description: 'Para empezar a explorar el mercado y analizar una cartera inicial.',
      price: 'Gratis',
      detail: 'Sin vencimiento',
      icon: Zap,
      features: [
        `${config.plans.freeTierSymbols.length} símbolos populares`,
        `${config.plans.roleLimits.basico} consultas de datos por día`,
        `Comparación de hasta ${config.dashboard.maxTickersToCompare.basico} activos`,
        `${config.plans.portfolioLimits.basico} cartera y hasta 3 activos`,
        'Análisis fundamental, matriz de correlación y radar',
        'Mapa de mercado, CEDEARs y noticias',
        `${config.plans.alertLimits?.basico ?? 3} alertas y calendario de dividendos`,
      ],
      cta: user ? '/inicio' : '/register',
      ctaLabel: user ? 'Ir a mi inicio' : 'Crear cuenta gratis',
      featured: false,
    },
    {
      name: 'Plus',
      description: 'Más capacidad y herramientas para un seguimiento frecuente.',
      price: `$${(config.payment?.pricing?.plus ?? 5000).toLocaleString('es-AR')}`,
      detail: 'por mes',
      icon: Crown,
      features: [
        'Acceso a todos los símbolos disponibles',
        `${config.plans.roleLimits.plus} consultas de datos por día`,
        `Comparación de hasta ${config.dashboard.maxTickersToCompare.plus} activos`,
        `${config.plans.portfolioLimits.plus} carteras y hasta 10 activos por cartera`,
        'Todas las funciones del plan Básico',
        'Screener completo con filtros guardados y resumen diario',
        `${config.plans.alertLimits?.plus ?? 50} alertas, Stock Grades y exportación PDF`,
        'Modelos de valuación y calculadora de retiro avanzada',
        'Soporte prioritario',
      ],
      cta: '/plans',
      ctaLabel: 'Ver detalles de Plus',
      featured: true,
    },
    {
      name: 'Premium',
      description: 'Para inversores avanzados que necesitan más escala y herramientas.',
      price: `$${(config.payment?.pricing?.premium ?? 10000).toLocaleString('es-AR')}`,
      detail: 'por mes',
      icon: Rocket,
      features: [
        'Todas las funciones del plan Plus',
        `${config.plans.roleLimits.premium} consultas de datos por día`,
        `Comparación de hasta ${config.dashboard.maxTickersToCompare.premium} activos`,
        `${config.plans.portfolioLimits.premium} carteras y hasta 25 activos por cartera`,
        `${config.plans.alertLimits?.premium ?? 250} alertas personalizadas`,
        'Publicación de artículos y participación en la comunidad',
        'Acceso API para automatización',
        'Reportes personalizados y acceso anticipado a funciones',
        'Soporte 24/7',
      ],
      cta: '/plans',
      ctaLabel: 'Ver detalles de Premium',
      featured: false,
    },
  ];

  return (
    <section id="planes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-10 text-center">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Planes</p>
        <h2 className="text-3xl font-bold sm:text-4xl">Elegí el nivel que acompaña tu análisis</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">Conocé qué incluye cada plan y sus límites antes de elegir.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => {
          const Icon = plan.icon;
          return (
            <Card key={plan.name} className={`relative flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${plan.featured ? 'border-primary/60 bg-primary/[0.04] shadow-lg shadow-primary/10' : 'border-border/70 bg-card/80'}`}>
              {plan.featured && <div className="absolute right-4 top-4"><Badge>Más elegido</Badge></div>}
              <CardHeader className="pb-4">
                <div className={`mb-3 flex size-11 items-center justify-center rounded-xl ${plan.featured ? 'bg-primary/15 text-primary' : 'bg-muted text-foreground'}`}><Icon className="size-5" /></div>
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription className="min-h-10">{plan.description}</CardDescription>
                <div className="pt-2">
                  <span className="text-3xl font-bold tracking-tight">{plan.price}</span>
                  <span className="ml-2 text-sm text-muted-foreground">{plan.detail}</span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col">
                <ul className="flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm leading-5 text-muted-foreground">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild variant={plan.featured ? 'default' : 'outline'} className="mt-6 w-full">
                  <Link to={plan.cta}>{plan.ctaLabel}</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="mt-5 text-center text-xs text-muted-foreground">Los precios y límites se muestran en base a la configuración vigente de FinDash.</p>
    </section>
  );
};
