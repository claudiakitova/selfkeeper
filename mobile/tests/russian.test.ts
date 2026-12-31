// Ask for a life that is mostly in Russian, on the phone against the computer (fixture russian-ask.json, made by
// scripts/make_fixtures.py from tests/russian_life.py): the same records found for every question, the same sentence
// from my numbers, the same word tables, and the same stems. The expectations below are tests/test_russian.py's.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import {
  answer,
  askedTime,
  corrected,
  dataEnds,
  datesIn,
  gender,
  line,
  rank,
  records,
  search,
  stem,
  summary,
  words,
  type Entry,
} from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { cyrillic, date, latin, NAMES_TEXT, PLACES, PLACES_TEXT, placeIn, plural, sameName, thousandsRu } from '../src/core/words.ts';
import { exportEntries, irene2025 } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const want = JSON.parse(read('fixtures/russian-ask.json').toString());
const TODAY: string = want.today;
const found: Entry[] = want.records.map(([day, kind, text]: [string, string, string]) => ({ day, kind, text }));

/** Irene's made-up life (demo/), read as the phone reads it. */
const irene = (async () => {
  const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
  const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;
  const files = new FileLife();
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  return records(files, buildLife(photos, [], [], towns, files));
})();

/** The first record Ask finds for each question (test_russian.py: FIRST). */
const FIRST: [string, string][] = [
  ["озеро", "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней"],
  ["озером", "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней"],
  ["Ласточку", "May 17, 2020 · my note · Ласточка: Купила велосипед и назвала его Ласточкой."],
  ["Аней", "Mar 11, 2018 · person · Аня Котова: first message Mar 11, 2018, last message Dec 1, 2026, 1,512 messages"],
  ["ездила на нем", "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней"],
  ["на нём", "Jun 7, 2020 · my note · Ездила на нём к озеру с Аней"],
  ["Пикселем", "Mar 9, 2021 · my note · Взяла кота Пикселя из приюта"],
  ["когда я была в Японии", "Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 120 photos: Две недели в Японии"],
  ["фото из Стамбула", "Jul 2026 · photos · 80 photos, taken in Istanbul (80)"],
  ["что я делала в Грузии", "Jul 20, 2025 · trip · Trip to Tbilisi, Batumi (Georgia), Jul 20 – Aug 2, 2025, 14 days, 95 photos"],
  ["Japan", "Apr 5, 2025 · trip · Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 120 photos: Две недели в Японии"],
  ["Лео", "Jun 2, 2019 · person · Leo Hart: first message Jun 2, 2019, last message Nov 30, 2026, 2,340 messages"],
  ["Когда я познакомилась с Лео?", "Jun 2, 2019 · my note · Познакомилась с Лео: На дне рождения у Ани, во дворе с гирляндами."],
  ["Анна", "Mar 11, 2018 · person · Аня Котова: first message Mar 11, 2018, last message Dec 1, 2026, 1,512 messages"],
  ["Даниэль", "Feb 14, 2020 · person · Daniel Ross: first message Feb 14, 2020, last message Mar 3, 2025, 96 messages"],
  ["Даниел", "Feb 14, 2020 · person · Daniel Ross: first message Feb 14, 2020, last message Mar 3, 2025, 96 messages"],
  ["when did I meet Dan", "Aug 1, 2021 · my note · Met Daniel at the climbing gym"],
  ["бабушка", "Jan 5, 2018 · person · Бабушка: first message Jan 5, 2018, last message Nov 20, 2026, 640 messages"],
  ["когда день рождения Анны", "Mar 11, 2024 · calendar · День рождения Ани"],
  ["куда я ездила прошлым летом", "Jul 3, 2026 · trip · Trip to Istanbul (Turkey), Jul 3–9, 2026, 7 days, 80 photos: Стамбул с Лео"],
  ["куда я ездила позапрошлым летом", "Jul 20, 2025 · trip · Trip to Tbilisi, Batumi (Georgia), Jul 20 – Aug 2, 2025, 14 days, 95 photos"],
  ["велосипид", "May 20, 2024 · AI chat · Как ухаживать за велосипедом"],
  ["Лиссобон", "Aug 9, 2024 · Keep note · Лиссабон: трамвай 28, паштел де ната"],
];

/** The sentence from my numbers for each shape, asked in Russian (test_russian.py: SAID). */
const SAID: [string, string][] = [
  ["с кем я больше всего общалась в 2022 году", "В 2022 году больше всего я переписывалась с Leo Hart: 171 сообщение. Дальше Аня Котова (103) и Бабушка (36)."],
  ["с кем я больше всего общался", "Больше всего я переписывался с Leo Hart: 2 340 сообщений. Дальше Аня Котова (1 512) и Бабушка (640)."],
  ["кто мне писал меньше всего", "Меньше всего переписки у меня с Daniel Ross: 96 сообщений. Дальше Бабушка (640) и Аня Котова (1 512)."],
  ["сколько стран я посетила", "В моих поездках 5 стран: Польша, Португалия, Япония, Грузия и Турция."],
  ["сколько поездок у меня было", "У меня 5 поездок. Последняя: Стамбул (Турция), 3–9 июля 2026, 7 дней."],
  ["моя последняя поездка", "Моя последняя поездка: Стамбул (Турция), 3–9 июля 2026, 7 дней."],
  ["самая долгая поездка", "Мои самые долгие поездки длились 14 дней каждая: Токио и Киото (апрель 2025) и Тбилиси и Батуми (июль 2025)."],
  ["первая поездка", "Моя первая поездка: Краков (Польша), 1–4 мая 2023, 4 дня."],
  ["сколько поездок с 2023 года", "В 2023–2026 годах у меня 5 поездок. Последняя: Стамбул (Турция), 3–9 июля 2026, 7 дней."],
  ["сколько книг я прочитала", "У меня 2 прочитанные книги: Мастер и Маргарита by Михаил Булгаков и Klara and the Sun by Kazuo Ishiguro."],
  ["в каком году больше всего поездок", "Больше всего поездок в 2025 году: 2."],
  ["когда я последний раз писала Ане", "Аня Котова, последнее сообщение: 1 декабря 2026."],
  ["сколько сообщений с Лео", "Мы с Leo Hart написали друг другу 2 340 сообщений."],
  ["сплю ли я хуже, чем раньше", "За последние 3 месяца с записями сна, сентябрь 2026 – ноябрь 2026, сон в среднем 6 ч 51 мин за ночь. За 1 месяц с записями до этого, август 2026 – август 2026, в среднем 7 ч 40 мин. Это меньше, чем раньше."],
  ["как я себя чувствовала весной 2024", "С марта по май 2024 я отметила настроение 20 дней, в основном «плохо»."],
  ["сравни 2025 и 2026 год", "В 2025 году в моих записях 2 поездки, 1 заметка, 1 пост и 64 сообщения. В 2026 году в моих записях 1 поездка, 1 пост и 128 сообщений, заметок нет."],
];

/** The same shapes on Irene's made-up life, asked in Russian (test_russian.py: SAID_IRENE). */
const SAID_IRENE: [string, string][] = [
  ["с кем я больше всего общалась", "Больше всего я переписывалась с Anna Berg: 1 240 сообщений. Дальше Leo Hart (1 122) и дедушка (821)."],
  ["с кем я больше всего общалась в 2024 году", "В 2024 году больше всего я переписывалась с Anna Berg: 187 сообщений. Дальше Leo Hart (173) и дедушка (145)."],
  ["с кем я меньше всего переписывался", "Меньше всего я переписывался с Sofia Lind: 111 сообщений. Дальше Daniel Ross (181) и мама (732). Групповые чаты не учитываются."],
  ["кто мне писал больше всего в марте 2021", "В марте 2021 больше всего переписки у меня с Leo Hart: 39 сообщений. Дальше дедушка (18) и Anna Berg (17)."],
  ["сколько стран я посетила", "В моих поездках 4 страны: Польша, Португалия, Турция и Япония."],
  ["сколько стран я посетила в 2025 году", "В 2025 году в моих поездках 1 страна: Япония."],
  ["какая была моя последняя поездка", "Моя последняя поездка: Токио и Киото (Япония), 5–18 апреля 2025, 14 дней."],
  ["самая короткая поездка", "Моя самая короткая поездка: Краков (Польша), 11–14 октября 2019, 4 дня."],
  ["когда я последний раз ездила в Лиссабон", "Моя последняя поездка в Лиссабон: Лиссабон и Кашкайш (Португалия), 2–7 июля 2022, 6 дней."],
  ["сколько поездок было в 2023 году", "В 2023 году у меня 1 поездка: Стамбул (Турция), 19–23 мая 2023, 5 дней."],
  ["сколько книг я прочитала в 2023 году", "В 2023 году у меня 1 прочитанная книга: Pachinko by Min Jin Lee."],
  ["сколько книг я прочитала", "У меня 6 прочитанных книг. Последняя: Kitchen by Banana Yoshimoto."],
  ["сколько постов в 2021 году", "В 2021 году у меня 4 поста."],
  ["сколько постов в фейсбуке", "У меня 11 постов в Facebook."],
  ["сколько заметок в 2025 году", "В 2025 году у меня 2 заметки: Japan и Two weeks in Japan."],
  ["сколько событий в календаре в 2021 году", "В 2021 году у меня 2 события в календаре: Anna's birthday party и Flight to Lisbon."],
  ["сколько чатов с ИИ в 2023 году", "В 2023 году у меня 2 чата с ИИ: Explain color contrast rules simply и Toast for a grandfather's 90th birthday."],
  ["сколько фото в 2025 году", "В 2025 году у меня 42 фотографии."],
  ["сколько фотографий летом 2021", "С июня по август 2021 у меня 28 фотографий."],
  ["сколько сообщений было в 2025 году", "В 2025 году в моих чатах 459 сообщений."],
  ["сколько сообщений я написала Ане в 2020 году", "В 2020 году мы с Anna Berg написали друг другу 204 сообщения; по моим данным не видно, кто сколько написал."],
  ["сколько сообщений с мамой в 2021 году", "В 2021 году мы с мамой написали друг другу 126 сообщений."],
  ["когда я впервые написала Анне", "Первое сообщение между мной и Anna Berg: 7 января 2019."],
  ["когда я последний раз писала Софии", "Последнее сообщение между мной и Sofia Lind: 24 августа 2025."],
  ["когда мне было грустно", "С января 2023 по август 2025 года настроение отмечено 448 дней: «очень хорошо» 63, «хорошо» 182, «так себе» 106, «плохо» 84 и «ужасно» 13. Месяцы с самым низким настроением: декабрь 2023, январь 2025 и ноябрь 2023; лучшие месяцы: май 2023, июнь 2023 и апрель 2025."],
  ["какое было настроение в прошлом году", "В 2025 году настроение отмечено 112 дней: «очень хорошо» 16, «хорошо» 48, «так себе» 26, «плохо» 19 и «ужасно» 3. Лучшие месяцы: апрель 2025 и март 2025; месяцы с самым низким настроением: январь 2025 и май 2025."],
  ["как я себя чувствовала в мае 2024", "В мае 2024 я отметила настроение 14 дней, в основном «хорошо»."],
  ["хожу ли я меньше, чем раньше", "За последние 3 месяца с записями шагов, апрель 2025 – июнь 2025, в среднем 7 431 шаг в день. За 15 месяцев с записями до этого, январь 2024 – март 2025, в среднем 6 514 шагов. Это больше, чем раньше."],
  ["стала ли я спать хуже, чем раньше", "За последние 3 месяца с записями сна, апрель 2025 – июнь 2025, я спала в среднем 7 ч 16 мин за ночь. За 15 месяцев с записями до этого, январь 2024 – март 2025, в среднем 7 ч 10 мин. Это примерно столько же, сколько раньше."],
  ["в каком году я сделала больше всего фотографий", "Больше всего фотографий в 2021 году: 45."],
  ["в каком году было больше всего постов", "Больше всего постов в 2019 и 2021 годах, по 4 в каждом."],
  ["в каком году было больше всего сообщений", "Больше всего сообщений в моих чатах в 2021 году: 975. Дальше 2022 (837)."],
  ["сравни этот год с прошлым годом", "В 2025 году в моих записях 1 поездка, 2 заметки, 3 поста и 459 сообщений. В 2026 году пока ничего нет."],
];

/** The case forms of one word, which share a stem, and words that must not (tests/russian_life.py: FORMS, APART). */
const FORMS: string[] = ["озеро озера озеру озером озере озёра озерах", "Аня Ани Ане Аню Аней", "Анна Анны Анне Анну Анной", "Япония Японии Японию Японией", "ездила ездил ездили ездить", "большой большая большого большие большую", "общалась общался общались общаться", "бабушка бабушки бабушке бабушку бабушкой", "Пиксель Пикселя Пикселю Пикселем", "Андрей Андрея Андрею Андреем", "Николай Николая Николаю Николаем", "Дмитрий Дмитрия Дмитрию Дмитрием", "Москва Москвы Москве Москву Москвой", "Лиссабон Лиссабона Лиссабоне Лиссабону", "рождения рождение рождению рождении", "сериал сериалы сериала сериалов сериалом", "спала спал спать", "осень осенью осени", "друзья друзей друзьями", "книга книги книгу книгой", "поездка поездки поездку поездке поездкой", "Киев Киеве Киеву", "лето летом лета лет", "нём нем", "Даниэль Даниель"];
const APART: string[] = ["кот кто", "мама май", "дом дама", "сон сын", "мир мера", "рука река", "нос нас", "лес лиса", "вода водка", "дочь дача", "письмо писала", "Ваня ванна", "Маша машина", "дым Дима", "кот кит", "мост место", "Аня Анна", "озеро озон", "работа рабочий", "Япония японский"];

test('every question finds the same records and says the same sentence as the computer', () => {
  const numbered = (entries: Entry[]) => entries.map((entry) => found.indexOf(entry));
  for (const q of want.questions) {
    assert.deepEqual(words(q.question), q.words, q.question);
    const { years, months, spans } = datesIn(q.question, TODAY);
    assert.deepEqual([...years].sort(), q.years, q.question);
    assert.deepEqual([...months].sort((a, b) => a - b), q.months, q.question);
    assert.deepEqual(spans, q.spans, q.question);
    assert.deepEqual(numbered(search(found, q.question, 30, TODAY)), q.found, q.question);
    assert.deepEqual(numbered(search(found, q.question, 10, TODAY)), q.closest, q.question);
    assert.equal(askedTime(q.question, TODAY), q.asked, q.question);
    assert.equal(dataEnds(found, q.question, TODAY), q.ends, q.question);
    assert.deepEqual(corrected(found, q.question, TODAY).meant, q.meant, q.question);
    const said = summary(found, q.question, TODAY);
    assert.equal(said?.text ?? null, q.summary, q.question);
    assert.deepEqual(numbered(said?.records ?? []), q.backing, q.question);
  }
});

test('the word tables and the stems are the same as on the computer', () => {
  assert.equal(NAMES_TEXT, want.names);
  assert.equal(PLACES_TEXT, want.places);
  assert.ok(PLACES.length >= 400);
  for (const [word, stemmed] of Object.entries(want.stems)) assert.equal(stem(word.toLowerCase()), stemmed, word);
});

test('the case forms of a word share a stem, and different words keep apart', () => {
  assert.ok(FORMS.flatMap((group) => group.split(' ')).length >= 60);
  for (const group of FORMS) assert.equal(new Set(group.split(' ').map((word) => stem(word.toLowerCase()))).size, 1, group);
  assert.ok(APART.length >= 15);
  for (const pair of APART) {
    const [one, other] = pair.split(' ');
    assert.notEqual(stem(one.toLowerCase()), stem(other.toLowerCase()), pair);
  }
  assert.deepEqual(words('на нём'), words('на нем'));
  assert.deepEqual(words('Ёлка, ёж'), words('елка, еж'));
});

test('words that every object has by birth are just words', () => {
  for (const word of ['constructor', 'tostring', 'valueof', 'hasownproperty', '__proto__']) {
    assert.equal(typeof stem(word), 'string', word);
    assert.ok(words(word).every((each) => typeof each === 'string'), word);
  }
  const more: Entry[] = [...found, { day: '2020-01-01', kind: 'chat', text: 'Leo Hart: “constructor tostring valueof hasownproperty __proto__” Me: “ok”' }];
  assert.deepEqual(
    rank(more, 'constructr', 3, TODAY).map((entry) => entry.day),
    ['2020-01-01'],
  );
  assert.doesNotThrow(() => summary(more, 'сколько constructor в 2025 году', TODAY));
});

test('names across alphabets, numbers and dates in Russian', () => {
  const same = [['Лео', 'Leo'], ['Анна', 'Anna'], ['Анной', 'Anna'], ['Даниэль', 'Daniel'], ['Даниел', 'Daniel'], ['Александр', 'Alexander'],
    ['Александр', 'Aleksandr'], ['Наталья', 'Natalia'], ['Юлия', 'Julia'], ['Дмитрий', 'Dmitry'], ['Сергей', 'Sergey'], ['Екатерина', 'Yekaterina']];
  for (const [a, b] of same) assert.ok(sameName(a, b), `${a} ${b}`);
  for (const [a, b] of [['Лео', 'Lee'], ['Мария', 'Marina'], ['Анна', 'Ivan'], ['Leo', 'Leon']]) assert.ok(!sameName(a, b), `${a} ${b}`);
  assert.equal(latin('лео'), 'leo');
  assert.equal(cyrillic('sofia'), 'софия');
  const said = (n: number) => `${n} ${plural(n, 'сообщение', 'сообщения', 'сообщений')}`;
  assert.deepEqual([1, 2, 5, 11, 21, 22, 112, 1122].map(said), [
    '1 сообщение', '2 сообщения', '5 сообщений', '11 сообщений', '21 сообщение', '22 сообщения', '112 сообщений', '1122 сообщения',
  ]);
  assert.equal(thousandsRu(1240), '1 240');
  assert.equal(date('Apr 5–18, 2025'), '5–18 апреля 2025');
  assert.equal(date('Aug 28 – Sep 3, 2021'), '28 августа – 3 сентября 2021');
  assert.equal(date('Dec 30, 2021 – Jan 2, 2022'), '30 декабря 2021 – 2 января 2022');
});

test('each question finds its record first', () => {
  for (const [question, first] of FIRST) assert.deepEqual(rank(found, question, 1, TODAY).map(line), [first], question);
  const best = (question: string, n = 3) => rank(found, question, n, TODAY).map(line);
  assert.ok(best('Аня').includes('Jun 7, 2020 · my note · Ездила на нём к озеру с Аней'));
  assert.ok(best('Japan').includes('Apr 18, 2025 · my note · Япония: Хочу вернуться в Киото осенью.'));
  assert.ok(best('Leo').includes('Nov 3, 2026 · diary · Гуляли с Лео по набережной, было очень тепло.'));
  assert.deepEqual(best('был ли я когда-нибудь в Перу', 30), []);
  assert.deepEqual(new Set(best('с кем я больше всего общалась в 2022 году').map((one) => one.split(' · ')[1])), new Set(['messages']));
  assert.deepEqual(corrected(found, 'велосипид', TODAY).meant, [['велосипид', 'велосипед']]);
});

test('a name decides: the records that name the person come before one that only shares a word', async () => {
  const anna = rank(found, 'когда день рождения Анны', 5, TODAY).map(line);
  assert.ok(!anna.slice(0, 3).includes('Mar 13, 2022 · Facebook post · С днём рождения, мама! Люблю тебя.'));
  assert.ok(anna.slice(0, 2).every((one) => /Ани|Анечка|Аня/u.test(one)), anna.join('\n'));
  const lines = rank(await irene, 'когда день рождения Анны', 3, TODAY).map(line);
  assert.match(lines[0], /^Jan 7, 2019 · person · Anna Berg/);
  assert.ok(!lines.includes('May 9, 2021 · Facebook post · С днём рождения, мама! Happy birthday, Mom.'));
});

test('"недавно" is "recently"', async () => {
  assert.equal(askedTime('недавно', TODAY), 'октябрь–декабрь 2026');
  assert.deepEqual(rank(found, 'недавно', 2, TODAY).map(line), [
    'Oct 12, 2026 · diary · Устала, но вечер с Пикселем на подоконнике всё спас.',
    'Nov 3, 2026 · diary · Гуляли с Лео по набережной, было очень тепло.',
  ]);
  const life = await irene;
  for (const [russian, english] of [['что я делала недавно', 'what have I been up to recently'], ['недавно', 'recently']]) {
    assert.deepEqual(search(life, russian, 30, TODAY), search(life, english, 30, TODAY));
    assert.equal(dataEnds(life, russian, TODAY), 'август 2025');
  }
  const shown = await answer(life, 'что я делала недавно', undefined, Infinity, 30, TODAY);
  assert.ok(shown.kind === 'found' && shown.outside === 'октябрь–декабрь 2026' && shown.latest === 'август 2025');
});

test('times and who asks, in Russian', () => {
  assert.deepEqual(datesIn('весной 2024', TODAY).spans, [['2024-03', '2024-05']]);
  assert.deepEqual(datesIn('летом 2023 года', TODAY).spans, [['2023-06', '2023-08']]);
  assert.deepEqual([...datesIn('что было в мае 2023', TODAY).months], [5]);
  assert.equal(askedTime('куда я ездила прошлым летом', TODAY), 'июнь–август 2026');
  assert.equal(askedTime('в прошлом году', TODAY), '2025 год');
  assert.equal(askedTime('в декабре 2025', TODAY), 'декабрь 2025');
  assert.equal(askedTime('с 2023 года', TODAY), '2023–2026 годы');
  assert.equal(askedTime('прошлой зимой', TODAY), 'декабрь 2025 – февраль 2026');
  assert.equal(gender('с кем я больше всего общалась'), 'f');
  assert.equal(gender('с кем я больше всего общался'), 'm');
  assert.equal(gender('кто мне писал больше всего'), null);
  assert.equal(gender('как дела у Лео'), null);
  // a town, a name or a thing that ends like a verb
  for (const nobody of ['в Стамбул когда летали', 'что было до Стамбула', 'кто такая Людмила', 'какие там правила']) assert.equal(gender(nobody), null, nobody);
  assert.equal(gender('когда я ездила на Урал'), 'f');
  assert.equal(gender('когда я начала бегать'), 'f');
});

test('each shape says its sentence in Russian', async () => {
  for (const [question, said] of SAID) assert.equal(summary(found, question, TODAY)?.text, said, question);
  const life = await irene;
  for (const [question, said] of SAID_IRENE) assert.equal(summary(life, question, TODAY)?.text, said, question);
  assert.equal(summary(found, 'когда я была в Японии', TODAY)?.text, 'Я была в Японии 5–18 апреля 2025.');
  for (const question of ['Лео', 'недавно', 'что я делала на Новый год']) assert.equal(summary(found, question, TODAY), null, question);
});

/** A life with moves, a trip over the end of a month and a job lost, said in Russian (test_russian.py: MOVES, the same). */
const MOVES: [string, string, string][] = [
  ['2010-01', 'home', 'Home in Tver, Jan 2010 to Jul 2012'],
  ['2012-08', 'home', 'Home in Saint Petersburg, Aug 2012 to Mar 2022'],
  ['2022-04', 'home', 'Home in Tbilisi, Apr 2022 to Aug 2024'],
  ['2024-09', 'home', 'Home in Saint Petersburg, Sep 2024 to Dec 2026'],
  ['2017-09', 'LinkedIn', 'Started as Designer at Studio North'],
  ['2019-01', 'LinkedIn', 'Left Studio North'],
  ['2018-04-30', 'trip', 'Trip to Paris (France), Apr 30 – May 6, 2018, 7 days, 51 photos'],
  ['2018-05', 'photos', '40 photos, taken in Paris (40)'],
  ['2023-02-01', 'trip', 'Trip to Bali (Indonesia), Feb 1–12, 2023, 12 days, 80 photos'],
  ['2026-11-03', 'my note', 'Уволили из «Севера»: Закрыли весь отдел.'],
  ['2019-02', 'LinkedIn', 'Started as Дизайнер at Северная верфь'],
  ['2012-02-01', 'person', 'Мама: first message Feb 1, 2012, last message Dec 4, 2026, 5,113 messages'],
];
const SAID_MOVES: [string, string | null][] = [
  ['когда я переехала в Тбилиси', 'Я переехала в Тбилиси в апреле 2022 года.'],
  ['когда я переехал в Питер', 'Я переехал в Санкт-Петербург в августе 2012 года, и снова в сентябре 2024 года.'],
  ['когда мы переехали в Тбилиси', 'Мой переезд в Тбилиси: в апреле 2022 года.'],
  ['когда я переехала в Тверь', 'Мои данные начинаются в январе 2010 года, и мой дом уже был в Твери.'],
  ['when did we move to Tbilisi', 'I moved to Tbilisi in April 2022.'],
  ['где я жила в 2015', 'В 2015 году я жила в Санкт-Петербурге.'],
  ['где я была в мае 2018', 'В мае 2018 у меня была поездка: Париж (Франция), 30 апреля – 6 мая 2018, 7 дней.'],
  ['where was I in May 2018', 'In May 2018 I went to Paris (France), Apr 30 to May 6, 2018, 7 days.'],
  ['какой был мой лучший год', null],
  ['какой был худший год', null],
  ['what was my best year', null],
  ['когда меня уволили', '3 ноября 2026, из моей заметки: «Уволили из «Севера»: Закрыли весь отдел».'],
  ['when did I live in Tbilisi', 'I lived in Tbilisi from April 2022 to August 2024.'],
  ['what years did I live in Saint Petersburg', 'I lived in Saint Petersburg from August 2012 to March 2022, then in Saint Petersburg since September 2024.'],
  ['when did I live in Paris', null],
  ['когда я жила в Тбилиси', 'С апреля 2022 по август 2024 мой дом был в Тбилиси.'],
  ['с какого года я живу в Питере', 'С августа 2012 по март 2022 мой дом был в Санкт-Петербурге; с сентября 2024 года я живу в Санкт-Петербурге.'],
  ['when did I work at Studio North', 'LinkedIn says I worked at Studio North as Designer from Sep 2017 to Jan 2019.'],
  ['what was my job at Studio North', 'LinkedIn says I worked at Studio North as Designer from Sep 2017 to Jan 2019.'],
  ['кем я работаю в Северной верфи', 'По LinkedIn, Северная верфь: Дизайнер, с февраля 2019 года.'],
  ['кем я работала в Газпроме', null],
  ['how many messages with Mom', 'Мама and I wrote 5,113 messages to each other.'],
  ['when did I last write to my mom', 'The last message between Мама and me was on Dec 4, 2026.'],
];
const PLACE_IN: [string, string | null][] = [
  ['Saint Petersburg', 'в Санкт-Петербурге'],
  ['New York', 'в Нью-Йорке'],
  ['Nizhny Novgorod', 'в Нижнем Новгороде'],
  ['France', 'во Франции'],
  ['Bali', 'на Бали'],
  ['Israel', 'в Израиле'],
  ['Athens', 'в Афинах'],
  ['South Africa', 'в ЮАР'],
  ['Rostov-on-Don', 'в Ростове-на-Дону'],
  ['Alanya', 'в Аланье'],
  ['Выборг', 'в Выборге'],
  ['Старый Оскол', 'в Старом Осколе'],
  ['Горки Ленинские', null],
  ['Cascais', 'в Кашкайше'],
  ['Nowhere', null],
];

test('when I moved, where I was in a month a trip ended in, and no year for the best one when nothing says it', () => {
  const life = MOVES.map(([day, kind, text]): Entry => ({ day, kind, text }));
  for (const [question, said] of SAID_MOVES) assert.equal(summary(life, question, TODAY)?.text ?? null, said, question);
});

test('a place after "in"', () => {
  for (const [name, said] of PLACE_IN) assert.equal(placeIn(name), said, name);
});
