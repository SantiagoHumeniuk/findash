import { useEffect, useState } from 'react';

/** Available widget identifiers for the authenticated home dashboard. */
export type WidgetId = 'watchlist' | 'movers' | 'news' | 'market';

/** Locally persisted ordering and ticker selection for one user's dashboard. */
export interface WidgetPreferences {
  order: WidgetId[];
  symbols: string[];
}

/** Display names and canonical order used when adding dashboard widgets. */
export const WIDGETS: { id: WidgetId; title: string }[] = [
  { id: 'watchlist', title: 'Mis activos' },
  { id: 'movers', title: 'Acciones destacadas' },
  { id: 'news', title: 'Noticias' },
  { id: 'market', title: 'Pulso del mercado' },
];

const DEFAULT_PREFERENCES: WidgetPreferences = {
  order: ['watchlist', 'movers', 'news', 'market'],
  symbols: ['NVDA', 'AAPL', 'MSFT', 'MELI', 'SPY'],
};
const WIDGET_ID_SET = new Set<WidgetId>(WIDGETS.map(({ id }) => id));
const SYMBOL_PATTERN = /^[A-Z0-9.^=-]{1,15}$/;

function readPreferences(userId: string): WidgetPreferences {
  try {
    const raw = localStorage.getItem(`findash:home-widgets:${userId}`);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULT_PREFERENCES;
    const value = parsed as Record<string, unknown>;
    const order = Array.isArray(value.order)
      ? [...new Set(value.order.filter((id): id is WidgetId => typeof id === 'string' && WIDGET_ID_SET.has(id as WidgetId)))]
      : DEFAULT_PREFERENCES.order;
    const symbols = Array.isArray(value.symbols)
      ? [...new Set(value.symbols.filter((symbol): symbol is string => typeof symbol === 'string' && SYMBOL_PATTERN.test(symbol)))].slice(0, 20)
      : DEFAULT_PREFERENCES.symbols;
    return { order, symbols };
  } catch (error) {
    console.warn('No se pudieron leer las preferencias de widgets del dashboard.', error);
    return DEFAULT_PREFERENCES;
  }
}

/**
 * Loads and persists a user's home widget order and quote list on this device.
 */
export function useDashboardWidgetPreferences(userId: string | undefined) {
  const [preferences, setPreferences] = useState<WidgetPreferences>(DEFAULT_PREFERENCES);
  const [loadedUserId, setLoadedUserId] = useState<string>();

  useEffect(() => {
    if (!userId) return;
    setPreferences(readPreferences(userId));
    setLoadedUserId(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId || loadedUserId !== userId) return;
    try {
      localStorage.setItem(`findash:home-widgets:${userId}`, JSON.stringify(preferences));
    } catch (error) {
      console.error('No se pudieron guardar las preferencias de widgets del dashboard.', error);
    }
  }, [loadedUserId, preferences, userId]);

  return { preferences, setPreferences, loaded: Boolean(userId && loadedUserId === userId) };
}
