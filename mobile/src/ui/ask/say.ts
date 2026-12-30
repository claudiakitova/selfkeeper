// The words Ask's screen says around an answer and a drafted reply, in the language of the question or the message:
// a Russian question gets Russian headers, notes and follow-ups, an English one English. Only the words built here;
// the answer's own sentence and the lines of my life come from core/ask.ts and core/answers.ts. Pure, so the tests can
// hold them (mobile/tests/twin.test.ts).

import {
  careHidden,
  FROM_MY_NUMBERS as NUMBERS,
  inRussian,
  monthNumber,
  nextQuestions as askNext,
  rank,
  timesIn,
  type Answer,
  type Entry,
  type Marks,
} from '../../core/ask.ts';
import { monthTitle } from '../../core/dates.ts';
import type { Reply } from '../../core/lead.ts';
import type { Question } from '../../core/questions.ts';
import { casefold } from '../../core/text.ts';
import { fromTranslit } from '../../core/translit.ts';
import { date, declines, monthLabel, personRu } from '../../core/words.ts';

export type Lang = 'en' | 'ru';

/** The language a question or a message is in: Russian when it has more Cyrillic letters than Latin ones. */
export const langOf = (text: string): Lang => (inRussian(text) || fromTranslit(text) ? 'ru' : 'en');

/** The label above an answer counted from my own lines with no AI. One place to reword it: testers didn't understand
 * "From my numbers" (Dec 13, 2026). */
export const FROM_MY_NUMBERS: Record<Lang, string> = NUMBERS; // kept in core/ask.ts, with the computer's

/** A date as the lines write it ("Mar 14, 2021"), in the screen's language. */
export const dateIn = (lang: Lang, text: string) => (lang === 'ru' ? date(text) : text);

/** "Show 4 more" and "Show fewer", for any fold. */
export const fold = (lang: Lang, open: boolean, more: number) =>
  lang === 'ru' ? (open ? 'Свернуть' : `Показать ещё ${more}`) : open ? 'Show fewer' : `Show ${more} more`;

/** The words around an answer about my life. `model` is the phone's AI by name. */
export function lifeWords(lang: Lang, model: string) {
  if (lang === 'ru') {
    return {
      nothing: 'В моей жизни пока ничего такого нет',
      nothingHint: 'Можно спросить другими словами: имя, место или год.',
      meant: (pairs: [typed: string, used: string][]) => `Поиск: ${pairs.map(([typed, used]) => `«${used}» вместо «${typed}»`).join(', ')}.`,
      outside: (time: string) => `Ничего за ${time}`,
      ends: (month: string) => `Последний месяц в моих данных: ${month}. Это самое позднее.`,
      notThen: 'В моей жизни нет ничего с датой из этого времени. Это самое близкое по времени.',
      numbers: FROM_MY_NUMBERS.ru,
      best: 'Лучшее совпадение',
      others: 'Другие совпадения',
      failed: `Ответ от ${model} не получился в этот раз. Вот что подходит.`,
      broke: 'На этом вопросе приложение споткнулось. Можно спросить другими словами.',
      unsure: `Ответа в моей жизни для ${model} не нашлось. Вот что ближе всего:`,
      unchecked: `В ответе от ${model} было то, что моя жизнь не подтверждает, поэтому он не показан. Вот что ближе всего:`,
      written: `Написано ${model} на этом телефоне. Каждый номер ведёт к строке ниже.`,
      writing: `${model} пишет ответ на этом телефоне…`,
      urgent: 'Мне нужна срочная помощь',
    };
  }
  return {
    nothing: 'Nothing in my life matches that yet',
    nothingHint: 'Try other words: a name, a place or a year.',
    meant: (pairs: [typed: string, used: string][]) => `Searched for ${pairs.map(([typed, used]) => `“${used}” instead of “${typed}”`).join(', ')}.`,
    outside: (time: string) => `Nothing from ${time}`,
    ends: (month: string) => `My data ends in ${month}. These are the latest.`,
    notThen: 'My life has nothing dated then. These are the closest in time.',
    numbers: FROM_MY_NUMBERS.en,
    best: 'Best match',
    others: 'Other matches',
    failed: `${model} couldn’t write an answer this time. Here’s what matches.`,
    broke: 'Something in the app broke on this question. Other words may work.',
    unsure: `${model} found no answer in my life. These come closest:`,
    unchecked: `${model} wrote something my life doesn’t back up, so it isn’t shown. These come closest:`,
    written: `Written by ${model} on this phone. Each number points to a line below.`,
    writing: `${model} is writing an answer on this phone…`,
    urgent: 'I need urgent help',
  };
}

/** The questions to offer after an answer about a month ("2019-01") or a year ("2019"), in the question's language, each
 * with what it is about. The words are core/ask.ts's own (nextQuestions there), so Ask is sure to understand them. */
export function nextQuestions(lang: Lang, time: string): [question: string, about: 'else' | 'mood' | 'people'][] {
  const [whatElse, feeling, talking] = askNext(time, lang === 'ru');
  return [
    [whatElse, 'else'],
    [feeling, 'mood'],
    [talking, 'people'],
  ];
}

/** "7 h 19 min" stays on one line in large text: no break inside a time slept. */
export const unbroken = (text: string) => text.replace(/(\d+) (h|ч) (\d+) (min|мин)(?![\p{L}])/gu, '$1\u00a0$2\u00a0$3\u00a0$4');

/** Lines that count a month, or a whole chat: the first of them under a counted answer says little about which time it is about. */
const COUNTS = new Set(['messages', 'photos', 'sleep', 'steps', 'mood', 'searches', 'music', 'watched', 'time', 'location history', 'person']);
const WHICH_MONTH = /(?<![\p{L}])(?:(?:which|what)\s+month|(?:best|worst|hardest|happiest|saddest|lowest)\s+month|when|как\p{L}*\s+месяц|когда)(?![\p{L}])/iu;

const monthOf = (month: number) => `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, '0')}`;

/** The month the first line itself names, when it is somebody's words and not a count: "Mom wrote to me on Apr 21, 2025: …" is
 * about April 2025, whatever else was found. What the words quote is not when they were written. */
function dayTold(reply: Reply | undefined, today?: string): Entry | null {
  if (reply?.kind !== 'answer' || reply.from === 'counted' || reply.from === 'guess') return null;
  const [first] = reply.say.split(/[:“«]/u);
  const [only, ...more] = timesIn(first, today).times;
  if (!only || more.length || only[1] !== only[2]) return null;
  return { day: monthOf(only[1]), kind: 'told', text: first };
}

/**
 * Up to two questions to ask next, in the question's language, from the first line the answer rests on: what else
 * happened that month (or year), then how I felt or who I talked to then. A counted answer names its time itself: the year
 * I walked the most, not the first of its twelve months, and nothing when it is about no time ("in the last 12 months"). Each is offered only when my life has a line
 * for it that this answer didn't already show, and never the question just asked. With my marks (phone-only), never
 * about a year or month I handle with care that my question didn't name.
 */
export function followUps(found: Entry[], asked: { question: string; result: Answer | null; writing: boolean; reply?: Reply }, marks?: Marks, today?: string): string[] {
  const { result } = asked;
  if (!result || result.kind === 'nothing' || asked.writing) return [];
  if (asked.reply && 'otherTime' in asked.reply && asked.reply.otherTime) {
    // its line is from another time: what my life has from the one I asked about
    const [then, ...others] = timesIn(asked.question, today).times;
    const year = then && then[1] % 12 === 0 && then[2] === then[1] + 11;
    if (!then || others.length || !(year || then[1] === then[2])) return [];
    const time = year ? String(then[1] / 12) : monthOf(then[1]);
    const from = (kinds: string[]) => found.some((entry) => kinds.includes(entry.kind) && entry.day.startsWith(time));
    if (marks && careHidden(marks, asked.question)?.({ day: time })) return [];
    return nextQuestions(langOf(asked.question), time).filter(([question, about]) => casefold(question) !== casefold(asked.question) && (about === 'mood' ? from(['mood', 'diary']) : about === 'people' && from(['messages']))).map(([question]) => question);
  }
  const shown = result.kind === 'written' ? result.sources : result.top;
  const anchor = dayTold(asked.reply, today) ?? shown.find((entry) => /^\d{4}(-\d{2})?/.test(entry.day));
  if (!anchor) return [];
  if (marks && careHidden(marks, asked.question)?.(anchor)) return [];
  // asked about a whole year, the count of its January is only the first of twelve: the year goes on, not the month
  const month = /^\d{4}-\d{2}/.test(anchor.day) ? monthNumber(anchor.day) : null;
  const names = (text: string, year: boolean) =>
    month !== null && timesIn(text, today).times.some(([, first, last]) => (year ? last - first >= 11 && first <= month && month <= last : first === month && last === month));
  let wholeYear = anchor.day.length === 7 && names(asked.question, true);
  if (result.kind !== 'written' && result.summary && month !== null && COUNTS.has(anchor.kind) && !names(asked.question, false)) {
    if (names(result.summary, false)) wholeYear &&= !WHICH_MONTH.test(asked.question);
    else if (wholeYear || names(result.summary, true)) wholeYear = true;
    else return [];
  }
  // "where did I live in 2020": the home is from 2019, the year I asked about is the one that goes on
  const [only, ...more] = timesIn(asked.question, today).times;
  const other = only && !more.length && only[1] % 12 === 0 && only[2] === only[1] + 11 && month !== null && (month < only[1] || month > only[2]) ? only[1] / 12 : null;
  if (other !== null) wholeYear = true;
  // the same for a season: what else happened in its last month, not in the month I moved in
  const season = only && !more.length && only[2] - only[1] < 11 && month !== null && (month < only[1] || month > only[2]) ? monthOf(only[2]) : null;
  const time = other !== null ? String(other) : (season ?? anchor.day.slice(0, wholeYear ? 4 : 7));
  const inTime = (entry: Entry) => entry.day.startsWith(time);
  const seen = new Set(result.kind === 'written' ? result.records : result.records.concat(result.top));
  const fit = {
    else: (entry: Entry) => inTime(entry) && !seen.has(entry),
    mood: (entry: Entry) => inTime(entry) && (entry.kind === 'mood' || entry.kind === 'diary'),
    people: (entry: Entry) => inTime(entry) && (entry.kind === 'messages' || entry.kind === 'person'),
  };
  const candidates = nextQuestions(langOf(asked.question), time)
    .filter(([, about]) => !(wholeYear && about !== 'else' && fit[about](anchor))) // that is what I asked
    .map(([question, about]): [string, (entry: Entry) => boolean] => [question, fit[about]]);
  const out: string[] = [];
  for (const [question, fits] of candidates) {
    if (out.length === 2) break;
    if (casefold(question) === casefold(asked.question)) continue;
    if (rank(found, question, 10).some(fits)) out.push(question);
  }
  return out;
}

/** The words around a drafted reply, in the message's language. `found` says how the past replies were found: only the
 * closest ones (loose), and in which language when the closest is in another one. */
export function twinWords(lang: Lang, model: string, found: { loose?: boolean; language?: Lang } = {}) {
  const ru = lang === 'ru';
  const other = found.language && found.language !== lang ? (ru ? { en: ', на английском', ru: ', на русском' } : { en: ', in English', ru: ', in Russian' })[found.language] : '';
  return {
    heading: (ru
      ? found.loose ? 'Мои ответы на самые похожие сообщения' : 'Мои ответы на такие сообщения'
      : found.loose ? 'The closest messages I answered' : 'What I answered to messages like this') + other,
    never: ru ? 'Похожих сообщений среди моих ответов нет' : 'I never answered a message like this one',
    // what the twin looks for, so "nothing" makes sense (testers, Dec 13, 2026)
    lookFor: ru
      ? 'Я ищу похожие сообщения среди тех, на которые у меня уже есть ответ. Другие слова или сообщение короче могут помочь.'
      : 'I look for messages like this one that I answered before. Other words, or a shorter message, may find one.',
    wrote: (who: string | null) => (ru ? (who ? (declines(who) ? `Сообщение от ${personRu(who, 1)}` : `Сообщение: ${who}`) : 'Сообщение') : `${who ?? 'Someone'} wrote`),
    // `day` when it isn't the day I answered, which is said under my answer
    theyWrote: (who: string, said: string, day = '') => (ru ? `${who}${day && `, ${day}`}: ${said}` : `${who} wrote${day && ` on ${day}`}: ${said}`),
    answered: (day: string) => (ru ? `Мой ответ, ${day}` : `I answered, ${day}`),
    myReply: (who: string | null) => (ru ? (who ? (declines(who) ? `Мой ответ для ${personRu(who, 1)}` : `Мой ответ: ${who}`) : 'Мой ответ') : who ? `My reply to ${who}` : 'My reply'),
    written: ru
      ? `Написано ${model} на этом телефоне по моим ответам. Ничего не отправляется: поделиться или скопировать можно только своими руками.`
      : `Written by ${model} on this phone, from my own replies. Nothing is sent: I read it, then share or copy it myself.`,
    share: ru ? 'Поделиться или скопировать' : 'Share or copy',
    failed: ru ? `Ответ от ${model} не получился в этот раз.` : `${model} couldn’t write a reply this time.`,
    unchecked: ru
      ? `В ответе от ${model} были дата или число, которых нет в моей жизни, поэтому он не показан.`
      : `${model} wrote a date or a number that isn’t in my life, so its reply isn’t shown.`,
    writing: ru ? `${model} пишет мой ответ на этом телефоне…` : `${model} is writing my reply on this phone…`,
  };
}

/** The words around the first answer (ui/ask/reply.tsx), in the question's language. */
export function replyWords(lang: Lang) {
  if (lang === 'ru') {
    return {
      unknown: 'Я пока не знаю',
      more: (n: number) => `Показать ещё ${n}`,
      everything: 'Показать всё',
      open: { someone: 'Добавить человека', ahead: 'Все даты, которые я уже знаю', kept: 'Что здесь хранится', more: 'Добавить мои данные', settings: 'Открыть настройки', hard: 'Мне сейчас тяжело', well: 'Мои хорошие и трудные месяцы', story: 'Моя история', dread: 'Чего я жду со страхом', wishes: 'Мои большие желания', waiting: 'Мой список дел', move: 'Жду ли я переезда', wanted: 'Места, которые повторяются', told: 'Открыть эту историю', comesup: 'Что появляется само', silence: 'После долгого молчания', wrote: 'Всё, что написано мной', out: 'Убрать переписку или сервис', letters: 'Письма себе' },
      openDay: 'Открыть этот день',
      see: (time: string) => `Открыть: ${time.length === 4 ? time : monthLabel(Number(time.slice(0, 4)) * 12 + Number(time.slice(5, 7)) - 1)}`,
      plan: 'Записать план',
      noteOn: 'Записать, что я помню',
      writeDown: 'Записать',
      addBirthday: (_title: string) => 'Добавить этот день рождения',
      add: 'Добавить мои данные',
      worded: (model: string) => `Пересказано на этом телефоне: ${model}`,
      chosen: (model: string) => `Эту строку на этом телефоне выбрал ${model}`,
      choosing: (model: string) => `${model} ищет ответ в этих строках на этом телефоне…`,
      fewer: 'Свернуть',
      save: 'Сохранить',
      year: 'Год, если знаю',
      yearLabel: 'Год, если я его знаю',
      nextTime: 'В следующий раз, когда я спрошу, это и будет ответом.',
      kept: 'Сохранено моими словами',
      myNote: 'Моя записка себе на такой день',
      heavy: 'Похоже, сейчас непросто. Может помочь что-то хорошее.',
      good: 'Покажи мне что-то хорошее',
      writeTo: 'Кому я могу написать',
      opens: (name: string) => `Открыть страницу: ${name}`,
      openTheirs: (name: string) => `Открыть страницу: ${name}`,
      wroteMe: (who: string) => `От: ${who}`,
      answeredOn: (day: string) => `Мой ответ, ${day}`,
      again: 'Спросить ещё раз',
      isIt: 'Это оно?',
      yes: ['Да', 'Да, это ответ на мой вопрос'],
      no: ['Нет', 'Нет, это не ответ на мой вопрос'],
      thatDay: (day: string) => `Ещё за ${day}`,
      sameWords: (words: string[]) => (words.length === 1 ? `То же слово: ${words[0]}` : `Те же слова: ${words.join(', ')}`),
      change: ['Изменить вопрос', 'Изменить вопрос, в поле внизу'],
      notRight: { title: 'Это не так', yes: 'Отменить моё «да»', yesHint: 'Эта строка отмечена мной как ответ', yesGone: 'Моё «да» больше не действует', write: 'Записать, как было на самом деле', writeHint: 'Мои слова здесь главнее всего', app: 'Ошиблось само приложение', appHint: '«Write to Claudia» в настройках' },
    };
  }
  return {
    unknown: 'I don’t know yet',
    more: (n: number) => `Show ${n} more`,
    everything: 'See everything',
    open: { someone: 'Add someone by hand', ahead: 'All the dates I already know', kept: "What's kept, and privacy", more: 'Add to my digital self', settings: 'Open Settings', hard: "I'm having a hard day", well: 'What made me well', story: 'My story', dread: 'What am I worried about?', wishes: 'Big things I want', waiting: 'On my list', move: 'Do I expect to move?', wanted: 'Places that keep coming up', told: 'A story I tell', comesup: 'What comes up by itself', silence: 'After a long silence', wrote: 'Everything I wrote', out: 'Take out a chat or a service', letters: 'Letters to myself' },
    openDay: 'Open that day',
    see: (time: string) => (time.length === 4 ? `See my ${time}` : `See ${monthTitle(time)}`),
    plan: 'Write down a plan',
    noteOn: 'Write what I remember',
    writeDown: 'Write it down',
    addBirthday: (title: string) => `Add ${title.replace(/^My /, 'my ')}`,
    add: 'Add to my digital self',
    worded: (model: string) => `Put into words by ${model} on this phone`,
    chosen: (model: string) => `${model} chose this line on this phone`,
    choosing: (model: string) => `${model} is looking through the nearest lines on this phone…`,
    fewer: 'Show less',
    save: 'Save',
    year: 'Year, if I know',
    yearLabel: 'The year, if I know it',
    nextTime: 'Next time I ask, this is the answer.',
    kept: 'Kept, in my own words',
    myNote: 'A note I wrote for a day like this',
    heavy: 'This sounds heavy. Something good might help a little.',
    good: 'Show me something good',
    writeTo: 'Who I could write to',
    opens: (name: string) => `Opens ${name}'s page`,
    openTheirs: (name: string) => `Open ${name}`,
    wroteMe: (who: string) => `${who} wrote to me`,
    answeredOn: (day: string) => `I answered on ${day}`,
    again: 'Ask it again',
    isIt: 'Is this it?',
    yes: ['Yes', 'Yes, this answers my question'],
    no: ['No', 'No, this doesn’t answer my question'],
    thatDay: (day: string) => `More from ${day}`,
    sameWords: (words: string[]) => `Same ${words.length === 1 ? 'word' : 'words'}: ${words.join(', ')}`,
    change: ['Change my question', 'Change my question, in the field below'],
    notRight: { title: 'This isn’t right', yes: 'Take back my “Yes”', yesHint: 'I said this line answers my question', yesGone: 'My “Yes” is taken back', write: 'Write down how it really was', writeHint: 'My own words come first here', app: 'Selfkeeper itself got it wrong', appHint: '“Write to Claudia” in Settings' },
  };
}

/** The questions only I can answer that Ask puts under a Russian question (core/questions.ts has them in English), with the example in the field.
 * None of them shows whether a man or a woman asks: «Откуда я родом?», and not «Где я родился?». */
const TELL_RU: Record<string, [string, string]> = {
  born: ['Откуда я родом?', 'Город'],
  'grew-up': ['Где прошло моё детство?', 'Город'],
  parents: ['Что я хочу помнить о родителях?', 'Несколько слов'],
};
/** The words of the card that asks what only I can tell, in the language of the question it stands under. A name stays as my data has it. */
export function tellWords(lang: Lang, asked: Pick<Question, 'id' | 'words' | 'hint' | 'person'>, gone = false): { words: string; hint: string } {
  if (lang === 'ru') {
    if (asked.person) return { words: `Кто для меня ${asked.person}?`, hint: gone ? 'Например: мой дедушка, он учил меня рыбачить' : 'Например: моя сестра, друг со школы' };
    const [words, hint] = TELL_RU[asked.id] ?? [];
    if (words) return { words, hint };
  }
  return { words: asked.words, hint: asked.hint || (asked.person ? 'A few words' : '') };
}

/** Where a line opens: a person's page for a line about a person, the day for a line with a day ("Mar 13, 2020
 * calendar: Anna's birthday" opens Mar 13, 2020), the trip's own page for a trip (it is dated by the day it began), the
 * month for a line about a month, the year for a year. */
export function opens(entry: Entry, lang: Lang = 'en'): { path: string; hint: string } {
  const ru = lang === 'ru';
  const person =
    entry.kind === 'person' && entry.text.includes(': ')
      ? entry.text.slice(0, entry.text.indexOf(': '))
      : entry.kind === 'my words' // "Who Grandpa is to me: my grandfather" (core/mywords.ts)
        ? (/^Who (.+?) (?:is|was) to me: /u.exec(entry.text)?.[1] ?? null)
        : entry.kind === 'their words' && entry.text.includes(': ') // "Grandpa: “Love you”" (core/lead.ts)
          ? entry.text.slice(0, entry.text.indexOf(': '))
          : null;
  if (person) return { path: `/person/${encodeURIComponent(person)}`, hint: ru ? `Откроется страница: ${person}` : `Opens ${person}'s page` };
  if (entry.kind === 'trip' && /^\d{4}-\d{2}-\d{2}$/.test(entry.day)) return { path: `/trip/${entry.day}`, hint: ru ? 'Откроется поездка' : 'Opens the trip' };
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.day)) return { path: `/day/${entry.day}`, hint: ru ? 'Откроется этот день' : 'Opens that day' };
  if (entry.day.length >= 7) return { path: `/month/${entry.day.slice(0, 7)}`, hint: ru ? 'Откроется этот месяц' : 'Opens that month' };
  return { path: `/year/${entry.day}`, hint: ru ? 'Откроется этот год' : 'Opens that year' };
}

/** A kind of line in plainer words, where its own name needs knowing the service, and in Russian for a Russian question. */
const KIND_NAMES: Record<Lang, Record<string, string>> = {
  en: { 'their words': 'their words to me', 'Keep note': 'Google Keep note', time: 'time tracker', 'location history': 'Google Maps history' },
  ru: {
    'my note': 'моя заметка', 'my line': 'моя строчка', 'my answer': 'мой ответ', 'my words': 'мои слова', 'their words': 'их слова', diary: 'дневник', 'Facebook post': 'пост в Facebook', 'Instagram post': 'пост в Instagram', 'X post': 'пост в X',
    'Instagram story': 'история в Instagram', comment: 'комментарий', trip: 'поездка', calendar: 'календарь', day: 'день', 'book read': 'прочитанная книга',
    'Keep note': 'заметка Google Keep', 'AI chat': 'разговор с ИИ', chat: 'переписка', person: 'человек', messages: 'сообщения', photos: 'фото',
    'location history': 'история Google Карт', period: 'цикл', mood: 'настроение', time: 'учёт времени', searches: 'поиск', music: 'музыка',
    watched: 'просмотренное', sleep: 'сон', steps: 'шаги',
  },
};
export const kindName = (lang: Lang, kind: string) => KIND_NAMES[lang][kind] ?? (lang === 'ru' && kind.startsWith('from ') ? `из ${kind.slice(5)}` : kind);
