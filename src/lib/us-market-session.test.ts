import { describe, expect, it } from 'vitest';
import { getMarketMovement, getUsMarketSession } from './us-market-session';

describe('getUsMarketSession', () => {
  it('identifies pre-market, regular, and post-market in New York time', () => {
    expect(getUsMarketSession(new Date('2025-01-15T13:00:00Z')).phase).toBe('pre-market');
    expect(getUsMarketSession(new Date('2025-01-15T15:00:00Z')).phase).toBe('regular');
    expect(getUsMarketSession(new Date('2025-01-15T22:00:00Z')).phase).toBe('post-market');
  });

  it('warns for a recognized US market holiday and applies early closes', () => {
    const goodFriday = getUsMarketSession(new Date('2025-04-18T14:00:00Z'));
    expect(goodFriday).toMatchObject({ phase: 'closed', holidayName: 'Viernes Santo' });

    const blackFriday = getUsMarketSession(new Date('2025-11-28T18:00:00Z'));
    expect(blackFriday).toMatchObject({ phase: 'post-market', closeHour: 13 });

    const observedNewYear = getUsMarketSession(new Date('2021-12-31T15:00:00Z'));
    expect(observedNewYear).toMatchObject({ phase: 'closed', holidayName: 'Año Nuevo' });

    const julyEarlyClose = getUsMarketSession(new Date('2022-07-01T18:00:00Z'));
    expect(julyEarlyClose).toMatchObject({ phase: 'post-market', closeHour: 13 });
  });
});

describe('getMarketMovement', () => {
  it('uses extended-hours data only when its price is available', () => {
    const quote = {
      price: { value: 100 },
      change: { value: 2 },
      changePercent: { value: 2 },
      preMarketPrice: { value: 103 },
      preMarketChange: { value: 5 },
      preMarketChangePercent: { value: 5 },
    };
    expect(getMarketMovement(quote, 'pre-market')).toMatchObject({
      price: 103,
      change: 5,
      changePercent: 5,
      isExtended: true,
    });
    expect(getMarketMovement({ ...quote, preMarketPrice: { value: null } }, 'pre-market')).toMatchObject({
      price: 100,
      changePercent: 2,
      isExtended: false,
    });
  });
});
