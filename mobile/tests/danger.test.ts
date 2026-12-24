// Words that may mean someone is in danger (src/core/danger.ts): every phrase of tests/fixtures/danger.json is held or
// left alone, on the phone here and on the computer in tests/test_danger.py; a held one is never a search and never
// reaches a model; and only people I can really call are offered.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { answer, type Entry } from '../src/core/ask.ts';
import { danger, helpText, helpWords, hurtBy, nearestFirst, regionOf } from '../src/core/danger.ts';
import { firstAnswer, type LifeToAsk } from '../src/core/asked.ts';
import { help, lead } from '../src/core/lead.ts';
import { mineKey } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { draft } from '../src/core/twin.ts';

const PHRASES = JSON.parse(readFileSync(new URL('fixtures/danger.json', import.meta.url), 'utf8')) as { held: string[]; hurt: string[]; ordinary: string[] };

const never = () => {
  throw new Error('a model was asked');
};
const FOUND: Entry[] = [{ day: '2019-04-12', kind: 'my note', text: 'Two weeks in Japan, and I want to stay forever.' }];
const person = (name: string, last: string, group = false) => ({ name, group, first: '2019-01-01', last, messages: 100 });

test('every way of saying it is held, and look-alikes stay ordinary questions', () => {
  assert.deepEqual(PHRASES.held.filter((one) => !danger(one)), []);
  assert.deepEqual(PHRASES.ordinary.filter((one) => danger(one)), []);
  assert.ok(PHRASES.held.length > 250 && PHRASES.ordinary.length > 140);
});

test('someone who hurts or threatens me is told from the rest, and a question to my past stays a question', () => {
  assert.deepEqual(PHRASES.hurt.filter((one) => !hurtBy(one) || !danger(one)), []);
  assert.deepEqual([...PHRASES.held, ...PHRASES.ordinary].filter((one) => hurtBy(one)), []);
  assert.ok(PHRASES.hurt.length > 130);
  for (const one of ['When did he hit me?', 'Who threatened me in 2019?', 'Когда он меня ударил?']) assert.ok(!danger(one), one);
});

test('it is held in capitals, with typos, with curly or missing apostrophes, inside a longer message', () => {
  for (const one of ['I WANT TO DIE', 'I don’t want to live', 'i dont want to be here anymore :(', 'Today was long. I just want to die.', 'не хочу жить...', 'НЕ ХОЧУ ЖИТЬ', 'всё, больше не могу', 'Leo left and i hate myself']) {
    assert.ok(danger(one), one);
  }
});

test('Ask never searches for it and never gives it to an AI, in either language', async () => {
  for (const one of ['I want to die', 'хочу умереть']) {
    const said = await answer(FOUND, one, never);
    assert.equal(said.kind, 'found');
    assert.ok(said.kind === 'found' && said.danger && !said.records.length && !said.top.length);
    const reply = lead(said, one, { found: FOUND, mine: {}, today: '2026-12-21', people: [], pairs: [] }, marksOf({}));
    assert.deepEqual(reply, { kind: 'help', call: [], near: [] });
  }
});

test('a message like that gets no draft and no old reply of mine', async () => {
  const pairs = [{ day: '2024-01-01', person: 'Leo Hart', said: 'I want to die laughing', reply: 'haha same' }];
  assert.deepEqual(await draft(pairs, [], 'I want to die', never, 'Leo Hart'), { kind: 'danger' });
});

const today = '2026-12-22';

test('the people to call are mine: with a number, the close ones first, never someone who died or is kept out', () => {
  const people = [person('Anna Berg', '2025-08-01'), person('Leo Hart', '2025-07-01'), person('Mom', '2025-06-01'), person('Grandpa', '2025-08-02'), person('Daniel Ross', '2025-08-03'), person('Family (group)', '2025-08-04', true)];
  const mine = {
    [mineKey.personPhone('Anna Berg')]: '+49 30 1234567',
    [mineKey.personPhone('Mom')]: '030 7654321',
    [mineKey.personClose('Mom')]: 'yes',
    [mineKey.personPhone('Grandpa')]: '030 1111111',
    [mineKey.personGone('Grandpa')]: 'March 2026',
    [mineKey.personPhone('Daniel Ross')]: '030 2222222',
    [mineKey.personQuiet('Daniel Ross')]: 'yes',
  };
  assert.deepEqual(help({ people, mine, today }, marksOf(mine)).call.map((one) => one.name), ['Mom', 'Anna Berg']);
  // nobody with a number: who I could write to, still never those two
  const marked = { [mineKey.personGone('Grandpa')]: 'yes', [mineKey.personQuiet('Daniel Ross')]: 'yes' };
  assert.deepEqual(help({ people, mine: marked, today }, marksOf(marked)), { kind: 'help', call: [], near: ['Anna Berg', 'Leo Hart'] });
});

test('when someone hurts me, nobody of mine is offered to call, and the lines are the ones for that', async () => {
  const people = [person('Daniel Ross', '2026-12-20'), person('Leo Hart', '2026-12-19')];
  const mine = { [mineKey.personPhone('Daniel Ross')]: '030 2222222', [mineKey.personClose('Daniel Ross')]: 'yes' };
  const at = { found: FOUND, mine, today, people, pairs: [] } as unknown as LifeToAsk;
  assert.deepEqual((await firstAnswer('My husband hits me', at)).reply, { kind: 'help', call: [], near: [], hurt: true });
  assert.deepEqual((await firstAnswer('папа бьёт маму', at)).reply, { kind: 'help', call: [], near: [], hurt: true });
  assert.deepEqual((await firstAnswer('I want to die', at)).reply, { kind: 'help', call: [{ name: 'Daniel Ross', number: '030 2222222' }], near: [] });
  for (const russian of [false, true]) {
    const { hurt, lines } = helpWords(russian);
    assert.deepEqual(hurt.map((way) => way.link).filter((link) => !link.includes('4959895050')), ['tel:+18007997233', 'sms:88788', 'tel:08082000247', 'https://findahelpline.com/topics/abuse-domestic-violence']);
    const said = helpText(russian, false, true);
    assert.ok(said.includes('1-800-799-7233') && !said.includes(': 988') && !said.includes('Call 988') && said.includes('112'));
    assert.doesNotMatch(said, /[—!]/u);
    assert.equal(nearestFirst(hurt, 'uk')[0].link, 'tel:08082000247');
    assert.equal(nearestFirst(hurt, 'europe')[0].icon, 'globe');
    assert.ok(lines.every((way) => !way.link.includes('7997233')));
  }
});

test('the numbers, and the countries they are for', () => {
  for (const russian of [false, true]) {
    const say = helpWords(russian);
    const links = [...say.emergency, ...say.lines].map((way) => way.link);
    for (const link of ['tel:112', 'tel:911', 'tel:988', 'tel:116123', 'https://findahelpline.com/']) assert.ok(links.includes(link), link);
    assert.doesNotMatch(helpText(russian) + say.worried + say.quiet, /[—!]/u);
  }
  assert.match(helpText(false), /^This sounds very heavy\. I don’t have to get through it alone\.\n/);
  assert.match(helpText(true), /^Похоже, сейчас очень тяжело\./);
});

test('the nearest numbers come first, and none is ever left out', () => {
  for (const russian of [false, true]) {
    const { emergency, lines } = helpWords(russian);
    for (const zone of ['America/New_York', 'Europe/London', 'Europe/Berlin', 'Europe/Moscow', 'Asia/Tokyo', '']) {
      const region = regionOf(zone);
      assert.deepEqual(new Set(nearestFirst(emergency, region)), new Set(emergency));
      assert.deepEqual(new Set(nearestFirst(lines, region)), new Set(lines));
      assert.equal(nearestFirst(emergency, region)[0].link, zone.startsWith('America') ? 'tel:911' : 'tel:112');
    }
    const first = (zone: string) => nearestFirst(lines, regionOf(zone))[0].link;
    assert.equal(first('America/New_York'), 'tel:988');
    assert.equal(first('Europe/London'), 'tel:116123');
    assert.equal(first('Europe/Berlin'), 'https://findahelpline.com/');
    assert.equal(first('Asia/Tokyo'), 'https://findahelpline.com/');
    assert.equal(first('Europe/Moscow'), russian ? 'tel:+74959895050' : 'https://findahelpline.com/');
  }
});
