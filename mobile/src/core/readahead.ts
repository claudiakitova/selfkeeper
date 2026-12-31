// Reading my lines for Ask before I ask. The first question of a day used to pay for all of it: a life of seventy thousand lines took a
// phone several seconds, with the question already sent. This does the same work while the page is open, a little at a time (ui/ahead/slowly.ts),
// and changes no answer: what a question needs and isn't read yet, it reads itself, as before.
//
// Phone-only.

import { jobs, jobsAndMoves } from './again.ts';
import { countAhead, linesWith } from './ask.ts';
import { readAsides } from './aside.ts';
import { readBothWays } from './bothways.ts';
import { readUs } from './between.ts';
import { readRoots } from './closest.ts';
import { readKin } from './kinfacts.ts';
import { OWN, type LeadLife } from './lead.ts';
import { readLookedFor } from './lookedfor.ts';
import { marksOf } from './mywords.ts';
import { readWarmth } from './people.ts';
import { readTalk } from './saying.ts';
import { readEvents } from './whencount.ts';
import { readRoles } from './whois.ts';
import { readDeaths } from './whose.ts';
import { readWork } from './workhome.ts';

const AT_ONCE = 25; // lines: a few milliseconds on a phone

/** What every question needs, then what many do: each `yield` is a place to stop. */
export function* readAhead(life: LeadLife): Generator<void, true> {
  const { found, today } = life;
  for (let i = 0; i < found.length; i += AT_ONCE) {
    countAhead(found.slice(i, i + AT_ONCE));
    yield;
  }
  for (const chats of [false, true]) {
    linesWith(found, [], chats);
    yield;
  }
  for (let i = 0; i < found.length; i += AT_ONCE * 4) {
    jobsAndMoves(found, i);
    yield;
  }
  jobs(life);
  yield;
  if (life.readOver) yield* life.readOver();
  life.over?.(today, '');
  yield;
  // what the families of questions look through (families.ts)
  const marks = marksOf(life.mine);
  yield* readRoots(found);
  yield* readLookedFor(found);
  yield* readAsides(found);
  yield* readDeaths(found);
  yield* readTalk(life);
  yield* readRoles(found, OWN);
  yield* readUs(life, marks);
  yield* readEvents(life);
  yield* readWork(life);
  yield* readKin(life);
  yield* readBothWays();
  yield* readWarmth(life.theirs ?? life.pairs, life.people.filter(({ group }) => !group).sort((a, b) => b.messages - a.messages).slice(0, 5).map(({ name }) => name));
  return true;
}
