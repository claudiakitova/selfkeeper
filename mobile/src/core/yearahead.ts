// "Predict my 2027": the one thing that will probably happen first, with why and how often it did before, then a line for each
// page that has a count of its own (wanted.ts, dread.ts, silence.ts, wishes.ts), then the dates that are sure (coming.ts). Each
// opens its page. Until Dec 26, 2026 it told how many messages I would write, and nobody asks for that.
//
// A line shows only when its page would show the count, so with too few cases it stays away. When there is none at all, the dates
// come first (future.ts). In English and Russian. Phone-only.

import { saidDates } from './coming.ts';
import { joined, MONTH_NAMES } from './dates.ts';
import { better } from './dread.ts';
import type { LeadLife, Page } from './lead.ts';
import type { Often } from './often.ts';
import { cameTrue, wanted } from './wishes.ts';
import * as ru from './words.ts';

/** One line of it: `count` is drawn as dots, and `often` says it. */
export type Foreseen = { id: 'place' | 'dread' | 'friend' | 'wishes' | 'dates'; title: string; detail: string; count?: Often; often?: string; open: Page };
export type Forecast = { first: Foreseen; rows: Foreseen[] };

const FRACTIONS: [number, number][] = [[1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3], [3, 4], [4, 5]];
/** A count of many cases as a few dots: 11 of 14 is about 4 of 5, the same share its page says in words (ahead-me.ts). */
export function about({ yes, all }: Often): Often {
  const share = yes / all;
  if (share === 1) return { yes: 5, all: 5 };
  if (share > 0.85) return { yes: 9, all: 10 };
  if (share < 0.22) return { yes: 1, all: Math.min(10, Math.round(all / Math.max(yes, 1))) };
  const [part, whole] = FRACTIONS.reduce((best, one) => (Math.abs(one[0] / one[1] - share) < Math.abs(best[0] / best[1] - share) ? one : best));
  return { yes: part, all: whole };
}
const FEW = 14; // as many dots as fit on a line with their words

const timesOf = ({ yes, all }: Often, russian: boolean) => (russian ? `${yes} ${ru.plural(yes, 'раз', 'раза', 'раз')} из ${all}` : `${yes} of ${all} times`);
/** Few cases as they are, and more than fit on a line as about how many of five. */
function drawn(count: Often, russian: boolean, rough = count.all > FEW): Pick<Foreseen, 'count' | 'often'> {
  if (count.yes === count.all) return { count: count.all > FEW ? about(count) : count, often: russian ? 'каждый раз' : 'every time' };
  const some = rough ? about(count) : count;
  return { count: some, often: `${rough ? (russian ? 'примерно ' : 'about ') : ''}${timesOf(some, russian)}` };
}

function place(life: LeadLife, russian: boolean): Foreseen | null {
  const [one] = life.pages?.places() ?? [];
  const went = one && life.pages?.went();
  if (!one || !went) return null;
  const months = [...new Set(one.months)].map((month) => Number(month.slice(5, 7)) - 1);
  const likely = went.top.yes * 2 >= went.top.all;
  const base = { id: 'place', open: 'wanted', ...drawn(went.top, russian, true) } as const;
  if (russian) return { ...base, title: `${likely ? 'Скорее всего' : 'Может быть'}, впереди поездка: ${ru.placeRu(one.name)}`, detail: `Это место повторялось в ${ru.inWords(months.map((month) => ru.IN_MONTHS[month]))}. Такие места становились поездкой за полгода.` };
  return { ...base, title: likely ? `I'll probably go to ${one.name}` : `I might go to ${one.name}`, detail: `It came up in ${joined(months.map((month) => MONTH_NAMES[month]))}. Places like that became a trip within half a year.` };
}

function dread(life: LeadLife, russian: boolean): Foreseen | null {
  const count = life.pages && better(life.pages.dreads());
  if (!count) return null;
  return { id: 'dread', open: 'dread', title: russian ? 'То, что меня пугает, пройдёт лучше' : 'What worries me will go better', detail: russian ? 'Выходило лучше, чем мне казалось' : 'It went better than I wrote', ...drawn(count, russian) };
}

/** The same day when at least half of them did, and otherwise that they wrote back at all. */
function friend(life: LeadLife, russian: boolean): Foreseen | null {
  const wrote = life.pages?.wroteFirst();
  if (!wrote) return null;
  const { all, sameDay } = wrote;
  const sameDays = sameDay * 2 >= all;
  const count = { yes: sameDays ? sameDay : sameDay + wrote.later, all };
  if (count.yes * 2 < all) return null;
  const title = russian ? 'Давний друг ответит' : 'An old friend will write back';
  const detail = russian ? `${sameDays ? 'В тот же день, если' : 'Если'} первое сообщение моё` : sameDays ? 'The same day, if I write first' : 'If I write first';
  return { id: 'friend', open: 'silence', title, detail, ...drawn(count, russian) };
}

const NAMED = 2; // how many wishes are named
function wishes(life: LeadLife, russian: boolean): Foreseen | null {
  const all = life.pages?.wishes() ?? [];
  const open = wanted(all);
  const came = cameTrue(all, life.today);
  if (!came || !open.length) return null;
  const more = open.length - NAMED;
  const names = open.slice(0, NAMED).map(({ text }) => (russian ? `«${text}»` : `“${text}”`));
  const detail = more > 0 ? `${names.join(', ')} ${russian ? 'и ещё' : 'and'} ${more}${russian ? '' : ' more'}` : russian ? ru.inWords(names) : joined(names);
  const count = about(came.count);
  return {
    id: 'wishes', open: 'wishes', detail, count,
    title: russian ? 'Часть моих желаний сбудется' : 'Some of my wishes will come true',
    often: russian ? `примерно ${count.yes} из ${count.all} за два года` : `about ${count.yes} of ${count.all} in two years`,
  };
}

function dates(life: LeadLife, year: number, russian: boolean): Foreseen | null {
  const all = life.coming?.(year === Number(life.today.slice(0, 4)) ? life.today : `${year}-01-01`, `${year}-12-31`) ?? [];
  if (!all.length) return null;
  const n = all.length;
  const title = russian ? `${n} ${ru.plural(n, 'дату', 'даты', 'дат')} я уже знаю` : n === 1 ? 'One date is sure' : `${n} dates are sure`;
  return { id: 'dates', open: 'ahead', title, detail: saidDates(all, russian, { most: 1, more: false }).replace(/\.$/u, '') };
}

/** What my own past says about a year of mine, or null when it has too little to count: then the dates are the answer. */
export function forecast(life: LeadLife, year: number, russian: boolean): Forecast | null {
  const all = [place, dread, friend, wishes].flatMap((one) => one(life, russian) ?? []);
  // what happened less than half the time is no prediction to begin with
  const first = all.find(({ id, count }) => id !== 'place' || (count && count.yes * 2 >= count.all));
  if (!first) return null;
  const sure = dates(life, year, russian);
  return { first, rows: [...all.filter((one) => one !== first), ...(sure ? [sure] : [])] };
}

const said = ({ title, detail, often }: Foreseen): string => `${title}. ${detail.replace(/[.!?…]$/u, '')}${often ? `, ${often}` : ''}.`;
/** The first of it as a sentence, for who hears the answer. */
export const forecastSaid = ({ first }: Forecast): string => said(first);
/** "I'll probably go to Lisbon. It came up in ...": the same words for "Where will I go next?", or null when it is no prediction. */
export function placeSaid(life: LeadLife, russian: boolean): string | null {
  const one = place(life, russian);
  return one?.count && one.count.yes * 2 >= one.count.all ? said(one) : null;
}
