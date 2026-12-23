// What the Shortcuts app hands over (core/shortcut.ts): messages and notes, each once, beside what my downloads have.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FileLife } from '../src/core/readers.ts';
import { isNote, noteIn } from '../src/core/shared.ts';
import { handed, handedChats, handedTime, handedTogether, NOTHING_HANDED, withShortcuts, type Handed } from '../src/core/shortcut.ts';

const at = (day: string, time = '12:00') => new Date(`${day}T${time}:00`).getTime();
const NOW = at('2026-12-23', '18:00');
const line = (date: unknown, chat: string, from: string, text: string) => JSON.stringify({ date, chat, from, text });

test('a time in any way Shortcuts writes it', () => {
  const noon = at('2026-12-20');
  const [unix, apple] = [noon / 1000, (noon - Date.UTC(2001, 0, 1)) / 1000];
  for (const said of [unix, String(unix), `${unix}.25`, `${unix},25`, unix.toLocaleString('en-US'), unix.toLocaleString('de-DE'), apple, String(apple), apple.toLocaleString('en-US'), new Date(noon).toISOString(), 'Dec 20, 2026 at 12:00\u202fPM']) {
    assert.equal(handedTime(said, NOW), noon, String(said));
  }
  for (const said of [null, '', 'yesterday', 12, '2026-13-40', at('2027-01-20') / 1000, {}]) assert.equal(handedTime(said, NOW), null, JSON.stringify(said));
});

test('a date in words, and a day alone, without the help of Date.parse', () => {
  // the app's engine reads a date only when it is like 2026-12-20T09:15 or starts with a weekday, and the one here reads more
  const parse = Date.parse;
  Date.parse = (said) => (/^(\d{4}-\d{2}-\d{2}T|(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b)/.test(said) ? parse(said) : Number.NaN);
  try {
    const morning = at('2026-12-20', '09:15');
    for (const said of ['Dec 20, 2026 at 9:15 AM', 'Dec 20, 2026 at 9:15\u202fAM', 'December 20, 2026 at 9:15 AM', 'Sunday, December 20, 2026 at 9:15 AM', '20 Dec 2026 at 09:15', '2026-12-20T09:15:00', new Date(morning).toISOString()]) {
      assert.equal(handedTime(said, NOW), morning, said);
    }
    assert.equal(handedTime('Dec 20, 2026 at 12:05 AM', NOW), at('2026-12-20', '00:05'));
    assert.equal(handedTime('Dec 20, 2026 at 9:15 PM', NOW), at('2026-12-20', '21:15'));
    for (const said of ['2026-12-20', 'Dec 20, 2026']) assert.equal(handedTime(said, NOW), at('2026-12-20', '00:00'), said);
    for (const said of ['Feb 30, 2026', '2026-02-30', 'Abc 20, 2026', '20 2026']) assert.equal(handedTime(said, NOW), null, said);
    // a note with only its date is no note
    assert.deepEqual(handed('{"date":"2026-12-20T09:15:00-05:00"}', NOW), NOTHING_HANDED);
  } finally {
    Date.parse = parse;
  }
});

test('one dictionary a line, or one after another; what is broken is left out', () => {
  const text = [
    line(at('2026-12-20') / 1000, 'Anna Berg', 'Anna Berg', 'Two lines\nand a "}" in quotes'),
    line(at('2026-12-20', '12:01') / 1000, 'Anna Berg', '', 'Yes'),
    '{"date": "2026-12-20T1',
  ].join('');
  assert.deepEqual(handed(text, NOW).messages, [[at('2026-12-20'), 'Anna Berg', 'Anna Berg', 'Two lines\nand a "}" in quotes'], [at('2026-12-20', '12:01'), 'Anna Berg', '', 'Yes']]);
  assert.deepEqual(handed('Hello. Not a dictionary {at all}', NOW), NOTHING_HANDED);
});

test('a note has its first line as its title, once', () => {
  const said = [
    { date: at('2024-05-04') / 1000, title: 'Balcony', note: 'Balcony\n\nTomatoes, basil.' },
    { date: at('2024-05-05') / 1000, title: '', note: 'Only this\nand that' },
    { date: at('2024-05-06') / 1000, title: '', note: '' },
  ].map((one) => JSON.stringify(one)).join('\n');
  assert.deepEqual(handed(said, NOW).notes, [['2024-05-04', 'Balcony', 'Tomatoes, basil.'], ['2024-05-05', 'Only this', 'and that']]);
});

test('read again, each message counts once, and a note is as it is now', () => {
  const first = handed([line(at('2026-12-20') / 1000, 'Leo', 'Leo', 'Hi'), JSON.stringify({ date: at('2024-05-04') / 1000, title: 'Balcony', note: 'Tomatoes' })].join('\n'), NOW);
  assert.equal(handedTogether(first, first), first, 'nothing new');
  const second = handed([line(at('2026-12-20') / 1000, 'Leo', 'Leo', 'Hi'), line(at('2026-12-19') / 1000, 'Leo', '', 'Hey'), JSON.stringify({ date: at('2024-05-04') / 1000, title: 'Balcony', note: 'Tomatoes and basil' })].join('\n'), NOW);
  const both = handedTogether(first, second);
  assert.deepEqual(both.messages.map((one) => one[3]), ['Hey', 'Hi']);
  assert.deepEqual(both.notes, [['2024-05-04', 'Balcony', 'Tomatoes and basil']]);
});

test('who is me, who is a group, and who has no name', () => {
  const day = '2026-12-20';
  const all: Handed[] = [
    [at(day, '10:00'), 'Anna Berg', 'Anna Berg', 'Lunch?'],
    [at(day, '10:01'), 'Anna Berg', 'Irene Brooks', 'Yes'],
    [at(day, '10:02'), 'Choir', 'Anna Berg', 'Tonight at 7'],
    [at(day, '10:03'), 'Choir', 'Irene Brooks', 'I come'],
    [at(day, '10:04'), 'Leo Hart', '', 'On my way'],
    [at(day, '10:05'), '+1 (202) 555-0143', '', 'Your parcel is here'],
    [at(day, '10:06'), '72975', '', 'Code 1234'],
  ];
  const chats = handedChats(all, new Set());
  const said = Object.fromEntries(chats.map(({ name, group, rows }) => [name, [group, rows.map(({ mine }) => mine)]]));
  assert.deepEqual(said, {
    'Anna Berg': [false, [false, true]],
    Choir: [true, [false, true]], // the name I have in Anna's chat is mine here too
    'Leo Hart': [false, [true]],
    '+1 (202) 555-0143': [false, [false]],
    '72975': [false, [false]],
  });

  const files = new FileLife();
  const life = withShortcuts(files, { messages: all, notes: [['2024-05-04', 'Balcony', 'Tomatoes']] });
  assert.equal(files.people.size, 0, 'what was read from my downloads is never touched');
  assert.deepEqual([...life.people].map(([name, card]) => [name, card.messages, card.mine]), [['Anna Berg', 2, 1], ['Choir (group)', 2, 1], ['Leo Hart', 1, 1], ['an unknown number', 2, 0]]);
  assert.deepEqual(life.replies, [[day, 'Anna Berg', 'Lunch?', 'Yes']]);
  assert.equal(life.read.get('text messages'), 7);
  assert.equal(life.held.get('text messages')!.last, day);
  assert.deepEqual(life.notes.get('2024-05'), [['2024-05-04', 'Balcony', 'Tomatoes']]);
  assert.equal(withShortcuts(files, NOTHING_HANDED), files);
});

test('what my computer had of my messages already is not counted again', () => {
  const files = new FileLife();
  files.message('2026-12-20', 'Anna Berg', false);
  files.hold('text messages', '2026-12-20', ['Anna Berg']);
  files.notes.set('2024-05', [['2024-05-04', 'balcony', 'Mine']]);
  const life = withShortcuts(files, { messages: [[at('2026-12-19'), 'Anna Berg', 'Anna Berg', 'Old'], [at('2026-12-21'), 'Anna Berg', 'Anna Berg', 'New']], notes: [['2024-05-04', 'Balcony', 'Tomatoes']] });
  assert.equal(life.people.get('Anna Berg')!.messages, 2);
  assert.equal(life.held.get('text messages')!.last, '2026-12-21');
  assert.equal(files.held.get('text messages')!.last, '2026-12-20');
  assert.deepEqual(life.notes.get('2024-05'), [['2024-05-04', 'balcony', 'Mine']]);
});

test('a note exported from Notes', () => {
  assert.equal(isNote({ uri: '', name: 'Balcony.md' }), true);
  assert.equal(isNote({ uri: '', name: 'Balcony.zip' }), false);
  assert.deepEqual(noteIn('\uFEFF# Balcony\r\n\r\nTomatoes\r\nBasil\r\n', 'Balcony.md'), { title: 'Balcony', text: 'Tomatoes\nBasil' });
  assert.deepEqual(noteIn('**Balcony**\nTomatoes', 'x.md'), { title: 'Balcony', text: 'Tomatoes' });
  assert.deepEqual(noteIn('', 'Balcony.md'), { title: 'Balcony', text: '' });
});
