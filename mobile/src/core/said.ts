// Messages that no reply of mine goes with: what someone wrote and I never answered, what I wrote first, and what was
// said in groups. The readers keep them (readers.ts: FileLife.said) only so that Ask finds them; Today, my story and my
// twin go by my replies, except for birthdays: a greeting is mostly the first thing I write that day (myMessages). Here is
// how such a message reads as a line of the kind "chat", and how it is read back.

import { joined } from './dates.ts';
import type { Replied } from './moments.ts';
import type { FileLife } from './readers.ts';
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

const mineOf = new WeakMap<object, { said: Said[]; all: Replied }>();

/** Everything I wrote in my chats, in the shape of my replies: those, and what I wrote first, with nothing before it. The
 * same list each time, so what is worked out from it is kept. */
export function myMessages(files: Pick<FileLife, 'replies' | 'said'>): Replied {
  const had = mineOf.get(files.replies);
  if (had?.said === files.said) return had.all;
  const first = files.said.filter(([, , by]) => !by).map(([day, chat, , words]) => [day, chat, '', words] as const);
  const all: Replied = first.length ? [...files.replies, ...first] : files.replies;
  mineOf.set(files.replies, { said: files.said, all });
  return all;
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

/** What was said at one time in a chat, oldest line first: `by` is '' for me. */
export type Moment = { days: string[]; day: string; lines: { by: string; text: string }[] };

/** What this phone keeps of my chat with one person, or of a group, the latest first: each message with my answer to it,
 * and those no answer goes with. To see who someone is. */
export function chatWith(files: Pick<FileLife, 'replies' | 'said'>, name: string): Moment[] {
  const out: Moment[] = [];
  for (const [day, person, theirs, reply, wrote] of files.replies) {
    if (person === name) out.push({ day, days: wrote ? [wrote, day] : [day], lines: [{ by: name, text: theirs }, { by: '', text: reply }] });
  }
  for (const [day, chat, by, text] of files.said) if (chat === name) out.push({ day, days: [day], lines: [{ by, text }] });
  return out.map((one, i) => ({ one, i })).sort((a, b) => (a.one.day < b.one.day ? 1 : a.one.day > b.one.day ? -1 : b.i - a.i)).map(({ one }) => one);
}

const APPS: [what: string, app: string][] = [['WhatsApp chats', 'WhatsApp'], ['Telegram chats', 'Telegram'], ['Messenger chats', 'Messenger'], ['Instagram chats', 'Instagram'], ['Signal chats', 'Signal'], ['Snapchat chats', 'Snapchat'], ['TikTok chats', 'TikTok']];

/** Where I wrote with them: "on WhatsApp and Instagram", "by text", "on Telegram and by text". Empty when nothing says (a
 * file from an older computer app). */
export function chatWhere(files: Pick<FileLife, 'held'>, name: string): string {
  const has = (what: string) => !!files.held.get(what)?.people.has(name);
  const apps = joined(APPS.filter(([what]) => has(what)).map(([, app]) => app));
  return [apps && `on ${apps}`, has('text messages') && 'by text'].filter(Boolean).join(' and ');
}

/** The groups they wrote in, by name, those with the most of their messages first. */
export function groupsWith(files: Pick<FileLife, 'said'>, name: string): string[] {
  const n = new Map<string, number>();
  for (const [, chat, by] of files.said) if (by === name && chat.endsWith(GROUP)) n.set(chat, (n.get(chat) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([chat]) => chat.slice(0, -GROUP.length));
}
