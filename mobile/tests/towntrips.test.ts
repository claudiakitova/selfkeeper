// A town typed without its accent is the same town, a sentence never has a hole where its name should be, and "my first time in X"
// is about a trip. In English and Russian.

import { test } from 'node:test';

import { each, irene, none, small } from './small.ts';

const HOMES: [string, string, string][] = [['Berlin', '2018-01-01', '2026-12-31']];
const TRIPS: [month: string, town: string][] = [['2019-10', 'Kraków'], ['2019-04', 'Málaga'], ['2020-06', 'Zürich'], ['2021-06', 'Reykjavík'], ['2021-09', 'São Paulo'], ['2022-04', 'Gdańsk'], ['2022-07', 'Łódź'], ['2023-03', 'Malmö'], ['2023-08', 'Köln'], ['2024-05', 'Kraków'], ['2025-05', 'Málaga']];
const photos: [string, string][] = [];
for (let year = 2018; year <= 2026; year++) for (let month = 1; month <= 12; month++) for (const day of ['02', '05', '08', '20', '22', '24', '27']) photos.push([`${year}-${String(month).padStart(2, '0')}-${day}`, 'Berlin']);
for (const [month, town] of TRIPS) for (const day of [10, 11, 12]) photos.push([`${month}-${day}`, town]);
const travels = small({ photos, homes: HOMES });

test('towns with and without their accents', async () => {
  await each(travels, [
    ['When was my first trip to Krakow?', /^My first trip to Kraków was to Kraków .*Oct 10 to 12, 2019/u],
    ['When was my first trip to Kraków?', /^My first trip to Kraków was to Kraków .*Oct 10 to 12, 2019/u],
    ['When was my last trip to Krakow?', /May 10 to 12, 2024/u],
    ['When was my last trip to Malaga?', /May 10 to 12, 2025/u],
    ['When was my first trip to Zurich?', /Zürich.*Jun 10 to 12, 2020/u],
    ['When was my first trip to Reykjavik?', /Reykjavík.*Jun 10 to 12, 2021/u],
    ['When was my first trip to Sao Paulo?', /São Paulo.*Sep 10 to 12, 2021/u],
    ['When was my first trip to Gdansk?', /Gdańsk.*Apr 10 to 12, 2022/u],
    ['When was my first trip to Lodz?', /Łódź.*Jul 10 to 12, 2022/u],
    ['When was my first trip to Malmo?', /Malmö.*Mar 10 to 12, 2023/u],
    ['When was my first trip to Koln?', /Köln.*Aug 10 to 12, 2023/u],
    ['Когда была моя первая поездка в Краков?', /10–12 октября 2019/u],
    ['Когда была моя последняя поездка в Малагу?', /10–12 мая 2025/u],
  ]);
});

test('no sentence with a hole where the town should be', async () => {
  const asked = TRIPS.flatMap(([, town]) => {
    const plain = town.normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/gu, 'l').replace(/Ł/gu, 'L');
    return [town, plain].flatMap((name) => [`When was my first trip to ${name}?`, `When was my last trip to ${name}?`, `How many times have I been to ${name}?`, `my first time in ${name}`, `When was I in ${name}?`]);
  });
  await none(travels, [...asked, 'When was my first trip to Tromso?', 'my first time in Tromso', 'When was my first trip to the mountains?'], /\bto (?:was|,|\.|\?)|\s{2,}|\bto $|\bin (?:,|\.)/u);
  await none(travels, ['When was my first trip to Tromso?', 'my first time in Tromso', 'When was my first trip to the mountains?', 'Когда была моя первая поездка в горы?'], /Kraków|Málaga|Краков|Малага|20\d\d/u);
});

test('"my first time in X" is the trip', async () => {
  const [first, last] = [/^My first trip to Lisbon was to Lisbon and Sintra \(Portugal\), Aug 13 to 21, 2021, 9 days\.$/u, /May 14(?: to |–)18, 2026/u];
  await each(irene(), [
    ['When was my first time in Lisbon?', first],
    ['my first time in Lisbon', first],
    ['the first time in Lisbon', first],
    ['When was I in Lisbon for the first time?', first],
    ['When was my first time in Krakow?', /Oct 11 to 14, 2019/u],
    ['When was my last time in Krakow?', last],
    ['мой первый раз в Лиссабоне', /13–21 августа 2021/u],
    ['Когда я была в Лиссабоне в первый раз?', /13–21 августа 2021/u],
    ['мой последний раз в Кракове', /14–18 мая 2026/u],
    ['How was my first trip to Lisbon?', /^The first time, Aug 13–21, 2021, it was Lisbon and Sintra/u],
    ['Как прошла первая поездка в Краков?', /^В первый раз, 11–14 октября 2019/u],
  ]);
});

test('a first time in anything else is no trip', async () => {
  await none(irene(), ['my first time in years', 'my first time in the pottery studio', 'When was my first time in Paris?', 'the last time in Paris', 'my first time in love', 'первый раз в школе', 'мой первый раз в Париже', 'в первый раз в жизни'], /\btrip\b|поездк|Kraków|Lisbon|Краков|Лиссабон/u);
});
