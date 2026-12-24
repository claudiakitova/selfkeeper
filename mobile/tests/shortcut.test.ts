// What the Shortcuts app hands over (core/shortcut.ts): messages and notes, each once, beside what my downloads have.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FileLife } from '../src/core/readers.ts';
import { isNote, noteIn } from '../src/core/shared.ts';
import { handed, handedChats, handedTime, handedTogether, handedWith, NOTHING_HANDED, withShortcuts, type Handed } from '../src/core/shortcut.ts';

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

test('one person under two names, over the chat and beside the words, is one person', () => {
  const people = [['Anna Berg', '+1 (917) 555-0101'], ['Leo Hart', '+1 (917) 555-0102'], ['Sofia Lind', '+1 (917) 555-0103']];
  const ways: Record<string, [chat: (name: string, number: string) => string, from: (name: string, number: string) => string]> = {
    'the same': [(name) => name, (name) => name],
    'the first name over the chat': [(name) => name.split(' ')[0], (name) => name],
    'the first name beside the words': [(name) => name, (name) => name.split(' ')[0]],
    'the number beside the words': [(name) => name, (_, number) => number],
    'marks nobody sees': [(name) => `\u2068${name}\u2069`, (name) => name],
    'a pet name over the chat': [(name) => ({ A: 'Bunny', L: 'Bro', S: 'Boss' })[name[0]]!, (name) => name],
  };
  for (const [how, [chat, from]] of Object.entries(ways)) {
    for (const my of ['', 'Irene Brooks', '+1 (917) 555-0100', 'Me']) {
      const all = people.flatMap(([name, number], i) => Array.from({ length: 6 }, (_, k): Handed => [at('2026-12-20', `1${i}:0${k}`), chat(name, number), k % 2 ? my : from(name, number), `${name} ${k}`]));
      const chats = handedChats(all, new Set());
      const said = `${how}, mine as "${my}"`;
      assert.deepEqual(chats.map(({ group }) => group), [false, false, false], said);
      assert.deepEqual(chats.map(({ rows }) => rows.map(({ mine }) => mine)), people.map(() => [false, true, false, true, false, true]), said);
      // the fuller name of the two, which my other apps know
      assert.deepEqual(chats.map(({ name }) => name), people.map(([name]) => name), said);
    }
  }
});

test('a group stays one when only one of them wrote, and a friend is never taken for me', () => {
  const day = '2026-12-20';
  const groups = (all: Handed[]) => Object.fromEntries(handedChats(all, new Set()).map(({ name, group }) => [name, group]));
  const anna: Handed[] = [[at(day, '10:00'), 'Anna Berg', 'Anna Berg', 'Lunch?'], [at(day, '10:01'), 'Anna Berg', '', 'Yes']];
  assert.deepEqual(groups([...anna, [at(day, '11:00'), 'Choir', 'Anna Berg', 'Tonight at 7']]), { 'Anna Berg': false, Choir: true }, 'she has a chat of her own');
  assert.deepEqual(groups([...anna, [at(day, '11:00'), 'Anna, Leo & Mom', '', 'Hi all']]), { 'Anna Berg': false, 'Anna, Leo & Mom': true });
  assert.deepEqual(groups([...anna, [at(day, '11:00'), 'Anna and 2 others', 'Anna Berg', 'Hi']]), { 'Anna Berg': false, 'Anna and 2 others': true });
  assert.deepEqual(groups([...anna, [at(day, '11:00'), 'Smith & Sons', 'Smith & Sons', 'Ready']]), { 'Anna Berg': false, 'Smith & Sons': false });
  assert.deepEqual(groups([...anna, [at(day, '11:00'), 'Book club', 'Karl Stone', 'Moved to Friday']]), { 'Anna Berg': false, 'Book club': true }, 'this phone calls a person the same in both places');
  // five from each side and nobody else's: a pet name, whatever the others are called
  const talk = Array.from({ length: 10 }, (_, k): Handed => [at(day, `12:0${k}`), 'Bunny', k % 2 ? '' : 'Olga Reed', `Words ${k}`]);
  assert.deepEqual(groups([...anna, ...talk]), { 'Anna Berg': false, 'Olga Reed': false });
  // my words come without a name here, so the second one in a group is not me
  const band: Handed[] = [[at(day, '13:00'), 'Leo’s band', 'Leo', 'Tonight?'], [at(day, '13:01'), 'Leo’s band', 'Sofia Lind', 'I can'], [at(day, '13:02'), 'Leo’s band', '', 'Me too'], [at(day, '14:00'), 'Sofia Lind', 'Sofia Lind', 'Did you see?']];
  const rows = handedChats(band, new Set());
  assert.deepEqual(rows.map(({ name, group, rows }) => [name, group, rows.map(({ mine }) => mine)]), [['Leo’s band', true, [false, false, true]], ['Sofia Lind', false, [false]]]);
});

test('a heart on a message is no message', () => {
  const day = '2026-12-20';
  const all: Handed[] = [
    [at(day, '10:00'), 'Anna Berg', 'Anna Berg', 'See you at 7'], [at(day, '10:01'), 'Anna Berg', '', 'Loved “See you at 7”'],
    [at(day, '10:02'), 'Anna Berg', 'Anna Berg', 'Reacted 😂 to “Bring the cat\nand the dog”'], [at(day, '10:03'), 'Anna Berg', '', 'Removed a heart from “See you at 7”'],
    [at(day, '10:04'), 'Anna Berg', '', 'Liked the soup a lot, thank you'], [at(day, '10:05'), 'Anna Berg', '', 'Loved it'],
  ];
  assert.deepEqual(handedChats(all, new Set())[0].rows.map(({ text }) => text), ['See you at 7', 'Liked the soup a lot, thank you', 'Loved it']);
});

test('numbers and addresses, however they are written, are no names', () => {
  const day = '2026-12-20';
  const all: Handed[] = [
    [at(day, '10:00'), '\u202a+1\u00a0(202)\u00a0555\u20110143\u202c', '', 'Your parcel is here'],
    [at(day, '10:01'), 'someone@example.com', 'someone@example.com', 'A prize'],
    [at(day, '10:02'), 'Choir', '+1 (202) 555-0144', 'Tonight'],
    [at(day, '10:03'), 'Choir', 'Anna Berg', 'At 7'],
  ];
  const life = withShortcuts(new FileLife(), { messages: all, notes: [] });
  assert.deepEqual([...life.people.keys()], ['an unknown number', 'an unknown address', 'Choir (group)']);
  assert.deepEqual(handedWith(all, new Set()), { people: 0, groups: 1, numbers: 2 });
});

test('a number I saved since, and a chat that was renamed, go by their new names from the first message on', () => {
  const row = (day: string, chat: string, from: string, text: string): Handed => [at(day), chat, from, text];
  const had = { messages: [
    row('2026-11-02', '+1 (202) 555-0143', '+1 (202) 555-0143', 'It is Nora from the choir'), row('2026-12-20', '+1 (202) 555-0143', '+1 (202) 555-0143', 'Tonight at 7'),
    row('2026-11-05', 'Choir', 'Anna Berg', 'Hello all'), row('2026-12-20', 'Choir', 'Anna Berg', 'Snow!'),
    row('2026-12-19', 'Leo Hart', 'Leo Hart', 'Hey'), row('2026-12-20', 'Leo Hart', 'Leo Hart', 'Still there?'),
  ].sort((a, b) => a[0] - b[0]), notes: [] };
  const came = { messages: [row('2026-12-19', 'Leo Hart', 'Leo Hart', 'Hey'), row('2026-12-20', 'Nora Falk', 'Nora Falk', 'Tonight at 7'), row('2026-12-20', 'Winter choir', 'Anna Berg', 'Snow!')], notes: [] };
  const both = handedTogether(had, came);
  assert.deepEqual(both.messages.map(([, chat, from, text]) => [chat, from, text]), [
    ['Nora Falk', 'Nora Falk', 'It is Nora from the choir'], ['Winter choir', 'Anna Berg', 'Hello all'], ['Leo Hart', 'Leo Hart', 'Hey'],
    ['Nora Falk', 'Nora Falk', 'Tonight at 7'], ['Winter choir', 'Anna Berg', 'Snow!'], ['Leo Hart', 'Leo Hart', 'Still there?'],
  ]);
  assert.equal(handedTogether(both, came), both, 'and nothing changes when they come once more');
  // the same words at the same second in two chats, with the first one still there: nothing was renamed
  const wish = { messages: [row('2026-12-20', 'Leo Hart', '', 'Merry Christmas'), row('2026-12-20', 'Anna Berg', '', 'Merry Christmas')], notes: [] };
  assert.equal(handedTogether(wish, { messages: [...wish.messages], notes: [] }), wish);
  // kept with the marks a phone puts around names, and come again without them
  const marked = { messages: [row('2026-12-20', '\u2068Leo Hart\u2069', '\u2068Leo Hart\u2069', 'Hey')], notes: [] };
  assert.equal(handedTogether(marked, { messages: [row('2026-12-20', 'Leo Hart', 'Leo Hart', 'Hey')], notes: [] }), marked);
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
