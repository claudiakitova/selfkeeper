// "Where do I work?" without LinkedIn: most people have no copy of it, and the search quoted the first line about a job, from 2018. My own
// lines tell it in order: "i got the job at the bakery", "last day little wren", "first day juniper". So the jobs are read from my chats, my
// calendar, my notes and my posts, each with the day it began and the day it ended, and the question is answered by the one of that time.
// Only my own words, never a friend's. In English and Russian. Phone-only.

import { careHidden, timesIn, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { toldIn } from './kinlines.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { plainly } from './whowhat.ts';
import { stepsBack } from './wholeasked.ts';
import * as ru from './words.ts';

type Event = { entry: Entry; begins: boolean; firstDay: boolean; name: string; text: string };
export type TellsJob = { name: string; from: Entry; first: boolean; until: Entry | null; words: Set<string> };

const STOP = "(?=[.,!?;:()\\n“”\"]|\\s(?:in|on|and|so|but|now|today|tomorrow|from|since|as|where|because|for|after|this|next|with|lol|ma|omg|в|на|и|с|но|завтра|сегодня|теперь|где|потому|после|как|уже)(?!\\p{L})|\\s\\p{Extended_Pictographic}|\\p{Extended_Pictographic}|\\s?\\d|$)";
const NAME = `(?<name>(?:the |a |an |my |new )*\\p{L}[\\p{L}'’&]*(?:\\s\\p{L}[\\p{L}'’&]*){0,3}?)${STOP}`;
const re = (text: string) => new RegExp(text, 'iu');
const BEGINS: [RegExp, boolean][] = [
  [re(`(?<!\\p{L})first day (?:at |in |@ ?)${NAME}`), true], [re(`(?<!\\p{L})(?:got|took|have|accepted) (?:the|a) (?:new )?job (?:at|with|in) ${NAME}`), false], [re("(?<!\\p{L})(?:got|took|accepted) the (?<name>\\p{L}+(?: \\p{L}+)?) job(?!\\p{L})"), false],
  [re(`(?<!\\p{L})new (?:place|job)(?: is| is called|'s called|:| at) (?:called )?${NAME}`), false], [re(`(?<!\\p{L})(?:i|i'm|im|i am|i've) (?:just |now |officially )*(?:start|started|starting|work|working|hired) (?:work |working )?(?:at|for) ${NAME}`), false],
  [re(`(?<!\\p{L})(?:got )?hired (?:at|by) ${NAME}`), false],
  [re(`(?<!\\p{L})первый (?:рабочий )?день (?:в|на) (?:работе в )?${NAME}`), true], [re(`(?<!\\p{L})(?:устроил(?:ась|ся)|вышла|вышел|взяли(?: меня)?|приняли(?: меня)?) (?:на работу )?(?:в|на) (?!работу|улиц|воздух|связь|сайт|пенси)${NAME}`), false],
  [re(`(?<!\\p{L})(?:начала?|начинаю) работать (?:в|на) ${NAME}`), false], [re(`(?<!\\p{L})(?:я )?(?:теперь )?работаю (?:теперь )?(?:в|на) (?!дому|удал|выходн|себя|полн|пол)${NAME}`), false], [re(`(?<!\\p{L})(?:нашла|нашел|получила|получил) работу (?:в|на) ${NAME}`), false], [re(`(?<!\\p{L})новая работа(?: в| на|:)? ${NAME}`), false],
];
const ENDS: RegExp[] = [
  re(`(?<!\\p{L})last day (?:at |in |@ ?)?(?!of|is|was|here|with|for|to|before)${NAME}`), re(`(?<!\\p{L})(?:gave|giving|put in) (?:my )?(?:two weeks )?notice (?:at|to) ${NAME}`), re(`(?<!\\p{L})i (?:just |finally |officially )*(?:quit|left|resigned from|got fired from|got laid off from) (?:my job at |working at )?(?!him|her|them|the (?:house|party|city|room|keys|door)|my|you|it|smoking|drinking|sugar|coffee)${NAME}`),
  re(`(?<!\\p{L})последний (?:рабочий )?день (?:в|на) ${NAME}`), re(`(?<!\\p{L})(?:уволил(?:ась|ся)|ушла|ушел|ушёл|увольняюсь|ухожу) (?:из|с|со) (?!работы|дома|себя|ума|него|нее)${NAME}`),
];
/** A title of the calendar is all there is: "first day juniper". */
const TITLE = re('^(?<which>first|last) day (?!of|is|was|here|with|for|to|off|back|before|at|in)(?<name>\\p{L}[\\p{L}\'’& ]{1,30})$');
/** What begins and ends too, and is no work. */
const NO_JOB = /^(?:(?:the|a|an|my|new|нов\p{L}+|сво\p{L}+|мо\p{L}+|наш(?![её]?л)\p{L}+|перв\p{L}+) )*(?:school|class|classes|college|uni|university|kindergarten|gym|yoga|pilates|therapy|vacation|camp|period|summer|winter|spring|fall|bottom|beginning|top|home|house|noon|midnight|night|work|the|it|that|this|him|her|you|me|party|trip|chicago|school year|школ\p{L}*|университет\p{L}*|институт\p{L}*|универ\p{L}*|садик\p{L}*|зал\p{L}*|курс\p{L}*|отпуск\p{L}*|йог\p{L}*|пенси\p{L}+|улиц\p{L}+|работ\p{L}+|дом\p{L}*|мужа|парня|ночь|чат\p{L}*|декрет\p{L}*)$/iu;
const KNOWN = new WeakMap<Entry[], TellsJob[]>();
const same = (one: Set<string>, other: Set<string>) => [...one].some((word) => other.has(word));
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;

/** The jobs my own lines tell of, the first one first. */
export function jobsTold(life: LeadLife): TellsJob[] {
  const had = KNOWN.get(life.found);
  if (had) return had;
  const events: Event[] = [];
  for (const entry of life.found) {
    if (entry.day.length !== 10 || entry.day > life.today) continue;
    const text = OWN.has(entry.kind) || entry.kind === 'calendar' ? entry.text : entry.kind === 'chat' ? (toldIn(entry.text)?.mine ?? '') : '';
    if (!text || text.length > 700 || !/first|last day|job|start|work|hired|notice|quit|left|resign|fired|laid off|new place|первый|последний|устро|вышл|вышел|взяли|приняли|работ|увол|ушла|уш[её]л|ухожу/iu.test(text)) continue;
    const add = (begins: boolean, firstDay: boolean, given: string | undefined) => {
      const name = (given ?? '').replace(/^(?:(?:the|a|an|my|new) )+/iu, '').trim();
      if (name.length > 2 && !NO_JOB.test(name)) events.push({ entry, begins, firstDay, name, text });
    };
    const title = entry.kind === 'calendar' ? TITLE.exec(text.trim()) : null;
    if (title?.groups) { add(title.groups.which.toLowerCase() === 'first', true, title.groups.name); continue; }
    if (/\?\s*$/u.test(text) || /(?<!\p{L})(?:if i|i want|i wish|would|applied|interview|dream(?:ed|t)?|хочу|хотела?|если|бы|собеседовани\p{L}+|приснил\p{L}+)(?!\p{L})/iu.test(text)) continue;
    for (const one of ENDS) { const found = one.exec(text); if (found) { add(false, false, found.groups?.name); break; } }
    for (const [one, day] of BEGINS) { const found = one.exec(text); if (found) { add(true, day, found.groups?.name); break; } }
  }
  events.sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : Number(a.begins) - Number(b.begins)));
  const out: TellsJob[] = [];
  for (const { entry, begins, firstDay, name, text } of events) {
    const said = new Set(stemsOf(name));
    // what else is said of it right there: "the hotel job in chicago. hotel alder", but not the place I left in the same message
    const left = new Set(ENDS.flatMap((one) => stemsOf(one.exec(text)?.groups?.name ?? '')));
    const all = new Set([...said, ...stemsOf(text).filter((word) => word.length > 3 && !left.has(word))]);
    if (begins) {
      const its = [...out].reverse().find((job) => same(said, new Set(stemsOf(job.name))) || (same(said, job.words) && days(job.from.day, entry.day) < 120));
      if (its && !(its.until && days(its.until.day, entry.day) > 60)) { if (firstDay && !its.first) { its.from = entry; its.first = true; } continue; }
      out.push({ name, from: entry, first: firstDay, until: null, words: all });
    } else {
      // notice is given first, and the last day comes later
      const open = [...out].reverse().filter((job) => job.from.day < entry.day && (!job.until || days(job.until.day, entry.day) < 90));
      const its = open.find((job) => same(said, new Set(stemsOf(job.name)))) ?? open.find((job) => same(said, job.words)) ?? open.find((job) => !job.until && days(job.from.day, entry.day) > 60);
      if (its) its.until = entry;
    }
  }
  out.sort((a, b) => (a.from.day < b.from.day ? -1 : 1));
  KNOWN.set(life.found, out);
  return out;
}

const NOW = /^(?:(?:so|and) )?(?:where (?:do|am) i (?:currently )?(?:work|working|employed)|who do i work for|which company do i work for|(?:what's|whats|what is) my (?:current |new )?(?:job|work|workplace)|where's my work|what do i do for (?:work|a living|money)|what is my place of work|current job|my job)(?: (?:now|currently|these days|right now|at the moment))*$/u;
const NOW_RU = /^(?:а )?(?:где я (?:(?:сейчас|теперь) )*работаю|в какой компании я работаю|(?:какая )?(?:у меня|моя) (?:сейчас )?(?:работа|место работы)|мо[её] место работы|место работы)(?: (?:сейчас|теперь))*$/u;
const THEN = /^(?:where (?:did|was|were) i (?:work|working|employed)|what was my job|who did i work for|what did i do for work)(?!\p{L})/u;
const THEN_RU = /^(?:а )?где я (?:тогда )?работал[аи]?(?!\p{L})/u;
const BEGAN = /^(?:when|what (?:day|month|year)) did i (?:first )?(?:start|begin)(?: (?:working|work))? (?:(?:at|in|with|for) )?(?<at>.+)$/u;
const LEFT = /^(?:when|what (?:day|month|year)) (?:did i (?:quit|leave|stop working at|resign from|get fired from)|was my last day at) (?<at>.+)$/u;
const BEGAN_RU = /^(?:а )?когда я (?:устроилась|устроился|вышла|вышел|начала|начал|пришла|пришел)(?: на работу| работать)* (?:в|на) (?<at>.+)$/u;
const LEFT_RU = /^(?:а )?когда я (?:уволилась|уволился|ушла|ушел) (?:из|с|со) (?<at>.+)$/u;
const MY_JOB = /^(?:(?:my|the|this|current|new|old|last|нов\p{L}+|эт\p{L}+|мо\p{L}+|текущ\p{L}+|прошл\p{L}+) )*(?:job|work|place|работ\p{L}+)$/u;

/** Where I work or worked, and when it began and ended, by my own lines; null when they don't tell. */
export function jobTold(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const q = plainly(question);
  const now = (russian ? NOW_RU : NOW).test(q);
  const then = !now && (russian ? THEN_RU : THEN).test(q);
  const began = now || then ? null : (russian ? BEGAN_RU : BEGAN).exec(q)?.groups?.at;
  const left = now || then || began ? null : (russian ? /^(?:а )?когда я (?:уволилась|уволился)$/u : /^when did i (?:quit|resign|get (?:fired|laid off))$/u).test(q) ? 'my job' : (russian ? LEFT_RU : LEFT).exec(q)?.groups?.at;
  if (!now && !then && !began && !left) return null;
  const hide = careHidden(marks, question, life.today);
  const all = jobsTold(life).filter(({ from }) => !hide?.(from));
  if (!all.length) return null;
  const last = all[all.length - 1];
  const say = (entry: Entry, others: (Entry | null)[], before = ''): Reply => ({ kind: 'answer', say: `${before}${phrase(entry, russian)}${russian && !/[.!?…»]$/u.test(phrase(entry, russian)) ? '.' : ''}`, from: entry.kind === 'chat' ? 'chats' : entry.kind === 'calendar' ? 'calendar' : entry.kind === 'diary' ? 'diary' : / post$/u.test(entry.kind) ? 'post' : 'note', lines: others.filter((one): one is Entry => !!one && one !== entry), rest: [], sure: true }) as Reply;
  if (now) return last.until ? say(last.until, [last.from], russian ? 'О новой работе здесь не сказано. ' : 'Nothing here tells of a job since then. ') : say(last.from, [all[all.length - 2]?.until ?? null, all[all.length - 2]?.from ?? null]);
  if (then) {
    const [time] = timesIn(question, life.today).times;
    if (!time) return null;
    const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
    const its = all.filter(({ from, until }, n) => month(from.day) <= time[2] && month(until?.day ?? all[n + 1]?.from.day ?? life.today) >= time[1]);
    return its.length ? say(its[its.length - 1].from, [its[its.length - 1].until, ...its.slice(0, -1).reverse().map(({ from }) => from)]) : null;
  }
  const at = (began ?? left ?? '').replace(/ (?:job|work)$/u, '');
  const asked = new Set(stemsOf(at.replace(/^(?:the|my|a) /u, '')));
  const its = MY_JOB.test(began ?? left ?? '') ? (left ? [...all].reverse().find(({ until }) => until) : last) : [...all].reverse().find(({ name, words }) => same(asked, new Set(stemsOf(name))) || same(asked, words));
  if (!its) return null;
  const told = left ? (its.until ? say(its.until, [its.from]) : null) : say(its.from, [its.until]);
  return told && stepsBack(question, told, life, marks) ? null : told;
}
