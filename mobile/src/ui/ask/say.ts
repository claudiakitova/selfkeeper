// The words Ask's screen says around an answer and a drafted reply, in the language of the question or the message:
// a Russian question gets Russian headers, notes and follow-ups, an English one English. Only the words built here;
// the answer's own sentence and the lines of my life come from core/ask.ts and core/answers.ts. Pure, so the tests can
// hold them (mobile/tests/twin.test.ts).

import { inRussian, monthNumber, type Entry } from '../../core/ask.ts';
import { monthTitle } from '../../core/dates.ts';
import { date, during } from '../../core/words.ts';

export type Lang = 'en' | 'ru';

/** The language a question or a message is in: Russian when it has more Cyrillic letters than Latin ones. */
export const langOf = (text: string): Lang => (inRussian(text) ? 'ru' : 'en');

/** The label above an answer counted from my own lines with no AI. One place to reword it: testers didn't understand
 * "From my numbers" (Dec 13, 2026). */
export const FROM_MY_NUMBERS: Record<Lang, string> = { en: 'From my numbers', ru: 'По моим числам' };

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
      unsure: `Ответа в моей жизни для ${model} не нашлось. Вот что ближе всего:`,
      unchecked: `В ответе от ${model} было то, что моя жизнь не подтверждает, поэтому он не показан. Вот что ближе всего:`,
      written: `Написано ${model} на этом телефоне. Каждый номер ведёт к строке ниже.`,
      writing: `${model} пишет ответ на этом телефоне…`,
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
    unsure: `${model} found no answer in my life. These come closest:`,
    unchecked: `${model} wrote something my life doesn’t back up, so it isn’t shown. These come closest:`,
    written: `Written by ${model} on this phone. Each number points to a line below.`,
    writing: `${model} is writing an answer on this phone…`,
  };
}

/** Up to three questions to ask next about the month (YYYY-MM) or the year an answer rests on, in the question's
 * language, each with the kind of line that has to be there for it to be offered: what else happened then, how I felt,
 * who I talked to. */
export function nextQuestions(lang: Lang, time: string): [question: string, about: 'else' | 'mood' | 'people'][] {
  if (lang === 'ru') {
    const first = time.length >= 7 ? monthNumber(`${time}-01`) : Number(time) * 12;
    const then = during(first, time.length >= 7 ? first : first + 11);
    return [
      [`Что ещё было ${then}?`, 'else'],
      [`Какое у меня было настроение ${then}?`, 'mood'],
      [`Кто мне писал ${then}?`, 'people'],
    ];
  }
  const when = time.length >= 7 ? monthTitle(time) : time;
  return [
    [`What else happened in ${when}?`, 'else'],
    [`How did I feel in ${when}?`, 'mood'],
    [`Who did I talk to in ${when}?`, 'people'],
  ];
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
    wrote: (who: string | null) => (ru ? (who ? `Сообщение от ${who}` : 'Сообщение') : `${who ?? 'Someone'} wrote`),
    theyWrote: (who: string, said: string) => (ru ? `${who}: ${said}` : `${who} wrote: ${said}`),
    answered: (day: string) => (ru ? `Мой ответ, ${day}` : `I answered, ${day}`),
    myReply: (who: string | null) => (ru ? (who ? `Мой ответ для ${who}` : 'Мой ответ') : who ? `My reply to ${who}` : 'My reply'),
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

/** Where a line opens: a person's page for a line about a person, the day for a line with a day ("Mar 13, 2020
 * calendar: Anna's birthday" opens Mar 13, 2020), the trip's own page for a trip (it is dated by the day it began), the
 * month for a line about a month, the year for a year. */
export function opens(entry: Entry): { path: string; hint: string } {
  const person = entry.kind === 'person' && entry.text.includes(': ') ? entry.text.slice(0, entry.text.indexOf(': ')) : null;
  if (person) return { path: `/person/${encodeURIComponent(person)}`, hint: `Opens ${person}'s page` };
  if (entry.kind === 'trip' && /^\d{4}-\d{2}-\d{2}$/.test(entry.day)) return { path: `/trip/${entry.day}`, hint: 'Opens the trip' };
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.day)) return { path: `/day/${entry.day}`, hint: 'Opens that day' };
  if (entry.day.length >= 7) return { path: `/month/${entry.day.slice(0, 7)}`, hint: 'Opens that month' };
  return { path: `/year/${entry.day}`, hint: 'Opens that year' };
}

/** A kind of line in plainer words, where its own name needs knowing the service, and in Russian for a Russian question. */
const KIND_NAMES: Record<Lang, Record<string, string>> = {
  en: { 'Keep note': 'Google Keep note', time: 'time tracker', 'location history': 'Google Maps history' },
  ru: {
    'my note': 'моя заметка', diary: 'дневник', 'Facebook post': 'пост в Facebook', 'Instagram post': 'пост в Instagram', 'X post': 'пост в X',
    'Instagram story': 'история в Instagram', comment: 'комментарий', trip: 'поездка', calendar: 'календарь', 'book read': 'прочитанная книга',
    'Keep note': 'заметка Google Keep', 'AI chat': 'разговор с ИИ', chat: 'переписка', person: 'человек', messages: 'сообщения', photos: 'фото',
    'location history': 'история Google Карт', period: 'цикл', mood: 'настроение', time: 'учёт времени', searches: 'поиск', music: 'музыка',
    watched: 'просмотренное', sleep: 'сон', steps: 'шаги',
  },
};
export const kindName = (lang: Lang, kind: string) => KIND_NAMES[lang][kind] ?? kind;
