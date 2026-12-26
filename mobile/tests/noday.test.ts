// Plans two people said and never gave a day (src/core/noday.ts). The sentences came first, both kinds, and the rule after
// them: a plan too few is fine, a wrong one is not.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { eveningsFree, offerWords, planOf, plansWithoutDay, nextDays, saidWhen, takenOff, type NoDay } from '../src/core/noday.ts';
import { Towns } from '../src/core/places.ts';
import { quietKept, withEx } from '../src/core/people.ts';
import { FileLife } from '../src/core/readers.ts';
import { withMaybeGone } from '../src/core/same.ts';

const TODAY = '2026-12-10';
const towns = new Towns('');
type Row = [day: string, by: 'me' | 'them', text: string];
/** A chat that went on long before and after, so nothing depends on where a copy ends. */
const AROUND: Row[] = [['2026-01-10', 'me', 'Happy new year'], ['2026-01-10', 'them', 'And to you'], ['2026-06-02', 'them', 'Look at this view'], ['2026-06-02', 'me', 'Beautiful']];
const AFTER: Row[] = [['2026-12-04', 'them', 'Listen to this song'], ['2026-12-04', 'me', 'I like it']];

function lifeOf(chats: Record<string, Row[]>, mine: Mine = {}, notes: { id: string; date: string; title: string; note: string }[] = [], to = '2026-12-09') {
  const files = new FileLife();
  const all: Record<string, Row[]> = { ...chats, Rita: [['2026-01-01', 'me', 'Good morning'], [to, 'them', 'Good morning to you']] };
  for (const [name, rows] of Object.entries(all)) {
    files.conversation(name, rows.map(([day, by, text]) => [day, by === 'me', text, null]));
    for (const [day, by] of rows) files.message(day, name, by === 'me');
  }
  return { life: buildLife([], notes, [], towns, files), files, mine };
}
const found = (rows: Row[], mine: Mine = {}) => plansWithoutDay(lifeOf({ Kai: [...AROUND, ...rows, ...AFTER] }, mine), TODAY);
const said = (text: string, answer: string): Row[] => [['2026-11-20', 'them', text], ['2026-11-20', 'me', answer]];
const wrote = (text: string, answer: string): Row[] => [['2026-11-20', 'me', text], ['2026-11-20', 'them', answer]];

const PLANS: [text: string, answer: string, title: string][] = [
  ["Let's have coffee sometime", "Yes, let's!", 'Coffee with Kai'],
  ["let's have coffee soon", 'Yes please', 'Coffee with Kai'],
  ['We should have coffee', 'Yes please', 'Coffee with Kai'],
  ['Coffee soon?', 'Yes!', 'Coffee with Kai'],
  ['We should go to the museum one of these days', 'Good idea', 'The museum with Kai'],
  ['we should go to the museum', 'We should!', 'The museum with Kai'],
  ['We really should grab lunch soon', 'Yes please', 'Lunch with Kai'],
  ['There is a new exhibition of old maps. We should see it together', "I'd love to", 'The exhibition with Kai'],
  ['Shall we go to the movies sometime?', 'Sure, gladly', 'A movie with Kai'],
  ['How about a walk soon?', 'Would love that', 'A walk with Kai'],
  ['We still have to go on that hike!', 'We do', 'The hike with Kai'],
  ['You have to come over for dinner sometime', 'Gladly', 'Dinner with Kai'],
  ["Let's catch up soon", 'Yes, absolutely', 'Catching up with Kai'],
  ['We should meet up again soon', 'Definitely', 'Meeting up with Kai'],
  ['We must go to a concert again', 'Absolutely. You choose', 'A concert with Kai'],
  ['I owe you a coffee', 'You do! Gladly', 'Coffee with Kai'],
  ["We should really get coffee sometime! It's been ages", 'Omg yes', 'Coffee with Kai'],
  ['I miss our walks. We should go for a walk again soon', "me too, yes let's", 'A walk with Kai'],
  ['we should go hiking again sometime', 'yessss', 'The hike with Kai'],
  ['You should come over for dinner soon!', 'would love to', 'Dinner with Kai'],
  ['we need to hang out soon', 'for sure', 'Meeting up with Kai'],
  ['Слушай, а давай как-нибудь в кино сходим?', 'о, давай', 'A movie with Kai'],
  ['Надо бы увидеться', 'надо!', 'Meeting up with Kai'],
  ['Давай как-нибудь сходим в музей', 'давай!', 'The museum with Kai'],
  ['Надо бы кофе попить', 'да, надо', 'Coffee with Kai'],
  ['Давай погуляем как-нибудь', 'С удовольствием', 'A walk with Kai'],
  ['Может, в кино как-нибудь сходим?', 'Хочу!', 'A movie with Kai'],
  ['Нам надо встретиться наконец', 'Да, обязательно', 'Meeting up with Kai'],
  ['Надо сходить на выставку', 'Конечно', 'The exhibition with Kai'],
  ['Надо на концерт вместе сходить', 'Конечно', 'A concert with Kai'],
  ['Когда-нибудь надо вместе пообедать', 'Согласна', 'Lunch with Kai'],
  // as people say it, with no «давай» before it, and with a "not" that means yes
  ['Сходим как-нибудь в театр?', 'С удовольствием, сто лет не была', 'The theater with Kai'],
  ['Пойдём как-нибудь на выставку?', 'Пойдём!', 'The exhibition with Kai'],
  ['Кофе как-нибудь?', 'С большим удовольствием', 'Coffee with Kai'],
  ['Давно не виделись, надо встретиться!', 'Да, давно пора', 'Meeting up with Kai'],
  ['Сто лет не виделись! Давай встретимся', 'Давай!', 'Meeting up with Kai'],
  ['В театр как-нибудь сходим?', 'Очень хочу', 'The theater with Kai'],
  ['А как-нибудь на концерт сходим?', 'Легко', 'A concert with Kai'],
  ['Выберемся как-нибудь в музей?', 'Почему бы и нет', 'The museum with Kai'],
  ['Встретимся как-нибудь?', 'Конечно', 'Meeting up with Kai'],
  ['Погуляем на днях?', 'Отличная идея', 'A walk with Kai'],
  ['Пообедаем как-нибудь?', 'Я только за', 'Lunch with Kai'],
  ['Не хочешь как-нибудь в кино сходить?', 'Хочу', 'A movie with Kai'],
  ['Не сходить ли нам как-нибудь в оперу?', 'Было бы здорово', 'The opera with Kai'],
  ['Почему бы нам не сходить как-нибудь в зоопарк?', 'Давай', 'The zoo with Kai'],
  ['Надо как-нибудь пересечься', 'Надо!', 'Meeting up with Kai'],
  ['Давай посидим где-нибудь на днях', 'Идёт', 'Meeting up with Kai'],
  ['Сходить бы нам в театр', 'Ещё бы', 'The theater with Kai'],
  ['Вот бы вместе на концерт сходить', 'Мечтаю', 'A concert with Kai'],
  ['Заходи как-нибудь на чай', 'Обязательно зайду', 'Tea with Kai'],
  ['Приходите как-нибудь на ужин', 'С радостью', 'Dinner with Kai'],
  ['С меня кофе', 'Договорились', 'Coffee with Kai'],
  ['Надо нам с тобой как-нибудь кофе выпить', 'Точно', 'Coffee with Kai'],
  ['Хочу как-нибудь с тобой в музей', 'И я', 'The museum with Kai'],
  ['Когда-нибудь мы сходим в эту оперу', 'Обязательно', 'The opera with Kai'],
  ['Нам бы увидеться', 'Да!', 'Meeting up with Kai'],
  ['Сто лет не были в кино, давай сходим', 'Согласен', 'A movie with Kai'],
  ['Так давно тебя не видела, хочется увидеться', 'И мне', 'Meeting up with Kai'],
  ['Может, сгоняем как-нибудь на концерт?', 'Давай!', 'A concert with Kai'],
  ['Я тебе должна ужин', 'Да!', 'Dinner with Kai'],
  ['Было бы здорово как-нибудь сходить в поход', 'Да, очень хочется', 'The hike with Kai'],
  ['Fancy a coffee sometime?', 'Why not', 'Coffee with Kai'],
  ['Are you up for a walk one of these days?', "I'd love that, haven't been out in ages", 'A walk with Kai'],
  ['Long time no see! We should meet up', 'That would be lovely', 'Meeting up with Kai'],
  ["We haven't seen each other in ages, let's have lunch", "Yes, can't wait", 'Lunch with Kai'],
  ["I'd love to go to the theater with you sometime", 'Me too', 'The theater with Kai'],
  ['Come over for dinner sometime', 'Gladly', 'Dinner with Kai'],
  ['How about we go to the zoo sometime', 'Count me in', 'The zoo with Kai'],
];

const NOT_PLANS: [text: string, answer: string, why: string][] = [
  // no plan to do something together
  ['We should talk', 'Ok', 'a talk nobody looks forward to'],
  ['We need to talk about the money', 'Yes', 'a talk about money'],
  ['You should go to the museum', 'Yes, good idea', 'mine alone'],
  ['I had coffee with my sister', 'Nice', 'what they did'],
  ['We have coffee at home', 'Good', 'coffee in a cupboard'],
  ['We should buy coffee', 'Yes', 'shopping'],
  ['She said we should have coffee', 'Yes', "somebody else's words"],
  ['We should have coffee with Tom', 'Yes', 'a third person'],
  ['We should go to the museum with the kids', 'Yes', 'others too'],
  ['We should have dinner with your parents', 'Yes', 'others too'],
  // it has a day
  ["Let's have coffee tomorrow", 'Yes!', 'tomorrow'],
  ["Let's have coffee on Thursday", 'Yes!', 'a weekday'],
  ["Let's have lunch at 1", 'Yes', 'an hour'],
  ['We should go to the museum this weekend', 'Yes, good idea', 'this weekend'],
  ['We should go to the museum in January', 'Yes, good idea', 'a month'],
  ['Coffee after work?', 'Yes!', 'today'],
  ["Let's have coffee sometime", 'Yes! Thursday?', 'the answer has a day'],
  ["Let's have coffee sometime", 'Sure, how about the 14th', 'the answer has a day'],
  ['Давай завтра кофе попьём', 'давай', 'tomorrow'],
  ['Давай сходим в музей в субботу', 'давай', 'a weekday'],
  ['Давай как-нибудь кофе попьём', 'давай, в пятницу?', 'the answer has a day'],
  // it is now, or something else
  ['we should do coffee in bed', 'yes', 'something else'],
  ['Do you want to have coffee?', 'yes please', 'right now'],
  ['want to grab coffee?', 'sure', 'right now'],
  ['Can we get coffee?', 'yes', 'right now'],
  ['How about coffee?', 'yes', 'right now'],
  ["let's grab a coffee", 'ok', 'right now'],
  ["let's have coffee", 'Yes', 'right now'],
  ["Let's do lunch", 'sure', 'right now'],
  ['Shall we go to the movies?', 'yes', 'tonight'],
  ["Let's go to the museum!", 'yes, getting dressed', 'right now'],
  ["Let's go to the museum", 'sure, 10 minutes', 'right now'],
  ["Let's have coffee soon, I'm downstairs", 'ok', 'right now'],
  ['We should see the doctor about the walk again', 'yes', 'a doctor'],
  ['What about the museum?', "yes it's nice", 'a question'],
  ['what about the concert, did you buy the tickets?', 'yes', 'it has a day'],
  ["let's take a walk down memory lane again", 'yes', 'a saying'],
  ["let's meet the deadline again", 'yes', 'work'],
  ['We have to meet the landlord again soon', 'yes', 'somebody else'],
  ['we need to meet up with the lawyer soon', 'yes', 'somebody else'],
  ['We must see the concert video again', 'yes', 'a video'],
  ["Let's catch up on work soon", 'yes', 'work'],
  ["let's have coffee like we used to", 'yes', 'what is over'],
  ['We should get coffee filters', 'yes', 'shopping'],
  ["let's get the coffee machine fixed again", 'ok', 'a machine'],
  ['we should visit grandma, lunch soon', 'yes', 'somebody else'],
  ["Let's see the museum photos again", 'yes', 'photos'],
  ["Let's play the concert album again", 'yes', 'music'],
  ['We should do a hike where nobody dies again', 'yes', 'a joke'],
  ["let's meet again never", 'yes', 'a joke'],
  ['Давай закажем кофе', 'давай', 'right now'],
  ['Давай встретимся', 'давай', 'right now'],
  ['Может, кофе?', 'давай', 'right now'],
  ['Может, в кино сходим?', 'Хочу!', 'tonight'],
  ['Давай на выставку сходим', 'Конечно', 'today, maybe'],
  ['Надо кофе заказать, пойдём', 'да', 'an errand'],
  ['Надо как-нибудь сходить за кофе', 'да', 'an errand'],
  ['Надо сходить за билетами в театр', 'да', 'an errand'],
  ['Надо встретить бабушку скоро', 'да', 'somebody else'],
  ['Пойдём выпьем кофе', 'пойдём, выхожу', 'right now'],
  ['We should have coffee', 'On my way', 'right now'],
  ['We should have coffee', 'Yes, coming down in 5 min', 'right now'],
  ["Let's have a coffee break", 'Yes', 'a break at work'],
  ["Let's have dinner", 'Yes', 'every evening'],
  ['Пойдём обедать', 'да', 'right now'],
  ["We should have dinner soon, I'm starving", 'yes', 'right now'],
  ["Let's meet again at the airport", 'yes', 'a journey'],
  ['We need to meet soon about the contract', 'yes', 'work'],
  ['We need to meet soon, it is urgent', 'yes', 'something hard'],
  ['We should get together soon and scatter the ashes', 'yes', 'something hard'],
  ['We have to go to the museum again, the teacher wants a report', 'yes', 'school'],
  ['Надо скоро встретиться, это важно', 'да, хорошо', 'something hard'],
  ['Надо скоро встретиться с юристом', 'да', 'somebody else'],
  ['Сходим в театр?', 'Давай', 'tonight'],
  ['Сходим как-нибудь в театр с Леной?', 'Давай', 'a third person'],
  ['Сходим в театр в субботу?', 'Давай', 'a weekday'],
  ['Скоро пойдём в кино', 'Да', 'a day is known already'],
  ['Концерт скоро', 'Да!', 'news'],
  ['Концерт на днях', 'Да, жду', 'news'],
  ['Кофе?', 'Давай', 'right now'],
  ['Увидимся как-нибудь', 'Давай', 'a goodbye'],
  ['See you soon!', 'Yes!', 'a goodbye'],
  ['Надо убраться в театре', 'Да', 'work'],
  ['Давно не был в театре', 'Я тоже', 'no plan'],
  ['Мы давно не виделись', 'Да, давно', 'no plan'],
  ['Сходили как-нибудь в музей?', 'Да', 'what they did'],
  ['Заходи на чай', 'Иду', 'right now'],
  ['С меня хватит', 'Да', 'something hard'],
  ['Пора обедать', 'Да', 'right now'],
  ['Пора в кино!', 'Да', 'right now'],
  ['Хорошо в театре', 'Да', 'news'],
  ['Сходим с тобой в аптеку?', 'Да', 'an errand'],
  ['Как-нибудь расскажу про концерт', 'Да, расскажи', 'a story'],
  ['Кофе как-нибудь сам сделаешь', 'Да', 'a kitchen'],
  ['В театре давно не топят, надо сходить', 'Да', 'news'],
  ['Как-нибудь сходим в поход, когда вернёшься', 'Да', 'not yet'],
  ['Кофе на днях закончился', 'Да', 'shopping'],
  ['Надо встретить тебя в театре?', 'Да', 'an errand'],
  ['Fancy a coffee?', 'Yes', 'right now'],
  ['Come over for dinner', 'Yes', 'right now'],
  ["I haven't been to the theater in ages", 'Me too', 'no plan'],
  // no yes
  ['Сходим как-нибудь в театр?', 'Не люблю театр', 'no'],
  ['Сходим как-нибудь в театр?', 'Может быть', 'hardly'],
  ['Сходим как-нибудь в театр?', 'Да я не хочу', 'no'],
  ['Кофе как-нибудь?', 'Нет', 'no'],
  ["Let's have coffee sometime", "I can't, sorry", 'no'],
  ["Let's have coffee sometime", 'Maybe', 'hardly'],
  ["Let's have coffee sometime", "We'll see", 'hardly'],
  ["Let's have coffee sometime", "Yes, but I don't think I can", 'no'],
  ["Let's have coffee sometime", 'How was the trip?', 'no answer to it'],
  ['Давай как-нибудь сходим в кино', 'не хочу', 'no'],
  ['Давай как-нибудь сходим в кино', 'посмотрим', 'hardly'],
  // it is over, or was never meant
  ['We should have gone to the museum', 'Yes', 'too late'],
  ["We should've had coffee", 'Yes', 'too late'],
  ['Надо было сходить в музей', 'Да', 'too late'],
  ['We never go to the museum anymore, we should go', 'Yes', 'a reproach'],
  ['You never want to go to the movies with me. We should go', 'Yes', 'a reproach'],
  ["Let's not go to the museum", 'Yes, good idea', 'not'],
  ['We should have coffee on the moon', 'Yes!', 'a joke'],
  ['We should go to the museum haha', 'Yes', 'a joke'],
  ['We should go to the museum and steal a painting', 'lol yes', 'a joke'],
  ['Давай как-нибудь сходим в оперу', 'ага, лет через сто', 'a joke'],
  ['Давай как-нибудь сходим в музей ахаха', 'давай', 'a joke'],
  // it waits for something
  ["Let's have coffee when you are back", 'Yes!', 'not yet'],
  ['If we both survive this, we should have coffee', 'Yes', 'if'],
  ['We should have coffee after the exam', 'Yes', 'not yet'],
  ['Давай кофе попьём, когда вернёшься', 'давай', 'not yet'],
  // hard things
  ['We should have coffee. I miss her since the funeral', 'Yes', 'grief'],
  ['My therapist says we should have coffee', 'Yes', 'therapy'],
  ['You ruined everything. We should have coffee and talk it over', 'Yes', 'a quarrel'],
  ["Let's have a beer sometime", 'Yes!', 'alcohol'],
];

test('plans that two people said and gave no day, in English and Russian', () => {
  for (const [text, answer, title] of PLANS) {
    for (const rows of [said(text, answer), wrote(text, answer)]) {
      const plans = found(rows);
      assert.deepEqual(plans.map((one) => one.title), [title], `${text} / ${answer}`);
      assert.equal(plans[0].text, text);
      assert.equal(plans[0].day, '2026-11-20');
      assert.equal(plans[0].mine, rows[0][1] === 'me');
    }
  }
});

test('what is no plan, has a day, is a joke, a quarrel or over never comes up', () => {
  for (const [text, answer, why] of NOT_PLANS) {
    for (const rows of [said(text, answer), wrote(text, answer)]) assert.deepEqual(found(rows).map((one) => one.title), [], `${why}: ${text} / ${answer}`);
  }
});

const COFFEE = said("Let's have coffee sometime", 'Yes, gladly');
const MORE: [row: Row[], why: string][] = [
  [[['2026-11-21', 'them', 'Is Saturday good for you?'], ['2026-11-21', 'me', 'Yes']], 'they found a day right after'],
  [[['2026-11-26', 'them', 'Thanks for the coffee!']], 'it happened'],
  [[['2026-11-26', 'them', 'So good to see you yesterday']], 'we met'],
  [[['2026-11-26', 'me', "I'm here, where are you?"]], 'we were meeting'],
  [[['2026-11-26', 'them', "I don't drink coffee anymore"]], 'spoken of again'],
  [[['2026-11-26', 'them', 'How could you say that to me'], ['2026-11-26', 'me', "Don't write to me"]], 'a quarrel since'],
  [[['2026-11-26', 'them', 'Спасибо за вчерашний вечер, рада была увидеться']], 'мы виделись'],
];
test('a plan that found a day, came true or was followed by a quarrel is gone', () => {
  assert.equal(found(COFFEE).length, 1);
  for (const [more, why] of MORE) assert.deepEqual(found([...COFFEE, ...more]), [], why);
  // the same plan said again counts from the last time
  const again = found([...COFFEE, ['2026-11-30', 'me', 'We still have to have that coffee'], ['2026-11-30', 'them', 'We do!']]);
  assert.deepEqual(again.map((one) => [one.title, one.day]), [['Coffee with Kai', '2026-11-30']]);
});

test('a plan nobody answered is not said by two people', () => {
  assert.deepEqual(found([['2026-11-20', 'them', "Let's have coffee sometime"]]), []);
  assert.deepEqual(found([['2026-11-20', 'me', "Let's have coffee sometime"], ['2026-11-24', 'me', 'Yes, we should']]), [], 'only I spoke');
});

test('only the last few months, and only while my copy of the chats is new enough to know', () => {
  const old = (day: string): Row[] => [[day, 'them', "Let's have coffee sometime"], [day, 'me', 'Yes!']];
  assert.equal(found(old('2026-09-01')).length, 1);
  assert.equal(found(old('2026-07-20')).length, 0, 'too long ago');
  const chats = { Kai: [...AROUND, ...COFFEE] };
  assert.equal(plansWithoutDay(lifeOf(chats), TODAY).length, 1);
  assert.equal(plansWithoutDay(lifeOf(chats, {}, [], '2026-11-21'), TODAY).length, 0, 'the copy ends a day later: they may have met since');
  assert.equal(plansWithoutDay({ ...lifeOf(chats), ends: new Map([['Kai', '2026-11-21'], ['Rita', '2026-12-09']]) }, TODAY).length, 0, 'the copy of this chat does');
  assert.equal(plansWithoutDay(lifeOf(chats), '2027-01-20').length, 0, 'a copy over a month old says nothing about now');
});

test('nobody who has died, whom I keep out, an ex, a business, a group or a time in care', () => {
  const on = (mine: Mine) => found(COFFEE, mine).length;
  assert.equal(on({}), 1);
  assert.equal(on({ [mineKey.personGone('Kai')]: 'yes' }), 0);
  assert.equal(on({ [mineKey.personQuiet('Kai')]: 'yes' }), 0);
  assert.equal(on({ [mineKey.care('2026-11')]: 'yes' }), 0);
  assert.equal(on({ [mineKey.personIs('Kai')]: 'my landlord' }), 0);
  const { life } = lifeOf({ Kai: [...AROUND, ...COFFEE, ...AFTER] });
  assert.equal(on(withMaybeGone({ [mineKey.personGone('Kai Berg')]: 'yes' }, life)), 0, 'maybe another name of someone who has died');
  assert.equal(on(withEx({ [mineKey.personIs('Kai')]: 'my ex-boyfriend' })), 0);
  const as = (name: string) => plansWithoutDay(lifeOf({ [name]: [...AROUND, ...COFFEE, ...AFTER] }), TODAY).length;
  assert.equal(as('Lumen Dental Clinic'), 0);
  assert.equal(as('an unknown number'), 0);
  const files = new FileLife();
  files.inGroup('Choir (group)', COFFEE.map(([day, by, text], i) => [day, by === 'me' ? '' : 'Kai', text, i]));
  for (const [day, by] of [...COFFEE, ['2026-12-09', 'me', '']]) files.message(day, 'Choir (group)', by === 'me');
  assert.deepEqual(plansWithoutDay({ life: buildLife([], [], [], towns, files), files, mine: {} }, TODAY), []);
});

test('a note or a calendar line of mine about it says it has a day', () => {
  const chats = { Kai: [...AROUND, ...COFFEE, ...AFTER] };
  const note = (date: string, title: string) => plansWithoutDay(lifeOf(chats, {}, [{ id: 'n', date, title, note: '' }]), TODAY).length;
  assert.equal(note('2026-12-12', 'Coffee with Kai'), 0);
  assert.equal(note('2026-12-12', 'Coffee beans'), 1);
  assert.equal(note('2026-10-12', 'Coffee with Kai'), 1, 'before we said it');
  assert.equal(plansWithoutDay({ ...lifeOf(chats), events: [['2026-12-15', 'Kai coffee']] }, TODAY).length, 0);
});

const plan = (mine: Mine = {}): NoDay => plansWithoutDay({ ...lifeOf({ Kai: [...AROUND, ...COFFEE, ...AFTER] }), mine }, TODAY)[0];
test('what I marked: offered, a day, or not a plan, each kept under the plan and undone', () => {
  const { id } = plan();
  assert.equal(id, '2026-11-20:coffee:Kai');
  const part = (name: string) => mineKey.part('noday', id, name);
  assert.equal(plan({ [part('gone')]: 'yes' }), undefined);
  assert.equal(plan({ [part('offered')]: '2026-12-17' }).offered, '2026-12-17');
  assert.equal(plan({ [part('offered')]: '2026-12-08' }), undefined, 'that day is over: we may have met, so it does not come up as open');
  assert.equal(plan({ [part('day')]: '2026-12-17' }).agreed, '2026-12-17');
  assert.equal(plan({ [part('day')]: '2026-12-08' }), undefined, 'it was');
  // my offer is in a newer copy of the chat, so the chat has a day now: what I offered still waits for the answer
  const know = lifeOf({ Kai: [...AROUND, ...COFFEE, ...AFTER, ['2026-12-08', 'me', 'Coffee on Thursday?']] });
  assert.deepEqual(plansWithoutDay({ ...know, mine: {} }, TODAY), []);
  assert.deepEqual(plansWithoutDay({ ...know, mine: { [part('offered')]: '2026-12-17' } }, TODAY).map((one) => [one.title, one.offered]), [['Coffee with Kai', '2026-12-17']]);
  assert.equal(planOf('2026-11-20:coffee:An:odd:name')?.name, 'An:odd:name');
  assert.equal(planOf('nonsense'), null);
});

test('what I took off the list can come back, also later and beside three newer ones', () => {
  const chats = Object.fromEntries(['Kai', 'Ada', 'Bo', 'Cy', 'Di'].map((name, i) => [name, [...AROUND, [`2026-11-1${i}`, 'them', "Let's have coffee sometime"], [`2026-11-1${i}`, 'me', 'Yes!'], ...AFTER] as Row[]]));
  const know = lifeOf(chats);
  const mark = (name: string, i: number, part: string) => ({ [mineKey.part('noday', `2026-11-1${i}:coffee:${name}`, part)]: 'yes' });
  const names = (mine: Mine) => [plansWithoutDay({ ...know, mine }, TODAY).map(({ name }) => name), takenOff({ ...know, mine }, TODAY).map(({ name }) => name)];
  assert.deepEqual(names({}), [['Di', 'Cy', 'Bo'], []]);
  const off = { ...mark('Kai', 0, 'gone'), ...mark('Cy', 3, 'gone') };
  assert.deepEqual(names(off), [['Di', 'Bo', 'Ada'], ['Cy', 'Kai']]);
  // Kai is older than the three shown: put back by hand, his plan is there all the same
  assert.deepEqual(names({ ...mark('Kai', 0, 'back'), ...mark('Cy', 3, 'gone') }), [['Di', 'Bo', 'Ada', 'Kai'], ['Cy']]);
  // nobody I lost, and nobody I keep out of Today, waits in that fold either
  assert.deepEqual(names({ ...off, [mineKey.personGone('Cy')]: 'yes', ...(Object.fromEntries(quietKept({}, 'Kai', true, '2027-01-05').filter(([, words]) => words)) as Mine) })[1], []);
});

test('three at most, the newest first, and one of a kind with a person', () => {
  const chats = Object.fromEntries(['Kai', 'Ada', 'Bo', 'Cy', 'Di'].map((name, i) => [name, [...AROUND, [`2026-11-1${i}`, 'them', "Let's have coffee sometime"], [`2026-11-1${i}`, 'me', 'Yes!'], ...AFTER] as Row[]]));
  assert.deepEqual(plansWithoutDay(lifeOf(chats), TODAY).map((one) => one.name), ['Di', 'Cy', 'Bo']);
});

test('evenings without plans: nothing with a time between 5 and 11 PM', () => {
  const at = (day: string, hour: number, minute = 0) => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), hour, minute).getTime();
  const event = (day: string, from: number, until: number, allDay = false) => ({ from: at(day, from), until: at(day, until), allDay });
  const events = [
    event('2026-12-11', 18, 20), // in the evening
    event('2026-12-12', 9, 17), // ends at 5 PM
    event('2026-12-13', 0, 23, true), // all day: no time
    event('2026-12-14', 16, 18), // runs into it
    event('2026-12-15', 23, 24), // begins at 11 PM
    { from: at('2026-12-16', 12), until: at('2026-12-18', 12), allDay: false }, // over days
  ];
  assert.deepEqual(eveningsFree(events, TODAY, { most: 4 }), ['2026-12-12', '2026-12-13', '2026-12-15', '2026-12-18']);
  assert.deepEqual(eveningsFree(events, TODAY, { most: 3, taken: ['2026-12-13'] }), ['2026-12-12', '2026-12-15', '2026-12-18'], 'a plan of my own is one too');
  assert.deepEqual(eveningsFree([event('2026-12-11', 18, 18)], TODAY, { most: 1 }), ['2026-12-12'], 'a moment with a time is a plan');
  assert.deepEqual(eveningsFree([], '2026-12-22', { most: 6 }), ['2026-12-23', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'], 'not on the holidays');
  assert.deepEqual(nextDays(TODAY, 3), ['2026-12-11', '2026-12-12', '2026-12-13']);
});

test('my words with the day, in the language we wrote in', () => {
  const words = (text: string, answer: string, day: string) => offerWords(found(said(text, answer))[0], day, TODAY);
  assert.equal(words("Let's have coffee sometime", 'Yes!', '2026-12-15'), 'Coffee on Tuesday?');
  assert.equal(words("Let's have coffee sometime", 'Yes!', '2026-12-11'), 'Coffee tomorrow?');
  assert.equal(words("Let's have coffee sometime", 'Yes!', '2026-12-22'), 'Coffee on Tuesday, December 22?');
  assert.equal(words('We should go to the museum', 'We should!', '2026-12-15'), 'The museum on Tuesday?');
  assert.equal(words("Let's catch up soon", 'Yes, absolutely', '2026-12-15'), 'Are you free on Tuesday?');
  assert.equal(words('Давай как-нибудь сходим в музей', 'давай!', '2026-12-15'), 'В музей во вторник?');
  assert.equal(words('Надо бы кофе попить', 'да, надо', '2026-12-23'), 'Кофе в среду, 23 декабря?');
  assert.equal(words('Нам надо встретиться наконец', 'Да, обязательно', '2026-12-11'), 'Увидимся завтра?');
});

test('when we said it, with the year once it is another one', () => {
  assert.equal(saidWhen('2026-11-20', '2026-12-10'), 'November 20');
  assert.equal(saidWhen('2026-11-20', '2027-01-08'), 'November 20, 2026');
});

test('a big life is read in a moment', () => {
  const chats: Record<string, Row[]> = {};
  for (let who = 0; who < 1200; who += 1) {
    const rows: Row[] = [];
    for (let n = 0; n < 34; n += 1) rows.push([`2026-${String(1 + (n % 12)).padStart(2, '0')}-0${1 + (n % 9)}`, n % 2 ? 'me' : 'them', n % 11 ? 'We should see how the work on the new shelves goes, it takes a while' : "Let's have coffee sometime"]);
    chats[`Person ${who}`] = rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }
  const know = lifeOf(chats);
  plansWithoutDay(know, '2026-12-09');
  let best = Infinity;
  for (let n = 0; n < 3; n += 1) {
    const start = performance.now();
    plansWithoutDay({ ...know, files: Object.assign(new FileLife(), know.files), mine: {} }, TODAY);
    best = Math.min(best, performance.now() - start);
  }
  assert.ok(best < 400, `${Math.round(best)} ms`);
});
