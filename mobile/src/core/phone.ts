// What comes in by itself from this phone, once I turn it on: sleep, steps, workouts, mood and my cycle from Health, my
// calendar, the reminders I ticked off, and birthdays and numbers from my contacts. The phone's own module (modules/phone-records) hands over plain numbers; here they become days, are kept
// beside what was read before, and join what my downloads say, so a night, a day of steps or an event that is in both
// counts once. Also Today's lines about it: what is next today, and last night. No React Native here, so tests run it.

import { addDays, dayNumber, localDay, pad } from './dates.ts';
import { BIRTHDAYS, PHONE_EVENTS, PHONE_MOODS, PHONE_PERIODS, REMINDERS, SLEEP, STEPS, WORKOUTS, type Itself } from './itself.ts';
import type { Mine } from './mine.ts';
import type { CalendarRow, Counter, FileLife } from './readers.ts';
import { casefold, squash } from './text.ts';
import { mayMention, namesGone } from './thisday.ts';
import { yearly } from './today.ts';

/** What Health gave, by day, oldest first. */
export type Health = {
  sleep: [day: string, minutes: number][];
  steps: [day: string, steps: number][];
  moods: [day: string, mood: string][];
  periods: string[];
  workouts: Workout[];
};
/** One workout: its day, what it was in a word, how long and how far (0: it doesn't say). */
export type Workout = [day: string, what: string, minutes: number, meters: number];
/** One event of my calendar: a repeating one is here once, with its other days one after another (readers.ts: CalendarRow). */
export type PhoneEvent = [day: string, title: string, calendar: string, repeats: boolean, time?: string, days?: string];
/** A calendar on the phone. `mine`: I can write in it; the ones I only follow (holidays, sports) stay out until I say. */
export type PhoneCalendar = { id: string; title: string; mine: boolean };

export const NO_HEALTH: Health = { sleep: [], steps: [], moods: [], periods: [], workouts: [] };

// ---------- from the phone's numbers to days ----------

/** What the module reads from Health, times in milliseconds: steps a day; when I was asleep, and which app or watch says
 * so; moods, from 1 (very unpleasant) to 7 (very pleasant), `whole` for a whole day's; the days of my period; and my
 * workouts. */
export type RawHealth = {
  steps: [at: number, steps: number][];
  sleep: [from: number, until: number, source: number][];
  moods: [at: number, mood: number, whole: number][];
  flow: number[];
  workouts?: [from: number, until: number, what: string, meters: number][];
};

const EVENING = 18; // sleep that ends after this hour belongs to the night that has just begun

/** The night sleep belongs to: the day I woke up. Sleep that ends at 11 PM is the start of the next day's night. */
function nightOf(until: number): string {
  const day = localDay(until);
  return new Date(until).getHours() >= EVENING ? addDays(day, 1) : day;
}

/** Minutes asleep a night. What one watch or app says is added up without counting the same minute twice, and of two of
 * them the larger counts: they measure the same night. */
function nights(sleep: RawHealth['sleep']): [string, number][] {
  const spans = new Map<string, [number, number][]>();
  for (const [from, until, source] of sleep) {
    if (!(until > from)) continue;
    const key = `${nightOf(until)} ${source}`;
    const list = spans.get(key);
    if (list) list.push([from, until]);
    else spans.set(key, [[from, until]]);
  }
  const best = new Map<string, number>();
  for (const [key, list] of spans) {
    let [asleep, reached] = [0, 0];
    for (const [from, until] of list.sort((a, b) => a[0] - b[0])) {
      if (until <= reached) continue;
      asleep += until - Math.max(from, reached);
      reached = until;
    }
    const day = key.slice(0, 10);
    best.set(day, Math.max(best.get(day) ?? 0, Math.floor(asleep / 60000)));
  }
  return byDay([...best].filter(([, minutes]) => minutes > 0));
}

/** The words a mood diary uses, which the rest of the app says plainly ("rad" is "very good"). Health has seven steps. */
const MOODS = ['awful', 'bad', 'bad', 'meh', 'good', 'good', 'rad'];

/** One mood a day: the one I gave the whole day, or the middle of the day's moments. */
function moodDays(moods: RawHealth['moods']): [string, string][] {
  const days = new Map<string, { whole: number[]; moments: number[] }>();
  for (const [at, mood, whole] of moods) {
    if (!(mood >= 1 && mood <= 7)) continue;
    const day = localDay(at);
    const had = days.get(day) ?? { whole: [], moments: [] };
    (whole ? had.whole : had.moments).push(mood);
    days.set(day, had);
  }
  return byDay(
    [...days].map(([day, { whole, moments }]): [string, string] => {
      const said = whole.length ? [whole[whole.length - 1]] : moments;
      return [day, MOODS[Math.round(said.reduce((a, b) => a + b, 0) / said.length) - 1]];
    }),
  );
}

const APART = 10; // days without a period before the next one is a new one

/** The day each period started. */
function starts(flow: number[]): string[] {
  const days = [...new Set(flow.map(localDay))].sort();
  return days.filter((day, i) => i === 0 || dayNumber(day) - dayNumber(days[i - 1]) > APART);
}

/** My workouts, each once: a watch and an app can both write down the same run. Of two that share more than half of the
 * shorter one's time, the one that says how far it went stays, or else the longer one. */
function workoutsDone(raw: NonNullable<RawHealth['workouts']>): Workout[] {
  const each = raw.filter(([from, until]) => until > from).sort((a, b) => a[0] - b[0]);
  const out: typeof each = [];
  for (const one of each) {
    const place = out.findLastIndex((had) => Math.min(had[1], one[1]) - Math.max(had[0], one[0]) > Math.min(had[1] - had[0], one[1] - one[0]) / 2);
    if (place < 0) out.push(one);
    else {
      const had = out[place];
      if (one[3] > 0 !== had[3] > 0 ? one[3] > 0 : one[1] - one[0] > had[1] - had[0]) out[place] = one;
    }
  }
  return out.map(([from, until, what, meters]): Workout => [localDay(from), what, Math.max(1, Math.round((until - from) / 60000)), Math.round(meters)]);
}

/** "Running, 5.2 km, 31 min": what a workout was, how far when it says, and how long. */
export function workoutWords([, what, minutes, meters]: Workout): string {
  const far = meters >= 100 ? `${Number((meters / 1000).toFixed(1))} km` : null;
  return [what, far, hoursWords(minutes)].filter(Boolean).join(', ');
}

const byDay = <T extends [string, ...unknown[]]>(list: T[]): T[] => list.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

/** What Health says, by day. Today's steps wait until the day is over, so my life isn't put together again at every step. */
export function healthDays(raw: RawHealth, today: string): Health {
  return {
    sleep: nights(raw.sleep).filter(([day]) => day <= today),
    steps: byDay(raw.steps.map(([at, steps]): [string, number] => [localDay(at), Math.trunc(steps)]).filter(([day, steps]) => steps > 0 && day < today)),
    moods: moodDays(raw.moods).filter(([day]) => day <= today),
    periods: starts(raw.flow).filter((day) => day <= today),
    workouts: workoutsDone(raw.workouts ?? []).filter(([day]) => day <= today),
  };
}

/** When a day began on this phone, in milliseconds. */
export const dayStart = (day: string): number => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))).getTime();

/** How far back Health is read again when it was read before: a watch can bring days late. */
const AGAIN = 40;

/** The day to read Health from: null for everything. Nothing that starts in the middle is kept: the first days read again
 * only tell a period that goes on from one that began. */
export const healthFrom = (had: Health, read: string | null): string | null => (read && (had.sleep.length || had.steps.length || had.moods.length || had.periods.length || had.workouts.length) ? addDays(read, -AGAIN) : null);

/** What was kept with what was just read from `from` on (null: everything). From there on Health's word is the latest;
 * before the first day it has now, what I had stays: a new phone may have less. */
export function healthTogether(had: Health, now: Health, from: string | null): Health {
  const sure = from ? addDays(from, APART + 1) : null;
  const join = <T>(before: T[], after: T[], day: (one: T) => string): T[] => {
    const fresh = sure ? after.filter((one) => day(one) >= sure) : after;
    // read in part: what is from before that part stays. Read whole: what is from before the first day it has now stays
    const begin = sure ?? (after.length ? day(after[0]) : '9999');
    return [...before.filter((one) => day(one) < begin), ...fresh];
  };
  return {
    sleep: join(had.sleep, now.sleep, ([day]) => day),
    steps: join(had.steps, now.steps, ([day]) => day),
    moods: join(had.moods, now.moods, ([day]) => day),
    periods: join(had.periods, now.periods, (day) => day),
    workouts: join(had.workouts, now.workouts, ([day]) => day),
  };
}

// ---------- reminders ----------

/** What the module reads from Reminders: the ones I ticked off, and the ones not done yet that have a day. */
export type RawReminders = { done: { title: string; at: number }[]; due: RawDue[] };
export type RawDue = { title: string; at: number; allDay: boolean };
/** A reminder not done yet that has no day, as the module gives it: `made` is when I wrote it down, `list` its list's name. */
export type RawWaiting = { id: string; title: string; made: number; list?: string };
/** The same, with its day. */
export type WaitingReminder = { id: string; title: string; since: string };
/** A reminder I ticked off, on the day I did. */
export type DoneReminder = [day: string, title: string];

/** The reminders I ticked off, on their days. Ticking the same one off twice in a day counts once. */
export function remindersDone(raw: RawReminders['done'], today: string): DoneReminder[] {
  const seen = new Set<string>();
  return byDay(
    raw.flatMap(({ title, at }): DoneReminder[] => {
      const words = squash(title);
      const day = localDay(at);
      if (!words || day > today || seen.has(`${day} ${casefold(words)}`)) return [];
      seen.add(`${day} ${casefold(words)}`);
      return [[day, words]];
    }),
  );
}

/** The day to read reminders from again: null for everything. */
export const remindersFrom = (had: DoneReminder[], read: string | null): string | null => (read && had.length ? addDays(read, -AGAIN) : null);

/** What was kept with what was read from `from` on (null: everything). What Reminders no longer has from before stays. */
export function remindersTogether(had: DoneReminder[], now: DoneReminder[], from: string | null): DoneReminder[] {
  const begin = from ?? now[0]?.[0] ?? '9999';
  return [...had.filter(([day]) => day < begin), ...now];
}

/** Reminders due today or tomorrow, in the shape of a calendar's events, so Today can say what is next of both. One
 * that is due today stays until the day is over or I tick it off; one from an earlier day isn't brought up again. */
export function dueSoon(due: RawDue[], now: number): RawEvent[] {
  const today = localDay(now);
  const tomorrow = addDays(today, 1);
  return due.flatMap(({ title, at, allDay }): RawEvent[] => {
    const day = localDay(at);
    if (day < today || day > tomorrow || !squash(title)) return [];
    return [{ calendar: 'reminders', title, from: at, until: dayStart(addDays(day, 1)), allDay, repeats: false, reminder: true }];
  });
}

/** A list that isn't there to be done: what to buy, to pack, to give, to watch, to read or to cook. "Milk" from last spring is
 * nothing that has been waiting for me. */
const COLLECTS = /(?<!\p{L})(?:grocer|shopping|supermarket|(?:to|things to|stuff to|what to) (?:buy|get|watch|see|read|cook|pack|try|eat)(?!\p{L})|buy(?!\p{L})|wish ?list|gifts?(?!\p{L})|presents?(?!\p{L})|packing|movies?(?!\p{L})|films?(?!\p{L})|tv(?!\p{L})|shows(?!\p{L})|series(?!\p{L})|watch ?list|books(?!\p{L})|reading|recipes?(?!\p{L})|meals(?!\p{L})|restaurants?(?!\p{L})|music(?!\p{L})|songs(?!\p{L})|quotes(?!\p{L})|bucket|продукт|покуп|магазин|супермаркет|купить|закуп|подарк|фильм|сериал|кино(?!\p{L})|посмотреть|книг|почитать|прочитать|прочесть|рецепт|ресторан|музык|цитат|вещи (?:в|на|с)(?!\p{L})|собрать|einkauf|compras?(?!\p{L})|courses(?!\p{L})|spesa(?!\p{L})|zakupy|alışveriş|покупк|boodschappen)/iu;

/** The reminders that wait without a day, the oldest first; the same words twice count once, from the first time. Those from a list
 * of things to buy, to pack or to watch are left out. */
export function remindersWaiting(raw: RawWaiting[], today: string): WaitingReminder[] {
  const seen = new Set<string>();
  return raw
    .flatMap(({ id, title, made, list }): WaitingReminder[] => {
      if (list && COLLECTS.test(list)) return [];
      const words = squash(title);
      const since = localDay(made);
      return id && words && since <= today ? [{ id, title: words, since }] : [];
    })
    .sort((a, b) => (a.since < b.since ? -1 : a.since > b.since ? 1 : 0))
    .filter(({ title }) => !seen.has(casefold(title)) && seen.add(casefold(title)));
}

// ---------- contacts ----------

/** Someone in my contacts, as the module gives them: the birthday as [year, month, day] (year 0 when it has none) or
 * nothing, and their numbers. */
export type RawContact = { name: string; born: number[]; phones: string[] };
/** What is kept of a contact: the birthday as the last day it came around, or null, and the numbers. */
export type PhoneContact = [name: string, born: string | null, phones: string[], bornIn?: number];

/** The last day a birthday came around, up to today; February 29 only in a year that has it. Null for no real day. */
export function lastBirthday(month: number, day: number, today: string): string | null {
  for (let year = Number(today.slice(0, 4)); year > Number(today.slice(0, 4)) - 9; year--) {
    const at = new Date(Date.UTC(year, month - 1, day));
    if (at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) continue;
    const said = at.toISOString().slice(0, 10);
    if (said <= today) return said;
  }
  return null;
}

export function contactsKept(raw: RawContact[], today: string): PhoneContact[] {
  return raw.flatMap(({ name, born, phones }): PhoneContact[] => {
    const said = squash(name);
    const day = born.length === 3 ? lastBirthday(born[1], born[2], today) : null;
    const numbers = [...new Set(phones.map(squash).filter(Boolean))];
    if (!said || !(day || numbers.length)) return [];
    // a birthday without its year has 0 there, or 1604 on an iPhone
    return [day && born[0] >= 1900 && born[0] <= Number(today.slice(0, 4)) ? [said, day, numbers, born[0]] : [said, day, numbers]];
  });
}

/** One event as the module gives it: every time a repeating one comes, or its first time alone with `last`, the last one. */
export type RawEvent = { calendar: string; title: string; from: number; until: number; allDay: boolean; repeats: boolean; last?: number; reminder?: boolean };

/** My calendar up to today. A repeating event is there once, on its first day with the others beside it, as in a calendar file; a
 * birthday or an anniversary on the last day it came around, since its first can be the year someone was born. */
export function calendarDays(raw: RawEvent[], today: string): PhoneEvent[] {
  const out: PhoneEvent[] = [];
  const repeating = new Map<string, { title: string; calendar: string; days: Set<string>; time: string }>();
  for (const event of raw) {
    const title = squash(event.title) || '(no title)';
    const day = localDay(event.repeats && yearly(title) ? (event.last ?? event.from) : event.from);
    if (day > today) continue;
    const time = event.allDay ? '' : hourAt(event.from);
    if (!event.repeats) {
      out.push(time ? [day, title, event.calendar, false, time] : [day, title, event.calendar, false]);
      continue;
    }
    const key = `${event.calendar} ${casefold(title)}`;
    const its = repeating.get(key);
    if (its) {
      its.days.add(day);
      its.time = time; // the hour it has now
    } else repeating.set(key, { title, calendar: event.calendar, days: new Set([day]), time });
  }
  for (const { title, calendar, days, time } of repeating.values()) {
    const all = [...days].sort();
    out.push(yearly(title) ? [all[all.length - 1], title, calendar, true, ...hourAnd(time, [])] : [all[0], title, calendar, true, ...hourAnd(time, all.slice(1))]);
  }
  return byDay(out);
}

const hourAt = (at: number): string => { const time = new Date(at); return `${pad(time.getHours())}:${pad(time.getMinutes())}`; };
/** The end of a row: its hour and its other days, without what is empty. */
const hourAnd = (time: string, days: string[]): [time?: string, days?: string] => (days.length ? [time, days.join(' ')] : time ? [time] : []);
/** The days of a repeating event after `first`, out of two lists of it. */
const daysOfBoth = (first: string, ...rows: (readonly [day: string, days: string | undefined])[]): string[] =>
  [...new Set(rows.flatMap(([day, days]) => [day, ...(days ? days.split(' ') : [])]))].filter((day) => day > first).sort();

/** What my calendar has after today, for My 2027: each event once, on its first day. One that comes back every week says nothing
 * about a year; a birthday or an anniversary is told with the others (coming.ts). */
export function eventsAhead(raw: RawEvent[], today: string): [day: string, title: string, calendar: string][] {
  const seen = new Set<string>();
  return raw
    .flatMap((event): [string, string, string][] => {
      const [day, title] = [localDay(event.from), squash(event.title)];
      const key = `${day} ${casefold(title)}`;
      if (!title || event.repeats || day <= today || seen.has(key)) return [];
      seen.add(key);
      return [[day, title, event.calendar]];
    })
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

/** What was kept with what the calendar has now. An iPhone can be set to show only the last months of a calendar: what is
 * from before its first event now stays. A repeating event is known by its name, and keeps the days I had. */
export function calendarTogether(had: PhoneEvent[], now: PhoneEvent[]): PhoneEvent[] {
  const begin = now.find(([, , , repeats]) => !repeats)?.[0] ?? now[0]?.[0] ?? '9999';
  const older = had.filter(([day]) => day < begin);
  const known = new Set(older.flatMap(([, title, , repeats]) => (repeats && !yearly(title) ? [casefold(title)] : [])));
  const again = new Map(now.filter(([, title, , repeats]) => repeats && known.has(casefold(title))).map((one) => [casefold(one[1]), one]));
  return byDay([
    ...older.filter(([, title, , repeats]) => !(repeats && yearly(title) && now.some((one) => one[3] && one[1] === title)))
      .map((one): PhoneEvent => {
        const its = one[3] ? again.get(casefold(one[1])) : undefined;
        return its ? [one[0], one[1], one[2], true, ...hourAnd(its[4] ?? one[4] ?? '', daysOfBoth(one[0], [one[0], one[5]], [its[0], its[5]]))] : one;
      }),
    ...now.filter(([, title, , repeats]) => !(repeats && known.has(casefold(title)))),
  ]);
}

// ---------- with my downloads ----------

export type FromPhone = { health: Health; events: PhoneEvent[]; done?: DoneReminder[]; contacts?: PhoneContact[] };

/** Whether a calendar comes in: as I chose, or else when it is one I write in. One the phone no longer has does. */
export function calendarOn(id: string, calendars: PhoneCalendar[], chosen: Record<string, boolean>): boolean {
  return (Object.hasOwn(chosen, id) ? chosen[id] : undefined) ?? calendars.find((one) => one.id === id)?.mine ?? true;
}

/** My downloads with what came from this phone. The same object when nothing did; what was read from the downloads is
 * never changed, and how far they go (`held`) stays as it was. */
export function withPhone(files: FileLife, { health, events, done = [], contacts = [] }: FromPhone, byHand: string[] = []): FileLife {
  if (!events.length && !done.length && !contacts.length && !Object.values(health).some((list) => list.length)) return files;
  const read: Counter = new Map(files.read);
  const itself: Itself = new Map();
  const fresh = new Set<string>();
  const came = (what: string, day: string, isNew: boolean) => {
    const span = itself.get(what);
    if (span && !isNew) return; // my files had it: the days said beside the count are those of what is counted
    const first = isNew && !fresh.has(what);
    if (isNew) {
      read.set(what, (read.get(what) ?? 0) + 1);
      fresh.add(what);
    }
    if (!span || first) itself.set(what, [day, day]);
    else {
      if (day < span[0]) span[0] = day;
      if (day > span[1]) span[1] = day;
    }
  };
  const month = (day: string) => day.slice(0, 7);
  /** a copy of a list by month, so what the files say is never touched */
  const lists = <T>(map: Map<string, T[]>) => new Map([...map].map(([key, list]) => [key, [...list]]));
  const put = <T>(map: Map<string, T[]>, day: string, value: T) => {
    const list = map.get(month(day));
    if (list) list.push(value);
    else map.set(month(day), [value]);
  };
  const numbers = (map: Map<string, Counter>, what: string, days: [string, number][], choose: (had: number, now: number) => number) => {
    if (!days.length) return map;
    const out = new Map([...map].map(([key, each]) => [key, new Map(each)]));
    for (const [day, value] of days) {
      let each = out.get(month(day));
      if (!each) out.set(month(day), (each = new Map()));
      const had = each.get(day);
      each.set(day, had === undefined ? value : choose(had, value));
      came(what, day, had === undefined);
    }
    return out;
  };
  // Health's own file puts the start of a night on the day before, so the phone's count of a night is the better one;
  // steps can be fuller in a file from another phone
  const sleep = numbers(files.sleep, SLEEP, health.sleep, (_, now) => now);
  const steps = numbers(files.steps, STEPS, health.steps, Math.max);

  let { moods, periods, calendar } = files;
  if (health.moods.length) {
    // a month my mood diary covers stays in the diary's own words, which can be numbers
    const diary = new Set(moods.keys());
    const all = lists(moods);
    for (const [day, mood] of health.moods) {
      if (diary.has(month(day))) continue;
      put(all, day, [day, mood]);
      came(PHONE_MOODS, day, true);
    }
    moods = all;
  }
  if (health.periods.length) {
    const known = [...periods.values()].flat().map(dayNumber);
    const all = lists(periods);
    for (const day of health.periods) {
      const isNew = !known.some((had) => Math.abs(had - dayNumber(day)) <= APART);
      if (isNew) put(all, day, day);
      came(PHONE_PERIODS, day, isNew);
    }
    periods = all;
  }
  if (events.length) {
    const all = lists(calendar);
    const had: Counter = new Map(); // how many times my files have an event on a day
    const titles = new Set<string>();
    const whole = new Map<string, CalendarRow>(); // a repeating event of my files, by its title
    for (const list of calendar.values()) {
      for (const row of list) {
        const [day, title] = row;
        const key = `${day} ${casefold(squash(title))}`;
        had.set(key, (had.get(key) ?? 0) + 1);
        titles.add(casefold(squash(title)));
        if (row[3]) whole.set(casefold(squash(title)), row);
      }
    }
    const seen = new Map<string, string>(); // an event → the calendar it was in first
    for (const [day, title, from, repeats, time, days] of events) {
      const key = `${day} ${casefold(title)}`;
      const first = seen.get(key);
      if (first !== undefined && first !== from) continue; // the same event in another calendar: an invitation, or a shared one
      seen.set(key, from);
      const left = had.get(key) ?? 0;
      if (left) had.set(key, left - 1);
      const isNew = !left && !(repeats && titles.has(casefold(title)));
      if (isNew) put(all, day, [day, title, ...hourAnd(time ?? '', days ? days.split(' ') : [])]);
      const row = !isNew && days ? whole.get(casefold(title)) : undefined;
      if (row) {
        // my copy of the calendar ends one day, and the phone knows the days since
        const month = row[0].slice(0, 7);
        const now: CalendarRow = [row[0], row[1], ...hourAnd(row[2] ?? time ?? '', daysOfBoth(row[0], [row[0], row[3]], [day, days]))];
        all.set(month, all.get(month)!.map((one) => (one === row ? now : one)));
        whole.set(casefold(title), now);
      }
      came(PHONE_EVENTS, day, isNew);
    }
    calendar = all;
  }

  const did: FileLife['did'] = lists(files.did);
  for (const workout of health.workouts) {
    put(did, workout[0], [workout[0], 'workout', workoutWords(workout)]);
    came(WORKOUTS, workout[0], true);
  }
  for (const [day, title] of done) {
    put(did, day, [day, 'reminder', title]);
    came(REMINDERS, day, true);
  }

  // of my contacts only the people I have messages with, or added by hand: a dentist's birthday isn't part of my life
  const born = new Map(files.born);
  const bornIn = new Map(files.bornIn);
  const phones = new Map(files.phones);
  if (contacts.length) {
    const people = new Map([...byHand, ...files.people.keys()].map((name) => [casefold(name), name]));
    for (const [name, day, numbers, year] of contacts) {
      const person = people.get(casefold(name));
      if (!person) continue;
      if (day && !born.has(person)) {
        born.set(person, day);
        read.set(BIRTHDAYS, (read.get(BIRTHDAYS) ?? 0) + 1);
      }
      if (year) bornIn.set(person, year);
      if (numbers.length) phones.set(person, [...new Set([...(phones.get(person) ?? []), ...numbers])]);
    }
  }
  return Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, { read, sleep, steps, moods, periods, calendar, itself, did, born, bornIn, phones });
}

// ---------- Today ----------

/** `reminder`: it is from Reminders, not from my calendar */
export type Plan = { key: string; title: string; when: string; at: number; reminder: boolean };

/** What is next in my calendar and my reminders: what is left of today, two at most, or else the first thing tomorrow. An event that is
 * over is gone. Never a birthday (they have their own place under it), and never someone I marked gone or quiet.
 * `clock` says a time the way my phone does. */
export function nextPlans(raw: RawEvent[], now: number, mine: Mine, clock: (at: number) => string, n = 2): { plans: Plan[]; more: number } {
  const today = localDay(now);
  const tomorrow = addDays(today, 1);
  const seen = new Set<string>();
  const left = raw
    .filter(({ title, from }) => !seen.has(`${from} ${title}`) && !!seen.add(`${from} ${title}`)) // the same event in two calendars
    .filter(({ title, until, from }) => until > now && localDay(from) <= tomorrow && !yearly(title) && mayMention(mine, title) && !namesGone(mine, title))
    .sort((a, b) => a.from - b.from || (a.title < b.title ? -1 : 1));
  const onDay = (day: string) => left.filter(({ from }) => (day === today ? localDay(from) <= today : localDay(from) === day));
  // what has a time first: an event over the whole day says little about what is next
  const order = (list: RawEvent[]) => [...list.filter((one) => !one.allDay), ...list.filter((one) => one.allDay)];
  const days = onDay(today).length ? order(onDay(today)) : order(onDay(tomorrow)).slice(0, 1);
  const plans = days.slice(0, n).map((one): Plan => {
    const title = squash(one.title) || 'Something without a name';
    const day = localDay(one.from) > today ? 'Tomorrow' : 'Today';
    const when = one.reminder ? `Due ${day.toLowerCase()}${one.allDay ? '' : ` at ${clock(one.from)}`}` : one.allDay ? `${day}, all day` : one.from <= now ? `Now, until ${localDay(one.until) > today ? 'tomorrow' : clock(one.until)}` : `${day} at ${clock(one.from)}`;
    return { key: `${one.from} ${one.calendar} ${title}`, title, when, at: one.from, reminder: !!one.reminder };
  });
  return { plans, more: days.length - plans.length };
}

/** "7 h 10 min", "45 min". */
export const hoursWords = (minutes: number): string => (minutes < 60 ? `${minutes} min` : minutes % 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes / 60} h`);

const MONTH = 30; // the nights before this one it is held against
const ENOUGH = 7; // fewer nights than this say nothing about most nights
const ASLEEP = 180; // less than this, and the watch was off more likely than I slept so little

/** Last night, beside my other nights of the last month: how long, and a line that never says it was good or bad. Null when
 * the phone has no night that ended today. */
export function lastNight(sleep: Health['sleep'], today: string): { title: string; detail: string | null } | null {
  const night = sleep.findLast(([day]) => day === today);
  if (!night || night[1] < ASLEEP) return null;
  const from = addDays(today, -MONTH);
  const others = sleep.filter(([day, minutes]) => day >= from && day < today && minutes >= ASLEEP).map(([, minutes]) => minutes).sort((a, b) => a - b);
  const title = `I slept ${hoursWords(night[1])}`;
  if (others.length < ENOUGH) return { title, detail: null };
  const middle = Math.floor(others.length / 2);
  const most = others.length % 2 ? others[middle] : (others[middle - 1] + others[middle]) / 2;
  const more = night[1] - most;
  const detail = Math.abs(more) < 20 ? 'About the same as most nights this month' : `${Math.abs(more) <= 60 ? 'A little ' : ''}${more > 0 ? 'more' : 'less'} than most nights this month`;
  return { title, detail: detail[0].toUpperCase() + detail.slice(1) };
}
