// The first and the last words of a chat, and what someone keeps writing: "What did Leo and I write first?", "Who wrote
// first, me or Leo?", "What was the last message in Book club?", "Who wrote “love you” last?", "What does Grandpa write
// most?", "How often did Grandpa write “Come visit soon”?", "What did Mom promise me?", "Which is my oldest chat?", in
// English and Russian. The search gave the line whose words are closest, which can be any line of the chat, as if it were
// the first or the last.
//
// A phone keeps the newest words of my chats, and a line has its day but no hour. So a first word is said to be the first
// that is here, and of several from one day none is called the first of them.
//
// Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { count, joined, thousands, when } from './dates.ts';
import { clip, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import type { Moment } from './said.ts';
import { casefold } from './text.ts';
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
const OURS = re(`${B}(?:we|our|мы|наш\\p{L}*)${E}`);
/** "Who wrote first, me or Leo?" */
const WHO_FIRST = re(`^\\W*(?:who\\s+(?:${VERB}|started)\\s+(?:to\\s+(?:who|whom)\\s+)?(?:first|it|our\\s+chat|the\\s+chat)|did\\s+(?:i|.+)\\s+(?:write|text|message)\\s+first)${E}|^[^\\p{L}]*(?:кто\\s+(?:из\\s+нас\\s+)?(?:(?:на)?писал\\s+)?перв(?:ым|ый)|кто\\s+начал\\s+(?:нашу\\s+)?переписку)`);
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
  `^[^\\p{L}]*что\\s+(?:(?:мне|чаще|всего|всегда|обычно|постоянно|мо[йя])\\s+)*(?!я${E}|мы${E}).*(?:чаще\\s+всего|всегда|обычно|постоянно|вс[её]\\s+время).*(?:пи(?:шет|сал\\p{L}*)|говорит|говорил\\p{L}*)|^[^\\p{L}]*что\\s+.*(?:пи(?:шет|сал\\p{L}*)|говорит|говорил\\p{L}*).*(?:чаще\\s+всего|всегда|обычно|постоянно|вс[её]\\s+время)`,
].map(re);
/** "How often did Grandpa write “Come visit soon”?" */
const HOW_OFTEN = [
  re(`^\\W*how\\s+(?:often|many\\s+times)\\s+(?:did|does|has|have)\\s+(?!i${E}|we${E}).+?\\s+(?:ever\\s+)?(?:write|wrote|written|say|said|text|texted|tell|told|send|sent)(?:\\s+(?:to\\s+)?me)?\\s+(.+?)[\\s?.!]*$`),
  re(`^[^\\p{L}]*(?:сколько\\s+раз|как\\s+часто)\\s+(?:.+\\s)?(?:(?:на)?писал\\p{L}*|пишет|сказал\\p{L}*|говорит|говорил\\p{L}*)(?:\\s+мне)?\\s+(.+?)[\\s?.!]*$`),
];
/** Words after "how often did X write" that ask about a time or a topic, and are no words of theirs. */
const NO_PHRASE = re(`^(?:(?:to|in|on|at|about|during|since|before|after|between|last|this|every|per|a|when|around|from|and|with|me|back|first|в|во|на|о|об|про|за|с|со|до|после|когда|мне|этой|этом|прошл\\p{L}+|кажд\\p{L}+)(?!\\p{L})|\\d)`);
/** "What did Mom promise me?" */
const PROMISED = re(`^\\W*(?:what|which|did|has)\\s+(?:(?:did|has|have|was|things?)\\s+)*(?!i${E}|we${E}).+\\s+promised?\\s*(?:(?:to\\s+)?(?:me|us))?[\\s?.!]*$|^[^\\p{L}]*что\\s+(?:.+\\s)?(?:мне\\s+)?(?:.+\\s)?(?:по)?обеща(?:л|ла|ли|ет)(?:\\s+(?:мне|нам|\\p{L}+))*[\\s?.!]*$`);
const PROMISE = re(`${B}(?:i\\s+(?:\\p{L}+\\s+)?promise|promised|we\\s+promise|обеща(?:ю|ем|л|ла|ли))${E}`);
/** "Which is my oldest chat?" */
const OLDEST = re(`^\\W*(?:(?:which|what|who)(?:['’]s|\\s+is|\\s+was)?\\s+)?my\\s+(?:oldest|first|longest|earliest)\\s+(?:chat|conversation|messages?\\s+thread)${E}|^\\W*which\\s+chat\\s+(?:is|goes\\s+back)\\s+(?:the\\s+)?(?:oldest|furthest|farthest)|^[^\\p{L}]*(?:как(?:ая|ой)\\s+)?(?:у\\s+меня\\s+|мо[йя]\\s+)?сам(?:ый|ая)\\s+(?:старый|старая|первый|первая|давняя|давний)\\s+(?:чат|переписка)`);
/** "When did we meet?", with nobody named: with whom is all that is missing. */
const WE_WHEN = re(`^\\W*(?:when|where|how)\\s+did\\s+we\\s+(?:(?:first|two|all|even|actually)\\s+)*(?:meet|start\\s+(?:talking|writing|texting|chatting|dating)|get\\s+together|become\\s+friends|stop\\s+(?:talking|writing|texting))(?:\\s+(?:for\\s+the\\s+first\\s+time|first|each\\s+other))?[\\s?.!]*$|^[^\\p{L}]*(?:когда|где|как)\\s+мы\\s+(?:уже\\s+)?(?:познакомились|встретились|начали\\s+(?:общаться|переписываться|встречаться)|перестали\\s+(?:общаться|переписываться))[\\s?.!]*$`);

const bareOf = (text: string) => casefold(text).replace(/ё/gu, 'е').replace(/[’‘`´]/gu, "'").replace(/[^\p{L}\p{N}'\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();
/** What stands in quotation marks, or the words as typed. */
const phraseOf = (typed: string) => bareOf(/["“«„'‘](.+?)["”»“'’](?!\p{L})/u.exec(typed)?.[1] ?? typed);
const says = (text: string, phrase: string) => ` ${bareOf(text)} `.includes(` ${phrase} `);

type Line = { day: string; by: string; text: string };

/** The answer to such a question, or null. `person` is who it is about, by the name in my chats. */
export function aboutFirstLast(question: string, life: LeadLife, marks: Marks, person: () => string | null): Reply | null {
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
  const inCare = () => none(russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'That is from a time I handle with care. It is in My story.');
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
      const every = life.people.flatMap(({ name, group }) => talks(name).filter(open).flatMap((one) => one.lines.filter(({ by, text }) => by && says(text, phrase)).map((line): Line & { chat: string } => ({ ...line, day: one.lines.length > 1 ? one.days[0] : one.day, chat: group ? name : line.by }))));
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
  const often = HOW_OFTEN.map((one) => one.exec(question)?.[1]).find(Boolean);
  const promised = PROMISED.test(question);
  const weWhen = WE_WHEN.test(question);
  if (!first && !whoFirst && !keeps && !often && !promised && !weWhen) return null;
  const name = person();
  if (!name) {
    if (!weWhen && !((first || whoFirst) && (OURS.test(question) || whoFirst))) return null;
    const known = life.people.filter((one) => !one.group && !marks.gone.has(one.name) && !marks.quiet.has(one.name)).sort((a, b) => b.messages - a.messages)[0];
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
        return told(russian ? `${one.by ? `Первое сообщение от ${ru.personRu(one.by, 1)}` : 'Первое сообщение моё'}, ${on(at.day)}: ${quote(one.text)}` : `${one.by ? firstOf(one.by) : 'I'} wrote first, on ${on(at.day)}: ${quote(one.text)}`);
      }
      return told(russian ? `Переписка (${ru.personRu(name)}) началась ${on(before ?? at.day)}. Кто написал первым, здесь не видно.` : `The first messages between ${name} and me are from ${on(before ?? at.day)}. Which of us wrote first isn’t in my data.`, others.length || !before ? at.that.flatMap(({ lines }) => lines).slice(0, 3).map((one) => entry({ ...one, day: at.day }, name)) : []);
    }
    const say = russian
      ? `${others.length ? 'Одни из первых' : 'Первые'} наших слов здесь, ${on(at.day)} (${ru.personRu(name)}). ${saidIn(at.that[0])}${before ? ` Переписка началась раньше, ${on(before)}.` : ''}`
      : `The first words between ${name} and me here are from ${on(at.day)}. ${others.length ? 'Some of them: ' : ''}${saidIn(at.that[0])}${before ? ` We first wrote on ${on(before)}.` : ''}`;
    return told(say, others.flatMap(({ lines }) => lines).filter(({ text }) => text.trim()).slice(0, 3).map((one) => entry({ ...one, day: at.day }, name)));
  }

  /** What they wrote to me, the latest first. */
  const theirs: Line[] = talks(name).filter(open).flatMap((one) => one.lines.filter(({ by, text }) => by && text.trim()).map((line) => ({ ...line, day: one.days[0] })));
  if (!theirs.length) return null;

  if (promised) {
    const those = theirs.filter(({ text }) => PROMISE.test(text));
    if (!those.length) return none(russian ? `Слова «обещаю» в сообщениях от ${ru.personRu(name, 1)} здесь нет.` : `No message from ${name} here says “I promise”.`);
    return told(russian ? `${on(those[0].day)}, ${ru.personRu(name)}: ${quote(those[0].text)}` : `On ${on(those[0].day)} ${name} wrote: ${quote(those[0].text)}`, those.slice(1, 4).map((one) => entry(one, name)));
  }

  if (often) {
    const phrase = phraseOf(often);
    const quotedThere = /["“«„]/u.test(often);
    if (!phrase || (!quotedThere && NO_PHRASE.test(often))) return null;
    const those = theirs.filter(({ text }) => says(text, phrase));
    if (!those.length) return quotedThere || phrase.includes(' ') ? none(russian ? `Слов ${quote(phrase)} в сообщениях от ${ru.personRu(name, 1)} здесь нет.` : `No message from ${name} here says ${quote(phrase)}.`) : null;
    const [newest, oldest] = [those[0].day, those[those.length - 1].day];
    return told(russian ? `${ru.personRu(name)}, слова ${quote(phrase)}: ${timesRu(those.length)}${those.length > 1 ? `, первый раз ${on(oldest)}, последний ${on(newest)}` : `, ${on(newest)}`}.`
      : those.length > 1 ? `${name} wrote it ${count(those.length, 'time')} here, first on ${on(oldest)} and last on ${on(newest)}.` : `${name} wrote it once here, on ${on(newest)}.`);
  }

  // ---------- what they keep writing
  const each = new Map<string, { n: number; text: string; day: string }>();
  for (const { text, day } of theirs) {
    const key = bareOf(text);
    if (!key) continue;
    const had = each.get(key);
    if (had) had.n++;
    else each.set(key, { n: 1, text, day }); // as they wrote it last
  }
  const again = [...each].filter(([, { n }]) => n > 1).sort((a, b) => b[1].n - a[1].n || (a[1].day < b[1].day ? 1 : -1));
  const longer = again.filter(([key]) => key.includes(' ')); // "ok" says nothing, unless nothing else repeats
  const [top, second, ...more] = (longer.length ? longer : again).map(([, one]) => one);
  if (!top) return none(russian ? `Одни и те же слова в сообщениях от ${ru.personRu(name, 1)} здесь не повторяются.` : `No sentence of ${name}’s comes twice here.`);
  return told(russian ? `Чаще всего ${ru.personRu(name)} пишет ${quote(top.text)}, ${timesRu(top.n)}.${second ? ` Потом ${quote(second.text)}, ${timesRu(second.n)}.` : ''}`
    : `Of ${name}’s messages here, ${quote(top.text)} comes most, ${count(top.n, 'time')}.${second ? ` Then ${quote(second.text)}, ${count(second.n, 'time')}.` : ''}`,
  more.slice(0, 3).map((one) => ({ day: one.day, kind: 'chat', text: `${name}: ${quote(one.text)}, ${russian ? timesRu(one.n) : count(one.n, 'time')}` })));
}

const timesRu = (n: number) => `${thousands(n).replace(/,/gu, ' ')} ${ru.plural(n, 'раз', 'раза', 'раз')}`;
