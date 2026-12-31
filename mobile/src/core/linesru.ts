// A line of my life in a Russian answer. The words in it are mine or somebody's and stay as they were written; what the app itself
// says around them ("21 photos, taken in Istanbul (18)", "Me to Mom", "X by Y") is said in Russian here.
//
// Phone-only: the lines themselves are the same on the computer and stay in English (ask.ts: records).

import type { Entry } from './ask.ts';
import { CONTACT } from './birthdays.ts';
import { SHORT } from './dates.ts';
import { readSaid } from './said.ts';
import * as ru from './words.ts';

const many = (n: string, one: string, few: string, several: string) => { const all = Number(n.replace(/,/g, '')); return `${ru.thousandsRu(all)} ${ru.plural(all, one, few, several)}`; };
/** "Istanbul (18), Berlin (2)" with the places as Russian says them. */
const placesRu = (list: string) => list.split(', ').map((one) => { const at = one.lastIndexOf(' ('); return at < 0 ? ru.placeRu(one) : ru.placeRu(one.slice(0, at)) + one.slice(at); }).join(', ');
const hours = (list: string) => list.replace(/ h(?=\)| \d)/gu, ' ч').replace(/ min(?=\))/gu, ' мин');

const PHOTOS = /^([\d,]+) photos?(?:, taken in (.+))?$/u;
const TRIP = /^Trip to (.+?)(?: \(([^)]+)\))?, ((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d.*?\d{4})(?:, (\d+) days(?:, ([\d,]+) photos)?)?(: .*)?$/u;
const HOME = /^Home in (.+), (\w{3} \d{4}) to (\w{3} \d{4})$/u;
const SLEPT = /^Slept (\d+) h (\d+) min a night on average \((\d+) nights?\)$/u;
const STEPS = /^([\d,]+) steps a day on average \((\d+) days?\)$/u;
const JOB = /^Started (?:as (.+?) )?at (.+)$/u;
/** What the app writes before my words of the pages (mywords.ts), and how that is said in Russian. */
const OF_MINE: [RegExp, string][] = [
  [/^Who (.+?) (?:is|was) to me: /u, '$1: '],
  [/^The phone number of (.+?): /u, '$1, телефон: '],
  [/^A wish of mine that came true: /u, 'Моё желание сбылось: '],
  [/^A wish of mine: (.*) My first step: /su, 'Моё желание: $1 Первый шаг: '],
  [/^A wish of mine: /u, 'Моё желание: '],
  [/^Done from my list: /u, 'Сделано из списка: '],
  [/^On my list: /u, 'В моём списке: '],
  [/^A worry of mine: (.*) How it was: /su, 'Моя тревога: $1 Как вышло: '],
  [/^A story I tell: /u, 'История, которую я рассказываю: '],
  [/^My chapter “([^”]*)”/u, 'Моя глава «$1»'],
  [/^About this chapter of mine/u, 'Об этой главе'],
  [/^My note for a hard day: /u, 'Моя запись для трудного дня: '],
];
const BOTH = /^([^“]+): “(.*)” Me: “(.*)”$/su;

/** "Jan 2019": «января 2019» */
const sinceRu = (month: string) => `${ru.OF_MONTHS[SHORT.indexOf(month.slice(0, 3))]} ${month.slice(4)}`;

/** The words of a line in Russian, without its day. */
export function lineRu({ kind, text, by, still }: Pick<Entry, 'kind' | 'text' | 'by' | 'still'>): string {
  let found: RegExpExecArray | null = null;
  const is = (pattern: RegExp) => (found = pattern.exec(text));
  const at = (n: number) => found?.[n] ?? '';
  switch (kind) {
    case 'photos': return is(PHOTOS) ? `${many(at(1), 'фото', 'фото', 'фото')}${at(2) ? `: ${placesRu(at(2))}` : ''}` : text;
    case 'book read': return by && text.endsWith(` by ${by}`) ? `«${text.slice(0, -by.length - 4)}», ${by}` : `«${text}»`;
    case 'watched': return text.replace(/^Watched /u, '');
    case 'searches': return text.replace(/^Searched for /u, 'Запросы: ');
    case 'messages': return text.replace(/^Messages with /u, 'Сообщения: ');
    case 'music': return text.startsWith('Listened most to ') ? `Больше всего: ${hours(text.slice(17))}` : text;
    case 'time': return text.startsWith('Time spent: ') ? `Время: ${hours(text.slice(12))}` : text;
    case 'location history': return text.startsWith('Visited ') ? `Места: ${placesRu(text.slice(8))}` : text;
    case 'sleep': return is(SLEPT) ? `Сон: ${at(1)} ч ${at(2)} мин за ночь в среднем (${many(at(3), 'ночь', 'ночи', 'ночей')})` : text;
    case 'steps': return is(STEPS) ? `${many(at(1), 'шаг', 'шага', 'шагов')} в день в среднем (${many(at(2), 'день', 'дня', 'дней')})` : text;
    case 'home': return is(HOME) ? `Дом: ${ru.placeRu(at(1))}, ${still ? `с ${sinceRu(at(2))}` : `${ru.date(at(2))} – ${ru.date(at(3))}`}` : text;
    case 'trip': return is(TRIP) ? `Поездка: ${ru.inWords(at(1).split(', ').map(ru.placeRu))}${at(2) ? ` (${ru.inWords(at(2).split(', ').map(ru.placeRu))})` : ''}, ${ru.date(at(3))}${at(4) ? `, ${many(at(4), 'день', 'дня', 'дней')}` : ''}${at(5) ? `, ${many(at(5), 'фото', 'фото', 'фото')}` : ''}${at(6).replace(/^:/u, '.')}` : text;
    case 'LinkedIn': return is(JOB) ? `Начало работы: ${at(1) ? `${at(1)}, ` : ''}${at(2)}` : text.replace(/^Left /u, 'Конец работы: ');
    case 'contact': return text.endsWith(CONTACT) ? `День рождения: ${text.slice(0, -CONTACT.length)}` : text;
    case 'period': return text === 'Period started' ? 'Начались месячные' : text;
    case 'my words': {
      const own = OF_MINE.find(([start]) => start.test(text));
      return own ? text.replace(own[0], own[1]) : text;
    }
    case 'reminder': return text.replace(/^Done: /u, 'Сделано: ');
    case 'chat': case 'their words': {
      if (is(BOTH)) return `${at(1)}: «${at(2)}» Мой ответ: «${at(3)}»`;
      const alone = readSaid(text);
      const where = alone?.to ?? alone?.group;
      return alone ? `${alone.by ?? 'Мои слова'}${where ? ` (${where})` : ''}: «${alone.words}»` : text;
    }
    default: return text;
  }
}
