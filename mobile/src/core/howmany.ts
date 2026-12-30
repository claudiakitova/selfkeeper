// "How many times did I go to the dentist in 2025?", "how often did I bowl this year", «сколько раз я была у стоматолога»: the days my
// calendar has it on, counted, with the last of them. A repeating event counts on each of its days (events.ts). An event that is in it
// once may be one whose days aren't known, from a file made before they were read: from a single day nothing is counted.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { askedThen, careHidden, words, type Entry, type Marks } from './ask.ts';
import { when } from './dates.ts';
import { everyTime } from './events.ts';
import type { LeadLife, Reply } from './lead.ts';
import { ofAnother } from './thelatest.ts';
import { ALSO } from './withthem.ts';
import * as ru from './words.ts';

const HOW_MANY = /^how (?:many (?:times|days)|often) (?:did|have|do) (?:i|we) (.+)$|^how many (?!messages|photos|pictures|people|friends|books|steps|miles|trips|hours|words|countries|cities)(.+ (?:did|have) (?:i|we) (?:have|had|get|got|gotten|go to|gone to|been to|take|taken)(?: .+)?)$/u;
const HOW_MANY_RU = /^(?:сколько раз|как часто) (.+)$/u;
const SMALL = new Set(words(`i we me my our the a an to at in on of for with and or did do does have has had been be was were go goes going gone went see saw seen visit visited get got gotten take took play played last this past next year years month months week weeks day days time times ever already so far total altogether since from until till during january february march april may june july august september october november december spring summer fall autumn winter today yesterday now
я мы мне мой моя мои у к ко на в во с со за и была был были ходила ходил ходили хожу бывала бывал бываю ездила ездил посещала посещал видела видел играла играл раз всего уже вообще этом этого прошлом прошлого году года год месяце месяц неделе неделю летом зимой весной осенью январе феврале марте апреле мае июне июле августе сентябре октябре ноябре декабре с по`));

/** The events of my calendar with all of these words, a repeating one on each of its days. `ahead`: those still to come too. */
export function eventsNamed(asked: string, question: string, life: LeadLife, marks: Marks, ahead = false): Entry[] {
  const all = [...new Set((asked.match(/[\p{L}']+/gu) ?? []).flatMap((word) => words(word)))].filter((stem) => !SMALL.has(stem) && !/^\d+$/u.test(stem));
  if (!all.length || all.length > 3) return [];
  // "my yoga class" stands there as "Yoga"
  const bare = all.filter((stem) => !A_VISIT.has(stem));
  for (const its of bare.length && bare.length < all.length ? [all, bare] : [all]) {
    const found = withWords(its, question, life, marks, ahead);
    if (found.length) return found;
  }
  return [];
}

const A_VISIT = new Set(words('class classes lesson lessons appointment appointments session sessions visit visits practice meeting meetings урок уроки занятие занятия тренировка тренировки прием приём визит встреча'));
function withWords(its: string[], question: string, life: LeadLife, marks: Marks, ahead: boolean): Entry[] {
  const hide = careHidden(marks, question, life.today);
  const same = its.map((stem) => ALSO.find((group) => group.has(stem)) ?? new Set([stem]));
  return life.found.filter((entry) => entry.kind === 'calendar' && entry.day.length === 10 && !ofAnother(entry.text, life, [])
    && (() => { const has = new Set(words(entry.text)); return same.every((one) => [...one].some((stem) => has.has(stem))); })())
    .flatMap(everyTime).filter((entry) => (ahead || entry.day <= life.today) && !hide?.(entry));
}

export function howManyDays(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind === 'unknown' ? reply.settled : reply.kind !== 'answer' || reply.sure || !['chats', 'post', 'mine', 'note', 'diary', 'calendar'].includes(reply.from)) return null;
  const russian = ru.isCyrillic(question);
  const read = (russian ? HOW_MANY_RU : HOW_MANY).exec(tidy(question));
  const asked = read?.[1] ?? read?.[2];
  if (!asked) return null;
  const events = eventsNamed(asked, question, life, marks);
  const days = (list: Entry[]) => [...new Set(list.map(({ day }) => day))].sort();
  if (days(events).length < 2) return null;
  const then = askedThen(question, life.today);
  const within = then ? events.filter(then.has) : events;
  const all = days(within);
  const sorted = [...(within.length ? within : events)].sort((a, b) => (a.day < b.day ? 1 : -1));
  const lines = { lines: sorted.slice(0, 3), rest: sorted.slice(3, 60) };
  const last = sorted[0].day;
  if (!all.length) {
    return { kind: 'answer', sure: true, from: 'calendar', say: russian ? `За это время в моём календаре этого нет. Последний раз: ${ru.date(when(last))}.` : `My calendar doesn’t have it then. The last was on ${when(last)}.`, ...lines };
  }
  return {
    kind: 'answer', sure: true, from: 'calendar', ...lines,
    say: russian
      ? `В моём календаре это ${all.length} ${ru.plural(all.length, 'день', 'дня', 'дней')}${then ? `, ${then.label}` : ''}${all.length > 1 ? `. Последний: ${ru.date(when(last))}.` : `: ${ru.date(when(last))}.`}`
      : `My calendar has it on ${all.length} ${all.length === 1 ? 'day' : 'days'}${then ? ` ${/^(?:\d|\p{Lu})/u.test(then.label) ? 'in ' : ''}${then.label}` : ''}${all.length > 1 ? `, the last on ${when(last)}.` : `: ${when(last)}.`}`,
  };
}
