// Messages that no reply of mine goes with: what someone wrote and I never answered, what I wrote first, and what was
// said in groups. The readers keep them (readers.ts: FileLife.said) only so that Ask finds them; Today, my story and my
// twin go by my replies. Here is how such a message reads as a line of the kind "chat", and how it is read back.

import type { Pair } from './twin.ts';

/** [day, the chat it is in, who wrote it ('' for me), its words]. A group's name ends in " (group)", as everywhere. */
export type Said = [day: string, chat: string, by: string, text: string];

const GROUP = ' (group)';

/** "Paul Reed: “See you at seven”", "Me to Paul Reed: “…”", "Paul Reed in Choir: “…”", "Me in Choir: “…”". */
export function saidLine([, chat, by, text]: Said): string {
  const group = chat.endsWith(GROUP);
  const where = group ? ` in ${chat.slice(0, -GROUP.length)}` : by ? '' : ` to ${chat}`;
  return `${by || 'Me'}${where}: “${text}”`;
}

const MINE = /^Me (to|in) (.+?): “(.*)”$/su;
const THEIRS = /^(.+?): “(.*)”$/su;

/** Such a line, read back: who wrote it (null for me), to whom or in which group, and the words. Null for any other line,
 * a reply with the message before it too. */
export function readSaid(text: string): { by: string | null; to: string | null; group: string | null; words: string } | null {
  if (/” Me: “/u.test(text)) return null;
  const mine = MINE.exec(text);
  if (mine) return { by: null, to: mine[1] === 'to' ? mine[2] : null, group: mine[1] === 'in' ? mine[2] : null, words: mine[3] };
  const theirs = THEIRS.exec(text);
  if (!theirs) return null;
  const [by, group] = theirs[1].split(/ in (.+)/su);
  return { by, to: null, group: group ?? null, words: theirs[2] };
}

/** What people wrote to me alone, answered or not, by day: `answered` are my replies with the message before each. */
export function wroteToMe(answered: Pair[], said: Said[]): Pair[] {
  const alone = said.filter(([, chat, by]) => by && by === chat);
  if (!alone.length) return answered;
  const day = (pair: Pair) => pair.wrote ?? pair.day;
  const all = [...answered, ...alone.map(([on, person, , words]): Pair => ({ day: on, person, said: words, reply: '' }))];
  return all.sort((a, b) => (day(a) < day(b) ? -1 : day(a) > day(b) ? 1 : 0));
}

/** What I wrote to people, one at a time, by day: my replies, and what I wrote first. `said` is mine here. */
export function wroteToThem(answered: Pair[], said: Said[]): Pair[] {
  const all = answered.map(({ day, person, reply }): Pair => ({ day, person, said: reply, reply: '' }));
  for (const [day, chat, by, words] of said) if (!by && !chat.endsWith(GROUP)) all.push({ day, person: chat, said: words, reply: '' });
  return all.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}
