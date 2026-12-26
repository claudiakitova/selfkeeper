// Whose birthday a line tells (src/core/birthdays.ts): one rule for Ask, a person's page and Today.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { birthdayIn, birthdaysIn, byTrust, greeted, maybeBirthday, type BirthdayLine } from '../src/core/birthdays.ts';

const known = (name: string) => ['Anna', 'Anna Berg', 'Leo', 'Mom', 'Grandpa'].includes(name);
const line = (text: string, kind = 'calendar', day = '2021-03-13'): BirthdayLine => ({ day, kind, text });
const who = (text: string, kind = 'calendar') => birthdayIn(line(text, kind), known)?.who ?? null;

test("my calendar's \"X's birthday\" and \"X's birthday party\", in English and Russian", () => {
  assert.equal(who("Anna's birthday"), 'Anna');
  assert.equal(who("Anna's birthday party"), 'Anna');
  assert.equal(who("Kim's bday"), 'Kim');
  for (const name of ['Simon B.', 'Dr. Smith', 'Mary Ann Lee', "Liam O'Neil", 'D’Angelo']) assert.equal(who(`${name}'s birthday`), name);
  for (const text of ["Anna's mom's birthday", "My best friend's birthday", "The old cat's birthday", "First day of Leo's birthday"]) assert.equal(who(text), null, text);
  assert.equal(who("mom's birthday"), 'Mom');
  assert.equal(who('День рождения Маши'), 'Маша');
  for (const [said, name] of [['День рождения Кати', 'Катя'], ['др Оли', 'Оля'], ['День рождения Димы', 'Дима'], ['День рождения Саши', 'Саша'], ['ДР Ольги', 'Ольга'], ['День рождения Марии', 'Мария'], ['День рождения Ильи', 'Илья'], ['День рождения Антона', 'Антон'], ['День рождения Сергея', 'Сергей'], ['День рождения Дмитрия', 'Дмитрий'], ['День рождения Игоря', 'Игорь'], ['День рождения Петра', 'Пётр'], ['День рождения Катя', 'Катя'], ['День рождения Анна', 'Анна'], ['День рождения Софи', 'Софи'], ['День рождения Александра', 'Александра']])
    assert.equal(who(said), name, said);
  assert.equal(who('др мамы'), 'Mom');
  assert.equal(who('My birthday'), 'me');
  assert.equal(who("Met Leo: At Anna's birthday party.", 'my note'), null, 'a note about a party, not the day');
});

test('a calendar titles it with the name beside it, and the last name says which Sasha', () => {
  const mine = (name: string) => ['Leo Hart', 'Саша Заречнов'].includes(name);
  const told = (text: string, kind = 'calendar') => birthdayIn(line(text, kind), mine)?.who ?? null;
  for (const [text, name] of [
    ['Birthday: Leo Hart', 'Leo Hart'],
    ['Leo Hart - Birthday', 'Leo Hart'],
    ['🎂 Leo Hart (birthday)', 'Leo Hart'],
    ['День рождения: Саша Заречнов', 'Саша Заречнов'],
    ['День рождения — Саша Заречнов', 'Саша Заречнов'],
    ['Саша Заречнов — день рождения', 'Саша Заречнов'],
    ['Саша Заречнов: др', 'Саша Заречнов'],
    ['День рождения Саши Заречнова', 'Саша Заречнов'],
    ['День рождения у Саши Заречнова', 'Саша Заречнов'],
    ['День рождения Саши Новиковой', 'Саша'],
    ['День рождения: мама', 'Mom'],
  ]) assert.equal(told(text), name, text);
  for (const text of ['Birthday: Dinner', 'Birthday - ideas', "Birthday, party at Kim's", 'Leo Hart: birthday party plans']) assert.equal(told(text), null, text);
  assert.equal(told('Leo Hart: birthday', 'Facebook post'), null, 'a post is no calendar');
});

test('the name first with no sign between, and the short ways to write it', () => {
  const mine = (name: string) => ['Leo Hart', 'Саша Заречнов', 'Настя', 'Маша'].includes(name);
  const told = (text: string, kind = 'calendar') => birthdayIn(line(text, kind), mine)?.who ?? null;
  for (const [text, name] of [
    ['Настя ДР', 'Настя'],
    ['Настя др', 'Настя'],
    ['Насти др', 'Настя'],
    ['Настя день рождения', 'Настя'],
    ['Насти день рождения', 'Настя'],
    ['у Насти день рождения', 'Настя'],
    ['Настин день рождения', 'Настя'],
    ['Машин др', 'Маша'],
    ['Мамин день рождения', 'Mom'],
    ['Папа ДР', 'Dad'],
    ['Д.р. Насти', 'Настя'],
    ['д/р Насти', 'Настя'],
    ['Днюха Насти', 'Настя'],
    ['Юбилей Насти', 'Настя'],
    ['Юбилей мамы', 'Mom'],
    ['🎂 Настя', 'Настя'],
    ['Настя 🎂', 'Настя'],
    ['Саша Заречнов ДР', 'Саша Заречнов'],
    ['Саши Заречнова день рождения', 'Саша Заречнов'],
    ['🎂 Leo Hart', 'Leo Hart'],
    ['Leo Hart birthday', 'Leo Hart'],
    ['Leo Hart bday', 'Leo Hart'],
    ['Mom birthday', 'Mom'],
  ]) assert.equal(told(text), name, text);
  for (const text of ['Юбилей Театра', 'Юбилей театра', 'Office birthday', 'Подарок на др', '🎂 заказать торт', 'Купить торт на день рождения', 'Магазин день рождения', 'Рим 2 др']) assert.equal(told(text), null, text);
  assert.equal(told('Leo Hart birthday', 'Facebook post'), null, 'a post is no calendar');
});

test('a note or post that wishes a named person', () => {
  assert.equal(who('С днём рождения, мама! Happy birthday, Mom.', 'Facebook post'), 'Mom');
  assert.equal(who('Happy birthday, Leo!', 'my note'), 'Leo');
  assert.equal(who('Happy birthday!!', 'Facebook post'), null);
  assert.equal(who('Happy birthday to me', 'Facebook post'), null, 'my own birthday is never guessed');
  assert.deepEqual(greeted('Happy birthday!!'), { name: null, bare: true });
});

test('"X turned N" only for a person I talk to or family (checker, round 4)', () => {
  assert.equal(who('Grandpa turned 90: The whole family came.', 'my note'), 'Grandpa');
  assert.equal(who('Anna turned 30', 'my note'), 'Anna');
  assert.equal(who('Дедушке исполнилось 90', 'my note'), 'Grandpa');
  assert.equal(who('The company turned 10', 'my note'), null);
  assert.equal(who('Kim turned 40', 'my note'), null, 'nobody in my chats');
  assert.equal(who("toString's birthday"), null);
  assert.equal(who("__proto__'s birthday"), null);
  assert.equal(who('constructor turned 3', 'my note'), null);
});

test("a greeting somebody sent me never counts; my own bare one counts when it comes back on the same day", () => {
  // only my own words reach this: a chat line is my reply
  const chat = (day: string, text: string, person = 'Anna Berg'): BirthdayLine => ({ day, kind: 'chat', text, person });
  assert.deepEqual(birthdaysIn([chat('2022-10-02', 'Happy birthday!!')], known), []);
  const twice = birthdaysIn([chat('2022-10-02', 'Happy birthday!!'), chat('2023-10-02', 'happy bday')], known);
  assert.deepEqual(twice.map((b) => [b.who, b.month, b.day]), [['Anna Berg', 10, 2]]);
  assert.deepEqual(birthdaysIn([chat('2022-10-02', 'Happy birthday!!', 'Book club (group)'), chat('2023-10-02', 'Happy birthday!!', 'Book club (group)')], known), []);
});

test('in a chat with one person a greeting is theirs, whatever I call them', () => {
  const chat = (text: string, person = 'Leo Hart', day = '2024-04-05'): BirthdayLine => ({ day, kind: 'chat', text, person });
  const whose = (text: string, person?: string) => {
    const told = birthdayIn(chat(text, person), known);
    return told ? told.who ?? 'theirs, when it comes back' : null;
  };
  const back = 'theirs, when it comes back';
  // with their name in it, once is enough
  for (const text of ['Happy birthday, Leo!', 'happy bday leo', 'Hey, happy birthday Leo!!', 'С днём рождения, Leo!']) assert.equal(whose(text), 'Leo Hart', text);
  assert.equal(whose('Happy birthday, Dan! See you tonight', 'Daniel Ross'), 'Daniel Ross');
  assert.equal(whose('С др, Маш!', 'Маша Кузнецова'), 'Маша Кузнецова');
  // with a pet name or nothing, when it comes back: never "My brother's birthday" or "Beautiful's birthday"
  for (const text of ['Happy birthday!', 'happy bday bro', 'Happy Birthday Beautiful!!', 'Happy birthday, sis', 'HBD!!', 'happy b-day 🎂', 'omg happy birthday', 'Leo, happy birthday!!', '🎉🎉 Happy birthday my dear friend', 'happy birthday to you',
    'Happy birthday to the best roommate', 'Happy birthday and have fun tonight', 'С днём рождения, солнышко!', 'Поздравляю тебя с днём рождения!', 'с др, братан', 'Привет! С днюхой']) assert.equal(whose(text), back, text);
  // someone else's
  assert.equal(whose('Happy birthday to Anna!'), 'Anna');
  assert.equal(whose('Happy birthday, Grandpa!'), 'Grandpa');
  assert.equal(whose('Happy birthday to my sister'), 'Sister');
  for (const text of ['Happy birthday to me', 'happy birthday to your mom', 'Did you say happy birthday to him?', 'We sang “Happy birthday” all night', 'Happy birthday party on Friday?', 'С днём рождения сына!', 'Is it your birthday?']) assert.equal(whose(text), null, text);
  // in a group only a name I know, and an unknown number is nobody
  assert.equal(whose('Happy birthday, Anna!', 'Book club (group)'), 'Anna');
  for (const text of ['Happy birthday!', 'Happy Birthday Beautiful!', 'Happy birthday, Kim!']) assert.equal(whose(text, 'Book club (group)'), null, text);
  assert.equal(whose('Happy birthday!', '+1 (555) 010-7788'), null);
});

test('lines without a birthday word are skipped before any pattern, and the calendar is trusted first', () => {
  assert.equal(maybeBirthday('Lunch with Leo'), false);
  assert.equal(maybeBirthday("Anna's Birthday"), true);
  const [post, cal] = birthdaysIn([line('Happy birthday, Mom.', 'Facebook post', '2023-05-09'), line("Mom's birthday", 'calendar', '2020-05-08')], known);
  assert.equal([post, cal].sort(byTrust)[0], cal);
});

// the same two lists as in tests/test_answers.py
test('my own birthday, with the age in it', () => {
  for (const text of [
    "My birthday", "my birthday!", "My 34th birthday", "My 34th birthday: Cake on the balcony.", "My 34th bday", "My 1st birthday",
    "My 40th birthday party", "My thirtieth birthday", "My twenty-first birthday", "Today is my birthday", "My birthday on the boat", "My birthday in Lisbon",
    "My 34th birthday was lovely", "Мой день рождения", "Мой 34-й день рождения", "мой 34 день рождения: торт на балконе", "Моё 34-летие", "мое 40-летие",
    "Сегодня мой день рождения", "Мой др", "My 40th", "My 30th!", "my 50th: Everyone came.", "Turned 34 today",
    "I turned 34 today", "Just turned 30 today!", "I'm 34 today", "I am 34 years old today", "Мне сегодня 34", "Сегодня мне исполнилось 34",
  ]) assert.equal(who(text, 'my note'), 'me', text);
});

test("somebody else's, a line about it on another day, and everything else I count aren't my birthday", () => {
  for (const text of [
    "Mom's 60th birthday", "My mom's 60th birthday", "My cat's 3rd birthday", "My sister's birthday", "Leo's 40th", "My birthday wish list",
    "My 34th birthday plans", "My birthday is in two weeks", "My birthday is on June 3", "My birthday on Saturday", "My 34th birthday next week", "My 40th day in the new city",
    "My 40th run", "My 30th: the marathon at last", "My 10th", "My 34th", "My 3rd coffee", "Turned 34 pages",
    "Turned 34 heads", "Turned the heating on today", "I'm 34 weeks today", "I'm 34 minutes late", "I'm 100% sure", "My 34 favorite songs",
    "My 2 cents", "Birthday", "Мой день рождения через неделю", "Мой день рождения в субботу", "Мой друг и его день рождения", "Мой 34-й день в новом городе",
    "Мое 34-е письмо", "Мне сегодня 5 писем пришло", "Мне 34 раза звонили", "День рождения моей мамы",
  ]) assert.notEqual(who(text, 'my note'), 'me', text);
  assert.equal(who("Mom's 60th birthday", 'my note'), 'Mom');
  assert.equal(who('My 40th', 'Facebook post'), null, 'in a post it may be anything');
  assert.equal(who('My 34th birthday', 'Facebook post'), 'me');
});
