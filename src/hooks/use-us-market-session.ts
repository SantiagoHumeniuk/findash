import { useEffect, useState } from 'react';
import { getUsMarketSession } from '../lib/us-market-session';

/** Keeps the market phase fresh across the pre-market, regular, and post-market boundaries. */
export function useUsMarketSession() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);
  return getUsMarketSession(now);
}
