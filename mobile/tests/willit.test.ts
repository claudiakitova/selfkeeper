// "Will I move this year?", "Will my wishes come true?": where nothing says whether it will, how it went before, from the pages about
// what is ahead of me. What I wrote down comes first, a death or an illness gets no count, and nobody gets one by name.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { mineKey } from '../src/core/mine.ts';
import { each, ireneWithPages, none, say, small, type Ask } from './small.ts';

const opens = async (ask: Ask, want: [question: string, page: string | undefined][]) => {
  for (const [question, page] of want) {
    const reply = await ask(question);
    assert.equal(reply.kind === 'answer' ? reply.open : undefined, page, question);
  }
};

test('how it went before, and the page that says more', async () => {
  const ask = ireneWithPages();
  const wishes = 'Nobody can know which. About three in five of the big things I want happen within two years, and most of those in the first year.';
  const back = 'After a long silence I wrote to someone 14 times, with a question or a few real sentences. 8 answered the same day.';
  await each(ask, [
    ['Will my wishes come true?', wishes],
    ['Will my dreams ever come true?', wishes],
    ['Will I do what I want to do?', wishes],
    ['Will it be as bad as I think?', 'Of 9 things I was worried about, 6 went better than I wrote.'],
    ['Will the presentation be as bad as I think?', 'Of 9 things I was worried about, 6 went better than I wrote.'],
    ['How bad will it be?', 'Of 9 things I was worried about, 6 went better than I wrote.'],
    ['Will an old friend write back?', back],
    ['Will people answer if I write first?', back],
    ['Will I move?', 'Nobody can know that yet. I say what I expect first. Then I see how many of the people who said the same moved. The last time I said no, and I stayed.'],
    ['Where will I go next?', /^I'll probably go to Lisbon\. It came up in November, December and January\. Places like that became a trip within half a year, about 4 of 5 times\. No trip is written down yet\.$/u],
    ['When is my next trip?', /^No trip is written down yet\. .* Lisbon keeps coming up in what I look up and write: in November, December and January\.$/u],
    ['Сбудутся ли мои желания?', 'Какие из них, знать нельзя. Из 17, записанных хотя бы два года назад, за два года сбылось 10.'],
    ['Будет ли это так плохо, как я думаю?', 'Из 9 записанных страхов 6 прошли лучше, чем мне казалось.'],
    ['Ответит ли мне старый друг?', 'Первых сообщений после долгого молчания у меня 14. В тот же день ответили на 8.'],
    ['Я перееду в этом году?', /^Этого пока нельзя знать\. Сначала отвечаю я/u],
    ['Куда я поеду дальше?', /^Скорее всего, впереди поездка: Лиссабон\. .* в ноябре, декабре и январе\. .* Поездка пока не записана\.$/u],
    ['Когда моя следующая поездка?', /^Поездка пока не записана\. .*повторяется Лиссабон: в ноябре, декабре и январе\.$/u],
  ]);
  await opens(ask, [['Will my wishes come true?', 'wishes'], ['Will it be as bad as I think?', 'dread'], ['Will an old friend write back?', 'silence'], ['Will I move?', 'move'], ['Where will I go next?', 'wanted'], ['Where will I go in 2028?', undefined]]);
});

test('with what I expect said, how it went for people of my age who said the same', async () => {
  const move = (part: 'said' | 'on') => mineKey.part('move', '2027-01-02', part);
  const ask = small({ mine: { [move('said')]: 'yes', [move('on')]: '2027-01-02', [mineKey.part('move', 'me', 'born')]: '1990' } });
  await each(ask, [['Will I move this year?', /^I said yes on January 2\. .* who said yes, .* had a new address/u], ['Я перееду в этом году?', /^Мой ответ на это уже есть\. Из ста человек моего возраста, которые ответили так же, новый адрес появился у \d+\.$/u]]);
});

test('what I wrote down for later comes first', async () => {
  const ask = small({ notes: [['2027-03-03', 'Moving to Porto']] });
  await each(ask, [['Will I move this year?', 'It is planned for Wednesday, March 3, 2027: “Moving to Porto”.'], ['When will I move?', /^It is planned for Wednesday, March 3, 2027/u]]);
});

test('no count for a death, an illness or a person by name, and none made up where there are too few', async () => {
  await none(ireneWithPages(), ['Will the chemo be as bad as I think?', 'Will the funeral be as bad as I fear?', 'Will Daniel write back?', 'Will Leo write back?', 'Will he write back?', 'Will I get married?', 'Will I be happy?'], /went better|answered the same day|two in five/u);
  for (const question of ['Will my wishes come true?', 'Will it be as bad as I think?', 'Will they write back?', 'Where will I go next?']) assert.match(say(await small({ notes: [['2026-12-01', 'A walk']] })(question)), /^\? /u, question);
});
