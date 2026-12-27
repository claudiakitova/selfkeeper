// After a long silence (src/core/silence.ts): who may come up, where we stopped, how to begin, and the other times.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { inDanger } from '../src/core/ahead-me.ts';
import { buildLife } from '../src/core/life.ts';
import { addDays } from '../src/core/dates.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { quietKept, withEx } from '../src/core/people.ts';
import { FileLife, SAID_KEPT } from '../src/core/readers.ts';
import { withMaybeGone } from '../src/core/same.ts';
import { business, hideWriting, kept, lastWrote, longSilences, longSilent, openings, silenceWords, silentToday, timeWords, whereWeStopped, type Know, type Time } from '../src/core/silence.ts';

const towns = new Towns('');
type Row = [day: string, by: 'me' | 'them', text: string];
/** A friend we wrote with for years: both of us, a few lines every month. */
function years(from: string, until: string, every = 9): Row[] {
  const rows: Row[] = [];
  for (let day = from; day <= until; day = addDays(day, every)) rows.push([day, 'them', 'Look at this view'], [day, 'me', 'I like it a lot']);
  return rows;
}
const NOW: Row[] = years('2019-01-03', '2026-12-05', 5);

function know(chats: Record<string, Row[]>, mine: Mine = {}, more: Partial<Know> = {}): Know {
  const files = new FileLife();
  for (const [name, rows] of Object.entries({ Rita: NOW, ...chats })) {
    files.conversation(name, rows.map(([day, by, text]) => [day, by === 'me', text, null]));
    for (const [day, by] of rows) files.message(day, name, by === 'me');
  }
  const life = buildLife([], [], [], towns, files);
  return { life, files, mine: withMaybeGone(withEx(mine), life), ...more };
}
const OLD = years('2020-01-04', '2024-06-01');
const names = (one: Know) => longSilent(one).map(({ name }) => name);

test('someone we wrote with for years and not for a long time, never someone I still write with', () => {
  assert.deepEqual(names(know({ Daniel: OLD })), ['Daniel']);
  assert.deepEqual(names(know({ Daniel: years('2020-01-04', '2026-09-01') })), [], 'three months is no long silence');
  assert.deepEqual(names(know({ Daniel: years('2024-05-01', '2024-06-20', 1) })), [], 'a lot in two months is not years');
});

test('nobody who has died, whom I keep out, an ex, or whose last words are in a time in care', () => {
  const on = (mine: Mine) => names(know({ Daniel: OLD }, mine));
  assert.deepEqual(on({ [mineKey.personGone('Daniel')]: 'March 2025' }), []);
  assert.deepEqual(on({ [mineKey.personQuiet('Daniel')]: 'yes' }), []);
  assert.deepEqual(on({ [mineKey.personGone('Daniel Ross')]: 'yes' }), [], 'maybe another name of someone who has died');
  assert.deepEqual(on({ [mineKey.personIs('Daniel')]: 'my ex-husband' }), []);
  assert.deepEqual(on({ [mineKey.care('2024')]: 'yes' }), []);
  assert.deepEqual(on({ [mineKey.care('2024-05')]: 'yes' }), [], 'the last words are from May');
  assert.deepEqual(on({ [mineKey.care('2024-03')]: 'yes' }), ['Daniel']);
  // "Don't bring Daniel up", and taking it back
  const set = (one: boolean) => Object.fromEntries(quietKept({}, 'Daniel', one, '2027-01-05').filter(([, words]) => words)) as Mine;
  assert.deepEqual(on(set(true)), []);
  assert.deepEqual(on(set(false)), ['Daniel']);
});

test('no group, no number, no shop, bank, landlord or delivery, whatever they are called', () => {
  for (const name of ['Choir (group)', 'an unknown number', '+1 555 010 9999', 'support@printshop.example', 'Harbor Bank', 'Flower shop Main Street', 'Dr. Weiss', 'Lena Landlord', 'Pizza Nonna', 'Max plumber', 'Сантехник Олег', 'Такси', 'Хозяйка квартиры', 'ShopBot']) {
    assert.deepEqual(names(know({ [name]: OLD })), [], name);
  }
  for (const words of ['my landlord', 'my dentist', 'the realtor who found my flat', 'хозяйка квартиры']) assert.deepEqual(names(know({ Daniel: OLD }, { [mineKey.personIs('Daniel')]: words })), [], words);
  // nothing in the name: what we wrote about says it
  const rent = OLD.map(([day, by, text], i): Row => [day, by, i % 5 ? text : by === 'me' ? 'I sent the rent today' : 'Thanks, the deposit stays as it is']);
  assert.deepEqual(names(know({ 'Mark Olsen': rent })), []);
  const parcels = OLD.map(([day, by, text], i): Row => [day, by, i % 4 ? text : 'Ваш заказ готов, доставка завтра']);
  assert.deepEqual(names(know({ Олег: parcels })), []);
  // a friend may speak of the rent once in a while
  assert.equal(business({}, 'Daniel', Array.from({ length: 60 }, (_, i) => ({ day: '2024-01-01', mine: false, first: false, text: i < 4 ? 'The rent went up again' : 'Look at this view' }))), false);
  // codes: they write, I don't
  assert.deepEqual(names(know({ Verify: OLD.map(([day, , text]): Row => [day, 'them', text]) })), []);
});

const ending = (...last: Row[]) => names(know({ Daniel: [...OLD, ...last] }));
test('nobody whose last words with me were a parting, a quarrel or something hard', () => {
  for (const words of [
    "Please don't write to me anymore", 'I think it is better if we stop talking', 'Goodbye', "I'm done.", 'How could you say that', 'You lied to me', 'I need some space', 'It is over between us', 'Have a nice life', 'Leave me alone', 'We broke up',
    'Mom died yesterday', 'The funeral is on Friday', "I don't want to live", "I'm in the hospital",
    'Не пиши мне больше', 'Забудь меня', 'Между нами всё кончено', 'Мне нужно время', 'Давай останемся друзьями', 'Ты меня подвела', 'Ну и живи как хочешь', 'Как ты мог', 'Нам лучше не общаться', 'Мы расстались', 'Оставь меня в покое', 'Мне было очень обидно', 'Прощай',
  ]) {
    assert.deepEqual(ending(['2024-06-10', 'them', words]), [], words);
    assert.deepEqual(ending(['2024-06-10', 'me', words], ['2024-06-11', 'them', 'Ok']), [], `${words}, then Ok`);
  }
  assert.deepEqual(ending(['2024-06-10', 'them', 'The bike is fixed! Now I only need a reason to ride it']), ['Daniel']);
  // we parted long before the last words: nobody told the app that this is an ex
  const before = [...years('2020-01-04', '2023-06-01'), ['2023-06-05', 'me', 'We broke up a year ago today'] as Row, ...years('2023-06-10', '2024-06-01')];
  assert.deepEqual(names(know({ Daniel: before })), []);
});

test('nobody I wrote to twice without an answer', () => {
  assert.deepEqual(ending(['2024-06-10', 'me', 'How are you?']), ['Daniel'], 'once is nothing');
  assert.deepEqual(ending(['2024-06-10', 'me', 'How are you?'], ['2024-08-10', 'me', 'Happy birthday!']), []);
});

test('nobody whose last words are not on this phone, and no silence where my copy simply ends', () => {
  const one = know({ Daniel: OLD });
  one.files.replies = one.files.replies.filter(([day, name]) => name !== 'Daniel' || day < '2023-01-01');
  assert.deepEqual(names({ ...one, files: Object.assign(new FileLife(), one.files) }), []);
  // WhatsApp gives one chat at a time: the copy of this one ends in June 2024, and we were writing
  const ends = (day: string) => new Map([['Daniel', day], ['Rita', '2026-12-05']]);
  assert.deepEqual(names(know({ Daniel: OLD }, {}, { ends: ends('2024-06-05') })), []);
  assert.deepEqual(names(know({ Daniel: OLD }, {}, { ends: ends('2026-12-05') })), ['Daniel']);
  assert.deepEqual(names(know({ Daniel: OLD }, {}, { ends: Object.assign(ends('2026-12-05'), { goOn: new Set(['Daniel']) }) })), []);
});

test('those we wrote with longest take turns by the day, and one I wrote to is not asked again', () => {
  const chats = { Ben: years('2023-01-04', '2024-06-01', 7), Daniel: OLD };
  const both = know(chats);
  assert.deepEqual(names(both), ['Daniel', 'Ben']);
  assert.notEqual(silentToday(both, '2026-12-10')?.name, silentToday(both, '2026-12-11')?.name);
  assert.equal(silentToday(both, '2026-12-10')?.name, silentToday(both, '2026-12-12')?.name);
  const letter = (on: string) => ({ [mineKey.part('letter', 'Daniel', 'on')]: on });
  assert.deepEqual(names(know(chats, letter('2026-12-09'))), ['Ben']);
  assert.deepEqual(names(know(chats, letter('2022-12-09'))), ['Daniel', 'Ben'], 'we wrote for years after that');
  assert.equal(silentToday(know({}), '2026-12-10'), null);
});

test('when we last wrote is said only while my copies are new', () => {
  const one = know({ Daniel: OLD });
  const daniel = one.life.people.find(({ name }) => name === 'Daniel')!;
  assert.equal(lastWrote(one, daniel, '2026-12-10'), 'We last wrote in May 2024');
  assert.equal(lastWrote(one, daniel, '2027-06-10'), 'The last message I have is from May 2024');
});

test('where we stopped: our own last words, and nothing when they are better left alone', () => {
  const at = (rows: Row[], mine: Mine = {}) => whereWeStopped(know({ Daniel: [...OLD, ...rows] }, mine), 'Daniel').map(({ mine: me, text }) => `${me ? 'Me' : 'Daniel'}: ${text}`);
  assert.deepEqual(at([['2024-06-10', 'them', 'The bike is fixed! Now I only need a reason to ride it']]), ['Daniel: The bike is fixed! Now I only need a reason to ride it']);
  assert.deepEqual(at([['2024-06-09', 'them', 'Any time'], ['2024-06-10', 'them', 'Ok']]).slice(-2), ['Daniel: Any time', 'Daniel: Ok'], 'a word or two take what was before them along');
  assert.deepEqual(at([['2024-06-10', 'me', 'Did the string arrive for the old guitar?'], ['2024-06-10', 'them', 'Yes!']]), ['Me: Did the string arrive for the old guitar?', 'Daniel: Yes!']);
  assert.deepEqual(at([['2024-06-10', 'them', "I'm so sorry about the funeral"]]), []);
  assert.deepEqual(at([['2024-06-09', 'me', 'My therapy was hard today'], ['2024-06-10', 'them', 'Ok']]), ['Daniel: Ok'], 'nothing hard before it either');
  assert.deepEqual(at([['2024-06-10', 'them', 'Marta says hello']], { [mineKey.personQuiet('Marta')]: 'yes' }), []);
  assert.deepEqual(at([['2024-06-10', 'them', 'Look at this view']], { [mineKey.care('2024-06')]: 'yes' }), []);
  const long = at([['2024-06-10', 'them', 'and then we walked on '.repeat(40)]])[0];
  assert.ok(long.length < 260 && long.endsWith('…'));
});

test('ways to begin: from what we last wrote about, or plain ones, in the language we wrote in', () => {
  const at = (...rows: Row[]) => {
    const one = know({ Daniel: [...OLD, ...rows] });
    return openings(one, one.life.people.find(({ name }) => name === 'Daniel')!);
  };
  assert.deepEqual(at(['2024-06-10', 'them', 'The bike is fixed!']), ['Do you still ride a bike?', 'I was just reading our messages from 2024. How have you been?', 'What is new with you?']);
  assert.equal(at(['2024-06-10', 'them', 'Did you find the book?'])[0], 'My answer is very late. How are you?');
  assert.deepEqual(at(['2024-06-10', 'them', 'Кино было отличное, а ты как?'], ['2024-06-11', 'me', 'Да, мне тоже понравилось, ты прав, надо ещё раз посмотреть его вместе с тобой и со всеми нашими']).slice(0, 2), ['Что хорошего смотришь?', 'Перечитываю нашу переписку за 2024 год. Как ты?']);
  assert.equal(at(['2024-06-10', 'me', 'Здравствуйте! Спасибо вам за книгу, я её уже прочитал от начала и до конца, и мне очень понравилось, а как вам?'])[0], 'Что сейчас читаете?');
  // a language the app has no words in: only my own words
  const german: Row[] = years('2020-01-04', '2024-06-01').map(([day, by]) => [day, by, by === 'me' ? 'Das ist schön' : 'Schau mal, der See']);
  const one = know({ Daniel: german });
  assert.deepEqual(openings(one, one.life.people.find(({ name }) => name === 'Daniel')!), []);
  // nothing from what was hard, and every one of them is a question
  const hard = at(['2024-06-10', 'them', 'The trip to the hospital was long']);
  assert.ok(!hard.some((words) => /anywhere/.test(words)));
  for (const words of [...hard, ...at()]) assert.ok(words.endsWith('?') && !words.includes('\u2014'), words);
});

const RUSSIAN = OLD.map(([day, by]): Row => [day, by, by === 'me' ? 'Мне тоже понравилось' : 'Посмотри, какой вид']);
/** What the app offers to begin with when this was the last line between us. */
const beginWith = (text: string, by: 'me' | 'them' = 'me', mine: Mine = {}) => {
  const one = know({ Daniel: [...(/\p{Script=Cyrillic}/u.test(text) ? RUSSIAN : OLD), ['2024-06-10', by, text]] }, mine);
  return openings(one, one.life.people.find(({ name }) => name === 'Daniel')!);
};
const PLAIN = ['I was just reading our messages from 2024. How have you been?', 'What is new with you?', 'Shall we catch up on the phone one of these days?'];
const PLAIN_RU = ['Перечитываю нашу переписку за 2024 год. Как ты?', 'Что у тебя нового?', 'Созвонимся на днях?'];

test('a way to begin follows from what we wrote about', () => {
  for (const [begin, lines] of Object.entries({
    'Are you free one of these weeks?': ['Are you free on Friday', "Let's grab a coffee soon", 'See you tomorrow!', 'We should catch up'],
    'Do you still ride a bike?': ['I rode the bike to the lake', 'My bike is ready', 'We went cycling'],
    'Have you seen anything good lately?': ['That film was so good', 'The new series is on tonight', 'We watched movies all night'],
    'What are you reading these days?': ['I finished the book', 'Thank you for those books', 'She wrote a novel'],
    'What are you listening to these days?': ['This song is for you', 'The concert was great', 'Their new album is out'],
    'What do you cook these days?': ['Send me the recipe', 'I baked bread today', 'You cooked so well'],
    'What is growing at your place now?': ['My garden is all green', 'We planted tomatoes', 'The roses are growing'],
    'Have you been anywhere lately?': ['Our trip was wonderful', 'The flight to Rome is at nine', 'Back from vacation'],
    'What are you working on these days?': ['I love my new job', 'Still at work', 'The new project starts in May'],
    'Увидимся на днях?': ['Встретимся у метро', 'Пойдём на кофе', 'Увидимся в среду'],
    'Ездишь ещё на велосипеде?': ['Я на велике', 'Купила новый велосипед', 'Катались на велосипедах'],
    'Что хорошего смотришь?': ['Фильм был отличный', 'Мы смотрели кино', 'Досмотрела сериал'],
    'Что сейчас читаешь?': ['Дочитала твою книгу', 'Какие книги ты привезла'],
    'Что сейчас слушаешь?': ['Послушай эту песню', 'После концерта пошли гулять', 'Играла на гитаре'],
    'Что сейчас готовишь?': ['Пришлю рецепт пирога', 'Испекла хлеб', 'Готовлю ужин'],
    'Что у тебя сейчас растёт?': ['Весь день в огороде', 'Посадила помидоры', 'Розы зацвели'],
    'Ездишь куда-нибудь?': ['Наша поездка была чудесной', 'Мы в отпуске', 'Купила билеты на поезд'],
    'Над чем сейчас работаешь?': ['Я ещё на работе', 'Новый проект начинается в мае', 'Работаю до шести'],
  })) for (const line of lines) assert.equal(beginWith(line)[0], begin, line);
});

test('a name, another meaning or a word inside another is no way to begin', () => {
  for (const line of [
    'I will book a table', 'Booked!', 'I am in Reading today', 'It works now', 'That works for me', 'Good job!', 'The internet is not working', 'I could work it out', 'The power plant is huge', 'Buy tomatoes and bread', 'Covent Garden at six', 'The kids are in kindergarten', 'Happy holidays!', 'Your ticket number is 12', 'A flight of stairs', 'The trip to the dentist took an hour',
    'I found the photo album', 'A rubber band', 'Two gigs of data', 'Strawberry season is here', 'A series of meetings', 'A roll of film', 'The post office is closed', 'The studio has one window', 'It is baking outside', 'The cook was rude', 'My bike was stolen', 'I lost my job', 'I quit my job', 'We had to cancel the trip', "I don't read books", 'I never watch movies', 'I sold my guitar', 'Sugar free', 'The coffee machine is loud',
  ]) assert.deepEqual(beginWith(line), PLAIN, line);
  for (const line of [
    'в сад бежит сам', 'племянник в саду ревёт', 'Наш сад закрыли на карантин', 'Роман передавал тебе привет', 'ничего не работает', 'Интернет опять не работает', 'Завтра контрольная работа', 'Лифт работает', 'Великий день', 'Куртка мне велика', 'Великолепно!', 'Врач выписал рецепт', 'Потеряла рецепт', 'Готовлю документы', 'Готовлю отчёт к среде', 'Купи помидоры', 'Дача показаний в десять', 'Едем на дачу',
    'Отпускают в пять', 'Отпусти собаку', 'Учу билеты к экзамену', 'Военный билет нашёлся', 'Проектор готов', 'Альбом для рисования', 'Альбом с фотографиями', 'Трудовая книжка у меня', 'Записная книжка на столе', 'Читаю лекции по вторникам', 'Касса свободна', 'Студия на пятом этаже', 'Кинь ссылку', 'Кинотавр какой-то', 'Велик украли', 'Меня уволили с работы', 'Отпуск отменили', 'Поездку пришлось отменить', 'Не смотрю кино',
  ]) assert.deepEqual(beginWith(line), PLAIN_RU, line);
});

test('three ways, and how they are is asked once among them', () => {
  const HOW = /How are you|How have you been|Как (?:ты|вы)(?!\p{L})/u;
  for (const line of ['My bike is ready', 'Look at this', 'Новый проект', 'Посмотри'])
    for (const by of ['me', 'them'] as const)
      for (const text of [line, `${line}?`]) {
        for (const mine of [{}, { [mineKey.care('2024-06')]: 'yes' }]) {
          const three = beginWith(text, by, mine);
          assert.equal(three.length, 3, text);
          assert.equal(new Set(three).size, 3, text);
          assert.equal(three.filter((words) => HOW.test(words)).length, 1, `${text}: ${three.join(' ')}`);
        }
      }
  assert.deepEqual(beginWith('Как твои дела?', 'them'), ['Отвечаю очень поздно. Как ты?', 'Что у тебя нового?', 'Созвонимся на днях?']);
});

// ---------- the other times ----------

const TALK: Row[] = [['2021-01-04', 'them', 'Hello there'], ['2021-01-04', 'me', 'Hello'], ['2021-01-05', 'them', 'All good'], ['2021-01-05', 'me', 'Good'], ['2021-01-06', 'them', 'See this'], ['2021-01-06', 'me', 'I see']];
const times = (rows: Row[], mine: Mine = {}, more: Partial<Know> = {}) => longSilences(know({ Rosa: [...TALK, ...rows] }, mine, more)).times.map(({ day, months, after }) => [day, months, after]);

test('a time counts when I write first after 90 days, with a question or a few real sentences', () => {
  assert.deepEqual(times([['2021-06-06', 'me', 'How are you?'], ['2021-06-06', 'them', 'Good!']]), [['2021-06-06', 5, 0]]);
  assert.deepEqual(times([['2021-06-06', 'me', 'How are you?'], ['2021-06-07', 'them', 'Good!']]), [['2021-06-06', 5, 1]]);
  assert.deepEqual(times([['2021-06-06', 'me', 'I found the photos of the old boat and thought you might want to see them']]), [['2021-06-06', 5, null]]);
  assert.deepEqual(times([['2021-06-06', 'me', 'Thinking of you']]), [], 'three words');
  assert.deepEqual(times([['2021-06-06', 'me', 'https://example.org/watch?v=abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyz']]), [], 'a link is no question');
  assert.deepEqual(times([['2021-03-20', 'me', 'How are you?'], ['2021-03-20', 'them', 'Good!']]), [], 'not long enough');
  assert.deepEqual(times([['2021-06-06', 'them', 'How are you?'], ['2021-06-06', 'me', 'Good, and how are you?']]), [], 'they wrote first');
  assert.deepEqual(times([['2021-06-06', 'me', 'How are you?'], ['2021-06-06', 'them', 'Good, you?'], ['2021-06-06', 'me', 'Me too']]), [['2021-06-06', 5, 0]], 'my answer to their answer is kept apart from my first words');
  assert.deepEqual(times([['2021-06-06', 'me', 'How are you?'], ['2021-06-20', 'me', 'Are you there?'], ['2021-07-01', 'them', 'I am']]), [['2021-06-06', 5, 25]], 'asked twice is one time');
  assert.deepEqual(times([['2021-06-06', 'me', 'How are you?'], ['2021-10-20', 'them', 'I lost this phone']]), [['2021-06-06', 5, null]], 'over three months later it is a silence of its own');
});

test('no time from a chat with too little in it, a business, someone who does not come up, or a time in care', () => {
  const rows: Row[] = [['2021-06-06', 'me', 'How are you?'], ['2021-06-06', 'them', 'Good!']];
  assert.deepEqual(longSilences(know({ Rosa: [...TALK.slice(0, 4), ...rows] })).times, [], 'both of us wrote three times before');
  for (const mine of [{ [mineKey.personGone('Rosa')]: 'yes' }, { [mineKey.personQuiet('Rosa')]: 'yes' }, { [mineKey.personIs('Rosa')]: 'my ex' }, { [mineKey.personIs('Rosa')]: 'the plumber' }, { [mineKey.care('2021-06')]: 'yes' }]) assert.deepEqual(times(rows, mine), [], JSON.stringify(mine));
});

test('a gap in my copies is no silence, nor is one with pictures in between', () => {
  const rows: Row[] = [['2021-06-06', 'me', 'How are you?'], ['2021-06-06', 'them', 'Good!']];
  const gap = know({ Rita: NOW.filter(([day]) => day < '2021-02-01' || day > '2021-05-01'), Rosa: [...TALK, ...rows] });
  assert.deepEqual(longSilences(gap).times.filter(({ name }) => name === 'Rosa'), []);
  const one = know({ Rosa: [...TALK, ...rows] });
  one.files.talk.get('2021-03')!.set('Rosa', 1); // a photo, without a word
  assert.deepEqual(longSilences(one).times, []);
  // on the last day of a copy nobody knows yet whether they answered
  assert.deepEqual(times([['2021-06-06', 'me', 'How are you?']], {}, { ends: new Map([['Rosa', '2021-06-06']]) }), []);
});

test('my first words are kept only so far back: counted from 90 days after they begin, and said', () => {
  const rows: Row[] = [['2021-06-06', 'me', 'How are you?'], ['2021-06-06', 'them', 'Good!'], ['2022-06-06', 'me', 'How are you?'], ['2022-06-06', 'them', 'Good!']];
  const one = know({ Rosa: [...TALK, ...rows] });
  assert.equal(longSilences(one).since, null);
  assert.equal(longSilences(one).times.length, 2);
  // a full list: everything before April 2021 fell out of it
  one.files.said = [...one.files.said.filter(([day]) => day >= '2021-04-10'), ...Array.from({ length: SAID_KEPT }, (): [string, string, string, string] => ['2021-04-10', 'Choir (group)', 'Ada', 'la'])];
  const late = longSilences({ ...one, files: Object.assign(new FileLife(), one.files) });
  assert.equal(late.since, '2021-07-09');
  assert.deepEqual(late.times.map(({ day }) => day), ['2022-06-06']);
  assert.match(silenceWords({ ...late, times: Array.from({ length: 8 }, () => late.times[0]), sameDay: 8 })!.note, /^Counted since July 2021: /);
});

test('the count in words: from eight on, about everybody, and never when nobody answered the same day', () => {
  const some = (all: number, sameDay: number, later = 0) => silenceWords({ times: Array.from({ length: all }, (): Time => ({ name: 'Rosa', day: '2021-06-06', months: 5, after: 0 })), sameDay, later, since: null, until: '2026-12-05' });
  assert.equal(some(7, 5), null);
  assert.equal(some(9, 0), null);
  assert.deepEqual(some(14, 8, 4), { words: 'After a long silence I wrote to someone 14 times, with a question or a few real sentences. 8 answered the same day.', note: '4 more wrote back later. Two times there is no answer in my chats. A call wouldn’t be in them.' });
  const old = { times: Array.from({ length: 8 }, (): Time => ({ name: 'Rosa', day: '2021-06-06', months: 5, after: 0 })), sameDay: 8, later: 0, since: null, until: '2026-03-05' };
  assert.equal(silenceWords(old, '2026-12-10')!.note, 'My chats here go to March 2026.');
  assert.equal(silenceWords(old, '2026-05-10')!.note, '');
  assert.equal(some(9, 8)!.note, 'One time there is no answer in my chats. A call wouldn’t be in them.');
  assert.equal(some(8, 8)!.words.endsWith('Everyone answered the same day.'), true);
  const say = (months: number, after: number | null) => timeWords({ name: 'Rosa Lind', day: '2021-06-06', months, after }, []);
  assert.deepEqual(say(5, 0), ['Rosa, after 5 months', 'the same day']);
  assert.deepEqual(say(12, 1), ['Rosa, after a year', 'the next day']);
  assert.deepEqual(say(37, 21), ['Rosa, after 3 years', '3 weeks later']);
  assert.deepEqual(say(18, null), ['Rosa, after a year and a half', 'no written answer']);
});

test('words to a friend that sound as if I am in danger are heard, and ordinary ones are not', () => {
  for (const words of ["I'm not doing well. I don't want to be here anymore", 'I don’t want to live anymore', 'Hi! It’s been a while. I want to die.', 'Привет. Я не хочу больше жить']) assert.equal(inDanger(words, 'other'), true, words);
  for (const words of ['Do you still ride a bike?', 'How have you been?', 'I’m not doing well at work, can we talk?', 'I don’t want to go to that party alone', 'I missed you', 'Dying to see your new place!', 'Привет! Как ты?', 'Я скучаю по нашим прогулкам']) assert.equal(inDanger(words, 'other'), false, words);
});

test('a big life is read in a moment', () => {
  const chats: Record<string, Row[]> = {};
  for (let who = 0; who < 1200; who += 1) chats[`Person ${who}`] = years(`20${15 + (who % 8)}-01-0${1 + (who % 9)}`, `20${18 + (who % 8)}-0${1 + (who % 9)}-11`, 80);
  const one = know(chats);
  const start = performance.now();
  longSilent(one);
  longSilences(one);
  const took = performance.now() - start;
  assert.ok(took < 1500, `${Math.round(took)} ms for ${kept(one.files).turns.size} chats`);
});

test('someone I hid is not suggested again, until I turn it on', () => {
  const one = hideWriting('Daniel', 'Daniel', '2027-01-04');
  const key = mineKey.part(one.kind, one.id, one.part);
  assert.deepEqual(names(know({ Daniel: OLD, Nora: OLD }, { [key]: 'yes' })), ['Nora']);
  assert.equal(silentToday(know({ Daniel: OLD }, { [key]: 'yes' }), '2027-01-05'), null);
  assert.deepEqual(names(know({ Daniel: OLD })), ['Daniel']);
});
