// Days over a number, the worst night, and how old someone was on a trip: counted, or said to be what can't be counted yet, and not
// answered with an average or another day. In English and Russian.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { each, irene, none, say, small } from './small.ts';

const files: FileLife = sampleFromJson(JSON.parse(readFileSync(new URL('../src/data/sample-life.json', import.meta.url), 'utf8'))).files;
const all = (kind: 'steps' | 'sleep') => [...files[kind].values()].flatMap((month) => [...month]) as [string, number][];

test('days over so many steps are counted one by one', async () => {
  const steps = all('steps');
  const [over, in2025] = [steps.filter(([, n]) => n > 10000), steps.filter(([day, n]) => n > 10000 && day.startsWith('2025'))];
  assert.deepEqual([over.length, in2025.length], [16, 13]);
  const [en, rus] = ['I walked more than 10,000 steps on 16 days, the last of them May 18, 2026: 10,784. My step counts here start on Jan 1, 2024.', 'Больше 10 000 шагов было 16 дней, последний 18 мая 2026: 10 784. Мои шаги здесь записаны с 1 января 2024.'];
  await each(irene(), [
    ['How many days did I walk more than 10000 steps?', en],
    ['How many days did I walk over 10,000 steps?', en],
    ['How often did I walk more than 10k steps?', en],
    ['On how many days did I walk more than 10 thousand steps?', en],
    ['How many days with more than 10,000 steps were there?', en],
    ['How many days did I walk more than 10,000 steps in 2025?', 'In 2025 I walked more than 10,000 steps on 13 days, the last of them Apr 18, 2025: 13,555.'],
    ['How many days did I hit 10,000 steps last year?', /^In 2026 I walked at least 10,000 steps on 3 days/u],
    ['How many times did I walk 20,000 steps?', /^No day here has at least 20,000 steps\. The most was on May 16, 2026: 15,474\./u],
    ['How many days did I walk less than 3000 steps?', /^No day here has fewer than 3,000 steps\. The least was on /u],
    ['Сколько дней я прошла больше 10000 шагов?', rus],
    ['сколько дней было больше 10 тысяч шагов', rus],
    ['Сколько дней я прошла больше 10 000 шагов в 2025 году?', 'В 2025 году больше 10 000 шагов было 13 дней, последний 18 апреля 2025: 13 555.'],
    ['Сколько раз я прошла 20000 шагов?', /^Не меньше 20 000 шагов здесь не было ни в один день\. Больше всего было 16 мая 2026: 15 474\./u],
  ]);
});

test('nights too', async () => {
  const short = all('sleep').filter(([, n]) => n < 360);
  assert.equal(short.length, 24);
  await each(irene(), [
    ['How many nights did I sleep less than 6 hours?', 'I slept less than 6 hours on 24 nights, the last of them the night before May 31, 2024: 5 h 55 min. My sleep records here start on Jan 1, 2024.'],
    ['How many nights with less than 6 hours of sleep?', /^I slept less than 6 hours on 24 nights/u],
    ['Сколько ночей я спала меньше 6 часов?', 'Меньше 6 часов сна было 24 ночи, последняя на 31 мая 2024: 5 ч 55 мин. Мой сон здесь записан с 1 января 2024.'],
    ['How many nights did I sleep more than 12 hours?', /^No night here has more than 12 hours\. The most was the night before Nov 6, 2025: 8 h 20 min\./u],
  ]);
});

test('without steps, for another unit or another thing nothing is counted', async () => {
  await none(irene(), ['How many days did I walk for more than 2 hours?', 'How many days did I work more than 8 hours?', 'How many days did I walk in May 2026?', 'How many steps did I walk in 2025?', 'How many days did I spend in Lisbon?', 'How many messages did I send on more than 10 days?', 'How many times did I see Leo more than once?', 'Сколько дней я работала больше 8 часов?', 'Сколько дней я была в Лиссабоне?', 'Сколько раз я писала Анне больше 10 сообщений?'], /more than \d|at least \d|(?:больше|меньше) \d/iu);
  await none(small({ notes: [['2024-05-06', 'Walked to the sea']] }), ['How many days did I walk more than 10000 steps?', 'Сколько дней я прошла больше 10000 шагов?'], /\d+ days|\d+ дн/u);
});

test('the worst and the best night of sleep is one night', async () => {
  const [en, best, rus] = [/^I slept the least the night before May 26, 2024: 5 h 1 min\./u, /^I slept the longest the night before Nov 6, 2025: 8 h 20 min\./u, /^Самая короткая ночь была на 26 мая 2024: 5 ч 1 мин\./u];
  await each(irene(), [
    ['What was my worst night of sleep?', en],
    ['What was my shortest night?', en],
    ['my worst night', en],
    ['What was my best night of sleep?', best],
    ['What was my worst night of sleep in 2025?', /^In 2025 I slept the least the night before /u],
    ['худшая ночь сна', rus],
    ['какая ночь была самая короткая', rus],
    ['лучшая ночь сна', /^Самая длинная ночь была на 6 ноября 2025/u],
    // a month or a year is asked for by its name
    ['What was my worst month of sleep?', /May 2024/u],
  ]);
  await none(irene(), ['What was the best night of my life?', 'What was my best night with Leo?', 'best night out', 'лучшая ночь в моей жизни', 'What is a good night?'], /I slept|Самая (?:длинная|короткая) ночь/u);
});

test('how old someone was on a trip', async () => {
  await each(irene(), [
    ['How old was Grandpa when we went to Krakow?', 'Grandpa was 92 in May 2026. From a note of mine, Jun 18, 2023.'],
    ['How old was Grandpa on our trip to Kraków?', /^Grandpa was 92 in May 2026\./u],
    ['How old was Grandpa when I was in Japan?', /^Grandpa was 91 in April 2025\./u],
    ['Сколько лет было дедушке, когда мы были в Кракове?', 'Дедушка: 92 года (Краков, май 2026).'],
    ['сколько лет было дедушке когда мы ездили в краков', 'Дедушка: 92 года (Краков, май 2026).'],
    ['How old was Mom when we went to Lisbon?', '? The year Mom was born isn’t here, so I can’t count that yet.'],
    ['How old was Grandpa when we went to Paris?', '? That trip isn’t here, so I can’t count that.'],
    ['How old was Grandpa when he went to school?', '? I can’t count that yet.'],
    ['Сколько лет было дедушке, когда я пошла в школу?', '? Это я пока не могу посчитать.'],
    ['How old is Grandpa?', /^Grandpa is 93, and turns 94 on June 18\./u],
    ['How old was Grandpa in 2020?', /^Grandpa turned 87 on June 18, 2020\./u],
  ]);
  // several trips to one town, and nothing of mine says on which of them they were
  const trips: [string, string][] = [];
  for (let year = 2018; year <= 2026; year++) for (let month = 1; month <= 12; month++) for (const day of ['02', '05', '08', '20', '22', '24', '27']) trips.push([`${year}-${String(month).padStart(2, '0')}-${day}`, 'Berlin']);
  for (const month of ['2019-10', '2024-05']) for (const day of [10, 11, 12]) trips.push([`${month}-${day}`, 'Kraków']);
  const ask = small({ photos: trips, notes: [['2023-06-18', 'Grandpa turned 90']], people: ['Grandpa'] });
  assert.match(say(await ask('How old was Grandpa when we went to Krakow?')), /^Grandpa was 86 in October 2019 and 90 in May 2024\./u);
});
