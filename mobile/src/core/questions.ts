// One question at a time: the app asks me what my phone never saw (where I was born, where I grew up, my grandparents,
// school, my first job) and what my own life leaves out (a year with nothing in it, years with no home known, someone I
// wrote to a lot without a word on who they are to me, a trip with no note). Another each day and each time I open
// the app; never one I answered or said I'd rather not; never about a year or month I marked to handle with care, never
// about someone I keep quiet, and never by itself about someone I said has died (only when I open the question page and
// ask for another). Never about this year, or a year my data hasn't finished. My answer is kept as my own words and goes where it belongs: a note in its year, a home in
// Where I lived (offered, one tap), who someone is to me on their page.
//
// Phone-only: it reads what I typed on the phone (core/mine.ts), so there is no Python twin.

import { when } from './dates.ts';
import { bornYear, typed, withTyping, type Typing } from './about.ts';
import { homeRuns, type Home, type Life, type Note } from './life.ts';
import { mineKey, said, saidUnder, type Mine } from './mine.ts';
import { kinOf, relationOf } from './kin.ts';
import { wordOf } from './names.ts';
import { isGone, isQuiet } from './people.ts';
import { MAYBE_GONE, maybeGone } from './same.ts';
import { chapters } from './story.ts';

/** My own keys for what I said to a question besides an answer. All start with "ask:" (the lead may move them to mineKey). */
export const askKey = {
  /** the day I answered this question or put it off: the card shows that day's question as done until tomorrow */
  on: (id: string) => `ask:on:${id}`,
  /** "Not today": the day I said it; the question comes back LATER_DAYS after */
  later: (id: string) => `ask:later:${id}`,
  /** how many times I said "Not today" to it */
  times: (id: string) => `ask:times:${id}`,
  /** "I'd rather not say": "yes"; the question never comes back */
  never: (id: string) => `ask:never:${id}`,
  /** the note of mine and the home my answer became (their ids), so correcting the answer corrects them too */
  note: (id: string) => `ask:note:${id}`,
  home: (id: string) => `ask:home:${id}`,
};

/** A question I put off comes back after this many days, and one I put off three times only after a few months. */
export const LATER_DAYS = 7;
export const TIRED = 3;
export const TIRED_DAYS = 120;
/** Years before this age aren't asked about: nobody remembers being two. */
export const REMEMBER_FROM = 6;
/** A year with fewer things than this (photos, messages and posts together) and no note of mine has "only a line". */
export const THIN = 12;
/** Someone I wrote with at least this much, among the first PEOPLE, can be asked about. */
export const TALKED = 30;
export const PEOPLE = 12;
/** Questions that can be heavy wait until I've answered this many. */
export const SETTLED = 5;

export type Question = {
  /** "born", "year:1990", "home:1982-2010", "person:Grandpa", "trip:2021-08-13" */
  id: string;
  /** the question, in my voice: "Where was I born?" */
  words: string;
  /** what goes in the field */
  hint: string;
  /** fixed: things no service has; the others are gaps in my own life */
  kind: 'fixed' | 'year' | 'home' | 'person' | 'trip';
  /** one plain line under it: why it asks, for a gap */
  why?: string;
  /** a year field beside the words */
  askYear?: boolean;
  /** the answer is a town I lived in: it can be offered as a home */
  place?: boolean;
  /** asked first, in this order, until answered or refused */
  first?: number;
  /** can be heavy: not asked until I've answered SETTLED questions */
  heavy?: boolean;
  /** with a year, the answer becomes a note in that year with this before my words */
  noteAs?: string;
  /** the same frame for an answer typed in Russian (more Cyrillic than Latin letters): kept in my language */
  noteAsRu?: string;
  /** my words already say what the frame would ("I was born in Brno"): then no frame is added */
  saysIt?: RegExp;
  /** what it is about */
  year?: string;
  from?: string;
  until?: string;
  person?: string;
  trip?: { start: string; place: string };
};

/** The things no service has. Born, grew up, and my people come first: their answers show in My story at once. */
export const FIXED: Question[] = [
  { id: 'born', kind: 'fixed', words: 'Where was I born?', hint: 'The town', askYear: true, place: true, first: 1, noteAs: 'Born in ', noteAsRu: 'Место рождения: ', saysIt: /^(?:i was born|born|я родил(?:ась|ся))(?![\p{L}])/iu },
  { id: 'grew-up', kind: 'fixed', words: 'Where did I grow up?', hint: 'The town', place: true, first: 2 },
  { id: 'parents', kind: 'fixed', words: 'What do I want to remember about my parents?', hint: 'A few words', first: 3 },
  { id: 'grandparents', kind: 'fixed', words: 'Who were my grandparents?', hint: 'Their names, or a few words' },
  { id: 'siblings', kind: 'fixed', words: 'Do I have brothers or sisters?', hint: 'Their names, or a few words' },
  { id: 'school', kind: 'fixed', words: 'Where did I go to school?', hint: 'The school and the town' },
  { id: 'school-friend', kind: 'fixed', words: 'Who was my best friend at school?', hint: 'A name, or a few words' },
  { id: 'first-job', kind: 'fixed', words: 'What was my first job?', hint: 'A few words', askYear: true, noteAs: 'First job: ', noteAsRu: 'Моя первая работа: ', saysIt: /^(?:my\s+)?first job(?![\p{L}])|^(?:моя\s+)?первая работа/iu },
  { id: 'first-home', kind: 'fixed', words: 'Where was my first home of my own?', hint: 'The town', askYear: true, place: true, noteAs: 'My first home of my own, in ', noteAsRu: 'Мой первый свой дом: ', saysIt: /^(?:my\s+)?first (?:home|place|flat|apartment)(?![\p{L}])|^(?:мой\s+|моя\s+)?перв(?:ый|ая) (?:дом|квартира)/iu },
  { id: 'wanted', kind: 'fixed', words: 'What did I want to be when I was little?', hint: 'A few words' },
  { id: 'miss', kind: 'fixed', words: 'Who do I miss?', hint: 'A name, or a few words', heavy: true },
];

/** What the questions need from a life, worked out once (askLife). Years and months as dates are written. */
export type AskLife = {
  /** every year with anything in it: how many notes of my own, and how many photos, messages and posts */
  years: { year: string; notes: number; items: number }[];
  /** runs of years where home isn't known */
  noHome: { from: string; until: string }[];
  /** where home was, as runs of months, what I said included */
  runs: { place: string; from: string; until: string }[];
  /** the people I wrote to, groups left out, most messages first */
  people: { name: string; messages: number }[];
  trips: { start: string; end: string; place: string; noted: boolean; photos: number }[];
  /** every month with anything in it, oldest first, plans included: where my data ends (dataEnd). Without them, the
   * last year is taken as finished. */
  months?: string[];
  /** my notes, typed and from my files (they are few): a note whose title says I was born tells the year (bornYear) */
  notes?: Pick<Note, 'date' | 'title' | 'note'>[];
};

export const NO_LIFE: AskLife = { years: [], noHome: [], runs: [], people: [], trips: [] };

/** What the questions need, from a life: once per life, not per render. */
export function askLife(life: Pick<Life, 'years' | 'months' | 'homes' | 'people' | 'trips'> | null, notes: Pick<Note, 'date' | 'title' | 'note'>[] = []): AskLife {
  if (!life) return notes.length ? { ...NO_LIFE, notes } : NO_LIFE;
  const runs = homeRuns(life.homes);
  return {
    years: life.years.map((y) => ({ year: y.year, notes: y.notes, items: y.photos + y.messages + y.posts })),
    noHome: chapters(life.years, runs)
      .filter((chapter) => !chapter.place)
      .map((chapter) => ({ from: chapter.years[0], until: chapter.years[chapter.years.length - 1] })),
    runs,
    people: life.people.filter((p) => !p.group).map((p) => ({ name: p.name, messages: p.messages })),
    trips: life.trips.map((t) => ({ start: t.start, end: t.end, place: t.places[0] ?? '', noted: Boolean(t.note.trim()), photos: t.photos })),
    months: [...life.months.keys()].sort(),
    notes,
  };
}

/**
 * Where my data ends: the latest month that has anything and isn't after this month (plans dated later are not data),
 * or December of the last year when the months aren't known.
 */
export function dataEnd(a: Pick<AskLife, 'years' | 'months'>, today: string): string {
  const now = today ? today.slice(0, 7) : '9999-12';
  if (a.months) {
    for (let i = a.months.length - 1; i >= 0; i--) if (a.months[i] <= now) return a.months[i];
    return '';
  }
  const last = a.years[a.years.length - 1]?.year;
  return last ? `${last}-12` : '';
}

/**
 * Whether my data has finished this year, so it can be asked about: never this year or a later one (it isn't over), and
 * never the year my data ends in unless it ends in December ("What was 2025 like?" with data ending in August reads as
 * if August were the whole year).
 */
export function finished(year: string, end: string, today: string): boolean {
  if (!end || (today && year >= today.slice(0, 4))) return false;
  return year < end.slice(0, 4) || (year === end.slice(0, 4) && end.endsWith('-12'));
}

/** The year I was born, as Me says it (about.bornYear: my answer, else a note whose title says I was born), or null.
 * One reader for both screens, so the card and the line under my name never disagree. */
function born(a: AskLife, mine: Mine): number | null {
  const year = bornYear(mine, a.notes ?? []);
  return year ? Number(year) : null;
}

/** Years and months I marked to handle with care, as years: a month marked keeps its whole year out of questions. */
function careYears(mine: Mine): Set<string> {
  return new Set(saidUnder(mine, 'care:').map(([time]) => time.slice(0, 4)));
}

/** The years from `from` to `until` (both years) with every year I keep with care taken out: the runs left on either side. */
export function apart(from: string, until: string, care: Set<string>): { from: string; until: string }[] {
  const out: { from: string; until: string }[] = [];
  let start: number | null = null;
  for (let y = Number(from); y <= Number(until); y++) {
    if (care.has(String(y))) {
      if (start !== null) out.push({ from: String(start), until: String(y - 1) });
      start = null;
    } else if (start === null) start = y;
  }
  if (start !== null) out.push({ from: String(start), until });
  return out;
}

/** Whether any year from the start of a time to its end ("2020-12-28" to "2021-01-04") is one I keep with care. */
function touchesCare(start: string, end: string, care: Set<string>): boolean {
  for (let y = Number(start.slice(0, 4)); y <= Number((end || start).slice(0, 4)); y++) if (care.has(String(y))) return true;
  return false;
}

/** The questions my own life raises today, most telling first within each kind. */
export function gapQuestions(a: AskLife, mine: Mine, today = ''): Question[] {
  const care = careYears(mine);
  const out: Question[] = [];
  const bornIn = born(a, mine);
  const known = a.years.map((y) => y.year);
  const first = known[0];
  const last = known[known.length - 1];
  const end = dataEnd(a, today);

  // years with no home known: the longest first. Before my first year, from the year I was born, too.
  const spans = [...a.noHome];
  if (bornIn && first && Number(first) - bornIn >= 2 && !a.runs.some((run) => run.from.slice(0, 4) <= String(bornIn))) {
    spans.push({ from: String(bornIn), until: String(Number(first) - 1) });
  }
  // a span with a year I keep with care anywhere in it is asked as the parts on either side, never as one span
  const parts = spans.flatMap(({ from, until }) => apart(from, until, care));
  parts.sort((x, y) => Number(y.until) - Number(y.from) - (Number(x.until) - Number(x.from)) || (x.from < y.from ? -1 : 1));
  for (const { from, until } of parts) {
    out.push({
      id: `home:${from}-${until}`,
      kind: 'home',
      words: from === until ? `Where did I live in ${from}?` : `Where did I live from ${from} to ${until}?`,
      hint: 'The town',
      why: 'My story doesn’t know where home was then.',
      place: true,
      from,
      until,
    });
  }

  // years: one with nothing in it or only a line first, then a year with no note of mine
  if (first) {
    const byYear = new Map(a.years.map((y) => [y.year, y]));
    const lo = bornIn ? Math.min(bornIn + REMEMBER_FROM, Number(first)) : Number(first);
    const sparse: Question[] = [];
    const plain: Question[] = [];
    for (let y = lo; y <= Number(last); y++) {
      const year = String(y);
      if (care.has(year) || !finished(year, end, today)) continue;
      const seen = byYear.get(year);
      if (seen?.notes) continue;
      const thin = !seen || seen.items < THIN;
      (thin ? sparse : plain).push({
        id: `year:${year}`,
        kind: 'year',
        words: thin ? `What do I remember about ${year}?` : `What was ${year} like?`,
        hint: 'A few words',
        why: thin ? `My story has almost nothing from ${year}.` : `My story has nothing in my own words from ${year}.`,
        year,
      });
    }
    out.push(...sparse, ...plain);
  }

  // people I wrote to a lot, with no line on who they are to me; someone I keep quiet is never asked about. Someone gone
  // is listed here, gently, but the card never asks it by itself (pickQuestion): only when I ask for another question.
  for (const person of a.people.slice(0, PEOPLE)) {
    const name = person.name;
    if (person.messages < TALKED || said(mine, mineKey.personIs(name)) || isQuiet(mine, name) || maybeGone(mine, name)) continue;
    const gone = isGone(mine, name);
    out.push({
      id: `person:${name}`,
      kind: 'person',
      words: gone ? `Who was ${name} to me?` : `Who is ${name} to me?`,
      hint: gone ? 'Like: my grandfather, who taught me to fish' : 'Like: my sister, my friend from school',
      why: gone ? undefined : `${name} is one of the people I wrote to most.`,
      heavy: gone,
      person: name,
    });
  }

  // trips with photos and no note, the most photos first
  for (const trip of [...a.trips].sort((x, y) => y.photos - x.photos)) {
    if (trip.noted || !trip.place || touchesCare(trip.start, trip.end, care)) continue; // every day of it, not just the first
    out.push({
      id: `trip:${trip.start}`,
      kind: 'trip',
      words: `What do I remember of ${trip.place} in ${trip.start.slice(0, 4)}?`,
      hint: 'A few words',
      why: 'I have photos from it, but no words.',
      trip: { start: trip.start, place: trip.place },
    });
  }
  return out;
}

const dayNumber = (day: string) => Math.round(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000);

/** Whether I answered it, said I'd rather not, or put it off within the last LATER_DAYS days. */
function closed(q: Question, mine: Mine, today: string): boolean {
  if (said(mine, mineKey.answer(q.id)) || said(mine, askKey.never(q.id))) return true;
  const later = said(mine, askKey.later(q.id));
  return Boolean(later && /^\d{4}-\d\d-\d\d$/.test(later) && dayNumber(today) - dayNumber(later) < (timesPutOff(q.id, mine) >= TIRED ? TIRED_DAYS : LATER_DAYS));
}

/** How many questions I've answered. */
export const answered = (mine: Mine) => saidUnder(mine, 'answer:').length;

/**
 * The question for now: another each day and each time I open the app (`turn`, 0 the first time), except that one I began
 * to answer (`begun`) waits for me:
 * - the first three come first, in order (born, grew up, my people), until I've answered three, so the first answers
 *   show in My story at once, and every other time I open the app one of the rest comes instead; with people in my chats, the third is who the one I wrote to most is to me (their page);
 * - then, with no data, the fixed ones; with data, gaps on even days and fixed ones on odd days, the other kind when one
 *   runs out. Gaps take turns by kind (home, year, person, trip); a home comes first within its kind, the longest first;
 * - never one answered, refused, or put off in the last week; "Who do I miss?" waits until I've answered SETTLED
 *   questions, so a new life isn't met with loss;
 * - never about someone I said has died: the card shows on Me, the first screen, on any day, his birthday included.
 *   That question comes only when I open the question page and ask for another (anotherQuestion).
 * Null when there's nothing left to ask.
 */
export function pickQuestion(a: AskLife, mine: Mine, today: string, turn = 0, begun: string[] = []): Question | null {
  const settled = answered(mine) >= SETTLED;
  const open = (q: Question) => !closed(q, mine, today) && (settled || !q.heavy) && !aboutGone(q, mine);
  const gapsOpen = gapQuestions(a, mine, today).filter(open);
  const half = begun.length ? [...FIXED.filter(open), ...gapsOpen].find((q) => begun.includes(q.id)) : null;
  if (half) return half;
  const topPerson = gapsOpen.find((q) => q.kind === 'person');
  // the first three only while I've answered fewer than three: after that, the rest take turns
  const firsts = FIXED.filter((q) => q.first && open(q) && answered(mine) < 3)
    .map((q) => (q.first === 3 && topPerson ? topPerson : q))
    .sort((x, y) => (x.first ?? 3) - (y.first ?? 3));
  if (firsts.length && turn % 2 === 0) return firsts[(turn / 2) % firsts.length];
  // between the first three come the others, so none is asked twice in a row
  const others = [FIXED.filter(open), gapsOpen].map((some) => some.filter((q) => !firsts.includes(q)));
  const [fixed, gaps] = others.some((some) => some.length) ? others : [firsts, []];
  const n = dayNumber(today) + turn;
  const pair = Math.floor(n / 2);
  const gap = (): Question | null => {
    const kinds: Question['kind'][] = ['home', 'year', 'person', 'trip'];
    for (let i = 0; i < kinds.length; i++) {
      const of = gaps.filter((q) => q.kind === kinds[(pair + i) % kinds.length]);
      if (!of.length) continue;
      if (of[0].kind === 'home') return of[0];
      if (of[0].kind === 'year') {
        const sparse = of.filter((q) => q.words.startsWith('What do I remember'));
        const from = sparse.length ? sparse : of;
        return from[pair % from.length];
      }
      return of[pair % Math.min(of.length, 5)];
    }
    return null;
  };
  const fixedOne = () => (fixed.length ? fixed[pair % fixed.length] : null);
  const hasData = a.years.some((y) => y.items) || a.people.length > 0;
  if (!hasData) return fixedOne() ?? gap();
  return n % 2 === 0 ? (gap() ?? fixedOne()) : (fixedOne() ?? gap());
}

/** Whether a question is about someone who has died, by a mark or by a line of mine: about a person, or about my parents. */
export const aboutGone = (q: Question, mine: Mine) =>
  q.person ? isGone(mine, q.person) || maybeGone(mine, q.person) : q.id === 'parents' && [...saidUnder(mine, 'person:').flatMap(([id]) => /^(.+):gone$/su.exec(id)?.[1] ?? []), ...saidUnder(mine, MAYBE_GONE).flatMap(([name, lost]) => (lost === 'over' ? [] : [name]))].some((name) => PARENTS.has(kinOf(wordOf(name)) ?? relationOf(said(mine, mineKey.personIs(name)) ?? '')?.kin ?? ''));
const PARENTS = new Set(['Mom', 'Dad']);

/**
 * Another question, when I open the question page and ask for one: the next open one I haven't been shown on this visit
 * (`seen`, today's first), fixed and gaps in turn. Only here can a question about someone I said has died come, gently
 * worded and only once I've answered SETTLED questions; never about someone I keep quiet or a time I keep with care
 * (gapQuestions leaves those out). Null when there's nothing else to ask.
 */
export function anotherQuestion(a: AskLife, mine: Mine, today: string, seen: string[]): Question | null {
  const settled = answered(mine) >= SETTLED;
  const open = (q: Question) => !seen.includes(q.id) && !closed(q, mine, today) && (settled || !q.heavy);
  const fixed = FIXED.filter(open);
  const gaps = gapQuestions(a, mine, today).filter(open);
  const n = seen.length;
  const [one, other] = n % 2 === 0 ? [gaps, fixed] : [fixed, gaps];
  return one[0] ?? other[0] ?? null;
}

/**
 * What the card on Me shows today: today's question, or the one I already dealt with today, or nothing. When the one I
 * dealt with today is about someone who has died (I asked for it on the question page), Me shows nothing: it stays on
 * the page where I chose it.
 */
export function cardToday(a: AskLife, mine: Mine, today: string, turn = 0, begun: string[] = []): { done: NonNullable<ReturnType<typeof doneToday>> } | { ask: Question } | null {
  const done = doneToday(a, mine, today);
  if (done) return aboutGone(done.question, mine) ? null : { done };
  const ask = pickQuestion(a, mine, today, turn, begun);
  return ask ? { ask } : null;
}

/** A question by its id, gap or fixed, so the card can show what I answered today even after the gap is filled. */
export function questionById(id: string, a: AskLife, mine: Mine): Question | null {
  const fixed = FIXED.find((q) => q.id === id);
  if (fixed) return fixed;
  const open = gapQuestions(a, mine).find((q) => q.id === id);
  if (open) return open;
  const [kind, rest] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
  if (kind === 'year') return { id, kind: 'year', words: `What do I remember about ${rest}?`, hint: '', year: rest };
  if (kind === 'person') return { id, kind: 'person', words: isGone(mine, rest) ? `Who was ${rest} to me?` : `Who is ${rest} to me?`, hint: '', person: rest };
  if (kind === 'trip') {
    const place = a.trips.find((t) => t.start === rest)?.place ?? '';
    return { id, kind: 'trip', words: `What do I remember of ${place || 'that trip'} in ${rest.slice(0, 4)}?`, hint: '', trip: { start: rest, place } };
  }
  if (kind === 'home') {
    const [from, until] = rest.split('-');
    return { id, kind: 'home', words: `Where did I live from ${from} to ${until}?`, hint: '', place: true, from, until };
  }
  return null;
}

export type Outcome = 'answered' | 'later' | 'never';

/** The question I already dealt with today and how, so the card stays done until tomorrow; null when there's none. */
export function doneToday(a: AskLife, mine: Mine, today: string): { question: Question; outcome: Outcome; words: string | null } | null {
  const found = saidUnder(mine, 'ask:on:').filter(([, day]) => day === today);
  if (!found.length) return null;
  return doneWith(found[found.length - 1][0], a, mine, today);
}

/** How I dealt with this question today, or null when it is still open today. */
export function doneWith(id: string, a: AskLife, mine: Mine, today: string): { question: Question; outcome: Outcome; words: string | null } | null {
  if (said(mine, askKey.on(id)) !== today) return null;
  const question = questionById(id, a, mine);
  if (!question) return null;
  const words = said(mine, mineKey.answer(id));
  return { question, outcome: words ? 'answered' : said(mine, askKey.never(id)) ? 'never' : 'later', words };
}

/** How many times I said "Not today" to a question. */
export const timesPutOff = (id: string, mine: Mine): number => Number(said(mine, askKey.times(id)) ?? 0) || 0;

/** What "Not today" and "I'd rather not say" keep: [key, words] for setMine. */
export function putOff(q: Question, today: string, never: boolean, mine: Mine = {}): [string, string][] {
  return [...(never ? [[askKey.never(q.id), 'yes']] : [[askKey.later(q.id), today], [askKey.times(q.id), String(timesPutOff(q.id, mine) + 1)]]) as [string, string][], [askKey.on(q.id), today]];
}

/** Takes back "Not today" or "I'd rather not say" (a slip of the thumb). */
export function undoPutOff(q: Question, mine: Mine = {}): [string, string | null][] {
  const times = timesPutOff(q.id, mine) - (said(mine, askKey.never(q.id)) ? 0 : 1);
  return [[askKey.never(q.id), null], [askKey.later(q.id), null], [askKey.times(q.id), times > 0 ? String(times) : null], [askKey.on(q.id), null]];
}

/** The years I'd rather not say where I lived: My story doesn't ask again ("Say where I lived then"). */
export const homesNotAsked = (mine: Mine): [from: number, until: number][] =>
  saidUnder(mine, askKey.never('home:')).flatMap(([years]) => {
    const [from, until = from] = years.split('-').map(Number);
    return from && until ? [[from, until]] : [];
  });

/** A typed year, if it is one: four digits, from 1900 to this year. */
export function typedYear(year: string, today: string): string | null {
  const y = year.trim();
  return /^\d{4}$/.test(y) && Number(y) >= 1900 && y <= today.slice(0, 4) ? y : null;
}

/**
 * What is wrong with the year I typed, in one kind sentence, or null when it is fine or empty. The answer isn't kept
 * until I fix the year or empty the field: a year is never dropped without a word. For where I was born, a year in my
 * words counts too ("Brno, 9999").
 */
export function yearProblem(q: Question, words: string, year: string, a: AskLife, mine: Mine, today: string, russian = false): string | null {
  if (!q.askYear) return null;
  const inWords = q.id === 'born' && !year.trim() ? (words.match(/(?<!\d)\d{4}(?!\d)/g) ?? []) : [];
  for (const y of year.trim() ? [year.trim()] : inWords) {
    if (!/^\d{4}$/.test(y)) return russian ? 'В году четыре цифры, например 1990. Можно и не писать.' : 'A year has four digits, like 1990. I can also leave it empty.';
    if (y > today.slice(0, 4)) return russian ? `${y} год ещё не наступил. Опечатка?` : `${y} hasn’t come yet. Is it a slip?`;
    if (Number(y) < 1900) return russian ? `${y} год был слишком давно. Опечатка?` : `${y} is too long ago to be mine. Is it a slip?`;
    const bornIn = q.id === 'born' ? null : born(a, mine);
    if (bornIn && Number(y) < bornIn) return russian ? `Это раньше года моего рождения, ${bornIn}. Опечатка?` : `That is before I was born, in ${bornIn}. Is it a slip?`;
  }
  return null;
}

// ---------- what I'm typing, before I keep it ----------

/** What I'm typing in answer to questions, by question id (and "<id>:year"): Me's typing (about.ts withTyping), shared by
 * the card and the full page so "Write more" carries my words and leaving loses nothing. */
const yearOf = (id: string) => `${id}:year`;

/** The words and year I was typing for this question: "" when none. */
export function typingFor(typing: Typing, id: string): { words: string; year: string } {
  return { words: typed(typing, id) ?? '', year: typed(typing, yearOf(id)) ?? '' };
}

/** The questions I began to answer and haven't kept. */
export const begunIn = (typing: Typing): string[] => Object.keys(typing).filter((key) => !key.endsWith(':year'));

/** The typing after I type in this question's fields; the other questions' typing is left as it was. */
export const withAnswerTyping = (typing: Typing, id: string, words: string, year: string): Typing =>
  withTyping(withTyping(typing, id, words), yearOf(id), year);

/** The typing after I keep this question's answer or say I'd rather not: its words are forgotten, the others' stay. */
export const withoutAnswerTyping = (typing: Typing, id: string): Typing => withAnswerTyping(typing, id, '', '');

/** A short title for a note from my words: the first sentence when it's short, else the first words. The rest, or all
 * of it when the title is cut, goes in the note. */
export function titled(words: string): { title: string; note: string } {
  const text = words.trim();
  const sentence = text.match(/^.+?[.!?…](?=\s|$)/)?.[0] ?? text;
  if (sentence.length <= 80) return { title: sentence.replace(/\.$/, ''), note: text.slice(sentence.length).trim() };
  const cut = text.slice(0, 60);
  return { title: `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 30)).trim()}…`, note: text };
}

/** The month before "2019-01": "2018-12". */
function monthBefore(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

/**
 * When a home from `from` (a year) ends: the month before the next known home in another town, else the year before
 * the first year my life has anything in, else "" (no end: nothing comes after it). Never later than `cap`.
 */
export function homeUntil(a: AskLife, place: string, from: string, cap = ''): string {
  const next = a.runs.find((run) => run.from > `${from}-12` && run.place.toLocaleLowerCase() !== place.toLocaleLowerCase());
  const firstData = a.years.find((y) => y.items)?.year;
  const before = next ? monthBefore(next.from) : '';
  let until = before ? (before.endsWith('-12') ? before.slice(0, 4) : before) : firstData && firstData > from ? String(Number(firstData) - 1) : '';
  if (cap && (!until || until.slice(0, 4) > cap)) until = cap;
  if (until && until.slice(0, 4) < from) until = from;
  return until;
}

/** "in 1982", "from 1982 to 2010", "from 1982 to Feb 2019", "from 1982": a home's time in words. */
export function homeSpan(from: string, until: string): string {
  if (!until) return `from ${from}`;
  const end = until.length === 7 ? (until.endsWith('-12') ? until.slice(0, 4) : when(until)) : until;
  return end === from ? `in ${from}` : `from ${from} to ${end}`;
}

export type Landing = {
  /** keys and my words to keep (setMine): always the answer and the day */
  keep: [string, string][];
  /** a note of mine to save (saveNote, with a new id) */
  note: { date: string; title: string; note: string } | null;
  /** a home to offer, one tap: the question to show, and what to say after */
  home: { place: string; from: string; until: string; ask: string; said: string } | null;
  /** where my answer went: "Kept. It's in My story, 1990." */
  said: string;
  /** a way to open it: a screen's path, with its params when the path has one ("/person/[name]") */
  open: { title: string; path: string; params?: Record<string, string> } | null;
};

/** "My story now starts in 1982." when a year comes before everything else, else "". */
function startsLine(a: AskLife, year: string, place = ''): string {
  const first = a.years[0]?.year;
  if (first && first <= year) return '';
  return `My story now starts in ${year}${place ? `, in ${place}` : ''}.`;
}

/**
 * Where an answer goes, so it becomes part of my life and not a pile of answers. `words` as typed, in any language;
 * `year` the year field ("" when there is none or I left it empty). Every answer is kept under answer:<id>, with the day.
 */
export function landing(q: Question, words: string, year: string, a: AskLife, mine: Mine, today: string): Landing {
  const asTyped = words.trim();
  const y = q.askYear ? typedYear(year, today) : null;
  // my words as I typed them; the year from the field after them, unless my words already have it
  const keep: [string, string][] = [
    [mineKey.answer(q.id), y && !new RegExp(`(?<!\\d)${y}(?!\\d)`).test(asTyped) ? `${asTyped}, ${y}` : asTyped],
    [askKey.on(q.id), today],
  ];
  const base: Landing = { keep, note: null, home: null, said: 'Kept, in my own words.', open: { title: 'See what I told it', path: '/question' } };
  // the town, when I wrote a sentence around it ("I was born in Brno"): a home is a town, not my sentence
  const text = q.place ? townIn(asTyped) : asTyped;
  const offer = (from: string, cap = '') => {
    const until = homeUntil(a, text, from, cap);
    // a home for one year is offered only when the question was about that one year: else it is a guess, not a home
    if (until.slice(0, 4) === from && q.kind !== 'home') return null;
    const span = homeSpan(from, until);
    // already home then, as I said or as my photos show
    if (a.runs.some((run) => run.place.toLocaleLowerCase() === text.toLocaleLowerCase() && run.from.slice(0, 4) <= from && run.until.slice(0, 4) >= from)) return null;
    // a note in that year already said my story starts there: the same words don't come twice
    const starts = y && q.noteAs ? '' : startsLine(a, from, text);
    return {
      place: text,
      from,
      until,
      ask: `Add ${text} as my home ${span}?`,
      said: starts || `Home is ${text} ${span} in My story. I can change it in Where I lived.`,
    };
  };

  if (q.kind === 'person' && q.person) {
    keep.push([mineKey.personIs(q.person), asTyped]);
    return { ...base, said: `Kept. It’s on ${q.person}’s page.`, open: { title: `Open ${q.person}`, path: '/person/[name]', params: { name: q.person } } };
  }
  if (q.kind === 'year' && q.year) {
    return {
      ...base,
      note: { date: q.year, ...titled(asTyped) },
      said: `Kept. ${startsLine(a, q.year) || `It’s in My story, ${q.year}.`}`,
      open: { title: `Open ${q.year}`, path: `/year/${q.year}` },
    };
  }
  if (q.kind === 'trip' && q.trip) {
    return {
      ...base,
      note: { date: q.trip.start, ...titled(asTyped) },
      said: `Kept. It’s with my trip to ${q.trip.place}, ${when(q.trip.start.slice(0, 7))}.`,
      open: { title: 'Open the trip', path: `/trip/${q.trip.start}` },
    };
  }
  if (q.kind === 'home' && q.from && q.until) {
    return { ...base, said: 'Kept.', open: null, home: offer(q.from, q.until) };
  }
  // fixed questions: a short frame before a few words of mine ("Born in Brno"), never when my words already say it or
  // when I wrote more than a line; my words themselves are never changed
  const short = titled(asTyped).note === '' && titled(asTyped).title.replace(/[.!?…]$/, '') === asTyped.replace(/[.!?…]$/, '');
  const russian = (asTyped.match(/[\p{Script=Cyrillic}]/gu)?.length ?? 0) > (asTyped.match(/[A-Za-z]/g)?.length ?? 0);
  const frame = russian && q.noteAsRu ? q.noteAsRu : q.noteAs;
  const framed = frame && short && !q.saysIt?.test(asTyped) ? { title: `${frame}${asTyped}`, note: '' } : titled(asTyped);
  const note = y && q.noteAs ? { date: y, ...framed } : null;
  const from = q.id === 'grew-up' ? grewUpFrom(a, mine) : y;
  // where I was born says nothing on how long I lived there: "Where did I grow up?" comes next and offers the years
  const home = q.place && from && q.id !== 'born' ? offer(from) : null;
  if (note) {
    return { ...base, note, home, said: `Kept. ${startsLine(a, note.date) || `It’s in My story, ${note.date}.`}`, open: { title: `Open ${note.date}`, path: `/year/${note.date}` } };
  }
  return { ...base, home, said: home ? 'Kept.' : base.said, open: home ? null : base.open };
}

// ---------- what I told it, corrected or taken back ----------

/** An answer as I gave it, ready to correct: my words, and the year from its own field. */
export type Told = { question: Question; words: string; year: string };

/** One answer of mine, or null when there is none. Who someone is to me is read from their page's words: the page may
 * have been changed since. */
export function toldAs(id: string, a: AskLife, mine: Mine): Told | null {
  const kept = said(mine, mineKey.answer(id));
  const question = kept ? questionById(id, a, mine) : null;
  if (!kept || !question) return null;
  if (question.person) return { question, words: said(mine, mineKey.personIs(question.person)) ?? kept, year: '' };
  const cut = question.askYear ? /^(.+), (\d{4})$/s.exec(kept) : null;
  return { question, words: cut ? cut[1] : kept, year: cut ? cut[2] : '' };
}

/** Everything I told it, the newest first. */
export function toldSoFar(a: AskLife, mine: Mine): Told[] {
  return saidUnder(mine, 'answer:')
    .map(([id]) => toldAs(id, a, mine))
    .filter((told): told is Told => told !== null)
    .reverse();
}

/** What changing an answer does: my words to set or clear, the note and the home it became, and one line that says so. */
export type Change = {
  keep: [string, string | null][];
  saveNote: Note | null;
  deleteNote: string | null;
  saveHome: Home | null;
  deleteHome: string | null;
  said: string;
};

/**
 * Corrects an answer (`now`), or takes it back (`now` null), everywhere it landed: the answer, the line on a person's
 * page, the note in My story and the home in Where I lived. The note and the home are found by the ids kept with the
 * answer, or for an older answer by having exactly what it made. One I changed by hand since stays as I left it, and
 * one I deleted stays deleted. `id` is a new id, for a note the answer didn't have before (a year added).
 */
export function changeAnswer(
  told: Told, now: { words: string; year: string } | null, a: AskLife, mine: Mine, today: string, notes: Note[], homes: Home[], id: string,
): Change {
  const q = told.question;
  const old = landing(q, told.words, told.year, a, mine, today);
  const next = now ? landing(q, now.words, now.year, a, mine, today) : null;
  const keep: Change['keep'] = [[mineKey.answer(q.id), next ? next.keep[0][1] : null]];
  if (!next) keep.push([askKey.on(q.id), null], [askKey.note(q.id), null], [askKey.home(q.id), null]);
  if (q.person) keep.push([mineKey.personIs(q.person), next ? (now as { words: string }).words.trim() : null]);

  const made = (note: Note) => !!old.note && note.date === old.note.date && note.title === old.note.title && note.note === old.note.note;
  const linked = notes.find((note) => note.id === said(mine, askKey.note(q.id)));
  const note = linked ? (made(linked) ? linked : null) : (notes.find(made) ?? null);
  let saveNote: Note | null = null;
  if (next?.note && note) saveNote = { ...note, ...next.note };
  else if (next?.note && !old.note) {
    saveNote = { id, ...next.note };
    keep.push([askKey.note(q.id), id]);
  }
  const deleteNote = note && !next?.note ? note.id : null;

  // the home I added from it: same town, from the same year
  const town = (words: string) => townIn(words.trim());
  const start = q.from ?? told.year;
  const mineHome = (home: Home) => home.place === town(told.words) && (!start || home.from === start);
  const linkedHome = homes.find((home) => home.id === said(mine, askKey.home(q.id)));
  // without the id kept, only when the year is known too: a home I typed myself for the same town is not this one
  const home = !q.place ? null : linkedHome ? (mineHome(linkedHome) ? linkedHome : null) : ((start && homes.find(mineHome)) || null);
  let saveHome: Home | null = null;
  if (home && now) {
    const from = q.from ?? (typedYear(now.year, today) || home.from);
    const until = home.until && (home.until === home.from || home.until.slice(0, 4) < from) ? from : home.until;
    saveHome = { ...home, place: town(now.words), from, until };
  }
  const where = [
    ...(saveNote || deleteNote ? ['My story'] : []),
    ...(home ? ['Where I lived'] : []),
    ...(q.person ? [`${q.person}’s page`] : []),
  ];
  const also = where.length ? `, in ${where.length > 1 ? `${where.slice(0, -1).join(', ')} and ${where[where.length - 1]}` : where[0]} too` : '';
  const byHand = linked && !note ? ' I changed its note by hand, so the note stays.' : '';
  return { keep, saveNote, deleteNote, saveHome, deleteHome: home && !now ? home.id : null, said: `${now ? 'Changed' : 'Removed'}${also}.${byHand}` };
}

/** "I was born in Brno." → "Brno"; "Я родилась в Брно" → "Брно"; "Brno" stays "Brno". Only a sentence that is just the
 * place: anything longer is kept whole, as typed. */
export function townIn(words: string): string {
  const found = /^(?:i was born|born|i grew up|grew up|i lived|i lived mostly|my first home(?: of my own)?(?: was)?|я родил(?:ась|ся)|я вырос(?:ла)?|я жил(?:а)?)\s+(?:in|в|во)\s+([^,.;!?]+?)[.!]?$/iu.exec(words.trim());
  return found ? found[1].trim() : words.trim();
}

/** Where the home I grew up in starts: the year I was born, else the first years with no home known. */
function grewUpFrom(a: AskLife, mine: Mine): string | null {
  const bornIn = born(a, mine);
  return bornIn ? String(bornIn) : (a.noHome[0]?.from ?? null);
}
