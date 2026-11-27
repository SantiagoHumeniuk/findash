// src/features/portfolio/components/table/portfolio-view.tsx

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '../../../../components/ui/table';
import { Card, CardContent, CardHeader } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { PlusCircle, MinusCircle, Trash2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../components/ui/tabs';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  flexRender,
  ColumnDef,
} from '@tanstack/react-table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../../../../components/ui/alert-dialog';
import { PortfolioViewProps } from '../../types/portfolio.types';
import { HoldingWithMetrics } from '../../../../types/portfolio';
import { formatCurrency, formatPercent } from '../../../../lib/utils';
import { calculateCedearDailyMovement, formatQuantity } from '../../lib/portfolio.utils';
import { AssetLogo } from '../../../../components/ui/asset-logo';

import { generateAdvisory } from '../../lib/advisory-engine';
import { RecommendationModal } from '../modals/recommendation-modal';
import { TransactionHistory } from './transaction-history';
import { fetchYahooMarketQuotes } from '../../../../services/api/yahoo-finance-api';
import type { MarketVariationItem } from '../../../market-movers/components/market-variation-section';
import { useUsMarketSession } from '../../../../hooks/use-us-market-session';
import { getMarketMovement } from '../../../../lib/us-market-session';
import { isLocalPortfolioSymbol } from '../../lib/local-assets';
import { usePortfolioCedearVariations } from '../../hooks/use-portfolio-cedear-variations';

interface HoldingDailyMovement {
  profitLoss: number | null;
  percent: number | null;
  previousMarketValue: number | null;
}

export const PortfolioView = React.memo(function PortfolioView({ holdings, transactions, portfolioData, onDeleteAsset, onAddMore, onSell }: PortfolioViewProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: 'marketValue', desc: true }]);
  const marketSession = useUsMarketSession();
  const { variations: cedearVariations, isError: cedearVariationIsError, hasQuoteErrors } = usePortfolioCedearVariations(holdings);
  const marketSymbols = useMemo(
    () => [...new Set(holdings.filter(({ symbol }) => !isLocalPortfolioSymbol(symbol)).map(({ symbol }) => symbol))],
    [holdings],
  );
  const marketVariation = useQuery({
    queryKey: ['portfolio-market-variation', marketSymbols],
    queryFn: async () => {
      const batches: string[][] = [];
      for (let index = 0; index < marketSymbols.length; index += 20) {
        batches.push(marketSymbols.slice(index, index + 20));
      }
      const responses = await Promise.all(batches.map((batch) => fetchYahooMarketQuotes(batch)));
      return responses.flatMap((response) => response.quotes);
    },
    enabled: marketSymbols.length > 0,
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });
  const marketVariationItems = useMemo<MarketVariationItem[]>(() => [
    ...holdings.flatMap(({ symbol, assetData }) => {
      if (!isLocalPortfolioSymbol(symbol)) return [];
      return [{
        symbol: symbol.replace(/\.BA$/, ''),
        name: assetData.profile.companyName,
        price: { value: assetData.quote.price },
        change: { value: assetData.quote.change },
        changePercent: { value: assetData.quote.changePercentage },
      }];
    }),
    ...(marketVariation.data ?? []).map((quote) => ({
      symbol: quote.symbol,
      name: quote.name,
      price: quote.price,
      change: quote.change,
      changePercent: quote.changePercent,
      preMarketPrice: quote.preMarketPrice,
      preMarketChange: quote.preMarketChange,
      preMarketChangePercent: quote.preMarketChangePercent,
      postMarketPrice: quote.postMarketPrice,
      postMarketChange: quote.postMarketChange,
      postMarketChangePercent: quote.postMarketChangePercent,
    })),
  ], [holdings, marketVariation.data]);
  const dailyMovementsBySymbol = useMemo<Map<string, HoldingDailyMovement>>(() => {
    const quotesBySymbol = new Map(marketVariationItems.map((quote) => [quote.symbol, quote]));

    return new Map<string, HoldingDailyMovement>(holdings.map((holding) => {
      const localMarket = holding.assetData.localMarket;
      if (localMarket?.kind === 'cedear') {
        const cedearMovement = calculateCedearDailyMovement(
          holding.quantity,
          cedearVariations.get(holding.symbol),
        );
        if (cedearMovement.profitLoss !== null) {
          return [holding.symbol, cedearMovement] as const;
        }
      }

      const symbol = holding.symbol.replace(/\.BA$/, '');
      const marketQuote = quotesBySymbol.get(symbol);
      const movement = marketQuote ? getMarketMovement(marketQuote, marketSession.phase) : null;
      const quote = holding.assetData.quote;
      const currentPrice = movement?.price ?? quote?.price ?? null;
      const changePercent = movement?.isExtended
        ? movement.changePercent
        : movement?.changePercent ?? quote?.changePercentage ?? null;
      const rawChange = movement?.isExtended
        ? movement.change
        : movement?.change ?? quote?.change ?? null;
      const change = typeof rawChange === 'number' && Number.isFinite(rawChange)
        ? rawChange
        : typeof changePercent === 'number' && Number.isFinite(changePercent) && changePercent > -100 && currentPrice !== null
          ? currentPrice - currentPrice / (1 + changePercent / 100)
          : null;

      return [holding.symbol, {
        profitLoss: change === null ? null : holding.quantity * change,
        percent: typeof changePercent === 'number' && Number.isFinite(changePercent) ? changePercent : null,
        previousMarketValue: change === null || currentPrice === null
          ? null
          : holding.quantity * (currentPrice - change),
      }] as const;
    }));
  }, [holdings, marketVariationItems, marketSession.phase, cedearVariations]);
  const totalMarketValue = useMemo(
    () => holdings.reduce((sum, holding) => sum + holding.marketValue, 0),
    [holdings],
  );
  const totalInvested = useMemo(
    () => holdings.reduce((sum, holding) => sum + holding.avgPurchasePrice * holding.quantity, 0),
    [holdings],
  );
  const totalPl = totalMarketValue - totalInvested;
  const totalPlPercent = totalInvested > 0 ? (totalPl / totalInvested) * 100 : 0;
  const totalDailyMovement = useMemo(() => {
    const movements = [...dailyMovementsBySymbol.values()];
    const complete = movements.every((movement) =>
      movement.profitLoss !== null && movement.previousMarketValue !== null,
    );
    if (!complete) return { profitLoss: null, percent: null };

    const profitLoss = movements.reduce((sum, movement) => sum + (movement.profitLoss ?? 0), 0);
    const previousMarketValue = movements.reduce((sum, movement) => sum + (movement.previousMarketValue ?? 0), 0);
    return {
      profitLoss,
      percent: previousMarketValue > 0 ? (profitLoss / previousMarketValue) * 100 : null,
    };
  }, [dailyMovementsBySymbol]);
  const maxAllocation = useMemo(
    () => Math.max(0, ...holdings.map((holding) => totalMarketValue > 0 ? (holding.marketValue / totalMarketValue) * 100 : 0)),
    [holdings, totalMarketValue],
  );

  const columns = useMemo<ColumnDef<HoldingWithMetrics>[]>(() => [
    {
      accessorKey: 'symbol',
      header: 'Activo',
      cell: ({ row }) => {
        const asset = row.original.assetData;
        const symbol = row.original.symbol;
        const assetSymbol = symbol.replace(/\.BA$/, '');
        const name = asset.profile?.companyName ?? symbol;
        return (
          <Link
            to={`/asset/${assetSymbol}`}
            aria-label={`Ver detalle de ${assetSymbol}`}
            className="flex items-center gap-2 hover:opacity-80"
          >
            <AssetLogo symbol={assetSymbol} name={name} src={asset.profile?.image} className="size-8" />
            <span className="block">
              <span className="font-semibold">{assetSymbol}</span>
              {asset.priceUnavailable && (
                <span className="block text-[11px] text-amber-600 dark:text-amber-400" title="Sin cotización hoy: se muestra a precio de compra">
                  Sin cotización hoy
                </span>
              )}
            </span>
          </Link>
        );
      },
    },
    {
      accessorKey: 'quantity',
      header: 'Cantidad',
      cell: ({ getValue }) => formatQuantity(getValue() as number),
    },
    {
      id: 'priceComparison',
      accessorFn: (row) => row.currentPrice,
      header: 'Precio prom. → actual',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs tabular-nums sm:text-sm">
          <span className="text-muted-foreground">{formatCurrency(row.original.avgPurchasePrice)}</span>
          <span className="px-1 text-muted-foreground" aria-hidden="true">→</span>
          <span className="font-semibold">{formatCurrency(row.original.currentPrice)}</span>
        </span>
      ),
    },
    {
      accessorKey: 'marketValue',
      header: 'Total valorizado',
      cell: ({ getValue }) => formatCurrency(getValue() as number),
    },
    {
      id: 'allocation',
      accessorFn: (row) => totalMarketValue > 0 ? (row.marketValue / totalMarketValue) * 100 : 0,
      header: 'Peso',
      cell: ({ getValue }) => {
        const allocation = Number(getValue());
        return (
          <div className="flex min-w-20 items-center gap-2">
            <span className="h-1.5 w-10 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-cyan-500" style={{ width: `${maxAllocation > 0 ? (allocation / maxAllocation) * 100 : 0}%` }} />
            </span>
            <span className="text-xs tabular-nums">{allocation.toFixed(1)}%</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'pl',
      header: 'G/P ($)',
      cell: ({ getValue }) => {
        const val = Number(getValue());
        return <span className={val >= 0 ? 'text-green-500 font-medium' : 'text-red-500 font-medium'}>{formatCurrency(val)}</span>;
      },
    },
    {
      accessorKey: 'plPercent',
      header: 'G/P (%)',
      cell: ({ getValue }) => {
        const val = Number(getValue());
        return <span className={val >= 0 ? 'text-green-500 font-medium' : 'text-red-500 font-medium'}>{formatPercent(val)}</span>;
      },
    },
    {
      id: 'dailyVariation',
      accessorFn: (row) => dailyMovementsBySymbol.get(row.symbol)?.profitLoss ?? null,
      header: 'Variación diaria',
      cell: ({ row }) => {
        const movement = dailyMovementsBySymbol.get(row.original.symbol);
        const color = (movement?.profitLoss ?? 0) >= 0
          ? 'text-green-500 font-medium'
          : 'text-red-500 font-medium';
        return (
          <span className="block whitespace-nowrap text-right tabular-nums">
            <span className={`block ${color}`}>
              {movement?.profitLoss === null || movement?.profitLoss === undefined
                ? 'N/D'
                : formatCurrency(movement.profitLoss)}
            </span>
            <span className={`block text-xs ${color}`}>
              {movement?.percent === null || movement?.percent === undefined
                ? 'N/D'
                : formatPercent(movement.percent)}
            </span>
          </span>
        );
      },
    },
    {
      accessorKey: 'holdingDays',
      header: 'Días',
      cell: ({ getValue }) => <span>{getValue() as number}d</span>,
    },
    {
      id: 'advisory',
      header: 'Recomendación IA',
      cell: ({ row }) => {
        const holding = row.original;
        const result = generateAdvisory(holding.symbol, portfolioData, holdings);
        return <RecommendationModal symbol={holding.symbol} result={result} />;
      }
    },
    {
      id: 'actions',
      header: () => <div className="text-center">Acciones</div>,
      cell: ({ row }) => {
        const holding = row.original;
        return (
          <div className="flex items-center justify-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 sm:h-10 sm:w-10"
              onClick={() => onAddMore(holding.symbol, holding.currentPrice)}
              aria-label={`Agregar más ${holding.symbol}`}
            >
              <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 sm:h-10 sm:w-10"
              onClick={() => onSell(holding)}
              aria-label={`Vender ${holding.symbol}`}
            >
              <MinusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-10 sm:w-10" aria-label={`Eliminar ${holding.symbol}`}>
                  <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="glass-morphism border-none shadow-premium">
                <AlertDialogHeader>
                  <AlertDialogTitle className="heading-premium">¿Estás seguro?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta acción eliminará permanentemente el activo <strong className="text-foreground">{holding.symbol}</strong> y todo su historial de
                    transacciones.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => onDeleteAsset(holding.symbol)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Eliminar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
      },
    },
  ], [onAddMore, onSell, onDeleteAsset, portfolioData, holdings, totalMarketValue, maxAllocation, dailyMovementsBySymbol]);

  const table = useReactTable({
    data: holdings,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <>
    <Tabs defaultValue="positions">
      <Card className="overflow-hidden">
        <CardHeader className="p-0">
          <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-2 sm:p-3">
            <TabsTrigger value="positions" className="gap-2 rounded-md px-3 py-2 text-xs sm:text-sm">
              Posiciones abiertas
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums sm:text-xs">{holdings.length}</span>
            </TabsTrigger>
            <TabsTrigger value="transactions" className="gap-2 rounded-md px-3 py-2 text-xs sm:text-sm">
              Historial de transacciones
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums sm:text-xs">{transactions.length}</span>
            </TabsTrigger>
          </TabsList>
        </CardHeader>
        <CardContent className="p-0">
          <TabsContent value="positions" className="mt-0">
            {holdings.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm text-muted-foreground">Todavía no tenés posiciones abiertas.</p>
                <p className="mt-2 text-xs text-muted-foreground">Agregá una operación o importá tu cartera para comenzar.</p>
              </div>
            ) : (
              <div className="p-4 sm:p-6">
                {(marketVariation.isError || cedearVariationIsError || hasQuoteErrors) && (
                  <p role="alert" className="mb-4 text-sm text-destructive">
                    No se pudo actualizar la variación diaria del mercado; se muestran las últimas cotizaciones disponibles.
                  </p>
                )}
                <div className="space-y-3 sm:hidden">
          {table.getRowModel().rows.map(({ original: holding }) => {
            const asset = holding.assetData;
            const assetSymbol = holding.symbol.replace(/\.BA$/, '');
            const name = asset.profile?.companyName ?? holding.symbol;
            const dailyMovement = dailyMovementsBySymbol.get(holding.symbol);
            return (
              <article key={holding.symbol} className="rounded-xl border bg-card p-3">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/asset/${assetSymbol}`}
                    aria-label={`Ver detalle de ${assetSymbol}`}
                    className="flex min-w-0 items-center gap-2"
                  >
                    <AssetLogo symbol={assetSymbol} name={name} src={asset.profile?.image} className="size-9 shrink-0" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{assetSymbol}</span>
                      <span className="block truncate text-xs text-muted-foreground">{name}</span>
                    </span>
                  </Link>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                    {holding.holdingDays} días
                  </span>
                </div>
                {asset.priceUnavailable && (
                  <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Sin cotización hoy; se muestra el precio de compra.</p>
                )}
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-t pt-3 text-sm">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Cantidad</dt>
                    <dd className="break-words font-medium">{formatQuantity(holding.quantity)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Precio promedio</dt>
                    <dd className="break-words font-medium">{formatCurrency(holding.avgPurchasePrice)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Precio actual</dt>
                    <dd className="break-words font-medium">{formatCurrency(holding.currentPrice)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Total valorizado</dt>
                    <dd className="break-words font-medium">{formatCurrency(holding.marketValue)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Ganancia / pérdida</dt>
                    <dd className={`break-words font-medium ${holding.pl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {formatCurrency(holding.pl)}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Rendimiento</dt>
                    <dd className={`break-words font-medium ${holding.plPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {formatPercent(holding.plPercent)}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Variación diaria</dt>
                    <dd className={`break-words font-medium ${(dailyMovement?.profitLoss ?? 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      <span className="block">
                        {dailyMovement?.profitLoss == null ? 'N/D' : formatCurrency(dailyMovement.profitLoss)}
                      </span>
                      <span className="block text-xs">
                        {dailyMovement?.percent == null ? 'N/D' : formatPercent(dailyMovement.percent)}
                      </span>
                    </dd>
                  </div>
                </dl>
                <div className="mt-2 flex justify-end border-t pt-2">
                  <RecommendationModal
                    symbol={holding.symbol}
                    result={generateAdvisory(holding.symbol, portfolioData, holdings)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10"
                    onClick={() => onAddMore(holding.symbol, holding.currentPrice)}
                    aria-label={`Agregar más ${holding.symbol}`}
                  >
                    <PlusCircle className="h-4 w-4 text-green-500" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10"
                    onClick={() => onSell(holding)}
                    aria-label={`Vender ${holding.symbol}`}
                  >
                    <MinusCircle className="h-4 w-4 text-red-500" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-10 w-10" aria-label={`Eliminar ${holding.symbol}`}>
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="glass-morphism border-none shadow-premium">
                      <AlertDialogHeader>
                        <AlertDialogTitle className="heading-premium">¿Estás seguro?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta acción eliminará permanentemente el activo <strong className="text-foreground">{holding.symbol}</strong> y todo su historial de transacciones.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDeleteAsset(holding.symbol)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Eliminar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </article>
            );
          })}
                </div>
                <div className="hidden overflow-x-auto rounded-md border sm:block">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={header.id === 'actions' ? 'text-left' : ''}
                    >
                      {header.isPlaceholder ? null : (
                        <Button
                          variant="ghost"
                          onClick={header.column.getToggleSortingHandler()}
                          disabled={!header.column.getCanSort()}
                          className="hover:bg-transparent"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {{
                            asc: ' ▲',
                            desc: ' ▼',
                          }[header.column.getIsSorted() as string] ?? null}
                        </Button>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-primary/10">
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.id === 'actions' ? '' : ' pl-6 text-left'}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3} className="font-semibold">
                  Total · {holdings.length} {holdings.length === 1 ? 'posición' : 'posiciones'}
                </TableCell>
                <TableCell className="font-semibold tabular-nums">{formatCurrency(totalMarketValue)}</TableCell>
                <TableCell className="font-semibold tabular-nums">100%</TableCell>
                <TableCell className={`font-semibold tabular-nums ${totalPl >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatCurrency(totalPl)}
                </TableCell>
                <TableCell className={`font-semibold tabular-nums ${totalPl >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {formatPercent(totalPlPercent)}
                </TableCell>
                <TableCell className={`font-semibold tabular-nums ${totalDailyMovement.profitLoss === null || totalDailyMovement.profitLoss >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  <span className="block">
                    {totalDailyMovement.profitLoss === null ? 'N/D' : formatCurrency(totalDailyMovement.profitLoss)}
                  </span>
                  <span className="block text-xs">
                    {totalDailyMovement.percent === null ? 'N/D' : formatPercent(totalDailyMovement.percent)}
                  </span>
                </TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
              </div>
            )}
          </TabsContent>
          <TabsContent value="transactions" className="mt-0">
            <TransactionHistory transactions={transactions} embedded />
          </TabsContent>
        </CardContent>
      </Card>
    </Tabs>
    </>
  );
});