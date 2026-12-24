// Once I kept my digital self's guesses about a year, it keeps its guesses about each next month of it too, by itself, while
// that month is still to come (core/ahead.ts: monthToKeep). So when a month is over there is something to look at, and the
// month after it is already guessed. Worked out a moment after a screen shows, once a month.

import { useEffect, useRef } from 'react';

import { keptWords, lookAtMonth, monthToKeep } from '../../core/ahead.ts';
import { mineKey } from '../../core/mine.ts';
import { useLife } from '../LifeContext';

/** The first day of the next month: until then a month that is over needn't be told again. */
export const nextMonthDay = (day: string): string => (day.slice(5, 7) === '12' ? `${Number(day.slice(0, 4)) + 1}-01-01` : `${day.slice(0, 5)}${String(Number(day.slice(5, 7)) + 1).padStart(2, '0')}-01`);

export function useNextMonth(): void {
  const { life, files, ends, mine, setMine, source, today, importing } = useLife();
  // not while files are being read: the guesses would come from half of them
  const month = life && source !== 'sample' && !importing ? monthToKeep(mine, today) : null;
  const tried = useRef<string | null>(null);
  useEffect(() => {
    if (!life || !month || tried.current === month) return undefined;
    const wait = setTimeout(() => {
      tried.current = month;
      const ahead = lookAtMonth(life, files, mine, today, month, ends);
      if (ahead.guesses.length) setMine(mineKey.ahead(month), keptWords(ahead, today));
    }, 1500);
    return () => clearTimeout(wait);
  }, [life, files, ends, mine, setMine, today, month]);
}
