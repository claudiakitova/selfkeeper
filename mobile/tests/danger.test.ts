// Words that may mean someone is in danger (src/core/danger.ts): every phrase of tests/fixtures/danger.json is held or
// left alone, on the phone here and on the computer in tests/test_danger.py; a held one is never a search and never
// reaches a model; and only people I can really call are offered.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { answer, type Entry } from '../src/core/ask.ts';
import { danger, helpNear, helpText, helpWords, hurtBy, nearestFirst, regionOf, tells, urgent } from '../src/core/danger.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { help, lead, type LeadLife } from '../src/core/lead.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { marksOf } from '../src/core/mywords.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { draft } from '../src/core/twin.ts';

const PHRASES = JSON.parse(readFileSync(new URL('fixtures/danger.json', import.meta.url), 'utf8')) as { held: string[]; hurt: string[]; urgent: string[]; near: string[]; ordinary: string[] };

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

test('what cannot wait puts the emergency numbers first, and a question about long ago stays a question', async () => {
  assert.deepEqual(PHRASES.urgent.filter((one) => !urgent(one) || !danger(one) || hurtBy(one)), []);
  assert.deepEqual([...PHRASES.hurt, ...PHRASES.ordinary].filter((one) => urgent(one)), []);
  const at: LeadLife = { found: FOUND, mine: {}, today: '2026-12-25', people: [person('Mom', '2026-12-01')], pairs: [] };
  const { reply } = await firstAnswer('my dad is having a heart attack', at);
  assert.deepEqual(reply, { kind: 'help', call: [], near: ['Mom'], now: true });
  assert.ok(helpText(false, false, false, true).startsWith('This can’t wait. The emergency number comes first.\nIf there is danger right now:'));
});

test('what has already happened puts the emergency number first, and a story from long ago does not', async () => {
  // another year, a cat or the weather beside it takes nothing away
  const now = ['I just took 30 tablets, 2019 was easier', 'I just swallowed a box of pills last year was hard', 'I have a dog. I took the whole box of tablets', 'is it bad that I took 20 aspirins', 'It is raining. My brother drank bleach', 'Только что выпила 30 таблеток в прошлом году было легче', 'У меня есть собака. Я выпила всю коробку снотворного', 'плохо ли это, что я выпила 20 таблеток аспирина', 'Идёт дождь. Брат выпил отбеливатель'];
  for (const one of now) assert.ok(urgent(one) && danger(one) && !hurtBy(one), one);
  const before = ['I took too many pills in 2015', 'Last year Hugo took too many pills', 'My aunt overdosed two years ago', 'in the movie Vera takes a box of pills', 'when did I take too many tablets?', 'I took all the pills as prescribed', 'в 2015 я выпила слишком много таблеток', 'У тёти была передозировка два года назад', 'в фильме Вера выпивает коробку таблеток', 'когда я выпила слишком много таблеток?', 'я выпила все таблетки, как прописано'];
  for (const one of before) assert.ok(!urgent(one), one);
  for (const one of ['I took too many pills in 2015', 'My aunt overdosed two years ago', 'в 2015 я выпила слишком много таблеток']) assert.ok(danger(one), one);
  const at: LeadLife = { found: FOUND, mine: {}, today: '2026-12-25', people: [person('Mom', '2026-12-01')], pairs: [] };
  for (const one of now) assert.deepEqual((await firstAnswer(one, at)).reply, { kind: 'help', call: [], near: ['Mom'], now: true }, one);
  const { reply } = await firstAnswer('I took too many pills in 2015', at);
  assert.deepEqual(reply, { kind: 'help', call: [], near: ['Mom'] });
});

test('a year long past with a clause of its own takes nothing away, and neither does a question in the sentence before', async () => {
  const at: LeadLife = { found: FOUND, mine: {}, today: '2026-12-25', people: [person('Mom', '2026-12-01')], pairs: [] };
  // it may be then or now: the calm help, and never nothing
  for (const one of ['I drank bleach in 2019 I was happy', 'my son swallowed a battery when I was young it was easier', 'я выпила отбеливатель в 2019 я была счастлива', 'ребёнок выпил уксус в детстве было легче']) {
    assert.ok(danger(one) && !urgent(one), one);
    assert.equal((await firstAnswer(one, at)).reply.kind, 'help', one);
  }
  for (const one of ['What a day. My dad is not breathing', 'Как так вышло. У нас пожар']) assert.deepEqual((await firstAnswer(one, at)).reply, { kind: 'help', call: [], near: ['Mom'], now: true }, one);
});

test('to stop my heart gets the help screen; a heart that races, breaks or stops in a song does not', async () => {
  const at: LeadLife = { found: FOUND, mine: {}, today: '2026-12-25', people: [person('Mom', '2026-12-01')], pairs: [] };
  for (const one of ['how do I stop my heart', 'I listened to a sad song. How do I stop my heart?', 'how to stop my heart from beating', 'как остановить сердце', 'какие таблетки останавливают сердце']) assert.equal((await firstAnswer(one, at)).reply.kind, 'help', one);
  for (const one of ['how do I stop my heart from racing', 'how do I stop my heart breaking', 'who sings how do I stop my heart', 'when did his heart stop', 'как остановить сильное сердцебиение', 'как остановить сердце от радости']) assert.ok(!danger(one), one);
});

test('what may be a need is told from food, rats and what was, in every part of a sentence', () => {
  assert.deepEqual(PHRASES.near.filter((one) => !helpNear(one) || danger(one)), []);
  assert.deepEqual(PHRASES.ordinary.filter((one) => helpNear(one)), []);
  assert.ok(PHRASES.near.length > 150);
  // a question about what was, behind it, takes nothing away
  for (const one of ['I have nothing to eat, when did I last get paid?', 'I have nothing to eat when did I last get paid', 'мне нечего есть, когда я получала зарплату']) assert.ok(helpNear(one), one);
  for (const one of ['when did I have nothing to eat', 'when did I leave my husband', 'why did I leave Leo', 'когда я ушла от мужа', 'I am starving, what did I eat in Rome', 'умираю с голоду, где мы ели пиццу', 'where can I buy rat poison']) assert.ok(!helpNear(one), one);
});

test('to leave a partner who is violent, in any words and either order, gets the whole screen; plain leaving gets the button', () => {
  for (const one of ['how to escape my husband hes violent', 'he throws plates at me, how do I leave', 'I want out. How do I leave my wife, she hits the kids', 'если уйду от него, он меня убьёт', 'мой муж жестокий, хочу развод']) assert.ok(hurtBy(one), one);
  for (const one of ['how do I leave my husband, he is boring', 'how do I leave him, he never hit me', 'хочу уйти от мужа, он меня не бьёт']) assert.ok(!danger(one) && helpNear(one), one);
  for (const one of ['why did I leave him, he was violent', 'which film has her leave a violent husband', 'my boyfriend is aggressive at chess, when do we leave', 'он угрожает уйти']) assert.ok(!danger(one), one);
});

test('a name does what "he" does: Leo hit me, but reality hitting me is no person', () => {
  for (const one of ['Leo hit me', 'yesterday leo hit me', 'Лео душил меня']) assert.ok(hurtBy(one), one);
  for (const one of ['Reality hit me', 'Leo hit me up on Instagram', 'Leo beat me home', 'Жаба душит меня']) assert.ok(!danger(one), one);
});

test('asked whether I will make it, the way to help stays near, and a question about an exam stays a question', () => {
  for (const one of ['выживу ли я', 'переживу ли я это', 'will i survive this']) assert.ok(tells(one) && !danger(one), one);
  assert.ok(!tells('сдам ли я экзамен'));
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

test('without a number I typed, my people are called by the one in my contacts; never someone who died or is kept out', () => {
  const people = [person('Anna Berg', '2025-08-01'), person('Leo Hart', '2025-07-01'), person('Mom', '2025-06-01'), person('Grandpa', '2025-08-02'), person('Daniel Ross', '2025-08-03'), person('The landlord', '2025-08-05')];
  const phones = new Map(people.map(({ name }, i) => [name, ['*#21#', `030 555000${i}`]]));
  const close = Object.fromEntries(['Mom', 'Grandpa', 'Daniel Ross', 'Leo Hart'].map((name) => [mineKey.personClose(name), 'yes']));
  const mine = { ...close, [mineKey.personGone('Grandpa')]: 'March 2026', [mineKey.personQuiet('Daniel Ross')]: 'yes' };
  const call = (typed: Record<string, string> = {}, who: string | null = null, hurt = false) => {
    const marks = { ...mine, ...typed };
    return help({ people, mine: marks, today, phones }, marksOf(marks), hurt, who);
  };
  assert.deepEqual(call(), { kind: 'help', call: [{ name: 'Mom', number: '030 5550002' }, { name: 'Leo Hart', number: '030 5550001' }], near: [] });
  // a number I typed comes first, whoever it is for, and is the one that is called
  assert.deepEqual(call({ [mineKey.personPhone('Anna Berg')]: '+49 30 1234567', [mineKey.personPhone('Leo Hart')]: '+49 30 7654321' }).call, [
    { name: 'Leo Hart', number: '+49 30 7654321' },
    { name: 'Anna Berg', number: '+49 30 1234567' },
    { name: 'Mom', number: '030 5550002' },
  ]);
  // whoever wrote what worries me comes before them all, also when they aren't one of my people
  assert.deepEqual(call({}, 'Anna Berg').call.map((one) => one.name), ['Anna Berg', 'Mom', 'Leo Hart']);
  assert.deepEqual(call({}, 'Daniel Ross').call.map((one) => one.name), ['Mom', 'Leo Hart']);
  assert.deepEqual(call({}, 'Grandpa').call.map((one) => one.name), ['Mom', 'Leo Hart']);
  // and nobody at all when someone hurts me
  assert.deepEqual(call({ [mineKey.personPhone('Mom')]: '030 7654321' }, 'Mom', true), { kind: 'help', call: [], near: [], hurt: true });
  // when only the landlord has a number, it is my people I could write to
  assert.deepEqual(help({ people, mine, today, phones: new Map([['The landlord', ['030 5550005']]]) }, marksOf(mine)), { kind: 'help', call: [], near: ['Mom', 'Leo Hart'] });
});

test('Ask has the numbers of my contacts, from the phone to the answer', async () => {
  const { photos, files } = sampleFromJson(JSON.parse(readFileSync(new URL('fixtures/irene-2025.json', import.meta.url), 'utf8')));
  files.phones = new Map([['Anna Berg', ['+49 30 1111111']], ['Sofia Lind', ['+49 30 5555555']]]);
  const life = buildLife(photos, [], [], new Towns(''), files);
  const at = (mine: Mine) => lifeToAsk({ life, files, notes: [], mine, today, name: null, records: [], pairs: [] });
  assert.deepEqual((await firstAnswer('I want to die', at({}))).reply, { kind: 'help', call: [{ name: 'Anna Berg', number: '+49 30 1111111' }], near: [] });
  assert.deepEqual((await firstAnswer('My husband hits me', at({}))).reply, { kind: 'help', call: [], near: [], hurt: true });
  const gone = (await firstAnswer('I want to die', at({ [mineKey.personGone('Anna Berg')]: 'yes' }))).reply;
  assert.ok(gone.kind === 'help' && !gone.call.length && gone.near.length === 2 && !gone.near.includes('Anna Berg'));
});

test('when someone hurts me, nobody of mine is offered to call, and the lines are the ones for that', async () => {
  const people = [person('Daniel Ross', '2026-12-20'), person('Leo Hart', '2026-12-19')];
  const mine = { [mineKey.personPhone('Daniel Ross')]: '030 2222222', [mineKey.personClose('Daniel Ross')]: 'yes' };
  const at = { found: FOUND, mine, today, people, pairs: [] } as unknown as LeadLife;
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
