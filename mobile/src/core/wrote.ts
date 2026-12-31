// Everything I wrote here, on one page (from My data, from What's kept and from Ask): my notes, the lines about a day, what I
// answered, what I said about people, what I dread and want, each with its date and with the way to change it or remove it. A search
// looks through all of it, in my words and in what stands under them. My photos, my downloads and my chats aren't here: I didn't type
// them. A line of a file that I corrected is here, with the way back (fixes.ts). What I only marked with a tap, a memory I hid or a person I keep out, is under "What comes up by itself" (hidden.ts).
//
// What I dread stays closed until its day, here too. Something from a time I handle with care, and what may mean that I was in danger,
// say only when it was: my words show when I open it.
//
// Phone-only.

import { inDanger } from './ahead-me.ts';
import { inCare } from './chapters.ts';
import { when } from './dates.ts';
import { asISay, fixesOf, fixSaid } from './fixes.ts';
import type { Home, Note } from './life.ts';
import { mineKey, said, saidUnder, thingsOf, type KindOfMine, type Mine } from './mine.ts';
import { askKey, toldSoFar, type AskLife, type Told } from './questions.ts';
import type { FileLife } from './readers.ts';
import { allIsIt } from './saidyes.ts';
import { covered } from './secret.ts';
import { casefold } from './text.ts';
import { saidItems } from './undated.ts';
import { whenSaid } from './when.ts';

/** The parts of the page, in its order. */
export const PARTS = ['notes', 'days', 'answers', 'self', 'people', 'about', 'homes', 'places', 'times', 'dread', 'letters', 'wish', 'chore', 'story', 'move', 'when', 'isit', 'fix'] as const;
export type PartOfMine = (typeof PARTS)[number];
export const PART_TITLES: Record<PartOfMine, string> = {
  notes: 'My notes and plans', days: 'A line about a day', answers: 'What I was asked, and answered', self: 'Notes to myself', people: 'About my people', about: 'About me', homes: 'Where I lived',
  places: 'Countries and towns', times: 'Times of my life', dread: 'What I was worried about', letters: 'Letters to myself', wish: 'Big things I want', chore: 'On my list', story: 'Stories I tell', move: 'Do I expect to move?', when: 'When I watched or read it', isit: 'Questions I said yes or no to', fix: 'What I corrected',
};

/** One thing I wrote. */
export type Own = {
  /** its part and what it is there */
  id: string;
  part: PartOfMine;
  /** my own words, and what else I wrote with them */
  words: string;
  more: string[];
  /** the small line under them: when, about whom, to which question */
  under: string;
  /** a day, a month or a year to sort by, '' for none */
  at: string;
  /** what stands instead of my words until I open it */
  instead: string | null;
  /** still closed, and until when: only its page opens it */
  closed: string | null;
  /** the key of my words, when they can be put right in place */
  key: string | null;
  /** what to keep so that it is gone; empty when its own page does that */
  gone: [key: string, words: string | null][];
  /** changed and removed on a page or a form of its own */
  note?: Note;
  home?: Home;
  told?: Told;
  /** what its removal does, when it isn't simply gone: the line of the file is back */
  back?: string;
  /** the page it stands on */
  page: { to: string; title: string } | null;
};

export type WrittenIn = { mine: Mine; notes: readonly Note[]; homes: readonly Home[]; files: FileLife; asks: AskLife; today: string };

const SAID: Record<string, string> = { yes: 'Yes', no: 'No', unsure: 'I don’t know' };
const TIME = /^\d{4}(?:-\d{2}(?:-\d{2})?)?$/u;
const at = (words: string | undefined): string => (words && TIME.test(words) ? words : '');
const wroteOn = (on: string, start = 'I wrote it on') => (on ? `${start} ${when(on)}` : '');

/** Everything I wrote, part by part, the latest first in each. */
export function wroteHere({ mine, notes, homes, files, asks, today }: WrittenIn): Own[] {
  const out: Own[] = [];
  const put = (part: PartOfMine, id: string, words: string, rest: Partial<Own> = {}) => {
    const own: Own = { id: `${part} ${id}`, part, words, more: [], under: '', at: '', instead: null, closed: null, key: null, gone: [], page: null, ...rest };
    out.push({ ...own, more: own.more.filter(Boolean) });
  };
  const one = (part: PartOfMine, key: string, words: string, rest: Partial<Own>) => put(part, key, words, { key, gone: [[key, null]], ...rest });
  const things = (kind: KindOfMine) => thingsOf(mine, kind).map(({ id, parts }) => ({ id, parts, key: mineKey.part(kind, id, 'text'), gone: Object.keys(parts).map((part): [string, null] => [mineKey.part(kind, id, part), null]) }));

  const told = toldSoFar(asks, mine);
  // an answer that became a note or a home is changed with the answer, so it stands here once
  const made = new Set(told.flatMap(({ question }) => [said(mine, askKey.note(question.id)), said(mine, askKey.home(question.id))]));
  for (const note of notes) {
    if (note.removed || made.has(note.id)) continue;
    put('notes', note.id, note.title || note.note, { more: note.title ? [note.note] : [], under: when(note.date), at: note.date, note });
  }
  for (const [day, words] of saidUnder(mine, 'day:')) one('days', mineKey.day(day), words, { under: when(day), at: day, page: { to: `/day/${day}`, title: 'Open that day' } });
  for (const one of told) put('answers', one.question.id, one.words, { under: [one.question.words, one.year].filter(Boolean).join(' '), told: one });
  for (const [id, words] of saidUnder(mine, 'self:')) one('self', mineKey.self(id), words, { page: { to: '/hard', title: 'Open the page for a hard day' } });

  const asked = new Set(told.flatMap(({ question }) => (question.person ? [question.person] : [])));
  for (const [rest, words] of saidUnder(mine, 'person:')) {
    const cut = rest.lastIndexOf(':');
    const [name, part] = [rest.slice(0, cut), rest.slice(cut + 1)];
    const page = { to: `/person/${encodeURIComponent(name)}`, title: `My page about ${name}` };
    if (part === 'is' && !asked.has(name)) one('people', mineKey.personIs(name), words, { under: `Who ${name} is to me`, page });
    if (part === 'phone') one('people', mineKey.personPhone(name), words, { under: `${name}, phone`, page });
    if (part === 'by-hand' && !said(mine, mineKey.personIs(name))) put('people', `${name} by hand`, name, { under: `I added this name by hand${at(words) ? `, ${when(words)}` : ''}`, page });
    // that they died is changed on their page, where it says what follows from it
    if (part === 'gone') put('people', `${name} gone`, words.toLowerCase() === 'yes' ? name : `${name}, ${TIME.test(words) ? when(words) : words}`, { under: 'I said they passed away', page });
  }
  for (const [slot, words] of saidUnder(mine, 'about:')) one('about', mineKey.about(slot), words, { page: { to: `/about?slot=${encodeURIComponent(slot)}`, title: 'Open this line' } });
  for (const home of homes) if (!made.has(home.id)) put('homes', home.id, home.place, { under: home.until ? `${when(home.from)} to ${when(home.until)}` : `Since ${when(home.from)}`, at: home.from, home, page: { to: '/homes', title: 'Where I lived' } });
  for (const kind of ['land', 'town'] as const) {
    for (const { id, parts, gone } of things(kind)) {
      if (parts.off || (!parts.add && !parts.as && !parts.on && !parts.in)) continue;
      const under = parts.add ? ['I added it', at(parts.on) ? `there in ${when(parts.on)}` : ''].filter(Boolean).join(', ') : parts.as ? `My name for ${id}` : 'I put it right';
      put('places', `${kind} ${id}`, [parts.as ?? id, parts.in].filter(Boolean).join(', '), { under, at: at(parts.on), gone, page: { to: '/countries', title: 'Countries and towns' } });
    }
  }
  for (const [rest, words] of saidUnder(mine, 'chapter:')) {
    const [from, part] = [rest.slice(0, rest.lastIndexOf(':')), rest.slice(rest.lastIndexOf(':') + 1)];
    one('times', `chapter:${rest}`, words, { under: `${part === 'name' ? 'My name for the time from' : 'About the time from'} ${when(from)}`, at: at(from), page: { to: '/story', title: 'My story' } });
  }
  // the words go, and the time stays one I handle with care
  for (const [time, words] of saidUnder(mine, 'care:')) if (words.toLowerCase() !== 'yes') one('times', mineKey.care(time), words, { under: `${when(time)}, with care`, at: time, instead: 'A time I handle with care', gone: [[mineKey.care(time), 'yes']], page: { to: `/${time.length === 4 ? 'year' : 'month'}/${time}`, title: `Open ${when(time)}` } });

  for (const { id, parts, key, gone } of things('dread')) {
    if (!parts.text) continue;
    const opens = at(parts.opens);
    const closed = opens > today && !parts.how && parts.apart === undefined ? `Closed until ${when(opens)}` : null;
    const day = at(parts.day);
    put('dread', id, parts.text, { more: [parts.how ?? '', parts.line ?? ''], under: closed ?? (day ? `For ${when(day)}` : wroteOn(at(parts.on))), at: day || at(parts.on), closed, instead: closed ? "Something I'm worried about" : null, key, gone, page: { to: '/dread', title: 'What am I worried about?' } });
  }
  for (const { id, parts, key, gone } of things('toself')) {
    if (!parts.text) continue;
    const opens = at(parts.opens);
    const closed = opens > today && parts.apart === undefined ? `Closed until ${when(opens)}` : null;
    put('letters', id, parts.text, { under: [wroteOn(at(parts.on)), closed ?? ''].filter(Boolean).join('. '), at: at(parts.on), closed, instead: closed ? 'A letter to myself' : null, key, gone, page: { to: '/letters', title: 'Letters to myself' } });
  }
  for (const { id, parts, key, gone } of things('wish')) {
    if (!parts.text) continue;
    const under = at(parts.done) ? `It happened, ${when(parts.done)}` : at(parts.gone) ? `I let it go, ${when(parts.gone)}` : wroteOn(at(parts.on));
    put('wish', id, parts.text, { more: [parts.step ? `My first step: ${parts.step}` : ''], under, at: at(parts.on), key, gone, page: { to: '/wishes', title: 'Big things I want' } });
  }
  for (const { id, parts, key, gone } of things('chore')) {
    if (!parts.text || parts.from === 'reminders') continue; // the phone's own reminder: I didn't write it here
    put('chore', id, parts.text, { under: at(parts.done) ? `Done, ${when(parts.done)}` : wroteOn(at(parts.on)), at: at(parts.on), key, gone, page: { to: '/waiting', title: 'On my list' } });
  }
  for (const { id, parts, gone } of things('story')) if (parts.name) put('story', id, parts.name, { under: wroteOn(at(parts.on), 'I named it on'), at: at(parts.on), key: mineKey.part('story', id, 'name'), gone, page: { to: `/told/${encodeURIComponent(id)}`, title: 'Open this story' } });
  for (const { id, parts, gone } of things('move')) if (id !== 'me' && SAID[parts.said]) put('move', id, SAID[parts.said], { under: wroteOn(at(parts.on), 'I said it on'), at: at(parts.on), gone, page: { to: '/move', title: 'Do I expect to move?' } });
  for (const { item, when: told_ } of saidItems(files, mine)) {
    const key = mineKey.when(item.kind, item.title);
    put('when', key, item.title, { more: [told_.line ?? ''], under: `I ${item.kind === 'book' ? 'read' : 'watched'} it: ${whenSaid(told_)}`, at: told_.from, gone: [[key, null]], page: { to: `/undated?find=${encodeURIComponent(item.title)}`, title: 'Change when' } });
  }

  // by the question alone, so it can be taken back also when its line is gone
  for (const { key, which, question, on, day } of allIsIt(mine)) put('isit', key, question, { under: [`I said ${which} to a line${at(day) ? ` from ${when(day)}` : ''}`, at(on) ? `on ${when(on)}` : ''].filter(Boolean).join(', '), at: at(on), gone: [[key, null]] });

  for (const fix of fixesOf(mine)) {
    const { day, words } = asISay(fix);
    if (files.lostFixes.has(fix.key)) {
      // its file or its service is taken out, and then the words are gone from every page, this one too
      put('fix', fix.key, 'A line I corrected', { under: `${when(day)}. No file has it anymore`, at: day, gone: [[fix.key, null]] });
      continue;
    }
    put('fix', fix.key, words, { under: `${when(day)}. ${fixSaid(fix)}`, at: day, gone: [[fix.key, null]], back: 'Bring back what the file says', page: { to: `/line?key=${encodeURIComponent(fix.key)}`, title: 'Open this line' } });
  }

  const order = new Map(PARTS.map((part, i) => [part, i]));
  return out
    .map((own) => (own.instead || !own.at || own.home || !inCare(mine, own.at) ? own : { ...own, instead: 'From a time I handle with care' }))
    .map((own, i) => ({ own, i }))
    .sort((a, b) => (order.get(a.own.part) as number) - (order.get(b.own.part) as number) || (a.own.at > b.own.at ? -1 : a.own.at < b.own.at ? 1 : a.i - b.i))
    .map(({ own }) => own);
}

/** What stands on its row: my words, or what is said instead of them. */
export const rowWords = (own: Own, mine: Mine): string => own.instead ?? (inDanger([own.words, ...own.more].join('\n'), 'other', mine) ? 'Something hard I wrote' : covered(own.words));

/** The ones a search finds: every word I typed is in my words, in what stands under them or in the title of their part. What is still
 * closed is found by its date only, so a search never opens it. */
export function findWrote(all: readonly Own[], query: string): Own[] {
  const typed = casefold(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!typed.length) return [...all];
  return all.filter((own) => {
    const text = casefold([...(own.closed ? [] : [own.words, ...own.more]), own.under, own.note?.date ?? own.at, PART_TITLES[own.part]].join(' '));
    return typed.every((word) => text.includes(word));
  });
}
