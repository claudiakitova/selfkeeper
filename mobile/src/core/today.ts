// Today, the first screen: the greeting by the phone's clock, one memory from this day in other years, two questions to
// ask, what's coming up, and the one next step in building my digital self. Plain rules, so they can be tested.

import { addDays, count, dayNumber, MONTH_NAMES, SHORT, when } from './dates.ts';
import type { Entry } from './ask.ts';
import type { Life } from './life.ts';
import { comingUp, onThisDay, plans, type Day, type Moment } from './moments.ts';
import type { Next } from './progress.ts';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Saturday, December 12" for "2026-12-12". */
export function dateLabel(today: string): string {
  const weekday = WEEKDAYS[(((dayNumber(today) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday
  return `${weekday}, ${MONTH_NAMES[Number(today.slice(5, 7)) - 1]} ${Number(today.slice(8, 10))}`;
}

/** "Good morning" from 5 to noon, "Good afternoon" until 5 pm, "Good evening" after that and through the night. */
export function greeting(hour: number, firstName?: string): string {
  const words = hour >= 5 && hour < 12 ? 'Good morning' : hour >= 12 && hour < 17 ? 'Good afternoon' : 'Good evening';
  return firstName ? `${words}, ${firstName}` : words;
}

/** How many days either side of today a memory may come from, when nothing happened on this exact day. */
export const NEAR = 3;

/**
 * The memories Today shows: what happened on this day in other years. When nothing did, the nearest day within
 * three days either side that has something, the day before first on a tie (all its years, so every page shares one
 * date). Further away than that it isn't "this day" any more, so there's nothing: the section is left out, and My
 * story has the rest. `shift` is how many days from today's date the memories are (0 on this exact day).
 */
export function memories(life: Life, today: string, near = NEAR): { days: Day[]; shift: number } {
  for (let d = 0; d <= near; d++) {
    for (const shift of d ? [-d, d] : [0]) {
      const days = shifted(life, today, shift);
      if (days.length) return { days: ordered(days), shift };
    }
  }
  return { days: [], shift: 0 };
}

/** How much a day has to show: my own words and a photo (3), words (2), a photo (1). */
const worth = (day: Day) => (day.moments.some((m) => m.kind !== 'photos') ? 2 : 0) + (day.moments.some((m) => m.kind === 'photos') ? 1 : 0);

/** The pages in the order they're swiped: the ones with the most to show first, then the latest year first. */
export function ordered(days: Day[]): Day[] {
  return [...days].sort((a, b) => worth(b) - worth(a) || (a.year < b.year ? 1 : a.year > b.year ? -1 : 0));
}

/** The same day of the year `shift` days away, in earlier years: never today itself or a day still to come. */
function shifted(life: Life, today: string, shift: number): Day[] {
  if (!shift) return onThisDay(life, today);
  const day = addDays(today, shift);
  return onThisDay(life, day)
    .filter((found) => found.day < today)
    .map((found) => ({ ...found, yearsAgo: Math.round((dayNumber(today) - dayNumber(found.day)) / 365.25) }))
    .filter((found) => found.yearsAgo >= 1);
}

/** What a memory card says: a picture if there is one, how long ago, one main line and a small line under it. */
export type MemoryCard = {
  /** a photo from that day. With words of mine from the same day it sits above them with its own line (photoLine),
   * so a picture is never taken for a picture of what I wrote; alone, it fills the card */
  photoId: string | null;
  /** what the photo is, when the card also has words: "Istanbul · 7 photos" */
  photoLine: string;
  /** the kind of the main line's moment ("note", "trip"...), or "photos" when there are only photos */
  kind: string;
  /** "3 years ago", with the date when it isn't this exact day: "3 years ago · Aug 13" */
  ago: string;
  title: string;
  /** the rest of a note in my words: "At Anna's birthday party." */
  body: string;
  /** under the title: where the words come from ("my note"), or for photos alone how many, or the date */
  detail: string;
  /** the month it opens: "2021-08" */
  month: string;
  /** everything on the card, for a screen reader */
  label: string;
};

/** Where a moment comes from, in my words: "my note", "my Instagram post". Trips and photos need no word. */
function from(moment: Moment): string {
  if (moment.kind === 'post') return `my ${moment.text.slice(0, moment.text.indexOf(': '))} post`;
  const words: Record<string, string> = { note: 'my note', diary: 'my diary', calendar: 'my calendar', kept: 'my Keep notes', first: 'my chats' };
  return words[moment.kind] ?? '';
}

/** The main line of a moment: a note's title, a post's words, a diary line folded until it's opened. */
function headline(moment: Moment): string {
  if (moment.kind === 'diary') return 'From my diary';
  if (moment.kind === 'note') {
    const cut = moment.text.indexOf(': ');
    return cut > 0 ? moment.text.slice(0, cut) : moment.text;
  }
  if (moment.kind === 'post') return moment.text.slice(moment.text.indexOf(': ') + 2);
  return moment.text;
}

/** The card for one day in another year. `placeOf` gives a photo's place, when it's known. */
export function memoryCard(day: Day, shift: number, placeOf: (id: string) => string | null | undefined): MemoryCard {
  const ids = day.moments.find((m) => m.kind === 'photos')?.photoIds ?? [];
  const words = day.moments.filter((m) => m.kind !== 'photos');
  const photoId = ids[0] ?? null;
  const place = photoId ? (placeOf(photoId) ?? null) : null;
  const main = words[0];
  const title = main ? headline(main) : (place ?? count(ids.length, 'photo'));
  // the photos get a line of their own beside my words; alone, the place is the title and the count goes under it
  const photoLine = main && photoId ? [place ?? '', count(ids.length, 'photo')].filter(Boolean).join(' · ') : '';
  const facts = [!main && place ? count(ids.length, 'photo') : '', main ? from(main) : ''].filter(Boolean);
  if (!facts.length) facts.push(when(day.day));
  const ago = `${count(day.yearsAgo, 'year')} ago${shift ? ` · ${SHORT[Number(day.day.slice(5, 7)) - 1]} ${Number(day.day.slice(8, 10))}` : ''}`;
  return {
    photoId,
    photoLine,
    kind: main?.kind ?? 'photos',
    ago,
    title,
    body: main?.kind === 'note' && main.text.includes(': ') ? main.text.slice(main.text.indexOf(': ') + 2) : '',
    detail: facts.join(' · '),
    month: day.day.slice(0, 7),
    label: `${count(day.yearsAgo, 'year')} ago, ${when(day.day)}. ${title}. ${[...facts, photoLine && `Photos that day: ${photoLine}`].filter(Boolean).join('. ')}.`,
  };
}

/**
 * A question about the same month in an earlier year, as close to a year ago as my records allow: "What did I do in
 * December 2025?" It names the month and the year, so Ask finds the records of that month. Null when no earlier year
 * has anything in this month.
 */
export function yearAgoQuestion(found: Entry[], today: string): string | null {
  const thisYear = Number(today.slice(0, 4));
  const mm = today.slice(5, 7);
  const years = new Set(found.filter((entry) => entry.day.slice(5, 7) === mm && Number(entry.day.slice(0, 4)) < thisYear).map((entry) => entry.day.slice(0, 4)));
  if (!years.size) return null;
  const year = [...years].sort().pop() as string;
  return `What did I do in ${MONTH_NAMES[Number(mm) - 1]} ${year}?`;
}

/** The two questions under the Ask field: the one about a year ago first, then the first example that isn't the same. */
export function chips(yearAgo: string | null, examples: string[], n = 2): string[] {
  const out: string[] = yearAgo ? [yearAgo] : [];
  for (const question of examples) if (out.length < n && !out.includes(question)) out.push(question);
  return out;
}

/** "today", "tomorrow", "in 6 days": how soon, since the date itself is on the badge beside it; further than a month,
 * the date. */
export function howSoon(day: string, today: string): string {
  const n = dayNumber(day) - dayNumber(today);
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n <= 31 ? `in ${n} days` : when(day);
}

export type Coming = { key: string; day: string | null; text: string; when: string; plan: boolean };

/**
 * What's coming up, at most three: anniversaries and dated plans in the next few weeks, then plans further ahead
 * (a month or a year), in the order they come. Today's anniversaries are left to On this day, which shows them.
 */
export function upcoming(life: Life, today: string, n = 3): Coming[] {
  const soon = comingUp(life, today).filter((item) => item.kind === 'plan' || item.day > today);
  const out: Coming[] = soon.map((item) => ({
    key: `${item.kind}${item.day}${item.text}`,
    day: item.day,
    text: item.text.replace(' since you set off for ', ' since I set off for '),
    when: item.kind === 'plan' ? `plan · ${howSoon(item.day, today)}` : howSoon(item.day, today),
    plan: item.kind === 'plan',
  }));
  const shown = new Set(out.filter((item) => item.plan).map((item) => item.text));
  for (const note of plans(life, today)) {
    if (out.length >= n) break;
    if (shown.has(note.title) || shown.has(`${note.title} (${note.date})`) || [...shown].some((text) => text.startsWith(`${note.title} (`))) continue;
    out.push({
      key: `plan${note.id}`,
      day: note.date.length === 10 ? note.date : null,
      text: note.title,
      when: `plan · ${note.date.length === 10 ? howSoon(note.date, today) : when(note.date)}`,
      plan: true,
    });
  }
  return out.slice(0, n);
}

/** The sentence under "My digital self" for the next step, and the button's words. */
export function nextStep(next: Next): { text: string; button: string } {
  switch (next.why) {
    case 'waiting':
      return { text: `Next: ${next.name}. I asked for my copy, so it may have arrived.`, button: 'Add it' };
    case 'photos':
      return { text: 'Next: my photos. They show where I was each month, and take two minutes.', button: 'Use my photos' };
    case 'quick':
      return { text: `Next: ${next.name}. I can make this file myself in two minutes.`, button: 'Add it' };
    case 'ask':
      return { text: `Next: ${next.name}. I ask for a copy, and it takes hours or days to come.`, button: 'Ask for it' };
    case 'computer':
      return { text: `Next: ${next.name}. This one needs a computer.`, button: 'See how' };
  }
}
