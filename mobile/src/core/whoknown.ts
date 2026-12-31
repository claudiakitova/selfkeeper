// "Who is Hugo to me?" stands under an answer about Hugo, with a field, because Ask answers better once I've said it. Right under "Hugo is my
// brother" it asked for what had just been said. So it isn't asked when I said it on their page, when a line of mine says it (whois.ts), when they
// are called Mom, or when a line under the answer has it in passing: "Vera, my sister, stayed for a week".
//
// In English and Russian. Phone-only.

import { sameName } from './again.ts';
import type { Entry } from './ask.ts';
import { kinOf } from './kin.ts';
import { OWN, type LeadLife, type Reply } from './lead.ts';
import { isGone, whoIs } from './people.ts';
import { toldOf } from './told.ts';
import { called, DEAR, MY, whoByMyWords } from './whois.ts';

/** "Vera, my little sister, …", and not "I told Vera, my sister is sick", where the word goes on into another sentence. */
const IN_PASSING = new RegExp(`(?<!\\p{L})(\\p{Lu}[\\p{L}-]+)(?: \\p{Lu}[\\p{L}-]+)?, ${MY} ${DEAR}([\\p{L}-]+)(?=\\s*(?:[,.;:!)]|$))`, 'gu');

/** What of a line is mine to say: a note, or my side of a chat. */
function minesOf(entry: Entry): string {
  const told = toldOf(entry);
  return told ? told.mine : OWN.has(entry.kind) ? entry.text : '';
}

function known(name: string, lines: Entry[], life: LeadLife): boolean {
  if (kinOf(name) || whoIs(life.mine, name) || whoByMyWords(life, name, OWN, false, isGone(life.mine, name))) return true;
  const first = name.split(/\s+/u)[0];
  return lines.some((entry) => [...minesOf(entry).matchAll(IN_PASSING)].some(([, who, role]) => sameName(first, who) && called(role) !== null));
}

/** The reply without its question about somebody, when I've answered that already; the same reply when there is nothing to take off. */
export function askedOnce(reply: Reply, life: LeadLife): Reply {
  if ((reply.kind !== 'answer' && reply.kind !== 'unknown') || !reply.tell?.startsWith('person:')) return reply;
  const lines = reply.kind === 'answer' ? [...reply.lines, ...reply.rest] : reply.rest;
  if (!known(reply.tell.slice('person:'.length), lines, life)) return reply;
  const { tell: _, ...without } = reply;
  return without as Reply;
}
