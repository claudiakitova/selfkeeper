// The places that keep coming up, worked out a little at a time after the screen shows: it reads every search and post of three
// months, and for the count of all my years. Each month is read once (core/wanted.ts), so the page has at once what Me worked out
// before it, and the count comes when it is ready.

import { useMemo } from 'react';

import { decided, findPlaces, sampleSearches, wentThere, type Decided, type Looked, type WantedPlace, type Went } from '../../core/wanted.ts';
import { useLife } from '../LifeContext';
import { useSlowly } from './slowly';

/** `count`: how often I went, too. `places` is null until they are worked out. */
export function useWanted(count = false): { at: Looked | null; places: WantedPlace[] | null; went: Went | null; said: (name: string) => Decided } {
  const { life, towns, mine, notes, today, source } = useLife();
  // what I say about a place changes nothing in the list: only who is gone or kept out, and the times I handle with care, do
  const marks = Object.entries(mine).filter(([key]) => /^(?:person|care|maybegone)\b/.test(key));
  const key = JSON.stringify(marks);
  const at = useMemo(
    (): Looked | null => (life && towns ? { life, towns, mine: Object.fromEntries(JSON.parse(key) as [string, string][]), today, more: source === 'sample' ? sampleSearches(today) : [] } : null),
    [life, towns, key, today, source],
  );
  const name = `${today} ${source} ${key}`;
  const places = useSlowly(at && at.life, `places ${name}`, () => findPlaces(at as Looked));
  const went = useSlowly(count && places && at ? at.life : null, `went ${name}`, () => wentThere(at as Looked));
  return { at, places: places ?? null, went: went ?? null, said: (one) => decided(mine, notes, one, today) };
}
