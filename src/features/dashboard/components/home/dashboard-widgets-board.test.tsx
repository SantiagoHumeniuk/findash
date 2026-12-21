import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardWidgetsBoard } from './dashboard-widgets-board';

vi.mock('../../../../hooks/use-auth', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, profile: { id: 'user-1' } }),
}));

vi.mock('../../../../hooks/use-config', () => ({
  useConfig: () => ({ news: {} }),
}));

vi.mock('../../../../services/api/yahoo-finance-api', () => ({
  fetchYahooMarketQuotes: vi.fn().mockResolvedValue({ quotes: [] }),
}));

vi.mock('../../../../services/api/news-api', () => ({
  fetchNewsByCategory: vi.fn().mockResolvedValue([]),
}));

describe('DashboardWidgetsBoard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('rehydrates the saved widget order for the signed-in user', async () => {
    localStorage.setItem('findash:home-widgets:user-1', JSON.stringify({
      order: ['news', 'watchlist'],
      symbols: ['NVDA', 'GGAL'],
    }));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardWidgetsBoard />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      const widgetHeadings = Array.from(container.querySelectorAll('[role="heading"][aria-level="3"]')).map((heading) => heading.textContent);
      expect(widgetHeadings).toEqual(['Noticias', 'Mis activos']);
    });
  });

  it('lets signed-in users reorder, hide, and add widgets while saving the layout', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardWidgetsBoard />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await screen.findByRole('heading', { name: 'Tu mercado, a tu manera' });
    const widgetHeadings = () => Array.from(container.querySelectorAll('[role="heading"][aria-level="3"]')).map((heading) => heading.textContent);
    expect(widgetHeadings()).toEqual(['Mis activos', 'Acciones destacadas', 'Noticias', 'Pulso del mercado']);

    fireEvent.click(screen.getByRole('button', { name: 'Mover Noticias hacia arriba' }));
    await waitFor(() => expect(widgetHeadings()).toEqual(['Mis activos', 'Noticias', 'Acciones destacadas', 'Pulso del mercado']));

    fireEvent.click(screen.getByRole('button', { name: 'Quitar widget Pulso del mercado' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Agregar widget' }), { target: { value: 'market' } });
    await waitFor(() => expect(widgetHeadings()).toContain('Pulso del mercado'));

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('findash:home-widgets:user-1') ?? '{}') as { order?: string[] };
      expect(saved.order).toEqual(['watchlist', 'news', 'movers', 'market']);
    });
  });
});
