// "How did I feel on November 25, 2026?", "When was I last sad?", "How many bad days did I have this year?", "Am I happier in summer?",
// «Когда мне последний раз было плохо?»: from the days I marked in my mood diary. The rule for a month told the whole month to a question
// about one day, and "last time I was sad" found a note that began with "Last week".
//
// In English and Russian. Phone-only.

import { quote, tellable, tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { addDays, joined, span, when } from './dates.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { moodNumber, moodRu, plainMood } from './moods.ts';
import { dayAsked, weekdayOf } from './theday.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
type Kind = 'awful' | 'low' | 'fine' | 'high' | 'top';
const IS: Record<Kind, (n: number) => boolean> = { awful: (n) => n <= 1, low: (n) => n <= 2, fine: (n) => n === 3, high: (n) => n >= 4, top: (n) => n >= 5 };
const FEEL = '(?<feel>awful|terrible|horrible|miserable|sad|bad|low|down|unhappy|upset|depressed|blue|rough|hard|not (?:ok|okay|good|well|happy)|okay|ok|meh|so-so|happy|good|cheerful|well|in a good mood|in a bad mood|great|amazing|very (?:happy|good|sad|bad)|really (?:happy|good|sad|bad))';
const FEEL_RU = '(?<feel>ужасн\\p{L}+|очень (?:плох\\p{L}+|грустн\\p{L}+|хорош\\p{L}+)|плох\\p{L}+|грустн\\p{L}+|тяжел\\p{L}+|паршив\\p{L}+|так себе|хорош\\p{L}+|весел\\p{L}+|радостн\\p{L}+|отличн\\p{L}+|прекрасн\\p{L}+|счастлив\\p{L}*)';
function kindOf(word: string): Kind {
  if (/^(?:awful|terrible|horrible|miserable|very (?:sad|bad)|really (?:sad|bad)|ужасн|очень (?:плох|грустн))/u.test(word)) return 'awful';
  if (/^(?:great|amazing|very |really |очень хорош|отличн|прекрасн)/u.test(word)) return 'top';
  if (/^(?:okay|ok|meh|so-so|так себе)/u.test(word)) return 'fine';
  return /^(?:happy|good|cheerful|well|in a good|хорош|весел|радостн|счастлив)/u.test(word) ? 'high' : 'low';
}
const SAID: Record<Kind, [en: string, ru: string]> = { awful: ['awful', '«ужасно»'], low: ['bad or awful', '«плохо» или «ужасно»'], fine: ['okay', '«так себе»'], high: ['good or very good', '«хорошо» или «очень хорошо»'], top: ['very good', '«очень хорошо»'] };
const TIME = '(?<time>(?: (?:in|during|on|last|this|of|over|so far|в|во|за|на|прошл\\p{L}+|эт\\p{L}+|летом|зимой|весной|осенью) ?.*)?)';

const LAST = [
  re(`(?:when (?:was|is) )?(?:the |my )?last time (?:that )?i (?:was|felt|have been|had been|was feeling) (?:so |really )?${FEEL}`), re(`when (?:was|did) i (?:last (?:feel |be )?|(?:feel )?(?=.* last$))(?:so |really )?${FEEL}(?: last)?`),
  re(`(?:when (?:was|is) )?(?:the |my )?last (?:really )?${FEEL} (?:day|mood|time)(?: i had)?`), re(`when did i last have (?:a |an )?(?:really )?${FEEL} day`),
];
const LAST_RU = [re(`когда (?:мне |я |у меня )?(?:в )?последний раз (?:мне |я |у меня )?(?:был[аои]? )?(?:очень )?${FEEL_RU}(?: день| настроение| был[аои]?)?`), re(`(?:когда (?:был )?)?(?:мой )?последний ${FEEL_RU} день`), re(`когда мне (?:был[ао] )?(?:в )?последний раз ${FEEL_RU}`), re(`когда (?:мне|я|у меня) (?:был[аои]? )?(?:очень )?${FEEL_RU}(?: день)? (?:в )?последний раз`)];
const COUNT = [re(`how many ${FEEL} days(?: (?:did|have) i (?:have|had)| were there| have there been)?${TIME}`), re(`how (?:many times|often) (?:was|did|have|am) i (?:feel |felt |been )?${FEEL}${TIME}`)];
const COUNT_RU = [re(`сколько (?:у меня )?(?:был[ои] )?${FEEL_RU} дней(?: у меня)?(?: был[ои])?${TIME}`), re(`сколько раз мне было ${FEEL_RU}${TIME}`)];
const SEASON = '(?<season>summer|winter|spring|fall|autumn|(?:the )?weekends?|weekdays|cold months|warm months)s?';
const WHEN_BETTER = [re(`(?:am i|do i feel|is my mood|was i|are my moods) (?<how>happier|sadder|better|worse|happiest|saddest|more (?:happy|sad)|less (?:happy|sad)) (?:in|on|during|at) (?:the )?${SEASON}(?: than .+)?`), re('(?:in )?(?:which|what) season (?:am i|do i feel|is my mood|makes me)(?: the)? (?<how>happiest|best|happier|better|worst|saddest)(?: in)?'), re("(?:what(?:'s| is) )?my (?<how>best|happiest|worst|saddest) season"), re('does (?:my mood|the season|winter|summer) (?:change with|depend on|affect|change)(?: (?:the )?(?:seasons?|my mood))?')];
const WHEN_BETTER_RU = [re('(?:мне|я)(?: ли)? (?<how>лучше|хуже|счастливее|грустнее|веселее) (?<season>летом|зимой|весной|осенью|на выходных|в выходные|по выходным|в будни)(?: чем .+)?'), re('(?:летом|зимой|весной|осенью|на выходных|в выходные|по выходным|в будни) (?:мне|я) (?:лучше|хуже|счастливее|грустнее|веселее)'), re('в какое время года (?:мне|я|у меня) (?<how>лучше|хуже|счастливее|самое хорошее|самое плохое).*')];
/** "What was my worst week in 2025?" */
const WEEK = re(`(?:(?:what|which|when) (?:was|is|were) )?(?:my |the )?(?<how>worst|best|hardest|happiest|saddest|lowest|toughest|roughest) week(?: (?:i (?:ever )?had|ever|so far|for me))?${TIME}`);
const WEEK_RU = re(`(?:(?:какая|когда) (?:у меня )?(?:была )?)?(?:моя )?сам\\p{L}+ (?<how>плох|худш|тяжел|трудн|грустн|хорош|лучш|счастлив|весел)\\p{L}+ недел\\p{L}+(?: (?:у меня|была))*${TIME}`);
/** What is asked of one day besides the day itself. */
const OF_DAY = re("(?:and |so )?(?:how|what)(?:'s| was| were| did| is)?(?: (?:i|my|mood|feel|feeling|felt|the|day|that|it|was|like|for|me|on|in|of|doing|do|go))*");
const OF_DAY_RU = re('(?:а )?(?:как(?:ое|ой|ая)?|каково)(?: (?:я|мне|мое|мой|у|меня|себя|был[аои]?|чувствовал[аи]?|настроение|день|в|на|дела|прошел))*');
const MOOD_ASKED = /^how (?:was (?:my|the|that) day|did (?:my|the) day go)(?!\p{L})|^как (?:прош[её]л|был) (?:мой )?день(?!\p{L})|(?<!\p{L})(?:feel|feeling|felt|mood|how (?:was|were) i|чувствовал\p{L}*|настроени\p{L}*|мне был\p{L}*)(?!\p{L})/u;
const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post']);

type Mark = { day: string; mood: string; n: number | null };

export function aboutMoodDay(question: string, life: LeadLife, marks: Marks): Reply | null {
  if (!life.months) return null;
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  let kept: Mark[] | null = null;
  const all = (): Mark[] => (kept ??= [...life.months!].flatMap(([, { moods }]) => moods.map(([day, mood]) => ({ day, mood: plainMood(mood), n: moodNumber(mood) })))
    .filter(({ day }) => day.length === 10 && day <= life.today && !hide?.({ day, kind: 'mood', text: '' } as Entry)).sort((a, b) => (a.day < b.day ? -1 : 1)));
  const run = (list: RegExp[]) => list.map((one) => one.exec(q)).find(Boolean);
  const wrote = (day: string) => life.found.find((entry) => OWN.has(entry.kind) && entry.day === day && !hide?.(entry) && tellable(life, entry.text));
  const line = (day: string) => life.found.filter(({ kind, day: month }) => kind === 'mood' && month.slice(0, 7) === day.slice(0, 7));
  const on = (day: string) => (russian ? ru.date(when(day)) : when(day));
  const mine = (day: string) => { const entry = wrote(day); return entry ? (russian ? ` Мои слова в тот день: ${quote(entry.text, true)}` : ` That day I wrote: ${quote(entry.text, false)}`) : ''; };
  const words = (mood: string) => (russian ? `«${moodRu(mood)}»` : mood);
  const reply = (say: string, day: string | null, lines: Entry[] = []): Reply => ({ kind: 'answer', say, from: 'counted', lines: lines.slice(0, 3), rest: [], sure: true, ...(day ? { day } : {}) });

  const last = run(russian ? LAST_RU : LAST)?.groups?.feel;
  if (last) {
    if (!all().length) return null;
    const kind = kindOf(last);
    const one = all().findLast(({ n }) => n !== null && IS[kind](n)) ?? (kind === 'awful' ? all().findLast(({ n }) => n !== null && n <= 2) : undefined);
    if (!one) return null;
    return reply(russian ? `Последний такой день в моём дневнике настроения: ${on(one.day)}, отметка ${words(one.mood)}.${mine(one.day)}` : `The last one in my mood diary is ${on(one.day)}: I marked it ${words(one.mood)}.${mine(one.day)}`, one.day, [...(wrote(one.day) ? [wrote(one.day)!] : []), ...line(one.day)]);
  }

  const count = run(russian ? COUNT_RU : COUNT)?.groups?.feel;
  if (count) {
    const { times, vague } = timesIn(question, life.today);
    if (vague || !all().length) return null;
    const n = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
    const then = times.length ? all().filter(({ day }) => times.some(([, from, until]) => n(day) >= from && n(day) <= until)) : all();
    if (!then.length || then.some((one) => one.n === null)) return null;
    const kind = kindOf(count);
    const its = then.filter((one) => IS[kind](one.n as number));
    const day = (k: number) => (russian ? `${k} ${ru.plural(k, 'день', 'дня', 'дней')}` : `${k} ${k === 1 ? 'day' : 'days'}`);
    const head = times.length === 1 ? (russian ? `${ru.during(times[0][1], Math.min(times[0][2], n(life.today)))}`.replace(/^./u, (letter) => letter.toUpperCase()) : `${times[0][0].includes(' to ') ? 'From' : 'In'} ${times[0][0]}`) : '';
    const say = russian
      ? `${head || 'Всего здесь'}: ${day(its.length)} с отметкой ${SAID[kind][1]}, из ${then.length} отмеченных.`
      : `${head ? `${head} I` : 'I'} marked ${day(its.length)} as ${SAID[kind][0]}, out of ${then.length} I marked.`;
    return reply(say, null, its.length ? line(its[its.length - 1].day) : []);
  }

  const better = run(russian ? WHEN_BETTER_RU : WHEN_BETTER);
  if (better) {
    const rated = all().filter((one): one is Mark & { n: number } => one.n !== null && one.n <= 5);
    const word = better.groups?.season ?? /летом|зимой|весной|осенью|выходн\p{L}+|в будни/u.exec(q)?.[0] ?? (/winter|summer/u.exec(q)?.[0] ?? '');
    const week = /week|выходн|будни/u.test(word);
    const names: [string, string][] = week ? [['weekends', 'выходные'], ['weekdays', 'будни']] : [['winter', 'зима'], ['spring', 'весна'], ['summer', 'лето'], ['fall', 'осень']];
    const group = (day: string) => (week ? ([0, 6].includes(weekdayOf(day)) ? 0 : 1) : Math.floor((Number(day.slice(5, 7)) % 12) / 3));
    const counted = names.map(([en, rus], i) => { const its = rated.filter(({ day }) => group(day) === i); return { en, rus, i, days: its.length, mean: its.reduce((sum, { n }) => sum + n, 0) / its.length, good: Math.round((its.filter(({ n }) => n >= 4).length / its.length) * 100) }; });
    if (counted.some(({ days }) => days < 12)) return null;
    const sorted = [...counted].sort((a, b) => b.good - a.good || b.mean - a.mean);
    const shares = russian ? `Хороших дней: ${sorted.map(({ rus, good }) => `${rus} ${good}%`).join(', ')}.` : `Good days in my mood diary: ${joined(sorted.map(({ en, good }) => `${en} ${good}%`))}.`;
    const its = word ? counted[week ? (/weekday|будни/u.test(word) ? 1 : 0) : /winter|cold|зимой/u.test(word) ? 0 : /spring|весной/u.test(word) ? 1 : /summer|warm|летом/u.test(word) ? 2 : 3] : null;
    let start = '';
    if (its && better.groups?.how) {
      const others = rated.filter(({ day }) => group(day) !== its.i);
      const rest = Math.round((others.filter(({ n }) => n >= 4).length / others.length) * 100);
      const worse = /sad|worse|less happy|хуже|грустнее/u.test(better.groups.how) && !/less sad/u.test(better.groups.how);
      const by = worse ? rest - its.good : its.good - rest;
      start = Math.abs(by) < 5 ? (russian ? 'Почти одинаково. ' : 'About the same. ') : by > 0 ? (russian ? 'Да. ' : 'Yes. ') : russian ? 'Нет. ' : 'No. ';
    }
    return reply(`${start}${shares}`, null);
  }

  const week = run([russian ? WEEK_RU : WEEK])?.groups?.how;
  if (week) {
    const { times, vague } = timesIn(question, life.today);
    const n = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
    if (vague) return null;
    const weeks = new Map<string, (Mark & { n: number })[]>();
    for (const one of all()) {
      if (one.n === null || one.n > 5 || (times.length && !times.some(([, from, until]) => n(one.day) >= from && n(one.day) <= until))) continue;
      const monday = addDays(one.day, -((weekdayOf(one.day) + 6) % 7));
      weeks.set(monday, [...(weeks.get(monday) ?? []), one as Mark & { n: number }]);
    }
    const known = [...weeks].filter(([, days]) => days.length >= 3).map(([monday, days]) => ({ monday, days, mean: days.reduce((sum, one) => sum + one.n, 0) / days.length }));
    if (known.length < 4) return null;
    const high = /^(?:best|happiest|хорош|лучш|счастлив|весел)/u.test(week);
    const best = known.reduce((a, b) => ((high ? b.mean > a.mean : b.mean < a.mean) || (b.mean === a.mean && b.days.length > a.days.length) ? b : a));
    const its = best.days.filter((one) => (high ? one.n >= 4 : one.n <= 2)).length;
    const [from, until] = [best.monday, addDays(best.monday, 6)];
    const kept = life.found.filter((entry) => OWN.has(entry.kind) && entry.day >= from && entry.day <= until && entry.day.length === 10 && !hide?.(entry) && tellable(life, entry.text));
    const wrote_ = kept[0] ? (russian ? ` Мои слова в ту неделю: ${quote(kept[0].text, true)}` : ` That week I wrote: ${quote(kept[0].text, false)}`) : '';
    const marked = best.days.length;
    return reply(russian
      ? `По дневнику настроения, ${ru.date(when(from))} – ${ru.date(when(until))}: ${high ? 'хороших' : 'плохих'} дней ${its} из ${marked} отмеченных.${wrote_}`
      : `By my mood diary, the week of ${span(from, until).replace(/ ?– ?/u, ' to ')}: I marked ${its} of ${marked} days as ${high ? 'good or very good' : 'bad or awful'}.${wrote_}`, null, [...kept.slice(0, 1), ...line(from)]);
  }

  // how I was on one day
  const asked = MOOD_ASKED.test(q) || /^how was \p{L}+ \d/u.test(q) ? dayAsked(question, life.today) : null;
  if (!asked || asked.every || asked.none || asked.groups.length !== 1 || asked.groups[0].length !== 1 || !(russian ? OF_DAY_RU : OF_DAY).test(asked.rest.replace(/\s+/gu, ' ').trim())) return null;
  const [day] = asked.groups[0];
  if (day.length !== 10 || day > life.today || !all().length) return null;
  const it = all().findLast((one) => one.day === day);
  if (it) return reply(russian ? `${on(day)}, отметка в дневнике настроения: ${words(it.mood)}.${mine(day)}` : `On ${on(day)} I marked my mood as ${words(it.mood)}.${mine(day)}`, day, [...(wrote(day) ? [wrote(day)!] : []), ...line(day)]);
  const near = all().filter((one) => Math.abs(Date.parse(one.day) - Date.parse(day)) <= 3 * 864e5).sort((a, b) => Math.abs(Date.parse(a.day) - Date.parse(day)) - Math.abs(Date.parse(b.day) - Date.parse(day)))[0];
  if (!near) return null;
  return reply(russian ? `${on(day)} отметки настроения нет. Ближайшая, ${on(near.day)}: ${words(near.mood)}.${mine(day)}` : `I marked no mood on ${on(day)}. The nearest, ${on(near.day)}, is ${words(near.mood)}.${mine(day)}`, day, [...(wrote(day) ? [wrote(day)!] : []), ...line(day)]);
}
