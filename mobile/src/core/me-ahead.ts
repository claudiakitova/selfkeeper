// What Me shows of what is ahead of me: one card at most, and the rows under it.
//
// The card, in this order: a clock that runs, what I dreaded and may look at again, the answer from a year ago, my own plan for today, a plan
// these pages wrote whose day is over, and else one small thing for today. In a month I handle with care only the clock is left: nothing is asked and nothing is offered.
//
// Phone-only.

import { dateIn, type Page, type RowKey } from './ahead-me.ts';
import { inCare } from './chapters.ts';
import { comesUp } from './comesup.ts';
import { choreThings, runningChore, startedOn, waitingLine, WAITING_INVITE, type Chore } from './chores.ts';
import { addDays } from './dates.ts';
import { askedToday, DREAD_INVITE, dreadInvite, dreadLine, type Dread } from './dread.ts';
import { LETTERS_CALM, LETTERS_INVITE, lettersLine, unread, wroteWords, type Letter } from './letters.ts';
import type { Note } from './life.ts';
import type { Mine } from './mine.ts';
import { moveInvite, moveLine, moveToday, saidWords, type Move } from './move.ts';
import { todaysThing, type Hide, type OneThing } from './onething.ts';
import { didItHappen, plannedFor, toCome } from './planned.ts';
import { mayMention, namesGone } from './thisday.ts';
import { wishesLine, WISHES_INVITE, type Wish } from './wishes.ts';

/** `asks`: whose day it was asked is still to be kept, once the card was really seen. */
export type MeCard = {
  label: string;
  title: string;
  detail: string;
  button: string;
  to: string;
  params?: Record<string, string>;
  asks?: { kind: 'dread' | 'move' | 'planned'; id: string };
  /** the plan it asks about, with a yes and a no in place of the button */
  happened?: Note;
  /** there is another one to show instead */
  more?: boolean;
  /** I can hide it, so that it isn't offered again */
  hide?: Hide;
};

type Has = { letters?: Letter[]; dreads: Dread[]; moves: Move[]; chores: Chore[]; /** what waits for a word from me, and a plan with no day yet; null while they are looked for */ things: OneThing[] | null; /** my own notes: a plan of these pages whose day is over is asked about once */ notes?: readonly Note[]; mine: Mine; today: string };

/** The one card, or null. What I dreaded doesn't stand here in my words: whoever sits next to me sees this page too. */
export function meCard({ letters = [], dreads, moves, chores, things, notes = [], mine, today }: Has, skipped = 0): MeCard | null {
  const clock = runningChore(chores);
  // one that was forgotten doesn't keep the card: its row says since when it runs
  if (clock?.plain && startedOn(clock) >= addDays(today, -1)) return { label: 'The clock is running', title: clock.text, detail: '', button: 'Open it', to: '/waiting', params: { id: clock.id } };
  if (inCare(mine, today)) return null;
  const dread = askedToday(dreads, today);
  if (dread) {
    return {
      label: dread.opens === today ? 'Opened today' : `Opened on ${dateIn(dread.opens, today)}`,
      title: 'One of my worries is open again',
      detail: `I wrote it on ${dateIn(dread.on, today)}`,
      button: 'How was it really?',
      to: '/dread',
      params: { id: dread.id },
      ...(dread.asked === null ? { asks: { kind: 'dread', id: dread.id } } : {}),
    };
  }
  const letter = unread(letters).find(({ waits }) => waits);
  if (letter) {
    return { label: letter.opens === today ? 'Opened today' : `Opened on ${dateIn(letter.opens, today)}`, title: 'A letter from me is open', detail: wroteWords(letter, today), button: 'Read it', to: '/letters', params: { id: letter.id } };
  }
  if (!comesUp(mine, 'card')) return null; // the clock and what I closed until today are mine to come back to
  const move = moveToday(moves, today);
  if (move) {
    return { label: 'A year has passed', title: 'Do I expect to move?', detail: saidWords(move, today), button: 'Say how it went', to: '/move', ...(move.asked === null ? { asks: { kind: 'move', id: move.id } } : {}) };
  }
  if (!things) return null; // a moment later, so that the card doesn't change under my finger
  const all = [...things, ...choreThings(chores, today, things.length)];
  const may = (words: string) => mayMention(mine, words) && !namesGone(mine, words);
  // what I planned for this very day comes before anything the app would think of
  const due = notes.filter((note) => note.date === today && toCome(note, today) && may(`${note.title} ${note.note}`));
  if (skipped < due.length) {
    const plan = due[skipped];
    return { label: 'My plan for today', title: plan.title, detail: plan.note.trim().split('\n')[0], button: 'Open it', to: '/note', params: { id: plan.id }, more: due.length + all.length > 1 };
  }
  const past = didItHappen(notes, mine, today, may);
  if (past && skipped === due.length) {
    return { label: plannedFor(past, today), title: past.title, detail: 'Did it happen?', button: '', to: '', happened: past, asks: { kind: 'planned', id: past.id }, more: all.length > 0 };
  }
  const thing = todaysThing(all, today, skipped - due.length - (past ? 1 : 0));
  return thing ? { label: 'One thing for today', title: thing.title, detail: thing.detail, button: thing.button, to: thing.to, params: thing.params, more: all.length > 1, hide: thing.hide } : null;
}

/** The pages of mine with the line each has today, or what it offers when nothing is there, always in this order: a row is found
 * where it was yesterday. How my worries went is something the page has to say, also with nothing open on it. `places` are the ones I haven't decided about, in one line, or null. `half`: the pages where something of
 * mine is typed and not kept yet. */
export function mePages({ letters = [], dreads, wishes, moves, chores, places, born, today, half }: Omit<Has, 'things' | 'notes'> & { wishes: Wish[]; places: string | null; born: number | null; half?: ReadonlySet<RowKey> }): Page[] {
  const pages: Page[] = [
    { key: 'wishes', title: 'Big things I want', short: 'big things I want', line: wishesLine(wishes), invite: WISHES_INVITE, calm: WISHES_INVITE, used: wishes.length > 0 },
    { key: 'dread', title: 'What am I worried about?', short: 'my worries', line: dreadLine(dreads, today) ?? (dreadInvite(dreads) === DREAD_INVITE ? null : dreadInvite(dreads)), invite: dreadInvite(dreads), calm: DREAD_INVITE, used: dreads.length > 0 },
    { key: 'waiting', title: 'On my list', short: 'my list', line: waitingLine(chores, today), invite: WAITING_INVITE, calm: WAITING_INVITE, used: chores.length > 0 },
    { key: 'move', title: 'Do I expect to move?', short: 'moving', line: moveLine(moves, today), invite: moveInvite(born, today), calm: moveInvite(born, today), used: moves.length > 0 },
    { key: 'letters', title: 'A letter to myself', short: 'a letter to myself', line: lettersLine(letters, today), invite: LETTERS_INVITE, calm: LETTERS_CALM, used: letters.length > 0 },
    { key: 'wanted', title: 'Places that keep coming up', short: 'places', line: places, invite: null, calm: 'Towns I searched for or wrote about', used: false },
  ];
  return half ? pages.map((page) => (half.has(page.key) ? { ...page, used: true, half: true as const } : page)) : pages;
}
