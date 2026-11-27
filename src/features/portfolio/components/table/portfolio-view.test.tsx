import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AssetData } from '../../../../types/dashboard';
import type { HoldingWithMetrics } from '../../../../types/portfolio';
import { PortfolioView } from './portfolio-view';

const mocks = vi.hoisted(() => ({
  fetchYahooMarketQuotes: vi.fn().mockResolvedValue({ fetchedAt: '', quotes: [] }),
  fetchIolMarketData: vi.fn().mockResolvedValue([] as unknown[]),
}));

vi.mock('../../../../components/ui/asset-logo', () => ({ AssetLogo: () => null }));
vi.mock('../../lib/advisory-engine', () => ({ generateAdvisory: () => ({}) }));
vi.mock('../modals/recommendation-modal', () => ({ RecommendationModal: () => null }));
vi.mock('../../../../services/api/yahoo-finance-api', () => ({
  fetchYahooMarketQuotes: mocks.fetchYahooMarketQuotes,
}));
vi.mock('../../../../services/api/iol-market-data-api', () => ({
  fetchIolMarketData: mocks.fetchIolMarketData,
}));
vi.mock('../../../../hooks/use-ccl-rate', () => ({
  useCclRate: () => ({ data: { rate: 2_000 } }),
}));

describe('PortfolioView', () => {
  it('shows positions by default and lets users open the transaction history', async () => {
    const assetData = {
      profile: { symbol: 'GOOGL', companyName: 'Alphabet', image: '', industry: 'Technology' },
      quote: { symbol: 'GOOGL', name: 'Alphabet', price: 180, change: 0, changePercentage: 0 },
      localMarket: { kind: 'cedear', arsPrice: 11_200, ccl: 1_812.3, impliedCcl: 1_812.3, fetchedAt: '2026-01-01' },
    } as AssetData;
    const holding = {
      symbol: 'GOOGL',
      quantity: 1,
      totalCost: 150,
      avgPurchasePrice: 150,
      assetData,
      currentPrice: 180,
      marketValue: 180,
      pl: 30,
      plPercent: 20,
      holdingDays: 10,
    } as HoldingWithMetrics;

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PortfolioView
            holdings={[holding]}
            transactions={[]}
            portfolioData={{ GOOGL: assetData }}
            onDeleteAsset={vi.fn()}
            onAddMore={vi.fn()}
            onSell={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const assetLinks = screen.getAllByRole('link', { name: 'Ver detalle de GOOGL' });
    expect(assetLinks).toHaveLength(2);
    assetLinks.forEach(link => expect(link).toHaveAttribute('href', '/asset/GOOGL'));
    expect(screen.getByRole('tab', { name: /Posiciones abiertas 1/ })).toHaveAttribute('data-state', 'active');
    expect(screen.getByText('Total valorizado')).toBeInTheDocument();
    expect(screen.queryByText(/CCL implícito/)).not.toBeInTheDocument();
    expect(screen.queryByText('CEDEAR')).not.toBeInTheDocument();
    const transactionsTab = screen.getByRole('tab', { name: /Historial de transacciones 0/ });
    expect(transactionsTab).toBeInTheDocument();
    expect(screen.getAllByRole('row')[1]).toHaveClass('hover:bg-primary/10');

    fireEvent.mouseDown(transactionsTab, { button: 0, ctrlKey: false });
    expect(await screen.findByText('Todavía no hay transacciones en este portafolio.')).toBeInTheDocument();
  });

  it('shows daily variation in the positions table and aligns total G/P percentage in its own column', () => {
    const assetData = {
      profile: { symbol: 'GOOGL', companyName: 'Alphabet', image: '', industry: 'Technology' },
      quote: { symbol: 'GOOGL', name: 'Alphabet', price: 180, change: 2, changePercentage: 1.12 },
    } as AssetData;
    const holding = {
      symbol: 'GOOGL',
      quantity: 1,
      totalCost: 150,
      avgPurchasePrice: 150,
      assetData,
      currentPrice: 180,
      marketValue: 180,
      pl: 30,
      plPercent: 20,
      holdingDays: 10,
    } as HoldingWithMetrics;

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PortfolioView
            holdings={[holding]}
            transactions={[]}
            portfolioData={{ GOOGL: assetData }}
            onDeleteAsset={vi.fn()}
            onAddMore={vi.fn()}
            onSell={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('columnheader', { name: /Variación diaria/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Variación diaria' })).not.toBeInTheDocument();
    const totalRow = screen.getByRole('row', { name: /Total · 1 posición/ });
    const totalCells = within(totalRow).getAllByRole('cell');
    expect(within(totalCells[3]).getByText('$30.00')).toBeInTheDocument();
    expect(within(totalCells[4]).getByText('20.00%')).toBeInTheDocument();
    expect(within(totalCells[5]).getByText('$2.00')).toBeInTheDocument();
    expect(within(totalCells[5]).getByText('1.12%')).toBeInTheDocument();
  });

  it('uses the IOL CEDEAR variation instead of the US underlying variation for portfolio positions', async () => {
    const updatedAt = new Date().toISOString();
    mocks.fetchIolMarketData.mockReset().mockResolvedValue([{
      request: { symbol: 'NVDA', market: 'BCBA', term: 'T0' },
      quote: {
        currency: 'ARS',
        currentPrice: 2_000,
        closePrice: 1_900,
        changePercent: 5,
        lastUpdated: updatedAt,
      },
      topOfBook: {
        bid: { price: 1_990, size: 10 },
        ask: { price: 2_010, size: 10 },
        lastUpdated: updatedAt,
      },
    }]);
    const assetData = {
      profile: { symbol: 'NVDA', companyName: 'NVIDIA', image: '', industry: 'Technology' },
      quote: { symbol: 'NVDA', name: 'NVIDIA', price: 10, change: 0.1, changePercentage: 1 },
      localMarket: {
        kind: 'cedear',
        arsPrice: 2_000,
        ccl: 2_000,
        cedearRatio: 10,
        cedearSymbol: 'NVDA',
        dailyChangePercent: 4,
        fetchedAt: updatedAt,
        source: 'IOL',
      },
    } as AssetData;
    const holding = {
      symbol: 'NVDA',
      quantity: 0.1,
      totalCost: 0.8,
      avgPurchasePrice: 8,
      localMarketCostBasis: 1_600,
      assetData,
      currentPrice: 10,
      marketValue: 1,
      pl: 0.2,
      plPercent: 25,
      holdingDays: 10,
    } as HoldingWithMetrics;

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PortfolioView
            holdings={[holding]}
            transactions={[]}
            portfolioData={{ NVDA: assetData }}
            onDeleteAsset={vi.fn()}
            onAddMore={vi.fn()}
            onSell={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findAllByText('5.00%')).not.toHaveLength(0);
    expect(screen.queryByText('1.00%')).not.toBeInTheDocument();
    expect(mocks.fetchIolMarketData).toHaveBeenCalledWith([
      { symbol: 'NVDA', market: 'BCBA', term: 'T0' },
    ]);
  });

  it('uses the portfolio quote for BMA.BA instead of requesting the local ticker from Yahoo', () => {
    mocks.fetchYahooMarketQuotes.mockClear();
    const assetData = {
      profile: { symbol: 'BMA.BA', companyName: 'Banco Macro', image: '', currency: 'USD' },
      quote: { symbol: 'BMA.BA', name: 'Banco Macro', price: 8.72, change: 0.22, changePercentage: 2.59 },
      localMarket: { kind: 'stock', arsPrice: 13_080, ccl: 1_500, fetchedAt: '2026-01-01' },
    } as AssetData;
    const holding = {
      symbol: 'BMA.BA',
      quantity: 10,
      totalCost: 80,
      avgPurchasePrice: 8,
      assetData,
      currentPrice: 8.72,
      marketValue: 87.2,
      pl: 7.2,
      plPercent: 9,
      holdingDays: 10,
    } as HoldingWithMetrics;

    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter>
          <PortfolioView
            holdings={[holding]}
            transactions={[]}
            portfolioData={{ 'BMA.BA': assetData }}
            onDeleteAsset={vi.fn()}
            onAddMore={vi.fn()}
            onSell={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getAllByText('2.59%')).not.toHaveLength(0);
    expect(mocks.fetchYahooMarketQuotes).not.toHaveBeenCalled();
  });
});
