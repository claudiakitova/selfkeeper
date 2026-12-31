// Everyday questions in any order and any words: who somebody is to me, how old they were, when they come, what is ahead, and a line that
// says it in other words. The people here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildLife } from '../src/core/life.ts';
import { lostBy, withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { each, none, say, small } from './small.ts';

const today = '2027-01-05';
type Said = { posts: [string, string][]; replies: [string, string, string, string][] };
const NO_MORE: Said = { posts: [], replies: [] };
/** A small life in English, with family, a flight ahead and notes with something in them. */
export const nora = (more: Said = NO_MORE) => small({
  lasts: { 'Abuela Pilar': '2023-02-20' },
  today,
  notes: [
    ['2024-02-10', 'apartment', 'wifi password plum-tart-88. gate code 4417'], ['2025-03-03', 'allergies', 'penicillin and kiwi, tell every doctor'], ['2025-08-01', 'rent is 1450 since august'],
    ['2023-05-20', 'I rented a piano. The neighbors are brave.'], ['2020-06-01', 'I moved to Denver'],
  ],
  posts: [['2022-07-03', 'Hiked to the lake with Priya and swam'], ['2024-10-02', 'work is work'], ...more.posts],
  calendar: [['2027-01-09', 'Mami lands 4pm'], ['2027-01-13', 'Mami flies home'], ['2027-02-11', 'flight DEN-SAT'], ['2027-01-08', 'dentist'], ['2021-09-18', 'Tessa and Omar wedding']],
  replies: [
    ['2021-09-18', 'Tessa Moreau', 'we are married!!', 'I cried the whole time'], ['2023-03-08', 'Mami', 'Mija, abuela passed this morning', 'coming home now'],
    ['2021-11-03', 'Abuela Pilar', 'thank you!!', 'happy birthday abuela'], ['2022-11-03', 'Abuela Pilar', 'thank you mija', 'happy 78th birthday abuela!'], ['2024-06-02', 'Tessa Moreau', 'I had the baby! a girl, June', 'JUNE. oh my god'],
    ['2026-12-20', 'Mami', 'I already have the ticket, I arrive on the 9th', 'yes!! I will pick you up'], ['2025-02-14', 'Omar Haddad', 'I broke my wrist skiing', 'oh no'],
    ['2026-10-01', 'Priya Nair', 'I got the job at the museum!', 'I knew it'], ['2026-08-11', 'Priya Nair', 'did you eat', 'soup'], ...more.replies,
  ],
});

test('how old somebody was when they died, and nobody’s death is told as mine', async () => {
  await each(nora(), [
    ['how old was abuela when she died', /78/u], ['when did my grandma die', /Mar 8, 2023/u], ['when did abuela pass', /Mar 8, 2023/u], ['when is abuelas birthday', /November 3|Nov 3/u], ['whats abuelas bday', /November 3|Nov 3/u],
  ]);
});

test('when somebody comes is told by the calendar and by what they wrote last, and my flight is mine', async () => {
  await each(nora(), [
    ['when does mami get here', /January 9.*Mami lands 4pm/u], ['when is mami coming', /January 9/u], ['how long is mami staying', /^4 days/u], ['when does mami leave', /January 13/u],
    ['when do i fly to san antonio', /February 11.*DEN-SAT/u], ['whens my flight', /February 11.*DEN-SAT/u],
  ]);
  await none(nora(), ['when do i fly home', 'when is my flight'], /Mami flies/u);
});

test('what is ahead, whatever the order of the words', async () => {
  const same = say(await nora()('What do I have on Friday?'));
  assert.match(same, /wrote down|calendar/u);
  for (const question of ['anything on friday', 'friday what do i have', 'whats happening friday', 'am i free on friday']) assert.equal(say(await nora()(question)), same, question);
});

test('a wedding, a baby and a broken wrist of somebody else are not mine', async () => {
  await each(nora(), [['when is my wedding', '? Nothing here says so about me.'], ['did i break my wrist', /^\? Nothing here says/u], ["when did i have a baby", /^\? Nothing here says/u]]);
  await each(nora(), [['when was tessas wedding', /Sep 18, 2021/u], ['when did tessa have the baby', /Jun 2, 2024/u], ['who broke their wrist', /Omar/u]]);
});

test('all of a note answers, and a line that says it in other words', async () => {
  await each(nora(), [
    ['whats the wifi password', /plum-tart-88/u], ['wifi code', /plum-tart-88/u], ['what am i allergic to', /penicillin and kiwi/u], ['how much is my rent', /1450/u],
    ['when did i get the piano', /May 20, 2023/u],
  ]);
});

test('a habit, a count and what is best have no single line for an answer', async () => {
  await none(nora(), ['do i swim a lot', 'how many flights have i taken', 'what do i eat most', 'why did i cry', 'what was the best day of last week', 'can i ask you something', 'do i like my work'], /I wrote:|wrote: “/u);
});

test('whether I was somewhere is told by trips and photos, and not by a word like it', async () => {
  const ask = small({ today, posts: [['2020-04-04', 'Bored at home. I want to go to the sea'], ['2021-05-05', 'Paris Dunn sent me a card']] });
  await none(ask, ['Have I been to Paris?', 'have i ever been to the sea', 'was i ever in Paris'], /want to go|sent me a card/u);
});

/** The same in Russian. */
export const vera = (more: Said = NO_MORE) => small({
  today,
  notes: [['2024-02-10', 'квартира', 'пароль от вайфая слива88, код домофона 44к17'], ['2025-05-02', 'Развод оформили, все'], ['2014-06-09', 'Миша родился. 3400, кричит']],
  posts: more.posts,
  calendar: [['2027-01-09', 'мама прилетает 16:40'], ['2027-02-06', 'концерт Миши'], ['2026-11-16', 'шахматный турнир Миши']],
  replies: [
    ['2026-11-16', 'Мама', 'ну как там', 'миша второй на турнире! серебро'], ['2026-12-20', 'Мама', 'билет взяла, прилечу девятого', 'ура, встречу'], ['2026-10-01', 'Мама', 'давление сегодня 130 на 80', 'таблетку выпила?'],
    ['2020-05-17', 'Мама', 'давление сегодня 150 на 90', 'таблетку выпила?'], ['2022-06-22', 'Мама', 'сосед наш Петрович умер', 'ой, помню его'], ['2025-02-21', 'Мама', 'папу выписали, дома, ест кашу', 'обними его'],
    ['2021-07-24', 'Лена Орлова', 'сегодня расписались!', 'Лена, поздравляю'], ['2026-08-02', 'Лена Орлова', 'я в берлине, тут дождь', 'завидую'], ...more.replies,
  ],
});

test('возраст, приезд, планы и давление: любыми словами', async () => {
  await each(vera(), [
    ['сколько лет мише', /12/u], ['мише сколько', /12/u], ['когда мише будет 18', /2032/u], ['когда мама к нам собирается', /9 января/u], ['мама когда прилетает', /9 января/u],
    ['а 6 февраля что', /6 февраля/u], ['мамино давление', /130 на 80/u], ['какое у мамы давление', /130 на 80/u], ['какой пароль от вайфая', /слива88/u], ['кто умер из соседей', /Петрович/u],
    ['какое место миша занял на турнире', /второй на турнире/u], ['когда я развелась', /2 мая 2025/u], ['что ест папа', /кашу/u],
  ]);
  await none(vera(), ['когда моя свадьба', 'когда я выходила замуж'], /расписались/u);
});

test('what my family wrote to me about a death counts as known, and a friend’s own loss or a joke doesn’t', () => {
  const lost = (writer: string, name: string, theirs: string, mine = 'coming home now') => {
    const files = new FileLife();
    files.replies.push(['2023-03-08', writer, theirs, mine]);
    for (const one of [writer, name]) files.people.set(one, { first: '2019-01-01', last: '2022-12-01', messages: 100, mine: 50 });
    const life = buildLife([], [], [], new Towns(''), files);
    return lostBy(withDied({}, life, files), name);
  };
  for (const [writer, name, text] of [
    ['Mami', 'Abuela Pilar', 'Mija, abuela passed this morning'], ['Mom', 'Grandma', 'grandma died last night'], ['Mom', 'Aunt Rosa', 'your aunt Rosa died today'],
    ['Мама', 'Бабушка', 'бабушка умерла сегодня утром'], ['Оля сестра', 'Дедушка', 'дедушки не стало'],
  ]) assert.equal(lost(writer, name, text), 'died', text);
  for (const [writer, name, text] of [
    ['Mom', 'Grandma', 'my mom died'], ['Mom', 'Dad', 'Dad passed his exam'], ['Leo Hart', 'Grandma', 'grandma died'], ['Оля сестра', 'Папа', 'папа чуть не умер от смеха'], ['Мама', 'Папа', 'сосед Петрович умер, папа расстроен'],
  ]) assert.equal(lost(writer, name, text), null, text);
});

// Lines that have the words of a question and tell nothing of it: from a friend who writes a lot, and from my own posts on days like that.
export const CHATTER = `the password is cake lol|my mom voice is ready|dying of laughter|age is just a number|i swim in emails|money comes and goes, mostly goes|my doctor says hi, just kidding|school of life|grew up to be a person with three chargers
i broke my pencil|allergic to stairs|flight mode on|my heart says cake|a wedding cake on tv again|baby carrots for lunch|the rent of this umbrella|moved the chair again|i hate mondays|landing on the couch at six|how old is this cheese
she said yes to the dessert|piano in the elevator, again|i dream of a longer lunch|good news: there is bread|last one, i promise|happy birthday to my kettle`.split(/[|\n]/u);
export const CHATTER_RU = `пароль слон в комнате|мама дорогая|давление высокое, кофе низкий|возраст это число|свадебный торт опять в телевизоре|прилетела чайка и села|хорошие новости: есть хлеб|плохие новости: был хлеб|начальник этой кухни таймер
шесть лет ищу этот носок|умираю со смеху|в следующем году буду отвечать вовремя|развод на деньги в метро, смешно|худшая неделя для зонтов|ненавижу понедельники|первое место в очереди|папа римский в новостях|миша на севере проснулся
концерт холодильника|сплю как камень|любимая песня сейчас чайник|врач передает привет, шучу|сколько у нас ложек|переехал меня этот понедельник`.split(/[|\n]/u);
export const chatty = (lines: string[], name: string): Said => ({
  posts: lines.map((line, i) => [`20${19 + (i % 8)}-${String(1 + (i % 9)).padStart(2, '0')}-${String(3 + i).padStart(2, '0')}`, line]),
  replies: lines.flatMap((line, i) => [0, 1, 2].map((n): [string, string, string, string] => [`20${19 + ((i + n) % 8)}-${String(1 + ((i * 5 + n) % 11)).padStart(2, '0')}-${String(1 + ((i * 7 + n * 9) % 28)).padStart(2, '0')}`, name, line, lines[(i * 3 + n + 1) % lines.length]])),
});

/** An answer as it is said, and '?' for each way of saying that there is none. */
const told = (reply: Parameters<typeof say>[0]) => (reply.kind === 'unknown' ? '?' : say(reply));

test('a friend who writes a lot and says nothing changes no answer', async () => {
  const [quiet, loud] = [nora(), nora(chatty(CHATTER, 'Theo Lind'))];
  for (const question of [
    'whats the wifi password', 'gate code', 'what am i allergic to', 'how much is my rent', 'when did i rent a piano', 'when did i move to denver', 'when does mami land', 'when is my next flight', 'when is my dentist appointment', 'how old was abuela pilar when she died',
    'when did abuela die', 'who had a baby', 'when did omar break his wrist', 'when was tessas wedding', 'where does priya work', 'when did i get married', 'am i pregnant', 'who is my boss', 'how old am i', 'when did i break my arm', 'who do i hate', 'why am i sad in winter', 'when did i feel bad',
  ]) assert.equal(told(await loud(question)), told(await quiet(question)), question);
  const [quietRu, loudRu] = [vera(), vera(chatty(CHATTER_RU, 'Федя Лютик'))];
  for (const question of [
    'какой пароль от вайфая', 'какой код домофона', 'когда я развелась', 'когда родился миша', 'сколько лет мише', 'когда мама прилетает', 'какое у мамы давление', 'кто умер из соседей', 'какое место миша занял на турнире', 'что ест папа', 'когда концерт миши', 'когда лена расписалась',
    'кто мой начальник', 'мой начальник кто', 'когда моя свадьба', 'сколько мне лет', 'кого я ненавижу', 'почему мне грустно зимой', 'какая поездка была следующей', 'когда мне было хорошо', 'когда мне было плохо',
  ]) assert.equal(told(await loudRu(question)), told(await quietRu(question)), question);
});

test('a question for nothing but a time is told by that time, and never by a line of another year', async () => {
  await each(nora(), [
    ['What was 2026 like?', /^In 2026 I wrote with Priya and Mami\.$/u], ['Tell me about last summer', /^From June to August 2026 I wrote with Priya\.$/u], ['what happened in 2018', /^\? Nothing here is from 2018/u],
    ['what did i post in 2022', /^I wrote one post in 2022\. It is from Jul 3, 2022: “Hiked to the lake/u], ['my posts from 2024', /work is work/u],
  ]);
  await none(nora(), ['where did i work in 2022', 'was i sad last winter', 'how was the winter', 'Did I fall in 2023?', 'did i walk more in may than in june 2025'], /Hiked|rent is|piano/u);
  await each(vera(), [['что было в 2021', /^За 2021 год: в переписке: Лена\.$/u]]);
});

test('a note with a password or the code of a gate comes up only when it is asked for', async () => {
  await each(nora(), [['whats the wifi password', /plum-tart-88/u], ['what do i know about my apartment', /4417/u]]);
  await none(nora(), ['What was 2024 like?', 'what did i do in february 2024', 'surprise me', 'tell me something'], /plum-tart|4417/u);
  await each(vera(), [['какой код домофона', /44к17/u]]);
  await none(vera(), ['что было в 2024', 'что было 5 лет назад', 'что было в феврале 2024'], /слива88|44к17/u);
});
