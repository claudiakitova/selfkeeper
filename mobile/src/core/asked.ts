// A question from the phone to its first answer, in one place: the screen, the questions offered under the field and the
// tests all ask the same way. My life as Ask reads it (lifeToAsk), then the names I use for people (meant.ts), the
// search (ask.ts) and what is said first (lead.ts). Phone-only.

import { aboutLines, bornYear, draftAbout, fileNotes, type AboutLine, type Slot } from './about.ts';
import { answer, asking, type Answer, type Entry } from './ask.ts';
import { danger } from './danger.ts';
import { titlesOf } from './known.ts';
import { lead, type LeadLife, type Reply } from './lead.ts';
import type { Life, Note } from './life.ts';
import { asMeant, namedPlainly, pointing } from './meant.ts';
import type { Mine } from './mine.ts';
import { marksOf, ownRecords, withOwn } from './mywords.ts';
import { askLife } from './questions.ts';
import type { FileLife } from './readers.ts';
import type { Pair } from './twin.ts';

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
};

/** Everything the first answer needs, from my life and what I typed. */
export function lifeToAsk({ life, files, notes, mine, today, name, records, pairs }: Asks): LeadLife {
  const firsts = new Map(life.people.map((person) => [person.name, person.first]));
  const own = ownRecords(mine, askLife(life), (one) => firsts.get(one), today, files);
  // what I typed about myself comes before what my data says
  const drafts = draftAbout({ life, work: files.work, mine, today });
  // a line my data drafted long ago is said with its time: "In August 2025 I lived in Berlin."
  const say = (line: AboutLine) => (line.mine ? line.text : (drafts[line.slot as Slot]?.then ?? line.text));
  const lines = aboutLines(drafts, mine).sort((a, b) => Number(!!b.mine) - Number(!!a.mine));
  return {
    found: withOwn(records, own),
    mine,
    today,
    people: life.people,
    months: life.months,
    homes: life.homes,
    pairs,
    titles: titlesOf(files, mine),
    me: { name, born: bornYear(mine, [...notes, ...fileNotes(files)]), lines: lines.map(say), guessed: !lines.slice(0, 3).every((line) => line.mine) },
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
  const matches = await answer(at.found, meant, undefined, Infinity, 30, at.today, marks);
  return { meant, matches, reply: lead(matches, meant, at, marks) };
}
