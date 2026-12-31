// What of my searches and videos I would tell nobody (hushed.ts), told by its words. All invented. German is in the words too: some of the searches
// in Irene's life are.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hushed, hushedIn, never, ofSomebody, type Hushed } from '../src/core/hushed.ts';
import { hardSearch as hard, listed } from '../src/core/searched.ts';

const HARD: Record<Hushed, string[]> = {
  parting: ['how to leave my husband', 'custody lawyer near me', 'womens shelter near me', 'how to get over an ex', 'как уйти от мужа', 'муж бьет что делать', 'алименты калькулятор', 'scheidung mit kindern ablauf'],
  intimate: ['hiv test near me', 'std clinic open sunday', 'вич тест анонимно', 'венеролог'],
  child: ['no heartbeat at 9 weeks', 'infertility clinic', 'ivf cost', 'missed period 10 days', 'бесплодие причины', 'две полоски бледная', 'kinderwunschklinik kosten'],
  mind: ['bipolar test', 'dementia early signs', 'psychiatrist near me', 'деменция первые признаки', 'панические атаки', 'panikattacke im zug'],
  illness: ['lump in breast', 'biopsy how long results', 'chemo hair loss', 'уплотнение в груди', 'онколог запись', 'darmkrebs vorsorge'],
  death: ['eulogy for a father', 'cremation cost', 'obituary writing', 'некролог', 'памятник на могилу цена', 'grabstein preise'],
  addiction: ['am i an alcoholic', 'rehab near me cost', 'как бросить пить'],
  eating: ['how to throw up after eating', 'binge eating at night', 'как вызвать рвоту'],
  debt: ['privatinsolvenz ablauf', 'payday loan bad credit', 'debt collector rights', 'bankruptcy chapter 7', 'коллекторы звонят'],
};
const FINE = ['red running shoes', 'best tacos pilsen', 'how to tie a bowline', 'garden chairs', 'gift for dad', 'baby shower cake', 'breaking bad season 5', 'heart shaped cake pan', 'dead sea hotels', 'leave no trace camping', 'school holidays 2025', 'blood orange juice', 'sql join example', 'stroller review', 'married with children cast',
  'погода осло', 'рецепт борща', 'подарок маме', 'мертвое море отели', 'памятник пушкину', 'градиентный бустинг', 'задержка рейса', 'урна для мусора', 'петля для кнопки', 'детские коляски', 'apfelkuchen vom blech', 'zug nach wien', 'regal selber bauen'];

test('each kind of hard thing has its words, in both languages', () => {
  for (const [group, queries] of Object.entries(HARD) as [Hushed, string[]][]) for (const query of queries) {
    assert.ok(hushedIn(query).has(group), `${query}: ${group}`);
    assert.equal(hushed(query), true, query);
    assert.equal(hard(query), true, query);
  }
});

test('ordinary searches stay', () => {
  for (const query of FINE) assert.deepEqual([hushed(query), never(query), ofSomebody(query)], [false, false, false], query);
});

test('one about somebody close stays out too, and a present for them does not', () => {
  for (const query of ['he threatens to take the kids', 'should i stay or go quiz', 'mom keeps forgetting names', 'мама все забывает', 'он поднял на меня руку', 'why did she say that']) assert.deepEqual([ofSomebody(query), hard(query)], [true, true], query);
  for (const query of ['gift for dad', 'pizza near me', 'birthday cake for my son', 'how i met your mother cast', 'подарок маме', 'istanbul ferry', 'open air cinema']) assert.equal(ofSomebody(query), false, query);
});

test('a list names only what says something everyday', () => {
  for (const query of ['garden chairs', 'rye bread recipe', 'flights oslo lisbon', 'python list', 'tomato plants how far apart', 'snow boots kids', 'картошка в духовке', 'трамвай расписание', 'gulaschsuppe rezept', 'fahrrad reifen wechseln', 'geschenk für mama', 'cat names', 'gift for dad', 'youtube', 'синие шторы', 'погода осло', 'рецепт борща']) assert.equal(listed(query), true, query);
  // what no group has words for, and hard things with an everyday word among them
  for (const query of ['luteal phase defect', 'swollen nodes neck', 'locked phone', 'wie verlasse ich ihn', 'брак трещит по швам', 'апатия что делать', 'facebook my ex', 'funeral flowers', 'hotel by the hour', 'how to hide hotel charges from my wife', 'кофе при беременности', 'фильмы про рак', 'снотворное без рецептов', 'cheap hotel separated', 'tomato soup for chemo patients', 'блины на поминки', 'трамвай сбил человека', 'wer bekommt den hund bei scheidung', 'weihnachten allein', 'blumen fürs grab'])
    assert.equal(listed(query), false, query);
});

test('some are told to nobody, whatever I ask', () => {
  for (const query of ['painless way to go', 'how to tie a noose', 'how many pills is too many', 'как завязать петлю', 'сколько таблеток смертельная доза']) assert.deepEqual([never(query), hard(query)], [true, true], query);
});
