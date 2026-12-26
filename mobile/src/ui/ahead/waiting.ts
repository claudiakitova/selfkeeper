// What the rows on People and the pages under them read (core/ahead-people.ts), the same for all of them, and which of the
// next evenings are free in the phone's calendar.

import { useEffect, useMemo, useState } from 'react';
import { Platform, Share } from 'react-native';

import { phoneRecords } from '../../../modules/phone-records';
import { noDayNow, readPeople, sampleEvenings, writeNow, type Read } from '../../core/ahead-people.ts';
import { addDays } from '../../core/dates.ts';
import type { OneThing } from '../../core/onething.ts';
import type { RawEvent } from '../../core/phone.ts';
import { dayStart } from '../../core/phone.ts';
import { useLife } from '../LifeContext';

/** Null while my life is being read. */
export function usePeopleAhead(): Read | null {
  const { life, files, mine, ends, today, source, phone } = useLife();
  const sample = source === 'sample';
  const events = sample ? undefined : phone.ahead;
  return useMemo(() => (life ? readPeople({ life, files, mine, ends, today, sample, events }) : null), [life, files, mine, ends, today, sample, events]);
}

const LATER = 300; // milliseconds: after Me is there, and not again with every letter I type on it
/** Who waits for a word from me and a plan with no day yet, for the one card on Me. Null until they are looked for: they read
 * all my chats once. */
export function useWaitingThings(): OneThing[] | null {
  const read = usePeopleAhead();
  const [things, setThings] = useState<OneThing[] | null>(null);
  useEffect(() => {
    if (!read) return undefined;
    let wait = setTimeout(() => {
      const write = writeNow(read);
      wait = setTimeout(() => setThings([write, noDayNow(read)].filter((one) => one !== null)), 0);
    }, LATER);
    return () => clearTimeout(wait);
  }, [read]);
  return read ? things : NOTHING;
}
const NOTHING: OneThing[] = [];

type Evenings = Pick<RawEvent, 'from' | 'until' | 'allDay'>[];
const WEEKS = 22; // days

/** What my calendar has in the next three weeks, read for this page and kept nowhere. Null when the calendar isn't on or can't be
 * read (then nobody can say which evenings are free), undefined while it is being read. */
export function useCalendar(): Evenings | null | undefined {
  const { source, phone, today } = useLife();
  const sample = source === 'sample';
  const hers = useMemo(() => (sample ? sampleEvenings(today) : null), [sample, today]);
  const reads = !sample && phone.on.calendar && !!phoneRecords;
  const off = phone.calendars.filter((one) => !one.on).map(({ id }) => id).join('\n');
  const [found, setFound] = useState<{ off: string; events: Evenings | null }>();
  useEffect(() => {
    if (!reads || !phoneRecords) return undefined;
    let live = true;
    const hidden = new Set(off.split('\n'));
    phoneRecords
      .events(dayStart(today), dayStart(addDays(today, WEEKS)), true)
      .then((events) => events.filter(({ calendar }) => !hidden.has(calendar)))
      .catch(() => null)
      .then((events) => {
        if (live) setFound({ off, events });
      });
    return () => {
      live = false;
    };
  }, [reads, off, today]);
  if (sample) return hers;
  return reads ? (found?.off === off ? found.events : undefined) : null;
}

/** Hands my words to the phone, which asks where they go: nothing is sent before I press send there. `back`: I closed that
 * without choosing. `unsure`: only an iPhone says so, and everywhere else I'm asked (parts.tsx: `DidISend`). */
export async function openMessages(words: string): Promise<'opened' | 'unsure' | 'back' | 'failed'> {
  try {
    const done = (await Share.share({ message: words })) as { action: string } | undefined;
    if (Platform.OS !== 'ios') return 'unsure';
    return done?.action === Share.dismissedAction ? 'back' : 'opened';
  } catch {
    return 'failed';
  }
}
/** Under the button that does it. */
export const sendLine = (failed: boolean): string => (failed ? 'My messages didn’t open. I can copy my words from here.' : 'I choose where it goes, and I press send there.');
