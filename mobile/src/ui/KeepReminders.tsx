// Tells the phone what to remind me of (core/remind.ts): when my life has opened, and whenever a date or what I chose changes. Who has
// died since, a date I hid and a plan I deleted are gone from it then too. And a tap on a reminder opens its date in My 2027. Shows nothing.

import { useEffect } from 'react';

import { bornYear, fileNotes } from '../core/about.ts';
import { datesAhead, lastDayAhead, remindersOf, sayings } from '../core/remind.ts';
import { canRemind, onReminder, tellPhone } from '../data/remind';
import { goTo } from './go';
import { useLife } from './LifeContext';
import { hourNow } from './me/remind';

const SOON = 3000; // milliseconds after the last change: reading my dates takes a moment, and nobody waits for this

export function KeepReminders() {
  const { mode, source, life, files, ends, mine, notes, homes, today, phone } = useLife();
  const own = mode === 'ready' && source === 'mine';
  const events = phone.ahead;
  // the phone's calendar is read a moment after the app opens: until it is, its dates aren't gone
  const early = phone.on.calendar && !phone.aheadRead;
  useEffect(() => {
    if (!canRemind || !own || !life) return undefined;
    const wait = setTimeout(() => {
      const some = remindersOf(mine).length > 0;
      const dates = some ? datesAhead({ life, files, mine, today, ends, homes, events }, today, lastDayAhead(today), bornYear(mine, [...notes, ...fileNotes(files)])) : [];
      tellPhone(sayings(dates, mine, hourNow(today)), some && early).catch(() => undefined); // told again the next time the app opens
    }, SOON);
    return () => clearTimeout(wait);
  }, [own, life, files, mine, today, ends, homes, events, notes, early]);
  useEffect(() => (own ? onReminder((date) => goTo({ pathname: '/ahead', params: { date } })) : undefined), [own]);
  return null;
}
