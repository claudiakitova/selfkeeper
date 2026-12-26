// The list of themes (core/themes.ts): what each word finds, and the ordinary sentences it must not find anything in. All made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ALL, inSentence, themeOf, themesIn, THEMES } from '../src/core/themes.ts';
import { COMMON, ORDINARY } from '../src/core/words.ts';

test('a line tells its theme, in English and Russian, with word endings', () => {
  for (const [text, ...ids] of [
    ['A string broke on my cello', 'cello'], ['урок виолончели в среду', 'cello'], ['new violin strings', 'violin'], ['учусь играть на гитаре', 'guitar'], ['used upright piano', 'piano'],
    ['Pottery class tonight', 'pottery'], ['курсы керамики', 'pottery'], ['how to knit: knitting for beginners', 'knitting'], ['вяжу второй носок', 'knitting'], ['шью платье', 'sewing'],
    ['watercolor paper', 'drawing'], ['я опять рисую', 'drawing'], ['sourdough starter', 'baking'], ['закваска для хлеба', 'baking'], ['tomato seedlings in march', 'garden'], ['рассада перцев', 'garden'],
    ['half marathon training', 'running'], ['утренняя пробежка', 'running'], ['bouldering tonight?', 'climbing'], ['пойдем на скалодром', 'climbing'], ['we went hiking', 'hiking'], ['пошли в поход', 'hiking'],
    ['ski boots', 'skiing'], ['на лыжах в лесу', 'skiing'], ['футбол в субботу', 'football'], ['chess openings', 'chess'], ['шахматы онлайн', 'chess'], ['board games for two', 'boardgames'], ['настольные игры', 'boardgames'],
    ['book club on friday', 'books'], ['дочитала книгу', 'books'], ['выставка Шагала', 'museums'], ['learning Spanish', 'learning-spanish'], ['учу испанский', 'learning-spanish'], ['курс испанского языка', 'learning-spanish'], ['japanese grammar', 'learning-japanese'],
    ['flights to lisbon', 'travel'], ['хор репетирует', 'singing'], ['choir practice', 'singing'], ['3d printer for home', 'printing'],
  ]) assert.deepEqual([...themesIn(text)].sort(), ids.sort(), text);
});

test('ordinary sentences are about none of them', () => {
  for (const text of [
    // words that begin alike
    'cellophane bags', 'купила новую футболку', 'рисовая каша на завтрак', 'рис с овощами', 'глинтвейн вечером', 'садись рядом', 'отвела сына в детский сад', 'всё хорошо', 'хором ответили', 'йогурт без сахара', 'странная походка', 'похоже на дождь',
    'черные гольфы', 'если смотреть объективно', 'живописный вид', 'вязкая грязь', 'стихия разыгралась', 'верховный суд', 'my skin is dry', 'what a skill', 'a single room in Singapore', 'the sewer is blocked', 'top drawer', 'he lives in Boulder', 'пряжка на ремне', 'танцпол закрыт',
    'удобные кроссовки', 'крючок для пальто', 'опер приехал', 'операция завтра', 'шахта метро', 'плавленый сыр', 'велика беда', 'книжка с рецептом врача', 'скрипит дверь', 'барабан стиральной машины', 'скрипучий пол',
    // words that mean something else
    'running late, sorry', 'I am running out of milk', 'we ran into Tom', 'surfing the web all night', 'channel surfing', 'price hike again', 'rent hike', 'a pinch of baking soda', 'baking powder', 'book a table for two', 'did you book it?', 'draw a line', 'who drew that?', 'accept cookies',
    'champagne flutes for the party', 'prize drawing', 'madison square garden', 'beer garden at six', 'kindergarten starts', 'she is fishing for compliments', 'vw golf 7', 'soap opera', 'plain sailing from here', 'a flight of stairs', 'my record is clean', 'play it by ear', 'to be fair, play nice', 'crowd surfing',
    'Harry Potter', 'the train is late', 'see you at the station', 'boxing day sale', 'рецепт на лекарства', 'рецепт от врача', 'настольная лампа', 'поход в магазин', 'поход к врачу', 'играть в игры', 'the best of both worlds', 'spanish restaurant', 'japanese food near me', 'немецкий паспорт', 'русский магазин', 'French fries', 'Polish passport', 'swimming trunks',
    'tax books', 'vinyl flooring', 'a mountain of laundry', 'wood floor', 'на роликовых колесах', 'it hit a wrong note', 'home theater', 'steam cleaner', 'a puzzled look', 'golden hour', 'he is a pro', 'chop the onion', 'spin class',
  ]) assert.deepEqual([...themesIn(text)], [], text);
});

test('one everyday word alone is a theme only when it is that theme’s own name', () => {
  // everyday words of both languages (core/words.ts) that do find a theme: each looked at, and meant
  const meant = new Set(['baked', 'camping', 'dancing', 'garden', 'golf', 'guitar', 'hike', 'hiking', 'hockey', 'piano', 'poem', 'poems', 'poetry', 'recipe', 'skiing', 'surfing', 'swim', 'swimming', 'tennis', 'tent', 'theater', 'violin', 'cooking', 'книга', 'книги', 'книгу', 'опера', 'drawing', 'flute', 'opera', 'soccer', 'концерт',
    'museum', 'books', 'movies', 'рецепт', 'стихи', 'фильм', 'фильма', 'фильмы', 'фильмов', 'танцы', 'рисовал', 'рисовала', 'рисунок', 'театр', 'театре', 'музей', 'книг']);
  const found = [...COMMON, ...ORDINARY].filter((word) => themesIn(word).length && !meant.has(word));
  assert.deepEqual(found, []);
});

test('the list is general: nothing about health, money, love, work, beliefs, pets or children', () => {
  const never = /\b(?:(?<!climbing )gym|fitness|weight|diet|yoga|meditat|therap|doctor|money|invest|crypto|dating|wedding|baby|kids|church|pray|dog|cat|pet|job|career|wine|beer|flat|apartment)\b/u;
  for (const { id, name, words } of THEMES) assert.ok(!never.test(`${id} ${name} ${words.replace(/[+$]/gu, ' ')}`), id);
  assert.equal(new Set(ALL.map(({ id }) => id)).size, ALL.length);
});

test('names stand at the beginning of a sentence and inside one', () => {
  assert.equal(inSentence(themeOf('cello')!), 'the cello');
  assert.equal(inSentence(themeOf('boardgames')!), 'board games');
  assert.equal(inSentence(themeOf('learning-spanish')!), 'learning Spanish');
  assert.equal(inSentence(themeOf('printing')!), '3D printing');
  assert.equal(inSentence(themeOf('lego')!), 'Lego');
  assert.equal(themeOf('yoga'), null);
});

test('forty-five thousand lines take a moment', () => {
  const lines = Array.from({ length: 45000 }, (_, i) => `see you at the station at ${i % 12}, bring the blue bag and the tickets please`);
  const began = performance.now();
  for (const line of lines) themesIn(line);
  assert.ok(performance.now() - began < 900);
});
