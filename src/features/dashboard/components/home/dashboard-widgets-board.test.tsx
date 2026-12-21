import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardWidgetsBoard } from './dashboard-widgets-board';

vi.mock('../../../../hooks/use-auth', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, profile: { id: 'user-1' } }),
}));

vi.mock('../../../../hooks/use-watchlist', () => ({
  useWatchlist: () => ({
    data: [{ id: 'watch-1', user_id: 'user-1', symbol: 'NVDA', list_name: 'General', added_at: '2026-01-01' }],
    isLoading: false,
    isError: false,
  }),
  useWatchlistMutations: () => ({
    addToWatchlist: { mutate: vi.fn(), isPending: false },
    removeFromWatchlist: { mutate: vi.fn() },
  }),
}));

vi.mock('../../../../hooks/use-portfolio', () => ({
  usePortfolio: () => ({
    holdings: [],
    portfolioData: {},
    loading: false,
    error: null,
    currentPortfolio: null,
  }),
}));

vi.mock('../../../../features/alerts/hooks/use-alerts', () => ({
  usePriceAlerts: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock('../../../../features/watchlist/hooks/use-watchlist-quotes', () => ({
  useWatchlistQuotes: () => ({
    data: { quotes: new Map([['NVDA', { price: { value: 150 }, changePercent: { value: 1.25 } }]]) },
    isLoading: false,
    isError: false,
  }),
}));

vi.mock('../../../../services/api/yahoo-finance-api', () => ({
  fetchYahooMarketQuotes: vi.fn().mockResolvedValue({ quotes: [] }),
  fetchYahooMarketScreener: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../../services/api/data912-fixed-income-api', () => ({
  fetchData912FixedIncome: vi.fn().mockResolvedValue({
    fetchedAt: '2026-01-01T00:00:00.000Z',
    sovereign: [],
    corporate: [{
      symbol: 'YPFD',
      q_bid: 10,
      px_bid: 100,
      px_ask: 102,
      q_ask: 10,
      v: 1_000_000,
      q_op: 10,
      c: 101,
      pct_change: 1.2,
    }],
    errors: { sovereign: null, corporate: null },
  }),
}));

vi.mock('../../../../services/api/fixed-income-sheet-api', () => ({
  fetchFixedIncomeSheet: vi.fn().mockResolvedValue({
    fetchedAt: '2026-01-01T00:00:00.000Z',
    contracts: [],
    errors: [],
  }),
}));

vi.mock('../../../../services/api/news-api', () => ({
  fetchNewsByCategory: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../../../hooks/use-config', () => ({
  useConfig: () => ({ news: {} }),
}));

function renderBoard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DashboardWidgetsBoard />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DashboardWidgetsBoard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates existing layouts and adds the new useful widgets', async () => {
    localStorage.setItem('findash:home-widgets:user-1', JSON.stringify({
      order: ['news', 'watchlist', 'movers', 'market'],
      symbols: ['NVDA', 'GGAL'],
    }));
    const { container } = renderBoard();

    await waitFor(() => {
      const headings = Array.from(container.querySelectorAll('[role="heading"][aria-level="3"]')).map((heading) => heading.textContent);
      expect(headings).toEqual([
        'Noticias del mercado',
        'Watchlist',
        'Mayores movimientos',
        'Índices principales',
        'Movimiento de portafolio',
        'Renta fija favorita',
        'Alertas activas',
      ]);
    });
    expect(await screen.findByText('NVDA')).toBeTruthy();
    expect(await screen.findByText('Todavía no hay posiciones para mostrar.')).toBeTruthy();
    expect(await screen.findByText('No tenés alertas activas.')).toBeTruthy();
    expect(await screen.findByText('Elegí bonos soberanos u ONs para seguirlos en tu inicio.')).toBeTruthy();
    expect(await screen.findByText('No hay noticias disponibles por el momento.')).toBeTruthy();
  });

  it('lets users drag a widget to a new slot and persists its order', async () => {
    const { container } = renderBoard();
    const handle = await screen.findByRole('button', { name: 'Arrastrar Watchlist para cambiar su ubicación' });
    const portfolioCard = container.querySelector('[data-widget-card="portfolio"]');
    expect(portfolioCard).not.toBeNull();

    fireEvent.dragStart(handle, {
      dataTransfer: { effectAllowed: '', setData: vi.fn() },
    });
    fireEvent.drop(portfolioCard as HTMLElement, { clientX: 0, clientY: 0 });

    await waitFor(() => {
      const headings = Array.from(container.querySelectorAll('[role="heading"][aria-level="3"]')).map((heading) => heading.textContent);
      expect(headings.slice(0, 4)).toEqual([
        'Mayores movimientos',
        'Noticias del mercado',
        'Watchlist',
        'Movimiento de portafolio',
      ]);
      const saved = JSON.parse(localStorage.getItem('findash:home-widgets:user-1') ?? '{}') as { order?: string[]; version?: number };
      expect(saved.order?.indexOf('watchlist')).toBe(2);
      expect(saved.version).toBe(2);
    });
  });

  it('lets signed-in users hide, add, and keyboard-reorder widgets', async () => {
    const { container } = renderBoard();
    const headings = () => Array.from(container.querySelectorAll('[role="heading"][aria-level="3"]')).map((heading) => heading.textContent);

    expect(headings()).toEqual([
      'Watchlist',
      'Mayores movimientos',
      'Noticias del mercado',
      'Movimiento de portafolio',
      'Renta fija favorita',
      'Alertas activas',
      'Índices principales',
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Mover Noticias del mercado hacia arriba' }));
    await waitFor(() => expect(headings().slice(0, 3)).toEqual(['Watchlist', 'Noticias del mercado', 'Mayores movimientos']));

    fireEvent.click(screen.getByRole('button', { name: 'Quitar widget Índices principales' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Agregar widget' }), { target: { value: 'indices' } });
    await waitFor(() => expect(headings()).toContain('Índices principales'));

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('findash:home-widgets:user-1') ?? '{}') as { order?: string[] };
      expect(saved.order).toEqual(['watchlist', 'news', 'movers', 'portfolio', 'fixed-income', 'alerts', 'indices']);
    });
  });

  it('lets users select fixed-income favorites and persists them per account', async () => {
    renderBoard();
    await screen.findByRole('option', { name: 'YPFD' });
    const selector = await screen.findByRole('combobox', { name: 'Elegir bono u ON favorita' });

    fireEvent.change(selector, { target: { value: 'YPFD' } });
    fireEvent.click(screen.getByRole('button', { name: 'Agregar bono favorito' }));

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem('findash:home-widgets:user-1') ?? '{}') as { fixedIncomeSymbols?: string[] };
      expect(saved.fixedIncomeSymbols).toEqual(['YPFD']);
    });
  });
});
