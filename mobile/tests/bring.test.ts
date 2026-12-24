// Bringing in my messages and notes with one shortcut (core/bring.ts): what it is told, how it ended, what the rows say.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import {
  backHome, byItself, cameBack, ended, givenUp, goesOn, halted, handedOver, howFar, KINDS, lately, lookedBack, NAME, NO_ROAD, NO_ROADS, quiet, roadFrom, rowOf, runOf, SHORTCUT, started, startLink, unfinished, withWhom, waitedFor, wanted, type Road, type Roads,
} from '../src/core/bring.ts';
import { buildLife } from '../src/core/life.ts';
import { lately as recently } from '../src/core/moments.ts';
import { FileLife } from '../src/core/readers.ts';
import { handedTogether, NOTHING_HANDED, thingsIn, withShortcuts, type FromShortcuts, type Handed } from '../src/core/shortcut.ts';
import { pairs } from '../src/core/twin.ts';

const DAY = 86_400_000;
const NOW = new Date('2026-12-23T18:00:00').getTime();
const at = (days: number) => NOW - days * DAY;
const some = (n: number, from: number): Handed[] => Array.from({ length: n }, (_, i): Handed => [at(from) + ((from * DAY) / n) * i, 'Paul Reed', 'Paul Reed', `Hello ${i}`]);
const messages = (list: Handed[]): FromShortcuts => ({ messages: list, notes: [] });
const go = (roads: Roads, kind: 'messages' | 'notes', now = NOW, back?: number): Roads => ({ ...roads, [kind]: started(roads[kind], kind, now, back) });
/** what the Swift side counts from want.json, the way WhatToBring.swift does */
const days = (roads: Roads, kind: 'messages' | 'notes', now: number) => {
  const times = wanted(roads)[kind];
  return times && now / 1000 >= times[1] ? Math.min(36_500, Math.max(1, Math.ceil((now / 1000 - times[0]) / 86_400))) : 0;
};

test('nothing is wanted until I ask, and then only what I asked for', () => {
  assert.deepEqual(wanted(NO_ROADS), {});
  const asked = go(NO_ROADS, 'messages');
  assert.deepEqual(KINDS.map((kind) => days(asked, kind, NOW + 5000)), [31, 0]);
  assert.deepEqual(KINDS.map((kind) => days(go(NO_ROADS, 'notes'), kind, NOW)), [0, Math.ceil(NOW / DAY)]);
  assert.equal(days(go(NO_ROADS, 'messages', NOW, 91), 'messages', NOW), 91);
});

test('after the first time, since the last one, and not again within the hour', () => {
  const run = runOf(`messages-31-${NOW + 60_000}.txt`);
  assert.deepEqual(run, { kind: 'messages', days: 31, at: NOW + 60_000, open: false });
  const roads = handedOver(go(NO_ROADS, 'messages'), run, messages(some(40, 30)), 40, NOW + 61_000);
  assert.deepEqual(roads.messages, { ...NO_ROAD, from: NOW + 60_000 - 31 * DAY, at: NOW + 60_000, first: at(30), took: 60_000 });
  assert.equal(days(roads, 'messages', NOW + 30 * 60_000), 0);
  assert.equal(days(roads, 'messages', NOW + 2 * 3_600_000), 2);
  assert.equal(days(roads, 'messages', NOW + 5 * DAY), 6);
  // I ask myself: at once
  assert.equal(days(go(roads, 'messages', NOW + 120_000), 'messages', NOW + 120_000), 2);
  // a run that was asked for nothing, and came while I wasn't in the app, says nothing
  assert.equal(handedOver(roads, runOf(`messages-0-${NOW + 90_000}.txt`), NOTHING_HANDED, 0, NOW + 90_000), roads);
});

// "Try again" after a month with no messages looked back only one day (Dec 24, 2026)
test('nothing found: trying again looks as far back as before, and I can go further', () => {
  const none = (roads: Roads, back: number, now: number) => handedOver(go(roads, 'messages', now, back), runOf(`messages-${back + 1}-${now}.txt`), NOTHING_HANDED, 0, now);
  const month = none(NO_ROADS, 30, NOW);
  assert.deepEqual([month.messages.at, month.messages.end, lookedBack(month.messages)], [NOW, null, 31]);
  assert.equal(days(go(month, 'messages', NOW, lookedBack(month.messages)), 'messages', NOW), 31);
  const year = none(month, 366, NOW + 60_000);
  assert.equal(lookedBack(year.messages), 367);
  assert.equal(lookedBack({ from: 0, at: 0 }), 30);
});

// A new iPhone gets its messages and notes from iCloud for hours: a first run that found none said all until then was in,
// and only newer ones ever came (Dec 24, 2026)
test('as long as nothing has come, nothing counts as in', () => {
  const first = handedOver(go(NO_ROADS, 'messages'), runOf(`messages-31-${NOW}.txt`), NOTHING_HANDED, 0, NOW);
  // by itself: all of the month once more, and not only since yesterday
  assert.equal(days(first, 'messages', NOW + 2 * 3_600_000), 32);
  assert.equal(days(go(first, 'messages', NOW + 60_000), 'messages', NOW + 60_000), 32);
  // a year then goes on to today, not to where the empty month begins
  let roads = go(first, 'messages', NOW + 60_000, 366);
  const all = some(1200, 360);
  for (const [begin, end] of [[0, 500], [500, 1000], [1000, 1200]]) {
    const piece = all.slice(begin, end);
    roads = handedOver(roads, runOf(`messages-${days(roads, 'messages', NOW + 60_000)}-${NOW + 60_000}.txt`), messages(piece), piece.length, NOW + 60_000);
    assert.equal(goesOn(roads), end < 1200 ? 'messages' : null);
    if (end < 1200) roads = go(roads, 'messages', NOW + 60_000);
  }
  assert.deepEqual([roads.messages.at, roads.messages.first, unfinished(roads.messages)], [NOW + 60_000, all[0][0], false]);
  // my notes: none at first, and the next time all of them again
  const none = handedOver(go(NO_ROADS, 'notes'), runOf(`notes-20811-${NOW}.txt`), NOTHING_HANDED, 0, NOW);
  assert.ok(days(none, 'notes', NOW + 2 * 3_600_000) > 20_000);
  const later = handedOver(none, runOf(`notes-20812-${NOW + DAY}.txt`), { messages: [], notes: [['2024-05-01', 'Pie', 'Apples']] }, 1, NOW + DAY);
  assert.equal(days(later, 'notes', NOW + 2 * DAY), 2, 'and then only what is new');
  // notes that came in before build 12 knew their first day are in all the same
  assert.equal(roadFrom({ from: 1, at: NOW }, '2024-05-01').first, new Date('2024-05-01T00:00:00').getTime());
  assert.equal(roadFrom({ from: 1, at: NOW }, null).first, 0);
});

test('the automation is on when the shortcut asked while Selfkeeper was on the screen, in two openings one after the other', () => {
  const had: Roads = { messages: { ...NO_ROAD, from: at(30), at: at(2) }, notes: { ...NO_ROAD, from: at(30), at: at(2) } };
  const MINUTE = 60_000;
  /** Selfkeeper opens at `opened`, and these come at `minute` */
  const at_ = (roads: Roads, opened: number, minute: number, ...names: string[]) =>
    names.reduce((all, name) => handedOver(all, runOf(`${name}-${NOW + minute * MINUTE + 3000}.txt`), NOTHING_HANDED, 0, NOW + minute * MINUTE + 3500, NOW + opened * MINUTE), roads);
  const opens = (roads: Roads, minute: number, ...names: string[]) => at_(roads, minute, minute, ...names);
  const after = (roads: Roads, ...names: string[]) => opens(opens(roads, 0, ...names), 5, ...names);
  const auto = (roads: Roads) => KINDS.map((kind) => roads[kind].auto);
  // once can be a run I started by hand in Shortcuts, with a quick way back
  const once = opens(had, 0, 'messages-3-open');
  assert.deepEqual([auto(once), once.messages.asked, once.notes.asked], [[false, false], NOW + 3000, NOW + 3000]);
  const on = opens(once, 5, 'messages-1-open', 'notes-1-open');
  assert.deepEqual(auto(on), [true, true], 'it is one shortcut for both');
  // twice in one opening is once, and so are two openings within a minute
  assert.deepEqual(auto(at_(once, 0, 9, 'messages-1-open')), [false, false]);
  assert.deepEqual(auto(opens(once, 0.5, 'messages-0-open')), [false, false]);
  // it is read only the next time the app opens: it belongs to the opening before
  assert.deepEqual(auto(at_(once, 9, 8, 'messages-1-open')), [false, false]);
  // an opening long enough to see it, and it didn't ask
  assert.equal(quiet(once, NOW), once, 'this one had it');
  assert.equal(quiet(had, NOW), had);
  assert.deepEqual(auto(opens(quiet(once, NOW + 5 * MINUTE), 9, 'messages-1-open')), [false, false], 'not one after the other');
  const slow = quiet(on, NOW + 60 * MINUTE);
  assert.deepEqual(auto(slow), [true, true], 'once can be a slow phone');
  assert.deepEqual(auto(quiet(slow, NOW + 90 * MINUTE)), [false, false], 'turned off');
  assert.deepEqual(auto(quiet(opens(slow, 70, 'messages-1-open'), NOW + 90 * MINUTE)), [true, true]);
  assert.equal(quiet(go(slow, 'messages'), NOW + 90 * MINUTE).messages.auto, true, 'nothing is known while a run of mine is out');
  // started by hand in Shortcuts, and I was back in Selfkeeper before it was done, or when it got to my notes
  assert.deepEqual(auto(after(had, 'messages-3', 'notes-3')), [false, false]);
  assert.deepEqual(auto(after(had, 'messages-3', 'notes-3-open')), [false, false]);
  // pressed twice: the second one comes when nobody waits any more
  assert.deepEqual(auto(after(go(had, 'messages'), 'messages-3', 'notes-3', 'messages-3', 'notes-3')), [false, false]);
  assert.deepEqual(auto(after(go(had, 'notes'), 'messages-3-open')), [false, false], 'one I started is mine');
  assert.equal(go(on, 'messages').messages.auto, true, 'what I start myself says nothing about it');
  assert.deepEqual(auto(after({ ...had, notes: NO_ROAD }, 'messages-3-open')), [true, false], 'I never brought my notes');
});

test('a piece waits for a run that came while the app was open and that I did not start', () => {
  const had: Roads = { ...NO_ROADS, messages: { ...NO_ROAD, at: at(2) } };
  const run = runOf(`messages-3-${NOW}.txt`);
  assert.equal(byItself(had, run, NOW - 4000), true);
  assert.equal(byItself(had, run, NOW + 5000), false, 'it came before');
  assert.equal(byItself(had, run, Infinity), false, 'the app was behind another one');
  assert.equal(byItself(go(had, 'messages'), run, NOW - 4000), false);
  assert.equal(byItself(go(had, 'notes'), run, NOW - 4000), false, 'started for my notes, it looks for messages too');
  assert.equal(byItself(had, runOf('mine.txt'), NOW - 4000), false);
});

test('when the phone closed the app while I waited, it knows for an hour what for', () => {
  assert.equal(waitedFor(NO_ROADS, NOW, null), null);
  assert.equal(waitedFor(go(NO_ROADS, 'messages'), NOW + 5 * 60_000, null), 'messages');
  assert.equal(waitedFor(go(NO_ROADS, 'messages'), NOW, 'selfkeeper://from-shortcuts?how=done'), 'messages');
  assert.equal(waitedFor(go(NO_ROADS, 'messages'), NOW, 'selfkeeper://ask?q=hello'), null, 'a link goes where it says');
  assert.equal(waitedFor(go(NO_ROADS, 'notes'), NOW, null), 'notes');
  assert.equal(waitedFor(go(NO_ROADS, 'messages'), NOW + 3_600_000, null), null, 'nobody waits that long');
  assert.equal(waitedFor(go(NO_ROADS, 'messages'), NOW - 1, null), null, 'the clock was set back');
  const done = handedOver(go(NO_ROADS, 'messages'), runOf(`messages-31-${NOW}.txt`), NOTHING_HANDED, 0, NOW);
  assert.equal(waitedFor(done, NOW, null), null, 'it came in before');
});

test('a run that never came back is over after an hour, and new ones go on coming in by themselves', () => {
  const HOUR = 3_600_000;
  const had: Roads = { ...NO_ROADS, messages: { ...NO_ROAD, from: at(40), at: at(2), first: at(40) } };
  const mine = go(had, 'messages');
  assert.equal(givenUp(mine, NOW + HOUR - 1), mine);
  assert.equal(givenUp(had, NOW + 9 * HOUR), had);
  const lost = givenUp(mine, NOW + HOUR);
  assert.deepEqual([lost.messages.started, lost.messages.end, lost.messages.said, lost.messages.going], [0, 'failed', '', false]);
  assert.equal(rowOf('messages', lost.messages, 90, '2026-12-23').right, 'See why');
  assert.ok(wanted(lost).messages, 'the automation still brings new ones');
  assert.equal(wanted(ended(mine, { how: 'failed', said: 'The operation couldn’t be completed.' })).messages, undefined, 'but not into what my phone said no to');
  assert.equal(go(lost, 'messages').messages.since, mine.messages.since, 'trying again looks as far back');
  // it comes in after all
  const late = handedOver(lost, runOf(`messages-3-${NOW + 2 * HOUR}.txt`), NOTHING_HANDED, 0, NOW + 2 * HOUR).messages;
  assert.deepEqual([late.end, late.at], [null, NOW + 2 * HOUR]);
  assert.equal(givenUp(mine, NOW - 1).messages.end, 'failed', 'the clock was set back');
});

test('the automation shows that it is on also when there is nothing new', () => {
  const had: Roads = { ...NO_ROADS, messages: { ...NO_ROAD, from: at(30), at: at(0.01) } };
  assert.equal(days(had, 'messages', NOW), 0, 'within the hour it is asked for nothing');
  const nothing = runOf(`messages-0-open-${NOW}.txt`);
  const once: Roads = { ...had, messages: { ...had.messages, asked: NOW - 5 * 60_000 } }; // the opening before had one
  const on = handedOver(once, nothing, NOTHING_HANDED, 0, NOW, NOW - 2000);
  assert.deepEqual(on, { ...had, messages: { ...had.messages, auto: true, asked: NOW } });
  assert.equal(rowOf('messages', on.messages, 40, '2026-12-23').detail, 'New ones come in by themselves');
  assert.equal(handedOver(on, nothing, NOTHING_HANDED, 0, NOW, NOW - 2000), on, 'and says so once');
  assert.equal(handedOver(had, runOf(`messages-0-${NOW}.txt`), NOTHING_HANDED, 0, NOW), had, 'the end of a run I started, behind the Shortcuts app');
  const asked = go(had, 'messages');
  assert.equal(handedOver(asked, nothing, NOTHING_HANDED, 0, NOW), asked);
  assert.equal(handedOver(NO_ROADS, nothing, NOTHING_HANDED, 0, NOW), NO_ROADS, 'I never brought any');
});

test('a shortcut of my own, which never asked, counts for what is in it', () => {
  const run = runOf('0F0C7E5A-3E0B-4E0E-9A55-6B1E1B1F7A11.txt');
  assert.deepEqual(run, { kind: null, days: null, at: null, open: false });
  const roads = handedOver(NO_ROADS, run, { messages: some(3, 2), notes: [['2024-05-04', 'Balcony', 'Tomatoes']] }, 4, NOW);
  assert.deepEqual(KINDS.map((kind) => roads[kind].at), [NOW, NOW]);
  assert.deepEqual(handedOver(NO_ROADS, run, NOTHING_HANDED, 0, NOW), NO_ROADS);
});

test('something came that is no message and no note', () => {
  const roads = handedOver(go(NO_ROADS, 'notes'), runOf(`notes-9-${NOW}.txt`), NOTHING_HANDED, 1, NOW);
  assert.equal(roads.notes.end, 'unread');
  assert.equal(roads.messages.end, null);
  assert.equal(handedOver(NO_ROADS, runOf('x.txt'), NOTHING_HANDED, 1, NOW).messages.end, 'unread');
});

/** A phone that finds 500 messages at once and no more, the oldest first, in the last so many days. Whether such a day is
 * 24 hours or begins at midnight nobody has written down, so both have to work. */
class Phone {
  all: Handed[];
  midnight: boolean;
  now = NOW;
  kept: FromShortcuts = NOTHING_HANDED;
  roads: Roads = NO_ROADS;
  runs = 0;
  constructor(all: Handed[], midnight = false) {
    this.all = all;
    this.midnight = midnight;
  }
  run(auto = false) {
    const back = days(this.roads, 'messages', this.now);
    const start = this.now - back * DAY;
    const from = this.midnight ? new Date(start).setHours(0, 0, 0, 0) : start;
    const found = back ? this.all.filter(([time]) => time >= from && time <= this.now).slice(0, 500) : [];
    this.now += 40_000;
    this.runs += 1;
    this.kept = handedTogether(this.kept, messages(found));
    this.roads = handedOver(this.roads, runOf(`messages-${back}${auto ? '-open' : ''}-${this.now}.txt`), messages(found), found.length, this.now + 500, this.now - 3000);
    return found.length;
  }
  bring(back?: number) {
    this.roads = go(this.roads, 'messages', this.now, back);
    this.run();
  }
  /** I press once, and the rest starts by itself */
  all_in(back?: number, most = 200) {
    this.bring(back);
    while (goesOn(this.roads) === 'messages' && this.runs < most) {
      this.now += 2500;
      this.bring();
    }
    return this.roads.messages;
  }
}
const spread = (n: number, from: number, to = 0): Handed[] => Array.from({ length: n }, (_, i): Handed => [at(from) + (((from - to) * DAY) / n) * i, 'Paul Reed', i % 2 ? 'Irene Brooks' : 'Paul Reed', `Hello ${i} ${from}`]);

test('more than the phone finds at once: one press, and piece after piece until all are in', () => {
  for (const midnight of [false, true]) {
    const phone = new Phone(spread(3200, 365), midnight);
    const road = phone.all_in(366);
    assert.equal(phone.kept.messages.length, 3200, `midnight ${midnight}`);
    assert.ok(phone.runs >= 7 && phone.runs <= 9, String(phone.runs));
    assert.deepEqual([unfinished(road), road.going, road.missed, road.end], [false, false, [], null]);
    assert.ok(road.from <= at(365) && road.at > NOW, 'and it knows that nothing is missing');
    // the next time only what is new
    phone.now += 3 * DAY;
    assert.equal(days(phone.roads, 'messages', phone.now), 4);
  }
});

test('a year, when the last month is in already, stops where that month begins', () => {
  const phone = new Phone(spread(2400, 360));
  phone.all_in();
  assert.equal(phone.runs, 1);
  const month = phone.kept.messages.length;
  const road = phone.all_in(366);
  assert.equal(phone.kept.messages.length, 2400);
  assert.ok(month < 250 && phone.runs <= 6, String(phone.runs));
  assert.equal(unfinished(road), false);
});

test('months without a message, and a day with more of them than the phone finds at once', () => {
  const quiet = new Phone([...spread(700, 360, 300), ...spread(20, 40)]);
  assert.equal(unfinished(quiet.all_in(366)), false);
  assert.equal(quiet.kept.messages.length, 720);
  for (const midnight of [false, true]) {
    const busy = new Phone([...spread(300, 90, 60), ...spread(1300, 60.2, 59.9), ...spread(300, 58, 1)], midnight);
    const road = busy.all_in(91);
    assert.equal(unfinished(road), false);
    assert.deepEqual(road.missed, ['2026-10-24'], `which day is not whole, midnight ${midnight}`);
    const has = new Set(busy.kept.messages.map(([, , , text]) => text));
    assert.ok(busy.all.filter(([time]) => time < at(60.3) || time > at(58.5)).every(([, , , text]) => has.has(text)), 'and only that day misses some');
    assert.ok(busy.runs < 12, String(busy.runs));
  }
});

test('stopped on the way, it goes on from there, and new ones still come in by themselves', () => {
  const phone = new Phone(spread(3000, 360));
  phone.all_in(); // the last month: 250
  phone.bring(366);
  phone.bring();
  const { to } = phone.roads.messages;
  assert.ok(to > at(360) && to < at(200));
  // while the pieces follow one another, the automation finds nothing to do: the app starts them
  assert.equal(goesOn(phone.roads), 'messages');
  assert.deepEqual(wanted(phone.roads), {});
  phone.roads = halted(phone.roads);
  assert.equal(goesOn(phone.roads), null);
  assert.equal(halted(phone.roads), phone.roads);
  assert.equal(rowOf('messages', phone.roads.messages, 900, '2026-12-23').right, 'Go on');
  const far = howFar(phone.roads.messages, phone.now)!;
  assert.ok(far.part > 0.2 && far.part < 0.5 && far.from === '2025-12-28' && far.then === '2026-11-23', JSON.stringify(far));
  // two days later the app opens, and the automation runs
  phone.now += 2 * DAY;
  phone.all.push([phone.now - DAY, 'Leo Hart', 'Leo Hart', 'New one']);
  assert.equal(days(phone.roads, 'messages', phone.now), 4);
  phone.run(true);
  assert.ok(phone.kept.messages.some(([, , , text]) => text === 'New one'));
  assert.deepEqual([phone.roads.messages.to, phone.roads.messages.auto, goesOn(phone.roads)], [to, false, null], 'what is missing still is');
  phone.now += DAY;
  phone.run(true);
  assert.deepEqual([phone.roads.messages.to, phone.roads.messages.auto], [to, true], 'and the day after it is known to be on');
  phone.all_in();
  assert.deepEqual([phone.kept.messages.length, unfinished(phone.roads.messages), howFar(phone.roads.messages, phone.now)], [3001, false, null]);
});

test('a piece that went wrong ends it, and trying again goes on from the same place', () => {
  const phone = new Phone(spread(3000, 360));
  phone.bring(366);
  const { at: reached } = phone.roads.messages;
  phone.roads = ended(go(phone.roads, 'messages', phone.now), { how: 'stopped', said: '' });
  assert.deepEqual([phone.roads.messages.end, goesOn(phone.roads), phone.roads.messages.at], ['stopped', null, reached]);
  phone.all_in();
  assert.equal(phone.kept.messages.length, 3000);
});

test('what build 10 left: the newest 500 and the oldest 500 of a year, and nothing between', () => {
  const kept = { at: NOW, started: 0, since: 0, end: null, said: '', own: true, cut: '2026-02-06' };
  const all = spread(2600, 320);
  const phone = new Phone(all);
  phone.kept = messages([...all.slice(0, 500), ...all.slice(-500)]);
  phone.roads = { ...NO_ROADS, messages: roadFrom(kept, '2026-02-06') };
  assert.ok(!('cut' in phone.roads.messages) && unfinished(phone.roads.messages));
  assert.equal(rowOf('messages', phone.roads.messages, 1000, '2026-12-23').detail, 'Some are missing after Feb 6, 2026');
  phone.all_in();
  assert.deepEqual([phone.kept.messages.length, unfinished(phone.roads.messages)], [2600, false]);
  // without a cut, all since the first one is in
  const whole = roadFrom({ ...kept, cut: null }, '2026-10-15');
  assert.deepEqual([whole.from, whole.to, unfinished(whole), whole.auto], [new Date('2026-10-15T00:00:00').getTime(), 0, false, false]);
  assert.deepEqual([roadFrom(undefined, null), roadFrom(NO_ROAD, null)], [NO_ROAD, NO_ROAD]);
  assert.equal(roadFrom({ ...NO_ROAD, from: 5, at: NOW } as Road, '2026-01-01').from, 5);
  // what build 11 took for the automation could be a run I had started
  const eleven = roadFrom({ from: 5, at: NOW, first: 5, own: true }, '2026-01-01');
  assert.deepEqual([eleven.auto, 'own' in eleven, eleven.from], [false, false, 5]);
  assert.equal(roadFrom({ ...eleven, auto: true }, '2026-01-01').auto, true);
});

test('two runs at once can take each other\'s answers, and what came still counts', () => {
  const asked = go({ ...NO_ROADS, notes: { ...NO_ROAD, at: NOW, from: at(9) } }, 'messages', NOW, 366);
  const found = messages(spread(500, 360, 200));
  for (const name of [`notes-0-${NOW}.txt`, '0F0C7E5A-3E0B-4E0E-9A55-6B1E1B1F7A11.txt']) {
    const roads = handedOver(asked, runOf(name), found, 500, NOW);
    assert.deepEqual([roads.messages.started, goesOn(roads), roads.notes], [0, 'messages', asked.notes], name);
  }
  // a shortcut of my own, while some are missing: they still are
  const some = halted(handedOver(asked, runOf(`messages-366-${NOW}.txt`), found, 500, NOW));
  assert.deepEqual(handedOver(some, runOf('mine.txt'), messages(spread(3, 2)), 3, NOW), some);
});

test('how many things a shortcut handed over, also those that can\'t be read', () => {
  assert.deepEqual(['', '  \n', 'Hello', '{"date":1}\n{"date":2}', '{"a":1} and'].map(thingsIn), [0, 0, 1, 2, 1]);
});

test('Shortcuts comes back, and the app knows how it ended', () => {
  const link = startLink();
  assert.match(link, /^shortcuts:\/\/x-callback-url\/run-shortcut\?name=Bring%20to%20Selfkeeper&x-success=selfkeeper%3A%2F%2Ffrom-shortcuts%3Fhow%3Ddone&/);
  const error = /x-error=([^&]+)/.exec(link)![1];
  assert.deepEqual(cameBack(`${decodeURIComponent(error)}&errorCode=1&errorMessage=This%20is%20it`), { how: 'failed', said: 'This is it' });
  assert.deepEqual(cameBack('selfkeeper://from-shortcuts?how=done&result=my%20words'), { how: 'done', said: '' });
  assert.deepEqual(cameBack('/from-shortcuts?how=stopped'), { how: 'stopped', said: '' });
  assert.deepEqual(cameBack('selfkeeper://from-shortcuts?how=failed&errorMessage=100%'), { how: 'failed', said: '100%' });
  for (const other of ['selfkeeper://add?from=http://192.168.1.4/x', 'selfkeeper://from-shortcuts', 'selfkeeper://from-shortcuts?how=else', 'file:///x/from-shortcuts?how=done', '/']) assert.equal(cameBack(other), null, other);
});

test('what the phone said decides if the switch is shown, and what I asked for stays', () => {
  const asked = go(NO_ROADS, 'messages', NOW, 366);
  const no = ended(asked, { how: 'failed', said: 'This action is trying to share 214 Messages items, which is not allowed.' });
  assert.equal(no.messages.end, 'refused');
  assert.equal(no.notes, NO_ROAD);
  assert.deepEqual(wanted(no), {}, 'the automation would run into it each time');
  assert.equal(days(go(no, 'messages', NOW + 60_000), 'messages', NOW + 60_000), 367, 'trying again goes as far back');
  assert.equal(ended(asked, { how: 'failed', said: 'Access to Messages was not allowed.' }).messages.end, 'failed');
  const gone = ended(asked, { how: 'failed', said: 'Could not find the shortcut “Bring to Selfkeeper.”' });
  assert.deepEqual([gone.messages.end, wanted(gone)], ['missing', {}]);
  assert.equal(rowOf('messages', gone.messages, 47, '2026-12-23').detail, 'The shortcut isn’t there');
  assert.equal(ended(asked, { how: 'done', said: '' }).messages.end, 'nothing');
  assert.equal(ended(asked, { how: 'stopped', said: '' }).messages.end, 'stopped');
  // a try that was stopped later on doesn't end the runs by themselves
  const later = ended(go({ ...NO_ROADS, messages: { ...NO_ROAD, from: at(31), at: at(1), first: at(30) } }, 'messages'), { how: 'stopped', said: '' });
  assert.equal(days(later, 'messages', NOW), 2);
});

test('a phone without Notes: the shortcut fails once my messages are in, and the next piece starts all the same', () => {
  const failed = { how: 'failed' as const, said: 'This action requires Notes to be installed.' };
  const phone = new Phone(spread(1300, 360));
  phone.bring(366);
  for (const back of [failed, { how: 'done' as const, said: '' }]) assert.deepEqual(backHome(phone.roads, back), { roads: phone.roads, next: 'messages' });
  const stop = backHome(phone.roads, { how: 'stopped', said: '' });
  assert.deepEqual([stop.next, goesOn(stop.roads), stop.roads.messages.at], [null, null, phone.roads.messages.at], 'my own Stop halts it');
  while (backHome(phone.roads, failed).next && phone.runs < 20) {
    phone.now += 2500;
    phone.bring();
  }
  assert.deepEqual([phone.kept.messages.length, unfinished(phone.roads.messages), phone.roads.messages.end], [1300, false, null]);
  assert.deepEqual(backHome(phone.roads, failed), { roads: phone.roads, next: null }, 'nothing went wrong with my messages');
  // what I waited for and didn't get did, and nothing starts after it
  const none = backHome(go(phone.roads, 'notes', phone.now), failed);
  assert.deepEqual([none.roads.notes.end, none.roads.notes.said, none.next], ['failed', failed.said, null]);
});

test('the row says how it is, and a check only when there is nothing to do', () => {
  const row = (road: Partial<typeof NO_ROAD>, n: number, kind: 'messages' | 'notes' = 'messages') => rowOf(kind, { ...NO_ROAD, ...road }, n, '2026-12-23');
  assert.deepEqual(row({}, 0), { detail: 'Who I write with, and when', right: 'Bring in', check: false });
  assert.deepEqual(row({}, 12, 'notes'), { detail: '12 notes came in', right: null, check: true });
  assert.deepEqual(row({ at: NOW }, 40), { detail: 'In up to today', right: null, check: true });
  assert.deepEqual(row({ at: at(3) }, 40), { detail: 'In up to Dec 20, 2026', right: null, check: true });
  assert.deepEqual(row({ at: at(3), auto: true }, 40), { detail: 'New ones come in by themselves', right: null, check: true });
  assert.deepEqual(row({ at: at(9), auto: true }, 40), { detail: 'They stop at Dec 14, 2026', right: 'Bring new ones', check: false });
  assert.deepEqual(row({ at: NOW }, 0), { detail: 'The shortcut found none', right: 'Try again', check: false });
  assert.deepEqual(row({ at: NOW, end: 'refused' }, 40), { detail: 'The last try didn’t work', right: 'See why', check: false });
  assert.deepEqual(row({ started: NOW }, 0), { detail: 'Waiting for the Shortcuts app', right: null, check: false });
});

test('who I talked to this month: people I wrote with, by how much, from the first day there is', () => {
  const say = (days: number, chat: string, from: string): Handed => [at(days), chat, from, 'Hi'];
  const all = [
    say(40, 'Leo Hart', 'Leo Hart'), say(40, 'Leo Hart', 'Irene Brooks'),
    say(29, 'Paul Reed', 'Paul Reed'), say(28, 'Paul Reed', 'Irene Brooks'), say(27, 'Paul Reed', 'Paul Reed'),
    say(5, 'Anna Berg', 'Irene Brooks'), say(4, 'Anna Berg', 'Anna Berg'),
    say(3, 'Choir', 'Anna Berg'), say(3, 'Choir', 'Paul Reed'), say(3, 'Choir', 'Irene Brooks'),
    say(2, '72975', ''), say(1, 'Dentist', 'Dentist'),
  ];
  assert.deepEqual(lately(all, new Set(), NOW), { since: null, people: [{ name: 'Paul Reed', n: 3 }, { name: 'Anna Berg', n: 2 }] });
  assert.equal(lately(all.slice(5), new Set(), NOW)!.since, '2026-12-18');
  assert.equal(lately(all.slice(0, 2), new Set(), NOW), null);
  // the first name over one chat and the number beside the words in it, the whole name in the other: one Anna
  const twice = [say(5, 'Anna', 'Anna Berg'), say(4, 'Anna', ''), say(3, 'Anna Berg', 'Anna Berg'), say(2, 'Anna Berg', '')];
  assert.deepEqual(lately(twice, new Set(), NOW)!.people, [{ name: 'Anna Berg', n: 4 }]);
});

test('who all of it is with', () => {
  const say = (chat: string, from: string): Handed => [at(1), chat, from, 'Hi'];
  const anna = say('Anna Berg', 'Anna Berg');
  assert.equal(withWhom([anna, say('Leo Hart', 'Leo Hart'), say('Choir', 'Anna Berg'), say('72975', ''), say('+1 (202) 555-0143', '')], new Set()),
    'With 2 people, in 1 group, and from 2 numbers that aren’t in my contacts');
  assert.equal(withWhom([anna, say('72975', '')], new Set()), 'With 1 person, and from 1 number that isn’t in my contacts');
  assert.equal(withWhom([anna], new Set()), 'With 1 person');
  assert.equal(withWhom([], new Set()), null);
});

test('the shortcut, the app and the actions go by the same names', () => {
  const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const swift = read('plugins/shortcuts/WhatToBring.swift');
  for (const kind of KINDS) assert.ok(swift.includes(`Wanted.days("${kind}")`), kind);
  assert.ok(swift.includes('want.json') && read('src/data/shortcuts.ts').includes("'want.json'"));
  assert.ok(read('plugins/shortcuts/build.py').includes(`"${NAME}"`));
});

test('the shortcut inside the app is the one behind the link, signed by Apple', () => {
  const file = readFileSync(new URL('../assets/shortcut/bring.shortcut', import.meta.url));
  assert.equal(file.toString('latin1', 0, 4), 'AEA1'); // an iPhone opens only a signed one
  assert.ok(file.includes(SHORTCUT!.split('/').pop()!)); // Apple's certificate in it has the link's number for a name
});

test('a life of one month of messages: the questions on the page have answers, and nobody is called new', async () => {
  const say = (days: number, from: string, text: string): Handed => [at(days), 'Paul Reed', from, text];
  const month = Array.from({ length: 40 }, (_, i) => say(28 - i / 2, i % 2 ? 'Irene Brooks' : 'Paul Reed', i % 2 ? 'I will bring the ladder' : 'The concert starts at seven'));
  const files = withShortcuts(new FileLife(), messages(month));
  const life = buildLife([], [], [], null as never, files);
  const ready = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-23', name: null, records: records(files, life), pairs: pairs(files) });
  const said = async (q: string) => JSON.stringify((await firstAnswer(q, ready)).reply);
  assert.match(await said('What did Paul Reed write?'), /The concert starts at seven/);
  assert.match(await said('What did I write to Paul Reed?'), /I wrote to Paul Reed on .*I will bring the ladder/);
  const now = recently(life, '2026-12-23')!;
  assert.deepEqual([now.people[0], now.newer], [['Paul Reed', 40], []]);
});
