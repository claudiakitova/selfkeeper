// Where "I need urgent help" stands in Ask, small: under a question that may be a need (core/danger.ts: helpNear), under something I tell
// that Ask has no answer to, and, once help came up, under every answer after it until I leave Ask. It is read from the talk on the screen,
// so nothing about it is kept, sent or counted. Pure, so the tests can hold it (mobile/tests/nearhelp.test.ts).

import { helpNear, tells } from '../../core/danger.ts';
import type { Reply } from '../../core/lead.ts';

type Turn = { id: number; question: string; reply?: Reply; writing: boolean };

/** Whether the button stands under this answer. `after`: help came up before it. The help screen and a card with the button on it need no second one. */
export function helpUnder({ question, reply, writing }: Omit<Turn, 'id'>, after = false): boolean {
  if (!reply || reply.kind === 'help' || (reply.kind === 'answer' && reply.urgent)) return false;
  if (after || helpNear(question)) return true;
  // no list has every way of saying that I'm in danger: when I tell something Ask has no answer to, the way to help is near
  if (reply.kind === 'unknown') return !reply.everyday && !writing && tells(question);
  return reply.kind === 'held' && !reply.glad && Boolean(reply.say || reply.urgent);
}

/** The first turn help came up with, as the screen, the button, or a message from somebody who may be in danger; Infinity when there is none. */
export const helpSince = (asked: Turn[], said: { id: number; result: { kind: string } }[]): number =>
  Math.min(
    ...asked.filter((one) => one.reply?.kind === 'help' || (one.reply?.kind === 'answer' && one.reply.urgent) || helpUnder(one)).map(({ id }) => id),
    ...said.filter(({ result }) => result.kind === 'danger').map(({ id }) => id),
  );
