// Everything I hid, as one list with the way back (Settings, "What comes up by itself"): lines about me, people, memories, dates,
// questions, what is on my list, what I let rest, and what I said isn't so. Each is hidden where it stands, with the page's own button; here they are only
// gathered. What was taken out of Something good, How I think and the list of countries, and the times I handle with care, have their
// own place: here is only the way there (hiddenElsewhere).
//
// Phone only: it reads what I typed on the phone (mine.ts), so there is no Python twin.

import { ASKS, hiddenKey, hiddenSlots } from './about.ts';
import { datesOff, daysOff, sameOff, setDayOff, setSameOff, tookChangesOff } from './comesup.ts';
import { count, when } from './dates.ts';
import { takenOut } from './good.ts';
import { mineKey, saidUnder, thingsOf, type Mine } from './mine.ts';
import { isGone, isOff, isQuiet, offPeople, quietKept } from './people.ts';
import { askKey, questionById, type AskLife } from './questions.ts';
import { doneThemes, unmark } from './quiet.ts';
import { skippedPairs } from './same.ts';
import { notSuggested } from './silence.ts';
import { shorten } from './story.ts';
import { CHANGED } from './shifted.ts';
import { quotesOut } from './think.ts';
import { NOT_KNOWN } from './undated.ts';

/** One thing I hid: what it is, what was said about it, and what to keep so that it is back. `tap` and `done` are for a row where "Bring it
 * back" and "... is back." don't fit. */
export type Hidden = { key: string; title: string; detail: string; back: [key: string, words: string | null][]; tap?: string; done?: string };

/** "A memory: Is the poster ready?": what the one I hid says, when it is still in my data. */
const memoryLine = (words: string | null): string => (words ? `A memory: ${shorten(words, 70)}` : 'A memory');

/** What is hidden on pages that have a list of their own, each with the way there. A time I handle with care is named by its date, never by
 * the words I gave it. */
export type Elsewhere = { key: string; title: string; detail: string; to: string };
export function hiddenElsewhere(mine: Mine): Elsewhere[] {
  const lines = quotesOut(mine).length;
  const good = takenOut(mine).length;
  const places = (['town', 'land'] as const).reduce((n, kind) => n + thingsOf(mine, kind).filter(({ parts }) => parts.off).length, 0);
  const titles = saidUnder(mine, 'when:').filter(([, words]) => words === NOT_KNOWN).length;
  return [
    ...saidUnder(mine, mineKey.care('')).map(([time]) => time).sort().reverse()
      .map((time): Elsewhere => ({ key: `care ${time}`, title: when(time), detail: 'I handle it with care', to: `/${time.length === 4 ? 'year' : 'month'}/${time.slice(0, 7)}` })),
    ...(good ? [{ key: 'good', title: 'Something good', detail: `${count(good, 'thing')} I took out`, to: '/good' }] : []),
    ...(lines ? [{ key: 'think', title: 'How I think', detail: `${count(lines, 'line')} I took out`, to: '/think' }] : []),
    ...(places ? [{ key: 'countries', title: 'Countries and towns', detail: `${count(places, 'name')} I took off`, to: '/countries' }] : []),
    ...(tookChangesOff(mine) ? [{ key: 'changes', title: CHANGED, detail: 'I took it off My story', to: '/shifted' }] : []),
    ...(titles ? [{ key: 'undated', title: 'Shows and books without a date', detail: `${count(titles, 'title')} I don’t remember`, to: '/undated' }] : []),
  ];
}

const byName = (a: Hidden, b: Hidden) => a.title.localeCompare(b.title);

/** All of it, in the order the page has it. `asks` is for the words of a question; `plans` are the ones I took off (ahead-people.ts:
 * offNow), which need my chats. `from`: what a memory and a date say, read from my data, since only their marks are kept. */
export function hiddenThings(mine: Mine, asks: AskLife, plans: readonly { id: string; title: string }[] = [], from: { memory?: (day: string) => string | null; dates?: ReadonlyMap<string, string>; today?: string } = {}): Hidden[] {
  const names = (part: string) => saidUnder(mine, 'person:').flatMap(([rest]) => (rest.endsWith(`:${part}`) ? [rest.slice(0, -part.length - 1)] : []));
  const people = [...new Set([...names('quiet'), ...names('off')])].filter((name) => !isGone(mine, name)).map((name): Hidden =>
    isOff(mine, name)
      ? { key: `off ${name}`, title: name, detail: 'Off People', back: offPeople(mine, name, false) }
      : { key: `quiet ${name}`, title: name, detail: 'Doesn’t come up by itself', back: quietKept(mine, name, false, from.today ?? 'yes') });
  const alive = names('not-died').filter((name) => !isGone(mine, name) && !isOff(mine, name)).map((name): Hidden => ({ key: `alive ${name}`, title: name, detail: 'I said it isn’t so that they died', back: [[mineKey.personNotDied(name), null]] }));
  const letters = thingsOf(mine, 'letter').filter(({ id }) => notSuggested(mine, id) && !isGone(mine, id) && !isQuiet(mine, id)).map(({ id }): Hidden => ({
    key: `letter ${id}`, title: `Writing to ${id}`, detail: 'Not suggested anymore', back: [[mineKey.part('letter', id, 'off'), null]],
  }));
  const questions = saidUnder(mine, askKey.never('')).map(([id]): Hidden => ({
    key: `ask ${id}`, title: questionById(id, asks, mine)?.words ?? 'A question', detail: 'I’d rather not say', back: [[askKey.never(id), null]],
  }));
  const NOT_SO = { home: 'Not my home', trip: 'Not a trip', change: 'A change that isn’t right' } as const;
  const wrong = (['home', 'trip', 'change'] as const).flatMap((what) =>
    saidUnder(mine, mineKey.notSo(what, '')).map(([id, text]): Hidden => ({ key: `${what} ${id}`, title: text, detail: NOT_SO[what], back: [[mineKey.notSo(what, id), null]] })));
  const skipped = skippedPairs(mine);
  return [
    ...(sameOff(mine) ? [{ key: 'same', title: 'The question “Same person?”', detail: 'Names that may be one person, on People', back: [setSameOff(false)] }] : []),
    ...(skipped.length ? [{ key: 'skipped', title: 'Names I skipped', detail: `${count(skipped.length, 'pair')} that “Same person?” doesn’t ask about`, back: skipped.map((key): [string, null] => [key, null]), tap: 'Ask me again', done: sameOff(mine) ? 'I’ll be asked about them again once “Same person?” is back.' : 'I’ll be asked about them again, on People.' }] : []),
    ...hiddenSlots(mine).map((slot): Hidden => ({ key: `about ${slot}`, title: ASKS[slot].title, detail: 'A line on Me', back: [[hiddenKey(slot), null]] })),
    ...people.sort(byName),
    ...alive.sort(byName),
    ...letters.sort(byName),
    ...plans.map(({ id, title }): Hidden => ({ key: `plan ${id}`, title, detail: 'A plan with no day yet', back: [[mineKey.part('noday', id, 'gone'), null], [mineKey.part('noday', id, 'back'), 'yes']] })),
    ...daysOff(mine).map((day): Hidden => ({ key: `day ${day}`, title: when(day), detail: memoryLine(from.memory?.(day) ?? null), back: [setDayOff(day, false)] })),
    ...datesOff(mine, from.dates).map(([key, text]): Hidden => ({ key, title: text, detail: 'A date', back: [[key, null]] })),
    ...wrong,
    ...questions,
    ...thingsOf(mine, 'chore').filter(({ parts }) => parts.hidden && parts.text && !parts.done && !parts.gone && !parts.apart).map(({ id, parts }): Hidden => ({ key: `chore ${id}`, title: parts.text, detail: 'Still on my list', back: [[mineKey.part('chore', id, 'hidden'), null]] })),
    ...doneThemes(mine).map(({ id, name }): Hidden => ({ key: `theme ${id}`, title: name, detail: 'I let it rest', back: unmark(id) })),
    ...thingsOf(mine, 'place').filter(({ parts }) => parts.out).map(({ id }): Hidden => ({ key: `place ${id}`, title: id, detail: 'A place that keeps coming up', back: [[mineKey.part('place', id, 'out'), null]] })).sort(byName),
  ];
}
