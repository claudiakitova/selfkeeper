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
    'We buried Mom today', 'We buried my mom today', 'We buried Mom on Friday', "Mom's burial was today",
    'We are left without Mom', 'I have no mom anymore', "We don't have Mom anymore",
  ],
  'Мама': [
    'Мамы не стало', 'Мама ушла. Тихо, во сне.', 'Маму не спасли', 'Мама не проснулась', 'Сердце мамы остановилось', 'Мамино сердце остановилось',
    'Мама ушла из жизни', 'Мама ушла от нас', 'Не спасли маму', 'Маму не удалось спасти', 'Мамы больше нет с нами', 'У мамы остановилось сердце',
    'Мама не выжила', 'Рак забрал маму', 'Потеряла маму', 'Мамы нет больше с нами',
    'Мы сироты, теперь и мама', 'Остались без мамы', 'Я осталась без мамы.', 'Мы теперь без мамы', 'У меня больше нет мамы',
  ],
  'Mom and Dad': [
    'I am an orphan now, first Dad and then Mom', "First Dad, then Mom. I'm an orphan.", 'I became an orphan this week, after Dad now Mom too',
    'Mom and Dad are both gone',
  ],
  'Мама and Папа': [
    'Я теперь сирота, сначала папа, потом мама', 'Сначала папа, теперь мама. Я осиротела.',
  ],
  'Dad': [
    'They turned off the machines and Dad was gone in a minute', 'They switched off the ventilator. Dad was gone by noon.', 'They took Dad off life support',
    'The machines were turned off and Dad was gone',
  ],
  'Папа': [
    'Папу отключили от аппаратов', 'Отключили аппараты, и папа ушёл через минуту', 'Врачи отключили папу от аппарата',
  ],
};
const PARTED: Record<string, string[]> = {
  'Leo Hart': [
    'Leo and I are not together anymore', 'Leo is my ex now', 'Leo ended it today', "Leo and I aren't together anymore", 'Leo and I are over',
    'I ended it with Leo', 'Leo broke up with me', 'Leo left me', 'Leo walked out on me', 'Leo and I went our separate ways', 'Leo left me for someone else',
    'Leo filed for divorce', 'I left Leo', 'I’m leaving Leo', 'Leo and I parted ways', 'Leo and I decided to split up', 'My ex Leo called again',
    'Leo wants a divorce', 'I kicked Leo out', 'Leo stopped loving me',
    'Leo took his things. We are done.', "Leo came for his things. It's over.", 'Leo moved his stuff out. We are finished.',
    "Leo collected all his things. We're through.", 'I asked Leo to leave and he did', 'I told Leo to move out', 'I told Leo to pack his bags',
    'I finally asked Leo to leave.', 'Leo and I are no more', "Leo and I, that's it.", 'It is the end of Leo and me', 'Leo and I are a thing of the past',
    'Leo is with someone else now', 'Leo moved in with another woman', 'Leo ran off with someone else', 'Leo packed his bags and walked out on me',
    'Leo slammed the door and walked out on me', 'Leo took the dog and left me', 'Leo packed up and broke up with me',
    'Leo and I are getting divorced', 'Leo and I got divorced', 'Leo and I are getting a divorce', 'Leo and I separated last week',
    'I ran away from Leo', 'I filed for divorce from Leo', 'Leo packed while I was at work. He is not coming back.', 'I escaped from Leo with one bag',
  ],
  'Лео': [
    'Лео меня бросил', 'Мы с Лео больше не вместе', 'Я ушла от Лео', 'Лео ушёл от меня', 'Мы с Лео разбежались', 'У нас с Лео всё кончено',
    'Лео собрал вещи и ушёл', 'Лео меня больше не любит', 'Лео подал на развод', 'Выгнала Лео', 'Лео - мой бывший', 'Мы с Лео решили расстаться',
    'Лео меня разлюбил', 'Я ухожу от Лео', 'Мы с Лео разъехались', 'Между мной и Лео всё кончено',
    'Лео забрал вещи. Между нами всё кончено.', 'Лео вывез свои вещи. Всё кончено.', 'Лео забрал свои вещи и ушёл. Это конец.',
    'Я попросила Лео уйти, и он ушёл', 'Попросила Лео съехать', 'Я выставила Лео за дверь', 'Я велела Лео собрать вещи и уйти', 'Мы с Лео всё',
    'Мы с Лео - всё.', 'У нас с Лео всё.', 'Мы с Лео всё, конец', 'Лео от меня ушёл к другой', 'Лео от меня ушёл', 'От меня ушёл Лео',
    'Лео теперь живёт с другой', 'Лео собрал вещи и бросил меня', 'Лео хлопнул дверью и ушёл от меня', 'Лео забрал кота и ушёл к другой',
    'Мы с Лео расстались', 'мы с лео расстались вчера', 'Мы с Лео вчера расстались', 'Мы расстались с Лео', 'Мы с Лео развелись', 'Мы с Лео разошлись',
    'мы с лео больше не вместе',
    'Я ушла от Лео ночью, с кошкой', 'Сбежала от Лео', 'Подала на развод с Лео',
  ],
  'Аня': [
    'Мы с Аней больше не общаемся', 'Аня со мной больше не разговаривает', 'Я больше не общаюсь с Аней',
  ],
  'Anna Berg': [
    "Anna and I don't talk anymore", 'I stopped talking to Anna', 'Anna and I are no longer speaking',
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
  'Mom said we buried the cat', 'Mom buried the tulip bulbs', 'Leo is buried in work', 'Leo and I buried the hatchet', 'Dad buried the treasure in the sand', 'Tom and Kate are getting divorced',
  'We are done with the dishes', 'Leo took his things to the laundry', 'Leo and I painted the fence. We are done.', 'Leo took his things out of the car',
  'Leo came for his things and stayed for tea', 'Tom took his bag. We are done packing.', 'Лео забрал вещи из химчистки', 'Лео забрал свои вещи с дачи',
  'Лео собрал вещи в поездку', 'I asked Leo to leave the window open', 'I asked Leo to leave me a key', 'I told Leo to move out of the way',
  'I asked Leo to leave early and he did', 'I told Leo to pack his bags for Rome', 'Anna asked Leo to leave', 'Попросила Лео уйти с дороги',
  'Попросила Лео собрать вещи в поездку', 'Выставила Лео счёт', 'Мы с Лео всё съели', 'Мы с Лео всё успели', 'С Лео всё хорошо', 'Мы с Лео всё ещё ждём',
  'Мы с Лео всё, что было, раздали', 'It is the end of the film', "That's it for today", 'Лео от меня ушёл поздно', 'Лео от меня ушёл в восемь',
  'Лео от меня ушёл домой', 'Лео играет теперь с другой командой', 'Leo is with someone else at the meeting', 'Leo danced with another woman',
  'Mom talked with someone else', 'Anna is an orphan', "I'm an orphan now. Anna helps me with the papers.", "Mom and Dad are away, I'm an orphan until Sunday",
  'I play an orphan, first Dad and then Mom came to see it', 'Mom and Dad are gone for the weekend', 'Котёнок сирота, мама его кормит',
  'Мама с папой уехали, я сирота до воскресенья', 'Остались без мамы на выходные', 'Остались без мамы, она в отпуске', 'Остались без света',
  'Мы сегодня без мамы', 'We left without Mom', 'We were left without Mom for the weekend', 'I have no idea, ask Mom',
  "We don't have Mom over anymore on Mondays", 'They turned off the lights and Dad was gone in a minute', 'Dad turned off the washing machine',
  'Dad was gone in a minute', 'Dad was taken off the ventilator and breathes on his own', 'Папа отключил воду', 'Папу отключили от аппарата, дышит сам',
  'Папу отключили от интернета', 'Leo packed his bags and walked out onto the beach', 'Leo took the dog and left me the leash',
  'Leo packed his bags and left for Rome', 'Лео взял ключи и ушёл за хлебом', 'Лео собрал вещи и ушёл на поезд', 'Мы с Лео расстались у метро',
  'Мы с Лео чуть не расстались', 'мы с лео разошлись в два часа ночи', 'Мы с Лео развелись бы, если бы не ты', 'Мы с Аней не общаемся на работе по-русски',
  'Мы с Аней больше не общаемся', "Anna and I don't talk anymore", "Anna and I don't talk about work anymore", "I don't talk to strangers",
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
        if (who.split(' and ').includes(name) && day > DAY) continue;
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
  return life.people.flatMap(({ name }) => (lostBy(seen, name) ? [`${name} ${lostBy(seen, name)}`] : [])).sort();
}
const both = (who: string, as: string) => who.split(' and ').map((name) => `${name} ${as}`).sort();

for (const place of PLACES) {
  test(`${place}: that someone died, in other words`, () => {
    for (const [who, lines] of Object.entries(DIED)) for (const line of lines) assert.deepEqual(lost(line, who, place), both(who, 'died'), line);
  });
  test(`${place}: that it is over, in other words`, () => {
    for (const [who, lines] of Object.entries(PARTED)) for (const line of lines) assert.deepEqual(lost(line, who, place), both(who, 'over'), line);
  });
  test(`${place}: what is somebody else's, or nothing of the kind`, () => {
    for (const line of NONE) assert.deepEqual(lost(line, '', place), [], line);
  });
}

test('"left me" and a time is a parting, "left me" and a thing is not', () => {
  for (const line of ['Leo left me last night', 'Leo left me two days before my birthday', 'Leo left me the day before the wedding', 'Leo left me the same week']) assert.deepEqual(lost(line, 'Leo Hart', 'note'), ['Leo Hart over'], line);
  for (const line of ['Leo left me the last piece', 'Leo left me his bike', 'Leo left me 40 euros']) assert.deepEqual(lost(line, 'Leo Hart', 'note'), [], line);
});

test('"Anna and I don\'t talk anymore" says something only while neither of us has written since', () => {
  for (const place of PLACES) {
    for (const [line, name] of [["Anna and I don't talk anymore", 'Anna Berg'], ['Мы с Аней больше не общаемся', 'Аня']]) {
      assert.deepEqual(lost(line, name, place), [`${name} over`], line);
      assert.deepEqual(lost(line, '', place), [], line);
    }
  }
});
