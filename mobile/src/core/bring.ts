// Bringing in my messages and notes with one shortcut, "Bring to Selfkeeper". Selfkeeper starts it, says how many days
// back to look, notices how it ended, and words the rows and the page. What it hands over is read in shortcut.ts.
//
// The shortcut asks the app twice, "Days of messages" and "Days of notes" (plugins/shortcuts/WhatToBring.swift), finds
// what is that new, and hands it over. So one shortcut does the first time, every time after, and the runs nobody
// started: with the automation on, it runs whenever Selfkeeper opens. Asked for nothing, it finds nothing.
// No React Native here, so tests run it.

import { addDays, count, localDay, when } from './dates.ts';
import { handedChats, handedWith, isName, type FromShortcuts, type Handed } from './shortcut.ts';
import { casefold } from './text.ts';

/** The shortcut's iCloud link, the way to share one: it opens in Shortcuts with one button to add it. The link keeps the
 * shortcut as it was when it was copied, so a change to it needs a new link here. plugins/shortcuts/build.py has its steps.
 * Null would be none to give; then only someone who already has something from Shortcuts sees the rows. */
export const SHORTCUT: string | null = 'https://www.icloud.com/shortcuts/295144ecae114563868b84fee972a683';
/** Whether that link brings the automation along, off until I turn it on. Without it I add one in the shortcut first. */
export const WITH_AUTOMATION: boolean = false;
export const NAME = 'Bring to Selfkeeper';

export type Kind = 'messages' | 'notes';
export const KINDS = ['messages', 'notes'] as const;

const DAY = 86_400_000;
const HOUR = 3_600_000;
const OLD = 7; // days without a run until the row stops saying all is here
/** The iPhone finds 500 messages at once and no more (seen on iOS 27), the oldest first, the way the shortcut sorts them.
 * With almost that many handed over, there may be more after them. */
const FULL = 450;
const STUCK = 3; // pieces in a row that brought nothing further, until I'm asked whether to go on

/**
 * One kind's road so far. Times are in milliseconds, 0 for never.
 *
 * Messages come in pieces, the oldest first, so two stretches of my life can be in at once: the one that goes up to the
 * last run (`from` to `at`), and one that began further back and hasn't reached it yet (`begin` to `to`).
 */
export type Road = {
  /** all is in from the first until the second. The second is when it was last handed over, or, with more to come, the time
   * of the last message that is in */
  from: number;
  at: number;
  /** there is more between `at` and now: the last piece was full */
  more: boolean;
  /** the stretch from further back that is still growing */
  begin: number;
  to: number;
  /** the first message or note that is in. As long as there is none, the stretch above was only looked through: on a new
   * iPhone they may still be on their way from iCloud, so every run looks through all of it again */
  first: number;
  /** how many days to step over, because a day had more than the phone finds at once; and the days that are not whole */
  skip: number;
  missed: string[];
  /** I started it and pieces are missing: the next one starts by itself when the last one is in */
  going: boolean;
  /** how long the last one I started took */
  took: number;
  /** when I started a run nobody has answered yet, and the day it looks back to */
  started: number;
  since: number;
  /** how the last try ended, when it brought nothing, and what the phone said about it */
  end: null | 'stopped' | 'refused' | 'missing' | 'failed' | 'nothing' | 'unread';
  said: string;
  /** the automation is on: the shortcut asked while Selfkeeper was on the screen, in two openings one after the other */
  auto: boolean;
  /** when it last did, 0 when it never did, or not in the last opening long enough to see it */
  asked: number;
};
export const NO_ROAD: Road = { from: 0, at: 0, more: false, begin: 0, to: 0, first: 0, skip: 0, missed: [], going: false, took: 0, started: 0, since: 0, end: null, said: '', auto: false, asked: 0 };
export type Roads = Record<Kind, Road>;
export const NO_ROADS: Roads = { messages: NO_ROAD, notes: NO_ROAD };

const start = (day: string) => new Date(`${day}T00:00:00`).getTime();

/** A road as it was kept. Build 10 knew only the first day of a run that was cut short, and called all after it in: from
 * that day on, the pieces are brought again. `first` is the day of the first message or note that is in. What builds 10 and
 * 11 took for the automation (`own`) could be a run I had started, so it is left out: the next one of its own says it. */
export function roadFrom(kept: (Partial<Road> & { cut?: string | null; own?: boolean }) | undefined, first: string | null): Road {
  const { cut, own, ...all } = { ...NO_ROAD, ...kept };
  if (!all.at) return all;
  if (all.from) return all.first || !first ? all : { ...all, first: start(first) };
  const begun = first ? start(first) : all.at;
  return cut ? { ...all, from: all.at, begin: start(cut), to: start(cut), first: begun } : { ...all, from: begun, first: begun };
}

/** Some of what I asked for is still missing. */
export const unfinished = ({ to, more }: Pick<Road, 'to' | 'more'>): boolean => to > 0 || more;

/** What the shortcut is told, in seconds: look back to the first, and nothing before the second (want.json). */
export type Want = Partial<Record<Kind, [since: number, after: number]>>;

/** Where new ones begin: after the last one that is in, or a day before the last run, since some arrive late. When none has
 * come yet, as far back as the last time. */
const newOnes = ({ from, at, more, to, first, skip }: Road) => (!first ? from : more ? at + (to ? 0 : skip * DAY) : at - DAY);

/** I press the button, or the next piece starts. `back` is how many days; without it, as far as the try that didn't work,
 * or where the last piece ended, or since the last time, or a month of messages and all notes. */
export function started(road: Road, kind: Kind, now: number, back?: number): Road {
  const again = (road.end || road.started) && road.since;
  const next = road.to ? road.to + road.skip * DAY : road.at ? newOnes(road) : kind === 'messages' ? now - 30 * DAY : 0;
  return { ...road, started: now, since: back ? now - back * DAY : again || next, end: null, said: '', going: kind === 'messages', skip: back ? 0 : road.skip };
}

/** How many days back the last run looked, a month at least: when it found nothing, trying again looks as far. */
export const lookedBack = ({ from, at }: Pick<Road, 'from' | 'at'>): number => Math.max(30, Math.ceil((at - from) / DAY));

/** What each kind wants of the next run. While pieces follow one another, only what I started; and after the phone said no
 * nothing until I try again, or the automation would run into it each time the app opens. */
export function wanted(roads: Roads): Want {
  const want: Want = {};
  for (const kind of KINDS) {
    const road = roads[kind];
    const { at, started: mine, since, end, said, going } = road;
    const refused = end === 'refused' || end === 'missing' || (end === 'failed' && !!said);
    if (mine) want[kind] = [Math.floor(since / 1000), 0];
    else if (at && !(going && unfinished(road)) && !refused) want[kind] = [Math.floor(newOnes(road) / 1000), Math.ceil((at + HOUR) / 1000)];
  }
  return want;
}

/** One handing over: which kind the shortcut had asked about, how many days back, whether Selfkeeper was on the screen when
 * it asked, and when this came. */
export type Run = { kind: Kind | null; days: number | null; at: number | null; open: boolean };

/** From the name of the file it left ("messages-30-1766533333123.txt", "messages-1-open-1766533333123.txt"); one without them
 * comes from a shortcut of my own. */
export function runOf(name: string): Run {
  const said = /^(messages|notes)-(\d+)(-open)?-(\d+)\.txt$/.exec(name);
  return said ? { kind: said[1] as Kind, days: Number(said[2]), at: Number(said[4]), open: !!said[3] } : { kind: null, days: null, at: null, open: false };
}

/** What is in after a run that looked back to `start`: up to `end`, which is now, or its last message when it was full. */
function further(road: Road, start: number, end: number, full: boolean): Road {
  const { from, at, begin, to, skip, more } = road;
  const follows = to > 0 && start <= to + skip * DAY; // it goes on from the pieces before it
  const reached = follows ? to : !to && more ? at : 0;
  // a day with more than the phone finds at once brings the same ones again: the next piece steps over to the next day
  if (full && reached && end < reached + 1000) return { ...road, skip: skip + 1, going: road.going && skip + 1 < STUCK };
  const missed = skip && reached && start > reached ? [...new Set([...road.missed, localDay(reached)])] : road.missed;
  const first = follows ? Math.min(begin, start) : start;
  if (at && end < from) return { ...road, begin: first, to: end, skip: 0, missed };
  const joins = follows || !at || start < from;
  return {
    ...road,
    from: at ? (joins ? Math.min(from, first) : from) : first,
    at: full ? Math.max(at, end) : end,
    more: full && (more || end > at),
    begin: joins ? 0 : begin,
    to: joins ? 0 : to,
    skip: joins || !to ? 0 : skip,
    missed,
  };
}

/** Whether something came that I didn't start, while the app was open (`open` is since when, Infinity while it isn't). The next
 * piece waits for such a run to be through. It may still be one I started in Shortcuts, so it doesn't say that the automation
 * is on. One I start for my notes looks for messages too, so it counts as started for both. */
export const byItself = (roads: Roads, run: Run, open: number): boolean => !!run.kind && run.at !== null && run.at >= open && !KINDS.some((kind) => roads[kind].started);

/** Whether the automation may have run. A run I start leaves Selfkeeper for the Shortcuts app before it asks. Only the question about
 * messages counts, the first thing the shortcut does: when it gets to my notes I may be back here already. */
const automatic = (roads: Roads, run: Run): boolean => run.open && run.kind === 'messages' && !KINDS.some((kind) => roads[kind].started);

const APART = 60_000; // two openings this near each other count as one

/** The shortcut asked while Selfkeeper was open. Once can be a run I started by hand, with a quick way back here (seen on a test
 * iPhone, 2.5 seconds). The automation does it each time Selfkeeper opens, so it counts as on when the opening before had one
 * too. For all I ever brought in here: it is the same shortcut for both. `open` is since when the app is open. */
function noticed(roads: Roads, run: Run, open: number): Roads {
  const at = run.at ?? 0;
  if (!KINDS.some((kind) => roads[kind].at && roads[kind].asked < open)) return roads; // this opening has its own already
  const seen = (road: Road): Road => (road.at && road.asked < open ? { ...road, auto: road.auto || (road.asked > 0 && at >= open && at - road.asked >= APART), asked: at } : road);
  return { messages: seen(roads.messages), notes: seen(roads.notes) };
}

/** Selfkeeper was open for as long as the shortcut can take, and it didn't ask. Once can be a slow phone; the second time the
 * automation is off. */
export function quiet(roads: Roads, open: number): Roads {
  if (!KINDS.some((kind) => (roads[kind].auto || roads[kind].asked) && roads[kind].asked < open) || KINDS.some((kind) => roads[kind].started)) return roads;
  const less = (road: Road): Road => (road.asked < open ? { ...road, asked: 0, auto: road.auto && road.asked > 0 } : road);
  return { messages: less(roads.messages), notes: less(roads.notes) };
}

/** The roads after a run. `came` is what could be read in it, `n` how many things there were in it at all, and `open` since when the
 * app is open. */
export function handedOver(roads: Roads, run: Run, came: FromShortcuts, n: number, now: number, open = Infinity): Roads {
  const found = KINDS.filter((kind) => came[kind].length);
  const at = Math.min(run.at ?? now, now);
  // it was asked for nothing, and brought nothing. Two runs at once can take each other's answers: what is in it counts
  if (run.days === 0 && !found.some((kind) => roads[kind].started)) return automatic(roads, run) ? noticed(roads, run, open) : roads;
  const kinds = run.kind && !(found.length && !found.includes(run.kind)) ? [run.kind] : found;
  // something came, and nothing in it is a message or a note
  if (!found.length && n) {
    const kind = run.kind ?? KINDS.find((one) => roads[one].started) ?? 'messages';
    return { ...roads, [kind]: { ...roads[kind], started: 0, end: 'unread', said: '', going: false } };
  }
  const out = { ...roads };
  for (const kind of kinds) {
    // what was looked through while nothing came isn't in
    const road = came[kind].length && !roads[kind].first ? { ...roads[kind], from: 0, at: 0, more: false, begin: 0, to: 0, skip: 0, missed: [] } : roads[kind];
    const times = came[kind].map(([time]) => (typeof time === 'number' ? time : start(time)));
    const [first, last] = [times.reduce((a, b) => Math.min(a, b), at), Math.min(at, times.reduce((a, b) => Math.max(a, b), 0))];
    const days = kind === run.kind ? run.days : null;
    const asked = !!days || !!road.started;
    // a shortcut of my own doesn't say where it began: what was missing still is
    if (!asked && unfinished(road)) continue;
    const begun = days ? at - days * DAY : road.started ? road.since : road.at || first;
    const full = asked && kind === 'messages' && n >= FULL && last > 0;
    const next = further({ ...road, first: times.length ? Math.min(road.first || first, first) : road.first }, begun, full ? last : at, full);
    out[kind] = {
      ...next,
      going: next.going && unfinished(next),
      took: road.started ? at - road.started : road.took,
      started: 0,
      since: 0,
      end: null,
      said: '',
    };
  }
  return automatic(roads, run) ? noticed(out, run, open) : out;
}

/** The kind whose next piece starts by itself now, or null. */
export const goesOn = (roads: Roads): Kind | null => KINDS.find((kind) => roads[kind].going && !roads[kind].started && unfinished(roads[kind])) ?? null;

/** No next piece by itself: I stopped it, or left. What is in stays, and it can go on from there. */
export function halted(roads: Roads): Roads {
  return KINDS.some((kind) => roads[kind].going) ? { messages: { ...roads.messages, going: false }, notes: { ...roads.notes, going: false } } : roads;
}

/** Whether a run I started is one to wait for: it is over after an hour, or when the clock was set back. */
const awaited = ({ started }: Road, now: number) => started > 0 && now - started < HOUR && started <= now;

/** The kind I was waiting for when the phone closed the app, or null. The app then starts on its first screen, and the page
 * I left has to be opened again. `link` is what the app was opened with: one of its own goes where it says. */
export const waitedFor = (roads: Roads, now: number, link: string | null): Kind | null => (link && !cameBack(link) ? null : (KINDS.find((kind) => awaited(roads[kind], now)) ?? null));

/** The roads without the runs nobody has heard of for too long: Shortcuts was closed, or never came back. When one brings
 * something after all, it still counts. */
export function givenUp(roads: Roads, now: number): Roads {
  const out = { ...roads };
  for (const kind of KINDS) if (roads[kind].started && !awaited(roads[kind], now)) out[kind] = { ...roads[kind], started: 0, going: false, end: 'failed', said: '' };
  return KINDS.some((kind) => out[kind] !== roads[kind]) ? out : roads;
}

/** How far the pieces have come, in days and from 0 to 1. Null when nothing is missing. */
export function howFar(road: Road, now: number): { from: string; to: string; then: string | null; part: number } | null {
  if (!unfinished(road)) return null;
  const until = road.to || road.at;
  const goal = road.to ? road.from : now;
  const begun = Math.max(road.to ? road.begin : road.from, road.first);
  return { from: localDay(Math.min(begun, until)), to: localDay(until), then: road.to && road.from < road.at ? localDay(road.from) : null, part: goal > begun ? Math.min(1, Math.max(0, (until - begun) / (goal - begun))) : 1 };
}

/** How a run ended, from the address Shortcuts comes back with. */
export type Back = { how: 'done' | 'stopped' | 'failed'; said: string };
const BACK = 'from-shortcuts';

/** The address that starts the shortcut and brings me back, whichever way it ends (Apple's x-callback-url). */
export function startLink(): string {
  const back = (how: Back['how']) => encodeURIComponent(`selfkeeper://${BACK}?how=${how}`);
  return `shortcuts://x-callback-url/run-shortcut?name=${encodeURIComponent(NAME)}&x-success=${back('done')}&x-cancel=${back('stopped')}&x-error=${back('failed')}`;
}
/** The shortcut itself, to turn on what runs it by itself. */
export const openLink = `shortcuts://open-shortcut?name=${encodeURIComponent(NAME)}`;

/** The way back, or null when the link is another one. What the shortcut's result was isn't looked at. */
export function cameBack(link: string): Back | null {
  const at = /^(?:selfkeeper:)?\/{0,3}from-shortcuts\/?(?:\?(.*))?$/s.exec(link);
  if (!at) return null;
  const said = new Map(
    (at[1] ?? '').split('&').map((pair) => {
      const [key, ...rest] = pair.split('=');
      let value = rest.join('=').replace(/\+/g, ' ');
      try {
        value = decodeURIComponent(value);
      } catch {
        // as it is
      }
      return [key, value];
    }),
  );
  const how = said.get('how');
  return how === 'done' || how === 'stopped' || how === 'failed' ? { how, said: how === 'failed' ? (said.get('errorMessage') ?? '').trim().slice(0, 300) : '' } : null;
}

/** The phone's way to say that a shortcut hands over too much, until I turn a switch on (seen in English). */
const TOO_MUCH = /trying to share \d|large amounts? of data/i;
/** And that there is no shortcut with this name: "Could not find the shortcut “Bring to Selfkeeper.”" (seen on iOS 27). */
const NOT_THERE = /could(?: not|n.t) find the shortcut/i;

/** The roads after a run came back without having brought what I started it for. */
export function ended(roads: Roads, { how, said }: Back): Roads {
  const out = { ...roads };
  for (const kind of KINDS) {
    if (!roads[kind].started) continue;
    out[kind] = { ...roads[kind], started: 0, going: false, end: how === 'done' ? 'nothing' : how === 'stopped' ? 'stopped' : TOO_MUCH.test(said) ? 'refused' : NOT_THERE.test(said) ? 'missing' : 'failed', said };
  }
  return out;
}

/** When Shortcuts has come back and what it left is read: the roads, and the kind whose next piece starts now. What I waited
 * for and didn't get went wrong. With it here the pieces go on, also when the shortcut failed after it: on a phone without
 * Notes it does so each time, once my messages are in. Only my own Stop halts them. */
export function backHome(roads: Roads, back: Back): { roads: Roads; next: Kind | null } {
  if (KINDS.some((kind) => roads[kind].started)) return { roads: ended(roads, back), next: null };
  return back.how === 'stopped' ? { roads: halted(roads), next: null } : { roads, next: goesOn(roads) };
}

/** What the row on the Add page says, and what a tap does; a check means all is here and there is nothing to do. */
export function rowOf(kind: Kind, road: Road, n: number, today: string): { detail: string; right: string | null; check: boolean } {
  if (road.started) return { detail: 'Waiting for the Shortcuts app', right: null, check: false };
  if (road.end === 'unread') return { detail: 'What came last couldn’t be read', right: 'See why', check: false };
  if (road.end) return { detail: road.end === 'stopped' ? 'I stopped the last try' : road.end === 'missing' ? 'The shortcut isn’t there' : 'The last try didn’t work', right: 'See why', check: false };
  if (unfinished(road)) return { detail: `Some are missing after ${when(localDay(road.to || road.at))}`, right: 'Go on', check: false };
  if (road.at && !n) return { detail: 'The shortcut found none', right: 'Try again', check: false };
  if (!road.at && !n) return { detail: kind === 'messages' ? 'Who I write with, and when' : 'What I wrote down, on its day', right: 'Bring in', check: false };
  // from a shortcut I made myself, before Selfkeeper kept when it ran
  if (!road.at) return { detail: `${count(n, kind === 'messages' ? 'message' : 'note')} came in`, right: null, check: true };
  const last = localDay(road.at);
  if (last < addDays(today, -OLD)) return { detail: `They stop at ${when(last)}`, right: 'Bring new ones', check: false };
  if (road.auto) return { detail: 'New ones come in by themselves', right: null, check: true };
  return { detail: last === today ? 'In up to today' : `In up to ${when(last)}`, right: null, check: true };
}

/** Who all of it is with: "With 14 people, in 3 groups, and from 22 numbers that aren't in my contacts". Null for nobody. */
export function withWhom(messages: Handed[], me: ReadonlySet<string>): string | null {
  const { people, groups, numbers } = handedWith(messages, me);
  const said = [
    people ? `with ${count(people, 'person', 'people')}` : '',
    groups ? `in ${count(groups, 'group')}` : '',
    numbers ? `from ${count(numbers, 'number')} that ${numbers === 1 ? 'isn’t' : 'aren’t'} in my contacts` : '',
  ].filter(Boolean);
  const line = said.length > 2 ? `${said[0]}, ${said[1]}, and ${said[2]}` : said.join(', and ');
  return line ? line[0].toUpperCase() + line.slice(1) : null;
}

/** Who I talked to in the last month of what came in: the people I wrote with, most messages first. `since` is the first
 * day of it, null when it goes back the whole month. Numbers without a name are nobody to show. */
export function lately(messages: Handed[], me: ReadonlySet<string>, now: number): { since: string | null; people: { name: string; n: number }[] } | null {
  const month = now - 30 * DAY;
  const fresh = messages.filter(([at]) => at >= month);
  if (!fresh.length) return null;
  const people: { name: string; n: number }[] = [];
  for (const { name, group, rows } of handedChats(messages, me)) {
    const mine = rows.filter(({ at }) => at >= month);
    if (group || !isName(name) || !mine.some((one) => one.mine)) continue;
    const same = people.find((one) => casefold(one.name) === casefold(name)); // two chats with one person: the phone's own name for them, and their number
    if (same) same.n += mine.length;
    else people.push({ name, n: mine.length });
  }
  if (!people.length) return null;
  const first = fresh.reduce((a, [at]) => Math.min(a, at), Infinity);
  return { since: first > month + 3 * DAY ? localDay(first) : null, people: people.sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)) };
}
