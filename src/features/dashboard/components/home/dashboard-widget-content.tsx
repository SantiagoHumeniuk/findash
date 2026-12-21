import { ActiveAlertsWidget } from './active-alerts-widget';
import { FixedIncomeWidget } from './fixed-income-widget';
import { MarketIndicesWidget } from './market-indices-widget';
import { MarketMoversWidget } from './market-movers-widget';
import { MarketNewsWidget } from './market-news-widget';
import { PortfolioMovementWidget } from './portfolio-movement-widget';
import { WatchlistWidget } from './watchlist-widget';
import type { WidgetId } from './use-dashboard-widget-preferences';

interface DashboardWidgetContentProps {
  widget: WidgetId;
  fixedIncomeSymbols: string[];
  onAddFixedIncomeSymbol: (symbol: string) => void;
  onRemoveFixedIncomeSymbol: (symbol: string) => void;
}

/**
 * Selects the feature component rendered inside a dashboard widget card.
 */
export function DashboardWidgetContent({
  widget,
  fixedIncomeSymbols,
  onAddFixedIncomeSymbol,
  onRemoveFixedIncomeSymbol,
}: DashboardWidgetContentProps) {
  switch (widget) {
    case 'watchlist':
      return <WatchlistWidget />;
    case 'movers':
      return <MarketMoversWidget />;
    case 'news':
      return <MarketNewsWidget />;
    case 'portfolio':
      return <PortfolioMovementWidget />;
    case 'fixed-income':
      return (
        <FixedIncomeWidget
          favorites={fixedIncomeSymbols}
          onAddFavorite={onAddFixedIncomeSymbol}
          onRemoveFavorite={onRemoveFixedIncomeSymbol}
        />
      );
    case 'alerts':
      return <ActiveAlertsWidget />;
    case 'indices':
      return <MarketIndicesWidget />;
  }
}
