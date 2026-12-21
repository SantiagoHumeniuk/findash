// src/features/info/pages/info-page.tsx

import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/use-auth';
import { useConfig } from '../../../hooks/use-config';
import { isInfoPageConfig } from '../lib/type-guards';
import { Button } from '../../../components/ui/button';
import { LandingPreview } from '../components/landing-preview';
import { LandingBento } from '../components/landing-bento';
import { LandingMetrics } from '../components/landing-metrics';
import { PlansSection } from '../components/plans-section';
import { LandingFooter } from '../components/landing-footer';
import { LandingWidgets } from '../components/landing-widgets';

/**
 * Página pública principal de FinDash.
 *
 * Presenta una vista previa interactiva, las herramientas nucleares, cobertura
 * técnica, planes transparentes y el cierre legal requerido.
 */
const InfoPage: React.FC = () => {
  const { user } = useAuth();
  const config = useConfig();

  // Validación defensiva de la configuración
  if (!config || typeof config !== 'object' || config === null || !('infoPage' in config)) {
    return <div className="p-4">Cargando...</div>;
  }

  const infoPageRaw = (config as unknown as Record<string, unknown>).infoPage;
  if (!isInfoPageConfig(infoPageRaw)) {
    return <div className="p-4">Cargando...</div>;
  }

  const isLoggedIn = !!user;

  return (
    <div className="flex flex-col">
      <section id="como-funciona" className="mx-auto grid min-h-[680px] max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-2 lg:px-8">
        <div>
          <div className="mb-6 inline-flex rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            ✨ Nuevo: Comparador Radar + Síntesis con IA para acciones y CEDEARs
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            FinDash: Compará acciones y armá tu cartera con datos, no con intuición.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Analizá múltiplos fundamentales, medí la correlación real de tus activos y obtené síntesis comparativas con IA en segundos. Pensado para inversores que buscan claridad profesional.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link to={isLoggedIn ? '/inicio' : '/register'}>Crear cuenta gratis</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to={isLoggedIn ? '/inicio' : '/login'}>Probar demo en vivo</Link>
            </Button>
          </div>
        </div>
        <LandingPreview />
      </section>

      <LandingWidgets />
      <LandingBento />
      <LandingMetrics />
      <PlansSection />

      <section className="px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl rounded-2xl border border-primary/20 bg-primary/[0.04] p-8 text-center sm:p-12">
          <h2 className="text-3xl font-bold sm:text-4xl">Llevá tu análisis bursátil al siguiente nivel.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            Creá tu cuenta gratuita en menos de un minuto y empezá a evaluar tu cartera con datos objetivos.
          </p>
          <Button size="lg" asChild className="mt-7">
            <Link to={isLoggedIn ? '/inicio' : '/register'}>Crear Cuenta Gratis</Link>
          </Button>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
};

export default InfoPage;