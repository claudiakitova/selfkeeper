// What My story's rows and their pages look for in a whole life: worked out once, a little at a time, and shared, so a page
// opened from its row has its answer at once.

import { useMemo } from 'react';

import { guessingDay } from '../../core/ahead.ts';
import { marked, mineKey, type Mine } from '../../core/mine.ts';
import type { Often } from '../../core/often.ts';
import { cameBack, gather, quietNow, withMine, type QuietTheme } from '../../core/quiet.ts';
import { heldBack, inMyNotes, onlyHere, storiesOf, tellings, timesOf, type Story, type Times } from '../../core/retold.ts';
import { shiftsOf, type Shift } from '../../core/shifted.ts';
import { useLife } from '../LifeContext';
import { useSlowly } from './slowly';
import { useApart } from './writing';

/** My marks whose keys begin so, as one line: what was found is only good while they are the same. */
const marksUnder = (mine: Mine, ...starts: string[]) => Object.keys(mine).filter((key) => starts.some((start) => key.startsWith(start))).sort().map((key) => `${key}=${mine[key]}`).join('\n');

/** The day these pages look back from: today. The made-up life ended a while ago, so hers is the day after it. */
export function useLookingDay(): string {
  const { life, today, source } = useLife();
  return useMemo(() => (life ? guessingDay(today, source === 'sample', life.people) : today), [life, today, source]);
}

/** The slow changes of my life, undefined while they are looked for. */
export function useShifts(): { found: Shift[] | undefined; all: Shift[] | undefined; day: string } {
  const { files, mine } = useLife();
  const day = useLookingDay();
  const care = useMemo(() => marksUnder(mine, 'care:'), [mine]);
  const all = useSlowly(files, `shifts ${day.slice(0, 7)} ${care}`, () => shiftsOf(files, mine, day));
  return { found: all?.filter(({ id }) => !marked(mine, mineKey.notSo('change', id))), all, day };
}

const NOTHING: QuietTheme[] = [];
/** The big themes that are quiet now, and how often such a theme came back. Undefined while they are looked for. */
export function useQuiet(): { all: QuietTheme[] | undefined; back: Often | null; day: string } {
  const { life, files, mine, notes, today } = useLife();
  const day = useLookingDay();
  const read = useSlowly(files, `themes ${day}`, () => gather(files, day));
  const themes = useMemo(() => (read ? withMine(read, notes, mine, day) : null), [read, notes, mine, day]);
  const all = useMemo(() => (themes && life ? quietNow({ life, files, mine, today: day, now: today, themes }) : undefined), [themes, life, files, mine, day, today]);
  const back = useMemo(() => (themes && all?.length ? cameBack(themes, mine, day) : null), [themes, all, mine, day]);
  return { all: themes ? (all ?? NOTHING) : undefined, back, day };
}

/** A story with its days. `here`: it stands only on its own page (core/retold.ts: onlyHere). */
export type MyOwn = { story: Story; times: Times; here: boolean };
/** Every story I named with its days, the latest named first. Undefined while they are looked for. */
export function useStories(): { stories: MyOwn[] | undefined; day: string } {
  const { files, mine, notes } = useLife();
  const day = useLookingDay();
  const apart = useApart();
  const named = useMemo(() => storiesOf(mine), [mine]);
  const looked = useMemo(() => named.filter((story) => !heldBack(story)), [named]); // a name kept after help isn't looked for
  const names = looked.map(({ id, name }) => `${id} ${name}`).join('\n');
  const found = useSlowly(files, `stories ${names}`, () => tellings(files, looked));
  const stories = useMemo(
    () =>
      found &&
      named.map((story) => {
        const times = timesOf(story, [...(found.get(story.id) ?? []), ...inMyNotes(story, notes, mine)], mine, day);
        return { story, times, here: onlyHere(story, times, apart) };
      }),
    [found, named, notes, mine, day, apart],
  );
  return { stories, day };
}
