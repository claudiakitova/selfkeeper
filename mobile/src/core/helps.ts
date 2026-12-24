// What goes with my good days, my sleep and my steps, day by day: "What helps me sleep?", "How can I walk more?", "What makes
// me happy?", «Что помогает мне спать?». The days are set side by side: after I walked more than usual or less, after a
// longer night or a shorter one, at weekends and on other days, on trips and at home. Only what is clearly apart is said,
// with both numbers. It shows what went together, not what caused what. Phone only.

import { careOf } from './chapters.ts';
import { addDays, thousands } from './dates.ts';
import type { LeadLife } from './lead.ts';
import { moodNumber } from './moods.ts';
import { apart, mean, timeSlept } from './theday.ts';
import * as ru from './words.ts';

export type Goes = 'sleep' | 'steps' | 'mood';
type Beside = 'walked' | 'slept' | 'weekend' | 'trip';
type Pair = { by: Beside; yes: number[]; no: number[] };

const LEAST: Record<Beside, number> = { walked: 30, slept: 30, weekend: 30, trip: 14 }; // days each side needs
const CLEAR = 3; // standard errors: with a few comparisons at once, less than this comes up by chance
const NEAR: Record<Goes, number> = { sleep: 10, steps: 300, mood: 10 }; // closer than this is about the same: minutes, steps, good days in 100

const middle = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const weekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());

/** Every day with a number of this kind: minutes asleep (the day I woke up), steps, or 100 for a day marked good and 0 for another. */
function daily(kind: Goes, life: LeadLife): Map<string, number> {
  const out = new Map<string, number>();
  const moods = new Map<string, number[]>();
  for (const month of life.months?.values() ?? []) {
    if (kind === 'mood') for (const [day, mood] of month.moods) { const n = moodNumber(mood); if (n !== null) moods.set(day, [...(moods.get(day) ?? []), n]); }
    else for (const [day, n] of month[kind]) if (n > 0) out.set(day, n);
  }
  for (const [day, all] of moods) out.set(day, all.reduce((sum, n) => sum + n, 0) / all.length >= 4 ? 100 : 0);
  // today isn't over, and a time I handle with care isn't counted
  for (const day of out.keys()) if (day > life.today || (kind === 'steps' && day === life.today) || careOf(life.mine, day)) out.delete(day);
  return out;
}

/** The days of one kind, split by each thing that can be beside them. */
function sideBySide(kind: Goes, life: LeadLife, values: Map<string, number>): Pair[] {
  const [steps, sleep] = [kind === 'steps' ? null : daily('steps', life), kind === 'sleep' ? null : daily('sleep', life)];
  const away = new Set<string>();
  for (const month of life.months?.values() ?? []) for (const { start, end } of month.trips) for (let day = kind === 'sleep' ? addDays(start, 1) : start, n = 0; day <= end && n < 400; day = addDays(day, 1), n++) away.add(day);
  const split = (by: Beside, side: (day: string) => boolean | null): Pair => {
    const pair: Pair = { by, yes: [], no: [] };
    for (const [day, n] of values) { const one = side(day); if (one !== null) (one ? pair.yes : pair.no).push(n); }
    return pair;
  };
  /** The days are split in the middle: the half with more of it had more than usual. */
  const more = (by: Beside, other: Map<string, number>, at: (day: string) => string): Pair => {
    const known = [...values.keys()].flatMap((day) => other.get(at(day)) ?? []);
    if (!known.length) return { by, yes: [], no: [] };
    const usual = middle(known);
    return split(by, (day) => { const n = other.get(at(day)); return n === undefined ? null : n >= usual; });
  };
  return [
    ...(steps ? [more('walked', steps, (day) => (kind === 'sleep' ? addDays(day, -1) : day))] : []), // the day before the night
    ...(sleep ? [more('slept', sleep, (day) => day)] : []), // the night before the day
    split('weekend', weekend),
    split('trip', (day) => away.has(day)),
  ].filter(({ by, yes, no }) => yes.length >= LEAST[by] && no.length >= LEAST[by]);
}

const EN: Record<Goes, Record<Beside, string>> = {
  sleep: { walked: 'After days I walked more than usual', slept: '', weekend: 'On the nights before Saturday and Sunday', trip: 'On trips' },
  steps: { walked: '', slept: 'After nights I slept more than usual', weekend: 'On weekends', trip: 'On trips' },
  mood: { walked: 'On days I walked more than usual', slept: 'After nights I slept more than usual', weekend: 'On weekends', trip: 'On trips' },
};
const RU: Record<Beside, string> = { walked: 'Когда шагов было больше обычного', slept: 'Когда сна было больше обычного', weekend: 'По выходным', trip: 'В поездках' };
const SAME: Record<Beside, string> = { walked: 'days I walked more', slept: 'nights I slept more', weekend: 'weekends', trip: 'trips' };
const SAME_RU: Record<Beside, string> = { walked: 'шаги', slept: 'сон', weekend: 'выходные', trip: 'поездки' };

/** What went with my sleep, my steps or my good days, the clearest first, two at most: "After days I walked more than usual I slept
 * longer: 7 h 31 min, against 7 h 4 min." Empty when nothing is clear. `none` says so then, naming what was set side by side; null
 * when there are too few days. */
export function goesWith(kind: Goes, life: LeadLife, russian = false): { average: number; clear: string[]; none: string } | null {
  const values = daily(kind, life);
  if (values.size < 60) return null;
  const pairs = sideBySide(kind, life, values);
  if (!pairs.length) return null;
  const amount = (n: number) => (kind === 'sleep' ? timeSlept(n, russian) : kind === 'steps' ? (russian ? ru.thousandsRu(n) : thousands(n)) : `${n}%`);
  const clear = pairs.map((pair) => ({ ...pair, a: mean(pair.yes), b: mean(pair.no), sure: apart(pair.yes, pair.no) }))
    .filter(({ a, b, sure }) => sure >= CLEAR && Math.abs(a - b) >= NEAR[kind]).sort((x, y) => y.sure - x.sure).slice(0, 2)
    .map(({ by, a, b }) => {
      const up = a > b;
      if (russian) {
        const what = kind === 'sleep' ? `сон ${up ? 'длиннее' : 'короче'}` : kind === 'steps' ? `шагов ${up ? 'больше' : 'меньше'}` : `хороших дней ${up ? 'больше' : 'меньше'}`;
        return `${RU[by]}, ${what}: ${amount(a)} против ${amount(b)}.`.replace(/^(По выходным|В поездках),/u, '$1');
      }
      if (kind === 'mood') return `${EN.mood[by]} I felt good ${up ? 'more' : 'less'} often: ${amount(a)} of those days, against ${amount(b)} of the others.`;
      return `${EN[kind][by]} I ${kind === 'sleep' ? 'slept' : 'walked'} ${up ? (kind === 'sleep' ? 'longer' : 'more') : 'less'}: ${amount(a)}${kind === 'steps' ? ' steps a day' : ''}, against ${amount(b)}.`;
    });
  const tried = pairs.map(({ by }) => (russian ? SAME_RU : SAME)[by]);
  const none = russian ? `Заметной разницы не видно (${tried.join(', ')}).` : `Nothing here makes a clear difference: not ${tried.length > 1 ? `${tried.slice(0, -1).join(', not ')} and not ${tried[tried.length - 1]}` : tried[0]}.`;
  return { average: mean([...values.values()]), clear, none };
}
