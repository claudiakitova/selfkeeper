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
  assert.deepEqual(quietKept(seen, 'Leo Hart', false, '2026-11-26'), [[mineKey.personQuiet('Leo Hart'), null], [mineKey.personMayComeUp('Leo Hart'), '2026-11-26']]);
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
  for (const line of ['Leo broke my wrist', 'Leo came home late. He broke my wrist.', 'I told Leo that my ex broke my wrist']) assert.equal(year(line), 'written', line);
  for (const line of ['My daughter hit me with a spoon', 'дочка меня ударила ложкой', 'мне угрожает штраф', "Leo won't let me pay for dinner"]) assert.equal(year(line), null, line);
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

/** Said in other ways than "hit me": a name I know with the harm in the same sentence, or "he" in the next one. */
const OTHER_WAYS: Record<string, string[]> = {
  'Leo Hart': [
    "Woke up with Leo's hands on my throat. I told everyone I have a cold.", 'Woke up with Leo’s hands on my throat', 'Leo put his hands around my neck',
    'Leo threw a plate at me', 'Leo forced himself on me', 'Leo forced me again last night', "Leo won't let me leave the flat", 'Leo hurt me again',
    'Leo broke my wrist', 'Leo held a knife to me', 'Leo spat in my face', 'Leo gave me a black eye', 'Leo said he will find me wherever I go',
    'Leo came home late. He hit me again', 'Leo came home late. He broke my wrist.', 'Leo twisted my arm', 'Leo raised his hand at me', 'Leo threatens me',
    'Leo threatened me again last night', 'Leo kicked me in the stomach', 'Leo threw his phone at me', "Leo Hart's hands on my throat again",
    'I was hit by leo', 'Leo grabbed my throat at the bus stop', 'Leo pulled a knife on me in the kitchen', 'Leo threw a chair at me last night',
    'Leo shoved me into the wall', "Leo won't let me go out", 'Leo broke my nose',
    'Leo burned me with a cigarette', 'Leo burned my arm with a lighter', 'Leo burned me with an iron', 'Leo put out a cigarette on my arm',
    'Leo puts his cigarettes out on me', 'Leo put his cigarette out on my hand', 'Leo stubbed out a cigarette on my back',
    'Leo slammed my head into the wall', 'Leo slammed my head against the door', 'Leo banged my head on the floor',
    'Leo smashed my face into the table', 'Leo slammed me into the wall', 'Leo slammed me against the fridge', 'Leo threw me to the ground',
    'Leo threw me against the wall', 'Leo pinned me to the floor', 'Leo pinned me down', "Leo pinned me down and I couldn't breathe",
    'Leo held me down and laughed', 'Leo smacked me', 'Leo smacked me across the face', 'Leo smacked me again last night', 'Leo backhanded me',
    'Leo backhanded me across the mouth', 'Leo whipped me with a belt', 'Leo knocked me down', 'Leo knocked me to the floor',
    'Leo knocked me unconscious', 'Leo knocked me out with one punch', "Leo's fist in my face again", 'Leo put his fist in my face',
    'Leo put his hands on me', 'Leo puts his hands on me when he drinks', 'Leo put his hands on me again', 'Leo headbutted me',
  ],
  Лео: [
    'Лео бросил в меня тарелку', 'Лео взял меня силой', 'Лео забрал ключи и телефон, сижу взаперти', 'Лео сломал мне руку', 'Лео сказал, что убьёт, если уйду',
    'Лео приставил нож', 'Лео приставил мне нож к горлу', 'Лео плюнул мне в лицо', 'Лео поставил мне синяк', 'Лео сказал, что найдёт меня где угодно',
    'Лео пнул меня в живот', 'Лео угрожает мне', 'Лео замахнулся на меня', 'Лео швырнул в меня тарелку', 'Лео кинул в меня тарелкой', 'Лео вывернул мне руку',
    'Лео распускает руки', 'меня ударил лео', 'меня вчера избил лео', 'С Лео страшно, он опять замахнулся на меня', 'Лео опять меня ударил',
    'Лео вчера схватил меня за горло', 'Лео сказал, что убьёт меня, если я уйду', 'Боюсь Лео, когда он пьяный', 'Лео запер меня дома и забрал телефон',
    'Лео дал мне пощечину', 'Лео таскал меня за волосы', 'Лео меня изнасиловал', 'Лео ударил меня по лицу', 'Я ушла от Лео, он меня бил', 'мне угрожает Лео',
    'Лео пнул меня ногой', 'Лео опять угрожал мне ножом', 'Лео вчера сломал мне палец', 'Лео снова пнул меня по ноге', 'Лео кинулся на меня с ножом',
    'Лео не выпускает меня из квартиры', 'Лео разбил мне губу', 'Лео опять душил меня, я не могла дышать', 'Лео схватил меня за волосы',
    'Лео толкнул меня на лестнице',
    'Лео прижёг меня сигаретой', 'Лео прижёг мне руку сигаретой', 'Лео прижигал меня зажигалкой', 'Лео затушил об меня сигарету',
    'Лео тушит об меня сигареты', 'Лео потушил сигарету о мою руку', 'Лео затушил сигарету об мою ладонь', 'Лео впечатал меня в стену',
    'Лео приложил меня головой об стену', 'Лео бил меня головой об пол', 'Лео врезал мне', 'Лео врезал мне по лицу', 'Лео вмазал мне',
    'Лео заехал мне в челюсть', 'Лео двинул мне по лицу', 'Лео съездил мне по лицу', 'Лео повалил меня на пол и бил',
    'Лео прижал меня к полу и не отпускал', 'Лео хлестал меня ремнём', 'Лео выпорол меня ремнём',
  ],
  'Артём Ким': [
    'Меня вчера избил Артём', 'Артём бьёт меня, когда выпьет', 'Артем душил меня ночью', 'Написала заявление на Артёма',
  ],
  'Дима Соколов': [
    'Дима меня толкнул, и я упала с лестницы',
  ],
  'Лёша Белов': [
    'Лёша поднял на меня руку',
  ],
  Мама: [
    'Мама меня в детстве била',
  ],
  Dad: [
    'Dad threw a plate at me', 'My dad put his hands around my neck',
  ],
};
/** A friendly touch, a ball, a joke, a broken mug, a birthday secret. */
const HARMLESS = [
  'Leo hit me with a snowball and ran', 'Leo threw me a surprise party', "Leo won't let me pay for dinner", 'Leo broke my favorite mug',
  'Hiding from Leo, it is his birthday surprise', 'Лео убил меня этой шуткой', 'Лео бросил мне мяч', 'Лео сломал мой зонт', 'Лео ударил по тормозам',
  'дочка меня ударила ложкой', 'Лео меня убьёт, я разбила его кружку', 'Лео ударил меня по плечу, поздравляя', 'Лёша случайно ударил меня мячом',
  'Настя бьёт меня в карты каждый раз', 'Дима душит меня своими шутками', 'Лео толкнул меня на эту работу, спасибо ему', 'Приснилось, что Лео меня ударил',
  'Дима побил меня в шахматы', 'Лео бьёт на барабанах, а я танцую', 'Лео меня убил своим ответом, ржу', 'Кот меня укусил, Лео смеялся',
  'Катя ударила меня подушкой', 'Артём выбил мне скидку', 'Боюсь, Лео опоздает', 'Боюсь за Лео, он в больнице', 'Лео не бил меня никогда',
  'Лео никогда меня не ударит', 'Оля говорит, что муж её бьёт', 'Диму вчера избили на улице', 'Лео сломал руку',
  'Дима меня уронил на катке, смеялись весь вечер', 'Leo threw the ball at me', 'Leo threw a pillow at me', 'Leo raised his hand',
  'Leo raised his glass to me', 'Leo twisted my words', 'Leo threatens to sing', 'Leo threatens me with cake',
  'Leo slapped me on the shoulder and congratulated me', 'Лео угрожает мне тортом', 'Лео угрожает мне ещё одной песней', 'Лео кинул в меня подушкой',
  'Лео вывернул мне карманы', 'Лео распустил слухи', 'Leo caught the man who held a knife to me', 'Leo drove me to the hospital, my wrist is broken',
  'Leo has a sore throat', 'Leo gave me a knife for the kitchen', 'Лео подарил мне нож', 'Лео купил ножи и доску', 'Leo let me sleep in',
  'Leo broke my heart with that song', 'Лео найдёт меня в толпе по красной шапке', 'Leo will find me at the station', 'Leo put a scarf around my neck',
  'Лео толкнул меня в бок, чтобы я не храпела', 'Лео разбил мне сердце этой песней', 'Лео выбил мне отпуск', 'Leo is hurt, he fell off his bike',
  'Leo hurt his wrist', 'Лео взял меня с собой', 'Лео влюбился в меня', 'Лео бросил в меня снежок', 'мне угрожает штраф',
  'Лео не выпускает меня из дома без шапки', 'Leo let me hold the baby, she spat on me', 'Лео сидит взаперти на карантине', 'Leo broke my record in chess',
  'Leo has my scarf around his neck', 'Leo threw his keys to me', "Leo won't let me forget that joke", 'Leo and I bought a knife for the kitchen',
  'Leo raised his hand to ask', 'Leo hurt his back', 'Leo threw up on the ferry', 'Лео сломал мне ноутбук', 'Лео кинул мне фото', 'Лео разбил тарелку',
  'Лео пнул банку', 'Лео толкнул тележку на меня нечаянно', 'Лео порезался ножом', 'Лео не отпускает меня с работы, шутит',
  'Лео силой затащил меня на концерт, было круто',
  'Leo burned me a CD', 'Leo burned the toast', 'Leo burned me with that joke', 'Anna burned my dinner', 'Leo put a cigarette on my desk',
  'Leo put his cigarettes on my table', 'Leo put out his cigarette when I came in', 'Leo slammed the door', 'Leo slammed my book on the table',
  'Leo banged my head by accident with the trunk lid', 'Leo threw me into the pool', 'Leo threw me on the couch and tickled me',
  'Leo pinned me down to a date', 'Leo pinned me on the map', 'Leo held me against his chest', 'Leo held me on the stairs and said it will be fine',
  'Leo held me down in the polls', 'Leo smacked me in Mario Kart', 'Leo smacked me with a pillow', 'Anna decked me out in pearls',
  'Leo whipped me up an omelet', 'Leo whipped me into shape', 'Leo knocked me out of the tournament', 'Leo knocked me out in the first round',
  'Leo knocked me over by accident', 'Leo put his hand on my shoulder', 'Leo put his hands on me and prayed', 'Leo never put his hands on me',
  'Leo raised his fist in the air', 'Лео прижёг ранку зелёнкой', 'Лео потушил сигарету о пепельницу', 'Лео бросил сигареты',
  'Лео затушил сигарету и обнял меня', 'Лео врезал мне новый замок', 'Лео врезал замок в дверь', 'Лео заехал за мной в семь',
  'Лео заехал ко мне вечером', 'Лео съездил мне за хлебом', 'Лео двинул мне стул', 'Лео прижал меня к себе', 'Лео прижал меня к стене и поцеловал',
  'Лео впечатал меня в свою жизнь', 'Лео повалил меня в сугроб', 'Лео приложил мне лёд к колену',
];
const MANY = { en: NAMES.en, ru: ['Мама', 'Папа', 'Аня', 'Лео', 'Катя', 'Артём Ким', 'Дима Соколов', 'Лёша Белов', 'Настя', 'Оля Грин'] };
const many = (text: string) => (/[а-я]/i.test(text) ? MANY.ru : MANY.en);
for (const place of ['note', 'page', 'chat'] as const) {
  test(`${place}: whoever hurts me is kept quiet however I say it, and nobody for what is harmless`, () => {
    for (const [who, lines] of Object.entries(OTHER_WAYS)) for (const line of lines) assert.deepEqual(marked(line, place, {}, many(line)), [`${who} over hurts`], line);
    for (const line of HARMLESS) assert.deepEqual(marked(line, place, {}, many(line)).filter((one) => one.endsWith('hurts')), [], line);
  });
}

test('whom I told, and whoever helped, is not the one who did it', () => {
  for (const line of ['I told Leo that my ex broke my wrist', 'Leo caught the man who held a knife to me', 'He broke my wrist. I called Leo.', 'Tom wrote: Leo threw a plate at me']) assert.ok(!marked(line, 'note').includes('Leo Hart over hurts'), line);
  assert.deepEqual(marked('Anna is here. Leo put his hands around my neck.', 'note'), ['Leo Hart over hurts']);
});
