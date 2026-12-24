// A question from the phone to its first answer, in one place: the screen, the questions offered under the field and the
// tests all ask the same way. My life as Ask reads it (lifeToAsk), then the names I use for people (meant.ts), the
// search (ask.ts) and what is said first (lead.ts). Phone-only.

import { aboutLines, bornYear, draftAbout, fileNotes, myPeopleList, type AboutLine, type Slot } from './about.ts';
import { answer, asking, type Answer, type Entry } from './ask.ts';
import { aheadNow, keptSoFar, lookAtMonth, monthly, type Ahead, type Guess } from './ahead.ts';
import { danger } from './danger.ts';
import { aboutFuture } from './future.ts';
import { titlesOf } from './known.ts';
import { lead, leadAtOnce, type LeadLife, type Reply } from './lead.ts';
import type { Life, Note } from './life.ts';
import { keptKinds } from './me.ts';
import { asMeant, namedPlainly, pointing } from './meant.ts';
import type { Mine } from './mine.ts';
import { marksOf, ownRecords, withOwn } from './mywords.ts';
import { askLife } from './questions.ts';
import type { FileLife } from './readers.ts';
import { myMessages, wroteToMe, wroteToThem } from './said.ts';
import { upcoming } from './today.ts';
import type { Pair } from './twin.ts';
import * as ru from './words.ts';

export type Asks = {
  life: Life;
  files: FileLife;
  notes: Note[];
  mine: Mine;
  today: string;
  /** my name, typed or from my files, or null */
  name: string | null;
  /** the lines of my life (ask.ts: records), kept by the screen */
  records: Entry[];
  pairs: Pair[];
  /** the day the guesses start from: today, or the end of the made-up life (ahead.ts: guessingDay) */
  guessFrom?: string;
};

/** A line my data drafted about me, for a Russian question: «Близкие: Мама и Лена.», every name as it is, so no case is
 * needed. Null for a line with nothing to make it from. */
function inRussianToo(line: AboutLine, life: Life, mine: Mine, today: string): string | null {
  if (line.slot === 'people') {
    const people = myPeopleList(life, mine, today);
    const names = (gone: boolean) => people.filter((person) => person.gone === gone).map((person) => ru.personRu(person.shown));
    const said = [['Близкие', names(false)], ['Память', names(true)]] as const;
    return said.flatMap(([word, all]) => (all.length ? [`${word}: ${ru.inWords([...all])}.`] : [])).join(' ') || null;
  }
  // what my data knew long ago is said with its month
  const then = /^(?:LinkedIn says that in|In) (\p{L}+) (\d{4}) I /u.exec(line.text);
  const at = then ? ` (${ru.date(`${then[1]} ${then[2]}`)})` : '';
  const home = /I lived? in (.+)\.$/u.exec(line.text);
  if (line.slot === 'home' && home) return `Дом${at}: ${ru.placeRu(home[1])}.`;
  const work = /I work(?:ed)? at (.+?)(?: as an? (.+))?\.$/u.exec(line.text);
  if (line.slot === 'work' && work) return `Работа по LinkedIn${at}: ${work[1]}${work[2] ? `, ${work[2]}` : ''}.`;
  return null;
}

/** Everything the first answer needs, from my life and what I typed. */
export function lifeToAsk({ life, files, notes, mine, today, name, records, pairs, guessFrom = today }: Asks): LeadLife {
  const firsts = new Map(life.people.map((person) => [person.name, person.first]));
  const own = ownRecords(mine, askLife(life), (one) => firsts.get(one), today, files);
  // what I typed about myself comes before what my data says
  const drafts = draftAbout({ life, work: files.work, mine, today });
  // a line my data drafted long ago is said with its time: "In August 2025 I lived in Berlin."
  const say = (line: AboutLine) => (line.mine ? line.text : (drafts[line.slot as Slot]?.then ?? line.text));
  const lines = aboutLines(drafts, mine).sort((a, b) => Number(!!b.mine) - Number(!!a.mine));
  // the same guesses as on My year ahead: the ones I kept, or new ones, worked out once; and about any other month I ask for
  let ahead: Ahead | null = null;
  let toThem: Pair[] | null = null;
  const guessed = () => (ahead ??= aheadNow(life, files, mine, guessFrom));
  const byMonth = new Map<string, Guess[]>();
  const guessedAt = (month: string) => {
    const had = byMonth.get(month);
    if (had) return had;
    const own = guessed().guesses.filter((guess) => monthly(guess) && guess.at === month);
    const found = own.length ? own : lookAtMonth(life, files, mine, guessFrom, month).guesses;
    byMonth.set(month, found);
    return found;
  };
  return {
    guessed,
    guessedAt,
    coming: (from, until) => upcoming(life, from, Infinity, myMessages(files), files.me, undefined, mine, until).filter(({ plan }) => !plan),
    guessFrom,
    came: () => keptSoFar(mine, life, files, guessFrom),
    kept: () => keptKinds(life),
    found: withOwn(records, own),
    mine,
    today,
    people: life.people,
    months: life.months,
    homes: life.homes,
    pairs,
    theirs: wroteToMe(pairs, files.said),
    toThem: () => (toThem ??= wroteToThem(pairs, files.said)),
    titles: titlesOf(files, mine),
    me: { name, born: bornYear(mine, [...notes, ...fileNotes(files)]), lines: lines.map(say), linesRu: lines.map((line) => (line.mine ? line.text : (inRussianToo({ ...line, text: say(line) }, life, mine, today) ?? say(line)))), guessed: !lines.slice(0, 3).every((line) => line.mine) },
  };
}

/** What a question was about, for the next one to point at: its place, and its person when it names one. */
function about(question: string, at: LeadLife): { place: string | null; person: string | null } {
  const q = asking(at.found, asMeant(question, at.people, at.mine), at.today);
  const place = q.places.findIndex(Boolean);
  const people = [...new Set(q.names.flat())];
  return { place: place < 0 ? null : q.typed[place], person: people.length === 1 ? people[0] : people.length ? null : namedPlainly(question, at.people) };
}

/** The answer to a question with no AI, and what is said first. `before` is the question asked just before it. `meant` is the question with the names as my chats have
 * them, for a model to be asked with. */
export async function firstAnswer(question: string, at: LeadLife, before?: string): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  const marks = marksOf(at.mine);
  // words that may mean I'm in danger are read as typed, with nothing put in
  const meant = before && !danger(question) ? asMeant(pointing(question, about(before, at)), at.people, at.mine) : asMeant(question, at.people, at.mine);
  const reply = leadAtOnce(meant, at, marks) ?? aboutFuture(meant, at, marks, () => about(meant, at).person);
  if (reply) return { meant, matches: { kind: 'nothing' }, reply };
  const matches = await answer(at.found, meant, undefined, Infinity, 30, at.today, marks);
  return { meant, matches, reply: lead(matches, meant, at, marks) };
}
