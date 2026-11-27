import { CalendarClock } from 'lucide-react';
import type { UsMarketSession } from '../../lib/us-market-session';

/**
 * Shows the current US market phase, including recognized exchange holidays.
 */
export function UsMarketStatus({ session }: { session: UsMarketSession }) {
  return (
    <p
      className={`flex items-center gap-2 text-xs ${
        session.holidayName ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'
      }`}
      role={session.holidayName ? 'status' : undefined}
    >
      <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{session.label}</span>
    </p>
  );
}
