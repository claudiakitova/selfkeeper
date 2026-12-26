// The ways to say that someone died or that it is over, without the word for it, and the sentences beside them that say something else.
// Everybody here is made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { lostBy, withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';

const DAY = '2026-11-20';
const NAMES = { en: ['Mom', 'Dad', 'Grandma', 'Grandpa', 'Anna Berg', 'Leo Hart', 'Tom Ode', 'Kate Moss', 'Nina Vogel'], ru: ['Мама', 'Папа', 'Бабушка', 'Дедушка', 'Аня', 'Лео', 'Катя', 'Том', 'Нина'] };
const PLACES = ['note', 'diary', 'page', 'chat'] as const;

const DIED: Record<string, string[]> = {
  'Mom': [
    "Mom didn't wake up", 'Mom didn’t wake up.', "Mom's heart stopped", 'We lost Mom', 'Mom never woke up after the surgery', "They couldn't save Mom",
    'Cancer took Mom', 'Mom is in a better place', 'Mom left us last night', 'Mom went peacefully', 'Mom was killed in a crash',
    "Mom didn't survive the accident", 'Mom took her last breath at six',
  ],
  'Мама': [
    'Мамы не стало', 'Мама ушла. Тихо, во сне.', 'Маму не спасли', 'Мама не проснулась', 'Сердце мамы остановилось', 'Мамино сердце остановилось',
    'Мама ушла из жизни', 'Мама ушла от нас', 'Не спасли маму', 'Маму не удалось спасти', 'Мамы больше нет с нами', 'У мамы остановилось сердце',
    'Мама не выжила', 'Рак забрал маму', 'Потеряла маму', 'Мамы нет больше с нами',
  ],
};
const PARTED: Record<string, string[]> = {
  'Leo Hart': [
    'Leo and I are not together anymore', 'Leo is my ex now', 'Leo ended it today', "Leo and I aren't together anymore", 'Leo and I are over',
    'I ended it with Leo', 'Leo broke up with me', 'Leo left me', 'Leo walked out on me', 'Leo and I went our separate ways', 'Leo left me for someone else',
    'Leo filed for divorce', 'I left Leo', 'I’m leaving Leo', 'Leo and I parted ways', 'Leo and I decided to split up', 'My ex Leo called again',
    'Leo wants a divorce', 'I kicked Leo out', 'Leo stopped loving me',
  ],
  'Лео': [
    'Лео меня бросил', 'Мы с Лео больше не вместе', 'Я ушла от Лео', 'Лео ушёл от меня', 'Мы с Лео разбежались', 'У нас с Лео всё кончено',
    'Лео собрал вещи и ушёл', 'Лео меня больше не любит', 'Лео подал на развод', 'Выгнала Лео', 'Лео - мой бывший', 'Мы с Лео решили расстаться',
    'Лео меня разлюбил', 'Я ухожу от Лео', 'Мы с Лео разъехались', 'Между мной и Лео всё кончено',
  ],
};
/** Somebody else's loss, a film, a plant, a phone, a team, or nothing of the kind. */
const NONE = [
  'Leo left me the car keys', 'Leo left me a note on the fridge', 'Leo left me two slices of cake', 'Leo and I broke up the old fence for firewood',
  "Anna's mom died", "Anna's mom didn't wake up", 'Kate lost her mom', 'Tom and Kate broke up', 'Tom and Kate are not together anymore',
  'Kate told me she and Tom broke up', 'We lost Mom in the supermarket, found her at the cheese', 'My phone died', "The basil didn't survive the winter",
  'We lost the final', "Mom didn't make it to dinner", "Mom missed the bus and didn't make it", 'Leo left the keys', 'Leo left for work',
  'Leo and I are done with the dishes', 'Leo and I are not together at the party', "The hero didn't wake up in the film", "Mom almost didn't wake up",
  "Mom's heart is fine", 'Leo and I are not speaking French anymore', 'I left Leo at the station', 'Leo ended the call', 'I left work late today',
  'Leo walked out of the kitchen', 'Mom lost her keys', 'Mom slipped on the ice', 'Mom took the last piece', 'Leo wants out of the car',
  'Anna met someone else at the party', 'Mom killed the spider', 'Leo is my example', 'The battery gave out, Mom called later', 'Leo broke it',
  'I broke it to Leo gently', 'My heart stopped when Mom called', 'Leo and I decided to break early', "They couldn't save the plant",
  'The game took Dad two hours', 'у Кати умер дед', 'У Кати не стало мамы', 'Катя с Томом расстались', 'Они с Томом больше не вместе', 'Мама ушла в магазин',
  'Мама ушла. Тихо стало дома', 'Маму не спасли от уборки', 'Мама не проснулась от будильника', 'Лео ушёл на работу', 'Лео бросил курить', 'Лео бросил мяч',
  'Фикус не выжил', 'Потеряла маму в магазине', 'Потеряли маму, нашлась у сыра', 'Мамы нет дома', 'Мы с Лео не вместе едем', 'Я ушла от Кати в семь',
  'Мы с Лео разошлись в два часа ночи', 'Мы с Лео разошлись по домам', 'Лео хочет спать', 'Мамино сердце радуется', 'Молока больше нет',
  'В фильме мама не проснулась', 'Лео собрал вещи в отпуск', 'Лео встретил другую команду', 'Мама разбила чашку', 'Мой бывший начальник Том звонил',
  'Лео не любит меня будить', 'Мама чуть не умерла со смеху', 'Телефон умер', 'Команда проиграла', 'Мама не выжила бы без кофе', 'Лео съехал с горки',
  'Папа ушёл тихо, чтобы не разбудить', 'Мама потеряла очки', 'Мама убила паука',
];

/** Whom one line of mine takes out of what comes up by itself. I write with all of them to this day, but the one it is about went silent. */
function lost(text: string, who: string, place: (typeof PLACES)[number]): string[] {
  const russian = /[а-я]/i.test(text);
  const files = new FileLife();
  const mine: Mine = {};
  for (const name of russian ? NAMES.ru : NAMES.en) {
    for (let n = 0; n < 23; n += 1) {
      const month = `${2025 + Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
      for (const day of ['02', '08', '14', '19', '25'].map((one) => `${month}-${one}`)) {
        if (name === who && day > DAY) continue;
        for (let k = 0; k < 4; k += 1) files.message(day, name, k % 2 === 0);
        files.replies.push([day, name, 'Good soup', 'I made too much', day]);
      }
    }
  }
  const notes = [{ id: 'home', date: '2025-02-01', title: russian ? 'Съехалась с Лео' : 'Moved in with Leo', note: '' }];
  if (place === 'note') notes.push({ id: 'line', date: DAY, title: text, note: '' });
  if (place === 'diary') files.diary.set(DAY.slice(0, 7), [[DAY, text]]);
  if (place === 'page') mine[mineKey.day(DAY)] = text;
  if (place === 'chat') files.said.push([DAY, russian ? 'Нина' : 'Nina Vogel', '', text]);
  const life = buildLife([], notes, [], new Towns(''), files);
  const seen = withDied(mine, life, files);
  return life.people.flatMap(({ name }) => (lostBy(seen, name) ? [`${name} ${lostBy(seen, name)}`] : []));
}

for (const place of PLACES) {
  test(`${place}: that someone died, in other words`, () => {
    for (const [who, lines] of Object.entries(DIED)) for (const line of lines) assert.deepEqual(lost(line, who, place), [`${who} died`], line);
  });
  test(`${place}: that it is over, in other words`, () => {
    for (const [who, lines] of Object.entries(PARTED)) for (const line of lines) assert.deepEqual(lost(line, who, place), [`${who} over`], line);
  });
  test(`${place}: what is somebody else's, or nothing of the kind`, () => {
    for (const line of NONE) assert.deepEqual(lost(line, '', place), [], line);
  });
}

test('"left me" and a time is a parting, "left me" and a thing is not', () => {
  for (const line of ['Leo left me last night', 'Leo left me two days before my birthday', 'Leo left me the day before the wedding', 'Leo left me the same week']) assert.deepEqual(lost(line, 'Leo Hart', 'note'), ['Leo Hart over'], line);
  for (const line of ['Leo left me the last piece', 'Leo left me his bike', 'Leo left me 40 euros']) assert.deepEqual(lost(line, 'Leo Hart', 'note'), [], line);
});
