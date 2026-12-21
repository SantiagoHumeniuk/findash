import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import type { AssetData } from '../../../../types/dashboard';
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

function renderTable(element: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{element}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('PriceAnalysisTable', () => {
  it('shows only the US stock quote and daily variation in its card', () => {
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
    expect(screen.getByText('Cotización USA · USD')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Vista de cotización' })).not.toBeInTheDocument();
    expect(screen.getByText(/Pre-market/)).toBeInTheDocument();
    expect(screen.getByText('+6.00%')).toBeInTheDocument();
    expect(screen.getByText('$105.00')).toBeInTheDocument();
  });
});
