// "What's coming up with Leo?": the dates ahead that have this person in them. "How long until I move?", "How many days until
// my trip?", "How long until summer?": counted from a line I wrote down for later, or from the calendar, and with nothing written
// down, that is said. In English and Russian.
//
// Phone-only.

import { sameName, tidy } from './again.ts';
import { outOfTouch, words, type Marks } from './ask.ts';
import { saidDates } from './coming.ts';
import { addDays, count, dayNumber } from './dates.ts';
import { longDate } from './day.ts';
import { ahead } from './future.ts';
import { kinOf, kinWords } from './kin.ts';
import { clip, OWN, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { maybeGone } from './same.ts';
import { leftIn, upper } from './theday.ts';
import { deathIn, them } from './whose.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^${text}$`, 'u');
const TIME = "(?: (?:soon|next|now|this year|next year|in (?:19|20)\\d\\d|in the (?:next|coming) (?:year|months)|ahead|coming up|up))*";
const WITH = [
  re(`(?:what|anything|something|what else)(?:'s| is| are| do (?:i|we) have| will be| comes| have (?:i|we) got)? (?:(?:coming|going to happen|next|planned|ahead|up|happening|there|on|soon|new) ?)+(?:with|for) (?<who>.+?)${TIME}`),
  re(`(?:(?:(?:what|which|any|are there any|what are the|show me the|tell me the) (?:(?:next|important|big|coming|upcoming|special) )*dates?)|(?:(?:my|our) )?(?:(?:next|important|big|coming|upcoming|special) )+(?:dates|events|days))(?: (?:do (?:i|we) have|are there|are|is|coming(?: up)?|ahead))* (?:with|for) (?<who>.+?)${TIME}`),
  re(`what(?:'s| is) (?:next|ahead|coming(?: up)?) for (?:me|us) and (?<who>.+?)${TIME}`),
];
const WITH_RU = [
  re('что (?:(?:у нас|нас|меня|мне|у меня|скоро|там|будет|ждет|впереди|предстоит|намечается|планируется|дальше|нового) )+(?:с|со|у) (?<who>.+?)(?: (?:впереди|скоро|в (?:19|20)\\d\\d(?: году)?))*'),
  re('(?:какие|есть ли|есть) (?:(?:у нас|у меня|важные|ближайшие|следующие) )*даты(?: (?:впереди|скоро|есть|ждут))*(?: (?:нас|меня))? (?:с|со|у) (?<who>.+?)(?: (?:впереди|скоро))*'),
  re('что (?:скоро|впереди) (?:с|со|у) (?<who>.+?)'),
];

const SOON = /(?<!\p{L})(?:coming(?: up)?|next|planned|ahead|soon|впереди|предстоит|намечается|планируется|скоро)(?: \p{L}+)?(?: with| с| со) /u;
/** Me, a feeling, or a day: other questions. */
const NOBODY = /^(?:me|us|myself|you|it|this|that|life|my life|everything|him|her|them|the world|world|\p{L}*self|мной|нами|тобой|этим|миром|жизнью|моей жизнью|ним|ней|ними)$|(?:^| )(?:birthday|christmas|health|heart|feelings?|baby|pregnancy|treatment|therapy|здоровьем|сердцем|беременностью|лечением)(?: |$)/u;

/** Whether a line of mine says that whoever is typed has died. */
function diedHere(typed: string, life: LeadLife): boolean {
  const names = typed.split(' ').filter((word) => word.length > 2 && !SMALL.has(words(word)[0] ?? ''));
  if (!names.length || names.length > 2) return false;
  const who = them([names.join(' '), ...names.flatMap((name) => { const kin = kinOf(name); return kin ? kinWords(kin) : []; })]);
  return life.found.some(({ kind, text }) => OWN.has(kind) && (deathIn(text)?.(who) ?? false));
}

/** "What's coming up with Grandpa?": the birthday, the years since we met. `named` is the one person the question names. */
export function comingWith(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  if (q.length > 120) return null; // a story, and no question of a few words
  const whom = life.coming ? (russian ? WITH_RU : WITH).map((one) => one.exec(q)?.groups?.who).find(Boolean) : null;
  const who = whom ? named() : null;
  const nothing = (): Reply => ({ kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true });
  // somebody a line of mine says has died, with no chat here or with a namesake's: no date, and no button to write one down
  if (whom && !(who && maybeGone(life.mine, who)) && diedHere(whom, life)) return nothing();
  // "What's coming up with work?": a line I wrote down for later, and an old line that has the word "coming" in it is none
  if (whom && !who && SOON.test(q) && !NOBODY.test(whom)) {
    const stems = words(whom).filter((stem) => !SMALL.has(stem));
    const lines = stems.length ? ahead(life).filter(({ text }) => { const said = new Set(words(text)); return stems.every((stem) => said.has(stem)); }) : [];
    if (lines.length) return { kind: 'answer', say: russian ? 'Вот что впереди.' : 'This is what I wrote down for later.', from: 'data', lines: lines.slice(0, 3), rest: [], sure: true, open: 'ahead' };
    return { kind: 'unknown', why: russian ? 'Впереди такой даты здесь нет.' : 'I have no date ahead for it here.', rest: [], sure: true, plan: addDays(life.today, 1) };
  }
  // "What's planned for Leo's birthday?" is about a day, and not about Leo
  if (!who || !life.coming || !whom!.split(' ').every((word) => /^(?:my|me|and|i|us|both|мной|мо\p{L}+|и|нами)$/u.test(word) || sameName(who, word))) return null;
  // nobody is given the dates ahead of someone who has died
  if (outOfTouch(marks, who) || maybeGone(life.mine, who)) return nothing();
  const names = (text: string) => text.split(/[^\p{L}\p{N}]+/u).some((word) => word.length > 1 && sameName(who, word));
  const dates = life.coming(life.today, addDays(life.today, 365)).filter((one) => one.person === who || names(one.text));
  const lines = ahead(life).filter(({ text }) => names(text));
  const short = firstOf(who);
  if (!dates.length && !lines.length) return { kind: 'unknown', why: russian ? `Дат впереди здесь пока нет (${ru.personRu(short)}).` : `No date ahead with ${short} is here yet.`, rest: [], sure: true, plan: addDays(life.today, 1) };
  const say = dates.length ? saidDates(dates, russian) : russian ? 'Вот что впереди.' : 'This is what I wrote down for later.';
  return { kind: 'answer', say, from: 'data', lines: lines.slice(0, 3), rest: [], sure: true, apart: true, open: 'ahead' };
}

const UNTIL = re('(?:so )?how (?:long|soon|far|many (?:more )?(?:days|weeks|months)|much (?:longer|time))(?: (?:is it|is there|are there|are left|are|left|do (?:i|we) have(?: left)?|to go|there|away))* (?:until|till|til|before) (?<what>.+)');
const UNTIL_RU = [re('(?:сколько|как долго)(?: (?:еще|осталось|дней|дня|недель|недели|месяцев|месяца|времени|ждать))* до (?<what>.+)'), re('через сколько (?:(?:дней|недель|месяцев|времени) )?(?<what>.+)')];
/** "When am I moving?", "When is my trip?", «Когда у меня переезд?»: only when I wrote a day down for it that is still to come. */
const WHEN = re("when(?:(?: am i| are we| do (?:i|we))| is| are|'s) (?<what>.+)");
const WHEN_RU = re('когда (?:(?:у меня|у нас|мой|моя|мое|мои|наш|наша|наше|мне|я|мы|будет|следующ\\p{L}+|к|ко|в|во|на) )*(?<what>.+)');
/** «Когда я была у зубного», «когда у нас был отпуск»: a time gone by, and no plan answers that. */
const WAS_RU = /^когда (?:\p{L}+ )*?(?:(?:я|мы) (?:(?:последний раз|в последний раз|впервые|уже|там) )*(?!отдел|стол|футбол|школ)\p{L}+л(?:а|и|ся|ась|ись)?|был[аои]?|проходил[аои]?|прош(?:е|ё)?л[аои]?)(?!\p{L})/u;
/** Never told by a date: what is felt, a life, a body. */
const NOT_A_DATE = /(?<!\p{L})(?:di(?:e|es|ed)|break up|breaks up|split up|divorc\p{L}*|leaves? me|fired|lose|loses|broke|rich|pregnan\p{L}*|menopause|расста\p{L}+|развод\p{L}*|уволят|брос\p{L}+|dead|death|gone|over|happy|happier|better|okay|ok|fine|well|feel|heal|sleep|love|loved|period|baby(?! shower)|due|sober|clean|end|cry|kill|quit|give up|умр\p{L}+|умер\p{L}*|смерт\p{L}*|кон(?:ец|ц(?:а|е|у|ом|ы|ов))|счаст\p{L}+|станет|легче|лучше|месячн\p{L}+|род\p{L}+)(?!\p{L})/u;
const SMALL = new Set(words('the a an my our your i we me go going to be am is are will it that this next get start begin have do on in at for with again мой моя мое моего моей наш нашего нашей следующий следующего следующей я мы ехать едем еду поедем поеду поехать уезжаем уезжаю улетаем улетаю travel leave'));
const SEASONS: [RegExp, month: string][] = [[/^(?:the )?spring$|^весн\p{L}$/u, '03'], [/^(?:the )?summer$|^лет[ао]$/u, '06'], [/^(?:the )?(?:fall|autumn)$|^осен[иь]$/u, '09'], [/^(?:the )?winter$|^зим\p{L}$/u, '12']];

/** What an appointment is called in a question, and what my calendar says for it: "Dr Patel physical", «стоматолог», "Flight MKE-DEN". */
const VISIT = new Set(words('appointment appointments appt appts checkup checkups visit visits session прием приём приема запись визит'));
export const ALSO = ['doctor doctors dr physician gp врач врача врачу доктор доктора', 'dentist dental teeth стоматолог стоматолога зубной зубному зубного зубник дантист', 'fly flying flight flights plane вылет рейс самолет самолёт летим лечу вылетаем вылетаю полет полёт', 'haircut hairdresser barber стрижка парикмахерская парикмахер', 'exam test экзамен', 'sing singing sang sung choir chorus петь пою пел пела пели спел спела спели отпели хор хора хоре хору'].map((line) => new Set(words(line)));
const FLIGHT = /(?<!\p{L})(?:flight|fly|рейс|вылет)(?!\p{L})/iu;
/** The first line I wrote down for a day to come that has every word of it. */
function written(what: string, life: LeadLife): LeadLife['found'][number] | undefined {
  const all = words(what).filter((stem) => !SMALL.has(stem));
  const named = all.filter((stem) => !VISIT.has(stem));
  const stems = named.length ? named : all;
  if (!stems.length || stems.length > 5) return undefined;
  const same = stems.map((stem) => ALSO.find((group) => group.has(stem)) ?? new Set([stem]));
  // «когда мы летим в Рим»: the flight there, or any line that names it
  const going = same.length > 1 ? same.filter((group) => group !== ALSO[2]) : same;
  const its = ({ text, day }: LeadLife['found'][number]) => { const said = new Set(words(text)); return day.length === 10 && day >= life.today && going.every((group) => [...group].some((stem) => said.has(stem) || (stem.length > 4 && FLIGHT.test(text) && new RegExp(`(?<!\\p{L})${stem.slice(0, 3).toUpperCase()}(?!\\p{L})`, 'u').test(text)))); }; // "MKE-DEN" flies to Denver
  // or a note kept today for today
  return ahead(life).find(its) ?? ahead(life, null, { from: life.today, until: life.today, en: '', ru: '', month: null }).find(its);
}

/** What I wrote down for today, asked for as something ahead. */
const isToday = (line: LeadLife['found'][number], russian: boolean): Reply => ({ kind: 'answer', say: russian ? `Это запланировано на сегодня: «${clip(line.text, 24)}».` : `It is planned for today: “${clip(line.text, 24)}”.`, from: line.kind === 'calendar' ? 'calendar' : 'mine', lines: [line], rest: [], sure: true });

const TURNS = [/^(?:my )?(?<who>\p{L}[\p{L}' -]*?) (?:turns?|will turn|is|will be|gets|becomes) (?<n>\d{1,3})(?: years old)?$/u, /^(?:my )?(?<who>\p{L}[\p{L} -]*?)(?:'s|'|s)? (?<n>\d{1,3})(?:st|nd|rd|th) (?:birthday|b-?day)$/u, /^(?<n>\d{1,3})(?:[ -]?(?:ти|и|х))?[ -]?лети[яюе] (?:мо(?:ей|его) )?(?<who>\p{L}[\p{L} -]*?)$/u, /^(?<n>\d{1,3})(?:[ -]?(?:го|ого))? дн(?:я|ю) рождения (?:мо(?:ей|его) )?(?<who>\p{L}[\p{L} -]*?)$/u, /^(?:(?:того|тех пор),? (?:как|когда) )?(?:мо(?:ей|ему) )?(?<who>\p{L}[\p{L} -]*?) (?:исполнится|будет|исполняется) (?<n>\d{1,3})(?: (?:год|года|лет))?$/u];
/** "until Grandpa turns 94", "until Grandpa's 94th birthday": the birthday it is on, when I know the year they were born. */
function turning(what: string, life: LeadLife): string | null {
  const asked = TURNS.map((one) => one.exec(what)?.groups).find(Boolean);
  if (!asked) return null;
  const theirs = life.coming?.(life.today, addDays(life.today, 366)).find(({ birthday, born, day, person, who }) => birthday && !!born && !!day && [person && firstOf(person), person, who].some((name) => !!name && sameName(name, asked.who)));
  if (!theirs?.born || !theirs.day) return null;
  const day = `${theirs.born + Number(asked.n)}${theirs.day.slice(4)}`;
  return day > life.today && day <= addDays(life.today, 366 * 30) ? day : null;
}

/** "How long until I move?": counted to a line I wrote down for later. Birthdays and holidays are counted before this (theday.ts). */
export function untilThat(question: string, life: LeadLife): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  if (q.length > 120) return null;
  const what = (russian ? UNTIL_RU : [UNTIL]).map((one) => one.exec(q)?.groups?.what).find(Boolean);
  const only = what ? undefined : (russian ? WHEN_RU : WHEN).exec(q)?.groups?.what;
  if (only && !NOT_A_DATE.test(only) && !(russian && WAS_RU.test(q))) {
    const line = written(only, life);
    if (!line) return null;
    const left = dayNumber(line.day) - dayNumber(life.today);
    const said = clip(line.text, 24);
    if (!left) return isToday(line, russian);
    const say = russian ? `${upper(ru.dayLabel(line.day))}, через ${ru.thousandsRu(left)} ${ru.plural(left, 'день', 'дня', 'дней')}: «${said}».` : `On ${longDate(line.day)}, in ${count(left, 'day')}: “${said}”.`;
    return { kind: 'answer', say, from: line.kind === 'calendar' ? 'calendar' : 'mine', lines: [line], rest: [], sure: true, plan: line.day };
  }
  if (!what || NOT_A_DATE.test(what)) return null;
  const { today } = life;
  const told = (day: string, line: LeadLife['found'][number] | null): Reply => {
    if (line && day === today) return isToday(line, russian);
    const days = leftIn(today, day, question)[russian ? 'ru' : 'en'];
    const said = line ? clip(line.text, 24) : null;
    return { kind: 'answer', say: russian ? `До ${ru.dayLabel(day)} ${/(?:^|[^1\s])?1 (?:день|месяц)/u.test(days) ? 'остался' : /1 неделя/u.test(days) ? 'осталась' : 'осталось'} ${days}${said ? `: «${said}»` : ''}.` : `${days} until ${longDate(day)}${said ? `: “${said}”` : ''}.`, from: line ? (line.kind === 'calendar' ? 'calendar' : 'mine') : 'counted', lines: line ? [line] : [], rest: [], sure: true, plan: day };
  };
  // the calendar itself: a year, a season, the weekend
  const year = /^(?:the year )?(20\d\d)(?: года?)?$/u.exec(what)?.[1];
  if (year && year > today.slice(0, 4)) return told(`${year}-01-01`, null);
  const season = SEASONS.find(([is]) => is.test(what))?.[1];
  if (season) {
    const day = `${today.slice(0, 4)}-${season}-01`;
    return told(day > today ? day : `${Number(today.slice(0, 4)) + 1}-${season}-01`, null);
  }
  if (/^(?:the |this |next )?weekend$|^выходных$|^выходные$/u.test(what)) {
    const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
    if (weekday !== 6 && weekday !== 0) return told(addDays(today, 6 - weekday), null);
    return null;
  }
  const turns = turning(what, life);
  if (turns) return told(turns, null);
  const stems = words(what).filter((stem) => !SMALL.has(stem));
  if (!stems.length || stems.length > 5) return null;
  const line = written(what, life);
  if (line) return told(line.day, line);
  return { kind: 'unknown', why: russian ? 'Впереди такой даты здесь нет.' : 'I have no date ahead for it here.', rest: [], sure: true, plan: addDays(today, 1) };
}
