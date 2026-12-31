// "Where did I work in 2022?", "What was my job in May 2024?", «Где я работала в 2022?»: the jobs of that time, by the months
// LinkedIn or my list of jobs has for them. The search looked for a line from that year, and one about moving in with somebody
// was as good as any other.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { joined, monthTitle } from './dates.ts';
import { justTime } from './justtime.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const ASKED = /^(?:(?:where|for whom|at what company|for which company) (?:did i work|was i (?:working|employed)|have i worked)|who (?:did i work|was i working) for|(?:what|which) (?:company|place) did i work (?:for|at)|what (?:was my (?:job|work|position)|job did i have|did i do for (?:work|a living)|was i working as|did i work as))(?: back)? (?<time>.+)$/u;
const ASKED_RU = /^(?:где (?:я )?(?:работал[аи]?|трудил(?:ась|ся|ись))|кем (?:я )?(?:работал[аи]?|трудил(?:ась|ся|ись))|(?:в|на) как(?:ой|ом) (?:компании|фирме|работе|месте) (?:я )?(?:работал[аи]?|был[аи]?)|какая (?:у меня (?:был[аи]? )?|был[аи]? (?:у меня )?)работа|где (?:был[аи]? )?моя работа|какая (?:был[аи]? )?моя работа)(?: я)? (?<time>.+)$/u;
const STARTED = /^Started (?:as (.+?) )?at (.+)$/u;

export type Job = { at: string; as: string | null; from: number; until: number | null; /** the month I left it, as its line has it */ left?: string; line: Entry };
const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7) || 1) - 1;
const key = (n: number) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;

/** Each job with the months it began and ended in, the first one first. */
export function jobsOf(found: Entry[]): Job[] {
  const out: Job[] = [];
  for (const line of found) {
    if (line.kind !== 'LinkedIn') continue;
    const began = STARTED.exec(line.text);
    if (began) out.push({ at: began[2], as: began[1] ?? null, from: month(line.day), until: null, line });
    else if (line.text.startsWith('Left ')) { const job = out.findLast(({ at, until }) => at === line.text.slice(5) && until === null); if (job) Object.assign(job, { until: month(line.day), left: line.day }); }
  }
  return out;
}

/** A job of my list told in one line: "Harbor Lights: clerk, from Mar 2003 to 2008". */
const LISTED = /^(.+?): (.+), from (?:(\p{L}{3}) )?(\d{4})(?: to (?:(\p{L}{3}) )?(\d{4}))?$/u;
/** The jobs of LinkedIn's lines, and those my list has in one line each, by the month they began. */
export function everyJob(found: Entry[]): Job[] {
  const at = (name: string | undefined, year: string): string => (name ? `${year}-${String('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(name) / 3 + 1).padStart(2, '0')}` : year);
  const listed = found.flatMap((line): Job[] => {
    const one = line.kind === 'LinkedIn' ? LISTED.exec(line.text) : null;
    if (!one) return [];
    const left = one[6] ? at(one[5], one[6]) : undefined;
    // known by its year alone, it may have gone on to the end of that year
    return [{ at: one[1], as: one[2], from: month(at(one[3], one[4])), until: left ? month(left) + (left.length === 4 ? 11 : 0) : null, ...(left ? { left } : {}), line }];
  });
  return listed.length ? [...jobsOf(found), ...listed].sort((a, b) => a.from - b.from) : jobsOf(found);
}

export function aboutWorkThen(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const time = (russian ? ASKED_RU : ASKED).exec(tidy(question))?.groups?.time;
  if (!time || !justTime(time)) return null;
  const { times, vague } = timesIn(time, life.today);
  if (vague || times.length !== 1) return null;
  const [said, first, end] = times[0];
  const last = Math.min(end, month(life.today));
  if (first > last) return null;
  const every = everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today));
  const hide = careHidden(marks, question, life.today);
  const jobs = every.filter(({ line }) => !hide?.(line));
  if (!jobs.length) return null;
  const during = russian ? ru.during(first, last) : `${said.includes(' to ') ? 'from' : 'in'} ${said}`;
  const then = jobs.filter(({ from, until }) => from <= last && (until === null || until >= first));
  const from = jobs[0].line.list ? 'data' as const : 'work' as const;
  if (!then.length) {
    const why = last < jobs[0].from
      ? russian ? `Моя первая работа здесь началась позже: ${jobs[0].at}, ${ru.monthLabel(jobs[0].from)}.` : `My first job here began later: ${jobs[0].at}, ${monthTitle(key(jobs[0].from))}.`
      : russian ? `Работы ${during} здесь не записано.` : `No job is written down here ${during}.`;
    return { kind: 'unknown', why, rest: jobs.map(({ line }) => line), sure: true };
  }
  const label = (n: number) => (russian ? ru.monthLabel(n) : monthTitle(key(n)));
  const end_ = (job: Job) => (job.left?.length === 4 ? job.left : label(job.until as number));
  const ofMonth = (n: number) => `${ru.OF_MONTHS[n % 12]} ${Math.floor(n / 12)}`;
  const known = ({ line }: Job) => line.day.length >= 7; // a job known only by its year has no month to say
  const one = (job: Job, alone: boolean) => {
    const what = `${job.at}${job.as ? (russian ? `, ${job.as}` : ` as ${job.as}`) : ''}`;
    if (!known(job)) return what;
    if (alone) return russian ? `${what} (${job.until === null ? `с ${ofMonth(job.from)}` : `${label(job.from)} – ${end_(job)}`})` : `${what} (${job.until === null ? `since ${label(job.from)}` : `${label(job.from)} to ${end_(job)}`})`;
    const [began, ended] = [job.from > first, job.until !== null && job.until < last];
    if (!began && !ended) return what;
    if (russian) return `${what} (${[began && `с ${ofMonth(job.from)}`, ended && `по ${end_(job)}`].filter(Boolean).join(' ')})`;
    return `${what} (${began ? `from ${label(job.from)}${ended ? ` to ${end_(job)}` : ''}` : `until ${end_(job)}`})`;
  };
  const all = then.map((job) => one(job, then.length === 1));
  const cap = `${during[0].toUpperCase()}${during.slice(1)}`;
  const say = russian ? `${cap} моя работа: ${all.join('; ')}.` : `${cap} I worked at ${joined(all)}.`;
  return { kind: 'answer', say, from, lines: then.map(({ line }) => line).slice(0, 3), rest: [], sure: true };
}
