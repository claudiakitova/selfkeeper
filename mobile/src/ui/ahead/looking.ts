// What My story's rows and their pages look for in a whole life: worked out once, a little at a time, and shared, so a page
// opened from its row has its answer at once.

import { useMemo } from 'react';

import { guessingDay } from '../../core/ahead.ts';
import type { Mine } from '../../core/mine.ts';
import { shiftsOf, type Shift } from '../../core/shifted.ts';
import { useLife } from '../LifeContext';
import { useSlowly } from './slowly';

/** My marks whose keys begin so, as one line: what was found is only good while they are the same. */
const marksUnder = (mine: Mine, ...starts: string[]) => Object.keys(mine).filter((key) => starts.some((start) => key.startsWith(start))).sort().map((key) => `${key}=${mine[key]}`).join('\n');

/** The day these pages look back from: today. The made-up life ended a while ago, so hers is the day after it. */
export function useLookingDay(): string {
  const { life, today, source } = useLife();
  return useMemo(() => (life ? guessingDay(today, source === 'sample', life.people) : today), [life, today, source]);
}

/** The slow changes of my life, undefined while they are looked for. */
export function useShifts(): { found: Shift[] | undefined; day: string } {
  const { files, mine } = useLife();
  const day = useLookingDay();
  const care = useMemo(() => marksUnder(mine, 'care:'), [mine]);
  return { found: useSlowly(files, `shifts ${day.slice(0, 7)} ${care}`, () => shiftsOf(files, mine, day)), day };
}
