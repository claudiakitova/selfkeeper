// On my list: small things that wait, typed here or from the reminders on my phone that have no day, and a clock that shows how
// little most of them take. Selfkeeper never changes a reminder: what I say here is kept here, and I tick it off there myself.
//
// The clock is two numbers, not a timer: when it was started, and how long the runs before it were. So it counts on when the phone
// locks or closes the app, and it can't fall behind.
//
// Counted is what waited thirty days or longer before it was done, with every run of the clock added up.
//
// Phone-only.

import { dateIn, dayAhead, type Apart, type Part } from './ahead-me.ts';
import { everyday } from './everyday.ts';
import { fine } from './coming.ts';
import { addDays, dayNumber, localDay, MONTH_NAMES } from './dates.ts';
import { mineKey, thingsOf, type Mine } from './mine.ts';
import { often, type Often } from './often.ts';
import { turnOf, type OneThing } from './onething.ts';
import type { WaitingReminder } from './phone.ts';
import { casefold, squash } from './text.ts';
import { mayMention, namesGone } from './thisday.ts';

const LONG = 30; // days a thing waited, to be counted as one that waited
const HOUR = 60;
const FORGOTTEN = 4 * HOUR; // a clock that ran longer than this in one go may have been left on

export type Chore = {
  id: string;
  text: string;
  /** since when it waits */
  on: string;
  /** it is in my phone's reminders */
  reminder: boolean;
  /** when the clock was started, in milliseconds, while it runs */
  running: number | null;
  /** milliseconds of the runs before this one */
  spent: number;
  /** how long it took, when the clock said */
  minutes: number | null;
  done: string | null;
  /** quiet until this day */
  back: string | null;
  /** the day I took it off my list */
  gone: string | null;
  apart: boolean;
  /** Me may name it: a plain everyday errand (core/everyday.ts), nothing hard, nobody I keep out */
  plain: boolean;
  /** kept after the ways to get help had come first: only my words, nothing to do, to time or to put off */
  risky: boolean;
  /** "Hide this" on Me: it stays on my list, and Me doesn't offer it */
  hidden?: true;
};

const DAY = /^\d{4}-\d\d-\d\d$/;
const day = (words: string | undefined) => (words && DAY.test(words) ? words : null);
const number = (words: string | undefined) => (words && /^\d{1,15}$/.test(words) ? Number(words) : null);

/** I keep the reminders of my phone out of this list. What I finished or timed of them here stays. */
export const OUT_KEY = mineKey.part('chore', 'reminders', 'out');
export const remindersOut = (mine: Mine): boolean => !!mine[OUT_KEY];

/** What is and was on my list, the longest waiting first. A reminder I ticked off or deleted on the phone is gone here too, unless
 * its clock runs or I finished it here. One that names someone who has died or whom I keep out isn't shown at all: it would come up
 * by itself. */
export function chores(mine: Mine, reminders: readonly WaitingReminder[], today: string, apart: Apart): Chore[] {
  const waiting = remindersOut(mine) ? [] : reminders;
  const there = new Map(waiting.map((one) => [one.id, one]));
  const quiet = (text: string) => !mayMention(mine, text) || namesGone(mine, text);
  const all: Chore[] = [];
  const put = (one: Omit<Chore, 'plain'>) => all.push({ ...one, plain: !one.apart && everyday(one.text) && fine(mine, one.text) });
  const typed = new Set<string>();
  for (const { id, parts } of thingsOf(mine, 'chore')) {
    const reminder = parts.from === 'reminders';
    const text = there.get(id)?.title ?? parts.text;
    if (!text) continue;
    const on = there.get(id)?.since ?? day(parts.on) ?? today;
    const done = day(parts.done);
    const running = done ? null : number(parts.running);
    if (reminder && ((!there.has(id) && !done && running === null) || quiet(text))) continue;
    if (!reminder && !done && !parts.gone) typed.add(casefold(squash(text)));
    put({ id, text, on, reminder, running, spent: number(parts.spent) ?? 0, minutes: number(parts.minutes), done, back: day(parts.back), gone: day(parts.gone), apart: parts.apart !== undefined || apart(text, on), risky: parts.apart !== undefined, ...(parts.hidden ? { hidden: true as const } : {}) });
  }
  const had = new Set(all.map(({ id }) => id));
  for (const { id, title, since } of waiting) {
    if (had.has(id) || typed.has(casefold(title)) || quiet(title)) continue;
    put({ id, text: title, on: since, reminder: true, running: null, spent: 0, minutes: null, done: null, back: null, gone: null, apart: apart(title, since), risky: false });
  }
  return all.sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : 0));
}

const isOpen = ({ done, gone, risky }: Chore) => !done && !gone && !risky;
/** What waits now. */
export const openChores = (all: Chore[], today: string): Chore[] => all.filter((one) => isOpen(one) && !(one.back && one.back > today && one.running === null));
/** What is quiet until its day, the next to come back first. */
export const laterChores = (all: Chore[], today: string): Chore[] => all.filter((one) => isOpen(one) && one.running === null && one.back !== null && one.back > today).sort((a, b) => ((a.back as string) < (b.back as string) ? -1 : 1));
export const doneChores = (all: Chore[]): Chore[] => all.filter(({ done, risky }) => done && !risky).sort((a, b) => ((a.done as string) > (b.done as string) ? -1 : 1));
export const offList = (all: Chore[]): Chore[] => all.filter(({ gone, done, risky }) => gone && !done && !risky);
export const runningChore = (all: Chore[]): Chore | null => all.find(({ running, risky }) => running !== null && !risky) ?? null;
/** What I kept after the ways to get help had come first. */
export const heldChores = (all: Chore[]): Chore[] => all.filter(({ risky }) => risky);

/** The day the clock that runs was started. */
export const startedOn = ({ running }: Pick<Chore, 'running'>): string => localDay(running ?? 0);

// ---------- what I do with one ----------

export const adding = (text: string, today: string): Part[] => [['text', text], ['on', today]];
/** What is kept of a reminder with the first thing I do with it here. */
const kept = ({ text, on, reminder }: Chore): Part[] => [['text', text], ['on', on], ['from', reminder ? 'reminders' : null]];

/** How long its clock ran, all in all. A phone whose clock was set back doesn't make it less than what it had. */
export const elapsed = ({ running, spent }: Pick<Chore, 'running' | 'spent'>, now: number): number => spent + (running === null ? 0 : Math.max(0, now - running));

export const starting = (one: Chore, now: number): Part[] => [...kept(one), ['running', String(Math.max(0, Math.round(now)))], ['spent', String(one.spent)], ['back', null], ['gone', null]];
export const stopping = (one: Chore, now: number): Part[] => [['running', null], ['spent', String(Math.round(elapsed(one, now)))]];
/** Done, with the time of all its runs; `timed` false: without the clock, and then it isn't counted. */
export const finishing = (one: Chore, now: number, today: string, timed = one.running !== null || one.spent > 0): Part[] => [
  ...kept(one), ['done', today], ['minutes', timed ? String(Math.floor(elapsed(one, now) / 60_000)) : null], ['running', null], ['spent', null], ['back', null], ['gone', null],
];
export const puttingOff = (one: Chore, back: string, now: number): Part[] => [...kept(one), ...(one.running === null ? [] : stopping(one, now)), ['back', back], ['gone', null]];
export const takingOff = (one: Chore, today: string, now: number): Part[] => [...kept(one), ...(one.running === null ? [] : stopping(one, now)), ['gone', today], ['back', null]];
/** Every part one can have, emptied: what comes before putting it back exactly as it was. */
export const cleared: Part[] = ['text', 'on', 'from', 'running', 'spent', 'minutes', 'done', 'back', 'gone', 'apart'].map((part) => [part, null]);
/** On my list again as it was, with the time it had. */
export const again = (one: Chore): Part[] => [['done', null], ['gone', null], ['back', null], ...(one.minutes === null ? [] : [['spent', String(one.minutes * 60_000)] as Part]), ['minutes', null]];

/** Whether the clock may have been left on: it ran for hours in one go. */
export const leftOn = ({ running }: Chore, now: number): boolean => running !== null && now - running > FORGOTTEN * 60_000;

/** The days it can come back on: the coming Saturday, or the one after it when that is today or tomorrow. */
export function comeBack(today: string): { title: string; day: string }[] {
  const weekday = (((dayNumber(today) + 4) % 7) + 7) % 7;
  const toSaturday = (6 - weekday + 7) % 7;
  return [{ title: 'Tomorrow', day: addDays(today, 1) }, toSaturday < 2 ? { title: 'Next Saturday', day: addDays(today, toSaturday + 7) } : { title: 'Saturday', day: addDays(today, toSaturday) }, { title: 'In a month', day: addDays(today, LONG) }];
}

// ---------- in words ----------

const hours = (n: number) => (n === 1 ? '1 hour' : `${n} hours`);
export function minutesWords(minutes: number): string {
  if (minutes < 1) return 'Less than a minute';
  const [h, m] = [Math.floor(minutes / HOUR), minutes % HOUR];
  return [h ? hours(h) : '', m ? (m === 1 ? '1 minute' : `${m} minutes`) : ''].filter(Boolean).join(' ');
}
/** The clock as it stands: "0:42", "12:05", "1:02:05". */
export function clockWords(ms: number): string {
  const all = Math.floor(ms / 1000);
  const [h, m, s] = [Math.floor(all / 3600), Math.floor(all / 60) % 60, all % 60];
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
/** Since when it waits, and where it comes from when I didn't type it here. */
export const sinceWords = ({ on, reminder }: Pick<Chore, 'on' | 'reminder'>, today: string): string => `${reminder ? 'From my reminders,' : 'On my list'} since ${on === today ? 'today' : dateIn(on, today)}`;
const waitedDays = ({ on, done }: Chore) => (done ? dayNumber(done) - dayNumber(on) : 0);
/** "It had waited 82 days.", or nothing for one that didn't. */
export const waitedWords = (one: Chore): string | null => (waitedDays(one) > 1 ? `It had waited ${waitedDays(one)} days.` : null);
export const backWords = ({ back }: Chore, today: string): string => `It comes back on ${dayAhead(back as string, today)}.`;
export const doneLine = (one: Chore, today: string): string => [one.minutes === null ? 'Done' : minutesWords(one.minutes), dateIn(one.done as string, today)].join('. ');

/** Minutes I typed, or null. */
export const typedMinutes = (words: string): number | null => (/^\d{1,4}$/.test(words.trim()) ? Number(words.trim()) : null);

const SMALL = new Set('the a an my to of in on for and with at from it is his her our two three new old up out off мой моя мои на в и с для от по'.split(' '));
const wordsOf = (text: string) => new Set(casefold(text).split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2 && !SMALL.has(word)));
/** The last time I did the same, or something like it: "The last time it took 25 minutes, in March." The same words, or two that tell what it is. */
export function lastTime(all: Chore[], one: Chore, today: string): string | null {
  const mine = wordsOf(one.text);
  const same = doneChores(all).find((had) => {
    if (had.id === one.id || had.minutes === null || had.apart) return false;
    const theirs = wordsOf(had.text);
    const shared = [...mine].filter((word) => theirs.has(word)).length;
    return shared >= 2 || (shared > 0 && shared === mine.size && shared === theirs.size);
  });
  if (!same) return null;
  const on = same.done as string;
  const month = MONTH_NAMES[Number(on.slice(5, 7)) - 1];
  // the button on the gray coat was another button: it is only said to be like this one
  const itself = [...wordsOf(same.text)].sort().join(' ') === [...mine].sort().join(' ');
  return `${itself ? 'The last time it' : 'Something like it'} took ${minutesWords(same.minutes as number).toLowerCase()}, in ${dayNumber(today) - dayNumber(on) > 300 ? `${month} ${on.slice(0, 4)}` : month}.`;
}

/** Of what waited a month or longer, how many took under an hour. No count of a few, and none when most took longer: it is there to
 * show that they are small. */
export function underAnHour(all: Chore[]): Often | null {
  const counted = all.filter((one) => one.done && one.minutes !== null && !one.apart && waitedDays(one) >= LONG);
  const yes = counted.filter(({ minutes }) => (minutes as number) < HOUR).length;
  return yes * 2 >= counted.length ? often(yes, counted.length) : null;
}
export const underAnHourWords = ({ yes, all }: Often): string => `Of ${all} chores that had waited a month or longer, ${yes} took under an hour.`;

// ---------- on Me ----------

/** What Me may bring up by itself: a plain errand, and a reminder only when it has waited a month. Anything else I wrote stays on
 * the page and is never "one thing for today": nobody can tell from a line whether it is about a cat or about not being here. */
const may = (one: Chore, today: string) => one.plain && !one.hidden && one.running === null && (one.back ? one.back <= today : dayNumber(today) - dayNumber(one.on) >= (one.reminder ? LONG : 1));

/** The chores Me's one card can show, at most two a day so that a long list doesn't push out the rest: what came back today, then
 * others in turn. */
export function choreThings(all: Chore[], today: string, others = 0): OneThing[] {
  const some = openChores(all, today).filter((one) => may(one, today));
  const back = some.filter((one) => one.back === today).slice(0, 2);
  const rest = some.filter((one) => one.back !== today);
  // two of them at a time, and the next two once everything on the card had its day (onething.ts): so each of them gets its turn
  const two = Math.min(2, rest.length);
  const from = two ? (Math.floor(turnOf(today) / (others + two)) * 2) % rest.length : 0;
  return [...back, ...[...rest.slice(from), ...rest.slice(0, from)].slice(0, two)].map((one) => ({
    ...(one.back === today ? { first: true as const } : {}),
    key: `chore:${one.id}`, title: one.text, detail: [`${sinceWords(one, today)}.`, lastTime(all, one, today)].filter(Boolean).join(' '), button: 'Open it', to: '/waiting', params: { id: one.id },
    hide: { kind: 'chore', id: one.id, part: 'hidden', title: 'This won’t show on Me again.', detail: 'It stays on my list. In Settings I can bring it back.', with: one.reminder ? kept(one) : undefined },
  }));
}

/** The row on Me: the one that waits longest by its name, when it is one Me may name and I didn't hide it, else since when it waits. Null when nothing
 * does. */
export function waitingLine(all: Chore[], today: string): string | null {
  const clock = runningChore(all);
  if (clock) return startedOn(clock) < today ? `The clock is still running, since ${dateIn(startedOn(clock), today)}` : 'The clock is running';
  const waits = openChores(all, today).filter(({ apart }) => !apart);
  const first = waits.find(({ hidden }) => !hidden) ?? waits[0];
  if (first?.plain && !first.hidden) return `${first.text.trim().replace(/[.…]+$/u, '')}${waits.length > 1 ? `, and ${waits.length - 1} more` : ''}`;
  if (first) return first.on === today ? 'Written down today' : waits.length === 1 ? `One thing waits, since ${dateIn(first.on, today)}` : `${waits.length} things wait, the first since ${dateIn(first.on, today)}`;
  const [next] = laterChores(all, today);
  return next ? `Back on ${dayAhead(next.back as string, today)}` : null;
}
export const WAITING_INVITE = 'A chore I keep putting off, and how long it really takes';

// ---------- Irene's ----------

const HERS: [text: string, waited: number, minutes: number, ago: number][] = [
  ['Descale the kettle', 41, 12, 8], ['Send the parcel to Mom', 33, 24, 19], ['Sew the button on the gray coat', 58, 25, 47], ['New bulb for the bike lamp', 75, 9, 61], ['Print photos for Grandpa', 96, 38, 80],
  ['Sort the paint tubes', 120, 52, 104], ['Clean out the storage room', 210, 185, 133], ['Change my address at the bank', 64, 7, 160], ['Hang the mirror in the hall', 88, 41, 190], ['Repair the kitchen drawer', 140, 95, 224], ['Return the library books', 35, 30, 260], ['Bleed the radiators', 49, 18, 300],
];

/** What Irene got done, by the day it is now, and one thing she typed that comes back in a few days. */
export function sampleChores(today: string): Mine {
  const out: Mine = {};
  const put = (id: string, parts: Part[]) => {
    for (const [part, words] of parts) if (words) out[mineKey.part('chore', id, part)] = words;
  };
  HERS.forEach(([text, waited, minutes, ago], i) => put(`irene${i + 1}`, [...adding(text, addDays(today, -ago - waited)), ['done', addDays(today, -ago)], ['minutes', String(minutes)]]));
  put('ireneShelf', [...adding('Ask the landlord about the shelf again', addDays(today, -52)), ['back', addDays(today, 5)]]);
  return out;
}

/** What waits in Irene's reminders without a day. */
export const sampleReminders = (today: string): WaitingReminder[] => [
  { id: 'irene-coat', title: 'Sew two buttons on the blue coat', since: addDays(today, -82) },
  { id: 'irene-tax', title: 'Find the receipts for the studio', since: addDays(today, -47) },
  { id: 'irene-frame', title: 'Frame the Kyoto drawing', since: addDays(today, -31) },
  { id: 'irene-plant', title: 'Bigger pot for the fig tree', since: addDays(today, -12) },
];
