// A question about somebody who hurts or watches me ("he checks my phone, how do I leave") and its help don't wait on the open Ask page for
// whoever takes the phone next: they go when I leave the app. So does what I asked after it, and an earlier question of the same kind
// ("how do I leave my husband"). Every other question and answer stays, also the help for when I may hurt myself.
//
// A call to confirm, a permission sheet or Control Center only covers the app for a moment: nothing goes then. The page just looks as if none
// of it was asked, since the phone takes its picture for the list of open apps on the way out, and all of it is back when I am.
//
// Pure; ui/ask/hooks.ts knows where the app is, and Ask (app/…/ask.tsx) does what this says.

import { helpNear, hurtBy } from './danger.ts';
import type { Reply } from './lead.ts';

/** The app is in front of me, something of the phone's is over it, or I left it. */
export type Front = 'here' | 'aside' | 'gone';

/** What the phone says of the app, one word at a time. "inactive" is an iPhone's word, "blur" and "focus" are Android's. */
export function frontNow(front: Front, said: string): Front {
  // either of the two brings it back: a page that stays covered would keep the numbers from me
  if (said === 'active' || said === 'focus') return 'here';
  if (said === 'background') return 'gone';
  return (said === 'inactive' || said === 'blur') && front === 'here' ? 'aside' : front;
}

type Turn = { id: number; question: string; reply?: Reply };

/** Its help is up, or it still waits for an answer and will get that help. */
const ofThem = ({ question, reply }: Turn): boolean => (reply ? reply.kind === 'help' && !!reply.hurt : hurtBy(question));

/** What isn't to be seen while I'm away: the turns `from` this one on, the ones in `ids` before it, and what stands in the `field`. */
export type Goes = { from: number; ids: number[]; field: boolean };
const NOTHING: Goes = { from: Infinity, ids: [], field: false };

/** `typed`: a question not sent yet. A message somebody sent me, pasted to be answered, is no question of mine. */
export function whatGoes(front: Front, asked: Turn[], typed = ''): Goes {
  if (front === 'here') return NOTHING;
  const first = asked.find(ofThem);
  if (!first) return typed.trim() && hurtBy(typed) ? { ...NOTHING, field: true } : NOTHING;
  const ids = asked.filter((one) => one.id < first.id && one.reply?.kind !== 'help' && helpNear(one.question)).map(({ id }) => id);
  return { from: first.id, ids, field: true };
}

export const stays = ({ from, ids }: Goes, { id }: { id: number }): boolean => id < from && !ids.includes(id);
