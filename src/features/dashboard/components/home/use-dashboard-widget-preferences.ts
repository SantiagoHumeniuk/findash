import { useEffect, useState } from 'react';

/** Available widget identifiers for the authenticated home dashboard. */
export type WidgetId =
  | 'watchlist'
  | 'movers'
  | 'news'
  | 'portfolio'
  | 'fixed-income'
  | 'alerts'
  | 'indices';

/** Locally persisted ordering and fixed-income favorites for one user's dashboard. */
export interface WidgetPreferences {
  order: WidgetId[];
  fixedIncomeSymbols: string[];
}

/** Display names and canonical order used when adding dashboard widgets. */
export const WIDGETS: { id: WidgetId; title: string }[] = [
  { id: 'watchlist', title: 'Watchlist' },
  { id: 'movers', title: 'Mayores movimientos' },
  { id: 'news', title: 'Noticias del mercado' },
  { id: 'portfolio', title: 'Movimiento de portafolio' },
  { id: 'fixed-income', title: 'Renta fija favorita' },
  { id: 'alerts', title: 'Alertas activas' },
  { id: 'indices', title: 'Índices principales' },
];

const STORAGE_VERSION = 2;
const DEFAULT_PREFERENCES: WidgetPreferences = {
  order: WIDGETS.map(({ id }) => id),
  fixedIncomeSymbols: [],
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
    const storedOrder = Array.isArray(value.order)
      ? value.order.flatMap((id): WidgetId[] => {
        const normalizedId = id === 'market' ? 'indices' : id;
        return typeof normalizedId === 'string' && WIDGET_ID_SET.has(normalizedId as WidgetId)
          ? [normalizedId as WidgetId]
          : [];
      })
      : DEFAULT_PREFERENCES.order;
    const order = [...new Set(storedOrder)];
    if (value.version !== STORAGE_VERSION) {
      order.push(...DEFAULT_PREFERENCES.order.filter((id) => !order.includes(id)));
    }
    const fixedIncomeSymbols = Array.isArray(value.fixedIncomeSymbols)
      ? [...new Set(value.fixedIncomeSymbols.filter((symbol): symbol is string =>
        typeof symbol === 'string' && SYMBOL_PATTERN.test(symbol),
      ))].slice(0, 20)
      : [];
    return { order, fixedIncomeSymbols };
  } catch (error) {
    console.warn('No se pudieron leer las preferencias de widgets del dashboard.', error);
    return DEFAULT_PREFERENCES;
  }
}

/**
 * Loads and persists a user's widget order and fixed-income favorites on this device.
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
      localStorage.setItem(
        `findash:home-widgets:${userId}`,
        JSON.stringify({ ...preferences, version: STORAGE_VERSION }),
      );
    } catch (error) {
      console.error('No se pudieron guardar las preferencias de widgets del dashboard.', error);
    }
  }, [loadedUserId, preferences, userId]);

  return { preferences, setPreferences, loaded: Boolean(userId && loadedUserId === userId) };
}
