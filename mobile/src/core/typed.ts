// What I typed here, as one file of my own: a page that opens in any browser, also in twenty years, with the same words
// inside it in the form Selfkeeper reads. On another phone, Add files brings them back, and what I wrote there already
// stays as it is. My photos and downloads aren't in it: they are files already. No React Native here, so tests run it.

import type { Entry } from './ask.ts';
import { count, joined, when } from './dates.ts';
import { asISay, fixesOf, fixSaid } from './fixes.ts';
import { noteKey, shownNotes, type Home, type Note } from './life.ts';
import { withoutCopies } from './markof.ts';
import { KINDS_OF_MINE, said, saidUnder, thingsOf, type KindOfMine, type Mine } from './mine.ts';
import { OWN_KINDS, marksOf } from './mywords.ts';

/** `name`: my own name, when I typed it (Settings). */
export type Typed = { mine: Mine; notes: Note[]; homes: Home[]; name?: string };

const MARK = 'what-i-typed'; // how the file is known again
const START = `<script type="application/json" id="${MARK}">`;
const END = '</script>';
/** A file larger than this is no page of ours: a life of lines and notes is far under it. */
export const LARGEST_TYPED = 30_000_000;

/** "what-i-typed-2026-12-24.html" */
export const typedName = (today: string): string => `${MARK}-${today}.html`;

function parts({ mine, notes, homes }: Typed): string[] {
  const own = shownNotes(notes).length;
  const lines = Object.keys(mine).filter((key) => said(mine, key)).length;
  const other = own || homes.length ? 'other ' : '';
  return [
    own ? count(own, 'note') : '',
    homes.length ? count(homes.length, 'home') : '',
    lines ? count(lines, `${other}line or mark`, `${other}lines and marks`) : '',
  ].filter(Boolean);
}

/** How much there is, in words: "12 notes, 2 homes and 30 other lines and marks". Null when I haven't typed anything. */
export const typedLine = (typed: Typed): string | null => joined(parts(typed)) || null;

/** The last time I saved the file on this phone: the day, and what I had typed by then, as a short print of it (only to see whether
 * anything is new since). */
export type Saved = { on: string; print: string };

/** A short print of all I typed: the same words give the same one, whatever order they are kept in. */
export function typedPrint({ mine, notes, homes, name }: Typed): string {
  const text = JSON.stringify([Object.keys(mine).filter((key) => said(mine, key)).sort().map((key) => [key, mine[key]]), notes.map(noteKey).sort(), homes.map((home) => [home.place, home.from, home.until]).sort(), name ?? '']);
  let [a, b] = [0x811c9dc5, 5381];
  for (let i = 0; i < text.length; i += 1) {
    const letter = text.charCodeAt(i);
    a = Math.imul(a ^ letter, 0x01000193);
    b = Math.imul(b, 33) ^ letter;
  }
  return `${text.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}

/** "Last saved on Dec 20, 2026. Something is new since then." Null when there is nothing to save. */
export function savedLine(saved: Saved | null, typed: Typed): string | null {
  if (!typedLine(typed)) return null;
  if (!saved) return 'Not saved as a file on this phone yet.';
  return `Last saved on ${when(saved.on)}. ${saved.print === typedPrint(typed) ? 'Nothing is new since then.' : 'Something is new since then.'}`;
}

const A_TIME = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const escaped = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const STYLE = `:root{color-scheme:light dark}body{font:17px/1.5 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;max-width:40em;margin:0 auto;padding:2em 1.2em 5em}
h1{font-size:1.7em;margin:0 0 .4em}h2{font-size:1.15em;margin:2.2em 0 .5em}p{margin:.2em 0 .9em}small{opacity:.7}.words{white-space:pre-wrap;overflow-wrap:anywhere}`;

/**
 * The file. `own` are my lines as Ask reads them (core/mywords.ts: ownRecords), so a question I answered stands with its
 * words. Marks of mine that say nothing to a reader (a person I keep out of Today) are only in the part Selfkeeper reads, and
 * the page says so.
 */
export function typedFile(typed: Typed, own: Entry[], who: string | null, today: string): string {
  const { mine, homes } = typed;
  const line = (over: string, words: string) => `<p>${over ? `<small>${escaped(over)}</small><br>` : ''}<span class="words">${escaped(words)}</span></p>`;
  const of = (kind: string) => own.filter((entry) => entry.kind === kind);
  const part = (title: string, lines: string[]) => (lines.length ? `<h2>${title}</h2>\n${lines.join('\n')}` : '');
  const person = (end: string) => saidUnder(mine, 'person:').flatMap(([rest, words]): [string, string][] => (rest.endsWith(end) ? [[rest.slice(0, -end.length), words]] : []));
  const about = saidUnder(mine, 'about:').map(([, words]) => words);
  // a thing with its parts reads as its words, with the rest of what I said about it under them
  const things = (kind: KindOfMine, main: string, ...rest: string[]) =>
    thingsOf(mine, kind).flatMap(({ parts: one }) => (one[main] ? [line(one.on ? when(one.on) : '', [one[main], ...rest.map((part) => one[part] ?? '')].filter(Boolean).join('\n'))] : []));
  const notes = [...shownNotes(typed.notes)].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const all = [
    part('About me', about.map((words) => line('', words))),
    part('My notes', notes.map((note) => line(when(note.date), [note.title, note.note].filter(Boolean).join('\n')))),
    part('A line about a day', of(OWN_KINDS.day).map((entry) => line(when(entry.day), entry.text))),
    part('What I was asked, and answered', of(OWN_KINDS.answer).map((entry) => line('', entry.text))),
    part('People', [
      ...of(OWN_KINDS.who).filter((entry) => entry.text.startsWith('Who ')).map((entry) => line('', entry.text)),
      ...[...marksOf(mine).gone.values()].map((words) => line('', words)),
      ...person(':by-hand').flatMap(([one]) => (mine[`person:${one}:is`]?.trim() ? [] : [line('Added by hand', one)])),
      ...person(':phone').map(([one, words]) => line(`${one}, phone`, words)),
    ]),
    part('Notes to myself', saidUnder(mine, 'self:').map(([, words]) => line('', words))),
    part('Where I lived', homes.map((home) => line(home.until ? `${when(home.from)} to ${when(home.until)}` : `since ${when(home.from)}`, home.place))),
    part('Countries and towns I added', [
      ...thingsOf(mine, 'land').flatMap(({ id, parts: one }) => (one.add ? [line(one.on ? when(one.on) : '', one.as ?? id)] : [])),
      ...thingsOf(mine, 'town').flatMap(({ id, parts: one }) => (one.add && !one.off ? [line(one.on ? when(one.on) : '', [one.as ?? id, one.in].filter(Boolean).join(', '))] : [])),
    ]),
    part('Times of my life', [
      ...saidUnder(mine, 'chapter:').map(([rest, words]) => line(when(rest.split(':')[0]), words)),
      ...saidUnder(mine, 'care:').filter(([, words]) => words !== 'yes').map(([time, words]) => line(when(time), words)),
    ]),
    part('What I was worried about, and how it was', things('dread', 'text', 'how', 'line')),
    part('Letters to myself', things('toself', 'text')),
    part('Big things I want', things('wish', 'text', 'step')),
    part('On my list', things('chore', 'text')),
    part('Stories I named', things('story', 'name')),
    part('Do I expect to move?', things('move', 'said', 'came')),
    part('Watched and read', [...of('watched'), ...of('book read')].map((entry) => line(when(entry.day), entry.text))),
    part('What I corrected', fixesOf(mine).map((fix) => line(when(asISay(fix).day), `${asISay(fix).words}\n${fixSaid(fix)}`))),
  ].filter(Boolean);
  // "<" never stands in the data, so nothing I wrote can end it early
  const data = JSON.stringify({ selfkeeper: MARK, made: today, name: typed.name ?? '', mine, notes: typed.notes, homes }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>What I typed in Selfkeeper</title>
<style>${STYLE}</style>
</head>
<body>
<h1>What I typed in Selfkeeper</h1>
<p>${escaped(who ? `${who}, saved on ${when(today)}.` : `Saved on ${when(today)}.`)}</p>
<p><small>Selfkeeper on another phone reads this file back: under Me, My data, Add to my digital self, then Add files. It also has my marks, which don't show on this page. My photos and downloads aren't in it.</small></p>
${all.length ? all.join('\n') : '<p>Nothing yet.</p>'}
${START}${data}${END}
</body>
</html>
`;
}

/** The marks the app puts there itself for whom my lines say I lost (over.ts: withDied). They are never kept, so none comes in. */
const SILENT = /^(?:maybegone|hurtsme|wrotegone):/u;
const isWords = (one: unknown): one is Record<string, unknown> => !!one && typeof one === 'object' && !Array.isArray(one);
const words = (one: unknown): string => (typeof one === 'string' ? one : '');

/** What is in the file, or null when it isn't one of ours. Only what has the right shape comes in. */
export function typedFrom(text: string): Typed | null {
  const from = text.indexOf(START);
  const to = from < 0 ? -1 : text.indexOf(END, from);
  if (to < 0) return null;
  let data: unknown;
  try {
    data = JSON.parse(text.slice(from + START.length, to));
  } catch {
    return null;
  }
  if (!isWords(data) || data.selfkeeper !== MARK) return null;
  const mine: Mine = {};
  for (const [key, value] of Object.entries(isWords(data.mine) ? data.mine : {})) if (key.includes(':') && !SILENT.test(key) && typeof value === 'string' && value.trim()) mine[key] = value;
  const notes = (Array.isArray(data.notes) ? data.notes : []).flatMap((one: unknown): Note[] => {
    if (!isWords(one) || !words(one.id) || !A_TIME.test(words(one.date))) return [];
    const note: Note = { id: words(one.id), date: words(one.date), title: words(one.title), note: words(one.note) };
    if (words(one.instead)) note.instead = words(one.instead);
    if (one.removed === true) note.removed = true;
    if (one.own === true) note.own = true;
    return note.title || note.note || note.removed ? [note] : [];
  });
  const homes = (Array.isArray(data.homes) ? data.homes : []).flatMap((one: unknown): Home[] => {
    if (!isWords(one) || !words(one.id) || !words(one.place) || !A_TIME.test(words(one.from))) return [];
    return [{ id: words(one.id), place: words(one.place), from: words(one.from), until: words(one.until) }];
  });
  return { mine: withoutCopies(mine), notes, homes, name: words(data.name).trim() };
}

/** "wish:k3x" of "wish:k3x:gone", or null for words that stand by themselves. */
const thingOf = (key: string): string | null => {
  const kind = KINDS_OF_MINE.find((one) => key.startsWith(`${one}:`));
  const at = key.lastIndexOf(':');
  return kind && at > kind.length ? key.slice(0, at) : null;
};

/**
 * Both together: what I have here stays as it is, and what isn't here yet comes in. `line` says what came, and how much
 * of the file is different here, so nothing is left out in silence.
 */
export function withTyped(here: Typed, came: Typed): { typed: Typed; line: string } {
  const mine: Mine = { ...here.mine };
  const fresh: Mine = {};
  let other = 0;
  // a wish, a chore or a worry has parts of its own ("wish:k3x:gone"). When it is here, all of it stays as it is here: a part that only the
  // file has may be one I took back since, as when I let a wish go and picked it up again
  const known = new Set(Object.keys(here.mine).flatMap((key) => (said(here.mine, key) ? (thingOf(key) ?? []) : [])));
  const differs = new Set<string>();
  for (const [key, value] of Object.entries(came.mine)) {
    const mineNow = said(here.mine, key);
    const thing = thingOf(key);
    if (thing && known.has(thing)) {
      if (mineNow !== value.trim()) differs.add(thing);
    } else if (!mineNow) mine[key] = fresh[key] = value;
    else if (mineNow !== value.trim()) other += 1;
  }
  other += differs.size;
  const ids = new Map(here.notes.map((note) => [note.id, noteKey(note)]));
  const same = new Set(here.notes.map(noteKey));
  const notes = came.notes.filter((note) => {
    if (same.has(noteKey(note))) return false;
    if (!ids.has(note.id)) return true;
    other += 1;
    return false;
  });
  const homeIds = new Set(here.homes.map((home) => home.id));
  const at = (home: Home) => `${home.place}\n${home.from}`;
  const places = new Set(here.homes.map(at));
  const homes = came.homes.filter((home) => !homeIds.has(home.id) && !places.has(at(home)));
  const name = here.name?.trim() ? here.name : came.name;
  const brought = [...(name && name !== here.name ? ['my name'] : []), ...parts({ mine: fresh, notes, homes })];
  const line = [
    brought.length ? `What I typed is back: ${joined(brought)}.` : other ? 'Nothing in this file is new here.' : 'Everything in this file is here already.',
    other ? `${count(other, 'line')} in it ${other === 1 ? 'is' : 'are'} different here, and what's here stays.` : '',
  ];
  return { typed: { mine, notes: [...here.notes, ...notes], homes: [...here.homes, ...homes], name }, line: line.filter(Boolean).join(' ') };
}
