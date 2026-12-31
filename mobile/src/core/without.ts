// One chat or one whole service taken out, without deleting everything: a chat with somebody I'm not in touch with, everything from
// Instagram, what I searched for. The rules, as in Claudia:
// - what I took out is kept apart from the files (mine.ts: "out:chat:<name>", "out:service:<id>" → the day I did it), so a newer copy
//   can't bring it in again, and one tap has it back;
// - it is gone from everything: People, My story, Ask, every count. My files are read again without it (readers.ts: FileLife.leave),
//   which is exact, because there each message is still seen on its own;
// - the file from my computer has numbers, not messages. From it a chat is taken out whole, and a service with everybody I only wrote to
//   there. Somebody I also wrote to elsewhere stays, and the page says who (out.ts: stillHere): their chats are added together in it;
// - what I wrote about somebody myself stays: those are my words, and Everything I wrote has them.
//
// Phone-only: the computer's toolkit never has what I marked on the phone. No React Native here, so tests run it.

import { CALLS } from './itself.ts';
import { mineKey, saidUnder, type Mine } from './mine.ts';
import type { Counter, FileLife } from './readers.ts';
import { joins } from './same.ts';

export type Service = { id: string; name: string; kinds: string[] };

/** What can be taken out whole, by the names I know, with what the readers call it. Google's copy is five things: my searches can go and
 * my calendar stay. */
export const SERVICES: Service[] = [
  { id: 'whatsapp', name: 'WhatsApp', kinds: ['WhatsApp chats'] },
  { id: 'telegram', name: 'Telegram', kinds: ['Telegram chats'] },
  { id: 'instagram', name: 'Instagram', kinds: ['Instagram posts', 'Instagram stories', 'Instagram comments', 'Instagram chats'] },
  { id: 'facebook', name: 'Facebook', kinds: ['Facebook posts', 'Facebook comments', 'Messenger chats'] },
  { id: 'signal', name: 'Signal', kinds: ['Signal chats'] },
  { id: 'snapchat', name: 'Snapchat', kinds: ['Snapchat chats'] },
  { id: 'tiktok', name: 'TikTok', kinds: ['TikTok posts', 'TikTok comments', 'TikTok chats', 'searches on TikTok'] },
  { id: 'texts', name: 'Messages', kinds: ['text messages'] },
  { id: 'calls', name: 'Calls', kinds: [CALLS] },
  { id: 'x', name: 'X', kinds: ['X posts', 'retweets left out'] },
  { id: 'linkedin', name: 'LinkedIn', kinds: ['LinkedIn positions'] },
  { id: 'calendar', name: 'Google Calendar', kinds: ['calendar events'] },
  { id: 'searches', name: 'Google searches', kinds: ['searches'] },
  { id: 'youtube', name: 'YouTube', kinds: ['YouTube videos watched'] },
  { id: 'keep', name: 'Google Keep', kinds: ['Keep notes'] },
  { id: 'timeline', name: 'Google Maps Timeline', kinds: ['location history files'] },
  { id: 'chatgpt', name: 'ChatGPT', kinds: ['AI chats'] },
  { id: 'claude', name: 'Claude', kinds: ['chats with Claude'] },
  { id: 'gemini', name: 'Gemini', kinds: ['chats with Gemini'] },
  { id: 'spotify', name: 'Spotify', kinds: ['songs played (Spotify)'] },
  { id: 'netflix', name: 'Netflix', kinds: ['Netflix titles watched'] },
  { id: 'letterboxd', name: 'Letterboxd', kinds: ['films in my Letterboxd diary', 'Letterboxd comments'] },
  { id: 'goodreads', name: 'Goodreads', kinds: ['books read'] },
  { id: 'storygraph', name: 'StoryGraph', kinds: ['books read (StoryGraph)'] },
  { id: 'journal', name: 'Apple Journal', kinds: ['Journal entries'] },
  { id: 'dayone', name: 'Day One', kinds: ['Day One entries'] },
  { id: 'journey', name: 'Journey', kinds: ['Journey entries'] },
  { id: 'mood', name: 'Mood diary', kinds: ['mood diary days'] },
  { id: 'tracker', name: 'Time tracker', kinds: ['time tracker entries'] },
  { id: 'health', name: 'Sleep and steps', kinds: ['nights of sleep', 'days of steps'] },
  { id: 'flo', name: 'Flo', kinds: ['periods (Flo)'] },
];
const BY_ID = new Map(SERVICES.map((service) => [service.id, service]));
export const serviceBy = (id: string): Service | null => BY_ID.get(id) ?? null;

/** What the readers leave out: kinds of a service, names of chats, and the services' own numbers for those chats, since the next copy may call
 * them something else. */
export type Leave = { kinds: Set<string>; chats: Set<string>; numbers?: Set<string> };

/** The same with the number of every chat I took out by its name. `numbers`: who each chat is with, as my files said it so far. */
export function withNumbers(leave: Leave | null, numbers: ReadonlyMap<string, string>): Leave | null {
  if (!leave?.chats.size) return leave;
  const out = new Set([...numbers].filter(([, name]) => leave.chats.has(name)).map(([number]) => number));
  return out.size ? { ...leave, numbers: out } : leave;
}

/** What I took out, the latest first. */
export type Out = { key: string; what: 'chat' | 'service'; id: string; name: string; on: string };

export function outs(mine: Mine): Out[] {
  const of = (what: Out['what']) => saidUnder(mine, mineKey.out(what, '')).flatMap(([id, on]): Out[] => {
    const name = what === 'service' ? serviceBy(id)?.name : id;
    return name ? [{ key: mineKey.out(what, id), what, id, name, on: /^\d{4}-\d{2}-\d{2}$/u.test(on) ? on : '' }] : [];
  });
  return [...of('service'), ...of('chat')].sort((a, b) => (a.on > b.on ? -1 : a.on < b.on ? 1 : a.name.localeCompare(b.name)));
}

/** What I took out as one string, so my life is built and my files are read again only when it changes. '' for nothing. A name I joined to
 * the one I took out goes too: they are one person. */
export function leaveText(mine: Mine): string {
  const all = outs(mine);
  if (!all.length) return '';
  const chats = new Set(all.filter(({ what }) => what === 'chat').map(({ id }) => id));
  for (const [from, to] of joins(mine)) if (chats.has(to)) chats.add(from);
  return JSON.stringify([all.filter(({ what }) => what === 'service').map(({ id }) => id).sort(), [...chats].sort()]);
}

export function leaveFrom(text: string): Leave | null {
  if (!text) return null;
  const [services, chats] = JSON.parse(text) as [string[], string[]];
  return { kinds: new Set(services.flatMap((id) => serviceBy(id)?.kinds ?? [])), chats: new Set(chats) };
}

/** The kinds where a line of `held` counts messages with people. */
export const isChats = (what: string): boolean => what === 'text messages' || (what.endsWith(' chats') && what !== 'AI chats');

type Lines = 'music' | 'watched' | 'searches' | 'hours' | 'visits' | 'sleep' | 'steps' | 'books' | 'work' | 'calendar' | 'kept' | 'asked' | 'moods' | 'diary' | 'stories' | 'periods' | 'notes';
/** Which lists a kind fills. Two kinds in one list can't be told apart once they are together. */
const FILLS: Record<string, Lines[]> = {
  'songs played (Spotify)': ['music'], 'Netflix titles watched': ['watched'], 'YouTube videos watched': ['watched'], 'films in my Letterboxd diary': ['watched'], searches: ['searches'], 'searches on TikTok': ['searches'],
  'time tracker entries': ['hours'], 'location history files': ['visits'], 'nights of sleep': ['sleep'], 'days of steps': ['steps'], 'books read': ['books'], 'books read (StoryGraph)': ['books'], 'LinkedIn positions': ['work'],
  'calendar events': ['calendar'], 'Keep notes': ['kept'], 'AI chats': ['asked'], 'chats with Claude': ['asked'], 'chats with Gemini': ['asked'], 'mood diary days': ['moods', 'diary'], 'Journal entries': ['diary'],
  'Day One entries': ['diary'], 'Journey entries': ['diary'], 'Instagram stories': ['stories'], 'periods (Flo)': ['periods'],
};

/**
 * What my files say without what I took out. For the file from my computer, for the made-up life, and for the moment until my own files
 * have been read again. The same object when there is nothing to take out of it; the one given is never changed.
 */
export function without(files: FileLife, leave: Leave | null): FileLife {
  if (!leave) return files;
  const has = (what: string) => files.held.has(what) || (files.read.get(what) ?? 0) > 0;
  const kinds = [...leave.kinds].filter(has);
  const elsewhere = (name: string) => [...files.held].some(([what, card]) => isChats(what) && !leave.kinds.has(what) && card.people.has(name));
  const called = new Set([...(leave.numbers ?? [])].flatMap((number) => files.numbers.get(number) ?? [])); // what this file calls the chats I took out
  const names = new Set([...files.people.keys()].filter((name) => leave.chats.has(name) || called.has(name)));
  for (const what of kinds) if (isChats(what)) for (const name of files.held.get(what)?.people.keys() ?? []) if (!elsewhere(name)) names.add(name);
  if (!kinds.length && !names.size) return files;

  const out = Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, { read: new Map(files.read), held: new Map(files.held), gave: new Map(files.gave) });
  if (names.size) withoutPeople(files, out, names);
  const gone = (what: string) => {
    out.read.delete(what);
    out.held.delete(what);
    for (const [name, has_] of out.gave) if (has_.has(what)) out.gave.set(name, new Map([...has_].filter(([one]) => one !== what)));
  };
  for (const what of kinds) {
    if (what === 'YouTube videos watched') out.videos = new Map(); // nothing else has these
    if (isChats(what)) {
      if (!out.held.get(what)?.people.size && files.held.has(what)) gone(what);
    } else if (what.endsWith(' posts')) {
      out.posts = rowsWithout(out.posts, ([, where]) => `${where} posts` === what);
      gone(what);
    } else if (what.endsWith(' comments')) {
      const before = size(out.comments);
      out.comments = rowsWithout(out.comments, ([, where]) => `${where.split(',')[0]} comments` === what);
      less(out.read, 'comments I wrote', before - size(out.comments));
      gone(what);
    } else if (what === CALLS) {
      out.did = rowsWithout(out.did, ([, kind]) => kind === 'call');
      gone(what);
    } else if (!FILLS[what]) gone(what);
    else if (alone(files, leave, what)) {
      for (const list of FILLS[what]) (out as Record<Lines, unknown>)[list] = new Map();
      if (what === 'location history files') nowhere(out);
      if (FILLS[what].includes('books')) {
        out.undatedBooks = [];
        out.read.delete('books read without a date');
      }
      gone(what);
    }
  }
  return out;
}

/** Whether the lists a kind fills hold nothing that stays. */
const alone = (files: FileLife, leave: Leave, what: string): boolean =>
  FILLS[what].every((list) => Object.keys(FILLS).every((other) => other === what || !FILLS[other].includes(list) || leave.kinds.has(other) || !(files.read.get(other) ?? 0)))
  && !(what === 'location history files' && (files.read.get('Day One entries') ?? 0) > 0 && !leave.kinds.has('Day One entries')); // Day One's places are days in a town too

const size = (rows: Map<string, unknown[]>): number => [...rows.values()].reduce((n, list) => n + list.length, 0);
function less(counter: Counter, what: string, by: number): void {
  const left = (counter.get(what) ?? 0) - by;
  if (left > 0) counter.set(what, left);
  else counter.delete(what);
}
function rowsWithout<T>(rows: Map<string, T[]>, is: (row: T) => boolean): Map<string, T[]> {
  return new Map([...rows].flatMap(([month, list]): [string, T[]][] => {
    const left = list.filter((row) => !is(row));
    return left.length ? [[month, left]] : [];
  }));
}

/** Days in a town known only from the location history: no photo says so. */
function nowhere(out: FileLife): void {
  out.located = new Map([...out.located].flatMap(([town, days]): [string, Counter][] => {
    const left = new Map([...days].filter(([, photos]) => photos > 0));
    return left.size ? [[town, left]] : [];
  }));
  out.spots = new Map([...out.spots].filter(([town]) => out.located.has(town)));
}

function withoutPeople(files: FileLife, out: FileLife, names: Set<string>): void {
  out.people = new Map([...files.people].filter(([name]) => !names.has(name)));
  out.talk = new Map();
  out.sent = new Map(files.sent);
  const chats = [...files.held].filter(([what]) => isChats(what));
  const lost = new Map<string, Counter>(); // service → month → messages that go, for whoever is in that service alone
  for (const [month, talk] of files.talk) {
    const left = new Map([...talk].filter(([name]) => !names.has(name)));
    if (left.size) out.talk.set(month, left);
    // a file with numbers doesn't say who wrote how much of it that month: my part goes as our whole chat has it
    const parts = { go: 0, stay: 0 };
    for (const [name, n] of talk) {
      const card = files.people.get(name);
      parts[names.has(name) ? 'go' : 'stay'] += card?.messages ? (n * card.mine) / card.messages : 0;
      if (!names.has(name)) continue;
      const where = chats.filter(([, { people }]) => people.has(name));
      if (where.length === 1) {
        const months = lost.get(where[0][0]) ?? new Map<string, number>();
        months.set(month, (months.get(month) ?? 0) + n);
        lost.set(where[0][0], months);
      }
    }
    if (!parts.go) continue;
    if (parts.stay) out.sent.set(month, Math.max(1, Math.round(((files.sent.get(month) ?? 0) * parts.stay) / (parts.go + parts.stay))));
    else out.sent.delete(month);
  }
  out.replies = files.replies.filter(([, person]) => !names.has(person));
  out.said = files.said.filter(([, chat]) => !names.has(chat));
  if (files.read.has('replies I wrote')) less(out.read, 'replies I wrote', files.replies.length - out.replies.length);
  for (const [what, card] of chats) {
    const going = [...card.people].filter(([name]) => names.has(name));
    if (!going.length) continue;
    const people = new Map([...card.people].filter(([name]) => !names.has(name)));
    const months = new Map(card.months);
    for (const [month, n] of lost.get(what) ?? []) less(months, month, n);
    // from when to when with those who stay, as far as the file says it: a channel has no people, and somebody I also wrote to elsewhere
    // may have begun there
    const all = [...people.values()].reduce((n, [, one]) => n + one, 0) === [...months.values()].reduce((n, one) => n + one, 0) && people.size > 0;
    const last = all ? [...people.values()].reduce((late, [day]) => (day > late ? day : late), '') : card.last;
    const begun = [...people.keys()].flatMap((name) => (chats.filter(([, one]) => one.people.has(name)).length === 1 ? [files.people.get(name)?.first ?? card.first] : [card.first]));
    const first = all ? begun.reduce((early, day) => (day < early ? day : early)) : card.first;
    if (months.size || people.size) out.held.set(what, { first, last, months, people });
    else out.held.delete(what);
    less(out.read, what, what === 'text messages' ? going.reduce((n, [, [, messages]]) => n + messages, 0) : going.length);
  }
  out.singly = new Map([...files.singly].filter(([name]) => !names.has(name)));
}
