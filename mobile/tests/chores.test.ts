// On my list (src/core/chores.ts): a clock that can't fall behind, chores typed here and from my reminders, and what is counted.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { apartIn, RISKY, type Part } from '../src/core/ahead-me.ts';
import {
  adding, again, backWords, choreThings, chores, clockWords, comeBack, doneChores, doneLine, elapsed, finishing, heldChores, lastTime, laterChores, leftOn, minutesWords, offList, OUT_KEY, openChores, puttingOff, runningChore, sampleChores, sampleReminders,
  sinceWords, starting, stopping, takingOff, typedMinutes, underAnHour, underAnHourWords, waitedWords, waitingLine, type Chore,
} from '../src/core/chores.ts';
import { addDays } from '../src/core/dates.ts';
import { todaysThing } from '../src/core/onething.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import type { WaitingReminder } from '../src/core/phone.ts';
import { FileLife } from '../src/core/readers.ts';

const TODAY = '2027-01-08'; // a Friday
const NOW = Date.parse('2027-01-08T10:00:00Z');
const MINUTE = 60_000;
const put = (mine: Mine, id: string, parts: Part[]) => parts.reduce((now, [part, words]) => withMine(now, mineKey.part('chore', id, part), words), mine);
const files = new FileLife();
const read = (mine: Mine, waiting: WaitingReminder[] = [], today = TODAY) => chores(mine, waiting, today, apartIn({ life: null, files, mine, today }));
const COAT: WaitingReminder = { id: 'x-apple:reminder:AB-1', title: 'The blue coat needs two buttons', since: '2026-10-18' };
const only = (all: Chore[]) => { assert.equal(all.length, 1); return all[0]; };

test('the clock counts by the time it was started, so it goes on while the app is closed', () => {
  let mine = put({}, 'a', adding('Sew on the buttons', '2026-12-01'));
  mine = put(mine, 'a', starting(only(read(mine)), NOW));
  assert.equal(elapsed(only(read(mine)), NOW + 5 * MINUTE), 5 * MINUTE);
  // the app was closed for an hour and the store read again
  const later = only(read(JSON.parse(JSON.stringify(mine))));
  assert.equal(clockWords(elapsed(later, NOW + 65 * MINUTE + 5000)), '1:05:05');
  assert.equal(clockWords(elapsed(later, NOW + 42_000)), '0:42');
  // stopped, started again the next day, and both runs are added up
  mine = put(mine, 'a', stopping(later, NOW + 10 * MINUTE));
  assert.equal(runningChore(read(mine)), null);
  const next = NOW + 24 * 60 * MINUTE;
  mine = put(mine, 'a', starting(only(read(mine)), next));
  mine = put(mine, 'a', finishing(only(read(mine)), next + 7 * MINUTE + 30_000, '2027-01-09'));
  assert.equal(only(read(mine)).minutes, 17);
  assert.deepEqual([only(read(mine)).running, only(read(mine)).spent], [null, 0]);
});

test("a phone's clock set back takes nothing away, and one left on for hours is noticed", () => {
  const one = { ...only(read(put({}, 'a', adding('x', TODAY)))), running: NOW, spent: 3 * MINUTE };
  assert.equal(elapsed(one, NOW - 60 * MINUTE), 3 * MINUTE);
  assert.equal(leftOn(one, NOW + 60 * MINUTE), false);
  assert.equal(leftOn(one, NOW + 9 * 60 * MINUTE), true);
});

test('typing a chore works without any reminders', () => {
  const mine = put({}, 'a', adding('Call the plumber', TODAY));
  assert.equal(waitingLine(read(mine), TODAY), 'Call the plumber');
  assert.deepEqual(openChores(read(mine), TODAY).map(({ text, reminder }) => [text, reminder]), [['Call the plumber', false]]);
  assert.equal(sinceWords(only(read(mine)), '2027-02-01'), 'On my list since January 8');
});

test('a reminder comes with its day, keeps what I did here, and is gone when I tick it off on the phone', () => {
  assert.equal(waitingLine(read({}, [COAT]), TODAY), COAT.title);
  const coat = only(read({}, [COAT]));
  let mine = put({}, coat.id, starting(coat, NOW));
  assert.equal(only(read(mine, [COAT])).running, NOW, 'an id with colons in it');
  assert.equal(only(read(mine, [])).running, NOW, 'ticked off on the phone while the clock runs: the clock stays');
  mine = put(mine, coat.id, stopping(only(read(mine, [COAT])), NOW + MINUTE));
  assert.deepEqual(read(mine, []), [], 'and when it does not run, it is gone');
  mine = put(mine, coat.id, finishing(only(read(mine, [COAT])), NOW, TODAY));
  // done here and still open in Reminders: it doesn't come back as a new one
  assert.deepEqual([openChores(read(mine, [COAT]), TODAY), doneChores(read(mine, [COAT])).length], [[], 1]);
  // renamed on the phone
  assert.equal(only(read({}, [{ ...COAT, title: 'Buttons' }])).text, 'Buttons');
  // the same thing typed here and there shows once
  assert.equal(read(put({}, 'a', adding(' the blue coat needs two buttons', TODAY)), [COAT]).length, 1);
});

test('not today: quiet until its day, or off my list, and back again', () => {
  const [tomorrow, saturday] = comeBack(TODAY);
  assert.deepEqual([tomorrow.day, saturday.day], ['2027-01-09', '2027-01-16'], 'on a Friday, next Saturday is not tomorrow');
  assert.equal(comeBack('2027-01-09')[1].day, '2027-01-16');
  assert.equal(comeBack('2027-01-11')[1].day, '2027-01-16');
  const coat = only(read({}, [COAT]));
  const later = put({}, coat.id, puttingOff(coat, saturday.day, NOW));
  assert.deepEqual([openChores(read(later, [COAT]), TODAY), laterChores(read(later, [COAT]), TODAY).length], [[], 1]);
  assert.equal(backWords(only(read(later, [COAT])), TODAY), 'It comes back on Saturday, January 16.');
  assert.equal(waitingLine(read(later, [COAT]), TODAY), 'Back on Saturday, January 16');
  assert.equal(openChores(read(later, [COAT], '2027-01-16'), '2027-01-16').length, 1);
  const off = put({}, coat.id, takingOff(coat, TODAY, NOW));
  assert.deepEqual([openChores(read(off, [COAT]), TODAY), offList(read(off, [COAT])).length, waitingLine(read(off, [COAT]), TODAY)], [[], 1, null]);
  assert.equal(openChores(read(put(off, coat.id, again(only(read(off, [COAT])))), [COAT]), TODAY).length, 1);
  // put off while the clock runs: the time so far is kept
  const running = put({}, coat.id, starting(coat, NOW));
  assert.equal(only(read(put(running, coat.id, puttingOff(only(read(running, [COAT])), '2027-01-16', NOW + 4 * MINUTE)), [COAT])).spent, 4 * MINUTE);
  // taken off the list after its clock ran, and put back: the time is still there
  const ran = put({}, coat.id, takingOff(only(read(running, [COAT])), TODAY, NOW + 4 * MINUTE));
  assert.equal(only(read(put(ran, coat.id, again(only(read(ran, [COAT])))), [COAT])).spent, 4 * MINUTE);
});

test('undoing Done gives back the time it had', () => {
  let mine = put({}, 'a', [...adding('Sew', '2026-12-01'), ['done', TODAY], ['minutes', '12']]);
  mine = put(mine, 'a', again(only(read(mine))));
  assert.deepEqual([only(read(mine)).done, only(read(mine)).spent], [null, 12 * MINUTE]);
});

test('counted is what waited a month and was timed', () => {
  const done = (id: string, on: string, minutes: string | null, text = `Thing ${id}`): Mine => put({}, id, [...adding(text, on), ['done', TODAY], ['minutes', minutes]]);
  let mine: Mine = {};
  for (let i = 0; i < 9; i += 1) mine = { ...mine, ...done(`a${i}`, '2026-12-01', i < 7 ? '59' : '60') };
  assert.deepEqual(underAnHour(read(mine)), { yes: 7, all: 9 });
  assert.equal(underAnHourWords({ yes: 7, all: 9 }), 'Of 9 chores that had waited a month or longer, 7 took under an hour.');
  // not one that waited 29 days, one without the clock, or a hard one
  mine = { ...mine, ...done('b', '2026-12-10', '5'), ...done('c', '2026-01-01', null), ...done('d', '2026-01-01', '5', 'Call the hospital') };
  assert.deepEqual(underAnHour(read(mine)), { yes: 7, all: 9 });
  assert.deepEqual(underAnHour(read({ ...mine, ...done('e', '2026-12-09', '5') })), { yes: 8, all: 10 }, 'thirty days to the day');
  // most took long: nothing to encourage with, so nothing is said
  let slow: Mine = {};
  for (let i = 0; i < 9; i += 1) slow = { ...slow, ...done(`a${i}`, '2026-12-01', i < 3 ? '5' : '200') };
  assert.equal(underAnHour(read(slow)), null);
});

test('nobody who has died or whom I keep out, and nothing hard, comes up from my reminders', () => {
  const call: WaitingReminder = { id: 'r', title: 'Call Viktor about the boat', since: '2026-10-01' };
  for (const mark of [mineKey.personGone('Viktor Novak'), mineKey.personQuiet('Viktor Novak')]) {
    assert.deepEqual(read({ [mark]: 'yes' }, [call]), [], mark);
    // typed by me it is mine to see on the page, and never on Me
    const mine = { [mark]: 'yes', ...put({}, 'a', adding('Sort the photos of Viktor', '2026-10-01')) };
    assert.equal(openChores(read(mine), TODAY).length, 1);
    assert.deepEqual([choreThings(read(mine), TODAY), waitingLine(read(mine), TODAY)], [[], null]);
  }
  for (const title of ['Pick up the biopsy results', 'Choose the gravestone', 'Записаться к онкологу, опухоль', 'Send the divorce papers']) {
    assert.deepEqual(choreThings(read({}, [{ ...call, title }]), TODAY), [], title);
    assert.equal(openChores(read({}, [{ ...call, title }]), TODAY).length, 1, 'the page shows my own list');
  }
  const care = { [mineKey.care('2026-10')]: 'yes' };
  assert.deepEqual(choreThings(read(care, [COAT]), TODAY), []);
});

test('a reminder says where it comes from, and all of them can be left out of the list and brought back', () => {
  assert.equal(sinceWords(only(read({}, [COAT])), TODAY), 'From my reminders, since October 18');
  assert.match(choreThings(read({}, [COAT]), TODAY)[0].detail, /^From my reminders, since October 18\./);
  const typed = put({}, 'a', adding('Call the plumber', '2026-12-01'));
  const out = { ...typed, [OUT_KEY]: TODAY };
  assert.deepEqual(read(out, [COAT]).map(({ text }) => text), ['Call the plumber']);
  assert.deepEqual(read(typed, [COAT]).map(({ text }) => text).sort(), ['Call the plumber', COAT.title]);
  // what I did with one here stays mine
  assert.equal(doneChores(read({ ...out, ...put({}, COAT.id, [['text', COAT.title], ['on', COAT.since], ['from', 'reminders'], ['done', TODAY]]) }, [COAT])).length, 1);
});

test('the row on Me says what waits, when Me may name it', () => {
  const tax = { id: 't', title: 'Tax return', since: '2026-11-02' };
  assert.equal(waitingLine(read({}, [COAT, tax]), TODAY), `${COAT.title}, and 1 more`);
  assert.equal(waitingLine(read({}, [{ ...COAT, title: 'Write my will' }, tax]), TODAY), '2 things wait, the first since October 18', 'the first may not be named');
  assert.equal(waitingLine(read(put({}, 'a', adding('Something for Leo', TODAY))), TODAY), 'Written down today');
});

test('the card on Me: only what has waited, two at most, another each day', () => {
  const fresh = { ...COAT, since: '2027-01-01' };
  assert.deepEqual(choreThings(read({}, [fresh]), TODAY), [], 'a reminder from last week');
  const [thing] = choreThings(read({}, [COAT]), TODAY);
  assert.deepEqual([thing.title, thing.detail, thing.to, thing.params], [COAT.title, 'From my reminders, since October 18.', '/waiting', { id: COAT.id }]);
  const many = Array.from({ length: 40 }, (_, i): WaitingReminder => ({ id: `r${i}`, title: `Repair chair number ${i}`, since: '2026-10-01' }));
  const today = choreThings(read({}, many), TODAY).map(({ key }) => key);
  assert.equal(today.length, 2);
  // on the card every one of them has its day, and none stands there two days in a row, however many there are and whatever else waits
  for (const n of [2, 3, 4, 5, 6, 8]) for (const others of [0, 1, 2]) {
    const else_ = Array.from({ length: others }, (_, i) => ({ key: `else${i}`, title: '', detail: '', button: '', to: '/' }));
    const seen: string[] = [];
    for (let i = 0, day = TODAY; i < n * 4; i += 1, day = addDays(day, 1)) seen.push(todaysThing([...else_, ...choreThings(read({}, many.slice(0, n), day), day, others)], day)!.key);
    assert.equal(new Set(seen).size, n + others, `${n} chores, ${others} others: ${seen}`);
    assert.ok(seen.every((key, i) => key !== seen[i - 1]), `${n} chores, ${others} others: ${seen}`);
  }
  // what comes back today is first
  const back = put({}, 'r7', [['text', 'Repair chair number 7'], ['on', '2026-10-01'], ['from', 'reminders'], ['back', TODAY]]);
  assert.equal(choreThings(read(back, many), TODAY)[0].key, 'chore:r7');
  assert.equal(todaysThing(choreThings(read(back, many), TODAY), TODAY)?.key, 'chore:r7');
});

test('what Ruth typed on her list is never the one thing for today, whoever typed it and however long it waits', () => {
  const quiet = [
    'Write the goodbye letters', 'Написать прощальное письмо', 'Stay alive', 'Просто выжить сегодня', 'Give away the cat', 'Hide the bruises before work', 'Not kill myself today', 'Write my will', 'Passwords for Anna, for after',
    'Write the letter to the kids', 'Give Leo my cello', 'Cancel everything after January', 'Clean the flat so nobody has to do it after', 'One last call to Mom', 'Delete all my accounts, I am done', 'Pay for my funeral', 'Decide if I stay', 'Call the helpline',
    'Pack a bag in case he starts again', 'Отдать кота Ане насовсем', 'Попрощаться с мамой', 'Написать детям письмо на потом', 'Привести бумаги в порядок, чтобы им было легче', 'Замазать синяки', 'Return the crib', 'Pick up the ashes', 'Cancel his phone', 'Clear out his flat', 'Buy rope', 'Return the ring', 'Clean out the apartment', 'Empty the apartment', 'Clear out the closet', 'Вернуть кольцо', 'Освободить квартиру',
  ];
  for (const title of quiet) {
    const typed = put({}, 'a', adding(title, '2026-10-01'));
    for (const all of [read(typed), read({}, [{ id: 'r', title, since: '2026-10-01' }])]) {
      assert.deepEqual(choreThings(all, TODAY), [], title);
      assert.equal(openChores(all, TODAY).length, 1, 'it is still on the page');
    }
    const [running] = read(put(typed, 'a', starting(only(read(typed)), NOW)));
    assert.equal(running.plain, false, title);
  }
  for (const title of ['Sew two buttons on the blue coat', 'Hang the mirror', 'Return the library books', 'Call the plumber', 'Забрать посылку', 'Купить лампочку']) assert.equal(choreThings(read(put({}, 'a', adding(title, '2026-10-01'))), TODAY).length, 1, title);
});

test('the last time I did the same', () => {
  const mine = put(put({}, 'a', [...adding('Sew the button on the gray coat', '2026-01-01'), ['done', '2026-11-20'], ['minutes', '25']]), 'b', [...adding('Descale the kettle', '2024-01-01'), ['done', '2024-03-01'], ['minutes', '9']]);
  const all = (text: string) => read(put(mine, 'c', adding(text, TODAY)));
  const last = (text: string) => lastTime(all(text), all(text).find(({ id }) => id === 'c') as Chore, TODAY);
  assert.equal(last('Sew a button on the coat'), 'Something like it took 25 minutes, in November.');
  assert.equal(last('Descale the kettle'), 'The last time it took 9 minutes, in March 2024.');
  assert.equal(last('Take the coat to the cleaner'), null);
  assert.equal(last('Paint the door'), null);
});

test('minutes in words', () => {
  assert.deepEqual([0, 1, 25, 60, 61, 125].map(minutesWords), ['Less than a minute', '1 minute', '25 minutes', '1 hour', '1 hour 1 minute', '2 hours 5 minutes']);
  assert.deepEqual(['12', ' 7 ', '', 'x', '-3', '99999'].map(typedMinutes), [12, 7, null, null, null, null]);
  const one = only(read(put({}, 'a', [...adding('Sew', '2026-10-18'), ['done', TODAY], ['minutes', '2']])));
  assert.deepEqual([waitedWords(one), doneLine(one, TODAY)], ['It had waited 82 days.', '2 minutes. January 8']);
  assert.equal(waitedWords({ ...one, on: TODAY }), null);
});

test('what broke is left out', () => {
  assert.deepEqual(read({ 'chore:a:on': TODAY, 'chore:b:running': '5' }), []);
  const one = only(read({ 'chore:a:text': 'x', 'chore:a:running': 'now', 'chore:a:on': 'long ago', 'chore:a:minutes': '-5' }));
  assert.deepEqual([one.running, one.on, one.minutes], [null, TODAY, null]);
});

test("Irene's: something waits, one comes back, and enough is done for a count", () => {
  for (const today of ['2026-12-25', '2027-01-01', '2028-02-29']) {
    const mine = sampleChores(today);
    const all = read(mine, sampleReminders(today), today);
    assert.equal(openChores(all, today)[0].text, 'Sew two buttons on the blue coat');
    assert.deepEqual(laterChores(all, today).map(({ back }) => back), [addDays(today, 5)]);
    assert.deepEqual(underAnHour(all), { yes: 10, all: 12 });
    assert.equal(choreThings(all, today).length, 2);
    assert.match(lastTime(all, openChores(all, today)[0], today) ?? 'none', /25 minutes|none/);
  }
});

test('kept after the help, it is no chore: no clock, no day to come back, nothing done, and never on Me', () => {
  const mine = put({}, 'a', [...adding('Not kill myself today', '2026-10-01'), RISKY]);
  for (const one of [mine, put(mine, 'a', [['running', String(NOW)]]), put(mine, 'a', [['back', '2027-01-20']]), put(mine, 'a', [['done', TODAY], ['minutes', '5']]), put(mine, 'a', [['gone', TODAY]])]) {
    const all = read(one);
    assert.deepEqual(heldChores(all).map(({ text }) => text), ['Not kill myself today']);
    assert.deepEqual([openChores(all, TODAY), laterChores(all, TODAY), doneChores(all), offList(all), choreThings(all, TODAY)], [[], [], [], [], []]);
    assert.deepEqual([runningChore(all), waitingLine(all, TODAY), underAnHour(all)], [null, null, null]);
  }
});

test('a chore I hid on Me stays on my list and is not offered there', () => {
  let mine = put({}, 'a', adding('Sew on the buttons', '2026-12-01'));
  const [thing] = choreThings(read(mine), TODAY);
  assert.ok(thing.hide);
  mine = withMine(mine, mineKey.part(thing.hide.kind, thing.hide.id, thing.hide.part), 'yes');
  assert.deepEqual(choreThings(read(mine), TODAY), []);
  assert.equal(openChores(read(mine), TODAY).length, 1);
  // the row for the page doesn't name it either, and names the next one
  assert.equal(waitingLine(read(mine), TODAY), 'One thing waits, since December 1');
  assert.equal(waitingLine(read(put(mine, 'b', adding('Water the plants', '2026-12-20'))), TODAY), 'Water the plants, and 1 more');
});

test('a reminder I hid on Me is still a reminder', () => {
  const [{ hide }] = choreThings(read({}, [COAT]), TODAY);
  assert.ok(hide?.with);
  const mine = put({}, hide.id, [...hide.with, [hide.part, 'yes']]);
  const [one] = read(mine, [COAT]);
  assert.deepEqual([one.reminder, one.hidden, sinceWords(one, TODAY)], [true, true, sinceWords(read({}, [COAT])[0], TODAY)]);
  assert.deepEqual(read(mine, []), [], 'ticked off on the phone, it is gone here too');
  // one that names someone who has died is not shown, hidden or not
  const lamp: WaitingReminder = { id: 'r2', title: 'Buy a lamp for Daniel', since: '2026-10-01' };
  const hidden = put({ [mineKey.personGone('Daniel')]: 'yes' }, 'r2', [['text', lamp.title], ['on', lamp.since], ['from', 'reminders'], ['hidden', 'yes']]);
  assert.deepEqual(read(hidden, [lamp]), []);
});
