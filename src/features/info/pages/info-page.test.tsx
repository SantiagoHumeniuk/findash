import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import InfoPage from './info-page';

vi.mock('../../../services/api/yahoo-finance-api', () => ({
  fetchYahooMarketQuotes: vi.fn().mockResolvedValue({ quotes: [] }),
}));

vi.mock('../../market-movers/services/market-movers-service', () => ({
  fetchGainers: vi.fn().mockResolvedValue([]),
  fetchLosers: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../services/api/news-api', () => ({
  fetchNewsByCategory: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../hooks/use-auth', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../../../hooks/use-config', () => ({
  useConfig: () => ({
    plans: {
      freeTierSymbols: ['NVDA', 'AMD', 'MSFT'],
      roleLimits: { basico: 5, plus: 150, premium: 500, administrador: 100000 },
      portfolioLimits: { basico: 1, plus: 10, premium: 30, administrador: 10000 },
      alertLimits: { basico: 3, plus: 50, premium: 250, administrador: 10000 },
    },
    dashboard: {
      maxTickersToCompare: { basico: 3, plus: 10, premium: 25, administrador: 50 },
    },
    payment: { pricing: { plus: 5000, premium: 10000 } },
    infoPage: {
      hero: {
        title: 'Inicio',
        subtitle: 'Descripción',
        cta: { loggedIn: 'Dashboard', loggedOut: 'Crear cuenta' },
      },
      features: { title: 'Funciones', subtitle: 'Descripción', items: [] },
      testimonial: {
        title: 'Lo que dicen nuestros usuarios',
        subtitle: 'Experiencias de la comunidad',
        opinions: [{
          name: 'Inversor de prueba',
          role: 'Usuario',
          avatar: '',
          comment: 'Comentario de prueba',
        }],
      },
      finalCta: {
        title: 'Empezá hoy',
        subtitle: 'Descripción',
        cta: { loggedIn: 'Ir al dashboard', loggedOut: 'Registrarme' },
      },
    },
  }),
}));

describe('InfoPage', () => {
  it('renders the landing page and live market widgets', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <InfoPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('heading', { name: /FinDash: Compará acciones/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Probar demo en vivo' })).toHaveAttribute('href', '/login');
    expect(screen.getByText('Acciones más seguidas')).toBeInTheDocument();
    expect(screen.getByText('Básico')).toBeInTheDocument();
    expect(screen.getByText('Plus')).toBeInTheDocument();
    expect(screen.getByText('Premium')).toBeInTheDocument();
    expect(screen.queryByText(/Bonificado 100%/)).not.toBeInTheDocument();
  });
});
