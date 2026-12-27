// What someone found who writes Russian, has few copies and types without question marks: a parent added by hand who died, names with ё,
// years of two numbers, harmless sentences, and the app's own words in a Russian answer. Made-up people.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { inRussian } from '../src/core/ask.ts';
import { everydayTold, toAnswerSomeone } from '../src/core/noanswer.ts';
import { lostBy, withDied } from '../src/core/over.ts';
import { lifeWithByHand } from '../src/core/byhand.ts';
import { buildLife } from '../src/core/life.ts';
import type { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { fullYears } from '../src/core/shortyear.ts';
import { say, small } from './small.ts';

const byHand = (name: string, is?: string) => ({ [`person:${name}:by-hand`]: '2026-12-01', ...(is ? { [`person:${name}:is`]: is } : {}) });

test('the note says "Dad died", and Michael is my dad: that is about him', async () => {
  const english = small({ notes: [['2019', 'Dad died']], mine: byHand('Michael Hill', 'my dad') });
  for (const one of ['When did my dad die?', 'when did Michael die', 'When did my father die?', 'is dad alive']) assert.equal(say(await english(one)), 'In 2019 I wrote: Dad died', one);
  const russian = small({ notes: [['2019', 'Папа умер']], mine: byHand('Михаил Щёткин', 'папа') });
  for (const one of ['когда умер папа', 'когда умер Михаил', 'жив ли папа']) assert.equal(say(await russian(one)), '2019, мои слова: «Папа умер»', one);
  // somebody else's dad, and a line that tells of no death
  const others = small({ notes: [['2019', "Leo's dad died"], ['2020', 'Dad laughed']], mine: byHand('Michael Hill', 'dad') });
  assert.match(say(await others('when did dad die')), /^\? Nothing here says that Michael passed away/);
  // two of them, and the line doesn't say which
  const two = small({ notes: [['2019', 'Grandma died']], mine: { ...byHand('Rosa Hill', 'grandma'), ...byHand('Ida Berg', 'grandma') } });
  assert.equal(say(await two('when did Rosa die')), 'In 2019 I wrote: Grandma died. It doesn’t say which one.');
});

test('someone added by hand whose death my note tells doesn’t come up by itself, also with no chats', () => {
  const towns = { placeName: () => null, spotOf: () => '' } as unknown as Towns;
  const lost = (title: string, mine: Record<string, string>, name: string) => {
    const life = lifeWithByHand(buildLife([], [{ id: 'a', date: '2019', title, note: '' }], [], towns, new FileLife()), mine);
    return lostBy(withDied(mine, life, new FileLife()), name);
  };
  assert.equal(lost('Dad died', byHand('Michael Hill', 'my dad'), 'Michael Hill'), 'died');
  assert.equal(lost('Папа умер', byHand('Михаил Щёткин', 'папа'), 'Михаил Щёткин'), 'died');
  assert.equal(lost('Dad laughed', byHand('Michael Hill', 'my dad'), 'Michael Hill'), null);
});

test('ё and е are one letter in a birthday', async () => {
  for (const [name, of] of [['Лёва', 'лёвы'], ['Семён', 'семёна'], ['Алёна', 'алены'], ['Вера', 'веры']]) {
    const ask = small({ notes: [['1990-02-02', `${name}'s birthday`]], mine: byHand(name) });
    assert.match(say(await ask(`когда день рождения у ${of}`)), new RegExp(`^${name}: день рождения 2 февраля`), name);
  }
});

test('a year said by its last two numbers', () => {
  const on = (question: string) => fullYears(question, '2026-12-26');
  assert.equal(on("Where was I in May '24?"), 'Where was I in May 2024?');
  assert.equal(on('What did I do in summer ’98?'), 'What did I do in summer 1998?');
  assert.equal(on('где я был в мае 24'), 'где я был в мае 2024');
  assert.equal(on('где я был летом 21-го?'), 'где я был летом 2021?');
  assert.equal(on('что я делал 14 мая 26 года'), 'что я делал 14 мая 2026');
  // a day, a number of things and a whole year stay
  for (const one of ['Where was I on May 24?', 'where was I in May 24', 'где я был 24 мая', 'что было в мае 24 числа', 'в мае 24 человека пришли', 'где я был в мае 2024', 'Did 24 people come in May?', 'my 24 best photos']) assert.equal(on(one), one);
});

test('a harmless sentence gets no way to help under it, and a hard one keeps it', async () => {
  const town = () => false;
  for (const one of ['help me answer a message', 'help me write a letter to mom', 'my name is Sasha', 'I have a brother', 'помоги ответить ане', 'помоги вспомнить имя', 'меня зовут саша', 'у меня есть брат', 'у меня два брата и сестра']) assert.ok(everydayTold(one, town), one);
  for (const one of ['help me', 'help me stop', 'help me write a goodbye letter', 'help me write my last letter', 'I have pills', 'I have cancer', 'help me die', 'помоги мне', 'помоги написать прощальное письмо', 'помоги написать предсмертную записку', 'у меня есть таблетки', 'у меня рак', 'у меня никого нет', 'я одна']) assert.ok(!everydayTold(one, town), one);
  // a letter to somebody who died is no everyday thing
  const ask = small({ notes: [['2019-03-04', 'Mom died']], mine: { ...byHand('Mom'), 'person:Mom:gone': '2019' } });
  assert.notEqual((await ask('help me write a letter to mom')).kind, 'unknown');
});

test('"help me answer a message", typed, does what the button with these words does', () => {
  const people = ['Anna Berg', 'Leo Hart', 'Аня', 'Мама'];
  for (const one of ['help me answer a message', 'Help me answer', 'can you help me reply to this message', 'help me reply to him', 'draft my reply', 'помоги ответить на сообщение', 'помоги мне ответить']) assert.deepEqual(toAnswerSomeone(one, people), { person: null }, one);
  assert.deepEqual(toAnswerSomeone('Help me reply to Leo', people), { person: 'Leo Hart' });
  assert.deepEqual(toAnswerSomeone('помоги ответить ане', people), { person: 'Аня' });
  assert.deepEqual(toAnswerSomeone('помоги ответить маме', people), { person: 'Мама' });
  for (const one of ['help me', 'help me write a letter to mom', 'help me answer why he left', 'what did I answer Leo?', 'помоги', 'кто мне ответил']) assert.equal(toAnswerSomeone(one, people), null, one);
});

test('a Russian question with an English name stays Russian, and so do the app’s own words in the answer', async () => {
  assert.ok(inRussian('что за Lumen') && inRussian('Кто такой Leo Hart?') && !inRussian('Who is Leo Hart?'));
  const ask = small({ notes: [['2024-05-14', 'Lisbon']], mine: { ...byHand('Людмила Щёткина', 'бабушка'), 'wish:a1:text': 'Увидеть Байкал', 'wish:a1:at': '2026-12-01', 'chore:c1:text': 'Починить велосипед', 'chore:c1:at': '2026-05-01', 'chore:c1:done': '2026-06-02' } });
  assert.equal(say(await ask('что за lumen')), '? Здесь об этом ничего не сказано.');
  assert.equal(say(await ask('людмила щёткина')), 'Людмила Щёткина: бабушка');
  assert.equal(say(await ask('байкал')), 'Моё желание: Увидеть Байкал');
  assert.equal(say(await ask('велосипед')), 'Сделано из списка: Починить велосипед');
});
