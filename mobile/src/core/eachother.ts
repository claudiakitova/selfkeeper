// "How do Mom and I say good night", "how do we greet each other, me and Omar", «как мы с мамой здороваемся»: a greeting asked of both of us.
// greeting.ts reads the question about one of us and counts; here is only who is meant when it is "we", and saying.ts tells both sides one
// after the other. "The boiler broke last night" shares a word with the question and says nothing of it.
//
// In English and Russian. Phone-only.

import { ALSO_EN, ALSO_RU, BYE_EN, HABIT_EN, HABIT_RU, HI_EN, HI_RU, NIGHT_EN, tidied, type Kind } from './greeting.ts';

export type BothAsked = { who: string; kind: Kind; morning: boolean; past: boolean; habit: boolean };

/** Without "the day": how Omar and I start it is breakfast. */
const TALK = '(?:(?:our|the|all|every|each|new|up|off) )*(?:messages?|texts?|chats?|conversations?|convos?|dms?|letters?)';
const ACT_EN: [Kind, string][] = [
  ['hi', `greet|(?:say|send|write|text|wish) (?:a )?(?:${HI_EN})|(?:start|begin|open|initiate) ${TALK}`],
  ['night', `(?:say|send|write|text|wish) (?:a )?(?:${NIGHT_EN})`],
  ['bye', `(?:say|send|write|text) (?:a )?(?:${BYE_EN})|sign off(?: ${TALK})?|(?:end|finish|close|wrap up) ${TALK}`],
];
const ME = '(?:me|i|myself)';
const AND = '(?:and|n|&|with|plus)';
const [WHO, WHO_ELSE] = ['(?<who>.+?)', '(?<other>.+?)'];
const OUR_EN: [Kind, string][] = [['hi', 'greetings?|hellos?'], ['night', 'good ?nights?'], ['bye', 'good ?byes?']];
const PATTERNS: [Kind, RegExp][] = [
  // "how do Mom and I say good night", "what do me and Omar say when we greet"
  ...ACT_EN.map(([kind, act]): [Kind, RegExp] => [kind, new RegExp(`^(?:how|what|in what way|with what words?|which words) (?:(?:do|does|did) )?(?:${ME} ${AND} ${WHO}|${WHO_ELSE} ${AND} ${ME}) (?:say (?:when we|to) )?(?:${act})$`, 'u')]),
  // "how do we greet each other, me and Omar"
  ...ACT_EN.map(([kind, act]): [Kind, RegExp] => [kind, new RegExp(`^(?:how|what|in what way|with what words?|which words) (?:(?:do|did) )?we (?:say (?:when we|to) )?(?:${act}) (?:(?:me|i|myself) ${AND} ${WHO}|(?:with )?${WHO_ELSE} ${AND} ${ME}|with (?<third>.+?))$`, 'u')]),
  ...OUR_EN.map(([kind, noun]): [Kind, RegExp] => [kind, new RegExp(`^what(?:'?s| is| are) our (?:own |common |favorite )?(?:${noun}) (?:${ME} ${AND} ${WHO}|with ${WHO_ELSE})$`, 'u')]),
];
const EACH_EN = /(?<!\p{L})(?:(?:to|with) )?(?:each other'?s?|one another|eachother)(?!\p{L})/gu;
const EACH_RU = /(?<!\p{L})(?:друг (?:с |со |к )?друг(?:а|у|ом)|вдво[её]м|взаимно)(?!\p{L})/gu;

const TALK_RU = '(?:(?:наши|свои|все|новые|каждый|каждую|наш|нашу|свой|новый|новую) )*(?:сообщени[ея]|переписк[уи]|чаты?|разговоры?|бесед[уы]|письм[оа]|смс|общение)';
const NIGHT_RU = '(?:спокойной|доброй|сладких|хорошей|приятных) (?:ночи|снов)';
const BYE_RU = 'пока|до свидания|до встречи|до завтра';
/** What we do, and what we did day after day; how a chat once began is another question. */
const ACT_RU: [Kind, string, string][] = [
  ['hi', `здороваемся|приветствуем|(?:говорим|пишем|желаем) (?:${HI_RU})|(?:начинаем|открываем) ${TALK_RU}`, `здоровались|приветствовали|(?:говорили|писали|желали) (?:${HI_RU})`],
  ['night', `(?:желаем|говорим|пишем) ${NIGHT_RU}|прощаемся (?:на ночь|перед сном)`, `(?:желали|говорили|писали) ${NIGHT_RU}|прощались (?:на ночь|перед сном)`],
  ['bye', `прощаемся|(?:говорим|пишем) (?:${BYE_RU})|(?:заканчиваем|завершаем) ${TALK_RU}`, `прощались|(?:говорили|писали) (?:${BYE_RU})`],
];
const the = (source: string): RegExp => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'u');
const [NOW_RU, THEN_RU] = [ACT_RU.map(([kind, now]) => [kind, the(now)] as const), ACT_RU.map(([kind, , then]) => [kind, the(then)] as const)];
/** «Желаем с мамой спокойной ночи»: the other one may stand in between. */
const BETWEEN_RU = new RegExp(`(?<!\\p{L})(?<does>(?:желае|говори|пише|начинае|открывае|заканчивае|завершае)м|(?:желал|говорил|писал)и) (?<who>(?:\\p{L}+ ){1,4}?)(?<what>${NIGHT_RU}|${HI_RU}|${BYE_RU}|${TALK_RU})(?!\\p{L})`, 'u');

/** Whom I greet and am greeted by in a question about both of us, or null. */
export function bothAsked(typed: string, russian: boolean): BothAsked | null {
  if (!russian) {
    if (!/^(?:how(?! often)|what|in what|which|with what)/u.test(typed)) return null; // how often is another question
    const plain = tidied(typed.replace(ALSO_EN, ' ').replace(EACH_EN, ' '));
    const q = tidied(plain.replace(HABIT_EN, ' ')).replace(/ (?:and|or) (?:hi|hello|bye)(?!\p{L})/u, '');
    for (const [kind, is] of PATTERNS) {
      const its = is.exec(q)?.groups;
      const who = its?.who ?? its?.other ?? its?.third;
      if (!who || /^(?:i|we|you|it|both|all)$/u.test(who)) continue;
      const past = /(?<!\p{L})did(?!\p{L})/u.test(q);
      return past && /(?<!\p{L})(?:start|begin|open|initiate|end|finish|close|wrap up)(?!\p{L})/u.test(q) ? null : { who, kind, morning: /(?<!\p{L})(?:morning|gm)(?!\p{L})/u.test(q), past, habit: q !== plain };
    }
    return null;
  }
  const plain = tidied(typed.replace(ALSO_RU, ' ').replace(EACH_RU, ' '));
  const q = tidied(plain.replace(HABIT_RU, ' '));
  const how = /^(?:как(?:ими словами| именно)?|чем|с чего) /u.exec(q)?.[0];
  if (!how) return null;
  const rest = q.slice(how.length).replace(BETWEEN_RU, '$<does> $<what> $<who>');
  const now = NOW_RU.find(([, is]) => is.test(rest));
  const [kind, is] = now ?? THEN_RU.find(([, then]) => then.test(rest)) ?? [];
  if (!kind || !is) return null;
  const others = tidied(rest.replace(is, ' '));
  // «как мы желаем маме спокойной ночи» is said to her by all of us
  if (!/(?<!\p{L})(?:с|со|и)(?!\p{L})/u.test(others)) return null;
  const who = tidied(others.replace(/(?<!\p{L})(?:мы|я|и|с|со|оба|обе)(?!\p{L})/gu, ' '));
  return who ? { who, kind, morning: /утр/u.test(is.exec(rest)?.[0] ?? ''), past: !now, habit: q !== plain } : null;
}

const SAYS: Record<Kind, RegExp> = (() => {
  const said = "(?:say|says|said|saying|wish\\p{L}*|kiss\\p{L}*|text\\p{L}*|writ\\p{L}+|wrote|send\\p{L}*|sent|tell\\p{L}*|told)(?: \\p{L}+){0,3}";
  const saidRu = '(?:жела|говор|пиш|писа|сказа|скаж|цел)\\p{L}*(?: \\p{L}+){0,3}';
  return {
    hi: new RegExp(`(?<!\\p{L})(?:greet\\p{L}*|${said} (?:hi|hey|hello|good morning)|здорова\\p{L}{3,}|приветству\\p{L}+|${saidRu} (?:привет|доброе утро|доброго утра))(?!\\p{L})`, 'iu'),
    night: new RegExp(`(?<!\\p{L})(?:${said} (?:good ?night|sweet dreams)|${saidRu} (?:спокойной|доброй) ночи|(?:спокойной|доброй) ночи ${saidRu})(?!\\p{L})`, 'iu'),
    bye: new RegExp(`(?<!\\p{L})(?:${said} (?:good ?bye|bye)|прощае(?:мся|тся)|прощались|${saidRu} (?:пока|до свидания))(?!\\p{L})`, 'iu'),
  };
})();
/** "Theo and I say good night by flashing our porch lights": a line that tells how it is done, where no message shows it. */
export const tellsHow = (kind: Kind, text: string): boolean => SAYS[kind].test(text);

/** "How do I start my messages to her" asks for the words. When it once began, "my first message" and "how did our chat start" don't. */
export const asksWords = (asked: { past: boolean } | null, typed: string): boolean => !!asked && !asked.past && !/(?<!\p{L})(?:first|перв\p{L}+|впервые)(?!\p{L})/u.test(typed);
