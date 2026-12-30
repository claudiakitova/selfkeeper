// What turned in my life within a time, for "What changed in 2024?": a new job, a move together, a cat, by the days my own lines and
// LinkedIn give for them. The comparison of two years knew only numbers, and said that a year with a new job and a cat was much like the
// one before.
//
// Only what began, and nothing hard, nobody I keep out, and nothing that has ended since. In English and Russian. Phone-only.

import { quote, tellable, wrote } from './again.ts';
import { careHidden, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { fine, sinceWhat } from './coming.ts';
import { MONTH_NAMES } from './dates.ts';
import { FIRST_DAY, JOB_BEGAN } from './jobday.ts';
import type { LeadLife } from './lead.ts';
import { ofParting } from './over.ts';
import { ENDED } from './thread.ts';
import { jobsOf } from './workedat.ts';
import * as ru from './words.ts';

const MOST = 3; // of one year, and one more of several
/** A class or a book begun is no turn of a life: what is told first when there is more than fits. */
const LARGE = /^I (?:married|got (?:married|engaged|a dog|a cat|a puppy|a kitten)|adopted|moved|met|graduated|became|quit|stopped|opened|founded|bought)(?!\p{L})/iu;

type Turn = { month: string; said: string; large: boolean; line: Entry };

/** Whether a later line of mine says that somebody named in this one died, or that we parted. */
function overSince(line: Entry, life: LeadLife): boolean {
  const names = [...line.text.matchAll(/(?<=[\p{L},.!:] )\p{Lu}[\p{L}'’-]+/gu)].map(([name]) => name.replace(/['’]s$/u, ''));
  if (!names.length) return false;
  const last = life.found.filter((entry) => wrote(entry) && entry.day > line.day && names.some((name) => entry.text.includes(name)));
  return last.some(({ text }) => ENDED.test(text) || ofParting(text));
}

/** The turns from one year to another, the first and the last of them whole ("2024" to "2024"), as a sentence and its lines. */
export function turnsOf(first: number, last: number, life: LeadLife, marks: Marks, question: string): { say: string; lines: Entry[] } | null {
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const inTime = ({ day }: Entry) => day.length >= 7 && Number(day.slice(0, 4)) >= first && Number(day.slice(0, 4)) <= last && day <= life.today && !careOf(life.mine, day);
  const found = life.found.filter((entry) => inTime(entry) && !hide?.(entry));
  const its: Turn[] = jobsOf(found).map(({ at, as, line }) => ({
    month: line.day.slice(0, 7), large: true, line, said: russian ? `новая работа, ${at}` : `I started ${as ? `as ${as} ` : ''}at ${at}`,
  }));
  const jobs = new Set(its.map(({ month }) => month));
  for (const line of found) {
    if (!wrote(line) || line.day.length !== 10) continue;
    const said = sinceWhat(line.text);
    if (!said || !/^(?:I|we) /u.test(said) || !fine(life.mine, line.text) || !tellable(life, line.text) || overSince(line, life)) continue;
    if (jobs.size && (JOB_BEGAN.test(line.text) || FIRST_DAY.test(line.text))) continue; // LinkedIn has told it
    const month = line.day.slice(0, 7);
    const large = LARGE.test(said);
    if (its.some((one) => one.month === month && one.said === said)) continue;
    its.push({ month, large, line, said: russian ? quote(line.text.split(/:\s/u)[0], true).replace(/\.$/u, '') : said });
  }
  const some = its.sort((a, b) => Number(b.large) - Number(a.large) || (a.line.day < b.line.day ? -1 : 1)).slice(0, first === last ? MOST : MOST + 1).sort((a, b) => (a.line.day < b.line.day ? -1 : 1));
  if (!some.length) return null;
  const one = first === last;
  const told = some.map(({ month, said }, i) => {
    const at = Number(month.slice(5, 7)) - 1;
    if (russian) return `${ru.MONTHS[at]}${one && i ? '' : ` ${month.slice(0, 4)}`}: ${said}`;
    return `in ${MONTH_NAMES[at]}${one && i ? '' : ` ${month.slice(0, 4)}`} ${said}`;
  });
  const say = russian ? told.join('; ') : told.length > 2 ? `${told.slice(0, -1).join(', ')}, and ${told[told.length - 1]}` : told.join(', and ');
  return { say: `${say[0].toUpperCase()}${say.slice(1)}.`, lines: some.map(({ line }) => line) };
}
