// "Will I stay at my job?", "Will I go to Porto?", «Уволюсь ли я?», «Поеду ли я в Порту?». Nobody can know, so it says what there is:
// what I wrote down for later, how long I've been at this job and stayed at the ones before, whether I've been to that place, whether
// it keeps coming up in what I look up, and how often I travel. No chances are counted from it: a few jobs are too few for that.
//
// After a job I lost it says nothing of the ones before, and "Will I be fired?" gets no count at all. What I handle with care stays
// closed. "Will I move?" and the other questions with a page of their own are in willit.ts.
//
// In English and Russian. Phone-only.

import { bare, jobs, placeAsked, tidy, trips, wrote } from './again.ts';
import { words, type Entry } from './ask.ts';
import { careWithin, inCare } from './chapters.ts';
import { addDays, joined, monthTitle, when } from './dates.ts';
import { longDate } from './day.ts';
import { ahead, tripsBefore } from './future.ts';
import { namesIt } from './jobday.ts';
import type { LeadLife, Reply } from './lead.ts';
import { namesOfMine } from './townwords.ts';
import { full, howLong } from './since.ts';
import { keepsComing } from './willit.ts';
import { jobLasted } from './myjobs.ts';
import { jobsOf } from './workedat.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const EVER = '(?:(?:ever|really|actually|probably|finally|still|just|also|be able to) )*';
const WILL = `(?:(?:when|how long|how much longer|and|so|do you think) )*(?:will|am|are|shall) (?:i|we) ${EVER}(?:going to |gonna )?${EVER}`;
const N = '(?:an?|one|two|three|four|five|six|ten|\\d+|a few|a couple of|many)';
const TIME = `(?: (?:this year|next year|soon|one day|some day|someday|again|at all|ever|now|(?:in|for|within) ${N} (?:more )?(?:months?|years?)(?: from now)?|${N} years? from now|another year|for (?:long|good|ever|years|much longer|another year|the whole year|the rest of my life)|(?:in|this|next|by|until|till) (?:the )?(?:next |coming )?(?:month|year|spring|summer|fall|autumn|winter|january|february|march|april|may|june|july|august|september|october|november|december)(?: 20\\d\\d)?|(?:in|by|until|till|before) 20\\d\\d|by the end of (?:the|this|next) year|until (?:i retire|retirement)|all year))*`;
const SAME = '(?:(?:my|this|the|that) )(?:(?:current|same|present|new) )?(?:job|work|company|position|role|workplace|office|firm|place of work)';
/** The question names the company: checked against where I work. Two names, since the phone's engine takes a group name once only. */
const AT = '(?<at>.+?)';
const FROM = '(?<from>.+?)';
const JOB = [
  re(
    `${WILL}(?:(?:stay|remain|keep working|continue working|continue to work|continue|work|be working|be employed|last|be) (?:at |in |with |for )(?:${SAME}|${AT})|(?:keep|have|hold on to|hold) ${SAME}` +
      `|(?:leave|quit|resign from|change|switch|get out of|walk away from) (?:${SAME}|jobs?|companies|${FROM})|quit|resign|(?:get|find|have|start|land|be looking for|look for|take) (?:an?|another) (?:(?:new|different|better|other) )*(?:job|position|role))${TIME}`,
  ),
  re(
    '(?:(?:когда|как долго|сколько(?: еще)?|долго ли) )?(?:я )?(?:(?:еще|скоро|когда-нибудь|все-таки|вообще) )*(?:(?:останусь|задержусь|удержусь|проработаю|буду(?: ли)?(?: я)?(?: еще)? работать)(?: ли)?(?: я)?(?: (?:еще|долго|и дальше|по-прежнему))* (?:на|в) (?:(?:(?:этой|той|своей|моей|той же|этой же|нынешней|текущей|прежней) )*(?:работе|компании|должности|фирме)|(?<at>.+?))' +
      '|(?:уволюсь|уйду с (?:этой |своей )?работы)(?: ли)?(?: я)?(?: (?:с (?:этой |своей )?работы|отсюда))?|(?:сменю|поменяю|найду|получу|буду(?: ли)?(?: я)? (?:менять|искать))(?: ли)?(?: я)? (?:(?:новую|другую|свою|эту) )*работу)' +
      '(?: (?:в этом году|в следующем году|скоро|когда-нибудь|через (?:\\p{L}+ )?(?:год|года|лет)|до конца года|в 20\\d\\d(?: году)?))*',
  ),
];
/** What a line of mine for later says of a job that ends or begins. */
const JOB_AHEAD = /\b(?:last|first) day (?:at|of|in|with) (?!school|class|college|university)|\b(?:my|the) last day\b|\bnew job\b|\b(?:start|starting|begin|join|joining) (?:at|work|my new|the new)\b|\b(?:quit|quitting|resign|resigning)\b|\bgive (?:my )?notice\b|\bleave (?:my|the) job\b|(?<!\p{L})(?:последний день на работе|первый день на (?:новой )?работе|первый рабочий день|последний рабочий день|новая работа|увол\p{L}+|выхожу на (?:новую )?работу)/iu;

const GOING = `(?:(?:go|be going|travel|fly|drive|get|make it|return|come|be|end up|take (?:a|another) (?:trip|vacation))(?: back| away| over| out)?(?: (?:on|for) (?:a|another|my) (?:trip|vacation|holiday|visit))? (?:to|in)|going(?: back)? to|visit|see)`;
const PLACE = [
  re(`${WILL}${GOING} (?<place>.+?)(?: again| once more| another time| one more time)?(?: with .+?)?${TIME}`),
  re('(?:(?:когда|скоро ли) )?(?:(?:я|мы) )?(?:(?:еще|снова|опять|когда-нибудь|все-таки|скоро|вообще) )*(?:поед(?:у|ем)|полечу|полетим|съез(?:жу|дим)|вернусь|вернемся|попаду|попадем|доберусь|доберемся|побываю|побываем|буду|будем|увижу|увидим|посещу|посетим)(?: ли)?(?: (?:я|мы))?(?: (?:еще|снова|опять|когда-нибудь|все-таки|скоро|вообще|раз|еще раз))* (?:(?:во?|на) )?(?<place>.+?)(?: (?:еще|снова|опять|еще раз|когда-нибудь))?(?: (?:с|со) .+?)?(?: (?:в этом году|в следующем году|скоро|этим летом|этой зимой|этой весной|этой осенью|в 20\\d\\d(?: году)?))*'),
];

const NOBODY = ['Nobody can know that yet.', 'Этого пока никто не знает.'];

/** A plan of mine as the answer: "It is planned for Wednesday, March 3, 2027: “Moving to Porto”." */
export function stillPlanned(plan: Entry, today: string, russian: boolean): Extract<Reply, { kind: 'answer' }> {
  const text = plan.text.replace(/[.…]+$/u, '');
  const day = plan.day === today ? (russian ? 'сегодня' : 'today') : russian ? (plan.day.length === 10 ? ru.dayLabel(plan.day) : ru.date(when(plan.day))) : plan.day.length === 10 ? longDate(plan.day) : plan.day.length === 7 ? monthTitle(plan.day) : plan.day;
  return { kind: 'answer', say: russian ? `Это запланировано на ${day}: «${text}».` : `It is planned for ${day}: “${text}”.`, from: 'mine', lines: [], rest: [], sure: true, open: 'ahead' };
}

// ---------- my job ----------

/** «в Lumen Studio» says nothing wrong of a name in Latin letters; one in Russian stands in quotation marks, uninflected. */
const atRu = (name: string) => (ru.isCyrillic(name) ? `в «${name.replace(/[«»]/gu, '')}»` : `в ${name}`);

function aboutMyJob(q: string, life: LeadLife, russian: boolean): Reply | null {
  const asked = JOB[+russian].exec(q);
  if (!asked) return null;
  const news = life.me?.news?.work;
  if (news && news.at === null) return null; // it is lost, or I left it: there is nothing to stay at
  const past = life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.day <= life.today);
  const all = jobsOf(past);
  const last = all.findLast(({ until }) => until === null);
  // a job I wrote about that LinkedIn doesn't have yet
  const now = news?.at ? { at: news.at, day: news.day } : last ? { at: last.at, day: (jobs(life).find(({ at }) => at === last.at)?.day ?? last.line.day) } : null;
  if (!now || inCare(life.mine, now.day)) return null;
  const named = asked.groups?.at ?? asked.groups?.from;
  if (named && !namesIt(named, now.at)) return null; // "Will I stay at home?", "Will I leave Leo?"
  const plan = ahead(life).find(({ text }) => JOB_AHEAD.test(text));
  if (plan) return stillPlanned(plan, life.today, russian);
  const before = all.filter((job) => job !== last && job.until !== null && job.line.day.length >= 7 && !careWithin(life.mine, job.line.day, job.left as string))
    .reverse().slice(0, 3).map(({ at, line, left }) => ({ at, long: jobLasted(line.day.slice(0, 7), left as string, russian) }));
  // known only by its year: no months to count
  const long = now.day.length < 7 ? null : howLong(now.day, life.today, null, russian);
  const begun = now.day.slice(0, 7) === life.today.slice(0, 7);
  const say = russian
    ? [NOBODY[1], begun || !long ? `Работа ${atRu(now.at)} началась ${now.day.length === 4 ? `в ${now.day} году` : `${now.day.length === 10 ? full(now.day, true) : ru.during(...one(now.day))}`}.` : `Я работаю ${atRu(now.at)} ${long}, с ${full(now.day, true, true)}.`,
        before.length ? `До этого: ${before.map(({ at, long: was }) => `${atRu(at)} ${was}`).join(', ')}.` : '']
    : [NOBODY[0], begun || !long ? `I started at ${now.at} ${now.day.length === 10 ? 'on' : 'in'} ${full(now.day, false)}.` : `I’ve been at ${now.at} for ${long}, since ${full(now.day, false)}.`,
        before.length ? `Before that I stayed ${joined(before.map(({ at, long: was }) => `${was} at ${at}`))}.` : ''];
  const list = last?.line.list;
  return { kind: 'answer', say: say.filter(Boolean).join(' '), from: news?.at ? 'mine' : list ? 'data' : 'work', lines: [], rest: [], sure: true, apart: true };
}
const one = (day: string): [number, number] => { const n = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1; return [n, n]; };

// ---------- a place ----------

const COUNTRY: Record<string, string> = { us: 'USA', 'u.s': 'USA', states: 'USA', 'united states': 'USA', uk: 'UK', 'u.k': 'UK' };
const TIMES = ['', 'once', 'twice', 'three times', 'four times', 'five times'];

/** The place a question asks about and nothing else: "Porto", «Порту», a town of mine, a town a search would find. */
function placeIn(typed: string, question: string, life: LeadLife): { name: string; is: (place: string) => boolean; named: (text: string) => boolean } | null {
  const short = typed.replace(/^the /u, '');
  const text = Object.hasOwn(COUNTRY, short) ? COUNTRY[short] : typed;
  if (namesOfMine(life.people).has(text)) return null; // "Will I see Victoria again?"
  const asked = placeAsked(text);
  if (asked.known.length) {
    // "nice places" and "new york pizza" are no place
    if (asked.known.length > 1 || words(bare(text)).some((word) => !asked.stems.has(word) && word !== 'the')) return null;
    const [name] = asked.known;
    return { name, is: asked.is, named: (line) => placeAsked(line).known.includes(name) };
  }
  const mine = trips(life).flatMap(({ places, country }) => [...places, country]).find((place) => place && asked.is(place));
  // a town nobody here has written of needs its capital letter: "the gym" and "bed" are towns somewhere too
  const at = question.toLowerCase().indexOf(text);
  const capital = at >= 0 && /^\p{Lu}/u.test(question.slice(at));
  const name = mine ?? (capital ? life.pages?.town(text) : null) ?? null;
  return name ? { name, is: (place) => place === name || asked.is(place), named: (line) => line.toLowerCase().includes(name.toLowerCase()) } : null;
}

/** "Will I go to Porto?", or null when it asks about no place. */
export function aboutGoingThere(question: string, life: LeadLife): Extract<Reply, { kind: 'answer' }> | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(q);
  const typed = PLACE[+russian].exec(q)?.groups?.place;
  const place = typed ? placeIn(typed, question, life) : null;
  if (!place) return null;
  const { name, is, named } = place;
  const said = russian ? ru.placeRu(name) : name;
  const plan = ahead(life).find((entry) => (wrote(entry) || entry.kind === 'calendar') && named(entry.text));
  if (plan) return stillPlanned(plan, life.today, russian);
  const home = [...(life.homes ?? [])].filter(([month]) => month <= life.today.slice(0, 7)).sort(([a], [b]) => (a < b ? -1 : 1));
  if (home.length && is(home[home.length - 1][1])) return { kind: 'answer', say: russian ? `${said} сейчас мой дом.` : `${name} is my home now.`, from: 'data', lines: [], rest: [], sure: true };
  const there = trips(life).filter(({ places, country }) => places.some(is) || is(country));
  const open = there.filter(({ start, end }) => !careWithin(life.mine, start, end));
  const lived = home.filter(([, town]) => is(town)).pop()?.[0];
  const months = [...new Set(open.map(({ start }) => start.slice(0, 7)))].reverse(); // the first one first
  const latest = months[months.length - 1];
  const visits = open.length
    ? russian ? `${open.length === 1 ? 'Поездка туда была' : `Поездки туда были ${open.length} ${ru.plural(open.length, 'раз', 'раза', 'раз')}`}: ${months.length <= 3 ? ru.inWords(months.map((month) => ru.monthLabel(one(month)[0]))) : `последняя, ${ru.monthLabel(one(latest)[0])}`}.`
      : `I’ve been there ${TIMES[open.length] ?? `${open.length} times`}, ${months.length <= 3 ? `in ${joined(months.map(monthTitle))}` : `last in ${monthTitle(latest)}`}.`
    : lived ? (inCare(life.mine, `${lived}-01`) ? '' : russian ? `Раньше это был мой дом, до ${full(lived, true, true)}.` : `I lived there until ${monthTitle(lived)}.`)
      // a trip I handle with care: it says nothing of it, and not that there was none
      : there.length ? '' : russian ? 'Прежних поездок туда здесь не видно.' : 'Nothing here says I’ve been there.';
  const coming = life.pages?.comesUp(name) ?? null;
  const none = russian ? `Поездка пока не записана: ${said}.` : `No trip to ${name} is written down yet.`;
  const keeps = coming ? (russian ? keepsComing(coming, true) : keepsComing(coming, false).replace(coming.name, 'It')) : '';
  return {
    kind: 'answer', say: [none, visits, keeps, tripsBefore(life, russian)].filter(Boolean).join(' '), from: 'data', lines: [], rest: [], sure: true, apart: true,
    plan: addDays(life.today, 1), planned: russian ? `Поездка: ${said}` : `A trip to ${name}`, ...(coming ? { open: 'wanted' as const } : {}),
  };
}

/** The answer to either, or null. */
export function stayOrGo(question: string, life: LeadLife): Reply | null {
  const q = tidy(question);
  return aboutMyJob(q, life, ru.isCyrillic(q)) ?? aboutGoingThere(question, life);
}
