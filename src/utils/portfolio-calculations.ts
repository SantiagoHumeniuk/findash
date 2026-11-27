// src/utils/portfolio-calculations.ts

import { Transaction, Holding, PortfolioCedearVariation } from '../types/portfolio';
import { AssetData } from '../types/dashboard';

/**
 * Calcula las posiciones actuales (holdings) a partir de un historial de transacciones.
 * @param transactions - Array de todas las transacciones del usuario.
 * @param portfolioData - Objeto con los datos de mercado actuales de los activos.
 * @returns Un array de Holdings consolidados.
 */
export function calculateHoldings(
  transactions: Transaction[],
  portfolioData: Record<string, AssetData>
): Holding[] {
  const assetMap = new Map<string, {
    quantity: number;
    totalCost: number;
    localMarketCostBasis: number;
    localMarketCostBasisComplete: boolean;
    symbol: string;
  }>();

  // Ordenar transacciones cronológicamente para un cálculo correcto del costo.
  // Same-day operations keep the order they were recorded in (ids grow), so a sale never
  // replays before the purchase it closes.
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime() || a.id - b.id
  );

  for (const tx of sortedTransactions) {
    const asset = assetMap.get(tx.symbol) ?? {
      quantity: 0,
      totalCost: 0,
      localMarketCostBasis: 0,
      localMarketCostBasisComplete: true,
      symbol: tx.symbol,
    };

    if (tx.transaction_type === 'buy') {
      asset.quantity += Number(tx.quantity);
      asset.totalCost += Number(tx.quantity) * Number(tx.purchase_price);
      if (typeof tx.local_purchase_price_ars === 'number' && tx.local_purchase_price_ars > 0) {
        asset.localMarketCostBasis += Number(tx.quantity) * tx.local_purchase_price_ars;
      } else {
        asset.localMarketCostBasisComplete = false;
      }
    } else { // 'sell'
      // Al vender, se reduce el costo promedio de forma proporcional.
      const proportionSold = asset.quantity > 0 ? Number(tx.quantity) / asset.quantity : 0;
      asset.totalCost -= asset.totalCost * proportionSold;
      asset.localMarketCostBasis -= asset.localMarketCostBasis * proportionSold;
      asset.quantity -= Number(tx.quantity);
    }
    assetMap.set(tx.symbol, asset);
  }

  const holdingsArray: Holding[] = [];
  assetMap.forEach((asset, symbol) => {
    // Solo incluir activos con una cantidad positiva (evita errores de punto flotante)
    if (asset.quantity > 1e-9) {
      // Without a price the position is shown at its cost (no gain or loss) and flagged, instead of
      // counting as worth zero, which looked like the whole investment had been lost.
      const costPerUnit = asset.quantity > 0 ? asset.totalCost / asset.quantity : 0;
      const assetData = portfolioData[symbol] || {
        profile: { symbol, price: costPerUnit, marketCap: 0, beta: 0 } as AssetData['profile'],
        quote: { symbol, name: symbol, price: costPerUnit, change: 0, changePercentage: 0 } as AssetData['quote'],
        priceUnavailable: true,
      } as AssetData;
      
      holdingsArray.push({
        ...asset,
        avgPurchasePrice: asset.quantity > 0 ? asset.totalCost / asset.quantity : 0,
        localMarketCostBasis: asset.localMarketCostBasisComplete
          ? asset.localMarketCostBasis
          : null,
        assetData,
      });
    }
  });

  return holdingsArray;
}

/**
 * Calcula el rendimiento total del portafolio, incluyendo posiciones cerradas.
 * @param transactions - Array de todas las transacciones del usuario.
 * @param holdings - Array de las posiciones actuales ya calculadas.
 * @returns Un objeto con la ganancia/pérdida total en monto y porcentaje.
 */
export function calculateTotalPerformance(
  transactions: Transaction[],
  holdings: Holding[],
  currentCcl?: number,
  cedearVariations?: ReadonlyMap<string, PortfolioCedearVariation>,
) {
  let cash = 0;
  let contributedCapital = 0;
  const inferredCcl = holdings.find((holding) =>
    holding.assetData?.localMarket?.kind === 'cedear' &&
    typeof holding.assetData.localMarket.ccl === 'number' &&
    holding.assetData.localMarket.ccl > 0
  )?.assetData.localMarket?.ccl;
  const ccl = currentCcl && currentCcl > 0 ? currentCcl : inferredCcl;
  const sortedTransactions = [...transactions].sort((a, b) =>
    new Date(a.purchase_date).getTime() - new Date(b.purchase_date).getTime() || a.id - b.id
  );

  for (const tx of sortedTransactions) {
    const tradeValue = typeof tx.local_purchase_price_ars === 'number' && ccl
      ? Number(tx.quantity) * tx.local_purchase_price_ars / ccl
      : Number(tx.quantity) * Number(tx.purchase_price);
    if (tx.transaction_type === 'buy') {
      const externalFunding = Math.max(0, tradeValue - cash);
      contributedCapital += externalFunding;
      cash = Math.max(0, cash - tradeValue);
    } else {
      cash += tradeValue;
    }
  }

  const currentValue = holdings.reduce((sum, h) => {
    const variation = cedearVariations?.get(h.symbol);
    const localMarket = h.assetData?.localMarket;
    if (
      h.localMarketCostBasis !== null &&
      h.localMarketCostBasis !== undefined &&
      variation &&
      variation.ccl > 0
    ) {
      return sum + h.quantity * variation.currentPrice * variation.ratio / variation.ccl;
    }
    if (
      h.localMarketCostBasis !== null &&
      h.localMarketCostBasis !== undefined &&
      localMarket?.kind === 'cedear' &&
      localMarket.cedearRatio &&
      ccl
    ) {
      return sum + h.quantity * localMarket.arsPrice * localMarket.cedearRatio / ccl;
    }
    const currentPrice = h.assetData?.quote?.price ?? 0;
    return sum + (h.quantity * currentPrice);
  }, 0);

  const totalPL = currentValue + cash - contributedCapital;
  const totalPLPercent = contributedCapital > 0 ? (totalPL / contributedCapital) * 100 : 0;

  return {
    pl: totalPL,
    percent: totalPLPercent,
  };
}