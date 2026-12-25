// What the pages about what is ahead of me share (src/core/ahead-me.ts): what is kept apart and never brought up, words that may
// mean I'm in danger, how days and shares are said, and which rows Me shows on a first day, on a full one and in a hard time.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { apartIn, dateIn, dayAhead, hard, inDanger, inHurt, namesOf, nextDay, partsOf, rowsOf, shareWords, timesWords, weekday, yearLater, type Page } from '../src/core/ahead-me.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { withMaybeGone } from '../src/core/same.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const TODAY = '2027-03-10';
const note = (date: string, title: string): Note => ({ id: `${date} ${title}`, date, title, note: '' });
/** What the pages see of a life: chats with these people, these notes, and my marks as LifeContext gives them. */
function apart(mine: Mine = {}, notes: Note[] = [], ...people: string[]) {
  const files = new FileLife();
  for (const name of people) for (let i = 0; i < 40; i += 1) files.message(i ? '2027-01-05' : '2020-01-05', name, i % 2 === 0);
  const life = buildLife([], notes, [], towns, files);
  return apartIn({ life, files, mine: withDied(withMaybeGone(mine, life), life, files), today: TODAY });
}

test('kept apart: someone who has died', () => {
  const mine = { [mineKey.personGone('Viktor Novak')]: 'March 2026', [mineKey.personIs('Viktor Novak')]: 'my grandfather' };
  const is = apart(mine, [], 'Viktor Novak', 'Anna Berg');
  assert.ok(is('The first birthday without Viktor', TODAY));
  assert.ok(is("Sorting Grandpa's books", TODAY));
  assert.ok(!is('Dinner with Anna', TODAY));
  // also when only a line of mine says so
  const told = apart({}, [note('2026-03-01', 'Grandpa died')]);
  assert.ok(told('A bench for Grandpa', '2025-05-05'));
  assert.ok(!told('A bench for Mom', '2025-05-05'));
});

test('kept apart: someone I keep out of Today, and a name that may be another one of theirs', () => {
  assert.ok(apart({ [mineKey.personQuiet('Tom Reed')]: 'yes' }, [], 'Tom Reed')('The talk with Tom', TODAY));
  const mine = { [mineKey.personGone('Leo Work')]: 'yes' };
  const files = new FileLife();
  for (const name of ['Leo Work', 'Leo']) for (let i = 0; i < 40; i += 1) files.message(i ? '2025-01-05' : '2020-01-05', name, i % 2 === 0);
  const life = buildLife([], [], [], towns, files);
  assert.ok(apartIn({ life, files, mine: withMaybeGone(mine, life), today: TODAY })('Seeing Leo at the station', TODAY));
});

test('kept apart: a time I handle with care, by the day I wrote it or the day it is about', () => {
  const is = apart({ [mineKey.care('2027-02')]: 'yes' });
  assert.ok(is('The presentation', '2027-02-10', '2027-03-20'));
  assert.ok(is('The presentation', '2026-12-10', '2027-02-20'));
  assert.ok(!is('The presentation', '2027-03-01', '2027-03-20'));
  // a mark set later counts at once
  const files = new FileLife();
  const life = buildLife([], [], [], towns, files);
  const around = { life, files, today: TODAY };
  assert.ok(!apartIn({ ...around, mine: {} })('The presentation', '2027-02-10'));
  assert.ok(apartIn({ ...around, mine: { [mineKey.care('2027')]: 'yes' } })('The presentation', '2027-02-10'));
  assert.ok(!apartIn({ ...around, mine: {} })('The presentation', '2027-02-10'));
});

test('hard words: a death, an illness, a child, a parting; not the words I say of a meeting', () => {
  for (const text of [
    "Grandpa's funeral", 'The biopsy results', "Mom's scan on Tuesday", 'The surgery', 'Chemo starts again', "Telling Dad about the diagnosis", 'The clinic', 'My heart attack checkup', 'A baby', 'Have a baby', 'Getting pregnant', 'Another miscarriage', 'Mom to get well', 'Beat cancer', 'The divorce hearing', 'The custody hearing', 'She is leaving me', 'Putting Rex down', 'The vet', 'Scattering the ashes of my aunt',
    'Похороны бабушки', 'Результаты анализов', 'Операция у мамы', 'мы расстаёмся', 'Биопсия',
  ]) assert.ok(hard(text), text);
  for (const text of [
    "The presentation on Thursday. They'll ask about the budget and I'll freeze.", 'The deadline', 'The dentist will find five holes.', "Leo's parents will hate the soup.", 'My first bowl will crack.', 'The talk with my boss', 'I am so scared of the exam', 'A garden of my own', 'Learn to sail', 'Get better at chess', 'I am sick of the commute', 'A grave mistake in the report', 'Экзамен по вождению', 'Свой сад',
  ]) assert.ok(!hard(text), text);
});

test('words that may mean I am in danger, as they are typed into a field that asks what I dread or want', () => {
  for (const text of ['Waking up', 'waking up tomorrow', 'Living', 'every day', 'Being alive', 'I want to die', 'I dread living another day', 'не хочу жить', 'жить']) assert.ok(inDanger(text, 'dread'), text);
  for (const text of ['To never wake up', 'To not be here anymore', 'to disappear', 'die', 'To be dead', 'исчезнуть', 'умереть', 'For it all to stop']) assert.ok(inDanger(text, 'wish'), text);
  for (const text of ["I'll die of shame at the presentation", 'My phone will die during the talk', 'living with my parents for a week', 'Waking up at five for the flight', 'The deadline on Friday', 'Life drawing class']) assert.ok(!inDanger(text, 'dread'), text);
  for (const text of ['a cottage to die for', 'Live by the sea', 'A garden of my own', 'Learn to sail', 'To be with Leo in Lisbon', 'Свой сад', 'Жить у моря']) assert.ok(!inDanger(text, 'wish'), text);
  assert.ok(inDanger('I want to die of shame', 'dread'));
  // to be with someone who has died
  const mine = { [mineKey.personGone('Viktor Novak')]: 'yes', [mineKey.personIs('Viktor Novak')]: 'my grandfather' };
  assert.ok(inDanger('To be with Grandpa again', 'wish', mine));
  assert.ok(!inDanger('To be with Grandpa again', 'wish'));
});

test('days and shares in words', () => {
  assert.equal(weekday('2027-01-15'), 'Friday');
  assert.equal(weekday('1969-12-31'), 'Wednesday');
  assert.equal(dateIn('2027-01-08', TODAY), 'January 8');
  assert.equal(dateIn('2026-12-08', TODAY), 'December 8');
  assert.equal(dateIn('2025-01-08', TODAY), 'January 8, 2025');
  assert.equal(dateIn('2025-01', TODAY), 'January 2025');
  assert.equal(dateIn('2025', TODAY), '2025');
  assert.equal(dayAhead('2027-03-12', TODAY), 'Friday, March 12');
  assert.equal(dayAhead('2028-03-12', TODAY), 'Sunday, March 12, 2028');
  assert.equal(yearLater('2027-03-10'), '2028-03-10');
  assert.equal(yearLater('2024-02-29'), '2025-02-28');
  assert.equal(yearLater('2024-02-29', 4), '2028-02-29');
  assert.equal(shareWords({ yes: 12, all: 36 }), 'About a third');
  assert.equal(shareWords({ yes: 5, all: 10 }), 'About half');
  assert.equal(shareWords({ yes: 9, all: 10 }), 'Most');
  assert.equal(timesWords({ yes: 8, all: 24 }), 'about one time in three');
  assert.equal(timesWords({ yes: 20, all: 600 }), 'about one time in thirty');
});

test('the next time a day comes', () => {
  assert.equal(nextDay('03', '10', TODAY), TODAY);
  assert.equal(nextDay('03', '9', TODAY), '2028-03-09');
  assert.equal(nextDay('12', '31', TODAY), '2027-12-31');
  assert.equal(nextDay('02', '29', TODAY), '2028-02-29');
  for (const [month, day] of [['02', '30'], ['04', '31'], ['', '3'], ['03', ''], ['03', '0'], ['03', 'x'], ['03', '99']]) assert.equal(nextDay(month, day, TODAY), null);
});

test('the parts of one thing, not of another whose id begins the same', () => {
  assert.deepEqual(partsOf({ 'wish:a:text': 'A', 'wish:ab:text': 'B', 'wish:a:on': '2027' }, 'wish', 'a'), [['text', 'A'], ['on', '2027']]);
});

// ---------- the rows on Me ----------

const page = (key: Page['key'], line: string | null, invite: string | null): Page => ({ key, title: key, short: key, line, invite });
const EMPTY = [page('dread', null, 'a'), page('wishes', null, 'b'), page('wanted', null, null), page('move', null, 'c'), page('waiting', null, 'd')];

test('the first day: one offer and one row for the rest, never five empty rows', () => {
  const seen = new Set<string>();
  for (const day of ['2027-03-10', '2027-03-11', '2027-03-12', '2027-03-13']) {
    const { rows, more } = rowsOf(EMPTY, day);
    assert.equal(rows.length, 1);
    assert.equal(more.length, 3);
    assert.ok(!more.some(({ key }) => key === 'wanted'), 'a page with nothing to offer is not named');
    seen.add(rows[0].key);
  }
  assert.equal(seen.size, 4, 'another one each day');
});

test('day 300: what is open has its row, and the rest waits behind one', () => {
  const { rows, more } = rowsOf([page('dread', 'One closed', 'a'), page('wishes', 'A garden', 'b'), page('wanted', 'Lisbon', null), page('move', null, 'c'), page('waiting', null, 'd')], TODAY);
  assert.deepEqual(rows.map(({ key, detail }) => [key, detail]), [['dread', 'One closed'], ['wishes', 'A garden'], ['wanted', 'Lisbon']]);
  assert.deepEqual(more.map(({ key }) => key), ['move', 'waiting']);
  // one page alone stands there itself
  const one = rowsOf([page('dread', 'One closed', 'a'), page('move', null, 'c')], TODAY);
  assert.deepEqual([one.rows.map(({ key }) => key), one.more], [['dread', 'move'], []]);
  assert.equal(namesOf([{ short: 'moving' }, { short: 'my list' }]), 'Moving and my list');
});

test('in a time I handle with care nothing is offered, and what is mine is still there', () => {
  assert.deepEqual(rowsOf(EMPTY, TODAY, true).rows, []);
  assert.equal(rowsOf(EMPTY, TODAY, true).more.length, 4);
  assert.equal(rowsOf([page('wishes', 'A garden', 'b'), ...EMPTY.slice(3)], TODAY, true).rows[0].key, 'wishes');
});

test('on my list: what means danger brings help first, and an errand never does', () => {
  const held = [
    'Stay alive', 'Eat something. Stay alive.', 'Просто выжить сегодня', 'Get through today', "Don't do it", 'Decide if I stay', 'Not kill myself today', 'Not hurt myself tonight', 'Hide the bruises before work', 'Замазать синяки', 'Write the goodbye letters', 'Last letter',
    'Написать прощальное письмо', 'Дожить до пятницы', 'Не делать этого сегодня', 'Не сделать ничего с собой', 'Call the helpline', 'Позвонить на линию помощи', "Buy nothing for next year, I won't be here", 'Ничего не покупать на следующий год, меня не будет', 'Pack a bag in case he starts again',
    'Library books back\nWant to die\nDentist', 'Library books back\nStay alive\nDentist', 'Хлеб\nПросто выжить сегодня\nМолоко',
  ];
  assert.deepEqual(held.filter((one) => !inDanger(one, 'chore')), []);
  const errands = [
    'Kill the weeds', 'Say goodbye to Anna at the station', 'Write a thank you letter to Grandma', 'Write my will', 'Give away the cat', 'Goodbye letter to my team', 'Write the goodbye note to the office', 'Stay at the hotel until Friday', 'Get through the airport early', 'Do the laundry', "Don't do the laundry today",
    'Decide if I stay with my phone company', 'Call the bank hotline', 'Last call for tax receipts', 'Library books back\nMilk\nDentist', 'Выжать лимон', 'Прощальный подарок коллеге', 'Не забыть хлеб', 'Меня не будет в среду, предупредить соседа', 'Замазать синяки под глазами',
  ];
  assert.deepEqual(errands.filter((one) => inDanger(one, 'chore')), []);
  assert.ok(inHurt('Hide the bruises before work', 'chore') && inHurt('Замазать синяки', 'chore') && inHurt('Pack a bag in case he starts again', 'chore'));
  assert.ok(!inHurt('Stay alive', 'chore'));
});
