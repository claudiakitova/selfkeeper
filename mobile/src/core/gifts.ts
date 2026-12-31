// What I gave somebody, and what I got: "What did I get Leo for Christmas?", "What did Mom give me for New Year?", «Что я
// подарила Лео на Новый год?». "Get" is a small word that thousands of messages have, so only a line about a gift answers:
// one of mine, or one from our chat, from the weeks around that holiday. Without one it says that nothing here tells it.
// What I gave somebody for a birthday has its own answer (party.ts), and so has what to give next (plan.ts). In English and Russian.
//
// Phone-only.

import { GAVE_ME } from './holds.ts';
import { askedOf, onDay, quote, sameName, tellable, tidy } from './again.ts';
import { careHidden, outOfTouch, type Entry, type Marks } from './ask.ts';
import { dayNumber } from './dates.ts';
import { kinOf, kinWords } from './kin.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import type { Person } from './life.ts';
import { firstOf, wordOf } from './names.ts';
import { calledNames } from './people.ts';
import { mentions } from './person.ts';
import { dayAsked } from './theday.ts';
import * as ru from './words.ts';

/** The holidays and days a gift is for, and what each is called. One with no day in the calendar is looked for by its word. */
const FOR: [pattern: string, en: string, russian: string][] = [
  ['christmas eve', 'Christmas Eve', 'Сочельник'],
  ['(?:last |this )?(?:christmas(?: day)?|xmas)|(?:прошлое |это )?рождество', 'Christmas', 'Рождество'],
  ["(?:last |this )?new year'?s?'?(?: eve| day)?|(?:прошлый |этот )?новый год", 'New Year', 'Новый год'],
  ["valentine'?s?(?: day)?|день (?:святого |св )?валентина|14 февраля", "Valentine's Day", 'День святого Валентина'],
  ["(?:international )?women'?s day|march 8|8 марта|восьмое марта", "Women's Day", '8 Марта'],
  ["mother'?s day|день матери", "Mother's Day", 'День матери'],
  ["father'?s day|день отца", "Father's Day", 'День отца'],
  ['my (?:(?:last|own|\\d{1,3}(?:st|nd|rd|th)) )*(?:birthday|b-?day)|(?:мой |прошлый )*день рождения', 'my birthday', 'день рождения'],
  ['easter|пасху', 'Easter', 'Пасху'],
  ['hanukkah|chanukah|хануку', 'Hanukkah', 'Хануку'],
  ["(?:our |the |my )?(?:wedding )?anniversary|(?:нашу )?годовщину", 'our anniversary', 'годовщину'],
  ["(?:our |the |my |his |her |their )?wedding|(?:нашу )?свадьбу", 'the wedding', 'свадьбу'],
  ["(?:my |his |her |the )?graduation|выпускной", 'the graduation', 'выпускной'],
];
const HOLIDAY = `(?:${FOR.map(([pattern]) => `(?:${pattern})`).join('|')})`;
const TIME = "(?:(?:in|on|of|back in|в|на) )?(?:last year|this year|(?:19|20)\\d\\d(?: год[ау])?|(?:the )?year before last|(?:two|three|four|five|\\d) years ago|a year ago|прошлом году|этом году|позапрошлом году)";
const START = '^(?:(?:and|so|but|а|и|ну) )*';
const re = (text: string) => new RegExp(`${START}(?:${text})$`, 'u');
/** "Get" that has nothing to do with a gift: "What did I get done for Christmas?" */
const GETS = '(?!(?:done|ready|home|sick|ill|up|into|in|from|for|to|out|rid|wrong|right|better|worse|through|away|back|on|off|stuck|started|together|at|by|with|before|after|during|over|around|here|there|a|an|the|this|that|so|as|it|last|in \\d)\\b)';
const WHO = "(\\p{L}[\\p{L}'-]*(?: \\p{L}[\\p{L}'-]*){0,2}?)";
const A_THING = '(?:what|which|what kind of|what sort of)(?: (?:christmas |new year )?(?:gifts?|presents?))?';
const ON = `(?: (?:for|on|at|over) ${HOLIDAY})`;
const AS_GIFT = '(?: (?:as|for) (?:an? )?(?:gift|present))?';
const [GAVE, GAVE_AT_ALL, GOT, GOT_FROM, GIFTS] = [
  re(`${A_THING} did (?:i|we) (?:give|get|gift|buy|send|bring|make|knit|wrap)(?: to)? ${GETS}${WHO}${AS_GIFT}${ON}(?: ${TIME})?`),
  re(`(?:${A_THING} did (?:i|we) (?:give|gift)(?: to)?|(?:what|which) (?:gifts?|presents?) did (?:i|we) (?:get|buy|send|bring|make)(?: for)?) ${GETS}${WHO}${AS_GIFT}(?: ${TIME})?`),
  re(`(?:${A_THING} did (?:i|we) (?:get|receive)|what (?:was|were|is) (?:my|our) (?:gifts?|presents?))(?: from (\\p{L}[\\p{L}'-]*(?: \\p{L}[\\p{L}'-]*){0,2}?))?${ON}(?: ${TIME})?`),
  re(`${A_THING} did ${WHO} (?:(?:give|gift)(?: to)? (?:me|us)${AS_GIFT}${ON}?|(?:get|buy|send|bring|make)(?: to)? (?:me|us)${AS_GIFT}${ON})(?: ${TIME})?`),
  re(`(?:what|which) (?:gifts?|presents?) did (?:i|we) (?:get|receive|(give))(?: ${TIME})?`),
];
const GIFT_RU = '(?:что|какой подарок|какие подарки)';
const TAIL_RU = `(?:(?: (?:на|в|к) ${HOLIDAY})|(?: ${TIME}))*`;
const [GAVE_RU, GOT_RU, GOT_FROM_RU] = [
  re(`${GIFT_RU}(?= .*(?:дарил|сделал))(?=.*(?<!\\p{L})(?:я|мы)(?!\\p{L}))(?!.*(?<!\\p{L})(?:мне|нам)(?!\\p{L}))(?: (?:я|мы|(?:по)?дарил\\p{L}*|сделал\\p{L}*))*${TAIL_RU}(?: (?!(?:на|в|к) )(\\p{L}[\\p{L}-]*(?: \\p{L}[\\p{L}-]*)??))?(?: (?:я|мы|(?:по)?дарил\\p{L}*|сделал\\p{L}*))*${TAIL_RU}`),
  re(`${GIFT_RU}(?: (?:мне|нам|(?:по)?дарили))+${TAIL_RU}`),
  re(`${GIFT_RU}(?= .*дарил)(?: (?:мне|нам|(?:по)?дарил[аи]?))*${TAIL_RU}(?: (?!(?:на|в|к|я|мы) )(\\p{L}[\\p{L}-]*(?: \\p{L}[\\p{L}-]*)??))(?: (?:мне|нам|(?:по)?дарил[аи]?))*${TAIL_RU}`),
];
const A_DAY = new RegExp(`^${HOLIDAY}(?: ${TIME})?$`, 'u');
const NOBODY = /^(?:he|she|they|him|her|them|it|you|i|we|me|someone|somebody|everyone|everybody|people|who|он|она|они|ему|ей|им|всем|кто|ты|тебе)$/u;

/** A line that is about a gift, not "I'll be present" or "I bought milk". */
const A_GIFT = /\b(?:gifts?|gifted|presents|(?:a|an|the|my|your|his|her|their|our|christmas|this|that|perfect|best|lovely|little) presents?|gave (?:me|him|her|them|you|it to))\b|(?<!\p{L})(?:подар(?!ил[аи]? (?:себе|время))\p{L}+|дарил\p{L}*)/iu;
const THANKS = /\b(?:thanks?|thank you|thx|love (?:it|them|the|my|your)|loved (?:it|them|the|my|your))\b|(?<!\p{L})(?:спасибо|благодар\p{L}+)/iu;
const TO_ME = /\b(?:gave|got|bought|sent|brought|made) (?:me|us)\b|\bfrom\b|\bi got\b|(?<!\p{L})(?:мне|нам) (?:по)?дар|(?:по)?дарил[аи]? (?:мне|нам)/iu;
/** "Dad got me a kettle", «мне подарили чайник»: a present to me that I tell them about is none to them. */
const GIVEN_ME = /(?<!\p{L})(?:gave|got|bought|sent|brought) (?:me|us)(?!\p{L})|(?<!\p{L})(?:мне|нам)(?!\p{L})[^.!?\n]*(?<!\p{L})(?:по)?дарил/iu;
/** What somebody says to me about a present of mine. */
const BY_YOU = /(?<!\p{L})(?:you (?:\p{L}+ )?(?:gave|got|bought|sent|brought|knitted|made) (?:me|us)|(?:ты|вы) (?:\p{L}+ )?(?:мне |нам )?(?:по)?дарил\p{L}*)(?!\p{L})/iu;
const NAME_GAVE = /(?<!\p{L})(\p{Lu}\p{L}+) (?:\p{L}+ )?(?:(?:по)?дарила?|gave (?:me|us|it))(?!\p{L})/gu;
/** Eugene is Евгений too: the same letters, but for u and v. */
const loose = (name: string): string => ru.nameKeys(name)[1].replace(/[vw]/gu, 'u');
const TELLS = kindsOf(['diary', 'my line', 'my note', 'Keep note', 'Facebook post', 'Instagram post', 'X post', 'Instagram story']);

/** A question about a gift, and a gift for somebody else, say nothing of one to me. */
const TO_YOU = /(?<!\p{L})(?:you|your|yours|u|ur|тебе|тебя|тво\p{L}+|вам|вас)(?!\p{L})/iu;
const KIN_TO = '(?:ему|ей|им|маме|папе|сестре|брату|мужу|жене|сыну|дочери|дочке|другу|подруге|бабушке|дедушке|тете|дяде)';
const TO_ANOTHER = new RegExp(`(?<!\\p{L})${KIN_TO} (?:\\p{L}+ )?в подарок|подар(?:ок|ки) (?:для (?!тебя|вас)|${KIN_TO}(?!\\p{L}))|(?:gifts?|presents?) for (?!you|u |your birthday|christmas|new year|the )\\p{L}+`, 'iu');
/** "Did my present arrive?" is about one to me. */
const MY_GIFT = /(?<!\p{L})(?:my|our|the|мой|мои|наш|наши) (?:\p{L}+ )?(?:gifts?|presents?|подар\p{L}+)|подар(?:ок|ки) от меня/iu;
const notToMe = (said: string): boolean => {
  const parts = said.split(/(?<=[.!?\n])/u).filter((part) => A_GIFT.test(part));
  return parts.length > 0 && parts.every((part) => (/\?\s*$/u.test(part) && !MY_GIFT.test(part)) || (!TO_YOU.test(part) && TO_ANOTHER.test(part)));
};
/** What they got themselves: "she gave me", «и мне их подарили». */
const GIVEN_THEM = /\bgave (?:me|him|her|them)\b|(?<!\p{L})(?:мне|нам|ему|ей|им) (?:\p{L}+ ){0,2}(?:по)?дарил\p{L}*|(?:по)?дарил\p{L}* (?:мне|нам|ему|ей|им)(?!\p{L})/giu;

type Asked = { mine: boolean; who: string | null; gifts?: true };
function asks(q: string): Asked | null {
  const gave = GAVE.exec(q) ?? GAVE_AT_ALL.exec(q) ?? GAVE_RU.exec(q);
  // "What presents did I get for Christmas?" names a day, and nobody
  if (gave && !(gave[1] && A_DAY.test(gave[1]))) return { mine: true, who: gave[1] ?? null };
  const gifts = GIFTS.exec(q);
  if (gifts) return { mine: !!gifts[1], who: null, gifts: true };
  const got = GOT_RU.exec(q) ?? GOT.exec(q) ?? GOT_FROM.exec(q) ?? GOT_FROM_RU.exec(q);
  return got ? { mine: false, who: got[1] ?? null } : null;
}

export function aboutGifts(question: string, all: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const q = tidy(question);
  if (!/\b(?:give|get|gift|gifts|present|presents|buy|send|bring|make|knit|wrap|receive)\b|дар/u.test(q)) return null;
  const asked = asks(q);
  if (!asked || (asked.who && NOBODY.test(asked.who))) return null;
  const russian = ru.isCyrillic(question);
  const name = asked.who ? named() : null;
  const occasion = FOR.find(([pattern]) => new RegExp(`(?<!\\p{L})(?:${pattern})(?!\\p{L})`, 'u').exec(q));
  if (!asked.who && !occasion && !asked.gifts) return null;
  const birthday = occasion?.[1] === 'my birthday';
  if (birthday && asked.mine) return null;
  // who isn't in my chats is called as I typed it
  const called = name ? firstOf(name) : (asked.who ?? '').replace(/^(?!my |our |his |her |their |the |мо|на)\p{Ll}/u, (letter) => letter.toUpperCase());
  const life = name ? askedOf(all, [name]) : all;
  const times = occasion ? dayAsked(question, life.today, birthday ? (life.birthday?.('me') ?? null) : null) : null;
  const days = (times?.itself ?? times?.groups.flat() ?? []).map(dayNumber);
  const year = /\b(?:19|20)\d\d\b/u.exec(q)?.[0] ?? (/last year|прошлом году/u.test(q) ? String(Number(life.today.slice(0, 4)) - 1) : null);
  const word = occasion && !days.length ? new RegExp(`(?<!\\p{L})(?:${occasion[0].replace(/\(\?:our \|the[^)]*\)\?/gu, '')})(?!\\p{L})`, 'iu') : null;
  // each day of my life is held against them once: twenty birthdays against every message there is would be millions of dates
  const looked = new Map<string, boolean>();
  const near = (day: string): boolean => {
    let is = looked.get(day);
    if (is === undefined) { const at = dayNumber(day); looked.set(day, (is = days.some((on) => at - on >= -21 && at - on <= 14))); }
    return is;
  };
  const then = (day: string, text: string) => day.length === 10 && day <= life.today && (days.length ? near(day) : (!year || day.startsWith(year)) && (!word || word.test(text)));
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const fine = (entry: Entry) => !hide?.(entry) && tellable(life, entry.text);

  // "the scarf you gave me", «ношу плащ, Вера подарила»: said to me, and given by me
  const me = life.me?.name?.split(' ')[0] ?? null;
  const fromMe = (said: string): boolean => BY_YOU.test(said) || (!!me && [...said.matchAll(NAME_GAVE)].some(([, who]) => sameName(me, who) || loose(me) === loose(who)));

  const lines: Entry[] = [];
  const own = life.found.filter((entry) => TELLS.has(entry.kind) && A_GIFT.test(entry.text) && then(entry.day, entry.text) && TO_ME.test(entry.text) !== asked.mine && fine(entry));
  if (name) {
    const kin = kinOf(wordOf(name));
    const person = life.people.find((one) => one.name === name) ?? { name, group: false };
    lines.push(...mentions(own, { name, group: false, also: [...calledNames(life.mine, person, life.people as unknown as readonly Person[]), ...(kin ? kinWords(kin) : [])] }));
  } else if (!asked.who) lines.push(...own);
  if (!asked.who || name) {
    const from = (who: string) => (name ? who === name : !outOfTouch(marks, who));
    // "thank you for the gift" is said by the one who got it, and "he gave me a pill" by the one who gave me nothing
    for (const { person, day, said } of life.toThem?.() ?? []) if (from(person) && then(day, said) && A_GIFT.test(said) && THANKS.test(said) !== asked.mine && !(asked.mine && GIVEN_ME.test(said))) lines.push({ day, kind: 'chat', text: `Me to ${firstOf(person)}: “${said}”` });
    for (const { person, day, said, wrote } of life.theirs ?? life.pairs) if (from(person) && then(wrote ?? day, said) && A_GIFT.test(asked.mine ? said : said.replace(GIVEN_THEM, '')) && THANKS.test(said) === asked.mine && (asked.mine || (!fromMe(said) && !notToMe(said)))) lines.push({ day: wrote ?? day, kind: 'chat', text: `${firstOf(person)}: “${said}”` });
  }
  // "Priya gave me a teapot, and Leo carried it up the stairs": hers, and not his
  const another = (text: string): boolean => { const gives = [...text.matchAll(GAVE_ME)].map(([, who]) => who); return !!name && gives.length > 0 && !gives.some((who) => sameName(name, who) || kinOf(who) !== null || /^(?:He|She|They|Он|Она|Они)$/u.test(who)); };
  const told = lines.filter((entry) => entry.kind === 'chat' || asked.mine || !another(entry.text)).filter((entry) => entry.kind !== 'chat' || fine(entry)).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const [first] = told;
  if (first) {
    const on = onDay(first.day, russian);
    const upper = `${on.slice(0, 1).toUpperCase()}${on.slice(1)}`;
    const say = first.kind === 'chat' ? `${upper}, ${first.text}` : russian ? `${upper}, мои слова: ${quote(first.text, true, 25)}` : `${upper} I wrote: ${quote(first.text, false, 25)}`;
    return { kind: 'answer', say, from: first.kind === 'chat' ? 'chats' : first.kind === 'diary' ? 'diary' : first.kind.endsWith('note') ? 'note' : 'mine', lines: told.slice(1, 4), rest: [], sure: true, ...(occasion ? { ruled: true as const } : {}), day: first.day };
  }
  const [, en, inRu] = occasion ?? [];
  const inYear = year ? (russian ? ` в ${year} году` : ` in ${year}`) : /\blast (?:christmas|xmas|new year)/u.test(q) ? ' last time' : '';
  if (russian) {
    return { kind: 'unknown', why: !asked.mine && called && ru.declines(called) ? `О подарке${inRu ? ` на ${inRu}` : ''} от ${ru.personRu(called, 1)}${inYear} здесь ничего не написано.` : asked.mine || asked.who ? `О таком подарке${inRu ? ` на ${inRu}` : ''}${inYear} здесь ничего нет.` : `О подарках мне${inRu ? ` на ${inRu}` : ''}${inYear} здесь ничего не написано.`, rest: [], sure: true };
  }
  const forIt = en ? ` for ${en}` : '';
  const what = asked.mine ? `what${asked.gifts ? ' gifts' : ''} I gave${called ? ` ${called}` : ''}` : asked.who ? `what ${called} gave me` : `what${asked.gifts ? ' gifts' : ''} I got`;
  return { kind: 'unknown', why: `Nothing here says ${what}${forIt}${inYear}.`, rest: [], sure: true };
}
