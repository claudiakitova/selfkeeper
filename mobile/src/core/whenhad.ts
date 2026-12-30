// "When did I have pneumonia?", «Когда у меня была пневмония»: the note that is called by it, and not the last line that only has the word.
//
// In English and Russian. Phone-only.

import type { Entry, Marks } from './ask.ts';
import { careHidden } from './ask.ts';
import { dayNumber } from './dates.ts';
import { kinOf } from './kin.ts';
import { fromOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { headOf } from './nearest.ts';
import * as ru from './words.ts';

const HAD = /^(?:(?:so|and) )?when (?:did|have) i (?:have|had|get|got|catch|caught|come down with|suffer from) (?:my |the |a |an |acute |bad )*(\p{L}{5,})$/iu;
const HAD_RU = /^(?:(?:а|и) )?когда (?:у меня (?:был[аои]?|случил(?:ся|ась|ось|ись)|началс?\p{L}*)|я (?:пере|за)?бол(?:ел|ела|ел[аи] с)) (?:остр\p{L}+ |тяжел\p{L}+ )?(\p{L}{5,})$/iu;
const ILLNESS = /^\p{L}*(?:itis|osis|emia|pathy|algia|oma|ache|pneumonia|migraines?|infection|poisoning|concussion|fracture|appendicitis|shingles|asthma|ulcer|ит(?:а|ом|е)?|оз(?:а|ом|е)?|ия|ии|пневмони\p{L}|мигрен\p{L}|отравлени\p{L}|сотрясени\p{L}|перелом\p{L}*|инфекци\p{L}|астм\p{L}|язв\p{L})$/iu;

/** The bones of such a word in either alphabet: «бронхит» and "bronchitis", «пневмония» and "pneumonia". */
function bones(word: string): string {
  const low = ru.isCyrillic(word) ? ru.nameKeys(word.toLowerCase())[0] : word.toLowerCase().replace(/ch/gu, 'h').replace(/ph/gu, 'f').replace(/eu/gu, 'ev').replace(/c(?=[iey])/gu, 'ts').replace(/c/gu, 'k');
  return low.replace(/[aeiouy']/gu, '').replace(/(.)\1+/gu, '$1').replace(/g/gu, 'h');
}
const alike = (a: string, b: string): boolean => { const [one, two] = [bones(a), bones(b)].sort((x, y) => x.length - y.length); return one.length > 3 && two.startsWith(one) && two.length - one.length < 3; };

/** An attack is had more than once, so the last one is told, and only from a line that is mine and speaks of me. */
const ATTACKS: [asked: RegExp, said: RegExp][] = ([
  ['(?:panic|anxiety) attacks?|паническ\\p{L}+ атак\\p{L}*', '(?:panic|anxiety) attacks?|паническ\\p{L}+ атак\\p{L}*|паничк\\p{L}+'],
  ['asthma attacks?|приступ\\p{L}* астмы', 'asthma attacks?|приступ\\p{L}* астмы'],
  ['heart attack|инфаркт\\p{L}*', 'heart attack|инфаркт\\p{L}*'],
] as const).map(([asked, said]) => [new RegExp(`^(?:(?:so|and|а|и) )?(?:when (?:did i (?:last )?have|was) (?:a|an|my)(?: (last|first))? (?:${asked})|(?:did|have) i (?:ever )?(?:have|had) (?:a|an|any)? ?(?:${asked})|когда у меня (?:был[аи]?|случил\\p{L}+) (?:(?:последн|перв)\\p{L}+ )?(?:${asked})|(?:был[аи]? ли у меня|у меня был[аи]?) (?:${asked}))$`, 'iu'), new RegExp(`(?<!\\p{L})(?:${said})(?!\\p{L})`, 'iu')] as [RegExp, RegExp]);
const OF_ME = /(?<!\p{L})(?:i|i'm|i've|my|me|я|мне|меня|мо[йяеи]|у меня)(?!\p{L})/iu;
const OF_ANOTHER = /(?<!\p{L})(?:his|her|he|she|their|your|him|if|almost|nearly|не|его|е[её]|он|она|их|чуть|почти|если)(?!\p{L})/iu;
function whenAttacked(q: string, life: LeadLife, marks: Marks): Reply | null {
  const which = ATTACKS.find(([asked]) => asked.test(q));
  if (!which) return null;
  const hide = careHidden(marks, q, life.today);
  const parts = (entry: Entry) => entry.text.replace(/[’‘]/gu, "'").split(/(?<=[.!?…;:\n])\s+/u);
  const tells = (part: string) => which[1].test(part) && !OF_ANOTHER.test(part) && !/\?\s*$/u.test(part);
  // a note of mine that is called just that, with nobody of mine in it, is about me: "Heart attack: On the stairs. A neighbor called for help"
  const first = new Set(life.people.map(({ name }) => firstOf(name).toLowerCase()));
  const titled = (entry: Entry) => entry.kind === 'my note' && headOf(entry.text).replace(which[1], '').trim() === '' && !(entry.text.match(/\p{L}+/gu) ?? []).some((word) => kinOf(word) !== null || first.has(word.toLowerCase()));
  const those = life.found.filter((entry) => ['my note', 'Keep note', 'my line', 'diary'].includes(entry.kind) && entry.day <= life.today && !hide?.(entry) && parts(entry).some(tells));
  const its = those.filter((entry) => OF_ME.test(entry.text) || titled(entry));
  const russian = ru.isCyrillic(q);
  if (!its.length && those.length) return { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: those.slice(-3), sure: true, settled: true };
  if (!its.length) return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says that I had one.', rest: [], sure: true, settled: true };
  const order = /first|перв/iu.test(q) ? its : [...its].reverse();
  // the sentence that says it, and not only the beginning of a long line
  const told = { ...order[0], text: headOf(order[0].text).length < 90 && which[1].test(headOf(order[0].text)) ? order[0].text : parts(order[0]).find(tells) ?? order[0].text };
  return { kind: 'answer', from: fromOf(order[0]), say: phrase(told, russian), lines: order.slice(0, 3), rest: order.slice(3, 8), sure: true, ruled: true };
}

export function whenHad(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const attacked = whenAttacked(q, life, marks);
  if (attacked) return attacked;
  const what = (HAD.exec(q) ?? HAD_RU.exec(q))?.[1].toLowerCase();
  if (!what || !ILLNESS.test(what)) return null;
  const russian = ru.isCyrillic(what);
  const typed = ru.typedName(what);
  const hide = careHidden(marks, question, life.today);
  // «пневмонией» and "pneumonia" are the same word in two alphabets
  const same = (word: string) => word.toLowerCase() === what || ru.nameHasTyped(word, typed) || (ru.isCyrillic(word) !== russian && alike(word, what));
  const names = new Set(life.people.filter(({ group }) => !group).map(({ name }) => firstOf(name).toLowerCase()));
  const told: Entry[] = life.found.filter((entry) => {
    if ((entry.kind !== 'my note' && entry.kind !== 'Keep note') || entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) return false;
    const words = headOf(entry.text).match(/\p{L}[\p{L}'’-]*/gu) ?? [];
    // "after my pneumonia" is another day
    return words.some((word, i) => same(word) && !/^(?:after|since|from|post|после|от)$/iu.test(words[i - 1] ?? '') && !/^(?:recover\p{L}*|anniversary|years?|months?)$/iu.test(words[i + 1] ?? '')) && !words.some((word) => names.has(word.toLowerCase().replace(/['’]s$/u, '')) || kinOf(word.toLowerCase().replace(/['’]s$/u, '')) !== null);
  });
  if (!told.length || dayNumber(told[told.length - 1].day) - dayNumber(told[0].day) > 120) return null; // twice is told by the rule that counts
  const [first] = told;
  return { kind: 'answer', from: fromOf(first), say: phrase(first, ru.isCyrillic(question) || russian), lines: told.slice(0, 3), rest: [], sure: true, ruled: true };
}
