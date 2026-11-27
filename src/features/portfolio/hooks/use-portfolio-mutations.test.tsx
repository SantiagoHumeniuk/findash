import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AssetData } from '../../../types/dashboard';
import type { Portfolio, Transaction } from '../../../types/portfolio';
import { usePortfolioMutations } from './use-portfolio-mutations';

vi.mock('../../../hooks/use-auth', () => ({
    useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('../../../lib/supabase', () => ({
    supabase: {
        from: () => ({
            insert: () => ({
                select: () => ({
                    single: () => Promise.resolve({
                        data: {
                            id: 2,
                            user_id: 'user-1',
                            portfolio_id: 1,
                            symbol: 'TEST',
                            quantity: 1,
                            purchase_price: 10,
                            purchase_date: '2025-01-01',
                            transaction_type: 'buy',
                        },
                        error: null,
                    }),
                }),
            }),
        }),
    },
}));

describe('usePortfolioMutations', () => {
    it('applies the optimistic transaction to the active portfolio query key', async () => {
        const queryClient = new QueryClient({
            defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        });
        const cedearRatios = { TEST: 2 };
        const portfolioQueryKey = ['portfolio', 'user-1', cedearRatios] as const;
        const initialData = {
            transactions: [] as Transaction[],
            portfolioData: {} as Record<string, AssetData>,
            portfolios: [] as Portfolio[],
        };
        queryClient.setQueryData(portfolioQueryKey, initialData);

        const wrapper = ({ children }: PropsWithChildren) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        );
        const { result } = renderHook(() => usePortfolioMutations(portfolioQueryKey), { wrapper });

        await act(async () => {
            await result.current.addTransaction.mutateAsync({
                portfolio_id: 1,
                symbol: 'TEST',
                quantity: 1,
                purchase_price: 10,
                purchase_date: '2025-01-01',
                transaction_type: 'buy',
                userId: 'user-1',
            });
        });

        expect(queryClient.getQueryData<typeof initialData>(portfolioQueryKey)?.transactions).toHaveLength(1);
        expect(queryClient.getQueryData<typeof initialData>(portfolioQueryKey)?.transactions[0]).toMatchObject({
            symbol: 'TEST',
            user_id: 'user-1',
        });
        queryClient.clear();
    });
});
