// A line where somebody else did what I ask about (src/core/whosedeed.ts). The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { anotherDid } from '../src/core/whosedeed.ts';
import { askedIn, asksOf } from '../src/core/holds.ts';
import { marksOf } from '../src/core/mywords.ts';
import { lifeOf, say, small, type Made } from './small.ts';

const DAY = '2019-03-14';
const PEOPLE = ['Omar Reyes', 'Priya Nair', 'Hugo Lind', 'Дана Котова', 'Вера Белкина', 'Гриша Лунин'];
const note = (text: string): Made => ({ notes: [[DAY, text]] });
/** what they wrote, and what I answered */
const chat = (who: string, theirs: string, mine: string): Made => ({ replies: [[DAY, who, theirs, mine]] });
const theirs = (who: string, text: string): Made => ({ said: [[DAY, who, who, text]] });
const mine = (who: string, text: string): Made => ({ said: [[DAY, who, '', text]] });

/** Whether the line of a life is out for a question. */
function isOut(question: string, made: Made): boolean {
  const life = lifeOf({ people: PEOPLE, ...made });
  const line = life.found.find(({ day }) => day === DAY);
  assert.ok(line, question);
  return anotherDid(asksOf(askedIn(question, life, marksOf(life.mine))), line);
}
const out = (all: [question: string, made: Made][]): void => { for (const [question, made] of all) assert.equal(isOut(question, made), true, `${question} | ${JSON.stringify(made)}`); };
const stays = (all: [question: string, made: Made][]): void => { for (const [question, made] of all) assert.equal(isOut(question, made), false, `${question} | ${JSON.stringify(made)}`); };

test('what somebody else did is not told as mine', () => {
  out([
    ['why did I move to Bergen', chat('Omar Reyes', 'I moved to Bergen because the rent was half', 'Bergen is lovely, good for you')],
    ['why did I move to Bergen', chat('Omar Reyes', 'moved to Bergen because the rent was half', 'Bergen is lovely')],
    ['why did I move to Bergen', mine('Omar Reyes', 'she moved to Bergen because the rent was half')],
    ['where did I propose', note('Hugo proposed on the frozen lake')],
    ['when did I get married', chat('Priya Nair', 'Hugo got married on a boat!!', 'married?? on a boat??')],
    ['почему я переехала в Берген', chat('Дана Котова', 'я переехала в Берген, потому что там дешевле', 'Берген красивый')],
    ['почему я переехала в Берген', note('Лена переехала в Берген, потому что там дешевле')],
    ['почему я переехала в Берген', mine('Дана Котова', 'она переехала в Берген, там дешевле')],
    ['когда я научилась водить', chat('Дана Котова', 'Вера научилась водить!', 'водить зимой? смелая')],
    ['какую музыку я люблю', chat('Гриша Лунин', 'я люблю органную музыку', 'музыку для церкви?')],
  ]);
});

test('what I did is not told as theirs, nor what they tell of others', () => {
  out([
    ['where did Omar lose his keys', note('I lost my keys at the pool, Omar laughed')],
    ['where did Omar lose his keys', mine('Omar Reyes', 'lost my keys at the pool')],
    ['where did Omar lose his keys', theirs('Omar Reyes', 'my sister lost her keys at the pool')],
    ['where did Omar lose his keys', chat('Priya Nair', 'I lost my keys at the pool', 'Omar will laugh')],
    ['where did my brother lose his keys', theirs('Omar Reyes', 'my brother lost his keys at the pool')],
    ['what did my sister dream about', note('Dreamed about a house full of owls')],
    ['when did my son learn to swim', note('My niece learned to swim')],
    ['when did my husband sell the boat', note('My uncle sold the boat to a neighbor')],
    ['когда тетя продала дачу', note('Дядя продал дачу соседу')],
    ['when did my grandma learn to swim', mine('Omar Reyes', 'your grandma learned to swim at seventy, I love that')],
    ['what music does Omar like', theirs('Priya Nair', 'I like slow jazz and old soul music')],
    ['where did Hugo and I live', theirs('Priya Nair', 'Omar and I lived above the bakery')],
    ['when did Omar paint the fence', { diary: [[DAY, 'Omar brought paint, and after lunch I painted the fence blue.']] }],
    ['где Дана потеряла ключи', note('Я потеряла ключи в бассейне, Дана смеялась')],
    ['где Дана потеряла ключи', mine('Дана Котова', 'потеряла ключи в бассейне')],
    ['где выросла Дана', theirs('Дана Котова', 'мой дед вырос над часовой мастерской')],
    ['что снилось сестре', note('Приснился дом, полный сов')],
    ['где мы жили с Даной', note('Гриша и Вера жили на Садовой у вокзала')],
  ]);
});

test('a line stays where it is them, or where nobody can tell', () => {
  stays([
    ['why did I move to Bergen', note('Moved to Bergen because the rent was half')],
    ['why did I move to Bergen', chat('Omar Reyes', 'why did you move to Bergen?', 'because it is quiet there')],
    ['when did I move out of the attic', note('Hugo helped me move out of the attic, four trips up the stairs')],
    ['when did I sell the piano', note('A man with a van came at noon and the piano was sold')],
    ['when did I sell the car', note('Mom sold my car to a neighbor')],
    ['where did Omar lose his keys', theirs('Omar Reyes', 'lost my keys at the pool')],
    ['where did Omar lose his keys', mine('Omar Reyes', 'you lost your keys at the pool, remember')],
    ['when did Hugo start running', note('Hugo came by for soup. He started running in March')],
    ['why did Omar quit the band', note('Omar said: "I quit the band because nobody tunes anything"')],
    ['where did Omar and I live', note('Omar and I lived on Canal Street that year')],
    ['when did we buy the tent', note('Omar bought the tent for the two of us')],
    ['when did my brother get married', note('Brother got married on a boat')],
    ['when did my grandma learn to swim', note('Grandma Vera learned to swim at seventy')],
    ['when did my aunt sell the farm', theirs('Omar Reyes', 'your aunt sold the farm, did you know?')],
    ['when did my son learn to swim', note('My son learned to swim')],
    ['when did my husband sell the boat', note('My husband sold the boat to a neighbor')],
    ['when did my child learn to swim', note('My daughter learned to swim')],
    ['when did my uncle Pavel sell the farm', note('Uncle Pavel sold the farm')],
    ['когда тетя продала дачу', note('Тетя продала дачу соседу')],
    ['когда мой дядя продал дачу', note('Дядя продал дачу соседу')],
    ['когда муж научился плавать', note('Муж научился плавать в озере')],
    ['when did June paint the door', { ...note('June painted the door green'), people: ['June Okafor'] }],
    ['am I still learning Finnish', note('Stopped learning Finnish')],
    ['which soup did Omar say was too salty', theirs('Omar Reyes', 'the leek soup was too salty, even for the cat')],
    ['почему я переехала в Берген', note('Переехала в Берген, потому что там дешевле')],
    ['когда я обожгла руку', note('Руку обожгла о чайник, Дана перевязала')],
    ['где работала Дана', note('Дана нашла работу в пекарне у моста')],
    ['какую роль дали Дане', note('Дане дали роль волка, она в ней рычит')],
    ['что снилось сестре', note('Сестре приснился дом, полный сов')],
    ['где мы жили с Даной', note('Мы с Даной жили на Садовой у вокзала')],
    ['почему Гриша ушел из оркестра', note('Гриша сказал: «Я ушел из оркестра, потому что там холодно»')],
    ['когда я потеряла телефон', note('Телефон потеряла в трамвае, вернули на другой день')],
  ]);
});

test('Ask says that nothing says so, and shows the line as near', async () => {
  const asks = async (question: string, made: Made): Promise<string> => say(await small({ people: PEOPLE, ...made, notes: [...(made.notes ?? []), ['2023-02-02', 'Made soup with leeks']] })(question));
  assert.match(await asks('why did I move to Bergen', chat('Omar Reyes', 'I moved to Bergen because the rent was half', 'Bergen is lovely')), /^\? Nothing here says so/u);
  assert.match(await asks('куда Дана ездила в отпуск', mine('Дана Котова', 'я ездила в отпуск на озеро')), /^\? (?:Прямо об этом здесь не сказано|Здесь об этом ничего не сказано)/u);
  assert.match(await asks('why did I move to Bergen', { ...chat('Omar Reyes', 'I moved to Bergen because the rent was half', 'Bergen is lovely'), notes: [['2019-03-28', 'Moved to Bergen because I missed the sea']] }), /missed the sea/u);
  assert.match(await asks('where did Omar lose his keys', theirs('Omar Reyes', 'lost my keys at the pool')), /pool/u);
});

test('whose thing it is counts where nobody is said to do anything', () => {
  out([
    ['where did Omar go on vacation', mine('Omar Reyes', 'my vacation starts in Turku, three days of rain')],
    ['where did I go on vacation', theirs('Omar Reyes', 'my vacation starts in Turku, three days of rain')],
    ['where did I go on vacation', mine('Omar Reyes', 'your vacation in Turku looks so cold')],
  ]);
  stays([
    ['where did I go on vacation', mine('Omar Reyes', 'my vacation starts in Turku, three days of rain')],
    ['where did Omar go on vacation', theirs('Omar Reyes', 'my vacation starts in Turku, three days of rain')],
    ['where did my brother go on vacation', note("my brother's vacation in Turku, three days of rain")],
  ]);
});

test('a line in my other language, "she" in a chat of two, and a brother nobody spoke of', () => {
  out([
    ['почему я переехала в Берген', note('Hugo moved to Bergen, the rent is half there')],
    ['when did Omar move to Bergen', theirs('Omar Reyes', 'she moved to Bergen in March, alone')],
    ['когда Дана переехала в Берген', mine('Дана Котова', 'она переехала в Берген в марте')],
    ['когда брат заболел', theirs('Дана Котова', 'я заболела, кашляю в шарф')],
    ['where did Hugo and I live', theirs('Priya Nair', 'Omar and I lived above a bakery')],
  ]);
  stays([
    ['почему я переехала в Берген', note('I moved to Bergen because the rent was half')],
    ['when did Omar move to Bergen', mine('Priya Nair', 'Omar moved to Bergen in March, alone')],
    ['когда брат заболел', mine('Дана Котова', 'брат заболел, кашляет в шарф')],
    ['where did Hugo and I live', theirs('Hugo Lind', 'you and I lived above a bakery, remember')],
  ]);
});

test('the jobs of my list are no answer about my brother', async () => {
  const ask = small({ work: [['2019-03', 'Started as designer at Studio North'], ['2021-08', 'Left Studio North']], people: PEOPLE });
  assert.match(say(await ask('когда я уволилась')), /Studio North/u);
  for (const question of ['когда брат уволился', 'когда папа сменил работу', 'когда муж уволился']) assert.doesNotMatch(say(await ask(question)), /Studio North/u, question);
});
