import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Button } from '../ui/button';
import { ThemeProvider } from '../ui/theme-provider';
import { AnimatedBackground } from '../ui/animated-background';
import { useAuth } from '../../hooks/use-auth';

/**
 * Layout público de FinDash.
 *
 * Renderiza navegación limpia para landing y páginas legales, sin el shell lateral
 * ni controles exclusivos de la aplicación autenticada.
 */
export const MarketingLayout: React.FC = () => {
  const { user, isLoaded } = useAuth();

  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <AnimatedBackground variant="hero" className="min-h-screen text-foreground">
        <div className="min-h-screen">
          <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-xl">
            <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8" aria-label="Navegación principal">
              <Link to={user ? '/inicio' : '/'} className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <img src="/logo-128.png" alt="" width="32" height="32" className="size-8 object-contain" />
                <span>FinDash</span>
              </Link>

              <div className="hidden items-center gap-7 md:flex">
                <a href="/#herramientas" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Herramientas</a>
                <a href="/#como-funciona" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Cómo funciona</a>
                <a href="/#planes" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Planes</a>
              </div>

              <div className="flex items-center gap-2">
                {!user && isLoaded && (
                  <Button variant="ghost" asChild className="hidden sm:inline-flex">
                    <Link to="/login">Iniciar sesión</Link>
                  </Button>
                )}
                <Button asChild>
                  <Link to={user ? '/inicio' : '/register'}>{user ? 'Mi inicio' : 'Crear cuenta gratis'}</Link>
                </Button>
              </div>
            </nav>
          </header>

          <main className="overflow-x-hidden">
            <Outlet />
          </main>
        </div>
      </AnimatedBackground>
    </ThemeProvider>
  );
};
