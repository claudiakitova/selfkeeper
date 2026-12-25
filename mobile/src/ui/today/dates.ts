// The birthdays and other days that come back every year, which read every line of a life: worked out once per life and
// day, and shared by Me (its row to Today, and whether today belongs to someone I marked gone) and by Today itself.

import type { Life } from '../../core/life.ts';
import type { FileLife } from '../../core/readers.ts';
import { myMessages } from '../../core/said.ts';
import { yearlyDates, type Coming } from '../../core/today.ts';

const kept = new WeakMap<Life, { for: string; dates: Coming[] }>();

export function datesOf(life: Life, today: string, files: Parameters<typeof myMessages>[0] & Pick<FileLife, 'me'>): Coming[] {
  const known = kept.get(life);
  if (known?.for === today) return known.dates;
  const dates = yearlyDates(life, today, myMessages(files), files.me);
  kept.set(life, { for: today, dates });
  return dates;
}
