// A question from the phone to its first answer, in one place: the screen, the questions offered under the field and the
// tests all ask the same way. My life as Ask reads it (lifeToAsk), then the names I use for people (meant.ts), the
// search (ask.ts) and what is said first (lead.ts). Phone-only.

import { aboutLines, bornYear, draftAbout, fileNotes } from './about.ts';
import { answer, type Answer, type Entry } from './ask.ts';
import { titlesOf } from './known.ts';
import { lead, type LeadLife, type Reply } from './lead.ts';
import type { Life, Note } from './life.ts';
import { asMeant } from './meant.ts';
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
  const lines = aboutLines(draftAbout({ life, work: files.work, mine, today }), mine);
  return {
    found: withOwn(records, own),
    mine,
    today,
    people: life.people,
    months: life.months,
    homes: life.homes,
    pairs,
    titles: titlesOf(files, mine),
    me: { name, born: bornYear(mine, [...notes, ...fileNotes(files)]), lines: lines.map((line) => line.text), guessed: !lines.some((line) => line.mine) },
  };
}

/** The answer to a question with no AI, and what is said first. `meant` is the question with the names as my chats have
 * them, for a model to be asked with. */
export async function firstAnswer(question: string, at: LeadLife): Promise<{ meant: string; matches: Answer; reply: Reply }> {
  const marks = marksOf(at.mine);
  const meant = asMeant(question, at.people, at.mine);
  const matches = await answer(at.found, meant, undefined, Infinity, 30, at.today, marks);
  return { meant, matches, reply: lead(matches, meant, at, marks) };
}
