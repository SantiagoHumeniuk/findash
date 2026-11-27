export type UsMarketPhase = 'pre-market' | 'regular' | 'post-market' | 'closed';

export interface UsMarketSession {
  phase: UsMarketPhase;
  label: string;
  holidayName: string | null;
  closeHour: number;
}

interface Metric {
  value: number | null;
}

export interface MarketQuoteSnapshot {
  price?: Metric;
  change?: Metric;
  changePercent?: Metric;
  preMarketPrice?: Metric;
  preMarketChange?: Metric;
  preMarketChangePercent?: Metric;
  postMarketPrice?: Metric;
  postMarketChange?: Metric;
  postMarketChangePercent?: Metric;
}

function isoDate(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function dateFromIso(value: string): Date {
  return new Date(`${value}T00:00:00Z`);
}

function nthWeekday(year: number, month: number, weekday: number, occurrence: number): string {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return isoDate(new Date(Date.UTC(year, month, 1 + offset + (occurrence - 1) * 7)));
}

function lastWeekday(year: number, month: number, weekday: number): string {
  const last = new Date(Date.UTC(year, month + 1, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return isoDate(new Date(Date.UTC(year, month + 1, -offset)));
}

function observedDate(value: string): string {
  const date = dateFromIso(value);
  if (date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() - 1);
  if (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return isoDate(date);
}

function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function exchangeHolidays(year: number): Map<string, string> {
  const holidays = new Map<string, string>();
  const add = (date: string, name: string) => holidays.set(date, name);
  add(observedDate(`${year}-01-01`), "Año Nuevo");
  const nextNewYear = observedDate(`${year + 1}-01-01`);
  if (nextNewYear.startsWith(`${year}-`)) add(nextNewYear, "Año Nuevo");
  add(nthWeekday(year, 0, 1, 3), "Día de Martin Luther King Jr.");
  add(nthWeekday(year, 1, 1, 3), "Día de los Presidentes");
  const goodFriday = easterSunday(year);
  goodFriday.setUTCDate(goodFriday.getUTCDate() - 2);
  add(isoDate(goodFriday), "Viernes Santo");
  add(lastWeekday(year, 4, 1), "Memorial Day");
  if (year >= 2022) add(observedDate(`${year}-06-19`), "Juneteenth");
  add(observedDate(`${year}-07-04`), "Día de la Independencia");
  add(nthWeekday(year, 8, 1, 1), "Labor Day");
  add(nthWeekday(year, 10, 4, 4), "Día de Acción de Gracias");
  add(observedDate(`${year}-12-25`), "Navidad");
  return holidays;
}

function earlyClose(date: string, weekday: number): boolean {
  const thanksgiving = nthWeekday(Number(date.slice(0, 4)), 10, 4, 4);
  const dayAfterThanksgiving = dateFromIso(thanksgiving);
  dayAfterThanksgiving.setUTCDate(dayAfterThanksgiving.getUTCDate() + 1);
  const julyHoliday = dateFromIso(observedDate(`${date.slice(0, 4)}-07-04`));
  do {
    julyHoliday.setUTCDate(julyHoliday.getUTCDate() - 1);
  } while (julyHoliday.getUTCDay() === 0 || julyHoliday.getUTCDay() === 6);
  return (weekday >= 1 && weekday <= 5 && date === isoDate(dayAfterThanksgiving)) ||
    (weekday >= 1 && weekday <= 5 && date.endsWith('-12-24')) ||
    (weekday >= 1 && weekday <= 5 && date === isoDate(julyHoliday));
}

function getNewYorkDateTime(now: Date): { date: string; weekday: number; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? '';
  const weekdays: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    weekday: weekdays[part('weekday')] ?? 0,
    hour: Number(part('hour')),
    minute: Number(part('minute')),
  };
}

/** Returns the current NYSE session phase using New York time and the exchange holiday calendar. */
export function getUsMarketSession(now = new Date()): UsMarketSession {
  const { date, weekday, hour, minute } = getNewYorkDateTime(now);
  const holidayName = exchangeHolidays(Number(date.slice(0, 4))).get(date) ?? null;
  const closeHour = earlyClose(date, weekday) ? 13 : 16;
  const time = hour * 60 + minute;
  if (holidayName) return { phase: 'closed', label: `Mercado cerrado por ${holidayName}`, holidayName, closeHour };
  if (weekday === 0 || weekday === 6) return { phase: 'closed', label: 'Mercado cerrado por fin de semana', holidayName: null, closeHour };
  if (time >= 240 && time < 570) return { phase: 'pre-market', label: 'Pre-market · 04:00–09:30 ET', holidayName: null, closeHour };
  if (time >= 570 && time < closeHour * 60) {
    return { phase: 'regular', label: `Rueda regular · 09:30–${String(closeHour).padStart(2, '0')}:00 ET`, holidayName: null, closeHour };
  }
  if (time >= closeHour * 60 && time < 1200) return { phase: 'post-market', label: 'Post-market · cierre–20:00 ET', holidayName: null, closeHour };
  return { phase: 'closed', label: 'Fuera del horario de mercado de EE. UU.', holidayName: null, closeHour };
}

/** Uses the active extended-hours move when Yahoo has one, otherwise the regular-session move. */
export function getMarketMovement(quote: MarketQuoteSnapshot, phase: UsMarketPhase) {
  const extended = phase === 'pre-market'
    ? {
      price: quote.preMarketPrice?.value,
      change: quote.preMarketChange?.value,
      changePercent: quote.preMarketChangePercent?.value,
    }
    : phase === 'post-market'
      ? {
        price: quote.postMarketPrice?.value,
        change: quote.postMarketChange?.value,
        changePercent: quote.postMarketChangePercent?.value,
      }
      : null;
  const hasExtendedPrice = extended?.price != null && Number.isFinite(extended.price);
  return {
    price: hasExtendedPrice ? extended.price : quote.price?.value ?? null,
    change: hasExtendedPrice ? extended.change ?? null : quote.change?.value ?? null,
    changePercent: hasExtendedPrice ? extended.changePercent ?? null : quote.changePercent?.value ?? null,
    isExtended: Boolean(hasExtendedPrice),
  };
}
