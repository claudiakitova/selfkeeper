// What made me well: my best and lowest months, from my mood diary, set beside the rest of my life. A port of
// toolkit/selfkeeper/well.py; tests/well.test.ts checks it against the toolkit on Irene's made-up life (fixture
// demo-well.json, made by scripts/make_fixtures.py).
//
// A month counts when the diary has 5 or more days with a mood in it. My best months are the top third of my own
// months by average mood, my lowest months the bottom third: my own range, not a scale, so a lower month can still have
// been a good one. In the data they are 'good' and 'hard'. Then the months are set side by side: with a trip and
// without, when I slept or walked more and less than I usually do, who I wrote with most, where I worked and where I
// lived. Each line only counts. It shows what went together, not what caused what, and it doesn't diagnose or predict
// anything. With fewer than 6 months of moods there is nothing to say.

import { inCare } from './chapters.ts';
import { when } from './dates.ts';
import { mostCommon, type Life } from './life.ts';
import type { Mine } from './mine.ts';
import { isGone } from './people.ts';
import type { Counter, FileLife } from './readers.ts';
import { casefold } from './text.ts';

/** Daylio's words, and a few like them. */
const WORDS = new Map<string, number>(Object.entries({ rad: 5, great: 5, good: 4, meh: 3, okay: 3, ok: 3, bad: 2, awful: 1, terrible: 1 }));
export const MIN_DAYS = 5; // a month counts with this many days of moods, or nights of sleep, or days of steps
export const MIN_MONTHS = 6; // fewer months than this say nothing
const MIN_SIDE = 2; // two things are set side by side only when each has this many months
const MOST = 3; // how many people, jobs or homes are set side by side

/** What's set beside the months: its words, how many months, and how many of them were good and hard. */
export type Side = [label: string, months: number, good: number, hard: number];
export type Kind = 'good' | 'hard' | '';
/** One comparison: what it is, the first and last month it covers, and its sides. */
export type Beside = { what: string; from: string; to: string; sides: Side[] };
export type Well = { months: [month: string, mood: number, days: number, kind: Kind][]; sides: Beside[] };

/** A mood as a number: the number it is, or Daylio's word for it. Null for a word I don't know. */
function moodNumber(mood: string): number | null {
  const text = mood.trim().replace(/,/g, '.');
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(text)) return Number(text);
  return WORDS.get(casefold(text)) ?? null;
}

/** company → [first month, last month] from LinkedIn's lines ("Started as Designer at Studio Kran", "Left Studio Kran"). */
function jobs(work: FileLife['work']): Map<string, [string, string]> {
  const spans = new Map<string, [string, string]>();
  for (const month of [...work.keys()].sort()) {
    for (const [, text] of work.get(month) ?? []) {
      if (text.startsWith('Left ')) {
        const company = text.slice(5);
        spans.set(company, [spans.get(company)?.[0] ?? month, month]);
      } else if (text.startsWith('Started') && text.includes(' at ')) {
        const company = text.slice(text.indexOf(' at ') + 4);
        if (!spans.has(company)) spans.set(company, [month, '9999-12']);
      }
    }
  }
  return spans;
}

/** month → the average a day (whole, rounded down), for the months with enough days. */
function averages(byMonth: Map<string, Counter>, months: string[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const month of months) {
    const days = byMonth.get(month);
    if (!days || days.size < MIN_DAYS) continue;
    let sum = 0;
    for (const n of days.values()) sum += n;
    out.set(month, Math.floor(sum / days.size));
  }
  return out;
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** A list for each name, in the order the names first came up. */
function gather(months: string[], nameOf: (month: string) => string | null | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const month of months) {
    const name = nameOf(month);
    if (!name) continue;
    const some = out.get(name);
    if (some) some.push(month);
    else out.set(name, [month]);
  }
  return out;
}

/** The names with the most months first, `MOST` at most; a tie keeps the order they came up in. */
const most = (groups: Map<string, string[]>) => [...groups].sort((a, b) => b[1].length - a[1].length).slice(0, MOST);

/**
 * My months by average mood, and which are my best (the top third, 'good') and my lowest (the bottom third, 'hard'): the
 * one rule for "best" and "lowest" everywhere (well.py: mood_months). Oldest first; none when the mood diary has fewer
 * than 6 months with enough days. `ranked` lists one kind, the clearest first.
 */
export function moodMonths(moods: FileLife['moods']): Well['months'] {
  const months = new Map<string, [number, number]>();
  for (const [month, days] of moods) {
    const numbers = days.map(([, mood]) => moodNumber(mood)).filter((n): n is number => n !== null);
    if (numbers.length >= MIN_DAYS) months.set(month, [numbers.reduce((sum, n) => sum + n, 0) / numbers.length, numbers.length]);
  }
  if (months.size < MIN_MONTHS) return [];
  const order = [...months].sort((a, b) => a[1][0] - b[1][0] || byText(a[0], b[0])).map(([month]) => month);
  const third = Math.floor(order.length / 3);
  const hard = new Set(order.slice(0, third));
  const good = new Set(order.slice(-third)); // never none: 6 months or more
  return [...months].sort((a, b) => byText(a[0], b[0])).map(([month, [mood, days]]) => [month, mood, days, good.has(month) ? 'good' : hard.has(month) ? 'hard' : '']);
}

/**
 * The months nothing brings up by itself as something good: my lowest months, and any month whose average is under the
 * middle of the diary's marks ("meh"), also when the diary is too short to have a lowest third. Phone only.
 */
export function lowMonths(moods: FileLife['moods']): Set<string> {
  const low = new Set(moodMonths(moods).filter((month) => month[3] === 'hard').map((month) => month[0]));
  const meh = WORDS.get('meh') as number;
  const marks = [...moods].map(([month, days]) => [month, days.map(([, mood]) => moodNumber(mood)).filter((n): n is number => n !== null)] as const);
  // a diary whose highest mark is 3 has another middle: only the lowest third is known then
  if (!marks.some(([, numbers]) => numbers.some((n) => n > meh))) return low;
  for (const [month, numbers] of marks) {
    if (numbers.length && numbers.reduce((sum, n) => sum + n, 0) / numbers.length < meh) low.add(month);
  }
  return low;
}

/**
 * My months with their average mood and whether they were good or hard, and what they're set beside (well.py: well).
 * Null when the mood diary has fewer than 6 months. `files` is what the downloads say; `life` gives the trips and homes.
 */
export function well(files: Pick<FileLife, 'moods' | 'sleep' | 'steps' | 'talk' | 'work'>, life: Pick<Life, 'trips' | 'homes'>): Well | null {
  const months = moodMonths(files.moods);
  if (!months.length) return null;
  const good = new Set(months.filter((month) => month[3] === 'good').map((month) => month[0]));
  const hard = new Set(months.filter((month) => month[3] === 'hard').map((month) => month[0]));
  const each = months.map((month) => month[0]);

  const sides: Beside[] = [];
  /** One comparison, when at least two of its groups have enough months. */
  const beside = (what: string, groups: [string, string[]][]) => {
    const enough = groups.filter(([, some]) => some.length >= MIN_SIDE);
    if (enough.length < 2) return;
    const covered = enough.flatMap(([, some]) => some).sort();
    sides.push({
      what,
      from: covered[0],
      to: covered[covered.length - 1],
      sides: enough.map(([label, some]): Side => [label, some.length, some.filter((m) => good.has(m)).length, some.filter((m) => hard.has(m)).length]),
    });
  };

  const away = each.filter((month) => life.trips.some((trip) => trip.start.slice(0, 7) <= month && month <= trip.end.slice(0, 7)));
  beside('Trips', [['Months with a trip', away], ['Months without one', each.filter((month) => !away.includes(month))]]);

  for (const [what, byMonth, more, less] of [
    ['Sleep', files.sleep, 'Months I slept more', 'Months I slept less'],
    ['Steps', files.steps, 'Months I walked more', 'Months I walked less'],
  ] as const) {
    const usual = averages(byMonth, each);
    const ranked = [...usual.keys()].sort((a, b) => (usual.get(a) as number) - (usual.get(b) as number) || byText(a, b));
    const half = Math.floor(ranked.length / 2);
    beside(what, [[more, ranked.slice(half).sort()], [less, ranked.slice(0, half).sort()]]);
  }

  // the person I wrote with most that month, group chats apart
  const wrote = gather(each, (month) => {
    const people = new Map([...(files.talk.get(month) ?? [])].filter(([person]) => !person.endsWith(' (group)')));
    return mostCommon(people, 1)[0]?.[0];
  });
  beside('People', most(wrote).map(([person, some]) => [`${WROTE_WITH}${person}`, some]));

  const spans = jobs(files.work);
  const at = gather(each, (month) => {
    let held: string | null = null; // the job I started last
    for (const [company, [first, last]] of spans) {
      if (first <= month && month <= last && (held === null || first > (spans.get(held) as [string, string])[0])) held = company;
    }
    return held;
  });
  beside('Work', most(at).map(([company, some]) => [`Months at ${company}`, some]));

  const lived = gather(each, (month) => life.homes.get(month));
  beside('Homes', most(lived).map(([town, some]) => [`Months in ${town}`, some]));

  return { months, sides };
}

const WROTE_WITH = 'Months I wrote most with ';

/**
 * The reading as the screen shows it, with my marks (phone only: the marks are what I typed on the phone, so well.py
 * has no twin of this). Someone I said has died is never named in a comparison ("Months I wrote most with Grandpa"),
 * so the sentence at the top can't be about them; someone I keep out of Today is, since I came here to look (Dec 21,
 * 2026); a comparison left with fewer than two sides goes. The
 * months themselves stay in the counts: only their names are kept out (see monthsShown).
 */
export function withMarks(found: Well, mine: Mine): Well {
  const sides = found.sides
    .map((beside) => ({ ...beside, sides: beside.sides.filter(([label]) => !(label.startsWith(WROTE_WITH) && isGone(mine, label.slice(WROTE_WITH.length)))) }))
    .filter((beside) => beside.sides.length >= 2);
  return { months: found.months, sides };
}

/** My best or lowest months to tap, without the months in a time I keep with care: those open only from My story. */
export const monthsShown = (months: Well['months'], kind: 'good' | 'hard', mine: Mine): string[] => ranked(months, kind).filter((month) => !inCare(mine, month));

/** "Months with a trip: 2 of 3 were good, 0 hard". */
export function line([label, count, good, hard]: Side): string {
  return `${label}: ${good} of ${count} were good, ${hard} hard`;
}

/** The months of one kind, the clearest first: my best months from the best down, my lowest from the lowest up (well.py: ranked). */
export function ranked(months: Well['months'], kind: 'good' | 'hard'): string[] {
  const some = months.filter((month) => month[3] === kind).sort((a, b) => a[1] - b[1] || byText(a[0], b[0]));
  return (kind === 'good' ? some.reverse() : some).map((month) => month[0]);
}

export const CLEAR_MONTHS = 6; // a side is named only when it, and the months it's set against, have this many months each
export const CLEAR_GAP = 3; // and with this many months between them, its rate against theirs, counted on the smaller of the two
export const NOTHING = 'Nothing stands out clearly yet.';
const SUBJECT: Record<string, string> = { 'Months without one': 'Months without a trip' };
const subject = (label: string) => SUBJECT[label] ?? label;

export type Clearest = { label: string; kind: 'good' | 'hard'; count: number; months: number; others: number; of: number; against: string };

/**
 * The clearest thing that went with my best or my lowest months, or null (well.py: clearest). A side is set against the
 * other sides of its comparison, both with 6 months or more. It leans when its share of best months (or lowest) is at
 * least twice the others' share, and the two shares are at least 3 months apart, counted on the smaller of the two: 4
 * of 9 against 1 of 9 is 3 months apart. A difference of a month or two is never named: with a third of the months in
 * each list it happens by chance all the time.
 */
export function clearest(sides: Beside[], only?: Clearest['kind']): Clearest | null {
  let best: (Clearest & { lead: number }) | null = null;
  for (const beside of sides) {
    for (let i = 0; i < beside.sides.length; i++) {
      const [label, months, g, h] = beside.sides[i];
      const rest = beside.sides.filter((_, j) => j !== i);
      const others = rest.reduce((sum, side) => sum + side[1], 0);
      if (months < CLEAR_MONTHS || others < CLEAR_MONTHS) continue;
      for (const [kind, mine, theirs] of [
        ['good', g, rest.reduce((sum, side) => sum + side[2], 0)],
        ['hard', h, rest.reduce((sum, side) => sum + side[3], 0)],
      ] as const) {
        if (only && kind !== only) continue;
        const rate = mine / months;
        const theirRate = theirs / others;
        const lead = (rate - theirRate) * Math.min(months, others);
        if (lead >= CLEAR_GAP - 1e-9 && rate >= 2 * theirRate && (best === null || lead > best.lead)) {
          const against = rest.length === 1 ? subject(rest[0][0]) : '';
          best = {
            lead,
            label,
            kind,
            count: mine,
            months,
            others: theirs,
            of: others,
            against: against ? against[0].toLowerCase() + against.slice(1) : 'my other months',
          };
        }
      }
    }
  }
  if (!best) return null;
  const { lead: _, ...found } = best;
  return found;
}

/**
 * The one plain sentence at the top, from the counts (well.py: plainly): the clearest thing my best or lowest months had
 * (see clearest), with its numbers so I can weigh it, or that nothing stands out. It says what went together, never
 * "because", and diagnoses nothing.
 */
export function plainly(sides: Beside[], only?: Clearest['kind']): string[] {
  const found = clearest(sides, only);
  if (!found) return [NOTHING];
  const which = found.kind === 'good' ? 'best' : 'lowest';
  return [
    `${subject(found.label)} were more often among my ${which} months: ${found.count} of ${found.months}, against ${found.others} of ${found.of} for ${found.against}.`,
  ];
}

const PLURAL = new Set(['Trips', 'Steps', 'People', 'Homes']);

/**
 * A line for the comparisons that cover fewer months than my mood diary, because their data starts later or ends
 * sooner (well.py: fewer): "Sleep and steps are known for only 18 of my 32 months, from Jan 2024 to Jun 2025, so those
 * counts rest on fewer months."
 */
export function fewer(found: Well): string[] {
  const months = found.months.map((month) => month[0]);
  const spans = new Map<string, { first: string; last: string; covered: number; whats: string[] }>();
  for (const beside of found.sides) {
    if (beside.from <= months[0] && beside.to >= months[months.length - 1]) continue;
    const covered = months.filter((month) => beside.from <= month && month <= beside.to).length;
    const key = `${beside.from} ${beside.to} ${covered}`;
    const span = spans.get(key);
    if (span) span.whats.push(beside.what);
    else spans.set(key, { first: beside.from, last: beside.to, covered, whats: [beside.what] });
  }
  return [...spans.values()].map(({ first, last, covered, whats }) => {
    const names = [whats[0], ...whats.slice(1).map((what) => what.toLowerCase())];
    const verb = whats.length > 1 || PLURAL.has(whats[0]) ? 'are' : 'is';
    return `${listed(names)} ${verb} known for only ${covered} of my ${months.length} months, from ${when(first)} to ${when(last)}, so those counts rest on fewer months.`;
  });
}

const listed = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);
