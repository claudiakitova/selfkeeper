// Whether the last words between somebody and me were a quarrel, or that we don't want to hear from each other: "I never want to hear from
// you again." The app doesn't name them as someone to see or to write to, however much we wrote before it. After two months of silence any
// word of a quarrel counts, as on Today and People (silence.ts). Among people I still write with only words that end it do, unless
// both of us wrote again on a later day: "I'm so mad at you" on Tuesday is no reason to leave out the one I'm closest to. The words of both
// kinds are in one list, quarrel.ts.
//
// Phone only.

import { addDays } from './dates.ts';
import type { Life } from './life.ts';
import type { Mine } from './mine.ts';
import { endsIt, quarrel } from './quarrel.ts';
import type { FileLife } from './readers.ts';
import { kept, longSilent } from './silence.ts';
import type { ChatEnds } from './today.ts';
import { myChild, young } from './young.ts';

type Files = Pick<FileLife, 'replies' | 'said' | 'talk'>;

const TAIL = 60; // days: the last words of a chat, and how long a silence is one

/** Whether our last words were a parting. False when none of them are on this phone. An ex is kept out of Today already (people.ts: withEx). */
export function parted(files: Files, name: string, today: string): boolean {
  const turns = kept(files).turns.get(name);
  const last = turns?.at(-1);
  if (!turns || !last) return false;
  const tail = turns.slice(-12).filter(({ day }) => day >= addDays(last.day, -TAIL));
  if (last.day < addDays(today, -TAIL)) return tail.some(({ text }) => quarrel(text));
  const at = tail.findLastIndex(({ text }) => endsIt(text));
  if (at < 0) return false;
  const later = tail.slice(at + 1).filter(({ day }) => day > tail[at].day);
  return !(later.some(({ mine: by }) => by) && later.some(({ mine: by }) => !by));
}

/** Whether I wrote last, on a later day than they did: a chat somebody has left, or that goes on after they passed away. */
export function mineLast(files: Files, name: string): boolean {
  const turns = kept(files).turns.get(name);
  const last = turns?.at(-1);
  return !!turns && !!last && !turns.some(({ mine, day }) => !mine && day >= last.day);
}

/** Who parted from me, each looked at once and only when a question asks; and who may come up after a long silence (silence.ts). */
export function lastWords(life: Life, files: Files, mine: Mine, today: string, ends: ChatEnds) {
  const seen = new Map<string, boolean>();
  const children = new Map<string, boolean>();
  const mine_ = new Map<string, boolean>();
  return {
    young: (name: string): boolean => {
      const had = children.get(name) ?? young(files, name);
      children.set(name, had);
      return had;
    },
    child: (name: string): boolean => {
      const had = mine_.get(name) ?? myChild(files, name);
      mine_.set(name, had);
      return had;
    },
    parted: (name: string): boolean => {
      const had = seen.get(name) ?? parted(files, name, today);
      seen.set(name, had);
      return had;
    },
    mineLast: (name: string): boolean => mineLast(files, name),
    silent: () => longSilent({ life, files, mine, ends }),
  };
}

/**
 * Dates that may come up by themselves, without those of someone I parted from: "six years since I met Paul", Paul's birthday.
 * What I put into my calendar or planned stays: I know of it, and want to be told. `isParted` is looked at only for who is named.
 */
export function withoutParted<Date_ extends { person: string | null; text: string; plan?: boolean; kind?: string }>(dates: Date_[], people: readonly { name: string; group: boolean }[], isParted: (name: string) => boolean): Date_[] {
  const all = people.filter(({ group }) => !group).map(({ name }) => ({ name, first: name.split(' ')[0] }));
  const named = (text: string): string[] => {
    const whole = all.filter(({ name }) => text.includes(name));
    if (whole.length) return whole.map(({ name }) => name);
    // "Met Paul", with two people called so: when one of them is one I parted from, it isn't brought up
    const said = new Set(text.split(/[^\p{L}\p{N}]+/u));
    return all.filter(({ first }) => first.length > 1 && said.has(first)).map(({ name }) => name);
  };
  return dates.filter(({ person, text, plan, kind }) => plan || kind === 'calendar' || !(person ? [person] : named(text)).some(isParted));
}
