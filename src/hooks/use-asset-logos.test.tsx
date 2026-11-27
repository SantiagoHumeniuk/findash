import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useAssetLogos } from './use-asset-logos';

const fetchYahooLogos = vi.hoisted(() => vi.fn());

vi.mock('../services/api/yahoo-finance-api', () => ({ fetchYahooLogos }));

describe('useAssetLogos', () => {
  it('keeps already-loaded logos visible while fetching an added ticker', async () => {
    let finishFetch: ((value: Record<string, string | null>) => void) | undefined;
    fetchYahooLogos
      .mockResolvedValueOnce({ AAPL: 'https://logos.test/aapl.png' })
      .mockImplementationOnce(() => new Promise((resolve) => { finishFetch = resolve; }));

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const { result, rerender } = renderHook(
      ({ symbols }: { symbols: string[] }) => useAssetLogos(symbols),
      { initialProps: { symbols: ['AAPL'] }, wrapper },
    );

    await waitFor(() => expect(result.current.AAPL).toBe('https://logos.test/aapl.png'));
    rerender({ symbols: ['AAPL', 'MSFT'] });

    expect(result.current.AAPL).toBe('https://logos.test/aapl.png');
    finishFetch?.({ AAPL: 'https://logos.test/aapl.png', MSFT: 'https://logos.test/msft.png' });
    queryClient.clear();
  });
});
