// How old someone is, was or will be: "How old is Grandpa?", "How old will Mom be in 2027?", "When will Dad turn 70?", in
// English and Russian. It is counted from the year they were born, which a contact of mine has, or a line of mine like
// "Grandpa turned 90" tells, together with the day of their birthday (coming.ts). When neither does, the question goes on to
// the lines about them (known.ts). Nothing is counted on for someone who has died. Phone-only.

import type { Marks } from './ask.ts';
import type { Sure } from './coming.ts';
import { addDays, MONTH_NAMES } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { casefold } from './text.ts';
import * as ru from './words.ts';

const re = (pattern: string) => new RegExp(`^(?:(?:so|and|but|well|а|и|ну)\\s+)*${pattern}$`, 'iu');
const WHEN = '(?:\\s+(?:now|today|next|by|in|this)(?:\\s+(?:year|now|(?:19|20)\\d\\d|(?:on\\s+)?(?:his|her|their|the)?\\s*(?:next\\s+)?birthday))?)?';
const ASKED = [
  re(`how\\s+old\\s+(?<time>is|was|will|would|does)\\s+(?:my\\s+)?(?<who>\\p{L}[\\p{L}’' -]*?)(?:\\s+(?:be|turn|get))?(?:\\s+on\\s+(?:his|her|their|the)\\s+(?:next\\s+)?birthday)?${WHEN}`),
  re(`when\\s+(?<time>will|does|did|is)\\s+(?:my\\s+)?(?<who>\\p{L}[\\p{L}’' -]*?)\\s+(?:going\\s+to\\s+)?(?:turn|be|turning|get)\\s+(?<n>\\d{1,3})`),
  re(`(?<time>will|is|does)\\s+(?:my\\s+)?(?<who>\\p{L}[\\p{L}’' -]*?)\\s+(?:going\\s+to\\s+)?(?:turn|be|turning)\\s+(?<n>\\d{1,3})${WHEN}`),
  re('сколько\\s+(?:сейчас\\s+)?лет\\s+(?:(?<time>будет|исполнится|исполняется|было|исполнилось|сейчас)\\s+)?(?:мо(?:ей|ему)\\s+)?(?<who>\\p{L}[\\p{L} -]*?)(?:\\s+(?:сейчас|(?:в\\s+)?(?:19|20)\\d\\d(?:\\s+году)?|в\\s+(?:этом|следующем|прошлом)\\s+году))*'),
  re('когда\\s+(?:мо(?:ей|ему)\\s+)?(?<who>\\p{L}[\\p{L} -]*?)\\s+(?<time>исполнится|будет|исполнилось|исполняется)\\s+(?<n>\\d{1,3})(?:\\s+(?:год|года|лет))?'),
];
/** Nobody's name: me, or a thing. */
const NOBODY = /^(?:i|you|he|she|it|we|they|this|that|the|a|an|я|ты|он|она|оно|мы|вы|они|мне|тебе|ему|ей|им|вам|нам)(?![\p{L}])/iu;

/** The answer from the year they were born, or null. `named` finds the person of my chats a question names. */
export function theirAge(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const said = question.trim().replace(/[\s?!.…]+$/u, '').replace(/’/gu, "'");
  const asked = ASKED.map((pattern) => pattern.exec(said)?.groups).find(Boolean);
  if (!asked || NOBODY.test(asked.who) || !life.coming) return null;
  const name = named();
  if (name && (marks.gone.has(name) || marks.quiet.has(name))) return null;
  const next = life.coming(life.today, addDays(life.today, 366))
    .find((one): one is Sure & { born: number; day: string } => one.birthday && !!one.born && !!one.day && (name ? one.person === name : casefold(one.who ?? '') === casefold(asked.who)));
  if (!next) return null;
  const { born, day } = next;
  const who = name ? firstOf(name) : (next.who ?? asked.who);
  const now = Number(life.today.slice(0, 4));
  const russian = ru.isCyrillic(question);
  const past = /^(?:was|did|было|исполнилось)$/iu.test(asked.time ?? '');
  const year = asked.n ? born + Number(asked.n) : Number(/(?:19|20)\d\d/u.exec(said)?.[0]) || (/next\s+year|следующем/iu.test(said) ? now + 1 : /last\s+year|прошлом/iu.test(said) ? now - 1 : null);
  if (past && year === null) return null; // "when I met Leo", and other times it can't count to
  const answered = (say: string): Reply => ({ kind: 'answer', say: russian ? say : `${say}${next.why ? ` ${next.why}` : ''}`, from: 'data', lines: [], rest: [], sure: true, apart: true });
  const turns = Number(day.slice(0, 4)) - born; // on the next birthday
  const on = (of: number) => (russian ? `${Number(day.slice(8, 10))} ${ru.OF_MONTHS[Number(day.slice(5, 7)) - 1]}${of === now ? '' : ` ${of}`}` : `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}${of === now ? '' : `, ${of}`}`);
  const many = (n: number) => `${n} ${ru.plural(n, 'год', 'года', 'лет')}`;
  const shown = ru.personRu(who).replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  if (year !== null) {
    const age = year - born;
    if (age < 0 || age > 110) return null;
    const over = `${year}${day.slice(4)}` < life.today;
    return answered(russian ? `${shown}: ${on(year)} ${over ? 'исполнилось' : 'исполнится'} ${many(age)}.` : `${who} ${over ? 'turned' : 'turns'} ${age} on ${on(year)}.`);
  }
  if (day === life.today) return answered(russian ? `${shown}: сегодня исполняется ${many(turns)}.` : `${who} turns ${turns} today.`);
  const later = russian ? `${on(Number(day.slice(0, 4)))} исполнится ${many(turns)}` : `turns ${turns} on ${on(Number(day.slice(0, 4)))}`;
  if (/^(?:will|would|does|будет|исполнится)$/iu.test(asked.time ?? '')) return answered(russian ? `${shown}: ${later}.` : `${who} ${later}.`);
  return answered(russian ? `${shown}: сейчас ${many(turns - 1)}, ${later}.` : `${who} is ${turns - 1}, and ${later}.`);
}
