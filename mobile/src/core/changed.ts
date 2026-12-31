// "What changed this year?", "Compare 2024 and 2025", «Что изменилось в этом году?»: one year beside another, told by what
// my days were like: where I lived, my trips, whom I wrote with, my steps, my sleep, my moods and my photos. The search only
// counts how many records each year has ("2 notes and 658 messages"), which says how much I kept, not what was different.
//
// Only what both years know is compared: the same months of each, a chat only when my messages go far enough back and
// far enough ahead, and a difference that chance could make is said to be about the same. A month I handle with care is
// left out of both years, and people who have died or whom I keep out of Today aren't brought up. Phone only.

import { outOfTouch, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { count, joined, MONTH_NAMES, monthTitle, thousands } from './dates.ts';
import { type LeadLife, type Reply } from './lead.ts';
import type { Life } from './life.ts';
import { addUp } from './moods.ts';
import { shortName } from './person.ts';
import { casefold, squash } from './text.ts';
import { apart, mean, timeSlept, upper } from './theday.ts';
import { turnsOf } from './turns.ts';
import * as ru from './words.ts';

const TIME = "(?:my |the )?(?:19|20)\\d\\d|the year before last|(?:this|that|last|past|previous|the last|the past|the previous|my) year";
const TIME_RU = '(?:19|20)\\d\\d(?:-?(?:й|го|м|ым|ом))?(?: год(?:а|у|ом)?)?|(?:позапрошл|прошл|эт|мо)(?:ый|ого|ым|ом|ому|от|им|ем|й|его|ему) год(?:а|у|ом)?|(?:последний )?год(?:а)?';
const START = '^(?:(?:so|and|but|well|ok|okay|hey|tell me|show me|а|и|ну|скажи|расскажи|покажи) )*';
const WHEN = "(?: (?:in|since|from|over|during|for|between|and|to|than|compared (?:to|with)|in comparison (?:to|with)|vs|versus|so far|after|within) ?(?:§)?| §)*$";
const WHEN_RU = '(?: (?:в|во|с|со|за|по сравнению с|в сравнении с|между|и|из|от|до|после|по|к) ?(?:§)?| §)*$';
const ME = "(?: (?:in|about|with|for) (?:my life|me|us|my world))?";
const CHANGED = [
  `${START}what(?: is| was| has| have| had|'s|'ve)? (?:all |really |even )*(?:been )?(?:changed|changing|different)${ME}${WHEN}`,
  `${START}what(?: is| was|'s) new${ME}${WHEN.replace('*$', '+$')}`,
  `${START}(?:what|which) changes (?:did i|have i|has my life|did my life) (?:have|had|see|seen|make|made|go through|gone through)${WHEN}`,
  `${START}(?:how|in what ways?)(?: much)? (?:has|have|did|had) (?:my life|i|things|everything|§) chang(?:ed?|es)(?: (?:me|my life|things|for me))?${WHEN}`,
  `${START}(?:how|in what ways?|what) (?:was|is|were|made) § (?:so |any |much )*different${ME}${WHEN}`,
  `${START}(?:is|was|were|did|does) § (?:any |much |very |so |really )*(?:different|differ)${WHEN}`,
  `${START}(?:can you |could you |please )*compare § (?:with|to|and|against|vs|versus) §$`,
  `${START}how (?:did|does|do) § (?:compare|differ|stack up)(?: (?:with|to|against|from|and) §)?$`,
  `${START}§ (?:vs|versus|compared (?:to|with)|against) §$`,
  `${START}что (?:(?:же|у меня|в моей жизни|в жизни|во мне|со мной|нового) )*(?:изменилось|поменялось|стало (?:другим|иначе|по-другому))(?: (?:у меня|в моей жизни|в жизни|во мне|для меня))*${WHEN_RU}`,
  `${START}(?:как|чем|насколько) (?:моя жизнь |я |всё |все )?(?:изменил(?:ась|ся|ось)|поменял(?:ась|ся|ось))(?: (?:моя жизнь|я|всё|все))?${WHEN_RU}`,
  `${START}чем § отлича(?:ется|лся) от §$`,
  `${START}(?:сравни(?:ть)?|сравните) § (?:и|с|со) §$`,
].map((pattern) => new RegExp(pattern, 'u'));
/** The year named is where it starts: "since 2021", "compared with 2019", «с 2021 года». */
const FROM_THEN = /(?:since|from|after|than|compared (?:to|with)|in comparison (?:to|with)|vs|versus|(?<![а-яё])(?:с|со|после|по сравнению с|в сравнении с)) §$/u;
/** The twelve months up to today: "over the last year", «за год». */
const OVER = /(?:over|during|for|within|(?<![а-яё])за) §$/u;

const LEAST_MONTHS = 3; // the same months of both years, or there is nothing to put side by side
const WHOLE_FROM = '12-20'; // from here on a year counts as whole
const DAYS = 10; // a month counts for steps and sleep with this many days
const TALKED = 40; // messages: fewer than this in both years say nothing about us
const CHANCE = 2; // standard errors: closer than this could be chance
const SURE = 2.5; // the same for moods, which come in runs of days
const CLOSE = 0.03; // of my steps
const MINUTES = 8; // of a night

type Years = { a: number; b: number; begun: boolean };

/** The two years a question puts side by side, the earlier one first, or null when it asks something else. */
export function yearsBeside(question: string, today: string): Years | null {
  const said = squash(casefold(question).replace(/(?<=от |с )прошл(ого|ым)(?=[\s?.!]*$)/u, 'прошл$1 год').replace(/[’‘`]/g, "'").replace(/[?!.,"“”«»;:]/g, ' ').replace(/ё/g, 'е')).trim();
  const now = Number(today.slice(0, 4));
  const times: number[] = [];
  const latest: boolean[] = [];
  const bare = squash(said.replace(new RegExp(`(?<![\\p{L}\\d])(?:${TIME_RU}|${TIME})(?![\\p{L}\\d])`, 'gu'), (time) => {
    const year = /(?:19|20)\d\d/u.exec(time)?.[0];
    const twelve = /^the (?:last|past) /u.test(time); // "in the last year": the twelve months up to today
    times.push(year ? Number(year) : /^(?:the year before last|позапрошл)/u.test(time) ? now - 2 : !twelve && /last|past|previous|^прошл/u.test(time) ? now - 1 : now);
    latest.push(/last|past|^(?:последний )?год/u.test(time));
    return ' § ';
  })).trim();
  if (!CHANGED.some((pattern) => pattern.test(bare))) return null;
  const years = [...new Set(times)].sort((x, y) => x - y);
  if (years.length > 2 || years.some((year) => year > now)) return null;
  const [first, second] = years;
  const year = first !== undefined && first < now && !(OVER.test(bare) && latest[0]) ? first : null;
  const [a, b] = second !== undefined ? [first, second] : year === null ? [now - 1, now] : FROM_THEN.test(bare) ? [year, now] : [year - 1, year];
  // three months of a year aren't a year yet
  return b === now && today.slice(5, 7) <= '03' ? { a: Math.min(a, now - 2), b: now - 1, begun: true } : { a, b, begun: false };
}

const key = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;
const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);

/** What was different between two years, in a few sentences of numbers and names. Null when the question asks something
 * else, or when the years have nothing in common to compare. */
export function whatChanged(question: string, life: LeadLife, marks: Marks): Reply | null {
  const years = life.months ? yearsBeside(question, life.today) : null;
  if (!years) return null;
  const russian = ru.isCyrillic(question);
  const { a, b, begun } = years;
  const now = life.today.slice(0, 4);
  // the months of this year that are over, or all twelve
  const last = String(b) === now && life.today.slice(5) < WHOLE_FROM ? Number(life.today.slice(5, 7)) - 1 : 12;
  const open = Array.from({ length: last }, (_, i) => i + 1).filter((m) => !careOf(life.mine, key(a, m)) && !careOf(life.mine, key(b, m)));
  const month = (year: number, m: number) => life.months?.get(key(year, m));
  if (open.length < LEAST_MONTHS) return null;
  const was = (n: string) => (russian ? `вместо ${n}` : `instead of ${n}`);

  const mine: string[] = []; // what I did: the ends of one sentence that starts with "I"
  const same: string[] = [];
  let journeys = '';

  // home
  const homeAt = (year: number) => [...open].reverse().map((m) => life.homes?.get(key(year, m))).find(Boolean);
  const [before, after] = [homeAt(a), homeAt(b)];
  if (before && after && before !== after) {
    const since = [...(life.homes ?? [])].filter(([at]) => at > key(a, 0) && at <= key(b, 12)).sort(([x], [y]) => (x < y ? 1 : -1));
    const left = since.findIndex(([, home]) => home !== after);
    const moved = left > 0 ? since[left - 1][0] : null;
    mine.push(russian ? `новый дом: ${ru.placeRu(after)}, раньше ${ru.placeRu(before)}` : `moved from ${before} to ${after}${moved && !careOf(life.mine, moved) ? ` in ${monthTitle(moved)}` : ''}`);
  }

  // trips, when both years know where I was
  const places = (year: number) => open.filter((m) => month(year, m)?.places.length || month(year, m)?.visited.length).length;
  if (places(a) >= 3 && places(b) >= 3) {
    const [then, trips] = [a, b].map((year) => open.flatMap((m) => month(year, m)?.trips ?? []));
    const to = (all: typeof trips) => [...new Set(all.flatMap((trip) => trip.places.slice(0, 2)))];
    const few = then.length <= 2 && trips.length <= 2;
    const went = (all: typeof trips) => (russian ? (!all.length ? 'ни одной' : few ? ru.inWords(to(all).map(ru.placeRu)) : String(all.length)) : !all.length ? 'on no trip' : few ? `to ${joined(to(all))}` : `on ${count(all.length, 'trip')}`);
    if (then.length + trips.length && went(then) !== went(trips)) {
      const [x, y] = [`${went(trips)} in ${b}`, `${went(then)} in ${a}`];
      journeys = russian ? `Поездки${last < 12 ? ` с января по ${ru.MONTHS[last - 1]}` : ''}: в ${b} году ${went(trips)}, в ${a} году ${went(then)}.` : `I went ${trips.length ? `${x}, and ${y}` : `${y}, and ${x}`}.`;
    }
  }

  // steps and sleep, over the months both years have
  for (const kind of ['steps', 'sleep'] as const) {
    const days = (year: number, m: number) => [...(month(year, m)?.[kind] ?? [])].filter(([day, n]) => n > 0 && !(kind === 'steps' && day === life.today)).map(([, n]) => n);
    const both = open.filter((m) => days(a, m).length >= DAYS && days(b, m).length >= DAYS);
    if (both.length < LEAST_MONTHS) continue;
    const [then, these] = [a, b].map((year) => both.flatMap((m) => days(year, m)));
    const [x, y] = [mean(then), mean(these)];
    // the days of a month are much alike, so the same month of both years has to say it too, and not only all days together
    const moved = both.map((m) => mean(days(b, m)) - mean(days(a, m)));
    const changed = Math.abs(x - y) >= (kind === 'steps' ? CLOSE * x : MINUTES) && apart(then, these) >= CHANCE && apart(moved, moved.map(() => 0)) >= CHANCE;
    if (kind === 'steps') {
      if (changed) mine.push(russian ? `${ru.thousandsRu(y)} ${ru.plural(y, 'шаг', 'шага', 'шагов')} в день ${was(ru.thousandsRu(x))}` : `walked ${count(y, 'step')} a day ${was(thousands(x))}`);
      else same.push(russian ? `шаги (${ru.thousandsRu(y)} в день)` : `my steps (${thousands(y)} a day)`);
    } else if (changed) mine.push(russian ? `${timeSlept(y, true)} сна за ночь ${was(timeSlept(x, true))}` : `slept ${timeSlept(y, false)} a night ${was(timeSlept(x, false))}`);
    else same.push(russian ? `сон (${timeSlept(y, true)} за ночь)` : `my sleep (${timeSlept(y, false)} a night)`);
  }

  // photos: a year without any may be one I never added
  const [shot, shots] = [a, b].map((year) => sum(open.map((m) => month(year, m)?.photos ?? 0)));
  if (shot && shots && Math.abs(shot - shots) >= 100 && Math.max(shot, shots) >= 1.5 * Math.min(shot, shots)) {
    mine.push(russian ? `${ru.thousandsRu(shots)} фото ${was(ru.thousandsRu(shot))}` : `took ${count(shots, 'photo')} ${was(thousands(shot))}`);
  }

  // whom I wrote with, more or less than then: only over months that my messages with them cover in both years
  const end = life.people.reduce((day, person) => (person.last > day ? person.last : day), '');
  const talked = life.people.filter(({ name, group }) => !group && !name.startsWith('an unknown ') && !outOfTouch(marks, name)).flatMap(({ name }) => {
    const [from, until] = [life.chatsFrom?.(name) ?? '', life.ends?.get(name) ?? end];
    const known = open.filter((m) => (!from || key(a, m) >= from.slice(0, 7)) && (key(b, m) < until.slice(0, 7) || (key(b, m) === until.slice(0, 7) && (until.slice(8) >= '25' || m === last))));
    if (known.length < Math.min(open.length, 6) || (known[0] ?? 0) !== open[0] || life.cut?.(name)) return [];
    const [then, these] = [a, b].map((year) => sum(known.map((m) => month(year, m)?.talk.find(([who]) => who === name)?.[1] ?? 0)));
    const more = Math.max(then, these) >= TALKED && Math.max(then, these) >= 1.5 * Math.min(then, these);
    return more ? [{ name, then, these, upTo: known.length < open.length ? known[known.length - 1] : 0 }] : [];
  }).sort((x, y) => Math.abs(y.these - y.then) - Math.abs(x.these - x.then));
  const pick = [talked[0], talked.find((one) => one !== talked[0] && Math.sign(one.these - one.then) !== Math.sign(talked[0].these - talked[0].then)) ?? talked[1]].filter(Boolean);
  const calls = (name: string) => shortName({ name, group: false }, life.people as Life['people']);
  // how far their chats go is said once when it is the same month
  const upTo = pick.every((one) => one.upTo === pick[0].upTo) ? (pick[0]?.upTo ?? 0) : 0;
  const by = (m: number) => (!m ? '' : russian ? ` по ${ru.MONTHS[m - 1]}` : ` by the end of ${MONTH_NAMES[m - 1]}`);
  const people = !pick.length ? '' : russian
    ? `в переписке${by(upTo)}: ${pick.map((one) => `${ru.personRu(calls(one.name))} ${one.these ? `${ru.thousandsRu(one.these)} ${ru.plural(one.these, 'сообщение', 'сообщения', 'сообщений')}` : 'ни одного сообщения'}${upTo ? '' : by(one.upTo)} ${one.then ? was(ru.thousandsRu(one.then)) : `(в ${a} году ни одного)`}`).join(', ')}.`
    : `${upTo ? `${by(upTo).trim()} ` : ''}${pick.map((one, i) => `${calls(one.name)} and I ${i ? '' : 'wrote '}${one.these ? (i ? thousands(one.these) : count(one.these, 'message')) : i ? 'none' : 'no messages'}${upTo ? '' : by(one.upTo)} ${was(one.then ? thousands(one.then) : 'none')}`).join(', ')}.`;

  // moods, in days I marked
  const [felt, feel] = [a, b].map((year) => addUp(open.flatMap((m) => (month(year, m)?.moods ?? []).map(([, mood]) => mood))));
  let mood = '';
  if (felt.good !== null && feel.good !== null && Math.min(felt.days, feel.days) >= 20) {
    const [p, q] = [felt.good / felt.days, feel.good / feel.days];
    const all = (felt.good + feel.good) / (felt.days + feel.days);
    const sure = Math.abs(p - q) / Math.sqrt(all * (1 - all) * (1 / felt.days + 1 / feel.days) || 1e-9);
    if (sure >= SURE) {
      mood = russian ? `Хорошее или очень хорошее настроение: ${feel.good} из ${feel.days} отмеченных дней, в ${a} году ${felt.good} из ${felt.days}.`
        : `${feel.good} of the ${thousands(feel.days)} days I marked were good or very good, ${felt.good} of ${thousands(felt.days)} in ${a}.`;
    } else same.push(russian ? 'настроение' : 'my moods');
  }

  const turns = turnsOf(a + 1, b, life, marks, question);
  if (!mine.length && !people && !mood && !journeys && !same.length && !turns) return null;
  const part = last < 12;
  const until = part ? (russian ? `${upper(ru.during(b * 12, b * 12 + last - 1))}` : `From January to ${monthTitle(key(b, last))}`) : '';
  const beside = russian ? (part ? `${until} по сравнению с теми же месяцами ${a} года` : `По сравнению с ${a} годом`) : part ? `${until}, compared with the same months of ${a}` : `Compared with ${a}`;
  // what has "instead of" in it starts with the year it is held against; the other sentences name both years themselves
  const against = [mine.length ? (russian ? `${mine.join('; ')}.` : `I ${joined(mine)}.`) : '', people].filter(Boolean);
  const said = [
    ...against.map((text, i) => (i ? upper(text) : `${beside}${russian && text !== people ? ': ' : ', '}${text}`)),
    !journeys || !part || russian ? journeys : `${against.length ? 'In those months' : `From January to ${MONTH_NAMES[last - 1]}`} ${journeys}`,
    mood,
  ].filter(Boolean);
  const alike = !same.length ? '' : russian ? `Примерно так же: ${same.join(', ')}.` : `About the same: ${joined(same)}.`;
  if (!said.length && !turns) said.push(russian ? `${beside} мало что изменилось.` : `${beside}, not much changed that shows here.`);
  const say = [begun && (russian ? `${now} год только начался, поэтому здесь ${b}.` : `${now} has only begun, so this is about ${b}.`), turns?.say, ...said, alike].filter(Boolean).join(' ');
  return { kind: 'answer', say, from: 'counted', lines: turns?.lines ?? [], rest: [], sure: true, see: String(b) };
}
