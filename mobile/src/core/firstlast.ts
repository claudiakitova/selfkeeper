// The first and the last words of a chat, and what someone keeps writing: "What did Leo and I write first?", "Who wrote
// first, me or Leo?", "What was the last message in Book club?", "Who wrote “love you” last?", "What does Grandpa write
// most?", "What do my friends always write?", "What did Mom promise me?",
// "What did I promise Mom?", "Which is my oldest chat?", in English and Russian. The search gave the line whose words are closest, which can be any line of the chat, as if it were
// the first or the last.
//
// A phone keeps the newest words of my chats, and a line has its day but no hour. So a first word is said to be the first
// that is here, and of several from one day none is called the first of them.
//
// Phone-only.

import { CARE_IS_IN, careHidden, notUnasked, outOfTouch, type Entry, type Marks } from './ask.ts';
import { count, joined, thousands, when } from './dates.ts';
import { kinOf } from './kin.ts';
import { clip, type LeadLife, type Reply } from './lead.ts';
import { firstOf, wordOf } from './names.ts';
import type { Moment } from './said.ts';
import { bareOf, saying } from './saidso.ts';
import { maybeGone } from './same.ts';
import type { Pair } from './twin.ts';
import { theirsBeside } from './self.ts';
import * as ru from './words.ts';

const B = '(?<!\\p{L})';
const E = '(?!\\p{L})';
const re = (text: string) => new RegExp(text, 'iu');
const VERB = '(?:write|wrote|say|said|text|texted|send|sent|message|messaged|tell|told)';
const VERB_RU = '(?:(?:на)?пи(?:сал|шет|сать)\\p{L}*|сказал\\p{L}*|говорит|говорил\\p{L}*|прислал\\p{L}*)';

/** "What did Leo and I write first?", "What was our first message?": the first words between us. */
const OUR_FIRST = [
  `^\\W*(?:what|which)\\s+(?:.*\\s)?(?:we|and\\s+(?:i|me)|(?:me|i)\\s+and\\s+.+)\\s+(?:first\\s+${VERB}|(?:ever\\s+)?${VERB}(?:\\s+(?:to\\s+)?each\\s+other)?\\s+(?:first|at\\s+first|in\\s+the\\s+beginning|(?:at|in)\\s+the\\s+very\\s+beginning))${E}`,
  `^\\W*(?:(?:what|which)\\s+(?:was|were|is|are)|show(?:\\s+me)?|find)\\s+(?:our|the)\\s+(?:very\\s+)?first\\s+(?:messages?|texts?|words)(?:\\s+(?:(?:ever\\s+)?between|with|of)\\s+.+)?[\\s?.!]*$`,
  `^\\W*our\\s+(?:very\\s+)?first\\s+(?:messages?|texts?|words)`,
  `^[^\\p{L}]*(?:что|какими)\\s+(?:.*\\s)?мы\\s+(?:.*\\s)?${VERB_RU}\\s+(?:.*\\s)?(?:сначала|перв\\p{L}+|в\\s+(?:самом\\s+)?начале)`,
  `^[^\\p{L}]*(?:(?:какое|какие)\\s+(?:было\\s+|были\\s+)?|покажи\\s+)?наш[аие]\\p{L}?\\s+(?:самое\\s+|самые\\s+)?перв(?:ое|ые)\\s+(?:сообщени|слов)`,
].map(re);
/** Whose it is when nobody is named: "our first message" is with somebody, "the first message" may be anyone's. */
const OURS = re(`${B}(?:we|our|мы|наш(?![её]?л)\\p{L}*)${E}`);
/** "Who wrote first, me or Leo?" */
const WHO_FIRST = re(`^\\W*(?:who\\s+(?:${VERB}|started)\\s+(?:to\\s+(?:who|whom)\\s+)?(?:first|it|our\\s+chat|the\\s+chat)|did\\s+(?:i|.+)\\s+(?:write|text|message)\\s+first)${E}|^[^\\p{L}]*(?:кто\\s+(?:из\\s+нас\\s+)?(?:(?:на)?писал\\s+)?перв(?:ым|ый)|кто\\s+начал\\s+(?:нашу\\s+)?переписку)`);
/** "Who writes first more often, me or Anna?", "Do I always text first?", «Кто обычно пишет первым?»: which of us begins, day after day. */
const HABIT = '(?:usually|always|mostly|normally|often|generally|typically)';
const BEGINS = [
  `^\\W*(?:(?:so|and)\\s+)*(?:who|which\\s+of\\s+us)\\s+(?:${HABIT}\\s+)?(?:(?:writes|texts|messages|reaches\\s+out|says\\s+hi)(?:\\s+(?:to\\s+)?(?:me|whom?))?\\s+first|(?:starts|initiates|begins)(?:\\s+(?:(?:the|our|a|most|of|all|more)\\s+)*(?:chats?|conversations?|talks?|talking|texting)|\\s+first(?=[\\s?.!,]*(?:$|me|i${E})))?(?=[\\s?.!,]*(?:$|more|most|me|i${E}|between|with|usually|or|and)))${E}`,
  `^\\W*(?:(?:so|and)\\s+)*(?:who|which\\s+of\\s+us)\\s+(?:${HABIT}\\s+)?(?:write|wrote|text|texted|messaged?|started)\\s+(?:me\\s+)?(?:first\\s+(?:more|most|usually|mostly)|(?:more|most)\\s+(?:chats|conversations|often\\s+first))`,
  `^\\W*(?:(?:do|did)\\s+i|does\\s+.+?|am\\s+i|is\\s+it|how\\s+often\\s+(?:do|does)\\s+.+?)\\s+(?:(?:${HABIT}|ever|never|the\\s+(?:only\\s+)?one|me|who|to|that|has|is|always|have)\\s+)*(?:write|text|message|writes|texts|messages|writing|texting|reach(?:es|ing)?\\s+out)(?:\\s+(?:to\\s+)?(?:me|.+?))?\\s+first(?:\\s+(?:more|most|all\\s+the\\s+time).*)?[\\s?.!]*$`,
  `^[^\\p{L}]*(?:(?:а|и)\\s+)*(?:кто|как\\s+часто|всегда\\s+ли|я\\s+всегда|.+\\s+всегда)(?!.*(?:${B}начал|писал)).*(?:пи(?:шет|шу)\\s+(?:.*\\s)?перв(?:ым|ой|ый|ая)${E}|перв(?:ым|ой|ый|ая)\\s+(?:.*\\s)?пи(?:шет|шу)${E}|начина(?:ет|ю)\\s+(?:наш(?![её]?л)\\p{L}*\\s+)?(?:разговор|переписк|общени|чат))`,
].map(re);
/** "What was the last message in Book club?" */
const OF_GROUP = re(`${B}(?:(first|earliest|oldest|перв\\p{L}+|сам\\p{L}+\\s+стар\\p{L}+)|last|latest|newest|most\\s+recent|последн\\p{L}+)\\s+(?:message|text|thing|word|line|сообщени|слов|запис)`);
/** "Who wrote “love you” last?", "Who said it first?" is not one. */
const WHO_SAID = [
  re(`^\\W*who\\s+(last\\s+|first\\s+)?(?:wrote|said|texted|sent|told\\s+me|messaged)(?:\\s+(?:to\\s+)?me)?\\s+(.+?)(?:\\s+to\\s+me)?(?:\\s+(last|first|most(?:\\s+often)?|the\\s+most|most\\s+recently|recently))?[\\s?.!]*$`),
  re(`^[^\\p{L}]*кто\\s+(последн\\p{L}+\\s+|перв\\p{L}+\\s+|чаще\\s+(?:всех|всего)\\s+)?(?:(?:на)?писал\\p{L}*|пишет|сказал\\p{L}*|говорит)(?:\\s+мне)?\\s+(.+?)(?:\\s+(последн\\p{L}+|перв\\p{L}+|чаще\\s+(?:всех|всего)))?[\\s?.!]*$`),
];
/** "What does Grandpa write most?", "What does my mom always text me?" */
const KEEPS_SAYING = [
  `^\\W*what\\s+(?:does|did|do|has|have)\\s+(?!i${E}|we${E}).+\\s+(?:(?:always|usually|constantly|mostly|keeps?|most\\s+often)\\s+(?:write|say|text|tell|send|writing|saying|texting|telling|sending|written|said|texted)|(?:write|say|text|tell|send|written|said|texted)(?:\\s+(?:to\\s+)?me)?\\s+(?:the\\s+)?(?:most(?:\\s+often)?|all\\s+the\\s+time|again\\s+and\\s+again|over\\s+and\\s+over|every\\s+(?:day|time)))(?:\\s+(?:to\\s+)?me)?[\\s?.!]*$`,
  `^[^\\p{L}]*что\\s+(?:(?:мне|чаще|всего|всегда|обычно|постоянно|мо[йя])\\s+)*(?!я${E}|мы${E}).*(?:чаще\\s+всего|всегда|обычно|постоянно|вс[её]\\s+время).*(?:пи(?:шет|шут|сал\\p{L}*)|говор[ия]т|говорил\\p{L}*)|^[^\\p{L}]*что\\s+.*(?:пи(?:шет|шут|сал\\p{L}*)|говор[ия]т|говорил\\p{L}*).*(?:чаще\\s+всего|всегда|обычно|постоянно|вс[её]\\s+время)`,
].map(re);
/** Whose words those are when it is nobody's name: "my friends", "people", "everyone", and "my family". */
const EVERYBODY = re(`^\\W*what\\s+(?:do|does|did|have|has)\\s+(?:(?:all|most|of|my|the|other)\\s+)*(?:friends?|people|everyone|everybody|others|they|(family|relatives|folks|parents))${E}|^[^\\p{L}]*что\\s.*${B}(?:друзья|подруги|люди|(семья|родные|родственники|родители)|пишут|говорят)${E}`);
/** "What do people say about me?" asks for something else. */
const ABOUT_ME = re(`${B}(?:about|of|обо?|про)${E}`);
/** "What did Mom promise me?" */
const PROMISED = re(`^\\W*(?:what|which|did|has)\\s+(?:(?:did|has|have|was|things?)\\s+)*(?!i${E}|we${E}).+\\s+promised?\\s*(?:(?:to\\s+)?(?:me|us))?(?:\\s+(?:anything|something))?[\\s?.!]*$|^[^\\p{L}]*что\\s+(?!.*${B}(?:я|мы)${E})(?:.+\\s)?(?:по)?обеща(?:л|ла|ли|ет)(?:\\s+(?:мне|нам|\\p{L}+))*[\\s?.!]*$`);
/** "What did I promise Mom?", "Did I promise Leo anything?", «Что я обещала маме?», «Что обещала маме?»: the promise is mine, and it was to
 * them. "Did I promise to call Mom?" asks for one thing, and the search has it. */
const I_PROMISED = [
  re(`^\\W*(?:(?:so|and|but)\\s+)*(?:what|which)\\s+(?:(?:else|all|things?|exactly|(promises))\\s+)*(?:(?:did|have|had)\\s+)?i\\s+(?:(?:ever|once|already|last)\\s+)*(?:promised?|(?:make|made|give|given))(?:\\s+to(?!\\s+do${E}))?(?:\\s+(?!to${E})(.+?))?(?:\\s+(?:to\\s+do|that\\s+i\\s+would\\s+do|last|recently|lately))?[\\s?.!]*$`),
  re(`^\\W*(?:(?:so|and|but)\\s+)*(?:did|have)\\s+i\\s+(?:(?:ever|already)\\s+)*()promised?\\s+(?:to\\s+)?(?:(.+?)\\s+)?(?:anything|something)(?:\\s+to\\s+(?!do${E}).+)?[\\s?.!]*$`),
  re(`^[^\\p{L}]*(?:(?:а|и|так)\\s+)*(?:что|чего)\\s+()(?:(?:.+\\s)?(?:я|мы)\\s+(?:.+\\s)?(?:по)?обещ(?:ал[аи]?|аю)|(?:по)?обещал[аи]?(?=\\s+(?:мо\\p{L}+\\s+|сво\\p{L}+\\s+)?\\p{L}*[еую]${E}))(?:\\s+(.+?))??(?:\\s+(?:сделать|я|в\\s+последний\\s+раз))*[\\s?.!]*$`),
  re(`^[^\\p{L}]*(?:(?:а|и)\\s+)*()(?:я\\s+(?:(.+?)\\s+)?(?:по)?обещал[аи]?|(?:по)?обещал[аи]?\\s+ли\\s+я)\\s+(?:.+\\s+)?(?:что-?\\s?(?:нибудь|то|либо))[\\s?.!]*$`),
];
const PROMISING = new RegExp(`${B}(?:so|and|but|what|which|else|all|things?|exactly|promises?|promised|did|have|had|i|ever|once|already|last|make|made|give|given|to|do|that|would|recently|lately|any(?:one|body|thing)|some(?:one|body|thing)|people|everyone|а|и|так|ч[её]го|что|я|мы|ли|(?:по)?обещ\\p{L}+|сделать|в|последний|раз|нибудь|то|либо|кому|всем|людям)${E}`, 'giu');
const NOT_EVERYBODY = /\p{L}/u;
/** "What did people promise me?", "What was I promised?", «Что мне обещали?»: by anybody. */
const PROMISED_BY_ANY = re(`^\\W*what\\s+(?:(?:did|have|has)\\s+(?:people|anyone|anybody|everyone|everybody|they|someone|my\\s+friends?)\\s+(?:ever\\s+)?promised?\\s+(?:to\\s+)?me|(?:was|were|have|had)\\s+i\\s+(?:been\\s+|ever\\s+)*promised)[\\s?.!]*$|^[^\\p{L}]*что\\s+(?:мне\\s+)?(?:(?:люди|друзья|все)\\s+)?(?:мне\\s+)?(?:по)?обещали(?:\\s+(?:мне|люди|друзья|все))*[\\s?.!]*$`);
/** What a promise says of itself, and not "I can't promise" nor somebody's "You promised". */
const PROMISE = re(`(?<!${B}(?:not|never|cannot|don't|don’t|can't|can’t|didn't|didn’t|won't|won’t|не|никогда|не\\s+могу)\\s+)${B}(?:i\\s+(?:(?:do|really|absolutely|solemnly|swear\\s+and|had|have|already)\\s+)*promised?|i['’]ve\\s+promised|we\\s+promised?|promise(?=\\W*$)|обеща(?:ю|ем)|(?:я|мы)\\s+(?:\\p{L}+\\s+)?(?:по)?обещал[аи]?)${E}`);
/** Only supposed, or promised to myself: no promise to them. */
const NO_PROMISE = /(?<!\p{L})бы,? что (?:я|мы) (?:по)?обещ|(?:по)?обещал[аи]? (?:сам\p{L}+ )?себе|себе (?:по)?обещал|(?<!\p{L})(?:if|as if|like) (?:i|we) promised|promised? myself/iu;
/** "Which is my oldest chat?" */
const OLDEST = re(`^\\W*(?:(?:which|what|who)(?:['’]s|\\s+is|\\s+was)?\\s+)?my\\s+(?:oldest|first|longest|earliest)\\s+(?:chat|conversation|messages?\\s+thread)${E}|^\\W*which\\s+chat\\s+(?:is|goes\\s+back)\\s+(?:the\\s+)?(?:oldest|furthest|farthest)|^[^\\p{L}]*(?:как(?:ая|ой)\\s+)?(?:у\\s+меня\\s+|мо[йя]\\s+)?сам(?:ый|ая)\\s+(?:старый|старая|первый|первая|давняя|давний)\\s+(?:чат|переписка)`);
/** "When did we meet?", with nobody named: with whom is all that is missing. */
const WE_WHEN = re(`^\\W*(?:when|where|how)\\s+did\\s+we\\s+(?:(?:first|two|all|even|actually)\\s+)*(?:meet|start\\s+(?:talking|writing|texting|chatting|dating)|get\\s+together|become\\s+friends|stop\\s+(?:talking|writing|texting))(?:\\s+(?:for\\s+the\\s+first\\s+time|first|each\\s+other))?[\\s?.!]*$|^[^\\p{L}]*(?:когда|где|как)\\s+мы\\s+(?:уже\\s+)?(?:познакомились|встретились|начали\\s+(?:общаться|переписываться|встречаться)|перестали\\s+(?:общаться|переписываться))[\\s?.!]*$`);

/** What stands in quotation marks, or the words as typed. */
const phraseOf = (typed: string) => bareOf(/["“«„'‘](.+?)["”»“'’](?!\p{L})/u.exec(typed)?.[1] ?? typed);

type Line = { day: string; by: string; text: string };

/** The answer to such a question, or null. `person` is who it is about, by the name in my chats. `given` is the question as I typed it: a
 * Russian word for the family still has its case there, which says who promised whom. */
export function aboutFirstLast(question: string, life: LeadLife, marks: Marks, person: () => string | null, given = question): Reply | null {
  const talks = life.talks;
  if (!talks) return null;
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today);
  const open = (moment: Moment) => !hide || !moment.days.some((day) => hide({ day }));
  const on = (day: string) => (russian ? ru.date(when(day)) : when(day));
  const quote = (text: string) => (russian ? `«${clip(text.trim(), 24)}»` : `“${clip(text.trim(), 24)}”`);
  const shown = (name: string) => name.replace(/ \(group\)$/u, '');
  const told = (say: string, lines: Entry[] = []): Reply => ({ kind: 'answer', say, from: 'chats', lines, rest: [], sure: true });
  const none = (why: string): Reply => ({ kind: 'unknown', why, rest: [], sure: true });
  const inCare = () => none(CARE_IS_IN[russian ? 'ru' : 'en']);
  const entry = ({ day, by, text }: Line, chat: string): Entry => ({ day, kind: 'chat', text: `${by || (russian ? 'Я' : 'Me')}${chat.endsWith(' (group)') ? ` ${russian ? 'в' : 'in'} ${shown(chat)}` : ''}: ${quote(text)}` });
  /** "Leo wrote: “Hi” I answered: “Hello”" */
  const saidIn = ({ lines }: Moment) => lines.filter(({ text }) => text.trim()).map(({ by, text }, n) => (russian
    ? `${by ? `${firstOf(by)}` : n ? 'Мой ответ' : 'Я'}: ${quote(text)}`
    : `${by ? firstOf(by) : 'I'} ${n && !by ? 'answered' : 'wrote'}: ${quote(text)}`)).join(' ');
  /** The day at one end of a chat: its lines, the oldest first. */
  const end = (chat: string, last: boolean) => {
    const all = talks(chat); // the latest first
    const day = (last ? all[0] : all[all.length - 1])?.day;
    return day ? { day, that: all.filter((one) => one.day === day).reverse() } : null;
  };

  /** What of these words comes again and again: one person's (`name`), my family's (null), or everybody's. */
  const keepsSaying = (some: Line[], name: string | 'everybody' | null): Reply => {
    const each = new Map<string, { n: number; text: string; day: string }>();
    for (const { text, day } of some) {
      const key = bareOf(text);
      if (!key) continue;
      const had = each.get(key);
      if (!had) each.set(key, { n: 1, text, day });
      else {
        had.n++;
        if (day > had.day) [had.text, had.day] = [text, day]; // as it was written last
      }
    }
    const again = [...each].filter(([, { n }]) => n > 1).sort((a, b) => b[1].n - a[1].n || (a[1].day < b[1].day ? 1 : -1));
    const longer = again.filter(([key]) => key.includes(' ')); // "ok" says nothing, unless nothing else repeats
    const [top, second, ...more] = (longer.length ? longer : again).map(([, one]) => one);
    const one = name !== null && name !== 'everybody';
    if (!top) return none(russian ? one && !ru.declines(name) ? `${name}: одни и те же слова в сообщениях здесь не повторяются.` : `Одни и те же слова в сообщениях ${one ? `от ${ru.personRu(name, 1)}` : name ? 'ко мне' : 'от моей семьи'} здесь не повторяются.` : one ? `No sentence of ${name}’s comes twice here.` : `No sentence comes twice in the messages ${name ? 'to me' : 'from my family'} here.`);
    const whose = one ? `Of ${name}’s messages here` : name ? 'Of all the messages to me here' : 'Of my family’s messages here';
    return told(russian ? `Чаще всего ${one ? `${ru.personRu(name)} пишет` : name ? 'мне пишут' : 'моя семья пишет'} ${quote(top.text)}, ${timesRu(top.n)}.${second ? ` Потом ${quote(second.text)}, ${timesRu(second.n)}.` : ''}`
      : `${whose}, ${quote(top.text)} comes most, ${count(top.n, 'time')}.${second ? ` Then ${quote(second.text)}, ${count(second.n, 'time')}.` : ''}`,
    more.slice(0, 3).map(({ n, text, day }) => ({ day, kind: 'chat', text: `${one ? `${name}: ` : ''}${quote(text)}, ${russian ? timesRu(n) : count(n, 'time')}` })));
  };

  // ---------- one group
  const ofGroup = OF_GROUP.exec(question);
  if (ofGroup) {
    const low = ` ${bareOf(question)} `;
    const group = life.people.find((one) => one.group && low.includes(` ${bareOf(shown(one.name))} `));
    const at = group && end(group.name, !ofGroup[1]);
    if (at) {
      if (!at.that.every(open)) return inCare();
      const lines = at.that.flatMap(({ lines: some }) => some.filter(({ text }) => text.trim()).map((one) => ({ ...one, day: at.day })));
      const newest = ofGroup[1] ? lines[0] : lines[lines.length - 1];
      const others = lines.filter((one) => one !== newest);
      const first = !!ofGroup[1];
      const say = russian
        ? `${on(at.day)}, ${others.length ? 'одно из ' : ''}${first ? (others.length ? 'первых сообщений' : 'первое сообщение') : others.length ? 'последних сообщений' : 'последнее сообщение'} в ${shown(group.name)}. ${newest.by ? firstOf(newest.by) : 'Я'}: ${quote(newest.text)}`
        : `The ${first ? 'first' : 'last'} ${others.length ? 'messages' : 'message'} in ${shown(group.name)} here ${others.length ? 'are' : 'is'} from ${on(at.day)}. ${newest.by ? firstOf(newest.by) : 'I'} wrote: ${quote(newest.text)}`;
      return told(say, others.slice(-3).map((one) => entry(one, group.name)));
    }
  }

  // ---------- my oldest chat
  if (OLDEST.test(question)) {
    const [one, two] = life.people.filter((each) => !each.group && each.first).sort((a, b) => (a.first < b.first ? -1 : a.first > b.first ? 1 : b.messages - a.messages));
    if (!one) return none(russian ? 'Чатов здесь пока нет.' : 'No chat is here yet.');
    return told(russian ? `Самая старая переписка здесь: ${one.name}, с ${ru.dayLabel(one.first)}.${two ? ` Следующая: ${two.name}, с ${ru.dayLabel(two.first)}.` : ''}`
      : `My oldest chat here is with ${one.name}, since ${on(one.first)}.${two ? ` The next one is with ${two.name}, since ${on(two.first)}.` : ''}`);
  }

  // ---------- who said these words
  const whoSaid = WHO_SAID.map((one) => one.exec(question)).find(Boolean);
  const which = whoSaid?.[1] ?? whoSaid?.[3];
  if (whoSaid && which) {
    const phrase = phraseOf(whoSaid[2]);
    if (phrase && !/^(?:it|that|this|to|me|first|last|это|мне)$/u.test(phrase)) {
      const said = saying(phrase);
      const every = life.people.flatMap(({ name, group }) => talks(name).filter(open).flatMap((one) => one.lines.filter(({ by, text }) => by && said.says(text)).map((line): Line & { chat: string } => ({ ...line, day: one.lines.length > 1 ? one.days[0] : one.day, chat: group ? name : line.by }))));
      if (!every.length) return none(russian ? `Слов ${quote(phrase)} в сообщениях ко мне здесь нет.` : `Nobody’s messages here say ${quote(phrase)}.`);
      if (/most|чаще/iu.test(which)) {
        const n = new Map<string, number>();
        for (const { by } of every) n.set(by, (n.get(by) ?? 0) + 1);
        const [[top, times], next] = [...n].sort((a, b) => b[1] - a[1]);
        return told(russian ? `Чаще всех это пишет ${ru.personRu(top)}: ${timesRu(times)}.${next ? ` Потом ${ru.personRu(next[0])}: ${timesRu(next[1])}.` : ''}` : `${top} wrote it most, ${count(times, 'time')}.${next ? ` Then ${next[0]}, ${count(next[1], 'time')}.` : ''}`);
      }
      const last = !/first|перв/iu.test(which);
      const day = every.reduce((had, one) => ((last ? one.day > had : one.day < had) ? one.day : had), every[0].day);
      const that = every.filter((one) => one.day === day);
      const names = [...new Set(that.map(({ by }) => by))];
      return told(russian ? `${last ? 'Последний раз' : 'Первый раз'} здесь: ${on(day)}, ${ru.inWords(names.map((name) => ru.personRu(name)))}. ${quote(that[0].text)}`
        : `${joined(names)} wrote it ${last ? 'last' : 'first'}, on ${on(day)}: ${quote(that[0].text)}`);
    }
  }

  // ---------- two of us, or one of them
  const first = OUR_FIRST.some((one) => one.test(question));
  const whoFirst = WHO_FIRST.test(question);
  const keeps = KEEPS_SAYING.some((one) => one.test(question));
  const mine = [given, question].flatMap((text) => I_PROMISED.map((one) => one.exec(text))).find((found) => found && (found[1] || /promise|обеща/iu.test(found[0])));
  const anyPromised = !mine && PROMISED_BY_ANY.test(question);
  const promised = !mine && PROMISED.test(question);
  const weWhen = WE_WHEN.test(question);
  if (BEGINS.some((one) => one.test(question))) {
    // a line has its day but no hour, so which of us began that day can't be told
    const why = russian ? 'У моих сообщений здесь есть день, но нет часа, поэтому кто пишет первым, не видно.' : 'My messages have their day here but no hour, so who writes first isn’t in my data.';
    const both = life.people.find((one) => one.name === person() && !one.group);
    const [all, my] = [both?.messages ?? 0, both?.mine ?? 0];
    if (!both || my <= 0 || my >= all) return none(why);
    return none(russian ? `${why} Из ${timesOf(all)} сообщений ${theirsBeside(timesOf(my), firstOf(both.name), timesOf(all - my))}.` : `${why} Of our ${thousands(all)} messages ${firstOf(both.name)} wrote ${thousands(all - my)} and I wrote ${thousands(my)}.`);
  }
  if (!first && !whoFirst && !keeps && !promised && !anyPromised && !mine && !weWhen) return null;
  const name = person();
  if (mine) {
    // "What did I promise the landlord?": nobody here, so not what I promised to everybody else
    if (!name && (mine[2] || ru.isCyrillic(given)) && NOT_EVERYBODY.test(given.replace(PROMISING, ' '))) return null;
    const every = (life.toThem?.() ?? []).filter((one) => (name ? one.person === name : !outOfTouch(marks, one.person) && !maybeGone(life.mine, one.person)) && PROMISE.test(one.said) && !NO_PROMISE.test(one.said));
    const those = every.filter(({ day }) => !hide?.({ day })).reverse(); // the latest first
    const [last] = those;
    if (!last && every.length) return inCare();
    if (!last) return none(russian ? `Слова «обещаю» в моих сообщениях${name ? ` (${ru.personRu(name)})` : ''} здесь нет.` : `No message of mine${name ? ` to ${name}` : ''} here says “I promise”.`);
    const said = talks(last.person).find(({ day, lines }) => day === last.day && lines.some(({ by, text }) => !by && text === last.said));
    const alone = !said || said.lines.filter(({ text }) => text.trim()).length < 2;
    const same = bareOf(last.said);
    const again = those.filter((one) => one.person === last.person && bareOf(one.said) === same).length;
    const seen = new Set([same]);
    const others = those.filter((one) => { const key = bareOf(one.said); return !seen.has(key) && !!seen.add(key); });
    const words = russian ? `${on(last.day)}. ${alone ? `Мои слова (${ru.personRu(last.person)}): ${quote(last.said)}` : saidIn(said)}` : `On ${on(last.day)} ${alone ? `I wrote to ${last.person}: ${quote(last.said)}` : saidIn(said)}`;
    return told(again > 1 ? `${words} ${russian ? `Эти слова здесь ${timesRu(again)}.` : `I wrote it ${count(again, 'time')} here.`}` : words, others.slice(0, 3).map((one) => ({ day: one.day, kind: 'chat', text: `${russian ? 'Я' : 'Me'} ${russian ? `(${ru.personRu(one.person)})` : `to ${one.person}`}: ${quote(one.said)}` })));
  }
  const everybody = !name && keeps && !ABOUT_ME.test(question) ? EVERYBODY.exec(question) : null;
  if (everybody) {
    // nothing here knows who is a friend, so it is everyone who writes to me; family is called by its words
    const family = !!(everybody[1] ?? everybody[2]);
    const theirs = (life.theirs ?? life.pairs).filter((one) => one.said.trim() && !outOfTouch(marks, one.person) && !maybeGone(life.mine, one.person) && !hide?.({ day: one.wrote || one.day }) && (!family || !!kinOf(wordOf(one.person))));
    if (new Set(theirs.map((one) => one.person)).size < 2) return null;
    return keepsSaying(theirs.map((one) => ({ day: one.wrote || one.day, by: one.person, text: one.said })), family ? null : 'everybody');
  }
  if (!name && anyPromised) {
    const those = (life.theirs ?? life.pairs).filter((one) => PROMISE.test(one.said) && !outOfTouch(marks, one.person) && !maybeGone(life.mine, one.person) && !hide?.({ day: one.wrote || one.day })).reverse();
    if (!those.length) return none(russian ? 'Слова «обещаю» в сообщениях ко мне здесь нет.' : 'No message to me here says “I promise”.');
    const line = ({ day, wrote, person: by, said: text }: Pair): Line => ({ day: wrote || day, by, text });
    const [{ day, by, text }, ...others] = those.map(line);
    return told(russian ? `${on(day)}, ${ru.personRu(by)}: ${quote(text)}` : `On ${on(day)} ${by} wrote: ${quote(text)}`, others.slice(0, 3).map((one) => entry(one, one.by)));
  }
  if (!name) {
    if (!weWhen && !((first || whoFirst) && (OURS.test(question) || whoFirst))) return null;
    const known = life.people.filter((one) => !one.group && !notUnasked(marks, one.name)).sort((a, b) => b.messages - a.messages)[0];
    const like = known ? firstOf(known.name) : null;
    if (russian) return none(`Здесь не видно, кто «мы». С именем ответ может найтись.`);
    return none(`Nothing here says who “we” is.${like ? ` With a name there may be an answer, like “${whoFirst ? `Who wrote first, me or ${like}?` : first ? `What did ${like} and I write first?` : `When did ${like} and I meet?`}”` : ' With a name there may be an answer.'}`);
  }
  if (weWhen) return null;

  if (first || whoFirst) {
    const at = end(name, false);
    const began = life.people.find((one) => one.name === name)?.first;
    if (!at) return null;
    if (!at.that.every(open)) return inCare();
    const before = began && began.length === 10 && began < at.day ? began : null;
    const others = at.that.slice(1);
    if (whoFirst) {
      // one line, or one of theirs with my answer: then it is known which came first. Of several from a day it isn't
      if (!before && !others.length) {
        const [one] = at.that[0].lines.filter(({ text }) => text.trim());
        return told(russian ? `${!one.by ? 'Первое сообщение моё' : ru.declines(one.by) ? `Первое сообщение от ${ru.personRu(one.by, 1)}` : `${one.by}, первое сообщение`}, ${on(at.day)}: ${quote(one.text)}` : `${one.by ? firstOf(one.by) : 'I'} wrote first, on ${on(at.day)}: ${quote(one.text)}`);
      }
      return told(russian ? `Переписка (${ru.personRu(name)}) началась ${on(before ?? at.day)}. Кто написал первым, здесь не видно.` : `The first messages between ${name} and me are from ${on(before ?? at.day)}. Which of us wrote first isn’t in my data.`, others.length || !before ? at.that.flatMap(({ lines }) => lines).slice(0, 3).map((one) => entry({ ...one, day: at.day }, name)) : []);
    }
    const say = russian
      ? `${others.length ? 'Одни из первых наших слов' : 'Наши первые слова'} здесь, ${on(at.day)} (${ru.personRu(name)}). ${saidIn(at.that[0])}${before ? ` Переписка началась раньше, ${on(before)}.` : ''}`
      : `The first words between ${name} and me here are from ${on(at.day)}. ${others.length ? 'Some of them: ' : ''}${saidIn(at.that[0])}${before ? ` We first wrote on ${on(before)}.` : ''}`;
    return told(say, others.flatMap(({ lines }) => lines).filter(({ text }) => text.trim()).slice(0, 3).map((one) => entry({ ...one, day: at.day }, name)));
  }

  /** What they wrote to me, the latest first. */
  const theirs: Line[] = talks(name).filter(open).flatMap((one) => one.lines.filter(({ by, text }) => by && text.trim()).map((line) => ({ ...line, day: one.days[0] })));
  if (!theirs.length) return null;

  if (promised) {
    const those = theirs.filter(({ text }) => PROMISE.test(text));
    if (!those.length) return none(russian ? (ru.declines(name) ? `Слова «обещаю» в сообщениях от ${ru.personRu(name, 1)} здесь нет.` : `${name}: слова «обещаю» в сообщениях здесь нет.`) : `No message from ${name} here says “I promise”.`);
    return told(russian ? `${on(those[0].day)}, ${ru.personRu(name)}: ${quote(those[0].text)}` : `On ${on(those[0].day)} ${name} wrote: ${quote(those[0].text)}`, those.slice(1, 4).map((one) => entry(one, name)));
  }

  return keepsSaying(theirs, name);
}

const timesOf = (n: number) => thousands(n).replace(/,/gu, ' ');
const timesRu = (n: number) => `${thousands(n).replace(/,/gu, ' ')} ${ru.plural(n, 'раз', 'раза', 'раз')}`;
