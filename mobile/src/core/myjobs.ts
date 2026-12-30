// "How many jobs have I had?", "What was my longest job?", "Do I still work at Lumen?", "When did I leave the bookshop?", "When did I
// become a designer?", «Когда я уволилась из Corner Books?»: from the jobs LinkedIn or my list of jobs has. The search looked for a line
// with those words, and the job I left last was as good to it as the one asked about.
//
// In English and Russian. Phone-only.

import { jobs, tidy } from './again.ts';
import { careHidden, words, type Entry, type Marks } from './ask.ts';
import { joined } from './dates.ts';
import { namesIt } from './jobday.ts';
import type { LeadLife, Reply } from './lead.ts';
import { full, howLong, later } from './since.ts';
import * as ru from './words.ts';
import { everyJob, type Job } from './workedat.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const THE = '(?:(?:my|the|this|that|a|an|our|old|job at|job in|position at) )*';
const HOW_MANY = re('how many (?:different )?(?:jobs|companies|employers|workplaces|places)(?: (?:have|did) i (?:had|have|held|work(?:ed)?(?: at| for| in)?))?(?: (?:so far|in total|in my life|ever))*');
const HOW_MANY_RU = re('(?:сколько|в скольких) (?:у меня )?(?:(?:был[ои]|всего|разных) )*(?:работ|мест работы|местах|компани\\p{L}+|работодател\\p{L}+)(?: (?:у меня|я|было|всего|был[аои]?|работал[аи]?|смен(?:ил|ял)[аи]?|поменял[аи]?))*|сколько раз я (?:(?:с|по)?менял[аи]?|сменил[аи]?) работу');
/** "How many times did I change jobs?" is one less than how many jobs. */
const CHANGED = re('how (?:many times|often) (?:did|have|do) i (?:ever )?(?:chang(?:e|ed)|switch(?:ed)?) (?:my )?(?:jobs?|work|companies|employers)');
const CHANGED_RU = re('(?:сколько раз|как часто) я (?:уже )?(?:меня|смени|сменя)л[аи]? (?:место )?(?:работ\\p{L}+|компани\\p{L}+)');
const LONGEST = re(`(?:(?:what|which)(?: (?:is|was|has been))? )?(?:my |the )?(?<short>longest|shortest) (?:job|position|employment)(?: (?:i (?:have |'ve )?(?:ever )?had|ever|so far))*|(?:where|which company|what company|at which company) (?:did|have) i work(?:ed)? (?:at |for )?(?:the )?longest|(?:what|which) job did i (?:have|keep|hold|stay at) (?:for )?(?:the )?longest`);
const LONGEST_RU = re('(?:(?:какая|какой) (?:у меня )?(?:была )?)?(?:моя )?сам\\p{L}+ (?:долг|длинн|продолжительн|(?<short>коротк|недолг))\\p{L}+ (?:(?:моя|у меня|моей) )?работ\\p{L}+|где я (?:проработал[аи]?|работал[аи]?) дольше всего|где я дольше всего (?:проработал[аи]?|работал[аи]?)');
const STILL = re(`(?:do|am) i (?:still )?(?:work(?:ing)?|employed) (?:at|for|in|with) ${THE}(?<at>.+?)(?: (?:still|now|any ?more|these days|right now))*`);
const STILL_RU = re('(?:а )?(?:(?:я|еще|все еще|до сих пор|сейчас) )*работаю (?:ли )?(?:(?:я|еще|все еще|до сих пор|сейчас) )*(?:в|на) (?<at>.+?)');
const LEFT = re(`(?:when|what (?:day|month|year)|in (?:what|which) (?:month|year)) did i (?:leave|left|quit|resign(?: from)?|stop working (?:at|for|in)|get fired from|finish (?:at|working at)|end (?:at|my job at)|go from) ${THE}(?<at>.+?)`);
const LEFT_RU = re('(?:когда|в каком (?:году|месяце)) я (?:уволил(?:ась|ся|ись)|ушл[аи]|ушел|перестал[аи]? работать|закончил[аи]? работать|уходил[аи]?) (?:из|с|со|в|на|от) (?<at>.+?)');
const BECAME = re('(?:when|what (?:day|month|year)|in (?:what|which) (?:month|year)|how long ago) did i (?:first )?(?:become|became|start (?:being|working as|as|out as)|get promoted to|start work as) (?:(?:a|an|the) )?(?<as>.+?)');
const BECAME_RU = re('(?:когда|в каком (?:году|месяце)) я (?:стал[аи]?|начал[аи]? работать) (?<as>.+?)');
const MY_JOB = /^(?:my |this |the |that )?(?:job|work|company|office|studio|position|shop|store|работ\p{L}+|офис\p{L}*)$/u;
/** What a shop, a school or a clinic is called when I speak of it, by the title of the job: "the bookshop" for a bookseller. */
const KIND: [RegExp, RegExp][] = [
  [/^(?:book ?(?:shop|store)|книжн\p{L}+(?: магазин\p{L}*)?)$/u, /book|книг|книж/iu], [/^(?:cafe|café|coffee ?shop|coffee place|кафе|кофейн\p{L}+)$/u, /barista|caf[eé]|coffee|бариста|кофе|кафе/iu],
  [/^(?:restaurant|bar|ресторан\p{L}*|бар\p{L}?)$/u, /waiter|waitress|chef|cook|bartender|restaurant|bar\b|официант|повар|бармен|ресторан/iu], [/^(?:hospital|clinic|больниц\p{L}+|клиник\p{L}+)$/u, /nurse|doctor|hospital|clinic|врач|медсестр|больниц|клиник/iu],
  [/^(?:school|школ\p{L}+)$/u, /teacher|tutor|school|учител|преподавател|школ/iu], [/^(?:bank|банк\p{L}*)$/u, /bank|банк/iu], [/^(?:library|библиотек\p{L}+)$/u, /librar|библиотек/iu],
];
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];

/** How long a job was: both its first and its last month count, as LinkedIn counts them. */
export function jobLasted(from: string, left: string, russian: boolean): string {
  return howLong(from.length === 10 ? from : from.slice(0, 7), left.length === 10 ? left : later(`${left.slice(0, 7)}-01`, 1, 'month').slice(0, 7), null, russian);
}
const capital = (text: string) => text.slice(0, 1).toUpperCase() + text.slice(1);
const months = ({ from, until }: Job, now: number) => (until ?? now) - from + 1;

export function aboutMyJobs(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const by = (en: RegExp, rus: RegExp) => (russian ? rus : en).exec(q);
  const [changed, many, longest, still, left, became] = [by(CHANGED, CHANGED_RU), by(HOW_MANY, HOW_MANY_RU), by(LONGEST, LONGEST_RU), by(STILL, STILL_RU), by(LEFT, LEFT_RU), by(BECAME, BECAME_RU)];
  if ((!changed && !many && !longest && !still && !left && !became) || /^how long since/u.test(q)) return null;
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const all = everyJob(life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today && !hide?.(entry)));
  if (!all.length) return null;
  const from = all[0].line.list ? 'data' as const : 'work' as const;
  const by_ = from === 'work' ? (russian ? 'По LinkedIn' : 'LinkedIn') : '';
  const first = (job: Job) => jobs(life).find(({ at, day }) => at === job.at && day.slice(0, 7) === job.line.day.slice(0, 7))?.day ?? job.line.day;
  const answer = (say: string, of: Job[]): Reply => ({ kind: 'answer', say, from, lines: of.map(({ line }) => line).slice(0, 4), rest: [], sure: true });
  const on = (day: string) => (russian ? (day.length === 7 ? ru.inMonth(Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1) : day.length === 4 ? `в ${day} году` : full(day, true)) : `${day.length === 10 ? 'on' : 'in'} ${full(day, false)}`);
  const known = all.filter(({ line, left: end }) => line.day.length >= 7 && (end === undefined || end.length >= 7));

  if (changed) {
    // two titles in one place are one place of work
    const moves = all.filter((job, i) => i > 0 && job.at !== all[i - 1].at);
    const n = moves.length;
    const list = moves.map((job) => (russian ? `${job.at} ${on(job.line.day)}` : `to ${job.at} ${on(first(job))}`));
    if (!n) return answer(russian ? `Ни разу: ${all[0].at}, с ${full(first(all[0]), true, true)}.` : `Never: at ${all[0].at} since ${full(first(all[0]), false)}.`, all);
    return answer(russian ? `${by_ ? `${by_}, ` : ''}${n} ${ru.plural(n, 'раз', 'раза', 'раз')}: сначала ${all[0].at}, потом ${ru.inWords(list)}.` : `${n === 1 ? 'Once' : n === 2 ? 'Twice' : `${capital(NUMBER[n] ?? String(n))} times`}${by_ ? ', by LinkedIn' : ''}: from ${all[0].at} ${joined(list)}.`, [...all].reverse());
  }
  if (many) {
    // two titles in one place, one after the other, are one place of work
    const places = [...new Set(all.map(({ at }) => at))];
    const list = [...places].reverse();
    const n = places.length;
    const say = russian
      ? `${by_ ? `${by_}, у меня` : 'У меня'} ${n === 1 ? 'было одно место работы' : `${n} ${ru.plural(n, 'место', 'места', 'мест')} работы`}: ${ru.inWords(list.slice(0, 6))}${list.length > 6 ? ' и другие' : ''}.`
      : `${by_ ? `${by_} has ${NUMBER[n] ?? n} ${n === 1 ? 'job' : 'jobs'} of mine` : `I had ${NUMBER[n] ?? n} ${n === 1 ? 'job' : 'jobs'}`}: ${joined(list.length > 6 ? [...list.slice(0, 5), `${list.length - 5} more`] : list)}.`;
    return answer(say, [...all].reverse());
  }
  if (longest) {
    const now = Number(life.today.slice(0, 4)) * 12 + Number(life.today.slice(5, 7)) - 1;
    const short = /^short|коротк|недолг/u.test(longest.groups?.short ?? '');
    // a job known by its years alone lasted at least so long and at most so long
    const rough = short ? [] : all.filter((job) => !known.includes(job)).map((job) => { const most = months(job, now); return { job, least: most - (job.line.day.length === 4 ? 11 : 0) - (job.left?.length === 4 ? 11 : 0), most }; });
    const top = Math.max(0, ...rough.map(({ least }) => least));
    if (top > Math.max(0, ...known.map((job) => months(job, now)))) {
      const these = rough.filter(({ most }) => most >= top + 6);
      const years = (job: Job) => (russian ? `${job.at} (${job.line.day.slice(0, 4)}–${job.left?.slice(0, 4) ?? 'сейчас'})` : `${job.at} (${job.line.day.slice(0, 4)} to ${job.left?.slice(0, 4) ?? 'now'})`);
      const about = Math.round(these.reduce((sum, { least, most }) => sum + (least + most) / 2, 0) / these.length / 12);
      const each = these.length > 1 ? (russian ? ' каждая' : ' each') : '';
      return answer(russian ? `Дольше всего здесь: ${these.map(({ job }) => years(job)).join(' и ')}, около ${about} ${ru.plural(about, 'года', 'лет', 'лет')}${each}.` : `${these.map(({ job }) => years(job)).join(' and ')}, about ${about === 1 ? 'a year' : `${about} years`}${each}.`, these.map(({ job }) => job));
    }
    if (!known.length) return null;
    const best = known.reduce((a, b) => (short ? months(b, now) < months(a, now) : months(b, now) > months(a, now)) ? b : a);
    const long = best.left ? jobLasted(first(best), best.left, russian) : howLong(first(best), life.today, null, russian);
    const say = russian
      ? `${short ? 'Короче' : 'Дольше'} всего здесь работа в ${best.at}: ${long}, ${best.left ? `${full(first(best).slice(0, 7), true)} – ${full(best.left.slice(0, 7), true)}` : `с ${full(first(best), true, true)} и до сих пор`}.`
      : `${best.at}, for ${long}: ${best.left ? `from ${full(first(best).slice(0, 7), false)} to ${full(best.left.slice(0, 7), false)}` : `since ${full(first(best), false)}, and still`}.`;
    return answer(say, [best]);
  }
  if (became) {
    const said = words(became.groups!.as.replace(/^(?:дизайнер)\p{L}*$/u, 'designer')).filter(Boolean);
    if (!said.length) return null;
    const one = all.find(({ as }) => as !== null && said.every((stem) => words(as).includes(stem)));
    if (!one) return null;
    const day = first(one);
    return answer(russian ? `${one.as}: работа в ${one.at} началась ${on(day)}.` : `I started as ${one.as} at ${one.at} ${on(day)}.`, [one]);
  }
  const typed = (still ?? left)!.groups!.at.replace(/[«»"“”]/gu, '');
  const kind = KIND.find(([called]) => called.test(typed))?.[1];
  const its = words(typed);
  const mine = all.filter(({ at, as }) => namesIt(typed, at) || (its.length > 0 && its.every((stem) => words(at).includes(stem))) || (kind !== undefined && kind.test(`${at} ${as ?? ''}`)));
  const one = mine.at(-1) ?? (left && MY_JOB.test(typed) ? all.findLast(({ until }) => until !== null) : still && MY_JOB.test(typed) ? null : undefined);
  if (!one) return null;
  const gone = one.left;
  // a list that hasn't heard yet: what I wrote after it says the job is over, or that there is a new one
  const news = life.me?.news?.work;
  if (!gone && news && news.day > first(one) && (news.at === null || !namesIt(news.at, one.at))) {
    return answer(russian
      ? `${by_ || 'По моему списку'}, работа в ${one.at} продолжается, но мои слова ${on(news.day)} говорят о другом.`
      : `${by_ || 'My list'} still has ${one.at}, but what I wrote ${on(news.day)} says ${news.at ? `I work at ${news.at} now` : 'that job is over'}.`, [one]);
  }
  if (still) {
    const say = !gone
      ? russian ? `Да, ${by_ ? 'по LinkedIn' : 'по моим данным'}: ${one.at}${one.as ? `, ${one.as}` : ''}, с ${full(first(one), true, true)}.` : `Yes, ${by_ ? 'by LinkedIn' : 'by my list of jobs'}: at ${one.at}${one.as ? ` as ${one.as}` : ''}, since ${full(first(one), false)}.`
      : russian ? `Нет, работа в ${one.at} закончилась ${on(gone)}.` : `No, I left ${one.at} ${on(gone)}.`;
    return answer(say, [one]);
  }
  if (!gone) return answer(russian ? `Конца у этой работы здесь нет: ${one.at}, с ${full(first(one), true, true)}.` : `I haven't left ${one.at}, as far as my data goes: I've been there since ${full(first(one), false)}.`, [one]);
  const next = all.find(({ from: began }) => began >= (one.until as number) && all.length > 1 && began > one.from);
  const then = next && next.at !== one.at ? (russian ? ` Дальше ${next.at}, ${on(next.line.day)}.` : ` Then I started at ${next.at} ${on(first(next))}.`) : '';
  return answer(russian ? `Работа в ${one.at} закончилась ${on(gone)}.${then}` : `I left ${one.at} ${on(gone)}.${then}`, next && then ? [one, next] : [one]);
}
