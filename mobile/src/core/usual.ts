// What my days are usually like, counted: "Which day of the week am I happiest?", "What day do I write the most?", "How many days did
// I travel this year?", "Who have I known the longest?". And what my data can't tell, said plainly: the hour I write or go to bed. The
// days a line is from are here, never its hour, and an old line with "time" in it is no answer. Phone only.

import { monthNumber, outOfTouch, timesIn, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { addDays, count, joined, MONTH_NAMES, monthsNamed, monthTitle, thousands } from './dates.ts';
import { myBirthYear } from './known.ts';
import { OWN, type LeadLife, type Reply } from './lead.ts';
import type { Person } from './life.ts';
import { moodNumber } from './moods.ts';
import { shortName } from './person.ts';
import { byYear, plainAsked, START, tripsOf } from './plan.ts';
import { ownLines, toolsOf, type Tools } from './self.ts';
import { apart } from './theday.ts';
import { addMonths } from './today.ts';
import * as ru from './words.ts';

/** Whom I write with most. Not every Russian name has its cases here (words.ts: declines): then they are only named. */
const mostWithRu = (names: string[]) => (names.every(ru.declines) ? `Больше всего переписки с ${ru.inWords(names.map((name) => ru.personRu(name, 2)))}` : `Больше всего сообщений: ${ru.inWords(names.map((name) => ru.personRu(name)))}`);

const re = (pattern: string) => new RegExp(pattern, 'u');
const answered = (say: string, from: 'counted' | 'trips' = 'counted'): Reply => ({ kind: 'answer', say, from, lines: [], rest: [], sure: true, apart: true });

// ---------- the days of the week ----------

const ON = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
const PO = ['воскресеньям', 'понедельникам', 'вторникам', 'средам', 'четвергам', 'пятницам', 'субботам'];
const WHICH = '(?:on )?(?:which|what) (?:day of the week|weekday|day)s?(?: of the week)?';
const HAPPY_ON = re(`${START}${WHICH} (?:am i|is|are|do i feel|was i) (?:usually )?(?:(?:the|my) )?(?<how>happiest|happier|best|saddest|worst|hardest)(?: (?:day|days|mood|for me))?$`);
const BEST_OF = re(`${START}(?:what|which)(?: is|'s)? (?:my|the) (?<how>best|happiest|worst|hardest|saddest) day of (?:the|my) week(?: for me)?$`);
const HAPPY_ON_RU = re(`${START}(?:в )?(?:как(?:ой|ие) (?:день|дни) недели (?:я |у меня |для меня )?(?:(?:самое |самый |самая |самые )?(?<how>счастлив\\p{L}*|хорош\\p{L}*|лучш\\p{L}*|грустн\\p{L}*|плох\\p{L}*|худш\\p{L}*|тяжел\\p{L}*))(?: .+)?|какой (?:у меня |мой )?(?:самый )?(?<how2>счастлив\\p{L}*|хорош\\p{L}*|лучш\\p{L}*|грустн\\p{L}*|плох\\p{L}*|худш\\p{L}*|тяжел\\p{L}*) день недели(?: у меня| для меня)?)$`);
const WRITE_ON = re(`${START}${WHICH} do i (?:usually )?(?:write|text|talk|message|chat)(?: to (?:people|others))? (?:the )?(?<how>most|least)(?: often)?$`);
const WRITE_ON_RU = re(`${START}(?:в )?как(?:ой|ие) (?:день|дни)(?: недели)? я (?<how>больше|чаще|меньше|реже) всего (?:пишу|общаюсь|переписываюсь)$`);
const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
const upper = (text: string) => text[0].toUpperCase() + text.slice(1);
const mean = (values: number[]) => values.reduce((sum, n) => sum + n, 0) / values.length;

/** Seven lists of numbers, by the day of the week, the most first; null when some day has too few of them. */
function byWeekday(all: [string, number][]): { n: number; values: number[]; average: number }[] | null {
  const by = ON.map((_, n) => ({ n, values: all.filter(([day]) => weekdayOf(day) === n).map(([, value]) => value) }));
  return by.some(({ values }) => values.length < 8) ? null : by.map((one) => ({ ...one, average: mean(one.values) })).sort((a, b) => b.average - a.average);
}

function happyOn(said: string, life: LeadLife, russian: boolean): Reply | null {
  const found = russian ? HAPPY_ON_RU.exec(said) : HAPPY_ON.exec(said) ?? BEST_OF.exec(said);
  if (!found) return null;
  const low = /sad|worst|hard|грустн|плох|худш|тяжел/u.test(found.groups!.how ?? found.groups!.how2);
  const all = [...(life.months?.values() ?? [])].flatMap(({ moods }) => moods).flatMap(([day, mood]): [string, number][] => { const n = moodNumber(mood); return n === null || careOf(life.mine, day) || day > life.today ? [] : [[day, n]]; });
  const by = byWeekday(all);
  if (!by) return { kind: 'unknown', why: russian ? 'Отмеченных дней пока мало, чтобы сравнить дни недели.' : 'I have marked too few moods here to set the days of the week side by side.', rest: [], sure: true };
  const good = (n: number) => { const { values } = by.find((one) => one.n === n)!; return [values.filter((mood) => mood >= 4).length, values.length]; };
  const [top, bottom] = [by[0], by[6]];
  const [a, b] = low ? [bottom, top] : [top, bottom];
  const over = russian ? `Посчитано за ${ru.thousandsRu(all.length)} ${ru.plural(all.length, 'отмеченный день', 'отмеченных дня', 'отмеченных дней')}.` : `That is counted over ${count(all.length, 'day')} I marked.`;
  // the best and the worst of seven are apart by chance too
  if (apart(top.values, bottom.values) < 3) return answered(russian ? `Заметной разницы между днями недели нет. ${over}` : `No day of the week stands out: my moods are about the same on all seven. ${over}`);
  const share = (n: number) => { const [k, all_] = good(n); return russian ? `хороших ${k} из ${all_}` : `${k} of ${all_} were good`; };
  if (russian) return answered(`${low ? 'Хуже' : 'Лучше'} всего по ${PO[a.n]}: ${share(a.n)}. ${low ? 'Лучше' : 'Хуже'} всего по ${PO[b.n]}: ${share(b.n)}. ${over}`);
  return answered(`${low ? 'My lowest days are' : 'I’m happiest on'} ${ON[a.n]}: ${share(a.n)}. ${low ? 'The best are' : 'The lowest are'} ${ON[b.n]}: ${share(b.n)}. ${over}`);
}

/** Every day from my first message to my last with how many I wrote: a day I wrote nothing counts too. Empty for a few weeks of them. */
function everyDay(life: LeadLife): [string, number][] {
  const counts = new Map<string, number>();
  for (const { day } of life.toThem?.() ?? []) if (day.length === 10 && day <= life.today) counts.set(day, (counts.get(day) ?? 0) + 1);
  const days = [...counts.keys()].sort();
  if (days.length < 56) return [];
  const all: [string, number][] = [];
  for (let day = days[0]; day <= days[days.length - 1]; day = addDays(day, 1)) if (!careOf(life.mine, day)) all.push([day, counts.get(day) ?? 0]);
  return all;
}

function writeOn(said: string, life: LeadLife, russian: boolean): Reply | null {
  const found = (russian ? WRITE_ON_RU : WRITE_ON).exec(said);
  if (!found) return null;
  const least = /least|меньше|реже/u.test(found.groups!.how);
  const by = byWeekday(everyDay(life));
  if (!by) return null;
  const [top, bottom] = [by[0], by[6]];
  const n = (value: number) => (russian ? value.toFixed(1).replace('.', ',') : value.toFixed(1));
  if (apart(top.values, bottom.values) < 3) return answered(russian ? `Почти одинаково во все дни недели: от ${n(bottom.average)} до ${n(top.average)} сообщения в день.` : `About the same on every day of the week: from ${n(bottom.average)} messages a day on ${ON[bottom.n]} to ${n(top.average)} on ${ON[top.n]}.`);
  const [a, b] = least ? [bottom, top] : [top, bottom];
  if (russian) return answered(`${least ? 'Меньше' : 'Больше'} всего по ${PO[a.n]}, в среднем ${n(a.average)} сообщения в день. ${least ? 'Больше' : 'Меньше'} всего по ${PO[b.n]}: ${n(b.average)}.`);
  return answered(`I write the ${least ? 'least' : 'most'} on ${ON[a.n]}, ${n(a.average)} messages a day on average. The ${least ? 'most' : 'least'} is on ${ON[b.n]}: ${n(b.average)}.`);
}

// ---------- the hour, which isn't here ----------

const BED = re(`${START}(?:(?:at )?what time|when|how late|how early) do i (?:(?:usually|normally|always) )?(?:go to (?:bed|sleep)|fall asleep|wake(?: up)?|get up|sleep)$`);
const BED_RU = re(`${START}(?:во сколько|когда|в котором часу) я (?:обычно )?(?:ложусь(?: спать)?|засыпаю|просыпаюсь|встаю|иду спать)$`);
const HOUR = re(`${START}(?:(?:at )?what (?:time|hour|part)(?: of (?:the )?day)?|when(?: in the day| during the day)) do i (?:(?:usually|normally) )?(?:write|text|talk|message|chat|take (?:the most )?(?:photos|pictures))(?: (?:the )?most| (?:the )?least| to people)*$`);
const HOUR_RU = re(`${START}(?:в какое время(?: дня| суток)?|во сколько|в котором часу) я (?:обычно |чаще всего |больше всего )*(?:пишу|общаюсь|переписываюсь|фотографирую)$`);

function theHour(said: string, life: LeadLife, russian: boolean): Reply | null {
  if ((russian ? BED_RU : BED).test(said)) {
    const nights = [...(life.months?.values() ?? [])].flatMap(({ sleep }) => [...sleep.values()]).filter((minutes) => minutes > 0);
    const average = nights.length ? Math.floor(mean(nights)) : 0;
    const [h, m] = [Math.floor(average / 60), average % 60];
    if (!nights.length) return { kind: 'unknown', why: russian ? 'Мой сон здесь не записан.' : 'My sleep isn’t here yet.', rest: [], sure: true };
    return { kind: 'unknown', why: russian ? `Здесь записано, сколько я сплю, а не во сколько: в среднем ${h} ч ${m} мин за ночь.` : `My data here says how long I sleep, not when: ${h} h ${m} min a night on average.`, rest: [], sure: true };
  }
  if (!(russian ? HOUR_RU : HOUR).test(said)) return null;
  return { kind: 'unknown', why: russian ? 'Здесь хранится день каждой записи, а час нет.' : 'My digital self keeps the day of everything, not the hour, so I can’t tell.', rest: [], sure: true };
}

// ---------- days away ----------

const AWAY = re(`${START}how (?:many days|long|much time) (?:did|have|was|were) (?:i|we) (?:(?:spend|spent|been) )?(?:travel(?:ed|led|ing|ling)?|away(?: from home)?|on (?:a )?(?:trips?|vacation|holiday)|on the road)(?<time>(?: .+)?)$`);
const AWAY_RU = re(`${START}сколько (?:дней|времени) я (?:был[аи]? )?(?:(?:в )?(?:поездках|путешествиях|отъезде|отпуске)|путешествовал[аи]?|ездил[аи]?)(?<time>(?: .+)?)$`);

function daysAway(said: string, life: LeadLife, russian: boolean): Reply | null {
  const found = (russian ? AWAY_RU : AWAY).exec(said);
  if (!found) return null;
  const { times, vague } = timesIn(found.groups!.time.trim(), life.today);
  if (vague || times.length > 1 || (!times.length && found.groups!.time.trim() && !/^(?:in total|altogether|so far|in all|всего)$/u.test(found.groups!.time.trim()))) return null;
  const [time] = times;
  const trips = tripsOf({ life }).filter(({ start }) => start <= life.today && (!time || (monthNumber(start) >= time[1] && monthNumber(start) <= time[2])));
  const when = time ? (russian ? `${ru.during(time[1], time[2])} ` : `${/ to /u.test(time[0]) ? 'from' : 'in'} ${time[0]} `) : '';
  const cap = (text: string) => text[0].toUpperCase() + text.slice(1);
  if (!trips.length) return { kind: 'unknown', why: russian ? `Поездок ${when}здесь нет.` : `There are no trips here${when ? ` ${when.trim()}` : ''}.`, rest: [], sure: true };
  const days = trips.reduce((sum, trip) => sum + trip.days, 0);
  const each = trips.slice(-4).map((trip) => {
    const place = trip.places[0] ?? '';
    return russian ? `${ru.placeRu(place)} (${trip.days})` : `${place} (${trip.days})`;
  });
  if (russian) return answered(`${cap(`${when}${days} ${ru.plural(days, 'день', 'дня', 'дней')}`)} в ${trips.length} ${ru.plural(trips.length, 'поездке', 'поездках', 'поездках')}. ${trips.length > 1 ? `По дням: ${each.join(', ')}` : ru.inWords(trips[0].places.slice(0, 3).map(ru.placeRu))}.`, 'trips');
  const start = when ? `${cap(when)}I was away for` : 'I was away for';
  return answered(`${start} ${count(days, 'day')} on ${count(trips.length, 'trip')}. ${trips.length > each.length ? 'The last ones, with their days' : trips.length > 1 ? 'By days' : 'That was'}${trips.length > 1 ? ':' : ''} ${trips.length > 1 ? joined(each) : joined(trips[0].places.slice(0, 3))}.`, 'trips');
}

// ---------- the longest known ----------

const OLDEST = re(`${START}(?:who (?:do|have) i (?:know|known) (?:the )?longest|who(?: is|'s| are)? my (?:oldest|longest) (?<friend>friends?)|what(?: is|'s) my (?:longest|oldest) (?<ship>friendship|relationship)|who did i (?:meet|know) first|who have i been (?:friends|in touch|talking|writing) with (?:the )?longest)$`);
const OLDEST_RU = re(`${START}(?:кого я (?:знаю )?(?:дольше|давнее) всех(?: знаю)?|с кем я (?:дольше|давнее) всего (?:знаком\\p{L}*|общаюсь|дружу|переписываюсь)|(?:кто )?мо[йяи] сам(?:ый|ая|ые) (?:старый|старая|старые|давний|давняя|давние) (?<friend>друг|подруга|друзья))$`);
/** "Mom" is nobody's oldest friend. */
const KIN = /^(?:mom|mum|mama|mommy|mummy|mother|dad|daddy|papa|father|grand\p{L}*|granny|nana|aunt\p{L}*|uncle|sister|brother|мам\p{L}*|пап\p{L}*|бабушк\p{L}*|дедушк\p{L}*|дед|т[её]т\p{L}*|дяд\p{L}*|сестр\p{L}*|брат)(?!\p{L})/iu;

function longest(said: string, life: LeadLife, marks: Marks, russian: boolean): Reply | null {
  const found = (russian ? OLDEST_RU : OLDEST).exec(said);
  if (!found) return null;
  const friends = !!(found.groups?.friend || found.groups?.ship === 'friendship');
  const people = (life.people as Person[]).filter(({ name, group, messages, first }) => !group && messages >= 20 && first && !name.startsWith('an unknown ') && !outOfTouch(marks, name) && !(friends && KIN.test(name)))
    .sort((a, b) => (a.first < b.first ? -1 : a.first > b.first ? 1 : 0)).slice(0, 3);
  if (!people.length) return null;
  const calls = (one: Person) => { const short = shortName(one, life.people as Person[]); return russian ? ru.personRu(short) : short; };
  const month = (day: string) => (russian ? `${ru.MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}` : `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`);
  const [one, ...others] = people;
  const more = others.map((other) => `${calls(other)} (${month(other.first)})`);
  if (russian) return answered(`Если судить по первому сообщению, ${calls(one)}: ${month(one.first)}.${more.length ? ` Потом ${ru.inWords(more)}.` : ''} Знакомство могло быть и раньше.`);
  return answered(`Going by the first message here, ${calls(one)}, since ${month(one.first)}.${more.length ? ` Then ${joined(more)}.` : ''} We may have met before that.`);
}

// ---------- a usual day, and my Sundays ----------

const HABITS = [
  re(`${START}what(?: are|'re|'s| is)? my (?:(?:daily|usual|everyday|regular|normal|typical|good|bad) )*(?:habits?|routines?)(?: like)?$`),
  re(`${START}what(?: does|'s|s| is| do)? (?:a|my|an) (?:usual|typical|average|normal|ordinary|regular) (?:day|week|month)(?: (?:look )?like)?(?: (?:for|of) (?:me|mine))?$`),
  re(`${START}what do i (?:(?:usually|normally|typically|always|regularly|mostly) do(?: (?:every|each|on a|in a) (?:(?:normal|usual|typical) )?(?:day|week|month))?|do (?:every|each) (?:day|week|month|morning|evening|night)|do (?:regularly|a lot|most days|most(?: often)?|the most))$`),
];
const HABITS_RU = [
  re(`${START}(?:какие (?:у меня |мои )?(?:(?:ежедневные|обычные|полезные|вредные|главные) )*привычки|как(?:ой|ая) (?:у меня |мой |моя )?(?:обычный |обычная )?(?:распорядок дня|распорядок|режим дня|режим|рутина))$`),
  re(`${START}что я (?:(?:обычно|всегда|регулярно|чаще всего) )*делаю(?: (?:каждый день|каждую неделю|каждый месяц|обычно|чаще всего|регулярно|днем|в течение дня))*$`),
  re(`${START}как(?:ой| выглядит| проходит)? (?:у меня |мой |моя )(?:обычный |обычная |типичный )(?:день|неделя)$`),
];
const EVERY = /(?<!\p{L})(?:every (?:single )?(?:day|morning|evening|night|week|weekend|\p{L}+day)|each (?:day|morning|evening|night|week)|usually|(?:mon|tues|wednes|thurs|fri|satur|sun)days|on weekends|кажд(?:ый|ую|ое) (?:день|утро|вечер|ночь|недел\p{L}|\p{L}+)|обычно|по (?:понедельникам|вторникам|средам|четвергам|пятницам|субботам|воскресеньям|выходным|утрам|вечерам))(?!\p{L})/iu;
const DAYS = 28; // fewer than four weeks say nothing about what is usual
const asleep = (minutes: number, russian: boolean) => { const all = Math.round(minutes); return russian ? `${Math.floor(all / 60)} ч ${all % 60} мин` : `${Math.floor(all / 60)} h ${all % 60} min`; };
const whole = (n: number, russian: boolean) => (russian ? ru.thousandsRu(n) : thousands(Math.round(n)));

/** "What are my habits?", "What does my usual day look like?": the last twelve months here, counted. */
function usualDay(said: string, tools: Tools): Reply | null {
  const { life, russian, fine, calls } = tools;
  if (!(russian ? HABITS_RU : HABITS).some((pattern) => pattern.test(said))) return null;
  const all = [...(life.months ?? [])].filter(([month]) => month <= life.today.slice(0, 7)).sort(([a], [b]) => (a < b ? -1 : 1));
  const has = all.filter(([, view]) => view.photos || view.talk.length || view.steps.size || view.sleep.size);
  const last = has.at(-1)?.[0];
  if (!last) return null;
  const from = addMonths(`${last}-01`, -11).slice(0, 7);
  const year = has.filter(([month]) => month >= from && !careOf(life.mine, month));
  const daily = (kind: 'steps' | 'sleep') => year.flatMap(([, view]) => [...view[kind]]).filter(([day, n]) => n > 0 && day < life.today).map(([, n]) => n);
  const [steps, sleep] = [daily('steps'), daily('sleep')];
  const photos = year.reduce((sum, [, view]) => sum + view.photos, 0) / Math.max(1, year.length);
  const sum = (kind: 'talk' | 'music') => {
    const by = new Map<string, number>();
    for (const [, view] of year) for (const [name, n] of view[kind]) if (kind === 'music' || fine(name)) by.set(name, (by.get(name) ?? 0) + n);
    return [...by].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  };
  const [people, artist] = [sum('talk').slice(0, 3), sum('music')[0]];
  const recent = monthNumber(life.today) - monthNumber(last) <= 2;
  const start = recent ? (russian ? 'За последний год' : 'Over the last year') : russian ? upper(ru.during(monthNumber(year[0]?.[0] ?? last), monthNumber(last))) : `From ${monthTitle(year[0]?.[0] ?? last)} to ${monthTitle(last)}`;
  const parts = russian
    ? [steps.length >= DAYS ? `${whole(mean(steps), true)} ${ru.plural(Math.round(mean(steps)), 'шаг', 'шага', 'шагов')} в день` : '', sleep.length >= DAYS ? `${asleep(mean(sleep), true)} сна за ночь` : '', photos >= 1 ? `${whole(photos, true)} фото в месяц` : '']
    : [steps.length >= DAYS ? `walked ${whole(mean(steps), false)} steps a day` : '', sleep.length >= DAYS ? `slept ${asleep(mean(sleep), false)} a night` : '', photos >= 1 ? `took ${count(Math.round(photos), 'photo')} a month` : ''];
  const done = parts.filter(Boolean);
  const names = people.map(calls);
  if (!done.length && !names.length) return null;
  const lines = ownLines(tools, EVERY).slice(0, 3);
  const more = { lines, sure: true as const };
  if (russian) {
    const whom = names.length ? mostWithRu(names) : '';
    const heard = artist ? (!whom ? `Чаще всего слушаю ${artist}` : names.every(ru.declines) ? `, а слушаю чаще всего ${artist}` : `. Чаще всего слушаю ${artist}`) : '';
    return { ...answered(`${done.length ? `${start} в среднем ${ru.inWords(done)}. ` : ''}${whom || heard ? `${whom}${heard}.` : ''}`.trim()), ...more } as Reply;
  }
  const whom = names.length ? `wrote most with ${joined(names)}` : '';
  const heard = artist ? `listened most to ${artist}` : '';
  const both = [whom, heard].filter(Boolean).join(', and ');
  return { ...answered(done.length ? `${start} I ${joined(done)}.${both ? ` I ${both}.` : ''}` : `${start} I ${both}.`), ...more } as Reply;
}

type Sort = { days: number[]; en: string; one: string; ru: string; of: string; says: RegExp };
const SORTS: [RegExp, Sort][] = ([
  [/^(?:weekend|выходн)/u, [0, 6], 'weekends', 'weekend days', 'выходным', 'выходных', /(?<!\p{L})(?:weekends?|выходн\p{L}+)(?!\p{L})/iu],
  [/^(?:weekday|work|будн|рабоч)/u, [1, 2, 3, 4, 5], 'weekdays', 'weekdays', 'будням', 'будних дней', /(?<!\p{L})(?:weekdays?|будн\p{L}+)(?!\p{L})/iu],
  [/^(?:sun|воскр)/u, [0], 'Sundays', 'Sundays', 'воскресеньям', 'воскресений', /(?<!\p{L})(?:sundays?|воскресень\p{L}+)(?!\p{L})/iu],
  [/^(?:mon|понед)/u, [1], 'Mondays', 'Mondays', 'понедельникам', 'понедельников', /(?<!\p{L})(?:mondays?|понедельник\p{L}*)(?!\p{L})/iu],
  [/^(?:tue|вторн)/u, [2], 'Tuesdays', 'Tuesdays', 'вторникам', 'вторников', /(?<!\p{L})(?:tuesdays?|вторник\p{L}*)(?!\p{L})/iu],
  [/^(?:wed|сред)/u, [3], 'Wednesdays', 'Wednesdays', 'средам', 'сред', /(?<!\p{L})(?:wednesdays?|сред(?:а|у|ы|ам))(?!\p{L})/iu],
  [/^(?:thu|четв)/u, [4], 'Thursdays', 'Thursdays', 'четвергам', 'четвергов', /(?<!\p{L})(?:thursdays?|четверг\p{L}*)(?!\p{L})/iu],
  [/^(?:fri|пятн)/u, [5], 'Fridays', 'Fridays', 'пятницам', 'пятниц', /(?<!\p{L})(?:fridays?|пятниц\p{L}+)(?!\p{L})/iu],
  [/^(?:sat|субб)/u, [6], 'Saturdays', 'Saturdays', 'субботам', 'суббот', /(?<!\p{L})(?:saturdays?|суббот\p{L}+)(?!\p{L})/iu],
] as [RegExp, number[], string, string, string, string, RegExp][]).map(([asked, days, en, one, to, of, says]) => [asked, { days, en, one, ru: to, of, says }]);
const ON_DAYS = re(`${START}(?:what do i (?:(?:usually|normally|typically|mostly|always) )?do|what(?: are|'re) my|how do i (?:(?:usually|normally) )?spend(?: my)?) (?:on |at )?(?:my |the )?(?<day>weekends|weekdays|work(?:ing)? days|(?:sun|mon|tues|wednes|thurs|fri|satur)days|every (?:weekend|weekday|(?:sun|mon|tues|wednes|thurs|fri|satur)day))(?: (?:usually|like))?$`);
const ON_DAYS_RU = re(`${START}(?:что я (?:обычно )?делаю|как я (?:обычно )?провожу|чем я (?:обычно )?занимаюсь|как (?:обычно )?проходят(?: мои)?) (?:обычно )?(?:по |на |в )?(?<day>выходн\\p{L}+|будн\\p{L}+|воскресень\\p{L}+|понедельник\\p{L}*|вторник\\p{L}*|сред(?:ам|ы|у)|четверг\\p{L}*|пятниц\\p{L}+|суббот\\p{L}+)$`);

/** "What do I do on Sundays?", "What do I do on weekends?": my steps, messages and moods on those days beside the others. */
function onDays(said: string, tools: Tools): Reply | null {
  const { life, russian } = tools;
  const asked = (russian ? ON_DAYS_RU : ON_DAYS).exec(said)?.groups?.day.replace(/^every /u, '');
  const sort = asked && SORTS.find(([word]) => word.test(asked))?.[1];
  if (!sort) return null;
  const halves = (all: [string, number][]) => [true, false].map((on) => all.filter(([day]) => sort.days.includes(weekdayOf(day)) === on).map(([, n]) => n));
  const steps = halves([...(life.months?.values() ?? [])].flatMap((view) => [...view.steps]).filter(([day, n]) => n > 0 && day < life.today && !careOf(life.mine, day)));
  const wrote = halves(everyDay(life));
  const moods = [...(life.months?.values() ?? [])].flatMap((view) => view.moods).filter(([day]) => sort.days.includes(weekdayOf(day)) && !careOf(life.mine, day)).map(([, mood]) => moodNumber(mood)).filter((n): n is number => n !== null);
  const dec = (n: number) => { const text = n < 10 ? n.toFixed(1).replace(/\.0$/u, '') : String(Math.round(n)); return russian ? text.replace('.', ',') : text; };
  const enough = ([on, off]: number[][]) => on.length >= 8 && off.length >= 8;
  const stepsOf = (n: number) => (russian ? `${whole(n, true)} ${ru.plural(Math.round(n), 'шаг', 'шага', 'шагов')}` : count(Math.round(n), 'step'));
  const wroteOf = (n: number) => (russian ? `${dec(n)} ${n < 10 && !Number.isInteger(Number(n.toFixed(1))) ? 'сообщения' : ru.plural(Math.round(n), 'сообщение', 'сообщения', 'сообщений')}` : `${dec(n)} ${dec(n) === '1' ? 'message' : 'messages'}`);
  const parts = [
    ...(enough(steps) ? [{ en: `walk ${stepsOf(mean(steps[0]))}`, ru: stepsOf(mean(steps[0])), other: stepsOf(mean(steps[1])), differs: apart(steps[0], steps[1]) >= 3 }] : []),
    ...(enough(wrote) ? [{ en: `write ${wroteOf(mean(wrote[0]))}`, ru: wroteOf(mean(wrote[0])), other: wroteOf(mean(wrote[1])), differs: apart(wrote[0], wrote[1]) >= 3 }] : []),
  ];
  const lines = ownLines(tools, sort.says).slice(0, 3);
  const felt = moods.length >= 8 ? moods.filter((n) => n >= 4).length : null;
  if (!parts.length && felt === null) return lines.length ? { ...answered(russian ? `Вот мои слова про это.` : `This is what I wrote about my ${sort.en}.`), lines, from: 'mine' } as Reply : null;
  const others = parts.filter(({ differs }) => differs).map(({ other }) => other);
  if (russian) {
    const beside = !parts.length ? '' : others.length ? ` В остальные дни ${ru.inWords(others)}.` : ' В остальные дни почти столько же.';
    const mood = felt === null ? '' : ` Из ${ru.thousandsRu(moods.length)} отмеченных ${sort.of} хороших ${felt}.`;
    return { ...answered(`${parts.length ? `По ${sort.ru} в среднем ${ru.inWords(parts.map((part) => part.ru))}.${beside}` : ''}${mood}`.trim()), lines } as Reply;
  }
  const beside = !parts.length ? '' : others.length ? ` On the other days it’s ${joined(others)}.` : ' That is about the same as on the other days.';
  const mood = felt === null ? '' : ` Of the ${count(moods.length, 'day').replace(/ days?$/u, '')} ${sort.one} I marked, ${felt} were good.`;
  return { ...answered(`${parts.length ? `On ${sort.en} I ${joined(parts.map((part) => part.en))} on average.${beside}` : ''}${mood}`.trim()), lines } as Reply;
}

// ---------- the same time of every year ----------

const SEASONS: Record<string, number[]> = { spring: [2, 3, 4], summer: [5, 6, 7], autumn: [8, 9, 10], fall: [8, 9, 10], winter: [11, 0, 1], 'весной': [2, 3, 4], 'летом': [5, 6, 7], 'осенью': [8, 9, 10], 'зимой': [11, 0, 1] };
const EACH = re(`${START}what do i (?:(?:usually|normally|typically|always|mostly) )?do (?:every |each |(?:in|during|over|for) (?:the |my )?)(?<when>${MONTH_NAMES.join('|').toLowerCase()}|spring|summer|autumn|fall|winter)(?: (?:usually|every year|each year))?$`);
const EACH_RU = re(`${START}что я (?:(?:обычно|всегда|чаще всего) )*делаю (?:(?:обычно|каждый год) )?(?:в )?(?<when>${ru.IN_MONTHS.join('|')}|весной|летом|осенью|зимой)(?: (?:обычно|каждый год))?$`);
const EVERY_YEAR = re(`${START}what (?:do i (?:(?:usually|always) )?do|happens|comes back) (?:every|each) year$`);
const EVERY_YEAR_RU = re(`${START}что (?:я (?:(?:обычно|всегда) )?делаю|бывает|происходит|повторяется) (?:каждый год|из года в год)$`);

/** "What do I usually do in December?": home or away in every December here, and whom I write with then. */
function eachYear(said: string, tools: Tools): Reply | null {
  const { life, russian, fine, calls } = tools;
  if ((russian ? EVERY_YEAR_RU : EVERY_YEAR).test(said)) {
    const lines = ownLines(tools, /(?<!\p{L})(?:(?:every|each) (?:single )?year|кажд(?:ый|ого) год(?:а)?|из года в год)(?!\p{L})/iu).slice(0, 3);
    if (lines.length) return { ...answered(russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.'), from: 'mine', lines } as Reply;
    return { kind: 'unknown', why: russian ? 'По моим данным не видно, что повторяется каждый год.' : 'My data doesn’t show what comes back every year.', rest: [], sure: true, begin: russian ? 'Каждый год я ' : 'Every year I ' };
  }
  const when = (russian ? EACH_RU : EACH).exec(said)?.groups?.when;
  if (!when) return null;
  const at = (russian ? ru.IN_MONTHS : MONTH_NAMES.map((name) => name.toLowerCase())).indexOf(when);
  const within = at >= 0 ? [at] : SEASONS[when];
  const has = [...(life.months ?? [])].filter(([month, view]) => month < life.today.slice(0, 7) && within.includes(Number(month.slice(5)) - 1) && !careOf(life.mine, month) && (view.photos || view.talk.length || view.steps.size || view.notes.length));
  // a winter goes by the year it began in
  const yearOf = (month: string) => String(Number(month.slice(0, 4)) - (within[0] === 11 && within.length > 1 && Number(month.slice(5)) < 6 ? 1 : 0));
  const years = [...new Set(has.map(([month]) => yearOf(month)))];
  if (years.length < 2) return null;
  const trips = tripsOf(tools).filter(({ start }) => has.some(([month]) => month === start.slice(0, 7)));
  const away = new Set(trips.map(({ start }) => yearOf(start))).size;
  const by = new Map<string, typeof trips>();
  for (const trip of trips) by.set(trip.places[0], [...(by.get(trip.places[0]) ?? []), trip]);
  const where = [...by].sort((a, b) => b[1].length - a[1].length || (a[1].at(-1)!.start < b[1].at(-1)!.start ? 1 : -1)).slice(0, 4).map(([place, all]) => byYear(place, all, russian));
  const homes = [...new Set(has.map(([month]) => life.homes?.get(month)).filter((home): home is string => !!home))];
  const wrote = new Map<string, number>();
  for (const [, view] of has) for (const [name, n] of view.talk) if (fine(name)) wrote.set(name, (wrote.get(name) ?? 0) + n);
  const people = [...wrote].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name);
  const months = new Set(has.map(([month]) => month));
  const all = ownLines(tools, /\p{L}{3}/u).filter(({ day }) => months.has(day.slice(0, 7)));
  const heard = new Set<string>();
  const lines = [...all.filter(({ day }) => { const year = yearOf(day.slice(0, 7)); return !heard.has(year) && !!heard.add(year); }), ...all].filter((entry, i, every) => every.indexOf(entry) === i).slice(0, 3);
  if (russian) {
    const start = at >= 0 ? `В ${when}` : upper(when);
    const went = trips.length ? `${start} поездки были в ${away} ${ru.plural(away, 'году', 'годах', 'годах')} из ${years.length}: ${ru.inWords(where)}.` : `${start} за ${years.length} ${ru.plural(years.length, 'год', 'года', 'лет')} ни одной поездки${homes.length ? `, дом: ${ru.inWords(homes.slice(-2).map(ru.placeRu))}` : ''}.`;
    return { ...answered(`${went}${people.length ? ` ${mostWithRu(people.map(calls))}.` : ''}`), lines } as Reply;
  }
  const name = upper(when);
  const called = at >= 0 ? monthsNamed(name) : `${when}s`;
  const went = trips.length ? `I was on a trip in ${away} of the ${years.length} ${called} here: ${joined(where)}.` : `I took no trip in the ${years.length} ${called} here${homes.length ? `; home was ${joined(homes.slice(-2))}` : ''}.`;
  return { ...answered(`${went}${people.length ? ` I wrote most with ${joined(people.map(calls))}.` : ''}`), lines } as Reply;
}

// ---------- the whole of it ----------

const STORY = re(`${START}(?:what(?: is|'s)|tell me|show me|describe|summarize|sum up) (?:the story of my (?:whole )?life|(?:about )?my (?:whole |entire )?(?:life(?: story| so far)?|story))(?: (?:in (?:a few |one |two |three )?(?:words?|sentences?|lines?)|so far))?$`);
const STORY_RU = re(`${START}(?:расскажи|покажи|опиши|какова|какая)(?: мне)? (?:историю моей жизни|(?:про |о |об )?мо(?:ю|я|ей|и) (?:жизнь|жизни|историю|история))(?: (?:в|одним|двумя|тремя|несколькими) \\p{L}+(?: \\p{L}+)?)?$`);

/** "What is the story of my life?": from when to when it goes here, where I lived, my trips and my people, and the way to My story. */
function story(said: string, tools: Tools): Reply | null {
  const { life, russian, fine, calls } = tools;
  if (!(russian ? STORY_RU : STORY).test(said)) return null;
  const has = [...(life.months ?? [])].filter(([month, view]) => month <= life.today.slice(0, 7) && (view.photos || view.talk.length || view.notes.length || view.diary.length || view.trips.length)).map(([month]) => month).sort();
  if (has.length < 2) return null;
  const [first, last] = [has[0], has.at(-1)!];
  const homes: string[] = [];
  for (const [month, place] of [...(life.homes ?? [])].sort(([a], [b]) => (a < b ? -1 : 1))) if (!careOf(life.mine, month) && !homes.includes(place)) homes.push(place);
  const trips = tripsOf(tools).length;
  const people = (life.people as Person[]).filter(({ name, group, messages }) => !group && messages >= 20 && fine(name)).sort((a, b) => b.messages - a.messages).slice(0, 3).map(({ name }) => name);
  const lines = ownLines(tools, /\p{L}{3}/u).filter(({ kind }) => kind === 'my note').slice(0, 3);
  if (russian) {
    const lived = homes.length ? `Дома: ${ru.inWords(homes.slice(-4).map(ru.placeRu))}.` : '';
    const went = trips ? `Поездок: ${trips}.` : '';
    const wrote = people.length ? `${mostWithRu(people.map(calls))}.` : '';
    return { ...answered([`Моя история здесь идёт с ${ru.OF_MONTHS[Number(first.slice(5)) - 1]} ${first.slice(0, 4)} по ${ru.MONTHS[Number(last.slice(5)) - 1]} ${last.slice(0, 4)}.`, lived, went, wrote].filter(Boolean).join(' ')), lines, open: 'story' } as Reply;
  }
  const did = [homes.length ? `lived in ${joined(homes.slice(-4))}` : '', trips ? `went on ${count(trips, 'trip')}` : '', people.length ? `wrote most with ${joined(people.map(calls))}` : ''].filter(Boolean);
  return { ...answered(`My story here goes from ${monthTitle(first)} to ${monthTitle(last)}.${did.length ? ` I ${did.length > 1 ? `${did.slice(0, -1).join(', ')} and ${did.at(-1)}` : did[0]}.` : ''}`), lines, open: 'story' } as Reply;
}

const CHILDHOOD = re(`${START}(?:(?:tell me|show me)(?: (?:something|more))?(?: about)?|what (?:was|is|do i (?:know about|remember (?:about|from|of)))|how was|describe) my childhood(?: like)?$`);
const CHILDHOOD_RU = re(`${START}(?:(?:расскажи|покажи)(?: мне)?|каким было|как прошло|что я (?:помню|знаю)|опиши)(?: (?:про|о|об|из))? мо(?:е|ем|его) детств(?:о|е|а)$`);
const GROWN = 13;

function childhood(said: string, tools: Tools): Reply | null {
  const { life, russian } = tools;
  if (!(russian ? CHILDHOOD_RU : CHILDHOOD).test(said)) return null;
  const born = Number(myBirthYear(life) ?? NaN);
  const told = ownLines(tools, /(?<!\p{L})(?:my childhood|when i was (?:a (?:kid|child|little girl|little boy)|little|small)|as a (?:kid|child),? i|i grew up|мо(?:ё|е|его|ём|ем) детств\p{L}+|в детстве|когда я был[аи]? (?:маленьк\p{L}+|ребёнк\p{L}+|ребенк\p{L}+))(?!\p{L})/iu);
  const then = born ? life.found.filter(({ kind, day }) => OWN.has(kind) && day.length === 10 && Number(day.slice(0, 4)) < born + GROWN && !careOf(life.mine, day)) : [];
  const lines = [...told, ...then.filter((entry) => !told.includes(entry))].slice(0, 3);
  if (lines.length) return { ...answered(russian ? 'Вот что здесь есть о моём детстве.' : 'This is what I have here about my childhood.'), from: 'mine', lines } as Reply;
  const first = [...(life.months?.keys() ?? [])].sort()[0];
  if (!first) return null;
  const age = born ? Number(first.slice(0, 4)) - born : null;
  const why = russian
    ? `Мои данные здесь начинаются с ${ru.OF_MONTHS[Number(first.slice(5)) - 1]} ${first.slice(0, 4)}${age && age > GROWN ? `, тогда мне было около ${age}` : ''}. О детстве здесь пока ничего нет.`
    : `My data here starts in ${monthTitle(first)}${age && age > GROWN ? `, when I was about ${age}` : ''}. Nothing is from my childhood yet.`;
  return { kind: 'unknown', why, rest: [], sure: true, begin: russian ? 'В детстве ' : 'When I was little, ' };
}

/** The answer to what my days are usually like, or null when it asks something else. */
export function aboutUsual(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const said = plainAsked(question);
  const tools = toolsOf(life, marks, russian);
  return happyOn(said, life, russian) ?? writeOn(said, life, russian) ?? theHour(said, life, russian) ?? daysAway(said, life, russian) ?? longest(said, life, marks, russian)
    ?? usualDay(said, tools) ?? onDays(said, tools) ?? eachYear(said, tools) ?? story(said, tools) ?? childhood(said, tools);
}
