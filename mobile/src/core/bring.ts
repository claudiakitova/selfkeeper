// Bringing in my messages and notes with one shortcut, "Bring to Selfkeeper". Selfkeeper starts it, says how many days
// back to look, notices how it ended, and words the rows and the page. What it hands over is read in shortcut.ts.
//
// The shortcut asks the app twice, "Days of messages" and "Days of notes" (plugins/shortcuts/WhatToBring.swift), finds
// what is that new, and hands it over. So one shortcut does the first time, every time after, and the runs nobody
// started: with the automation on, it runs whenever Selfkeeper opens. Asked for nothing, it finds nothing.
// No React Native here, so tests run it.

import { addDays, count, localDay, when } from './dates.ts';
import { handedChats, isNumber, type FromShortcuts, type Handed } from './shortcut.ts';

/** The shortcut's iCloud link, the way to share one: it opens in Shortcuts with one button to add it. Null while there is
 * none to give; then only someone who already has something from Shortcuts sees the rows. */
export const SHORTCUT: string | null = null;
export const NAME = 'Bring to Selfkeeper';

export type Kind = 'messages' | 'notes';
export const KINDS = ['messages', 'notes'] as const;

const DAY = 86_400_000;
const HOUR = 3_600_000;
const OLD = 7; // days without a run until the row stops saying all is here
const FULL = 450; // this many at once, and the phone may have stopped before the first day: others saw it find about 500 at a time

/** One kind's road so far. Times are in milliseconds, 0 for never. */
export type Road = {
  /** when it was last handed over */
  at: number;
  /** when I started a run nobody has answered yet, and the day it looks back to */
  started: number;
  since: number;
  /** how the last try ended, when it brought nothing, and what the phone said about it */
  end: null | 'stopped' | 'refused' | 'missing' | 'failed' | 'nothing' | 'unread';
  said: string;
  /** a run came in that I didn't start: the automation is on */
  own: boolean;
  /** the first day of a run that stopped before the day it should have gone back to */
  cut: string | null;
};
export const NO_ROAD: Road = { at: 0, started: 0, since: 0, end: null, said: '', own: false, cut: null };
export type Roads = Record<Kind, Road>;
export const NO_ROADS: Roads = { messages: NO_ROAD, notes: NO_ROAD };

/** What the shortcut is told, in seconds: look back to the first, and nothing before the second (want.json). */
export type Want = Partial<Record<Kind, [since: number, after: number]>>;

/** I press the button. `back` is how many days; without it, as far as the try that didn't work, or since the last time, or
 * a month of messages and all notes. */
export function started(road: Road, kind: Kind, now: number, back?: number): Road {
  const again = (road.end || road.started) && road.since;
  const since = back ? now - back * DAY : again ? again : road.at ? road.at - DAY : kind === 'messages' ? now - 30 * DAY : 0;
  // if they come by themselves, the next run that nobody started says so again
  return { ...road, started: now, since, end: null, said: '', own: false };
}

/** What each kind wants of the next run. After a refusal nothing until I try again, or the automation would run into it
 * each time the app opens. */
export function wanted(roads: Roads): Want {
  const want: Want = {};
  for (const kind of KINDS) {
    const { at, started: since, since: from, end } = roads[kind];
    if (since) want[kind] = [Math.floor(from / 1000), 0];
    else if (at && end !== 'refused' && end !== 'missing' && end !== 'failed') want[kind] = [Math.floor((at - DAY) / 1000), Math.ceil((at + HOUR) / 1000)];
  }
  return want;
}

/** One handing over: which kind the shortcut had asked about, how many days back, and when. */
export type Run = { kind: Kind | null; days: number | null; at: number | null };

/** From the name of the file it left ("messages-30-1766533333123.txt"); one without them comes from a shortcut of my own. */
export function runOf(name: string): Run {
  const said = /^(messages|notes)-(\d+)-(\d+)\.txt$/.exec(name);
  return said ? { kind: said[1] as Kind, days: Number(said[2]), at: Number(said[3]) } : { kind: null, days: null, at: null };
}

/** The roads after a run. `came` is what could be read in it, `empty` whether there was anything in it at all, `open`
 * since when the app is on the screen (Infinity while it isn't): a run that came then, and that I didn't start, ran by
 * itself. One I start for my notes brings what is new in my messages too, so it counts as started for both. */
export function handedOver(roads: Roads, run: Run, came: FromShortcuts, empty: boolean, now: number, open: number): Roads {
  if (run.days === 0) return roads; // it was asked for nothing, and brought nothing
  const at = run.at ?? now;
  const kinds = run.kind ? [run.kind] : KINDS.filter((kind) => came[kind].length);
  // something came, and nothing in it is a message or a note
  if (!came.messages.length && !came.notes.length && !empty) {
    const kind = run.kind ?? KINDS.find((one) => roads[one].started) ?? 'messages';
    return { ...roads, [kind]: { ...roads[kind], started: 0, end: 'unread', said: '' } };
  }
  const mine = KINDS.some((kind) => roads[kind].started);
  const out = { ...roads };
  for (const kind of kinds) {
    const road = roads[kind];
    const days = kind === 'messages' ? came.messages.map(([time]) => time) : [];
    const first = days.reduce((a, b) => Math.min(a, b), Infinity);
    const from = run.days ? localDay(at - run.days * DAY + DAY) : null;
    const cut = from && days.length >= FULL && localDay(first) > from ? localDay(first) : null;
    out[kind] = {
      at: Math.max(road.at, at),
      started: 0,
      since: 0,
      end: null,
      said: '',
      own: !mine && !!run.kind && at >= open,
      cut: cut ?? (from && road.cut && from < road.cut ? null : road.cut),
    };
  }
  return out;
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
    out[kind] = { ...roads[kind], started: 0, end: how === 'done' ? 'nothing' : how === 'stopped' ? 'stopped' : TOO_MUCH.test(said) ? 'refused' : NOT_THERE.test(said) ? 'missing' : 'failed', said };
  }
  return out;
}

/** What the row on the Add page says, and what a tap does; a check means all is here and there is nothing to do. */
export function rowOf(kind: Kind, road: Road, n: number, today: string): { detail: string; right: string | null; check: boolean } {
  if (road.started) return { detail: 'Waiting for the Shortcuts app', right: null, check: false };
  if (road.end === 'unread') return { detail: 'What came last couldn’t be read', right: 'See why', check: false };
  if (road.end) return { detail: road.end === 'stopped' ? 'I stopped the last try' : road.end === 'missing' ? 'The shortcut isn’t there' : 'The last try didn’t work', right: 'See why', check: false };
  if (road.at && !n) return { detail: 'The shortcut found none', right: 'Try again', check: false };
  if (!road.at && !n) return { detail: kind === 'messages' ? 'Who I write with, and when' : 'What I wrote down, on its day', right: 'Bring in', check: false };
  // from a shortcut I made myself, before Selfkeeper kept when it ran
  if (!road.at) return { detail: `${count(n, kind === 'messages' ? 'message' : 'note')} came in`, right: null, check: true };
  const last = localDay(road.at);
  if (last < addDays(today, -OLD)) return { detail: `They stop at ${when(last)}`, right: 'Bring new ones', check: false };
  if (road.own) return { detail: 'New ones come in by themselves', right: null, check: true };
  return { detail: last === today ? 'In up to today' : `In up to ${when(last)}`, right: null, check: true };
}

/** Who I talked to in the last month of what came in: the people I wrote with, most messages first. `since` is the first
 * day of it, null when it goes back the whole month. Numbers without a name are nobody to show. */
export function lately(messages: Handed[], me: ReadonlySet<string>, now: number): { since: string | null; people: { name: string; n: number }[] } | null {
  const month = now - 30 * DAY;
  const fresh = messages.filter(([at]) => at >= month);
  if (!fresh.length) return null;
  const people = handedChats(messages, me).flatMap(({ name, group, rows }) => {
    const mine = rows.filter(({ at }) => at >= month);
    return !group && !isNumber(name) && mine.some((one) => one.mine) ? [{ name, n: mine.length }] : [];
  });
  if (!people.length) return null;
  const first = fresh.reduce((a, [at]) => Math.min(a, at), Infinity);
  return { since: first > month + 3 * DAY ? localDay(first) : null, people: people.sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)) };
}
