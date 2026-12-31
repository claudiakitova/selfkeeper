// "What did I write on Reddit?": the lines of an app Selfkeeper doesn't know, whose name I gave when I added its file. The
// app says "In: 49 lines from Reddit", so a question that names Reddit counts them the same way and shows them, the newest
// first. A question about something in them ("what did I write on Reddit about tomatoes") shows the lines that have it.

import { careHidden, timesIn } from './ask.ts';
import { count, monthTitle } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { marksOf } from './mywords.ts';
import * as ru from './words.ts';

const FROM = 'from ';
/** The words of a question that say nothing of what the lines are about. */
const PLAIN = new Set(
  ('what whats when where which who how many much often did do does have has had is are was were can could you i me my mine myself we the a an any anything something everything all some of to in into on at from with for and or '
    + 'about there here it its them they this that these those last first latest newest oldest recent recently ever yet still so ok hey please just really year month week today '
    + 'write writes wrote written writing say said saying post posts posted posting comment comments commented line lines words entries entry things thing tell show find list see look open read get got give know '
    + 'add added put import imported upload uploaded load loaded bring brought come came file files export exports data copy app site page account history use used using '
    + 'january february march april may june july august september october november december '
    + 'что чего кто как когда где сколько какие какой какая какое ли есть был была было были я мы ты мне меня мой моя мое мои моих мою у в во на из с со о об про по и а ну же это эти там тут здесь все всё '
    + 'писал писала писали написал написала написано пишу говорил говорила сказал сказала постил постила комментировал комментировала строк строки строка слова записи запись посты комментарии '
    + 'последний последняя последнее последние последнего первый первое первые раз покажи найди расскажи открой прочитай добавил добавила добавлено загрузил загрузила загружено файл файла данные приложение год году года месяц').split(' '),
);
const plain = (text: string) => text.toLocaleLowerCase().replace(/ё/gu, 'е').replace(/['’]/gu, '');
const wordsOf = (text: string): string[] => plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];
/** "tomatoes" and "tomato", «помидоры» and «помидоров»: the beginning of a word is enough. */
const stem = (word: string) => (word.length > 5 ? word.slice(0, word.length - 2) : word.replace(/s$/u, ''));

/** The apps my lines are from, once for a life. */
const APPS = new WeakMap<LeadLife['found'], string[]>();
export function fromApp(question: string, at: Pick<LeadLife, 'found' | 'mine' | 'today'>): Reply | null {
  let apps = APPS.get(at.found);
  if (!apps) {
    const kinds = new Set<string>();
    for (const { kind } of at.found) kinds.add(kind);
    APPS.set(at.found, (apps = [...kinds].filter((kind) => kind.startsWith(FROM))));
  }
  if (!apps.length) return null;
  const said = wordsOf(question);
  const app = apps.map((kind) => ({ kind, name: kind.slice(FROM.length), words: wordsOf(kind.slice(FROM.length)) }))
    .filter(({ words }) => words.length > 0 && said.some((_, i) => words.every((word, k) => said[i + k] === word)))
    .sort((a, b) => b.words.length - a.words.length)[0];
  if (!app) return null;
  const about = said.filter((word) => !app.words.includes(word) && !PLAIN.has(word) && !/^\d+$/u.test(word)).map(stem);
  const hide = careHidden(marksOf(at.mine), question, at.today);
  const { times } = timesIn(question, at.today);
  const month = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  const lines = at.found
    .filter((entry) => entry.kind === app.kind && !hide?.(entry))
    .filter(({ day }) => !times.length || times.some(([, from, until]) => month(day) >= from && month(day) <= until))
    .filter(({ text }) => { const here = wordsOf(text); return about.every((one) => here.some((word) => word.startsWith(one))); })
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  if (!lines.length) return null;
  const russian = ru.isCyrillic(question);
  const [first, last] = [lines[lines.length - 1].day.slice(0, 7), lines[0].day.slice(0, 7)];
  const early = first.slice(0, 4) === last.slice(0, 4) ? monthTitle(first).replace(/ \d{4}$/u, '') : monthTitle(first);
  const say = russian
    ? `Из ${app.name}: ${lines.length} ${ru.plural(lines.length, 'строка', 'строки', 'строк')}, ${ru.during(month(first), month(last))}.`
    : `${count(lines.length, 'line')} from ${app.name}, ${first === last ? `in ${monthTitle(first)}` : `from ${early} to ${monthTitle(last)}`}.`;
  // "when did I first write on Reddit" begins with the oldest
  const shown = /(?<!\p{L})(?:first|oldest|перв\p{L}*)(?!\p{L})/iu.test(question) ? [...lines].reverse() : lines;
  return { kind: 'answer', say, from: 'counted', lines: shown.slice(0, 3), rest: shown.slice(3), sure: true };
}
