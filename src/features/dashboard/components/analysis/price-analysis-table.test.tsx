import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import type { AssetData } from '../../../../types/dashboard';
import { fetchYahooHistory } from '../../../../services/api/yahoo-finance-api';
import { PriceAnalysisTable } from './price-analysis-table';

vi.mock('../../../../components/ui/theme-provider', () => ({
  useTheme: () => ({ theme: 'light' }),
}));
vi.mock('../../../../components/ui/asset-logo', () => ({ AssetLogo: () => null }));
vi.mock('../../../../hooks/use-prefetch-asset', () => ({
  usePrefetchAsset: () => ({ prefetchAssetIfNotCached: vi.fn() }),
}));
vi.mock('../../../../hooks/use-plan-feature', () => ({
  usePlanFeature: () => ({ hasAccess: true, upgradeMessage: '' }),
}));
vi.mock('../../../../hooks/use-us-market-session', () => ({
  useUsMarketSession: () => ({ phase: 'pre-market' }),
}));
vi.mock('../../../portfolio/components', () => ({ AddTransactionModal: () => null }));
vi.mock('../../../../utils/export-pdf', () => ({ exportToPdf: vi.fn() }));
vi.mock('../../../../services/api/yahoo-finance-api', () => ({
  fetchYahooHistory: vi.fn().mockResolvedValue({ currency: 'USD', history: [] }),
}));

function renderTable(element: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('PriceAnalysisTable', () => {
  it('shows the selected asset daily variation and extended price in its card', () => {
    const asset = {
      profile: { symbol: 'AAPL', companyName: 'Apple', image: '', currency: 'USD' },
      quote: { symbol: 'AAPL', name: 'Apple', price: 100, change: 1, changePercentage: 1 },
      historicalReturns: [],
      stockPriceChange: {},
      priceTargetConsensus: {},
    } as unknown as AssetData;
    const quote = {
      symbol: 'AAPL',
      name: 'Apple',
      price: { value: 100 },
      change: { value: 1 },
      changePercent: { value: 1 },
      preMarketPrice: { value: 105 },
      preMarketChange: { value: 6 },
      preMarketChangePercent: { value: 6 },
    };

    renderTable(<PriceAnalysisTable assets={[asset]} dailyQuotes={[quote]} />);

    expect(screen.getByText('Variación diaria · Acción USA')).toBeInTheDocument();
    expect(screen.getByText(/Pre-market/)).toBeInTheDocument();
    expect(screen.getByText('+6.00%')).toBeInTheDocument();
    expect(screen.getByText('$105.00')).toBeInTheDocument();
  });

  it('shows only the USD CEDEAR variation and price when that view is selected', async () => {
    const asset = {
      profile: { symbol: 'AAPL', companyName: 'Apple', image: '', currency: 'USD' },
      quote: { symbol: 'AAPL', name: 'Apple', price: 100, change: 1, changePercentage: 1 },
      historicalReturns: [],
      stockPriceChange: {},
      priceTargetConsensus: {},
    } as unknown as AssetData;

    renderTable(
      <PriceAnalysisTable
        assets={[asset]}
        dailyQuotes={[]}
        dailyCedearQuotes={[{
          underlyingSymbol: 'AAPL',
          cedearSymbol: 'AAPLD',
          priceUsd: 18,
          changePercentUsd: 2.8,
        }]}
      />,
    );

    expect(screen.getByText('Variación diaria · Acción USA')).toBeInTheDocument();
    expect(screen.getByText('Cotización USA · USD')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Vista de cotización' }), { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'CEDEAR (USD)' }));

    expect(await screen.findByText('Variación diaria · CEDEAR USD')).toBeInTheDocument();
    expect(screen.queryByText('Variación diaria · Acción USA')).not.toBeInTheDocument();
    expect(screen.getByText('Cotización CEDEAR AAPLD · USD')).toBeInTheDocument();
    expect(screen.getByText('$18.00')).toBeInTheDocument();
    expect(screen.getByText('AAPLD · Última rueda BYMA')).toBeInTheDocument();
  });

  it('falls back to the underlying view when the USD CEDEAR variation is invalid', () => {
    const asset = {
      profile: { symbol: 'AAPL', companyName: 'Apple', image: '', currency: 'USD' },
      quote: { symbol: 'AAPL', name: 'Apple', price: 100, change: 1, changePercentage: 1 },
      historicalReturns: [],
      stockPriceChange: {},
      priceTargetConsensus: {},
    } as unknown as AssetData;

    renderTable(
      <PriceAnalysisTable
        assets={[asset]}
        dailyCedearQuotes={[{
          underlyingSymbol: 'AAPL',
          cedearSymbol: 'AAPLD',
          priceUsd: 18,
          changePercentUsd: -100,
        }]}
      />,
    );

    expect(screen.getByText('Variación diaria · Acción USA')).toBeInTheDocument();
    expect(screen.getByText('Cotización USA · USD')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Vista de cotización' })).toBeDisabled();
  });

  it('uses the USD CEDEAR history for monthly, annual, and volatility metrics', async () => {
    const asset = {
      profile: { symbol: 'AAPL', companyName: 'Apple', image: '', currency: 'USD' },
      quote: { symbol: 'AAPL', name: 'Apple', price: 100, change: 1, changePercentage: 1 },
      historicalReturns: [],
      stockPriceChange: {},
      priceTargetConsensus: {},
    } as unknown as AssetData;
    const history = Array.from({ length: 400 }, (_, index) => {
      const date = new Date(Date.UTC(2024, 0, index + 1)).toISOString().slice(0, 10);
      const close = 10 + index / 10;
      return { date, open: close, high: close, low: close, close, volume: 0 };
    });
    vi.mocked(fetchYahooHistory).mockResolvedValueOnce({
      symbol: 'AAPLD.BA',
      name: 'Apple CEDEAR USD',
      currency: 'USD',
      history,
      cachedAt: null,
    });

    renderTable(
      <PriceAnalysisTable
        assets={[asset]}
        dailyCedearQuotes={[{
          underlyingSymbol: 'AAPL',
          cedearSymbol: 'AAPLD',
          priceUsd: 18,
          changePercentUsd: 2.8,
        }]}
      />,
    );

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Vista de cotización' }), { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'CEDEAR (USD)' }));

    expect(await screen.findByText('Variación mensual · CEDEAR USD')).toBeInTheDocument();
    expect(screen.getByText('Variación anual · CEDEAR USD')).toBeInTheDocument();
    expect(screen.getByText('Volatilidad · CEDEAR USD')).toBeInTheDocument();
  });
});
