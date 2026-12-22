// A long list a part at a time: the first few, then "Show 40 more" until all of it is there. A day can hold 3,000 notes
// and a year a line for every day; drawing them all at once stops a phone.

import { useState, type ReactNode } from 'react';

import { thousands } from '../../core/dates.ts';
import { Button } from '../kit';

const STEP = 40;

/** `items` drawn by `children`, `first` of them at once. The button says how many come next, and how many there are. */
export function More<Item>({ items, first = 12, children }: { items: Item[]; first?: number; children: (item: Item, i: number) => ReactNode }) {
  const [shown, setShown] = useState(first);
  const left = items.length - shown;
  return (
    <>
      {items.slice(0, shown).map(children)}
      {left > 0 ? (
        <Button
          title={left <= STEP ? `Show ${left} more` : `Show ${STEP} more of ${thousands(items.length)}`}
          kind="quiet"
          onPress={() => setShown(shown + STEP)}
        />
      ) : null}
    </>
  );
}
