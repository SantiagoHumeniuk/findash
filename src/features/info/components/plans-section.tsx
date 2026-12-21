import React from 'react';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/card';

/** Sección transparente de planes de la landing pública. */
export const PlansSection: React.FC = () => (
  <section id="planes" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
    <div className="mb-10 text-center">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-primary">Planes</p>
      <h2 className="text-3xl font-bold sm:text-4xl">Empezá gratis. Escalá cuando lo necesites.</h2>
    </div>
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-2">
      <Card className="border-border/70">
        <CardHeader><CardTitle>Plan Gratis <span className="ml-2 text-primary">$0</span></CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {['Comparador Radar hasta 2 activos', 'Matriz de correlación hasta 4 activos', 'Múltiplos fundamentales esenciales', '3 Síntesis con IA por día'].map((item) => (
            <p key={item} className="flex gap-2 text-sm text-muted-foreground"><Check className="size-4 shrink-0 text-primary" />{item}</p>
          ))}
          <Button variant="outline" asChild className="mt-5 w-full"><Link to="/register">Crear cuenta gratis</Link></Button>
        </CardContent>
      </Card>
      <Card className="border-primary/50 bg-primary/[0.03]">
        <CardHeader>
          <div className="mb-2 flex items-center justify-between"><CardTitle>Plan Pro / Comunidad</CardTitle><Badge>Pro</Badge></div>
        </CardHeader>
        <CardContent className="space-y-3">
          {['Comparación múltiple', 'Matriz de cartera completa', 'Historial extendido', 'Filtro avanzado de CEDEARs', 'Price Targets en tiempo real', 'Síntesis IA ilimitadas'].map((item) => (
            <p key={item} className="flex gap-2 text-sm text-muted-foreground"><Check className="size-4 shrink-0 text-primary" />{item}</p>
          ))}
          <p className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-300">Bonificado 100% para clientes con cuenta vinculada a nuestra asesoría en IOL</p>
          <Button asChild className="mt-5 w-full"><Link to="/plans">Ver opciones Pro</Link></Button>
        </CardContent>
      </Card>
    </div>
  </section>
);
