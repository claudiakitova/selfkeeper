// Three questions to tap under "Ask myself", so nobody stares at an empty box: one that helps me remember something, one
// about a person, one about me. Each is offered only when what its answer reads is here, so Ask has an answer for it
// (mobile/tests/offer.test.ts asks every one of them). Never about someone who has died or is kept out of Today, a time I
// handle with care, or a month with something that hurts in it. Other ones tomorrow. Nothing searches: it reads the months
// and the lists my life already has, so Me opens as fast as before. Phone-only.

import { hard } from './ahead-me.ts';
import { touchesCare } from './care.ts';
import { whatChanged } from './changed.ts';
import { inCare } from './chapters.ts';
import { monthTitle } from './dates.ts';
import { hurts, isDark } from './gentle.ts';
import { goesWith } from './helps.ts';
import { homeRuns, type Life, type MonthView, type Note } from './life.ts';
import { wordsFrom, type LeadLife } from './lead.ts';
import { mineKey, said, saidUnder, type Mine } from './mine.ts';
import { marksOf } from './mywords.ts';
import { firstOf, wordOf } from './names.ts';
import { chatStarts } from './newer.ts';
import { notByItself } from './people.ts';
import { MAYBE_GONE } from './same.ts';
import type { FileLife } from './readers.ts';
import { saidOfMe, usesEmoji } from './self.ts';
import { asPair, type Pair } from './twin.ts';
import { undatedItems } from './undated.ts';
import { clearest, moodMonths, ranked, well, withMarks } from './well.ts';
import { deathIn, endingYear, kindYear } from './yearend.ts';

export type OfferFrom = { life: Life; files: FileLife; notes: Note[]; mine: Mine; today: string };

/** The longest question that fits one line of a phone. */
export const ONE_LINE = 36;
/** How long ago a month must be for me to have forgotten some of it. */
const LONG_AGO = 18;

const back = (month: string, by: number) => {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 - by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
};
const fits = (question: string) => [...question].length <= ONE_LINE;

/** The people I keep away from this list, by first name in small letters: anyone who has died or is kept out. */
function awayOf(life: Life, mine: Mine): string[] {
  const names = new Set(life.people.filter((person) => notByItself(mine, person.name)).map((person) => person.name));
  for (const [id] of saidUnder(mine, 'person:')) {
    const name = id.replace(/:(?:gone|quiet)$/u, '');
    if (name !== id && notByItself(mine, name)) names.add(name);
  }
  for (const [name] of saidUnder(mine, MAYBE_GONE)) names.add(name);
  return [...names].map((name) => wordOf(name).toLowerCase());
}

/** Whether none of these lines tells of something hard, and none names somebody I keep away: the answer would show them to me when I only
 * wanted to look around. The quickest look first, the slowest last. */
const calm = (lines: string[], away: string[]): boolean =>
  !lines.some((text) => away.some((name) => text.toLowerCase().includes(name))) && !lines.some(hurts) && !lines.some(hard) && !lines.some(isDark);

/** What I wrote in a month, in my own words. */
const wrote = (month: MonthView): string[] => [
  ...month.notes.map((note) => `${note.title} ${note.note}`),
  ...month.diary.map(([, text]) => text),
  ...month.posts.map(([, , text]) => text),
];

/** A question that may be offered, and whether Ask has a good answer for it: looked at only on the day it is its turn,
 * so a long life is never read whole here. */
type Offer = { question: string; good: () => boolean };

/** Whether a month of long ago has my own words in it, nothing that hurts, and nobody I keep away. */
function remembers({ life, mine }: OfferFrom, month: string, away: string[]): boolean {
  const view = life.months.get(month) as MonthView;
  const words = wrote(view).filter((text) => text.trim().split(/\s+/).length > 2);
  return words.length > 0 && !inCare(mine, month) && calm([...words, ...view.talk.map(([name]) => name), ...view.calendar.map(([, text]) => text)], away);
}

const FORGOT = 'Tell me something I forgot';
/** Something to remember: the months of long ago, and the open one. */
function remember(at: OfferFrom): Offer[] {
  const { life, today } = at;
  const away = awayOf(life, at.mine);
  const before = back(today, LONG_AGO);
  const months = [...life.months.keys()].filter((month) => wrote(life.months.get(month) as MonthView).length > 0).sort();
  const old = months.filter((month) => month <= before);
  const last = months[months.length - 1] ?? '';
  // Ask looks for it over a year before my last words (known.ts: forgotten)
  let forgot: boolean | null = null;
  const forgotten = () => (forgot ??= old.some((month) => month < back(last, 12) && remembers(at, month, away)));
  return [
    ...old.map((month) => ({ question: `What happened in ${monthTitle(month)}?`, good: () => remembers(at, month, away) })),
    { question: FORGOT, good: forgotten },
  ];
}

/** About people: who I wrote to the most, and what each of them wrote to me. */
function aboutPeople({ life, files, mine }: OfferFrom): Offer[] {
  const people = life.people.filter((person) => !person.group && person.messages > 0 && !person.name.startsWith('an unknown '));
  const most = [...people].sort((a, b) => b.messages - a.messages).slice(0, 8);
  const top = most.slice(0, 3);
  const firsts = new Map<string, number>();
  for (const person of people) firsts.set(firstOf(person.name), (firsts.get(firstOf(person.name)) ?? 0) + 1);
  return [
    { question: 'Who did I write to the most?', good: () => top.length === 3 && !top.some((person) => notByItself(mine, person.name)) },
    ...most
      .filter((person) => !notByItself(mine, person.name) && /^\p{Lu}/u.test(person.name))
      .map((person): Offer => {
        const first = firstOf(person.name);
        return {
          question: `What did ${firsts.get(first) === 1 ? first : person.name} write to me?`,
          good: () => {
            const theirs: Pair[] = [];
            for (const one of files.replies) if (one[1] === person.name) theirs.push(asPair(one));
            // the words Ask says first, and the ones it shows under them
            const words = wordsFrom(theirs, person.name, 4);
            return words.length > 0 && !words.some((one) => touchesCare((day) => inCare(mine, day), one) || hurts(one.said));
          },
        };
      }),
  ];
}

/** About me: counts and lines of mine, and what they help me choose. */
function aboutMe({ life, files, mine, today }: OfferFrom): Offer[] {
  const days = { months: life.months, mine, today } as LeadLife;
  const undated = (kind: 'show' | 'book') => undatedItems(files, mine).filter((item) => item.kind === kind).length;
  return [
    {
      question: 'Which month was my best?',
      good: () => {
        const best = ranked(moodMonths(files.moods), 'good').slice(0, 3); // the answer names three
        return best.length > 0 && !best.some((month) => inCare(mine, month));
      },
    },
    { question: 'How many books have I read?', good: () => files.books.size + undated('book') > 2 },
    { question: 'How many homes have I had?', good: () => new Set(homeRuns(life.homes).map((run) => run.place)).size > 1 },
    { question: 'Where did I grow up?', good: () => !!(said(mine, mineKey.answer('grew-up')) || said(mine, mineKey.answer('born'))) },
    { question: 'How many shows have I watched?', good: () => files.watched.size + undated('show') > 2 },
    { question: 'How many countries have I been to?', good: () => life.trips.length > 2 && !life.trips.some((trip) => inCare(mine, trip.start) || inCare(mine, trip.end)) },
    { question: 'What do people like about me?', good: () => saidOfMe(files.replies.map(asPair), mine) },
    { question: 'Who writes more?', good: () => life.people.filter(({ name, group }) => !group && !name.startsWith('an unknown ') && !notByItself(mine, name)).sort((a, b) => b.messages - a.messages).slice(0, 3).some((person) => !!person.mine && person.mine < person.messages) },
    { question: 'What emoji do I use most?', good: () => usesEmoji(files.replies.map(([, , , reply]) => reply)) },
    { question: 'Who am I?', good: () => saidUnder(mine, 'about:').length > 0 },
    { question: 'Where should I go next?', good: () => life.trips.filter((trip) => trip.places.length && trip.start <= today && !inCare(mine, trip.start) && !inCare(mine, trip.end)).length > 2 },
    { question: 'What helps me sleep?', good: () => !!goesWith('sleep', days)?.clear.length },
    {
      question: 'How can I have a better year?',
      good: () => {
        const found = well(files, life);
        return !!found && (!!goesWith('mood', days)?.clear.length || !!clearest(withMarks(found, mine).sides));
      },
    },
  ];
}

/** Around New Year, the year that ends: when something is known of it, and nothing in it could hurt. Every other day a second one asks what
 * was different from the year before, when something was. */
function theYear({ life, files, mine, today }: OfferFrom): Offer[] {
  const key = endingYear(today);
  const year = key && life.years.find((one) => one.year === key);
  if (!key || !year) return [];
  const with_ = new Map<string, number>();
  for (const month of year.months) for (const [name, n] of month.talk) with_.set(name, (with_.get(name) ?? 0) + n);
  const top = [...with_].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const changed = `What changed in ${key}?`;
  const gone = top.some(([name]) => notByItself(mine, name));
  // its answer shows lines of mine from that year
  const lines = () => [...year.yearNotes.map((note) => `${note.title} ${note.note}`), ...year.months.flatMap(wrote)];
  const differs = () => {
    if (gone || !kindYear(mine, key) || !kindYear(mine, String(Number(key) - 1)) || deathIn(life, files, mine, key)) return false;
    const told = whatChanged(changed, { found: [], pairs: [], mine, today, people: life.people, months: life.months, homes: life.homes, chatsFrom: chatStarts(files, life.people) }, marksOf(mine));
    return told?.kind === 'answer' && !told.say.includes('not much changed') && calm([told.say, ...lines()], awayOf(life, mine));
  };
  return [
    { question: `What was my ${key} like?`, good: () => kindYear(mine, key) && !deathIn(life, files, mine, key) && year.line !== '' && !gone && calm(lines(), awayOf(life, mine)) },
    ...(dayNumber(today) % 2 ? [] : [{ question: changed, good: differs }]),
  ];
}

const kindsOf = (at: OfferFrom): Offer[][] => [remember(at), aboutPeople(at), aboutMe(at)].map((list) => list.filter((one) => fits(one.question)));

/** Every question that can be offered, in the three kinds. */
export const offers = (at: OfferFrom): string[][] => [theYear(at), ...kindsOf(at)].map((list) => list.filter((one) => one.good()).map((one) => one.question));

const STEP = 37;
const dayNumber = (day: string) => Math.floor(Date.parse(`${day.slice(0, 10)}T00:00:00Z`) / 86400000);

/** How many of the questions I tapped are kept, so that they don't stand there again soon. */
const TAPPED = 60;
/** The questions I tapped with one more, the last one at the end. */
export const withTapped = (tapped: readonly string[], question: string): string[] => [...tapped.filter((one) => one !== question), question].slice(-TAPPED);

/** Today's three without those I tapped, or, once I tapped all there are, without the last one only. */
export function freshQuestions(at: OfferFrom, tapped: readonly string[]): string[] {
  const fresh = todaysQuestions(at, new Set(tapped));
  return fresh.length || !tapped.length ? fresh : todaysQuestions(at, new Set(tapped.slice(-1)));
}

/** Today's three: one of each kind, and a second of a kind when another has none. The next day brings other ones. `without`: not these. */
export function todaysQuestions(at: OfferFrom, without: ReadonlySet<string> = new Set()): string[] {
  const kinds = kindsOf(at).map((list) => list.filter((one) => !without.has(one.question)));
  const day = dayNumber(at.today);
  // every other day a month of long ago, and the open one between them (in a long life most months have something hard in them)
  const open = kinds[0].filter((one) => one.question === FORGOT && one.good());
  if (open.length) kinds[0] = day % 2 ? open : kinds[0].filter((one) => one.question !== FORGOT);
  const out: string[] = theYear(at).filter((one) => !without.has(one.question) && one.good()).map((one) => one.question);
  if (out.length) kinds.push(kinds.shift() as Offer[]); // it stands in the place of the one to remember by
  for (let turn = 0; turn < 3 && out.length < 3; turn++) {
    for (const list of kinds) {
      if (out.length === 3) break;
      // from the day's own place in the list on, the first with a good answer; the days stand far apart, so neighbors differ
      for (let i = 0; i < list.length; i++) {
        const one = list[(day * STEP + i) % list.length];
        if (out.includes(one.question) || !one.good()) continue;
        out.push(one.question);
        break;
      }
    }
  }
  return out;
}
