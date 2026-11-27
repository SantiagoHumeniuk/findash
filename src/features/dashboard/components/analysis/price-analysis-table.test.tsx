import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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

    render(
      <MemoryRouter>
        <PriceAnalysisTable assets={[asset]} dailyQuotes={[quote]} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Variación USA')).toBeInTheDocument();
    expect(screen.getByText(/Pre-market/)).toBeInTheDocument();
    expect(screen.getByText('+6.00%')).toBeInTheDocument();
    expect(screen.getByText('$105.00')).toBeInTheDocument();
  });

  it('shows both variations and switches the displayed price to the local CEDEAR', async () => {
    const asset = {
      profile: { symbol: 'AAPL', companyName: 'Apple', image: '', currency: 'USD' },
      quote: { symbol: 'AAPL', name: 'Apple', price: 100, change: 1, changePercentage: 1 },
      historicalReturns: [],
      stockPriceChange: {},
      priceTargetConsensus: {},
    } as unknown as AssetData;

    render(
      <MemoryRouter>
        <PriceAnalysisTable
          assets={[asset]}
          dailyQuotes={[]}
          dailyCedearQuotes={[{
            underlyingSymbol: 'AAPL',
            cedearSymbol: 'AAPLD',
            price: 18_000,
            changePercent: 2.8,
          }]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Variación USA')).toBeInTheDocument();
    expect(screen.getByText('Variación CEDEAR')).toBeInTheDocument();
    expect(screen.getByText('+2.80%')).toBeInTheDocument();
    expect(screen.getByText('AAPLD · BYMA')).toBeInTheDocument();
    expect(screen.getByText('Cotización USA · USD')).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Vista de cotización' }), { key: 'ArrowDown' });
    fireEvent.click(await screen.findByRole('option', { name: 'CEDEAR (BYMA)' }));

    expect(screen.getByText('Cotización CEDEAR · ARS')).toBeInTheDocument();
    expect(screen.getByText(/18\.000,00/)).toBeInTheDocument();
    expect(screen.getByText('AAPLD · Última rueda BYMA · Vista seleccionada')).toBeInTheDocument();
  });
});
