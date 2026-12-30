// "What's the oldest thing here?", "How far back does my data go?", «С какого года здесь мои данные?»: the first month anything of mine is
// from, what it is, and the oldest line of my own.
//
// Phone-only.

import { quote, tellable, tidy } from './again.ts';
import { careHidden, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { joined, monthTitle, when } from './dates.ts';
import { kindsOf } from './kinds.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const OLDEST = /^(?:what(?:'s| is) the (?:oldest|earliest|first) thing (?:here|in here)|что здесь самое старое)$/u;
const NEWEST = /^(?:(?:what(?:'s| is) )?(?:the )?(?:newest|latest|last|most recent) (?:thing|entry|data|record) (?:here|in here|you have|i have|in my data)|(?:how recent is|until when (?:is|does)|when does) (?:my|the) data(?: (?:end|stop|go))?|что здесь самое (?:новое|свежее|последнее)|до какого (?:года|месяца|времени) (?:здесь |тут )?(?:(?:есть|идут) )?(?:мои )?данные)$/u;
const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post']);

export function aboutOldest(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const oldest = OLDEST.test(q);
  if (!oldest && !NEWEST.test(q)) return null;
  const russian = ru.isCyrillic(question);
  const kinds = (life.kept?.() ?? []).flatMap(({ what, span }) => (span ? [{ what, at: span[oldest ? 0 : 1] }] : [])).filter(({ at }) => at.length >= 7 && at <= life.today.slice(0, 7) && !careOf(life.mine, at));
  if (!kinds.length) return null;
  const edge = kinds.map(({ at }) => at).sort()[oldest ? 0 : kinds.length - 1];
  const its = [...new Set(kinds.filter(({ at }) => at === edge).map(({ what }) => what))];
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const lines = life.found.filter((entry) => OWN.has(entry.kind) && entry.day.length === 10 && entry.day <= life.today && !hide?.(entry) && !careOf(life.mine, entry.day) && tellable(life, entry.text)).sort((a, b) => (a.day < b.day ? -1 : 1));
  const line = oldest ? lines[0] : lines[lines.length - 1];
  const month = russian ? ru.monthLabel(Number(edge.slice(0, 4)) * 12 + Number(edge.slice(5, 7)) - 1) : monthTitle(edge);
  const list = its.length > 4 ? [...its.slice(0, 3), `${its.length - 3} more kinds`] : its;
  const said = !line ? '' : russian ? ` ${oldest ? 'Самые старые' : 'Самые новые'} мои слова, ${ru.date(when(line.day))}: ${quote(line.text, true)}` : ` The ${oldest ? 'oldest' : 'newest'} line of my own is from ${when(line.day)}: ${quote(line.text, false)}`;
  const say = russian ? `${oldest ? 'Самое старое здесь' : 'Самое новое здесь'}: ${month}.${said}` : `${oldest ? 'My data here begins in' : 'My data here goes on until'} ${month}, with ${joined(list)}.${said}`;
  return { kind: 'answer', say, from: 'data', lines: [], rest: line ? [line] : [], sure: true, open: 'kept' };
}
