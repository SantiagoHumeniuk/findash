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
    expect(screen.getByText('Mercado en vivo')).toBeInTheDocument();
  });
});
