// What waits for a word from me, for People (ui/ahead/people.tsx), the pages under it, and the one card on Me
// (onething.ts): someone to write to after a long silence (silence.ts) and a plan with no day yet (noday.ts). Everything about
// them is read here once and in one way, so that the row, the page and the card always name the same person and the same plan.
//
// Phone only, so there is no Python twin.

import { guessingDay } from './ahead.ts';
import type { Ahead } from './coming.ts';
import { addDays } from './dates.ts';
import type { Life } from './life.ts';
import type { Mine } from './mine.ts';
import { openPlans, plansWithoutDay, saidWhen, takenOff, type NoDay } from './noday.ts';
import type { OneThing } from './onething.ts';
import { shortName } from './person.ts';
import type { RawEvent } from './phone.ts';
import type { FileLife } from './readers.ts';
import { hideWriting, lastWrote, longSilences, silentToday, type Know, type Time, type Times } from './silence.ts';
import { yearLater, type YearLater } from './stay.ts';
import type { ChatEnds } from './today.ts';

/** What the screens have (useLife). `events`: what the phone's calendar has ahead (phone.ahead). */
export type Given = { life: Life; files: Pick<FileLife, 'replies' | 'said' | 'talk'>; mine: Mine; ends: ChatEnds; today: string; sample: boolean; events?: readonly Ahead[] };
/** The same, and `now`, the day my chats are read from: the made-up life ended a while ago, so hers is the one after it. */
export type Read = Know & { events?: readonly Ahead[]; today: string; now: string; sample: boolean };

export function readPeople({ life, files, mine, ends, today, sample, events }: Given): Read {
  return { life, files: sample ? withMore(files) : files, mine, ends, events, today, sample, now: guessingDay(today, sample, life.people) };
}

// ---------- for the card on Me, and the rows on People ----------

export const writeToday = (given: Given): OneThing | null => writeNow(readPeople(given));
export const noDayToday = (given: Given): OneThing | null => noDayNow(readPeople(given));

/** "Write to Daniel Ross": the same one all day, on Me and on People. */
export function writeNow(read: Read): OneThing | null {
  const person = silentToday(read, read.today);
  if (!person) return null;
  return { key: 'write', title: `Write to ${person.name}`, detail: `${lastWrote(read, person, read.now)}.`, button: `Ask ${shortName(person, read.life.people)} something`, to: '/silence', params: { name: person.name }, hide: hideWriting(person.name, shortName(person, read.life.people), read.today) };
}

/** "Coffee with Kai has no day yet": the one we said last. */
export function noDayNow(read: Read): OneThing | null {
  const [plan] = openPlans(plansNow(read));
  if (!plan) return null;
  return { key: 'noday', title: `${plan.title} has no day yet`, detail: `${saidLine(plan, read)}.`, button: 'Pick a day', to: '/noday', params: { id: plan.id }, hide: { kind: 'noday', id: plan.id, part: 'gone', title: `${plan.title} is off my list`, detail: 'I can put it back under Plans with no day yet, on People.' } };
}

export const plansNow = (read: Read): NoDay[] => plansWithoutDay(read, read.today, read.now);
/** What I took off that list, to put it back. */
export const offNow = (read: Read): NoDay[] => takenOff(read, read.today, read.now);
export const saidLine = (plan: Pick<NoDay, 'day'>, { today }: Pick<Read, 'today'>): string => `We said it on ${saidWhen(plan.day, today)}`;

/** The other times I wrote first after a silence, and how many still wrote a year later. */
export const timesNow = (read: Read): Times => (read.sample ? HER_TIMES : longSilences(read));
export const yearNow = (read: Read): YearLater | null => (read.sample ? HER_YEARS : yearLater(read.life, read.mine, read.today, read.ends && typeof read.ends !== 'string' ? read.ends : null));

// ---------- the made-up life ----------

// Irene's own chats have someone she hasn't written to since 2024, and nothing of the rest. So for her three talks more
// are made up here, and the counts, which take many more people than her chats have.
const MORE: { said: FileLife['said']; replies: FileLife['replies'] } = {
  said: [['2024-06-25', 'Daniel Ross', 'Daniel Ross', 'The bike is fixed! Now I only need a reason to ride it']],
  replies: [
    ['2026-11-12', 'Nina Vogel', 'We really should have coffee one of these days', 'Yes, we should!'],
    ['2026-11-24', 'Grandpa', 'There is a new exhibition of old maps. We should see it together', 'Gladly! I love old maps'],
  ],
};
const moreOf = new WeakMap<Given['files'], Given['files']>();
function withMore(files: Given['files']): Given['files'] {
  let more = moreOf.get(files);
  if (!more) moreOf.set(files, (more = { talk: files.talk, said: [...files.said, ...MORE.said], replies: [...files.replies, ...MORE.replies] }));
  return more;
}

const time = (name: string, day: string, months: number, after: number | null): Time => ({ name, day, months, after });
const HER: Time[] = [
  time('Rosa', '2026-05-10', 5, 0), time('Kai', '2026-02-21', 12, 0), time('Mira', '2025-11-02', 7, 0), time('Jonas', '2025-08-17', 25, 2), time('Rosa', '2025-06-29', 4, 0), time('Aunt Vera', '2025-03-08', 9, 1), time('Tomas', '2024-12-01', 36, null),
  time('Kai', '2024-09-14', 6, 0), time('Lena', '2024-04-06', 12, 0), time('Mira', '2023-12-17', 5, 1), time('Paul', '2023-07-22', 8, 7), time('Lena', '2022-10-30', 4, 0), time('Nora', '2022-03-12', 23, 1), time('Ben', '2021-05-16', 11, 0),
];
const HER_TIMES: Times = { times: HER, sameDay: HER.filter(({ after }) => after === 0).length, later: HER.filter(({ after }) => after).length, since: null, until: '2026-11-29' };
const HER_YEARS: YearLater = { often: { yes: 74, all: 121, people: 23 }, some: { yes: 31, all: 98, people: 41 }, from: '2019-02', until: '2026-11' };

/** What her calendar has in the next evenings, so that not every one of them is free. */
export function sampleEvenings(today: string): Pick<RawEvent, 'from' | 'until' | 'allDay'>[] {
  const at = (days: number, hour: number) => {
    const day = addDays(today, days);
    return new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), hour).getTime();
  };
  return [[1, 18, 20], [3, 19, 22], [4, 17, 18], [7, 18, 21], [9, 20, 22]].map(([days, from, until]) => ({ from: at(days, from), until: at(days, until), allDay: false }));
}
