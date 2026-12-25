// What is on my list, on the page and on Me: what I typed, and the reminders on my phone that wait without a day. The rules are in
// core/chores.ts. In the made-up life the reminders are Irene's.

import { useMemo } from 'react';

import { chores, type Chore } from '../../core/chores.ts';
import type { Mine } from '../../core/mine.ts';
import { sampleWaiting } from '../../core/sample.ts';
import { useLife } from '../LifeContext';
import { useApart } from './writing';

/** `from`: what I marked, when the page still shows what I removed there. */
export function useChores(from?: Mine): Chore[] {
  const { mine: now, today, source, phone } = useLife();
  const mine = from ?? now;
  const apart = useApart();
  const waiting = phone.waiting;
  return useMemo(() => chores(mine, source === 'sample' ? sampleWaiting(today) : waiting, today, apart), [mine, source, waiting, today, apart]);
}
