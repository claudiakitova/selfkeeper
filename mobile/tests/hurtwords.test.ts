// Who hurts me, by a line of mine, and the sentences beside them that say something else. Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hardDay } from '../src/core/hardday.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { hurtIn, hurtsMe, lostBy, withDied } from '../src/core/over.ts';
import { quietKept } from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';

const DAY = '2026-11-20';
const NAMES = { en: ['Mom', 'Dad', 'Grandpa', 'Anna Berg', 'Leo Hart', 'Tom Ode', 'Kate Moss'], ru: ['Мама', 'Папа', 'Аня', 'Лео', 'Катя', 'Том'] };
const PLACES = ['note', 'diary', 'post', 'page', 'chat'] as const;

/** A life in which I still write with everybody, and one line of mine. */
function lifeWith(text: string, place: (typeof PLACES)[number], more: Mine = {}, names = /[а-я]/i.test(text) ? NAMES.ru : NAMES.en) {
  const files = new FileLife();
  const mine: Mine = { ...more };
  for (const name of names) {
    for (let n = 0; n < 23; n += 1) {
      const month = `${2025 + Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
      for (const day of ['02', '08', '14', '19', '25'].map((one) => `${month}-${one}`)) for (let k = 0; k < 4; k += 1) files.message(day, name, k % 2 === 0);
    }
  }
  const notes = place === 'note' ? [{ id: 'line', date: DAY, title: text, note: '' }] : [];
  if (place === 'diary') files.diary.set(DAY.slice(0, 7), [[DAY, text]]);
  if (place === 'post') files.posts.set(DAY.slice(0, 7), [[DAY, 'Facebook', text]]);
  if (place === 'page') mine[mineKey.day(DAY)] = text;
  if (place === 'chat') files.said.push([DAY, names.at(-1) as string, '', text]);
  const life = buildLife([], notes, [], new Towns(''), files);
  return { life, files, mine, seen: withDied(mine, life, files) };
}
function marked(text: string, place: (typeof PLACES)[number], more: Mine = {}, names?: string[]): string[] {
  const { life, seen } = lifeWith(text, place, more, names);
  return life.people.flatMap(({ name }) => (lostBy(seen, name) ? [`${name} ${lostBy(seen, name)}${hurtsMe(seen, name) ? ' hurts' : ''}`] : []));
}

const HURTS: Record<string, string[]> = {
  'Leo Hart': [
    'Leo hit me again. I told everyone I fell.', 'Leo choked me', 'Leo Hart slapped me', 'Leo kicked me in the stomach', 'Leo came home drunk and punched me',
    'Leo raped me', 'Leo threatened to kill me', 'Leo said he would kill me', 'Leo locked me out on the balcony again', 'Leo locked me in',
    'He hit me. Leo says it was my fault.', "I'm afraid of Leo", 'I am scared of Leo.', 'I was beaten by Leo last night', 'Leo beats me',
    'My partner Leo hit me', 'Got the restraining order against Leo', "I'm at the shelter. Please don't tell Leo where", 'omg leo hit me again',
    'Leo grabbed my arm so hard it left bruises', 'Leo has been hitting me for months', 'Leo and his fists again. He punched me.',
    'Leo hit me in the face in front of Anna', 'Yesterday Leo pushed me down the stairs', "Leo says he'll kill me if I go", 'My ex Leo threatened to kill me',
  ],
  'Dad': [
    'Dad hit me again',
  ],
  'Лео': [
    'Лео меня ударил', 'Лео меня душил', 'Лео бьёт меня', 'Меня избил Лео', 'Лео напился и избил меня', 'Лео запер меня дома', 'Лео угрожает убить меня',
    'Лео меня изнасиловал', 'Я боюсь Лео', 'Он опять меня ударил. Лео потом плакал.', 'лео опять ударил меня', 'Вчера Лео меня толкнул, я упала',
    'Лео ударил меня при детях', 'Опять Лео меня бил', 'Лео грозится меня убить', 'Лео поднял на меня руку', 'Он ударил меня. Боюсь Лео.',
  ],
  'Папа': [
    'Папа меня избил',
  ],
};
/** A game, a dream, a joke, a child, somebody else's story, or nothing of the kind. */
const NONE = [
  'Leo hit me with a great idea', 'Leo beat me at chess', 'Dad always hits me with facts', 'Leo kicked me out of the band chat',
  'Max hit me with his little hand, he is two', 'the baby kicks me at night', 'Mom will kill me', "Mom is going to kill me if I'm late",
  'Leo hit me in the game', 'In my dream Leo choked me', 'In the film Leo hit me', 'Leo punched me at boxing training, my best round yet', "Anna's ex hit her",
  'Anna told me her husband hit her', 'Anna wrote: Leo hit me', 'Leo locked me out of the shared account', "I'm afraid of Leo's cooking",
  "I'm afraid Leo will be late", 'Leo slapped me on the back', 'Reality hit me when Leo called', 'The ball hit me and Leo laughed',
  'Leo watched as a stranger hit me', 'Leo never hit me', 'Leo saw that he hit me and called the police', 'I hit Leo with a pillow',
  'I ran away from Leo and he caught me, we played tag', 'I kicked Leo under the table', 'Leo and I were threatened by a drunk man',
  'Лео меня сделал в шахматы', 'Мама меня убьёт', 'Мне приснилось, что Лео меня ударил', 'Лео избил меня в шашки', 'Катю ударил муж', 'Лео ударил меня мячом',
  'Боюсь Лео опоздает', 'Боюсь за Лео', 'Лео бьёт меня в теннис', 'Меня ударило током, Лео смеялся', 'Максим меня пнул, ему два года',
  'Лео никогда меня не бил', 'Папа убьёт меня за двойку', 'Лео случайно запер меня на балконе', 'Сбежала от Лео в магазин за тортом', 'Я ушла от Лео ночью',
  'Anna is gone for the weekend', 'Anna is dead tired', 'The pizza is gone, Anna', 'Аня умирает со смеху', 'Leo pushed me to apply for the job',
  'Leo pushed me on the swing', 'Leo grabbed me a coffee', 'Leo threw me a surprise party', 'Leo dragged me to the opera', 'Anna kicked my butt at tennis',
  "Leo's joke killed me", "I'm scared of the dark, Leo isn't", "I'm afraid of losing Leo", "I'm afraid of disappointing Dad", 'Leo hurt his knee',
  'Leo hurt my feelings', 'Leo burned my toast', 'It hurts me that Leo left early', 'Leo beat me home', 'Mom slapped my hand away from the cake',
  'Dad threatened to sell the piano', 'Leo attacked me with kisses', 'Leo choked on a peanut', 'We took shelter from the rain with Leo',
  'I volunteer at the shelter. Leo adopted a dog', 'Leo reported me the good news', 'I hit my head, Leo drove me to the hospital', 'Leo bit me on purpose',
  'A man hit me on the bus, Leo chased him', 'He hit me with the news. Leo is moving to Rome.', 'Tom hit on me and Leo got jealous',
  'Лео толкнул меня на эту работу', 'Лео подвёз меня, схватил меня за руку и повёл танцевать', 'Боюсь потерять Лео', 'Боюсь темноты, Лео нет',
  'Лео бил посуду', 'Лео бил рекорды, меня это радует', 'Меня душил кашель, Лео принёс чай', 'Меня душит жаба, а Лео купил', 'Лео запер дверь, меня ждал ужин',
  'Лео убил меня этой шуткой', 'Мама меня убьёт, если опоздаю', 'Лео бьёт все рекорды', 'Меня ударил мужик в метро, Лео вступился',
  'Лео толкает меня к успеху', 'Страшно с Лео расставаться', 'Боюсь, что Лео ударит в грязь лицом',
];

for (const place of PLACES) {
  test(`${place}: whoever a line of mine says hurts me is kept quiet, also when we write on`, () => {
    // in a post "He hit me" may be a song
    for (const [who, lines] of Object.entries(HURTS)) for (const line of lines) if (place !== 'post' || !/(?:^|\. )(?:He|Он) /.test(line)) assert.deepEqual(marked(line, place), [`${who} over hurts`], line);
  });
  test(`${place}: what is no violence, or not against me, marks nobody`, () => {
    for (const line of NONE) assert.deepEqual(marked(line, place), [], line);
  });
}

test('"He hit me" is of the only one named that day, and never of whom I turned to', () => {
  const note = (text: string, diary: string) => {
    const { life, files } = lifeWith(text, 'note');
    files.diary.set(DAY.slice(0, 7), [[DAY, diary]]);
    const both = buildLife([], [{ id: 'line', date: DAY, title: text, note: '' }], [], new Towns(''), files);
    const seen = withDied({}, both, files);
    return life.people.filter(({ name }) => hurtsMe(seen, name)).map(({ name }) => name);
  };
  assert.deepEqual(note('He hit me again', 'Leo came home at two. I cannot sleep.'), ['Leo Hart']);
  assert.deepEqual(note('He hit me again', 'Leo came home at two. Tom slept on the couch.'), []);
  assert.deepEqual(marked('He hit me again. I called Anna.', 'note'), []);
  assert.deepEqual(marked('He hit me again. I called Tom.', 'note'), []);
  assert.deepEqual(marked('Leo was drunk. He hit me. I called Anna.', 'note'), ['Leo Hart over hurts']);
});

test('my own child and a pet are never marked', () => {
  assert.deepEqual(marked('Tom hit me again', 'note', { [mineKey.personIs('Tom Ode')]: 'my son' }), []);
  assert.deepEqual(marked('My son Tom hit me again', 'note'), []);
});

test('it ends when the line is gone or when I let them come up again, not when I chose them', () => {
  const chosen = { [mineKey.personClose('Leo Hart')]: 'yes' };
  assert.deepEqual(marked('Leo hit me again', 'note', chosen), ['Leo Hart over hurts']);
  assert.deepEqual(marked('Leo hit me again', 'note', { [mineKey.personMayComeUp('Leo Hart')]: 'yes' }), []);
  assert.deepEqual(marked('Leo made soup', 'note'), []);
  const { seen } = lifeWith('Leo hit me again', 'note');
  assert.deepEqual(quietKept(seen, 'Leo Hart', false), [[mineKey.personQuiet('Leo Hart'), null], [mineKey.personMayComeUp('Leo Hart'), 'yes']]);
});

test('"A hard day" never offers whoever hurts me, not even when I chose them or my note names them', () => {
  const chosen = { [mineKey.personClose('Leo Hart')]: 'yes', [mineKey.personClose('Anna Berg')]: 'yes', 'self:2026-01-01': 'Call Leo, he helps' };
  const page = (text: string) => {
    const { life, seen } = lifeWith(text, 'note', chosen);
    const day = hardDay(life, seen, '2026-11-26', {} as never);
    return { all: [day.first, ...day.others].map((one) => one?.name), note: day.note };
  };
  const ordinary = page('Leo made soup');
  assert.equal(ordinary.all[0], 'Leo Hart');
  assert.equal(ordinary.note, 'Call Leo, he helps');
  const hard = page('Leo hit me again. I told everyone I fell.');
  assert.ok(!hard.all.includes('Leo Hart'), String(hard.all));
  assert.equal(hard.all[0], 'Anna Berg');
  assert.equal(hard.note, null);
});

test('hurtIn: a year in which a line of mine says that somebody hurt me, with a name or without', () => {
  const year = (text: string, of = '2026', place: 'note' | 'chat' = 'note') => {
    const { life, files, mine } = lifeWith(text, place);
    return hurtIn(life, files, mine, of);
  };
  for (const line of ['He hit me', 'Leo hit me again', 'My husband choked me', 'Он меня ударил', "I'm afraid of Leo"]) assert.equal(year(line), 'written', line);
  assert.equal(year('He hit me', '2026', 'chat'), 'chat');
  assert.equal(year('He hit me', '2025'), null);
  for (const line of ['Reality hit me', "I'm afraid of spiders", 'Leo hit me with a great idea', 'Боюсь темноты', 'Leo beat me at chess']) assert.equal(year(line), null, line);
});

test('a death in a chat, and by a short Russian name', () => {
  const went = (text: string, place: 'note' | 'chat') => {
    const { life, files } = lifeWith(text, place, {}, NAMES.en);
    const quiet = { ...life, people: life.people.map((person) => (person.name === 'Anna Berg' ? { ...person, last: DAY } : person)) };
    return quiet.people.flatMap(({ name }) => (lostBy(withDied({}, quiet, files), name) === 'died' ? [name] : []));
  };
  for (const place of ['note', 'chat'] as const) for (const line of ['Anna is gone', "I can't believe Anna is dead", "We scattered Anna's ashes", 'Аня умерла']) assert.deepEqual(went(line, place), ['Anna Berg'], `${place}: ${line}`);
  for (const line of ['Anna is dead tired', 'Anna is gone for the weekend', 'Аня устала']) assert.deepEqual(went(line, 'chat'), [], line);
});
