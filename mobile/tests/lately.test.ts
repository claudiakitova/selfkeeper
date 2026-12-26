// "Where have I been lately?", «Куда я ездила в последнее время?» (src/core/lately.ts): trips and towns, never the newest line I wrote.
// Irene and everyone here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { whereLately } from '../src/core/lately.ts';
import { each, irene, none, small } from './small.ts';

const LAST = 'My last trip was to Kraków (Poland), May 14–18, 2026, 5 days.';
const LAST_RU = 'Моя последняя поездка: Краков (Польша), 14–18 мая 2026, 5 дней.';

test('what asks where I was in the last months, and what asks something else', () => {
  for (const one of ['Where have I been lately?', 'where was i lately', 'Where did I go recently?', 'were have i been latley', 'So, where have we been recently?', "Where've I been lately?", 'Lately, where have I been?', 'Where have I been in the last few months?',
    'Where have I been traveling lately?', 'which cities did i visit recenlty', 'What places have I been to lately?', 'Where did I take photos lately?', 'Where have I been these days?', 'Where have I lately been?',
    'Где я была в последнее время?', 'Куда я ездила в последнее время?', 'где я был недавно', 'В последнее время где я бывала?', 'Куда мы ездили за последние несколько месяцев?', 'А где я в последнее время была?', 'В каких городах я была недавно?'])
    assert.equal(whereLately(one), 'where', one);
  for (const one of ['Did I travel lately?', 'Have I been anywhere recently?', 'Was I away lately?', 'any trips lately', 'What trips did I take recently?', 'Did I take any trips recently?', 'My recent trips', 'Did I go anywhere nice lately?',
    'Ездила ли я куда-нибудь недавно?', 'Я куда-нибудь ездил в последнее время?', 'Были ли у меня поездки в последнее время?', 'Какие поездки были недавно?', 'мои недавние поездки'])
    assert.equal(whereLately(one), 'trips', one);
  for (const one of ['Where has Anna been lately?', 'Where have you been lately?', 'Where have Leo and I been lately?', 'Where have I been working lately?', 'Where did I go wrong lately?', 'Where did I eat lately?', 'Where have I been lately with Leo?',
    'Where did I put my keys recently?', 'Where have I been sleeping lately?', 'How have I been lately?', 'What have I been doing lately?', 'Where have I been?', 'Where was I last month?', 'Where was I in May 2026?', 'Where did I live recently?',
    'Did I go to the gym lately?', 'Have I been happy lately?', 'Was I away from work lately?', 'Where did May go recently?', 'Where was I born?', 'Did I travel with Anna lately?', 'My last trip', 'Where will I go?', 'lately', '',
    'Где Лео был в последнее время?', 'Где мы с Лео были в последнее время?', 'Где я ела в последнее время?', 'Куда я дела ключи недавно?', 'Как я была в последнее время?', 'Где я работала в последнее время?', 'Где я родилась?', 'Где я была?', 'Где я в последнее время?',
    'Где я жила недавно?', 'Куда пропала Аня в последнее время?', 'Была ли я счастлива в последнее время?', 'Ходила ли я в зал в последнее время?', 'Где я была в мае?'])
    assert.equal(whereLately(one), null, one);
});

test('home by my photos and my last trip when there was none lately', async () => {
  await each(irene(), [
    ...['Where have I been lately?', 'Where was I lately?', 'Where did I go recently?', 'were have i been latley'].map((q): [string, string] => [q, `In November 2026 I was at home in Berlin, by my photos. ${LAST}`]),
    ...['Где я была в последнее время?', 'Куда я ездила в последнее время?'].map((q): [string, string] => [q, `В ноябре 2026, судя по фото: Берлин (мой дом). ${LAST_RU}`]),
    ['Did I travel lately?', `No trip from the last three months is here. ${LAST}`], ['Ездила ли я куда-нибудь недавно?', `За последние три месяца поездок здесь нет. ${LAST_RU}`],
    // these stay as they were
    ['Where was I in May 2026?', /^In May 2026 I went to Kraków/], ['What was my last trip?', /^My last trip was to Kraków/], ['Where did I live recently?', /I lived in Berlin/], ['What did I do recently?', /First frost/],
  ]);
  // a trip of these months comes first
  await each(irene({}, '2026-06-10'), [
    ['Where have I been lately?', 'Lately I went to Kraków (Poland), May 14–18, 2026, 5 days. Otherwise I was at home in Berlin, by my photos.'],
    ['Где я была в последнее время?', 'Недавняя поездка: Краков (Польша), 14–18 мая 2026, 5 дней. В остальное время, судя по фото: Берлин (мой дом).'],
  ]);
  // my copy ends before these months: that is said, and not that I stayed home
  await each(irene({}, '2027-04-10'), [
    ['Where have I been lately?', `Nothing here says where I was in the last three months. My latest photos with a place are from November 2026, from Berlin. ${LAST}`],
    ['Где я была в последнее время?', `О последних трёх месяцах здесь нет ни поездок, ни фото с местом. Последние фото с местом: ноябрь 2026, Берлин. ${LAST_RU}`],
  ]);
});

const [HOME, OSLO, AWAY]: [string, string][][] = [
  ['2026-08-02', '2026-09-12', '2026-10-20', '2026-11-09', '2026-12-01', '2026-12-20'].map((day): [string, string] => [day, 'Berlin']),
  ['2026-11-13', '2026-11-14', '2026-11-15'].map((day): [string, string] => [day, 'Oslo']), [['2026-12-05', 'Lisbon'], ['2026-12-06', 'Lisbon']],
];
const homes: [string, string, string][] = [['Berlin', '2019-01', '']];

test('several trips, no trip at all, no photos, and a history of places', async () => {
  await each(small({ photos: [...HOME, ...OSLO, ...AWAY], homes }), [
    ['Where have I been lately?', 'Lately I went to Lisbon (Portugal), Dec 5–6, 2026, 2 days, and to Oslo (Norway), Nov 13–15, 2026, 3 days. Otherwise I was at home in Berlin, by my photos.'],
    ['Did I travel recently?', /^Lately I went to Lisbon/], ['Какие поездки были недавно?', /^Недавние поездки: Лиссабон \(Португалия\), 5–6 декабря 2026, 2 дня; Осло/],
  ]);
  await each(small({ photos: HOME, homes }), [['Where have I been lately?', 'From November to December 2026 I was at home in Berlin, by my photos.'], ['Any trips lately?', 'No trip from the last three months is here. From November to December 2026 I was at home in Berlin, by my photos.'], ['Где я была недавно?', 'С ноября по декабрь 2026, судя по фото: Берлин (мой дом).']]);
  await each(small({ visits: [['2026-11', 'Berlin'], ['2026-11', 'Potsdam']], posts: [['2026-11-20', 'First snow on the balcony.']], homes }), [['Where have I been lately?', 'In November 2026 I was at home in Berlin and in Potsdam, by my location history.']]);
  // over New Year both years are said
  await each(small({ photos: [...HOME, ['2027-01-02', 'Berlin']], homes }), [['Where have I been lately?', 'From November 2026 to January 2027 I was at home in Berlin, by my photos.']]);
  await each(small({ posts: [['2026-12-20', 'First snow on the balcony.']] }), [['Where have I been lately?', '? Nothing here says where I was in the last three months.'], ['Где я была в последнее время?', '? О последних трёх месяцах здесь нет ни поездок, ни фото с местом.']]);
});

test('a trip in a time I handle with care, or with something hard in it, is not brought up, nor denied by an older one', async () => {
  for (const life of [small({ photos: [...HOME, ...OSLO, ['2026-03-02', 'Lisbon'], ['2026-03-03', 'Lisbon']], homes, mine: { 'care:2026-11': 'yes' } }), small({ photos: [...HOME, ...OSLO, ['2026-03-02', 'Lisbon'], ['2026-03-03', 'Lisbon']], homes, notes: [['2026-11-14', 'My aunt died']] })]) {
    await each(life, [['Did I travel lately?', 'There is a trip from these months in My story.'], ['Ездила ли я куда-нибудь недавно?', 'Поездка этих месяцев есть в «Моей истории».'], ['Where have I been lately?', /at home in Berlin, by my photos\.$/]]);
    await none(life, ['Where have I been lately?', 'Did I travel lately?', 'Где я была в последнее время?', 'Ездила ли я куда-нибудь недавно?'], /Oslo|Осло|Lisbon|Лиссабон|aunt|No trip|поездок здесь нет/u);
  }
});

test('where somebody was, or where I ate, is not answered with the newest line', async () => {
  await none(irene(), ['Where has Anna been lately?', 'Where have you been lately?', 'Where have I been working lately?', 'Where have Leo and I been lately?', 'Where did I eat lately?', 'Где Лео был в последнее время?'], /First frost|guess what|So beautiful|Did you eat/u);
  // one that says a place, or what was asked, still is
  await each(small({ diary: [['2026-12-12', 'Danced at the old harbor hall.']], people: ['Anna Berg'], said: [['2026-12-10', 'Anna Berg', 'Anna Berg', 'We are in Lisbon until Friday']] }), [['Where did I dance lately?', /harbor hall/], ['Where has Anna been lately?', /Lisbon/]]);
});
