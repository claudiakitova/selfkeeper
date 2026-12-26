// Adding a newer copy: what a person sees when my copies are months old. Which services are worth asking again now, which
// one comes first and why, which can wait, the words of each row, the card on Today, and the title of the page that says
// a copy is in. Rules and words only, so they can be tested; newer.ts counts, and the screens draw.

import { addDays, count, dayNumber, joined, monthTitle, when } from './dates.ts';
import { kindWords } from './me.ts';
import type { Mine } from './mine.ts';
import { CHATS, type Amount, type Holding, type Newer } from './newer.ts';
import type { FileLife } from './readers.ts';
import { ALL_SOURCES, askedOn, copyStands, WAITS, type Source, type SourceState } from './sources.ts';
import { speaksToday } from './thisday.ts';
import { addMonths } from './today.ts';

/** What I put off: the id of a service ("Skip it this time"), "today" (Today's card) or "look:google" (no email yet) →
 * the day it may come back. */
export type PutOff = Record<string, string>;

/** A copy that ends more than this many months ago is not up to date. Today says nothing about it before today.ts: STALE. */
export const FRESH = 1;
/** Today's card comes after this many months, and stays away for this many after "Not now". */
export const CARD_AFTER = 6;
export const NOT_NOW = 3;
/** After "No email yet", the copy is asked about again in this many days. */
export const LOOK_AGAIN = 2;

/** One service on the page. `to`: how far its copy goes, "to Aug 2025", or "" when that isn't known. */
export type Row = { source: Source; holding: Holding; to: string; detail: string };
export type Round = {
  /** worth a newer copy now, in the order I do them */
  worth: Row[];
  /** old too, but little new is to be expected, or I skipped it this time */
  canWait: Row[];
  /** up to date: it goes to within a month of today */
  fresh: Row[];
  /** I asked for a newer copy and it isn't in yet */
  asked: Row[];
  /** I don't use it anymore: what is in stays, and no newer copy is asked for until I say I use it again */
  stopped: Row[];
};

const shortMonth = (day: string) => when(day.slice(0, 7));
const between = (from: string, to: string) => (dayNumber(to) - dayNumber(from)) / 30.44;
const isPutOff = (later: PutOff, key: string, today: string) => Object.hasOwn(later, key) && later[key] > today;

/** How much one of a kind says about my life beside one message or one song. My jobs are 0: nothing tells that I have a
 * new one, and I would know. */
const SAYS: Record<string, number> = {
  'LinkedIn positions': 0,
  'location history files': 5,
  'books read': 5,
  'books read (StoryGraph)': 5,
  'films in my Letterboxd diary': 5,
  'Journal entries': 5,
  'Day One entries': 5,
  'Journey entries': 5,
  'chats with Claude': 2,
  'chats with Gemini': 2,
  'Keep notes': 3,
  'calendar events': 2,
  'AI chats': 2,
  'Instagram stories': 2,
};
const says = (what: string) => SAYS[what] ?? (what.endsWith(' posts') ? 2 : 1);
/** How much must be missing before a new copy is worth my time, in messages. */
const ENOUGH = 10;
/** More months than this are not counted: how much I use a service two years on is anyone's guess. */
const FARTHEST = 24;
/** A copy that had been silent for so long when I added it is of something I no longer used. */
const SILENT = 12;

/**
 * How much a newer copy is likely to bring, in messages: what the service held in its last twelve months, for as many
 * months as are missing. 0 when it had been silent for a year by the day I added it.
 */
export function expected({ last, added, lastYear }: Pick<Holding, 'last' | 'added' | 'lastYear'>, today: string): number {
  if (!last || (added && between(last, added) > SILENT)) return 0;
  const months = Math.min(FARTHEST, between(last.length === 10 ? last : `${last}-01`, today));
  return (lastYear.reduce((sum, { what, n }) => sum + n * says(what), 0) * months) / 12;
}

const waitRank = (source: Source) => WAITS.findIndex(({ waits }) => waits.includes(source.wait));

/** What a service's copy has, as I'd call it: "My music", "5 chats", "Calendar, YouTube and searches". */
function whatItHas({ id, people, ends, lastYear }: Holding, mine: Mine): string {
  if (id === 'whatsapp') return count(people.filter(({ name }) => speaksToday(mine, name)).length || people.length, 'chat');
  // a life made on the computer doesn't say whom each chat is with: then there is no number to give
  if (id === 'telegram') return people.length ? count(people.length, 'chat') : 'My chats';
  if (id === 'google') {
    const kinds = new Set((lastYear.length ? lastYear : ends).map(({ what }) => what));
    const names = [['calendar events', 'Calendar'], ['YouTube videos watched', 'YouTube'], ['searches', 'searches'], ['Keep notes', 'Keep notes'], ['chats with Gemini', 'Gemini']].filter(([what]) => kinds.has(what)).map(([, name]) => name);
    const words = joined(names);
    return words ? words[0].toUpperCase() + words.slice(1) : 'What Google has of me';
  }
  return HAS[id] ?? '';
}
const HAS: Record<string, string> = {
  spotify: 'My music',
  instagram: 'My posts and chats',
  facebook: 'My posts and chats',
  x: 'My posts',
  timeline: 'Places I visited',
  netflix: 'What I watched',
  chatgpt: 'What I asked about',
  linkedin: 'My jobs',
  goodreads: 'Books I read',
  journal: 'My diary',
  dayone: 'My diary',
  journey: 'My diary',
  claude: 'What I asked about',
  signal: 'My chats',
  snapchat: 'My chats',
  tiktok: 'My chats and searches',
  letterboxd: 'Films I saw',
  storygraph: 'Books I read',
};

/** "Takes up to a month", "I can save it right away", "Needs a computer". */
export function waitWords(source: Source): string {
  if (source.computer) return 'Needs a computer';
  if (source.now) return 'I can save it right away';
  return source.wait.replace(/^Ready in /, 'Takes ').replace(/^Can take /, 'Takes ');
}

/** ChatGPT and Claude stand next to each other in every list that has both. */
function together(rows: Row[]): void {
  const at = rows.findIndex(({ source }) => source.id === 'claude');
  if (at < 0 || !rows.some(({ source }) => source.id === 'chatgpt')) return;
  const [claude] = rows.splice(at, 1);
  rows.splice(rows.findIndex(({ source }) => source.id === 'chatgpt') + 1, 0, claude);
}

/**
 * My services that are in, by whether a newer copy is worth it. Google Maps Timeline comes first when its copy is old,
 * whatever it held: it can erase old places by itself, and what it erased no later copy has. Then the one with the
 * longest wait, those I can do on this phone before those that need a computer, and of two alike the one likely to bring
 * more. A WhatsApp chat is saved one by one, so with nobody left to save a chat with, it can wait.
 */
export function round(all: Holding[], later: PutOff, today: string, mine: Mine = {}): Round {
  const out: Round = { worth: [], canWait: [], fresh: [], asked: [], stopped: [] };
  const brings = new Map<string, number>();
  const stale = addMonths(today, -FRESH);
  for (const holding of all) {
    const source = ALL_SOURCES.find((one) => one.id === holding.id);
    if (!source) continue;
    const { id, last, latest, added } = holding;
    const row: Row = { source, holding, to: last ? `to ${shortMonth(last)}` : '', detail: `${whatItHas(holding, mine)}. ${waitWords(source)}` };
    // a job has only its month: its copy is as old as the day I added it, unless it came in the file from my computer,
    // which says nothing of when I downloaded it there
    const upTo = last?.length === 10 || holding.computer ? last : (latest ?? last);
    if (holding.unused) out.stopped.push({ ...row, detail: `${whatItHas(holding, mine)}. What I added stays` });
    else if (holding.askedAgain) out.asked.push(row);
    else if (upTo && upTo >= stale) out.fresh.push(row);
    else if (isPutOff(later, id, today)) out.canWait.push({ ...row, detail: `${whatItHas(holding, mine)}. Skipped this time` });
    else {
      // nothing new comes from a service that has only my chats with people who have died
      const chats = id === 'whatsapp' || (holding.people.length > 0 && holding.ends.every(({ what }) => CHATS.has(what)));
      const n = chats && !holding.people.some(({ name }) => speaksToday(mine, name)) ? 0 : expected(holding, today);
      brings.set(id, n);
      const erases = id === 'timeline' && !!last && !(added && between(last, added) > SILENT);
      (erases || n >= ENOUGH ? out.worth : out.canWait).push(row);
    }
  }
  const order = ({ source }: Row) => (source.id === 'timeline' ? 1000 : source.computer ? -1 : waitRank(source));
  const more = (a: Row, b: Row) => (brings.get(b.source.id) ?? 0) - (brings.get(a.source.id) ?? 0);
  out.worth.sort((a, b) => order(b) - order(a) || more(a, b));
  out.canWait.sort(more);
  for (const rows of [out.worth, out.canWait, out.fresh, out.asked]) together(rows);
  return out;
}

/** Whether the page is about newer copies: one is worth it now or I asked for one, or everything I use is in (`all`) and
 * something of it is old, or is of a service I stopped using. With other services still to add for the first time, those
 * come first. */
export const isAgain = ({ worth, canWait, asked, stopped }: Round, all: boolean) => worth.length + asked.length > 0 || (all && canWait.length + stopped.length > 0);

/** What the page says right after "I don't use ChatGPT anymore", beside Undo. */
export const stoppedLine = (name: string) => `Selfkeeper won't ask for a new copy from ${name}. What I added stays.`;

/** The card on top when no service is worth a newer copy now: what is old and why it can wait, if anything is. */
export function nothingWords({ canWait }: Pick<Round, 'canWait'>, waiting: boolean): { title: string; text: string } {
  if (waiting) return { title: 'Nothing more to ask for now', text: 'When a copy comes, I add its file here.' };
  const old = 'What is old here had little new in its last year. If that has changed, I can still add a new copy below.';
  return { title: 'Nothing needs a new copy now', text: canWait.length ? old : 'If I start using a service again, I can say so below, under What I don\'t use.' };
}

/** Why the first one is first, under its button; `going`: I asked for another before it, so it is the next one. */
export function whyFirst(worth: Row[], going = false): string {
  if (!worth.length) return '';
  const [{ source }, next] = worth;
  const stop = next ? ' I can stop after any of these.' : '';
  const turn = going ? 'next' : 'first';
  if (source.id === 'timeline') return `It can erase old places by itself, so I do it ${turn}.${stop}`;
  if (source.computer) return `It needs a computer.${stop}`;
  if (source.now) return `I can save it right away.${stop}`;
  if (!next) return `${waitWords(source)}.`;
  return waitRank(next.source) < waitRank(source) || next.source.computer ? `Its copy takes the longest${going ? ' of these' : ''}, so I ask for it ${turn}.${stop}` : `${waitWords(source)}, so I ask for it early.${stop}`;
}

/** "Instagram, Facebook and 5 more. They had little new in their last year": the one line of what can wait. */
export function canWaitLine(rows: Row[], later: PutOff, today: string): string {
  const names = rows.map(({ source }) => source.name);
  const list = names.length <= 3 ? joined(names) : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
  const skipped = rows.filter(({ source }) => isPutOff(later, source.id, today)).length;
  const it = rows.length === 1;
  if (skipped === rows.length) return `${list}. Skipped this time`;
  return `${list}. ${it ? 'It' : 'They'} had little new in ${it ? 'its' : 'their'} last year${skipped ? ', or I skipped them' : ''}`;
}

// ---------- how far it goes, in a sentence ----------

const POSTS = new Set(['Facebook posts', 'Instagram posts', 'X posts', 'Instagram stories']);
/** What a heading can name, in this order. */
const TOPICS: { name: string; many: boolean; is: (what: string) => boolean }[] = [
  { name: 'chats', many: true, is: (what) => CHATS.has(what) },
  { name: 'music', many: false, is: (what) => what === 'songs played (Spotify)' },
  { name: 'places', many: true, is: (what) => what === 'location history files' },
  { name: 'calendar', many: false, is: (what) => what === 'calendar events' },
  { name: 'posts', many: true, is: (what) => POSTS.has(what) },
  { name: 'shows and videos', many: true, is: (what) => what === 'Netflix titles watched' || what === 'YouTube videos watched' },
  { name: 'searches', many: true, is: (what) => what === 'searches' },
  { name: 'books', many: true, is: (what) => what.startsWith('books read') },
];

/** What ends and when, in a sentence, and the last day of it. */
export type Ending = { title: string; last: string };

/**
 * "My chats and music end in August 2025": at most two things a newer copy is worth it for, that end in the same month.
 * A thing ends where the last of my services with it does, so chats that go on in another app are not said to end.
 */
export function ending(files: Pick<FileLife, 'held'>, worth: Row[], today: string): Ending | null {
  if (!worth.length) return null;
  const stale = addMonths(today, -FRESH);
  const kinds = new Set(worth.flatMap(({ source }) => source.reads));
  const found: { name: string; many: boolean; last: string }[] = [];
  for (const { name, many, is } of TOPICS) {
    if (![...kinds].some((what) => is(what) && files.held.has(what))) continue;
    let last = '';
    if (name === 'calendar') last = worth.flatMap(({ holding }) => holding.ends).find(({ what }) => is(what))?.last ?? '';
    else for (const [what, card] of files.held) if (is(what) && card.last > last) last = card.last;
    if (last && last < stale) found.push({ name, many, last });
  }
  if (!found.length) {
    const [{ source, holding }] = worth;
    return { title: `My copy from ${source.name} ends in ${monthTitle(holding.last!.slice(0, 7))}`, last: holding.last! };
  }
  const [first] = found;
  const second = found.slice(1).find((one) => one.last.slice(0, 7) === first.last.slice(0, 7));
  const names = second ? `${first.name} and ${second.name}` : first.name;
  return { title: `My ${names} ${second || first.many ? 'end' : 'ends'} in ${monthTitle(first.last.slice(0, 7))}`, last: second && second.last > first.last ? second.last : first.last };
}

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const inWords = (n: number) => NUMBERS[n] ?? String(n);

/** Whole months from one day to another. */
function wholeMonths(from: string, to: string): number {
  let n = 0;
  while (addMonths(from, n + 1) <= to) n += 1;
  return n;
}

/** "six months", "two years": how long, never more than it is. */
function howLong(months: number, more = ''): string {
  const years = Math.floor(months / 12);
  const [n, unit] = months < 24 ? [months, 'month'] : [years, 'year'];
  return `${inWords(n)}${more} ${unit}${n === 1 ? '' : 's'}`;
}

/** Whether a newer copy I asked for may still come by itself: one that is late doesn't hold back the rest. */
const waited = (today: string) => ({ source, holding }: Row) => copyStands(source, holding.askedAgain!, today) !== 'late';

/**
 * Today's card, once what I added is six months old: what ends when, and what a newer copy brings. Null in every other
 * case, and for three months after "Not now"; while I wait for a copy I asked for, until it is late: then it is about the
 * other services again; and when no service is likely to have much new. `end` is where all I added ends (today.ts: copiesEnd), so one newer copy is enough to send it away.
 */
export function todayCard(files: Pick<FileLife, 'held'>, now: Round, end: string | null, later: PutOff, today: string, allPhotos: boolean): { title: string; text: string } | null {
  if (!end || end > addMonths(today, -CARD_AFTER) || now.asked.some(waited(today)) || isPutOff(later, 'today', today)) return null;
  const said = ending(files, now.worth, today);
  if (!said) return null;
  const since = `A new copy from ${now.worth.length === 1 ? now.worth[0].source.name : 'each service'} brings the ${howLong(wholeMonths(said.last, today))} since then.`;
  return { title: said.title, text: allPhotos ? `My photos are up to date. ${since}` : since };
}

/** The day something put off today may come back. */
export const putOffUntil = (today: string, months = NOT_NOW) => addMonths(today, months);

// ---------- a copy I asked for ----------

/** The copy worth looking for now, the one I asked for first: first copies and newer ones. Null when it's too soon for
 * all of them, or I looked and there was no email yet. */
export function worthLook(asked: { source: Source; on: string }[], later: PutOff, today: string): { source: Source; on: string } | null {
  const open = asked.filter(({ source, on }) => copyStands(source, on, today) !== 'soon' && !isPutOff(later, `look:${source.id}`, today));
  return open.sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : 0))[0] ?? null;
}

/** Every copy I asked for that isn't in: the marks of services that aren't in yet, and of newer copies. */
export function waitingFor(marks: Record<string, SourceState>, isIn: (source: Source) => boolean, now: Round): { source: Source; on: string }[] {
  return ALL_SOURCES.flatMap((source) => {
    const again = now.asked.find((row) => row.source.id === source.id)?.holding.askedAgain;
    const mark = Object.hasOwn(marks, source.id) ? marks[source.id] : undefined;
    const on = again ?? (mark?.status === 'asked' && !isIn(source) ? mark.on : null);
    return on ? [{ source, on }] : [];
  });
}

/** The card on top of the page when a copy may be here: what to look for, and what to do with it. */
export function readyWords({ source, on }: { source: Source; on: string }, today: string): { title: string; text: string; no: string } {
  const asked = `I asked on ${askedOn(on, today)}.`;
  const whose = `${source.name}'s copy`;
  if (copyStands(source, on, today) === 'late') {
    const none = source.email ? `there is no email from ${source.email}` : `${source.name} has nothing for me`;
    return { title: `${whose} should be here by now`, text: `${asked} If ${none}, I ask again: the steps are under Waiting for a copy.`, no: 'Not here yet' };
  }
  const find = source.email ? `I look for an email from ${source.email}, open its link on this phone and download the file.` : `I open ${source.name}, look for my archive and download the file on this phone.`;
  return { title: `${whose} may be ready`, text: `${asked} ${find} Then I add it here.`, no: source.email ? 'No email yet' : 'Not ready yet' };
}

/**
 * The quiet line at the bottom of Today when a copy I asked for may be here: "Google's copy may be ready." `late` when it
 * should have come by now. Null when it's too soon, when I just looked ("No email yet"), and for a copy that is in or
 * that I skipped, since waitingFor leaves those out.
 */
export function readyLine(asked: { source: Source; on: string }[], later: PutOff, today: string): { line: string; late: boolean } | null {
  const look = worthLook(asked, later, today);
  return look && { line: `${readyWords(look, today).title}.`, late: copyStands(look.source, look.on, today) === 'late' };
}

/** What a download is called when it comes from a service, by the start of its name. */
const FILES: [RegExp, string][] = [
  [/^takeout[-_]/i, 'Google'],
  [/^instagram[-_]/i, 'Instagram'],
  [/^facebook[-_]/i, 'Facebook'],
  [/^my_spotify_data/i, 'Spotify'],
  [/^twitter-/i, 'X (Twitter)'],
  [/^whatsapp chat/i, 'WhatsApp'],
  [/^location.history/i, 'Google Maps Timeline'],
  [/^NetflixViewingHistory/i, 'Netflix'],
  [/LinkedInDataExport/i, 'LinkedIn'],
  [/^goodreads/i, 'Goodreads'],
];

/** The card while a file is read. It says whose copy it is only when the file's own name does. */
export function readingWords({ label, done, total }: { label: string; done: number; total: number }): { title: string; text: string } {
  const whose = FILES.find(([is]) => is.test(label))?.[1];
  const meanwhile = 'Everything I had is still here meanwhile.';
  const title = whose ? `Reading ${whose}'s copy` : `Reading ${label}`;
  return { title, text: total ? `${done.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} files. ${meanwhile}` : meanwhile };
}

/** "The chats I added last time are with Grandpa, Leo and 2 more.": which chats to save again, since WhatsApp gives one
 * at a time. Never someone who has died or whom I keep out of Today; "" when that leaves nobody. */
export function lastChats({ people }: Pick<Holding, 'people'>, mine: Mine): string {
  const names = people.filter(({ name }) => speaksToday(mine, name) && !name.startsWith('an unknown ')).map(({ name }) => name.replace(/ \(group\)$/, ''));
  if (!names.length) return '';
  if (names.length === 1) return `The chat I added last time is with ${names[0]}.`;
  return `The chats I added last time are with ${names.length <= 4 ? joined(names) : `${names.slice(0, 3).join(', ')} and ${names.length - 3} more`}.`;
}

/** The day a part of my data should start from: a few days before my last copy ends, by its chats when it has them, since
 * what I post may have ended long before the copy was made. */
export function startFrom({ ends, last }: Pick<Holding, 'ends' | 'last'>): string | null {
  const chats = ends.filter(({ what }) => CHATS.has(what)).map((one) => one.last).sort()[0];
  const day = chats ?? last;
  return day?.length === 10 ? addDays(day, -3) : null;
}

/** The short steps for a newer copy, with the day filled in; null when a day is needed and isn't known. */
export function againSteps(source: Source, holding: Holding, android: boolean): { where: string; steps: string[] } | null {
  const own = (android && source.again.android) || source.again;
  const from = startFrom(holding);
  if (!from && own.steps.some((step) => step.includes('{from}'))) return null;
  return { where: own.where ?? source.again.where, steps: own.steps.map((step) => step.replace('{from}', from ? when(from) : '')) };
}

// ---------- it's in ----------

export type CameRow = { id: string; title: string; detail: string; go: { to: 'person'; name: string } | { to: 'people' } | { to: 'month'; month: string } };
export type ItsIn = { title: string; span: string; rows: CameRow[]; month: string | null };

const amountWords = (parts: Amount[]) => {
  const messages = parts.filter(({ what }) => CHATS.has(what)).reduce((sum, { n }) => sum + n, 0);
  const words = [...(messages ? [count(messages, 'message')] : []), ...parts.filter(({ what }) => !CHATS.has(what) && what !== 'location history files').map((one) => one.words)];
  return words.length ? `${words.length > 2 ? `${words.slice(0, 2).join(', ')} and more` : joined(words)}. ` : '';
};

const ROWS: Record<string, string> = {
  spotify: 'My music', timeline: 'Places I visited', netflix: 'What I watched on Netflix', chatgpt: 'My chats with ChatGPT', linkedin: 'My jobs', goodreads: 'Books I read', x: 'My posts on X',
};
const PLURAL = /^(?:My (?:.* )?(?:chats|posts|jobs|notes|messages)\b|Places|Books|Text messages|Emails|Sleep and)/;

/** What came after what I had, and what wasn't here at all, each kind once. */
function both(added: Amount[], fresh: Amount[]): Amount[] {
  const out = added.map((one) => {
    const more = fresh.find(({ what }) => what === one.what);
    return more ? { ...one, n: one.n + more.n, words: kindWords(one.what, one.n + more.n), last: more.last > one.last ? more.last : one.last } : one;
  });
  return [...out, ...fresh.filter(({ what }) => !added.some((one) => one.what === what))].sort((a, b) => b.n - a.n);
}

/** One service's part as one row, or several for Google, whose copy is of several things. */
function rowsOf({ id, name, added, fresh, earlier, earlierMonths, first, people }: Newer['services'][number], mine: Mine): CameRow[] {
  const row = (key: string, title: string, parts: Amount[], go?: CameRow['go']): CameRow => {
    const last = parts.reduce((day, one) => (one.last > day ? one.last : day), '');
    const old = !added.length && !fresh.length && earlierMonths;
    const allNew = first || parts.every((one) => !added.some(({ what }) => what === one.what));
    const to = old ? (old[0] === old[1] ? `From ${when(old[0])}` : `From ${when(old[0])} to ${when(old[1])}`) : `${allNew ? 'Here for the first time, to' : 'To'} ${when(last)}`;
    return { id: key, title, detail: `${amountWords(parts)}${to}`, go: go ?? { to: 'month', month: old ? old[1] : last.slice(0, 7) } };
  };
  const parts = added.length || fresh.length ? both(added, fresh) : earlier;
  const chats = parts.some(({ what }) => CHATS.has(what));
  if (id === 'whatsapp') {
    const named = people.filter((one) => speaksToday(mine, one));
    const one = people.length === 1 && named.length === 1;
    return [row(id, one ? `My chat with ${named[0]}` : 'My WhatsApp chats', parts, one ? { to: 'person', name: named[0] } : { to: 'people' })];
  }
  if (id === 'google') {
    const of = (kinds: string[]) => parts.filter(({ what }) => kinds.includes(what));
    const [calendar, watched, searched, kept] = [['calendar events'], ['YouTube videos watched'], ['searches'], ['Keep notes']].map(of);
    const seen = [...watched, ...searched];
    return [
      ...(calendar.length ? [row('calendar', 'My calendar', calendar)] : []),
      ...(seen.length ? [row(watched.length ? 'seen' : 'searched', watched.length && searched.length ? 'What I watched and searched for' : watched.length ? 'What I watched on YouTube' : 'What I searched for', seen)] : []),
      ...(kept.length ? [row('kept', 'My Keep notes', kept)] : []),
    ];
  }
  if (id === 'telegram' || id === 'instagram' || id === 'facebook') {
    const only = chats && parts.every(({ what }) => CHATS.has(what));
    return [row(id, only ? `My ${name} chats` : chats ? `My ${name} chats and posts` : `My ${name} posts`, parts, chats ? { to: 'people' } : undefined)];
  }
  return [row(id, ROWS[id] ?? name, parts, id === 'texts' ? { to: 'people' } : undefined)];
}

/**
 * The top of the page once a newer copy was read. "Six more months of my life are here" only when it is so: all my
 * services together went to one day, now go at least a month further, and each month between has something new in it. One
 * service catching up with the others says how far that one goes now, and an older copy says it is older. Null when
 * nothing new came, or only services that weren't here before: the card for a first copy says that (came.ts).
 */
export function itsIn(newer: Newer | null | undefined, today: string, mine: Mine = {}): ItsIn | null {
  if (!newer || !newer.services.some((one) => !one.first)) return null;
  const rows = newer.services.flatMap((one) => rowsOf(one, mine));
  const { from, to, months, first } = newer.reach;
  const more = from && to && to > from ? wholeMonths(from, to) : 0;
  const recent = to && to >= addDays(today, -1) ? 'today' : to ? when(to) : '';
  if (more && months >= more && first && from) {
    const next = addDays(from, 1).slice(0, 7);
    const begins = Number(from.slice(8)) <= 20 ? from.slice(0, 7) : next > from.slice(0, 7) ? next : first;
    const long = howLong(more, ' more');
    return { title: `${long[0].toUpperCase()}${long.slice(1)} of my life ${/ (?:month|year)$/.test(long) ? 'is' : 'are'} here`, span: `From ${monthTitle(begins)} to ${recent}`, rows, month: first };
  }
  const known = newer.services.filter((one) => !one.first && (one.added.length || one.fresh.length));
  if (!known.length) {
    const back = newer.services.flatMap((one) => one.earlierMonths ?? []).sort();
    const [a, b] = [back[0], back[back.length - 1]];
    return { title: 'An older part of my life is here', span: a === b ? `From ${monthTitle(a)}` : `From ${monthTitle(a)} to ${monthTitle(b)}`, rows, month: a };
  }
  const fresh = known.flatMap((one) => one.freshMonths ?? []).sort();
  if (!newer.since && fresh.length) {
    // a chat or a kind I never added before
    const title = rows.length === 1 ? `${rows[0].title} ${PLURAL.test(rows[0].title) ? 'are' : 'is'} here` : 'More of my life is here';
    return { title, span: `For the first time, from ${monthTitle(fresh[0])}`, rows, month: fresh[0] };
  }
  const start = first ?? (newer.since ? addDays(newer.since, 1).slice(0, 7) : null);
  if (rows.length === 1) {
    const [row] = rows;
    const last = known[0].added.reduce((day, one) => (one.last > day ? one.last : day), '');
    return { title: `${row.title} now ${PLURAL.test(row.title) ? 'go' : 'goes'} to ${last >= addDays(today, -1) ? 'today' : when(last)}`, span: newer.since ? `New since ${when(newer.since)}` : '', rows, month: start };
  }
  return { title: 'More of my life is here', span: newer.since ? `New since ${when(newer.since)}` : '', rows, month: start };
}
