// The places that keep coming up, worked out a moment after the screen shows: it reads every search and post of three months, and
// for the count of all my years. Each is read once (core/wanted.ts), so the page has at once what Me worked out before it.

import { useEffect, useMemo, useState } from 'react';

import { decided, sampleSearches, wantedPlaces, wentThere, type Decided, type Looked, type WantedPlace } from '../../core/wanted.ts';
import { useLife } from '../LifeContext';

type Went = ReturnType<typeof wentThere>;
type Found = { of: Looked; places: WantedPlace[]; went: Went };

/** `count`: how often I went, too. `places` is null until they are worked out. */
export function useWanted(count = false): { at: Looked | null; places: WantedPlace[] | null; went: Went; said: (name: string) => Decided } {
  const { life, towns, mine, notes, today, source } = useLife();
  const [found, setFound] = useState<Found | null>(null);
  // what I say about a place changes nothing in the list: only who is gone or kept out, and the times I handle with care, do
  const marks = Object.entries(mine).filter(([key]) => /^(?:person|care|maybegone)\b/.test(key));
  const key = JSON.stringify(marks);
  const at = useMemo(
    (): Looked | null => (life && towns ? { life, towns, mine: Object.fromEntries(JSON.parse(key) as [string, string][]), today, more: source === 'sample' ? sampleSearches(today) : [] } : null),
    [life, towns, key, today, source],
  );
  useEffect(() => {
    if (!at) return undefined;
    const wait = setTimeout(() => setFound({ of: at, places: wantedPlaces(at), went: count ? wentThere(at) : null }), 60);
    return () => clearTimeout(wait);
  }, [at, count]);
  const now = found?.of === at ? found : null;
  return { at, places: now?.places ?? null, went: now?.went ?? null, said: (name) => decided(mine, notes, name, today) };
}
