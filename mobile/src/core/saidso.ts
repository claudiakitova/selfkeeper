// Words like "love you" and "sorry", and any words in quotation marks: how often they were written, when last, and whether ever.
// "When did I last tell Mom I love her?", "Has Mom ever said she loves me?", "How often did I say sorry?", "How often did I
// write 'on my way'?", «Как часто дедушка писал «приезжай»?». The one named in the question is who "she" and "he" are in it.
// Counted in the same words as "Does Leo love me?" (self.ts), so two questions never give two numbers.
//
// And whose love a question asks about when nothing of theirs is here: "Does Dad love me?" with no chat with Dad is told that
// his messages aren't here yet, and not "Nothing here says so".
//
// Phone-only.

import { hurts } from './gentle.ts';
import { careOf } from './chapters.ts';
import { count, joined, thousands, when } from './dates.ts';
import { kinOf } from './kin.ts';
import { clip, type LeadLife, type Reply } from './lead.ts';
import type { Entry, Marks } from './ask.ts';
import { isEveryday } from './meant.ts';
import { answered, closest, LOVE, MISS, mineTo, THANKS, theirsTo, times, toolsOf, warm } from './self.ts';
import { START } from './plan.ts';
import { casefold } from './text.ts';
import { upper } from './theday.ts';
import type { Pair } from './twin.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(text, 'u');

// ---------- the words ----------

/** What was said: by its meaning, in both languages, or the words themselves (`words`). */
type Said = { says: (text: string) => boolean; en: string; ru: string; words?: string };
const by = ({ says, en, ru: russian }: { says: RegExp; en: string; ru: string }): Said => ({ says: (text) => says.test(text), en, ru: russian });
const LOVED = by(LOVE);
const MISSED = by(MISS);
const THANKED = by(THANKS);
const SORRY = by({ says: /(?<!\p{L})(?:sorry|прости(?:те)?|извини(?:те)?|сорри)(?!\p{L})/iu, en: 'sorry', ru: 'прости' });
const PROUD = by({ says: /(?<!\p{L})(?:proud of (?:you|u|ya)(?!\p{L})|горжусь (?:тобой|вами)|тобой горжусь)/iu, en: 'proud of you', ru: 'горжусь тобой' });

/** «В переписке с мамой от меня»; a Cyrillic name that has no cases here stands in brackets. */
const inOurs = (them: string) => (ru.declines(them) ? `В переписке с ${ru.personRu(them, 2)} от меня` : `В моих сообщениях (${ru.personRu(them)})`);

/** Letters and numbers only, for looking for words in a message. */
export const bareOf = (text: string) => casefold(text).replace(/ё/gu, 'е').replace(/[’‘`´]/gu, "'").replace(/[^\p{L}\p{N}'\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();
const inText = (text: string, phrase: string) => ` ${bareOf(text)} `.includes(` ${phrase} `);
/** What words in quotation marks look for: "love you" and «люблю» are the same words, as in "Does Leo love me?". */
export function saying(phrase: string): Said {
  const words = bareOf(phrase);
  if (/^(?:i )?love (?:you|u|ya)$|^(?:я )?(?:тебя )?люблю(?: тебя)?$/u.test(words)) return LOVED;
  if (/^(?:i )?miss (?:you|u|ya)$|^(?:я )?скучаю$/u.test(words)) return MISSED;
  if (/^(?:i'm |i am |im )?(?:so )?sorry$|^(?:прости|извини)(?:те)?(?: меня)?$/u.test(words)) return SORRY;
  if (/^(?:thank you|спасибо)$/u.test(words)) return THANKED;
  if (/^(?:i'm |i am |im )?(?:so )?proud of (?:you|u)$|^горжусь тобой$/u.test(words)) return PROUD;
  return { says: (text) => inText(text, words), en: clip(phrase.trim(), 24), ru: clip(phrase.trim(), 24), words };
}

// ---------- what is asked ----------

/** `who`: whose words, null for mine and '*' for anybody's. `to`: whom I wrote them to. `end`: the last time or the first. */
type Asked = { who: string | null; to: string | null; said: Said; end: 'last' | 'first' | null; often: boolean; /** nobody put them in quotation marks */ loose?: true };

const NAME = "(?:my )?[\\p{L}][\\p{L}'-]*(?: [\\p{L}][\\p{L}'-]*)??";
const AD = '(?: (?:ever|already|actually|really|last|first|just|even|once|also|usually|still))*';
const SAY = '(?:say|said|tell|told|write|wrote|written|text|texted|send|sent|message|messaged)';
const TAIL = '(?: (?:last|first|ever|before|for the (?:last|first) time|recently|so far|in (?:our|the|a) (?:chats?|messages?)))*';
const FRAMES: [RegExp, often: boolean][] = [
  [re(`${START}how (?:often|many times)(?: (?:did|do|does|have|has))? (?<who>${NAME})${AD} (?<rest>(?:${SAY}|apologi[sz]ed?|thank(?:ed)?)(?: .+?)?)${TAIL}$`), true],
  [re(`${START}when(?:'s| was| is)? the (?:very )?(?<time>last|first) time (?:that |when )?(?<who>${NAME})${AD} (?<rest>(?:${SAY}|apologi[sz]ed?|thank(?:ed)?)(?: .+?)?)$`), false],
  [re(`${START}when (?:did|has|have) (?<who>${NAME})${AD} (?<rest>(?:${SAY}|apologi[sz]ed?|thank(?:ed)?)(?: .+?)?)${TAIL}$`), false],
  [re(`${START}(?:did|has|have|had|does|do) (?<who>${NAME})${AD} (?<rest>(?:${SAY}|apologi[sz]ed?|thank(?:ed)?)(?: .+?)?)${TAIL}$`), false],
];
const WE = '(?:i|he|she|they)';
const VERY = "(?:i'm|im|i am|he's|she's|they're|is|am|are|was|were|really|so|very|still|always|do|does|truly)";
const MORE = '(?: (?:too|so much|very much|a lot|back))*';
const WHOM = `(?<whom>${NAME})`;
const MEANT: [RegExp, Said][] = [
  [re(`^(?:${WE} )?(?:${VERY} )*(?:love|loves|loved|luv) ${WHOM}${MORE}$`), LOVED],
  [re(`^(?:${WE} )?(?:${VERY} )*(?:miss|misses|missed) ${WHOM}${MORE}$`), MISSED],
  [re(`^(?:${WE} )?(?:${VERY} )*proud of ${WHOM}$`), PROUD],
  [re(`^(?:${WE} )?(?:${VERY} )*sorry$`), SORRY],
  [re('^(?:a |the )?(?:thank you|thank u|thx)(?: (?:so|very) much)?$'), THANKED],
];
const ANYBODY = /^(?:my )?(?:anyone|anybody|someone|somebody|people|everyone|everybody|others|friends?|family)$/u;
/** Nobody's name: the question goes on to the others. */
const NOBODY = /^(?:you|u|he|she|it|we|they|this|that|there|who|which|what|the|a|an|him|her|them|us|me|myself|u|ur|your|his|their|our|to|not|no|nobody|god|jesus|allah|buddha|universe|world|life|love|selfkeeper|siri|chatgpt|claude|my (?!\p{L})|я|ты|он|она|оно|мы|вы|они|кто|что|это|бог|жизнь|мир|никто|всех|все|его|ее|их|меня|мне|нас)(?!\p{L})/u;

const low = (question: string) => casefold(question).replace(/[’‘`´]/gu, "'").replace(/ё/gu, 'е').replace(/[?!.,;:…()«»“”„"]/gu, ' ').replace(/\s+/gu, ' ').trim();
/** The question with "@" for what stands in quotation marks, and those words. */
function parted(question: string): { q: string; quoted: string | null } {
  const found = /["“«„”]\s*(\S.*?)\s*["”»“]|(?<![\p{L}\p{N}])['‘’`]\s*(\S.*?)\s*['’‘`](?!\p{L})/u.exec(question);
  if (!found) return { q: low(question), quoted: null };
  return { q: low(`${question.slice(0, found.index)} @ ${question.slice(found.index + found[0].length)}`), quoted: found[1] ?? found[2] };
}

type WhoIs = (name: string) => string | null;
/** Whom "her" means after "tell Mom": nobody else but her. `me`: the one spoken of must be me. */
const goesTo = (whom: string | undefined, to: string | null, whoIs: WhoIs) => whom === undefined || /^(?:you|u|ya|yall)$/u.test(whom) || (to !== null && /^(?:him|her|them)$/u.test(whom)) || (!NOBODY.test(whom) && !!whoIs(whom) && (to === null || whoIs(whom) === whoIs(to)));

/** "Is Mom proud of me?", «Дедушка гордится мной?»: only words can tell. */
const IS_PROUD = re(`${START}(?:is|was) (?<who>${NAME})(?: (?:really|actually|truly|still|ever|even))* proud of me$`);
const IS_PROUD_RU = [re(`${START}(?:гордится|гордил(?:ся|ась)) ли (?:мной )?(?<who>\\p{L}+(?: \\p{L}+)??)(?: мной)?$`), re(`${START}(?<who>\\p{L}+(?: \\p{L}+)??) (?:(?:мной|правда|действительно) )*(?:гордится|гордил(?:ся|ась))(?: мной)?$`)];

function english(q: string, quoted: string | null, whoIs: WhoIs): Asked | null {
  const proud = IS_PROUD.exec(q)?.groups?.who;
  if (proud) return NOBODY.test(proud) ? null : { who: ANYBODY.test(proud) ? '*' : proud, to: null, said: PROUD, end: null, often: false };
  for (const [frame, often] of FRAMES) {
    const found = frame.exec(q);
    if (!found) continue;
    const { who, rest, time } = found.groups as { who: string; rest: string; time?: string };
    const mine = who === 'i';
    const anybody = ANYBODY.test(who);
    if (!mine && !anybody && NOBODY.test(who)) return null;
    const end = often ? null : ((time ?? (/^when/u.test(q) ? / (last|first)(?: |$)/u.exec(q.replace(/ @ .*$/u, ''))?.[1] : null)) as 'last' | 'first' | null) ?? null;
    const asked = (said: Said, to: string | null, loose?: true): Asked => ({ who: mine ? null : anybody ? '*' : who, to: mine && to && !ANYBODY.test(to) ? to : null, said, end, often, ...(loose ? { loose } : {}) });
    const sorry = /^apologi[sz]ed?(?: to (?<to>.+))?$/u.exec(rest);
    const thanked = /^thank(?:ed)?(?: (?<to>.+))?$/u.exec(rest);
    if (sorry || thanked) {
      const to = (sorry ?? thanked)?.groups?.to ?? null;
      if (to && !re(`^${NAME.replace('??', '?')}$`).test(to)) return null;
      if (mine ? to && NOBODY.test(to) : to && !/^(?:to )?me$/u.test(to)) return null;
      return asked(sorry ? SORRY : THANKED, to);
    }
    // "tell Mom that I love her", "say sorry to Leo", "write 'on my way' to Anna"
    const words = rest.replace(/^\p{L}+ ?/u, '');
    for (const split of [re(`^(?:(?:to )?(?<to>me|us|${NAME}) )??(?:(?:that|how much) )?(?<phrase>.+?)(?: to (?<to2>me|us|${NAME.replace('??', '?')}))?$`)]) {
      // every way to part the name from the words: "Mom I love her", "Anna Berg I love her"
      const parts = words.split(' ');
      for (let n = 0; n <= Math.min(3, parts.length - 1); n++) {
        const [head, tail] = [parts.slice(0, n).join(' ').replace(/^to /u, ''), parts.slice(n).join(' ')];
        const cut = split.exec(tail);
        if (!cut?.groups) continue;
        const body = (n ? tail : cut[0]).replace(/^(?:that|how much) /u, '');
        const ends = / to (me|us|\p{L}[\p{L}'-]*(?: \p{L}[\p{L}'-]*)?)$/u.exec(body);
        const phrase = ends ? body.slice(0, ends.index) : body;
        const to = ends?.[1] ?? (head || null);
        if (mine ? to && !ANYBODY.test(to) && NOBODY.test(to) : to && !/^(?:me|us)$/u.test(to)) continue;
        if (phrase === '@' && quoted) return asked(saying(quoted), to);
        for (const [means, said] of MEANT) {
          const meant = means.exec(phrase);
          if (!meant) continue;
          const whom = meant.groups?.whom;
          if (mine ? !goesTo(whom, to && ANYBODY.test(to) ? 'them' : to, whoIs) && !(to && ANYBODY.test(to) && whom === 'them') : whom !== undefined && !/^(?:me|you|u)$/u.test(whom)) return null;
          return asked(said, to ?? (mine && whom && !/^(?:you|u|ya|him|her|them)$/u.test(whom) ? whom : null));
        }
      }
    }
    // "How often did Grandpa write Come visit soon?", "How often did I say good night to Mom?": the words as typed
    if (!often || quoted) return null;
    const tail = / to (me|us|\p{L}[\p{L}'-]*(?: \p{L}[\p{L}'-]*)?)$/u.exec(words);
    const [first, ...others] = (tail ? words.slice(0, tail.index) : words).replace(/^me (?=\p{L})/u, '').split(' ');
    const whom = mine && !tail && others.length && !NOBODY.test(first) && !isEveryday(first) && whoIs(first) ? first : null;
    const phrase = (whom ? others : [first, ...others]).join(' ');
    if (!phrase || NO_PHRASE.test(phrase) || (mine && (/^(?:my|the|any|some|something|anything|long|short|more|less|letters?|messages?|texts?|notes?|posts?|poems?|stories|songs?|down|out|people|everyone)(?!\p{L})/u.test(phrase) || (!phrase.includes(' ') && (!/^sa(?:y|id)/u.test(rest) || !!whoIs(phrase)))))) return null;
    return asked(saying(phrase), tail?.[1] ?? whom, true);
  }
  return null;
}
/** Words after "how often did X write" that ask about a time or a topic, and are no words of theirs. */
const NO_PHRASE = /^(?:(?:to|in|on|at|about|during|since|before|after|between|last|this|every|per|a|an|when|around|from|and|with|me|back|first|that|в|во|на|о|об|про|за|с|со|до|после|когда|мне|что|этой|этом|прошл\p{L}+|кажд\p{L}+)(?!\p{L})|\d)/u;

const SAY_RU = /^(?:(?:на)?писал[аи]?|пишу|пишет|пишут|(?:с)?казал[аи]?|говорю|говорит|говорят|(?:по)?говорил[аи]?|признавал(?:ся|ась)|признал(?:ся|ась)|отправлял[аи]?|прислал[аи]?|присылал[аи]?)$/u;
const SORRY_RU = /^извин(?:ял|ил|яю|яет)(?:ся|ась|сь)?$/u;
const HELPS_RU = new Set('я мне меня тебя вас его ее ей ему их им мной тобой ней нем ним них по что как ли уже когда когда-нибудь когда-либо хоть раз раза разу сколько часто последний первый впервые и а но ну так очень сильно всего всем вообще здесь тут за все время в во он она они мой моя мои моей моему моего о бы то же ведь правда действительно'.split(' '));
const MEANT_RU: [mine: RegExp, theirs: RegExp, Said, about: RegExp | null][] = [
  [/^люблю$/u, /^люб(?:ит|ят|ил[аи]?)$/u, LOVED, /(?<!\p{L})меня(?!\p{L})/u],
  [/^скучаю$/u, /^скуча(?:ет|ют|л[аи]?)$/u, MISSED, /(?<!\p{L})(?:мне|меня)(?!\p{L})/u],
  [/^горжусь$/u, /^гор(?:дится|дятся|дил(?:ся|ась))$/u, PROUD, /(?<!\p{L})мной(?!\p{L})/u],
];

/** What a Russian question asks: every word in it must be one of these, a name of the one person, or what was said. */
function inRussian(q: string, quoted: string | null, whoIs: WhoIs, typed: string): Asked | null {
  const proud = /мной/u.test(q) ? IS_PROUD_RU.map((one) => one.exec(q)?.groups?.who).find(Boolean) : null;
  if (proud && !NOBODY.test(proud) && !/(?<!\p{L})(?:когда|как|сколько|почему|кто|что)(?!\p{L})/u.test(q)) return { who: ANYBODY.test(proud) ? '*' : proud, to: null, said: PROUD, end: null, often: false };
  const often = re(`${START}(?:сколько раз|как часто)(?!\\p{L})`).test(q);
  const at = re(`${START}когда(?!\\p{L}|-)`).test(q);
  if (!often && !at && !(/\?/u.test(typed) || /(?<!\p{L})ли(?!\p{L})/u.test(q)) ) return null;
  const words = q.split(' ');
  const sorry = words.some((word) => SORRY_RU.test(word));
  if (!sorry && !words.some((word) => SAY_RU.test(word))) return null;
  let said: Said | null = sorry ? SORRY : quoted ? saying(quoted) : null;
  let who: 'me' | 'them' | null = words.includes('я') ? 'me' : null;
  let told = false;
  const left: string[] = [];
  for (const word of words) {
    if (word === '@' || SAY_RU.test(word) || SORRY_RU.test(word) || re(`^(?:${START.slice(1)}|)$`).test(`${word} `)) continue;
    if (!said || said === LOVED || said === MISSED || said === PROUD) {
      const found = MEANT_RU.find(([mine, theirs]) => mine.test(word) || theirs.test(word));
      if (found) {
        const mine = found[0].test(word);
        if ((said && said !== found[2]) || (!mine && found[3] && !found[3].test(q)) || (mine && /(?<!\p{L})меня(?!\p{L})/u.test(q))) return null;
        [said, who] = [found[2], mine ? 'me' : 'them'];
        told = mine && !words.includes('я') && words.some((one) => one !== word && SAY_RU.test(one)); // «сколько раз дед сказал люблю»
        continue;
      }
    }
    if (!said && /^(?:прости(?:те)?|извини(?:те)?|спасибо)$/u.test(word)) { said = saying(word); continue; }
    if (HELPS_RU.has(word)) continue;
    left.push(word);
  }
  if (!said) return null;
  if (who === 'them' && !quoted && /(?<!\p{L})(?:его|ее|их|ему|ей)(?!\p{L})/u.test(q)) return null; // that she loves somebody else
  const name = left.join(' ') || null;
  if (left.length > 1 && new Set(left.map((word) => whoIs(word) ?? '')).size > 1) return null; // «что люблю кофе»
  if (name && (left.length > 2 || ANYBODY.test(name) || NOBODY.test(name))) return null;
  const end = at ? (/(?<!\p{L})последний(?!\p{L})/u.test(q) ? 'last' : /(?<!\p{L})(?:первый|впервые)(?!\p{L})/u.test(q) ? 'first' : null) : null;
  if (told && name) who = null;
  if (who === null) {
    if (!name) return null;
    // «говорила маме» is what I said, «говорила мама» what she did
    const kin = kinOf(left[left.length - 1]);
    who = kin ? (casefold(ru.personRu(kin)) === left[left.length - 1] || /(?:ка|ля|па|ма)$/u.test(left[left.length - 1]) ? 'them' : 'me') : /[еую]$/u.test(name) ? 'me' : 'them';
  }
  if (who === 'them' && !name) return null;
  return { who: who === 'me' ? null : name, to: who === 'me' ? name : null, said, end, often };
}

function read(question: string, whoIs: WhoIs): Asked | null {
  const { q, quoted } = parted(question);
  if (q.length > 160) return null;
  return ru.isCyrillic(question) ? inRussian(q, quoted, whoIs, question) : english(q, quoted, whoIs);
}

// ---------- the answer ----------

const timesOf = (n: number, russian: boolean) => (n === 1 && !russian ? 'once' : times(n, russian));

/** How often such words were written, when last, or whether ever. `whoIs` finds the person of my chats a name means. */
export function aboutWords(question: string, life: LeadLife, marks: Marks, whoIs: WhoIs): Reply | null {
  const asked = read(question, whoIs);
  if (!asked) return null;
  const russian = ru.isCyrillic(question);
  const tools = toolsOf(life, marks, russian);
  const { said, end } = asked;
  const mine = asked.who === null;
  const named = asked.to ?? (asked.who === '*' ? null : asked.who);
  const one = named ? whoIs(named) : null;
  if (named && !one) return null; // nobody of that name here: whoseWords
  if (one && !life.people.some(({ name, group, messages }) => name === one && !group && messages > 0)) return null;
  const them = one ? tools.calls(one) : '';
  const from = mine ? (life.toThem?.() ?? []) : (life.theirs ?? life.pairs);
  const all = from.filter((pair) => (one === null || pair.person === one) && said.says(pair.said));
  const on = (day: string) => (russian ? ru.date(when(day)) : when(day));
  const dayOf = (pair: Pair) => (mine ? pair.day : pair.wrote ?? pair.day);
  // the words as they were written, or as they are typed, and not in the small letters they are looked for in
  const typed = said.words ? all.filter((pair) => bareOf(pair.said) === said.words).pop()?.said.trim() ?? new RegExp(said.words.split(' ').map((word) => word.replace(/[^\p{L}\p{N}]/gu, '.')).join('[^\\p{L}\\p{N}]+'), 'iu').exec(question)?.[0] : null;
  const words = russian ? `«${clip(typed ?? said.ru, 24)}»` : `“${clip(typed ?? said.en, 24)}”`;
  if (!all.length) {
    if (asked.loose && !words.includes(' ')) return null;
    if (one && !said.words && said !== THANKED) {
      // with none of these words, what is here of the kind, as "Does Mom love me?" tells it
      const near = said === LOVED || said === MISSED ? warm(one, mine, tools) : null;
      const none = russian ? 'Этих слов здесь нет, но сообщения говорят не всё.' : 'Not here in those words, and messages don’t say everything.';
      if (near?.kind === 'answer' && near.from === 'chats') return { ...near, say: `${none} ${near.say}` };
      const { messages } = life.people.find(({ name }) => name === one) as LeadLife['people'][number];
      return answered(russian ? `${none} У нас их ${ru.thousandsRu(messages)} (${them}).` : `${none} ${them} and I wrote ${count(messages, 'message')} to each other.`, 'counted');
    }
    if (!one && !mine && !said.words) {
      const near = closest(tools).map(({ name }) => tools.calls(name));
      if (near.length) return answered(russian ? `Этих слов здесь никто не пишет. Больше всего сообщений: ${ru.inWords(near)}.` : `Nothing here says it in those words. The ${near.length === 1 ? 'one' : 'people'} I write with most ${near.length === 1 ? 'is' : 'are'} ${joined(near)}.`, 'counted');
    }
    const why = russian
      ? mine ? `Слов ${words} в моих сообщениях${one ? ` (${ru.personRu(them)})` : ''} здесь нет.` : one ? (ru.declines(them) ? `Слов ${words} в сообщениях от ${ru.personRu(them, 1)} здесь нет.` : `Слов ${words} в этих сообщениях (${them}) здесь нет.`) : `Слов ${words} в сообщениях ко мне здесь нет.`
      : mine ? `No message of mine${one ? ` to ${them}` : ''} here says ${words}.` : one ? `No message from ${them} here says ${words}.` : `Nobody’s messages here say ${words}.`;
    return { kind: 'unknown', why, rest: [], sure: true };
  }
  const days = all.map(dayOf).filter(Boolean).sort();
  const [first, last] = [days[0], days[days.length - 1]];
  // a day from a time I handle with care isn't named, and nothing is quoted from it
  const cared = (day: string | undefined) => !day || careOf(life.mine, day) !== null;
  const shown = [...all].reverse().filter((pair) => !cared(dayOf(pair)) && !hurts(pair.said));
  const entry = (pair: Pair) => (mine ? mineTo(pair) : theirsTo(pair, russian));
  if (end) {
    const day = end === 'last' ? last : first;
    if (cared(day)) return { kind: 'unknown', why: russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'That is from a time I handle with care. It is in My story.', rest: [], sure: true };
    const that = shown.find((pair) => dayOf(pair) === day);
    const who = !mine && !one ? (that && tools.fine(that.person) ? tools.calls(that.person) : null) : them;
    if (!mine && !who) return null;
    const quote = that ? ` ${russian ? `«${clip(that.said.trim(), 24)}»` : `“${clip(that.said.trim(), 24)}”`}` : '';
    const say = russian
      ? `${mine ? (one ? inOurs(them) : 'В моих сообщениях') : `${upper(ru.personRu(who as string))} мне`}: ${words}, ${end === 'last' ? 'последний раз' : 'первый раз здесь'} ${on(day)}.${quote}`
      : `${mine ? 'I' : who} ${end} wrote ${mine ? (one ? `${them} ` : '') : 'me '}${words}${end === 'first' ? ' here' : ''} on ${on(day)}${quote ? `:${quote}` : '.'}`;
    return answered(say, 'chats', { apart: undefined, day });
  }
  // "Come visit soon" alone, and inside longer messages: "What does Grandpa write most?" counts the first
  const alone = said.words ? all.filter((pair) => bareOf(pair.said) === said.words).length : all.length;
  const only = alone && alone < all.length ? (russian ? `, из них ${times(alone, true)} без других слов` : `, ${thousands(alone)} of them with nothing else`) : '';
  const span = cared(first) || cared(last) ? '' : all.length === 1 || first === last ? (russian ? `, ${on(last)}` : `, on ${on(last)}`) : russian ? `, первый раз ${on(first)}, последний ${on(last)}` : `, first on ${on(first)} and last on ${on(last)}`;
  let most = '';
  if (!one) {
    const n = new Map<string, number>();
    for (const { person } of all) if (tools.fine(person)) n.set(person, (n.get(person) ?? 0) + 1);
    const [top, second] = [...n].sort((a, b) => b[1] - a[1]);
    if (top && top[1] > 1 && top[1] !== second?.[1]) most = russian ? ` Чаще всего: ${tools.calls(top[0])}, ${times(top[1], true)}.` : ` Most often ${mine ? 'to' : 'from'} ${tools.calls(top[0])}, ${times(top[1], false)}.`;
  }
  const say = russian
    ? `${mine ? (one ? inOurs(them) : 'В моих сообщениях') : one ? `${upper(ru.personRu(them))} мне` : 'В сообщениях ко мне'}: ${words} ${times(all.length, true)}${only}${span}.${most}`
    : mine || one ? `${mine ? 'I' : them} wrote ${mine ? (one ? `${them} ` : '') : 'me '}${words} ${timesOf(all.length, false)} here${only}${span}.${most}`
      : `People wrote me ${words} ${timesOf(all.length, false)} here${span}.${most}`;
  return answered(say, 'chats', { apart: undefined, lines: shown.filter(({ said: text }, i) => shown.findIndex((other) => other.said === text) === i).slice(0, 2).map(entry) });
}

// ---------- somebody whose messages aren't here ----------

const FELT = "(?:love|loves|loved|like|likes|liked|miss|misses|missed|need|needs|want|wants|value|respect|respects|appreciate|appreciates|care about|cares about|cared about|think about|thinks about|think of|thinks of|remember|remembers|forgive|forgives)";
const HOW_MUCH = "(?: (?:at all|anymore|any more|still|too|enough|now|really|a lot|so much|very much|back|or not|even))*";
const THEIR_LOVE = [
  re(`${START}(?:why )?(?:do|does|did|don't|doesn't|didn't|dont|doesnt|didnt|has|would) (?<who>${NAME})(?: (?:even|really|actually|truly|still|ever|not|always|never|secretly|also))* ${FELT} me${HOW_MUCH}$`),
  re(`${START}(?:why )?(?:is|was|isn't|wasn't|isnt|wasnt) (?<who>${NAME})(?: (?:even|really|actually|truly|still|ever|not|always|secretly|also))* proud of me${HOW_MUCH}$`),
  re(`${START}(?:what|how) (?:does|did|do) (?<who>${NAME})(?: (?:really|actually|truly|still))* (?:think|feel)(?: (?:of|about)) me${HOW_MUCH}$`),
  re(`${START}(?:do|did) i(?: (?:even|really|still|ever|truly))* (?:love|miss) (?<who>${NAME.replace('??', '?')})${HOW_MUCH}$`),
];
const THEIR_LOVE_RU = [
  re(`${START}(?:почему )?(?<who>\\p{L}+(?: \\p{L}+)??) (?:(?:меня|мной|по мне|мне|правда|действительно|еще|все|вообще|не|хоть|когда-нибудь|тоже|очень|сильно) )*(?:люб(?:ит|ил[аи]?|ят)|скуча(?:ет|л[аи]?|ют)|гордит?ся|гордил(?:ся|ась)|горд[ая]?тся|ценит|ценил[аи]?)(?: (?:меня|мной|по мне|еще|вообще|правда))*$`),
  re(`${START}(?:люб(?:ит|ил[аи]?|ят)|скуча(?:ет|л[аи]?|ют)|гордится|ценит) ли (?:(?:меня|мной|по мне) )?(?<who>\\p{L}+(?: \\p{L}+)??)(?: (?:меня|мной|по мне))?$`),
  re(`${START}(?:(?:люблю|скучаю) ли я|я (?:люблю|скучаю)) (?:по )?(?<who>\\p{L}+(?: \\p{L}+)?)$`),
];

/** Whose love, or whose words, a question asks about, as typed: "Does Dad love me?", «Папа меня любит?», "Has Dad ever said he
 * loves me?". `felt`: it is about love, and not only about words. Null for any other question, and for a word that is
 * nobody: "Does the cat love me?", "Do I love coffee?". */
export function whoseWords(question: string, whoIs: WhoIs): { who: string; felt: boolean } | null {
  const q = low(question);
  const russian = ru.isCyrillic(question);
  let who: string | null | undefined;
  for (const one of russian ? THEIR_LOVE_RU : THEIR_LOVE) if ((who = one.exec(q)?.groups?.who)) break;
  // «папа любит рыбалку» and «я люблю папу» say how it is
  if (who && russian && !/меня|мной|по мне|\?/u.test(question.toLowerCase())) return null;
  let felt = !!who;
  if (!who) {
    const asked = read(question, whoIs);
    if (!asked || asked.loose) return null;
    who = asked.to ?? (asked.who === '*' ? null : asked.who);
    felt = !asked.said.words && asked.said !== THANKED;
  }
  if (!who || (NOBODY.test(who) && !kinOf(who)) || ANYBODY.test(who)) return null;
  const bare = who.replace(/^(?:my|мо[йяи]) /u, '');
  if (bare.split(' ').every((word) => kinOf(word)) || PARENTS.test(bare) || RELATED.test(bare)) return { who: bare, felt };
  if (bare !== who) return null;
  // a name, with its capital letter. In "does bob love me" it may have none, when it is no everyday word
  const typed = new RegExp(`(?<!\\p{L})${bare.replace(/[^\p{L} -]/gu, '.')}(?!\\p{L})`, 'iu').exec(question);
  const small = !russian && /(?<!\p{L})(?:does|did|is) $/u.test(question.toLowerCase().slice(0, typed?.index)) && bare.split(' ').every((word) => !isEveryday(word));
  return typed && ((/^\p{Lu}/u.test(typed[0]) && typed.index > 0) || small || (russian && /^\p{Lu}/u.test(typed[0]) && !isEveryday(bare))) ? { who: typed[0], felt } : null;
}
const PARENTS = /^(?:parents|mom and dad|dad and mom|родители|мама и папа|папа и мама)$/u;
const RELATED = /^(?:sister|brother|son|daughter|kids|children|child|aunt|uncle|cousin|niece|nephew|husband|wife|boyfriend|girlfriend|partner|ex|best friend|stepmom|stepdad|stepmother|stepfather|godmother|godfather|сын|дочь|дочка|дети|тетя|дядя|муж|жена|парень|девушка|племянник|племянница)$/u;

/** Whose messages, as a sentence begins: "Grandma’s", "My aunt’s", "My parents’". */
function theirsNamed(who: string): string {
  const kin = kinOf(who);
  const name = kin && !/^(?:Sister|Brother)$/u.test(kin) ? kin : kin || PARENTS.test(who) || RELATED.test(who) ? `My ${who}` : who.replace(/(?<!\p{L})\p{Ll}/gu, (letter) => letter.toUpperCase());
  return (/s$/u.test(name) && PARENTS.test(who)) || /(?:kids)$/u.test(name) ? `${name}’` : `${name}’s`;
}
function theirsNamedRu(who: string): string {
  const kin = kinOf(who);
  return kin && ru.declines(kin) ? `от ${ru.personRu(kin, 1)}` : PARENTS.test(who) ? 'от родителей' : 'от этого человека';
}
/** "Did Grandma love me?", «Бабушка меня любила?»: asked as what is over, whether or not a line here says so. */
const LOVED_ME = /^\W*(?:(?:so|and|but|well)\s+)*(?:do\s+you\s+think\s+)?would\s|^\W*(?:(?:so|and|but|well)\s+)*(?:did|was)\s+(?:my\s+)?\S+(?:\s+\S+)?\s+(?:(?:ever|really|even|truly|actually|always)\s+)*(?:lov|lik|miss|proud|forg[ia]v|kn[eo]w)\p{L}*(?!\p{L})|(?<!\p{L})(?:любил|скучал|гордил|ценил|прост|знал)\p{L}*(?!\p{L})/iu;

/** "Dad’s messages aren’t here yet, and messages don’t say everything." With other chats here, a family word may be somebody whose
 * chat is here under a name; whoever I ask about as of someone gone may have died, and then nothing is said to come. */
export function notHereYet(who: string, felt: boolean, life: LeadLife, russian: boolean, question = ''): Reply {
  const more = !!(kinOf(who) || PARENTS.test(who) || RELATED.test(who)) && life.people.some(({ group, messages }) => !group && messages > 0);
  const over = felt && LOVED_ME.test(question);
  const add = over ? {} : { more: true as const };
  if (russian) {
    const whose = `Сообщений ${theirsNamedRu(who)} здесь${over ? '' : ' пока'} нет`;
    return { kind: 'unknown', why: more ? `${whose}, или они под другим именем.${felt ? ' Сообщения говорят не всё.' : ''}` : `${whose}${felt ? ', и сообщения говорят не всё' : ''}.`, rest: [], sure: true, ...add };
  }
  const whose = `${theirsNamed(who)} messages aren’t here${over ? '' : ' yet'}`;
  return { kind: 'unknown', why: more ? `${whose}, or they’re under another name.${felt ? ' Messages don’t say everything.' : ''}` : `${whose}${felt ? ', and messages don’t say everything' : ''}.`, rest: [], sure: true, ...add };
}

/** "Did Grandma love me?" when a line of mine says she died and no chat with her is here: calm, nothing to come and nothing to
 * add, and below it `lines`, what I wrote about her. */
export function notHereAnyMore(who: string, lines: Entry[], russian: boolean): Reply {
  const say = russian ? `Сообщений ${theirsNamedRu(who)} здесь нет, и сообщения говорят не всё.` : `${theirsNamed(who)} messages aren’t here, and messages don’t say everything.`;
  return lines.length ? { kind: 'answer', say, from: 'mine', lines, rest: [], sure: true, apart: true } : { kind: 'unknown', why: say, rest: [], sure: true };
}
/** "Does Paul love me?" when a line of mine says that a Paul died and somebody called Paul writes to me: which of them is meant can't be told. */
export const whichOfThem = (who: string, russian: boolean): Reply => ({
  kind: 'unknown',
  why: russian ? 'Под этим именем здесь могут быть два человека, и сообщения говорят не всё.' : `There may be two people called ${who.split(' ')[0].replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())} here, and messages don’t say everything.`,
  rest: [],
  sure: true,
});

/** What else is asked about someone who is gone, and is about the two of us: "Did Grandma forgive me?", "Would Grandma be proud of
 * me?", "Did Grandma know I love her?", «Бабушка меня простила?». To "Did Dad hate me?" the kind answer is that nothing here says so. */
const OF_US = /^\W*(?:(?:so|and|but|well)\s+)*(?:do\s+you\s+think\s+)?(?:did|does|do|was|is|were|would|will|has|had|could)\s+(?:my\s+)?(\p{L}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)?)\s+(?:(?:ever|really|even|still|always|truly|have)\s+)*(?:be\s+|been\s+)?(?:lov|lik|proud|forg[ia]v|car(?:e|ed|es)|miss|think|thought|remember|kn[eo]w|happy|glad)\p{L}*\s+(?:.*\s)?(?:me|i|i['’]m)(?!\p{L})/iu;
const OF_US_RU = /(?<!\p{L})(?:люб|горд|прост|скуча|помн|дума|знал|цени)\p{L}*(?!\p{L})/iu;
/** "What did Grandma write to me?", "Messages from Grandma", "When did I last talk to Grandma?", «Что мне писала бабушка?». */
const WORDS_OF = [
  /^\W*(?:(?:so|and|but|well)\s+)*what\s+(?:did|does|would)\s+(?:my\s+)?(\p{L}[\p{L}'’-]*(?:\s+\p{L}+)?)\s+(?:(?:ever|last|first|usually|always|often)\s+)*(?:say|write|text|send|tell)(?:\s+(?:to\s+)?(?:me|us))?(?:\s+(?:first|last|most|most\s+often|at\s+the\s+end))?[\s?.!]*$/iu,
  /^\W*(?:(?:show|give)\s+(?:me\s+)?|find\s+)?(?:(?:the|my|all|any|old|last|first|latest)\s+)*(?:messages?|texts?|chats?)\s+(?:from|with|of)\s+(?:my\s+)?(\p{L}[\p{L}'’-]*(?:\s+\p{L}+)?)[\s?.!]*$/iu,
  /^\W*when\s+did\s+(?:i|we)\s+last\s+(?:talk|speak|write|text|chat)\s+(?:to|with)\s+(?:my\s+)?(\p{L}[\p{L}'’-]*(?:\s+\p{L}+)?)[\s?.!]*$/iu,
];
const WORDS_OF_RU = /^[^\p{L}]*(?:что\s+(?:мне\s+)?(?:\p{L}+\s+)?(?:на)?(?:писал|говорил|сказал)\p{L}*|(?:(?:покажи|найди)\s+)?(?:(?:последн|перв|стар|все)\p{L}*\s+)?(?:сообщени|переписк)\p{L}*\s+(?:от|с|со)|когда\s+я\s+(?:в\s+)?последний\s+раз\s+(?:писал|говорил|разговаривал|общал)\p{L}*)(?!\p{L})/iu;
/** The one a Russian question names: a family word first, then a name, and never the capital letter it begins with. */
const ASKS_RU = /^(?:что|когда|как|какие|почему|покажи|найди|сообщени\p{L}*|переписк\p{L}*|последн\p{L}*|перв\p{L}*|все|любил\p{L}*|люби\p{L}*|знал\p{L}*|простил\p{L}*|гордил\p{L}*|скучал\p{L}*)$/iu;
function namedRu(question: string, isNamed: (word: string) => boolean): string | null {
  const all = question.split(/[^\p{L}-]+/u).filter((word) => word.length > 2 && !ASKS_RU.test(word) && isNamed(word));
  return all.find((word) => kinOf(word)) ?? all[0] ?? null;
}
/** Whose words, or our chat, are asked for, as typed. */
export function wordsOf(question: string, isNamed: (word: string) => boolean): string | null {
  if (ru.isCyrillic(question)) return WORDS_OF_RU.test(question) ? namedRu(question, isNamed) : null;
  const said = WORDS_OF.map((one) => one.exec(question)?.[1]).find(Boolean)?.split(/\s+/u) ?? [];
  const who = said.filter((word, i) => i === 0 || /^\p{Lu}/u.test(word)).join(' ');
  return who && isNamed(who) ? who : null;
}
export function ofUs(question: string, isNamed: (word: string) => boolean): string | null {
  if (!ru.isCyrillic(question)) {
    const said = OF_US.exec(question)?.[1].split(/\s+/u) ?? [];
    const who = said.filter((word, i) => i === 0 || /^\p{Lu}/u.test(word)).join(' ');
    return who && isNamed(who) ? who : null;
  }
  if (!OF_US_RU.test(question) || !/(?<!\p{L})(?:меня|мной|мне|я)(?!\p{L})/iu.test(question)) return null;
  return namedRu(question, isNamed);
}
export const isParents = (who: string) => PARENTS.test(who);
