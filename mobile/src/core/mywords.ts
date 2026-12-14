// My marks as Ask keeps to them, read from my own words (core/mine.ts): who I said has died, who I keep out of Today,
// and the years and months I handle with care. Phone-only: they are what I typed on the phone, so the computer's
// toolkit has no twin. A file of its own because the line about a death comes from people.ts, which ask.ts can't import
// (people.ts reaches ask.ts through person.ts and twin.ts).

import type { Marks } from './ask.ts';
import { saidUnder, type Mine } from './mine.ts';
import { goneLine, goneWhen } from './people.ts';

const READ = new WeakMap<Mine, Marks>();

/** My marks from my words, once per change of my words: a pass over my few keys, never over my life. */
export function marksOf(mine: Mine | undefined): Marks {
  if (!mine) return { gone: new Map(), quiet: new Set(), care: new Set() };
  let marks = READ.get(mine);
  if (marks) return marks;
  marks = { gone: new Map(), quiet: new Set(), care: new Set() };
  // the keys are person:<name>:gone and person:<name>:quiet (mineKey); a name may have a colon in it, so only the end
  // is cut off
  for (const [rest] of saidUnder(mine, 'person:')) {
    if (rest.endsWith(':gone')) {
      const name = rest.slice(0, -':gone'.length);
      marks.gone.set(name, goneLine({ name, group: false }, goneWhen(mine, name)));
    } else if (rest.endsWith(':quiet')) marks.quiet.add(rest.slice(0, -':quiet'.length));
  }
  for (const [time] of saidUnder(mine, 'care:')) if (/^\d{4}(-\d{2})?$/.test(time)) marks.care.add(time);
  READ.set(mine, marks);
  return marks;
}
