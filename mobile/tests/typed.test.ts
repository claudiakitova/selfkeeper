// What I typed, as a file of my own (core/typed.ts): a page any browser opens, and the same words back on another phone.
// Everyone here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Home, Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { ownRecords } from '../src/core/mywords.ts';
import { askLife } from '../src/core/questions.ts';
import { lastSaved } from '../src/core/theapp.ts';
import { savedLine, typedFile, typedFrom, typedLine, typedName, typedPrint, withTyped, type Typed } from '../src/core/typed.ts';

const TODAY = '2026-12-24';
const ODD = 'Tea & "cake" </script><script>alert(1)</script> <!-- <b>, 5 < 7\nкофе ☕\u2028 end \\u003c';
const note = (id: string, date: string, title: string, words = ''): Note => ({ id, date, title, note: words });
const home = (id: string, place: string, from: string, until = ''): Home => ({ id, place, from, until });
const mine: Mine = {
  [mineKey.about('matters')]: 'I like rain & quiet.',
  [mineKey.day('2026-12-20')]: ODD,
  [mineKey.personIs('Grandpa')]: 'my grandfather',
  [mineKey.personGone('Grandpa')]: 'March 2024',
  [mineKey.personPhone('June Hart')]: '+1 503 555 0143',
  [mineKey.personQuiet('Leo Hart')]: 'yes',
  [mineKey.self('a1')]: 'Go outside first.',
  [mineKey.answer('grew-up')]: 'Portland',
  [mineKey.chapterName('2019-05')]: 'The boat years',
  [mineKey.care('2024-03')]: 'yes',
  [mineKey.care('2020')]: 'The year of the move.',
};
const typed: Typed = {
  mine,
  notes: [note('n2', '2026-05-01', 'Second', 'Later'), note('n1', '2019-07-14', 'Regatta', ODD), { ...note('n3', '2020-01-01', 'Gone'), instead: '2020-01-01\nGone\n', removed: true }],
  homes: [home('h1', 'Astoria', '2015-06', '2019-05'), home('h2', 'Portland', '2019-05')],
  name: 'Irene Brooks',
};
const file = (from: Typed = typed) => typedFile(from, ownRecords(from.mine, askLife(null), () => undefined, TODAY), from.name ?? null, TODAY);

test('what I typed comes back from its file to the letter', () => {
  assert.deepEqual(typedFrom(file()), typed);
  assert.equal(typedName(TODAY), 'what-i-typed-2026-12-24.html');
  // a plan one of the pages wrote, with words of mine in it (planned.ts)
  const plan: Note = { ...note('place-Lisbon', '2027-05-14', 'A trip to Lisbon', 'The small hotel by the river'), own: true };
  assert.deepEqual(typedFrom(file({ mine: {}, notes: [plan], homes: [] }))?.notes, [plan]);
  // also when an editor or a mail program changed the ends of its lines, or put a mark in front
  assert.deepEqual(typedFrom(`\uFEFF${file().replace(/\n/g, '\r\n')}`), typed);
});

test('the page reads by itself, and nothing I wrote can break it', () => {
  const page = file();
  // one script, the data one, and nothing of mine as a tag
  assert.equal(page.match(/<script/g)?.length, 1);
  assert.equal(page.match(/<\/script>/g)?.length, 1);
  assert.ok(!/<b>|<!--/.test(page));
  const shown = page.slice(0, page.indexOf('<script'));
  for (const words of ['Irene Brooks, saved on Dec 24, 2026.', 'I like rain &amp; quiet.', 'Tea &amp; &quot;cake&quot; &lt;/script&gt;', 'Jul 14, 2019', 'Regatta', 'my grandfather', 'June Hart, phone', '+1 503 555 0143', 'Go outside first.', 'Where did I grow up? Portland', 'Jun 2015 to May 2019', 'Astoria', 'since May 2019', 'Portland', 'The boat years', 'The year of the move.'])
    assert.ok(shown.includes(words), words);
  // the older note first; the one I removed doesn't show, and a mark that says nothing by itself doesn't either
  assert.ok(shown.indexOf('Regatta') < shown.indexOf('Second'));
  assert.ok(!shown.includes('Gone') && !shown.includes('Leo Hart') && !/>yes</.test(shown));
});

test('how much there is, in words', () => {
  assert.equal(typedLine(typed), '2 notes, 2 homes and 11 other lines and marks');
  assert.equal(typedLine({ mine: { 'day:2026-12-20': 'Rain' }, notes: [], homes: [] }), '1 line or mark');
  assert.equal(typedLine({ mine: {}, notes: [note('a', '2020', 'A')], homes: [] }), '1 note');
  assert.equal(typedLine({ mine: { 'day:2026-12-20': ' ' }, notes: [], homes: [] }), null);
  assert.ok(file({ mine: {}, notes: [], homes: [] }).includes('Nothing yet.'));
});

test('another file is never taken for this one', () => {
  for (const text of ['', '<html><body>Messenger</body></html>', '{"mine":{}}', file().replace('"selfkeeper":"what-i-typed"', '"selfkeeper":"x"'), file().replace('{"selfkeeper"', '{selfkeeper'), file().slice(0, -60)])
    assert.equal(typedFrom(text), null);
});

test('only what has the right shape comes in', () => {
  const odd = { selfkeeper: 'what-i-typed', name: 7, mine: { 'day:2026-12-20': 5, 'self:a': ' ', plain: 'x', 'self:b': 'Yes', constructor: 'x' }, notes: [null, 3, { id: 'a' }, { id: 'b', date: 'May', title: 'x' }, { id: 'c', date: '2020-05', title: 'Kept', note: 9, removed: 'no' }], homes: { place: 'x' } };
  const text = file().replace(/(id="what-i-typed">).*(<\/script>)/s, (_, a: string, b: string) => `${a}${JSON.stringify(odd)}${b}`);
  assert.deepEqual(typedFrom(text), { mine: { 'self:b': 'Yes' }, notes: [note('c', '2020-05', 'Kept')], homes: [], name: '' });
});

test('on another phone what I typed there stays, and the rest comes in beside it', () => {
  const here: Typed = { mine: { [mineKey.day('2026-12-20')]: 'Another line', [mineKey.self('zz')]: 'New here' }, notes: [note('n1', '2019-07-14', 'Regatta', 'Changed here'), note('x', '2026-12-01', 'New here')], homes: [home('other', 'Portland', '2019-05')], name: '' };
  const { typed: both, line } = withTyped(here, typed);
  assert.equal(both.mine[mineKey.day('2026-12-20')], 'Another line');
  assert.equal(both.mine[mineKey.self('zz')], 'New here');
  assert.equal(both.mine[mineKey.personGone('Grandpa')], 'March 2024');
  assert.deepEqual(both.notes.map((one) => one.id), ['n1', 'x', 'n2', 'n3']);
  assert.equal(both.notes[0].note, 'Changed here');
  assert.deepEqual(both.homes.map((one) => one.id), ['other', 'h1']);
  assert.equal(both.name, 'Irene Brooks');
  assert.equal(line, "What I typed is back: my name, 1 note, 1 home and 10 other lines and marks. 2 lines in it are different here, and what's here stays.");
  // the same file once more brings nothing twice
  const again = withTyped(both, typed);
  assert.deepEqual(again.typed, both);
  assert.equal(again.line, "Nothing in this file is new here. 2 lines in it are different here, and what's here stays.");
  assert.equal(withTyped(typed, typed).line, 'Everything in this file is here already.');
  // and onto an empty phone all of it
  assert.deepEqual(withTyped({ mine: {}, notes: [], homes: [], name: '' }, typed).typed, typed);
});

test('it says when I last saved the file, and whether anything is new since', () => {
  assert.equal(savedLine(null, { mine: {}, notes: [], homes: [] }), null);
  assert.equal(savedLine(null, typed), 'Not saved as a file on this phone yet.');
  const saved = { on: '2026-12-20', print: typedPrint(typed) };
  assert.equal(savedLine(saved, typed), 'Last saved on Dec 20, 2026. Nothing is new since then.');
  // the same words kept in another order are the same file
  const turned = { ...typed, mine: Object.fromEntries(Object.entries(typed.mine).reverse()), notes: [...typed.notes].reverse() };
  assert.equal(typedPrint(turned), saved.print);
  for (const later of [{ ...typed, mine: { ...typed.mine, [mineKey.self('b2')]: 'Call June.' } }, { ...typed, notes: typed.notes.slice(1) }, { ...typed, homes: [] }]) {
    assert.equal(savedLine(saved, later), 'Last saved on Dec 20, 2026. Something is new since then.');
  }
});

test('Ask knows when I last saved the file', () => {
  const said = (question: string, on: string | null = '2026-12-20', fresh = true) => lastSaved(question, () => ({ on, fresh }))?.say ?? null;
  for (const question of ['When did I last save my file?', 'when did i last back up', 'When was my last backup?', 'Did I save what I typed?', 'Have I backed up my notes?', 'When did I last save everything?', 'Is my file saved?', 'When did I back it up last?']) {
    assert.equal(said(question), 'I last saved what I typed as a file on Dec 20, 2026. Something is new since then.', question);
  }
  assert.equal(said('When was my last backup?', '2026-12-20', false), 'I last saved what I typed as a file on Dec 20, 2026. Nothing is new since then.');
  assert.equal(said('Have I saved my file yet?', null), "I haven't saved what I typed as a file on this phone yet.");
  for (const question of ['Когда я последний раз сохраняла файл?', 'Когда была последняя копия?', 'Я сохранила файл?', 'Когда я сохраняла всё последний раз?']) assert.match(said(question) ?? '', /^Файл с тем, что записано здесь, в последний раз сохран[её]н 20 декабря 2026 года\. С тех пор появилось новое\.$/, question);
  assert.match(said('Когда последняя копия?', null) ?? '', /не сохраняли/);
  // about my life, or how to do it
  for (const question of ['Did Anna save my life?', 'How do I save my file?', 'When did I last see Leo?', 'When did I save money?', 'Did I save the cat?']) assert.equal(said(question), null, question);
});

test('an older file never undoes what I changed since: a wish I picked up again stays, and what is only in the file comes in', () => {
  const wish = (id: string, part: string) => mineKey.part('wish', id, part);
  const old: Mine = { [wish('a', 'text')]: 'See the sea', [wish('a', 'gone')]: '2026-12-01', [mineKey.part('chore', 'c', 'text')]: 'Fix the gate', [mineKey.part('chore', 'c', 'done')]: '2026-12-02', [wish('b', 'text')]: 'Learn to swim', [wish('b', 'step')]: 'Ask at the pool' };
  const now: Mine = { [wish('a', 'text')]: 'See the sea', [mineKey.part('chore', 'c', 'text')]: 'Fix the gate' };
  const { typed, line } = withTyped({ mine: now, notes: [], homes: [], name: '' }, { mine: old, notes: [], homes: [], name: '' });
  assert.deepEqual(typed.mine, { ...now, [wish('b', 'text')]: 'Learn to swim', [wish('b', 'step')]: 'Ask at the pool' });
  assert.match(line, /2 lines in it are different here, and what's here stays\.$/);
});
