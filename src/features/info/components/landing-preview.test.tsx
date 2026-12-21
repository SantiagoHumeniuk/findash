import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LandingPreview } from './landing-preview';

vi.mock('../../../services/api/yahoo-finance-api', () => ({
  fetchYahooMarketQuotes: vi.fn().mockResolvedValue({
    quotes: [
      { symbol: 'NVDA', name: 'NVIDIA', price: { value: 100 }, changePercent: { value: 1.2 }, dayLow: { value: 98 }, dayHigh: { value: 102 }, yearLow: { value: 70 }, yearHigh: { value: 120 }, priceAvg50: { value: 95 }, priceAvg200: { value: 90 } },
      { symbol: 'AMD', name: 'AMD', price: { value: 150 }, changePercent: { value: -0.5 }, dayLow: { value: 148 }, dayHigh: { value: 152 }, yearLow: { value: 100 }, yearHigh: { value: 180 }, priceAvg50: { value: 145 }, priceAvg200: { value: 140 } },
      { symbol: 'AVGO', name: 'Broadcom', price: { value: 200 }, changePercent: { value: 0.8 }, dayLow: { value: 198 }, dayHigh: { value: 203 }, yearLow: { value: 140 }, yearHigh: { value: 220 }, priceAvg50: { value: 190 }, priceAvg200: { value: 180 } },
    ],
  }),
}));

describe('LandingPreview', () => {
  it('updates the chosen analysis target when users toggle the live radar assets', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LandingPreview />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await screen.findByText('Datos actuales');
    fireEvent.click(screen.getByRole('button', { name: /NVDA/ }));
    fireEvent.click(screen.getByRole('button', { name: /AVGO/ }));

    expect(screen.getByRole('link', { name: /Ver análisis de AMD/ })).toHaveAttribute('href', '/asset/AMD');
    expect(screen.getByRole('img', { name: 'Radar de métricas reales para AMD' })).toBeInTheDocument();
  });
});
