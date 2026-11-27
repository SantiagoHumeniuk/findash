// src/features/portfolio/pages/portfolio-page.tsx

import { BuyAssetDialog } from '../components/modals/buy-asset-dialog';
import { useState, useMemo, useCallback } from 'react';
import { usePortfolio } from '../../../hooks/use-portfolio';
import { usePortfolioHistory } from '../hooks/use-portfolio-history';
import { usePortfolioCedearVariations } from '../hooks/use-portfolio-cedear-variations';
import { motion } from 'framer-motion';
import { LayoutDashboard, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '../../../components/ui/theme-provider';
import { exportPortfolioToPdf } from '../../../utils/export-pdf';
import { Button } from '../../../components/ui/button';
import { usePlanFeature } from '../../../hooks/use-plan-feature';
import { useCclRate } from '../../../hooks/use-ccl-rate';
import { UpgradeModal } from '../../../components/shared/upgrade-modal';
import { HoldingWithMetrics, AddModalInfo } from '../../../types/portfolio';
import { formatCurrency, formatPercent } from '../../../lib/utils';
import {
  calculateAllocationData,
  calculateDailyPlPercent,
  calculateHoldingValuation,
  calculatePlData,
  calculatePortfolioMetrics,
  getPortfolioCedearVariation,
} from '../lib/portfolio.utils';
import { calculateTotalPerformance } from '../../../utils/portfolio-calculations';
import { usePortfolioAnalytics } from '../hooks/use-portfolio-analytics';
import {
  PortfolioStats,
  PortfolioCharts,
  PortfolioView,
  AddTransactionModal,
  SellTransactionModal,
  PortfolioSkeleton,
  PortfolioSelector,
  BrokerImportButton,
} from '../components';
import { ErrorBoundary } from '../../../components/error-boundary';
import { ErrorScreen } from '../../../components/ui/error-screen';

// PerformanceBenchmarks component available when needed
// import { PerformanceBenchmarks } from '../components/analysis/performance-benchmarks';

function PortfolioPageContent() {
  const { holdings, transactions, loading, error, refreshPortfolio, deleteAsset, portfolioData } = usePortfolio();
  const { data: cclQuote } = useCclRate();
  const { variations: cedearVariations } = usePortfolioCedearVariations(holdings);
  const {
    metrics: historicalMetrics,
    portfolioHistory,
    historyCoveragePercent,
    historyUnavailableSymbols,
    isLoading: isPortfolioHistoryLoading,
  } = usePortfolioHistory(holdings);
  const { data: portfolioAnalytics } = usePortfolioAnalytics();

  const { theme } = useTheme();
  const { hasAccess: canExportPdf, requiredPlan } = usePlanFeature('exportPdf');

  const [addModalInfo, setAddModalInfo] = useState<AddModalInfo>({ isOpen: false, ticker: null, price: null });
  const [sellModalHolding, setSellModalHolding] = useState<HoldingWithMetrics | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const handleOpenAddModal = useCallback((ticker: string, price: number) => {
    setAddModalInfo({ isOpen: true, ticker, price });
  }, []);

  const handleOpenSellModal = useCallback((holding: HoldingWithMetrics) => {
    setSellModalHolding(holding);
  }, []);

  const handleDeleteAsset = useCallback(async (symbol: string) => {
    try {
      await deleteAsset(symbol);
      toast.success(`Activo ${symbol} eliminado correctamente.`);
    } catch {
      toast.error('Error al eliminar el activo.');
    }
  }, [deleteAsset]);

  const holdingsWithMetrics = useMemo(() => {
    if (loading || !holdings) return [];
    return holdings.map((h) => {
      const currentHolding = portfolioData[h.symbol]
        ? { ...h, assetData: portfolioData[h.symbol] }
        : h;
      const valuation = calculateHoldingValuation(
        currentHolding,
        getPortfolioCedearVariation(currentHolding, cedearVariations),
      );

      // Calcular días de tenencia
      const firstPurchase = transactions
        .filter(t => t.symbol === h.symbol && t.transaction_type === 'buy')
        .sort((a, b) => new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime())[0];

      const firstDate = firstPurchase ? new Date(firstPurchase.purchase_date) : new Date();
      const holdingDays = Math.floor((Date.now() - firstDate.getTime()) / (1000 * 60 * 60 * 24));

      return {
        ...currentHolding,
        avgPurchasePrice: h.quantity > 0 ? valuation.costBasis / h.quantity : 0,
        currentPrice: valuation.currentPrice,
        marketValue: valuation.marketValue,
        pl: valuation.pl,
        plPercent: valuation.plPercent,
        holdingDays,
      };
    });
  }, [holdings, portfolioData, loading, transactions, cedearVariations]);

  const currentTotalPerformance = useMemo(
    () => calculateTotalPerformance(transactions, holdings, cclQuote?.rate, cedearVariations),
    [transactions, holdings, cclQuote?.rate, cedearVariations],
  );

  const avgHoldingDays = useMemo(() => {
    if (holdingsWithMetrics.length === 0) return 0;
    return holdingsWithMetrics.reduce((sum, h) => sum + h.holdingDays, 0) / holdingsWithMetrics.length;
  }, [holdingsWithMetrics]);

  const handleExportPdf = async () => {
    if (!canExportPdf) return setShowUpgradeModal(true);
    if (holdingsWithMetrics.length === 0) return toast.error('No hay posiciones para exportar.');

    setExportingPdf(true);
    try {
      const totalInvestment = holdingsWithMetrics.reduce((sum, holding) =>
        sum + holding.avgPurchasePrice * holding.quantity, 0,
      );
      const currentValue = holdingsWithMetrics.reduce((sum, h) => sum + h.marketValue, 0);
      const totalQuantity = holdings.reduce((sum, h) => sum + h.quantity, 0);
      const portfolioMetrics = calculatePortfolioMetrics(holdings, portfolioData, cedearVariations);
      const portfolioDailyReturn = calculateDailyPlPercent(portfolioMetrics.currentValue, portfolioMetrics.dailyPL);
      const allocation = calculateAllocationData(holdings).allocationData;
      const assetReturns = calculatePlData(holdings);
      const pdfMetrics = [
        { label: 'Valor actual', value: formatCurrency(portfolioMetrics.currentValue) },
        { label: 'G/P de posiciones', value: formatCurrency(portfolioMetrics.currentPL) },
        { label: 'Rendimiento actual', value: formatPercent(portfolioMetrics.currentPLPercent) },
        { label: 'G/P del día', value: `${formatCurrency(portfolioMetrics.dailyPL)} (${formatPercent(portfolioDailyReturn)})` },
        { label: 'G/P histórico total', value: formatCurrency(currentTotalPerformance.pl) },
        { label: 'Rendimiento histórico total', value: formatPercent(currentTotalPerformance.percent) },
        { label: 'Costo total invertido', value: formatCurrency(portfolioMetrics.totalInvested) },
        { label: 'Permanencia promedio', value: `${Math.round(avgHoldingDays)} días` },
        { label: 'Cobertura histórica del portafolio', value: formatPercent(historyCoveragePercent) },
        {
          label: 'Beta ponderado',
          value: typeof portfolioMetrics.portfolioBeta === 'number'
            ? portfolioMetrics.portfolioBeta.toFixed(2)
            : '',
        },
        {
          label: 'Máx. drawdown',
          value: historicalMetrics?.maxDrawdown != null
            ? `${(historicalMetrics.maxDrawdown * 100).toFixed(2)}%`
            : '',
        },
        {
          label: 'Mejor activo por G/P',
          value: `${portfolioMetrics.bestPerformerUsd.symbol} (${formatCurrency(portfolioMetrics.bestPerformerUsd.plValue)})`,
        },
        {
          label: 'Peor activo por G/P',
          value: `${portfolioMetrics.worstPerformerUsd.symbol} (${formatCurrency(portfolioMetrics.worstPerformerUsd.plValue)})`,
        },
        {
          label: 'Mejor activo por rendimiento',
          value: `${portfolioMetrics.bestPerformer.symbol} (${formatPercent(portfolioMetrics.bestPerformer.plPercent)})`,
        },
        {
          label: 'Peor activo por rendimiento',
          value: `${portfolioMetrics.worstPerformer.symbol} (${formatPercent(portfolioMetrics.worstPerformer.plPercent)})`,
        },
        {
          label: 'Mejor año simulado',
          value: historicalMetrics?.bestYear
            ? `${historicalMetrics.bestYear.year} (${(historicalMetrics.bestYear.return * 100).toFixed(2)}%)`
            : '',
        },
        {
          label: 'Peor año simulado',
          value: historicalMetrics?.worstYear
            ? `${historicalMetrics.worstYear.year} (${(historicalMetrics.worstYear.return * 100).toFixed(2)}%)`
            : '',
        },
      ].filter(({ value }) => value !== '');
      const pdfCharts = [
        ...(portfolioHistory.length > 1 ? [{
          title: 'Evolución histórica simulada del portafolio',
          description: `Tenencias actuales; cobertura histórica del ${formatPercent(historyCoveragePercent)} del valor actual. No incorpora transacciones ni la variación histórica del CCL.`,
          kind: 'line' as const,
          data: portfolioHistory.map((point) => ({
            label: new Date(point.date).toLocaleDateString('es-AR'),
            value: point.close,
          })),
        }] : []),
        ...(allocation.length > 0 ? [{
          title: 'Distribución por activo',
          kind: 'donut' as const,
          data: allocation.map((item) => ({ label: item.name, value: item.value })),
        }] : []),
        ...(assetReturns.length > 0 ? [{
          title: 'Rendimiento por activo',
          description: 'Ganancia o pérdida porcentual respecto del costo de adquisición.',
          kind: 'bar' as const,
          data: assetReturns.map((item) => ({ label: item.symbol, value: item.pl })),
        }] : []),
        ...(portfolioAnalytics?.sectorAllocation.length ? [{
          title: 'Diversificación por sector',
          kind: 'donut' as const,
          data: portfolioAnalytics.sectorAllocation.map((item) => ({ label: item.name, value: item.value })),
        }] : []),
        ...(portfolioAnalytics?.countryAllocation.length ? [{
          title: 'Exposición geográfica',
          kind: 'donut' as const,
          data: portfolioAnalytics.countryAllocation.map((item) => ({ label: item.name, value: item.value })),
        }] : []),
      ];

      await exportPortfolioToPdf({
        holdings: holdingsWithMetrics.map(h => ({
          symbol: h.symbol,
          name: portfolioData[h.symbol]?.profile?.companyName ?? h.symbol,
          currency: portfolioData[h.symbol]?.profile?.currency,
          quantity: h.quantity,
          averagePrice: h.avgPurchasePrice,
          currentPrice: h.currentPrice,
          totalCost: h.totalCost,
          currentValue: h.marketValue,
          gainLoss: h.pl,
          gainLossPercentage: h.plPercent,
        })),
        stats: {
          totalInvestment,
          currentValue,
          totalGainLoss: currentTotalPerformance.pl,
          totalGainLossPercentage: currentTotalPerformance.percent,
          averageBuyPrice: totalQuantity > 0 ? totalInvestment / totalQuantity : 0,
        },
        theme,
        metrics: pdfMetrics,
        charts: pdfCharts,
        portfolioName: 'Mi Portafolio',
      });
      toast.success('Portafolio exportado correctamente.');
    } catch (error) {
      console.error('Error durante la exportación a PDF:', error);
      toast.error(`Error al exportar el PDF: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    } finally {
      setExportingPdf(false);
    }
  };

  if (error) {
    return (
      <ErrorScreen
        title="Error al cargar el portafolio"
        message={error}
        onRetry={() => void refreshPortfolio()}
      />
    );
  }
  if (loading) return <PortfolioSkeleton />;

  return (
    <>
      <motion.div
        id="portfolio-export-area"
        className="container-wide relative space-y-5 bg-background sm:space-y-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 24, mass: 0.8 }}
      >
        <div className="space-y-4 border-b pb-5">
          <div className="flex items-center gap-4">
            <div className="p-2 sm:p-3 bg-gradient-to-br from-primary/15 to-cyan-500/10 rounded-xl shadow-md border border-primary/10">
              <LayoutDashboard className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-gradient-animated pb-1">Mi Portafolio</h1>
              <p className="text-muted-foreground text-sm font-medium mt-1">Análisis avanzado de inversiones y gestión de activos.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-sm text-muted-foreground">Ver</span>
            <PortfolioSelector showCreateButton />
            <BrokerImportButton />
            <Button 
                onClick={() => void handleExportPdf()} 
                disabled={exportingPdf || holdingsWithMetrics.length === 0} 
                variant="outline" 
                className="gap-2 shadow-premium hover:shadow-none transition-all"
            >
              <FileDown className="h-4 w-4" />
              {exportingPdf ? 'Exportando...' : 'Exportar Informe'}
            </Button>
            <BuyAssetDialog onChoose={(ticker, price) => setAddModalInfo({ isOpen: true, ticker, price })} />
          </div>
        </div>

        <PortfolioStats
          holdings={holdings}
          transactions={transactions}
          totalPerformance={currentTotalPerformance}
          portfolioData={portfolioData}
          avgHoldingDays={avgHoldingDays}
          historicalMetrics={historicalMetrics}
          historyCoveragePercent={historyCoveragePercent}
          historyUnavailableSymbols={historyUnavailableSymbols}
          historyIsLoading={isPortfolioHistoryLoading}
        />

        <div className="grid grid-cols-1 gap-6">
            <PortfolioCharts 
              holdings={holdings} 
              portfolioHistory={portfolioHistory} 
              portfolioData={portfolioData} 
            />
        </div>

        <PortfolioView
          holdings={holdingsWithMetrics}
          transactions={transactions}
          portfolioData={portfolioData}
          onDeleteAsset={(symbol: string) => void handleDeleteAsset(symbol)}
          onAddMore={handleOpenAddModal}
          onSell={handleOpenSellModal}
        />
      </motion.div>

      <AddTransactionModal
        isOpen={addModalInfo.isOpen}
        onClose={() => setAddModalInfo({ isOpen: false, ticker: null, price: null })}
        ticker={addModalInfo.ticker}
        currentPrice={addModalInfo.price}
      />
      <SellTransactionModal
        isOpen={!!sellModalHolding}
        onClose={() => setSellModalHolding(null)}
        holding={sellModalHolding}
      />
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        featureName="Exportar Portfolio a PDF"
        requiredPlan={requiredPlan}
      />
    </>
  );
}

export default function PortfolioPage() {
  return (
    <ErrorBoundary level="feature" featureName="Portfolio">
      <PortfolioPageContent />
    </ErrorBoundary>
  );
}