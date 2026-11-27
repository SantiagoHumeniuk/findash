// src/features/portfolio/lib/portfolio.utils.ts

import {
  Holding,
  AllocationDatum,
  PlDatum,
  ChartConfigFixed,
  PortfolioMetrics,
  PortfolioCedearVariation,
} from "../../../types/portfolio";
import { AssetData } from "../../../types/dashboard";

export const formatQuantity = (value: number): string =>
  Number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });

export const formatDate = (dateString: string): string =>
  new Date(dateString).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

export const formatNumber = (value: number | string): string =>
  typeof value === "number" && isFinite(value) ? value.toFixed(2) : "";

/** Converts the USD-settled CEDEAR daily move into the portfolio's USD value. */
export function calculateCedearDailyMovement(
  quantity: number,
  variation: PortfolioCedearVariation | undefined,
): { profitLoss: number | null; percent: number | null; previousMarketValue: number | null } {
  if (
    !variation ||
    !Number.isFinite(variation.usdPrice) ||
    variation.usdPrice <= 0 ||
    !Number.isFinite(variation.usdChangePercent) ||
    variation.usdChangePercent <= -100 ||
    !Number.isFinite(variation.ratio) ||
    !(variation.ratio > 0)
  ) return { profitLoss: null, percent: variation?.usdChangePercent ?? null, previousMarketValue: null };

  const previousPrice = variation.usdPrice / (1 + variation.usdChangePercent / 100);
  const certificatesHeld = quantity * variation.ratio;
  return {
    profitLoss: certificatesHeld * (variation.usdPrice - previousPrice),
    percent: variation.usdChangePercent,
    previousMarketValue: certificatesHeld * previousPrice,
  };
}

/** Resolves the latest USD CEDEAR quote when one is available. */
export function getPortfolioCedearVariation(
  holding: Holding,
  variations?: ReadonlyMap<string, PortfolioCedearVariation>,
): PortfolioCedearVariation | undefined {
  const cached = variations?.get(holding.symbol);
  return cached;
}

/** Values a holding in USD, preferring its validated USD CEDEAR quote. */
export function calculateHoldingValuation(
  holding: Holding,
  variation = getPortfolioCedearVariation(holding),
): {
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  pl: number;
  plPercent: number;
} {
  const localMarket = holding.assetData.localMarket;
  const hasUsdCedearQuote = localMarket?.kind === "cedear" &&
    variation !== undefined &&
  Number.isFinite(variation.ratio) &&
    variation.ratio > 0 &&
  Number.isFinite(variation.usdPrice) &&
    variation.usdPrice > 0;
  const currentPrice = hasUsdCedearQuote
    ? variation.usdPrice * variation.ratio
    : holding.assetData.quote?.price ?? 0;
  const marketValue = holding.quantity * currentPrice;
  const costBasis = holding.totalCost;
  const pl = marketValue - costBasis;

  return {
    currentPrice,
    marketValue,
    costBasis,
    pl,
    plPercent: costBasis > 0 ? (pl / costBasis) * 100 : 0,
  };
}

/**
 * Calcula las métricas del portfolio
 */
export function calculatePortfolioMetrics(
  holdings: Holding[],
  portfolioData: Record<string, AssetData>,
  cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
): PortfolioMetrics {
  const initialStats: PortfolioMetrics = {
    totalInvested: 0,
    currentValue: 0,
    currentPL: 0,
    currentPLPercent: 0,
    dailyPL: 0,
    bestPerformer: { symbol: "", plPercent: 0 },
    worstPerformer: { symbol: "", plPercent: 0 },
    bestPerformerUsd: { symbol: "", plValue: 0 },
    worstPerformerUsd: { symbol: "", plValue: 0 },
    positionsCount: 0,
    portfolioBeta: null,
    avgHoldingDays: 0,
  };

  if (!holdings || holdings.length === 0) return initialStats;

  let totalInvested = 0;
  let currentValue = 0;
  let dailyPL = 0;
  let weightedBetaSum = 0;

  // Arrays temporales para ordenar
  const performersPct: { symbol: string; plPercent: number }[] = [];
  const performersUsd: { symbol: string; plValue: number }[] = [];

  for (const holding of holdings) {
    const assetData: AssetData | undefined = portfolioData[holding.symbol];
    const holdingWithCurrentAsset = assetData ? { ...holding, assetData } : holding;
    const variation = getPortfolioCedearVariation(holdingWithCurrentAsset, cedearVariations);
    const valuation = calculateHoldingValuation(holdingWithCurrentAsset, variation);
    const currentPrice = valuation.currentPrice;
    const dayChangePercent = assetData?.quote?.changePercentage ?? 0;
    const marketValue = valuation.marketValue;
    const plValue = valuation.pl;
    const plPercent = valuation.plPercent;

    if (
      assetData?.localMarket?.kind === "cedear" &&
      variation
    ) {
      const dailyMovement = calculateCedearDailyMovement(holding.quantity, variation);
      if (dailyMovement.profitLoss !== null) {
        dailyPL += dailyMovement.profitLoss;
      } else if (isFinite(currentPrice) && isFinite(dayChangePercent) && dayChangePercent > -100) {
        dailyPL += holding.quantity * (currentPrice - currentPrice / (1 + dayChangePercent / 100));
      }
    } else if (isFinite(currentPrice) && isFinite(dayChangePercent) && dayChangePercent > -100) {
      // Precio ayer = Precio Hoy / (1 + (Cambio% / 100))
      const previousDayPrice = currentPrice / (1 + dayChangePercent / 100);
      dailyPL += holding.quantity * (currentPrice - previousDayPrice);
    }

    totalInvested += valuation.costBasis;
    currentValue += marketValue;

    // Beta Ponderado
    if (typeof assetData?.profile?.beta === "number") {
      weightedBetaSum += assetData.profile.beta * marketValue;
    }

    performersPct.push({ symbol: holding.symbol, plPercent });
    performersUsd.push({ symbol: holding.symbol, plValue });
  }

  const currentPL = currentValue - totalInvested;
  const currentPLPercent = totalInvested > 0 ? (currentPL / totalInvested) * 100 : 0;

  // Ordenar para encontrar mejores/peores
  performersPct.sort((a, b) => b.plPercent - a.plPercent);
  performersUsd.sort((a, b) => b.plValue - a.plValue);

  return {
    totalInvested,
    currentValue,
    currentPL,
    currentPLPercent,
    dailyPL,

    // Porcentuales
    bestPerformer: performersPct[0] || initialStats.bestPerformer,
    worstPerformer: performersPct[performersPct.length - 1] || initialStats.worstPerformer,

    // Nominales (USD)
    bestPerformerUsd: performersUsd[0] || initialStats.bestPerformerUsd,
    worstPerformerUsd: performersUsd[performersUsd.length - 1] || initialStats.worstPerformerUsd,

    positionsCount: holdings.length,
    portfolioBeta: currentValue > 0 ? weightedBetaSum / currentValue : null,
    avgHoldingDays: 0,
  };
}

/**
 * Procesa los holdings para generar datos de alocación
 */
export function calculateAllocationData(
  holdings: Holding[],
  cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
): {
  allocationData: AllocationDatum[];
  totalValue: number;
} {
  if (!holdings || holdings.length === 0) {
    return { allocationData: [], totalValue: 0 };
  }

  // CORRECCIÓN: Usar h.assetData.quote.price
  const values = holdings.map((holding) =>
    calculateHoldingValuation(
      holding,
      getPortfolioCedearVariation(holding, cedearVariations),
    ).marketValue,
  );
  const totalValue = values.reduce((acc, value) => acc + value, 0);

  const allocationData: AllocationDatum[] = holdings.map((holding, index) => {
    const value = values[index];
    const percentage = totalValue > 0 ? (value / totalValue) * 100 : 0;
    return {
      name: holding.symbol,
      value,
      percentage,
    };
  });

  return { allocationData, totalValue };
}

/**
 * Calcula los datos de P&L por activo
 */
export function calculatePlData(
  holdings: Holding[],
  cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
): PlDatum[] {
  if (!holdings || holdings.length === 0) return [];

  return holdings.map((holding) => {
    const valuation = calculateHoldingValuation(
      holding,
      getPortfolioCedearVariation(holding, cedearVariations),
    );
    return {
      symbol: holding.symbol,
      pl: valuation.plPercent,
      plValue: valuation.pl,
    };
  });
}

export function generateChartConfig(allocationData: AllocationDatum[]): ChartConfigFixed {
  const colors = [
    "var(--chart-1)", "var(--chart-2)", "var(--chart-3)",
    "var(--chart-4)", "var(--chart-5)", "var(--chart-6)",
  ];

  const chartConfig: ChartConfigFixed = {};
  allocationData.forEach((item, index) => {
    chartConfig[item.name] = {
      label: item.name,
      color: colors[index % colors.length],
    };
  });

  return chartConfig;
}

export function calculateDailyPlPercent(currentValue: number, dailyPL: number): number {
  // Evitar división por cero si currentValue es igual a dailyPL (inicio del día)
  const prevValue = currentValue - dailyPL;
  return prevValue > 0 ? (dailyPL / prevValue) * 100 : 0;
}

export function getColorClass(value: number): string {
  return value >= 0 ? "text-green-500" : "text-red-500";
}

export function isFutureDate(dateString: string): boolean {
  // Ajuste para evitar falsos positivos por zona horaria, comparamos solo fecha
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const input = new Date(dateString);
  return input > new Date(); // Simple check, input suele venir en UTC o local 00:00
}

export function calculateFinalQuantity(
  enteredQuantity: number,
  isCedears: boolean,
  ratio: number | null | undefined
): number {
  return isCedears && ratio ? enteredQuantity / ratio : enteredQuantity;
}

export function calculateFinalPrice(
  enteredPrice: number,
  isCedears: boolean,
  ratio: number | null | undefined
): number {
  return isCedears && ratio ? enteredPrice * ratio : enteredPrice;
}