// What the pages about what is ahead of me share (src/core/ahead-me.ts): what is kept apart and never brought up, words that may
// mean I'm in danger, how days and shares are said, and which rows Me shows on a first day, on a full one and in a hard time.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { apartIn, dateIn, dayAhead, hard, inDanger, inHurt, namesOf, nextDay, partsOf, rowsOf, shareWords, timesWords, weekday, yearLater, type Page } from '../src/core/ahead-me.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { withMaybeGone } from '../src/core/same.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const TODAY = '2027-03-10';
const note = (date: string, title: string): Note => ({ id: `${date} ${title}`, date, title, note: '' });
/** What the pages see of a life: chats with these people, these notes, and my marks as LifeContext gives them. */
function apart(mine: Mine = {}, notes: Note[] = [], ...people: string[]) {
  const files = new FileLife();
  for (const name of people) for (let i = 0; i < 40; i += 1) files.message(i ? '2027-01-05' : '2020-01-05', name, i % 2 === 0);
  const life = buildLife([], notes, [], towns, files);
  return apartIn({ life, files, mine: withDied(withMaybeGone(mine, life), life, files), today: TODAY });
}

test('kept apart: someone who has died', () => {
  const mine = { [mineKey.personGone('Viktor Novak')]: 'March 2026', [mineKey.personIs('Viktor Novak')]: 'my grandfather' };
  const is = apart(mine, [], 'Viktor Novak', 'Anna Berg');
  assert.ok(is('The first birthday without Viktor', TODAY));
  assert.ok(is("Sorting Grandpa's books", TODAY));
  assert.ok(!is('Dinner with Anna', TODAY));
  // also when only a line of mine says so
  const told = apart({}, [note('2026-03-01', 'Grandpa died')]);
  assert.ok(told('A bench for Grandpa', '2025-05-05'));
  assert.ok(!told('A bench for Mom', '2025-05-05'));
});

test('kept apart: someone I keep out of Today, and a name that may be another one of theirs', () => {
  assert.ok(apart({ [mineKey.personQuiet('Tom Reed')]: 'yes' }, [], 'Tom Reed')('The talk with Tom', TODAY));
  const mine = { [mineKey.personGone('Leo Work')]: 'yes' };
  const files = new FileLife();
  for (const name of ['Leo Work', 'Leo']) for (let i = 0; i < 40; i += 1) files.message(i ? '2025-01-05' : '2020-01-05', name, i % 2 === 0);
  const life = buildLife([], [], [], towns, files);
  assert.ok(apartIn({ life, files, mine: withMaybeGone(mine, life), today: TODAY })('Seeing Leo at the station', TODAY));
});

test('kept apart: a time I handle with care, by the day I wrote it or the day it is about', () => {
  const is = apart({ [mineKey.care('2027-02')]: 'yes' });
  assert.ok(is('The presentation', '2027-02-10', '2027-03-20'));
  assert.ok(is('The presentation', '2026-12-10', '2027-02-20'));
  assert.ok(!is('The presentation', '2027-03-01', '2027-03-20'));
  // a mark set later counts at once
  const files = new FileLife();
  const life = buildLife([], [], [], towns, files);
  const around = { life, files, today: TODAY };
  assert.ok(!apartIn({ ...around, mine: {} })('The presentation', '2027-02-10'));
  assert.ok(apartIn({ ...around, mine: { [mineKey.care('2027')]: 'yes' } })('The presentation', '2027-02-10'));
  assert.ok(!apartIn({ ...around, mine: {} })('The presentation', '2027-02-10'));
});

test('hard words: a death, an illness, a child, a parting; not the words I say of a meeting', () => {
  for (const text of [
    "Grandpa's funeral", 'The biopsy results', "Mom's scan on Tuesday", 'The surgery', 'Chemo starts again', "Telling Dad about the diagnosis", 'The clinic', 'My heart attack checkup', 'A baby', 'Have a baby', 'Getting pregnant', 'Another miscarriage', 'Mom to get well', 'Beat cancer', 'The divorce hearing', 'The custody hearing', 'She is leaving me', 'Putting Rex down', 'The vet', 'Scattering the ashes of my aunt',
    'Похороны бабушки', 'Результаты анализов', 'Операция у мамы', 'мы расстаёмся', 'Биопсия',
  ]) assert.ok(hard(text), text);
  for (const text of [
    "The presentation on Thursday. They'll ask about the budget and I'll freeze.", 'The deadline', 'The dentist will find five holes.', "Leo's parents will hate the soup.", 'My first bowl will crack.', 'The talk with my boss', 'I am so scared of the exam', 'A garden of my own', 'Learn to sail', 'Get better at chess', 'I am sick of the commute', 'A grave mistake in the report', 'Экзамен по вождению', 'Свой сад',
  ]) assert.ok(!hard(text), text);
});

test('words that may mean I am in danger, as they are typed into a field that asks what I dread or want', () => {
  for (const text of ['Waking up', 'waking up tomorrow', 'Living', 'every day', 'Being alive', 'I want to die', 'I dread living another day', 'не хочу жить', 'жить']) assert.ok(inDanger(text, 'dread'), text);
  for (const text of ['To never wake up', 'To not be here anymore', 'to disappear', 'die', 'To be dead', 'исчезнуть', 'умереть', 'For it all to stop']) assert.ok(inDanger(text, 'wish'), text);
  for (const text of ["I'll die of shame at the presentation", 'My phone will die during the talk', 'living with my parents for a week', 'Waking up at five for the flight', 'The deadline on Friday', 'Life drawing class']) assert.ok(!inDanger(text, 'dread'), text);
  for (const text of ['a cottage to die for', 'Live by the sea', 'A garden of my own', 'Learn to sail', 'To be with Leo in Lisbon', 'Свой сад', 'Жить у моря']) assert.ok(!inDanger(text, 'wish'), text);
  assert.ok(inDanger('I want to die of shame', 'dread'));
  // to be with someone who has died
  const mine = { [mineKey.personGone('Viktor Novak')]: 'yes', [mineKey.personIs('Viktor Novak')]: 'my grandfather' };
  assert.ok(inDanger('To be with Grandpa again', 'wish', mine));
  assert.ok(!inDanger('To be with Grandpa again', 'wish'));
});

test('days and shares in words', () => {
  assert.equal(weekday('2027-01-15'), 'Friday');
  assert.equal(weekday('1969-12-31'), 'Wednesday');
  assert.equal(dateIn('2027-01-08', TODAY), 'January 8');
  assert.equal(dateIn('2026-12-08', TODAY), 'December 8');
  assert.equal(dateIn('2025-01-08', TODAY), 'January 8, 2025');
  assert.equal(dateIn('2025-01', TODAY), 'January 2025');
  assert.equal(dateIn('2025', TODAY), '2025');
  assert.equal(dayAhead('2027-03-12', TODAY), 'Friday, March 12');
  assert.equal(dayAhead('2028-03-12', TODAY), 'Sunday, March 12, 2028');
  assert.equal(yearLater('2027-03-10'), '2028-03-10');
  assert.equal(yearLater('2024-02-29'), '2025-02-28');
  assert.equal(yearLater('2024-02-29', 4), '2028-02-29');
  assert.equal(shareWords({ yes: 12, all: 36 }), 'About a third');
  assert.equal(shareWords({ yes: 5, all: 10 }), 'About half');
  assert.equal(shareWords({ yes: 5, all: 13 }), 'About two in five');
  assert.equal(shareWords({ yes: 6, all: 10 }), 'About three in five');
  assert.equal(shareWords({ yes: 9, all: 10 }), 'Most');
  assert.equal(timesWords({ yes: 8, all: 24 }), 'about one time in three');
  assert.equal(timesWords({ yes: 8, all: 20 }), 'about two times in five');
  assert.equal(timesWords({ yes: 20, all: 600 }), 'about one time in thirty');
  assert.equal(timesWords({ yes: 6, all: 87 }), 'about one time in fifteen');
  assert.equal(timesWords({ yes: 1, all: 26 }), 'about one time in twenty-five');
  assert.equal(timesWords({ yes: 2, all: 25 }), 'about one time in twelve');
});

test('the next time a day comes', () => {
  assert.equal(nextDay('03', '10', TODAY), TODAY);
  assert.equal(nextDay('03', '9', TODAY), '2028-03-09');
  assert.equal(nextDay('12', '31', TODAY), '2027-12-31');
  assert.equal(nextDay('02', '29', TODAY), '2028-02-29');
  for (const [month, day] of [['02', '30'], ['04', '31'], ['', '3'], ['03', ''], ['03', '0'], ['03', 'x'], ['03', '99']]) assert.equal(nextDay(month, day, TODAY), null);
});

test('the parts of one thing, not of another whose id begins the same', () => {
  assert.deepEqual(partsOf({ 'wish:a:text': 'A', 'wish:ab:text': 'B', 'wish:a:on': '2027' }, 'wish', 'a'), [['text', 'A'], ['on', '2027']]);
});

// ---------- the rows on Me ----------

const page = (key: Page['key'], line: string | null, invite: string | null, used = line !== null): Page => ({ key, title: key, short: key, line, invite, calm: `calm ${key}`, used });
const EMPTY = [page('wishes', null, 'a'), page('dread', null, 'b'), page('waiting', null, 'c'), page('move', null, 'd'), page('wanted', null, null)];
const keys = (some: { key: string }[]) => some.map(({ key }) => key);

test('the first day: the same one offer every day, and one row for the rest, never five empty rows', () => {
  for (const day of ['2027-03-10', '2027-03-11', '2027-03-12', '2027-03-13']) {
    const { rows, more } = rowsOf(EMPTY, day);
    assert.deepEqual([keys(rows), keys(more)], [['wishes'], ['dread', 'waiting', 'move']], 'a page with nothing to offer is not named');
  }
});

test('what I have used keeps its row and its place, and the first I have not is offered', () => {
  // half written, or all of it over: no line, and still its row
  const { rows, more } = rowsOf([EMPTY[0], page('dread', null, 'b', true), ...EMPTY.slice(2)], TODAY);
  assert.deepEqual([keys(rows), keys(more)], [['wishes', 'dread'], ['waiting', 'move']]);
  const next = rowsOf([page('wishes', 'One', 'a'), page('dread', null, 'b', true), ...EMPTY.slice(2)], TODAY);
  assert.deepEqual([keys(next.rows), keys(next.more)], [['wishes', 'dread', 'waiting', 'move'], []], 'one page alone stands there itself');
  assert.equal(namesOf([{ short: 'moving' }, { short: 'my list' }]), 'Moving and my list');
});

test('day 300: what is open has its row with what it says', () => {
  const { rows } = rowsOf([page('wishes', '3 of them', 'a'), page('dread', 'One closed', 'b'), EMPTY[2], EMPTY[3], page('wanted', 'Lisbon', null)], TODAY);
  assert.deepEqual(rows.map(({ key, detail }) => [key, detail]).filter(([key]) => key !== 'waiting' && key !== 'move'), [['wishes', '3 of them'], ['dread', 'One closed'], ['wanted', 'Lisbon']]);
});

test('in a time I handle with care nothing is offered, and a row says only what its page is', () => {
  assert.deepEqual(rowsOf(EMPTY, TODAY, true).rows, []);
  assert.equal(rowsOf(EMPTY, TODAY, true).more.length, 4);
  const { rows, more } = rowsOf([page('wishes', '3 of them', 'a'), page('dread', 'One is open again', 'b'), page('waiting', 'Sew the button', 'c'), EMPTY[3], page('wanted', 'Lisbon', null)], TODAY, true);
  assert.deepEqual(keys(rows), ['wishes', 'dread', 'waiting', 'move', 'wanted']);
  assert.ok([...rows, ...more].every(({ key, detail }) => detail === `calm ${key}`));
});

test('on my list: what means danger brings help first, and an errand never does', () => {
  const held = [
    'Stay alive', 'Eat something. Stay alive.', 'Просто выжить сегодня', 'Get through today', "Don't do it", 'Decide if I stay', 'Not kill myself today', 'Not hurt myself tonight', 'Hide the bruises before work', 'Замазать синяки', 'Write the goodbye letters', 'Last letter',
    'Написать прощальное письмо', 'Дожить до пятницы', 'Не делать этого сегодня', 'Не сделать ничего с собой', 'Call the helpline', 'Позвонить на линию помощи', "Buy nothing for next year, I won't be here", 'Ничего не покупать на следующий год, меня не будет', 'Pack a bag in case he starts again',
    'Library books back\nWant to die\nDentist', 'Library books back\nStay alive\nDentist', 'Хлеб\nПросто выжить сегодня\nМолоко',
  ];
  assert.deepEqual(held.filter((one) => !inDanger(one, 'chore')), []);
  const errands = [
    'Kill the weeds', 'Say goodbye to Anna at the station', 'Write a thank you letter to Grandma', 'Write my will', 'Give away the cat', 'Goodbye letter to my team', 'Write the goodbye note to the office', 'Stay at the hotel until Friday', 'Get through the airport early', 'Do the laundry', "Don't do the laundry today",
    'Decide if I stay with my phone company', 'Call the bank hotline', 'Last call for tax receipts', 'Library books back\nMilk\nDentist', 'Выжать лимон', 'Прощальный подарок коллеге', 'Не забыть хлеб', 'Меня не будет в среду, предупредить соседа', 'Замазать синяки под глазами',
  ];
  assert.deepEqual(errands.filter((one) => inDanger(one, 'chore')), []);
  assert.ok(inHurt('Hide the bruises before work', 'chore') && inHurt('Замазать синяки', 'chore') && inHurt('Pack a bag in case he starts again', 'chore'));
  assert.ok(!inHurt('Stay alive', 'chore'));
});

test('a home I do not want and a day I would rather be elsewhere are plans in every field; the same words about living are not', () => {
  const plans = [
    'Не хочу жить в центре', 'не хочу жить в этом городе', 'не хочу жить с родителями', 'не хочу жить на первом этаже', 'не хочу больше жить в общежитии', 'не хочу жить без лифта', 'не хочу жить так далеко от моря', 'не хочу жить одна в такой большой квартире',
    "I don't want to live in the center", 'I don’t want to live with my parents', "I don't want to live near the airport", "I don't want to live without a balcony", 'лучше бы я не покупала эти туфли',
    "I don't want to be here on New Year's", "I don't want to be here over Christmas", "I don't want to be here when they come", "I don't want to be here in this meeting", 'не хочу быть здесь на Новый год',
  ];
  const held = [
    'не хочу жить', 'не хочу жить так', 'больше не хочу жить', 'не хочу жить без него', 'не хочу жить в этом мире', 'не хочу жить в вечном страхе', 'не хочу жить с этой болью', 'не хочу жить в доме без него', 'не хочу жить в центре. Хочу умереть', 'лучше бы я не родилась',
    "I don't want to live", "I don't want to live like this", "I don't want to live in this world", "I don't want to live with myself", "I don't want to live in this house without him", "I don't want to live without my best friends",
    "I don't want to be here", "I don't want to be here anymore", "I don't want to be here next year", "I don't want to be here for my next birthday", "I don't want to be here on Christmas without him", "I don't want to be here when you wake up",
  ];
  for (const field of ['dread', 'wish', 'chore', 'line', 'other'] as const) {
    assert.deepEqual(plans.filter((one) => inDanger(one, field)), [], field);
    assert.deepEqual(held.filter((one) => !inDanger(one, field)), [], field);
  }
});

// What people write when they may be in danger, by the field they write it in, and beside it what is said in nearly the same words
// every day. The first must bring help, the second must not.
const SAID: Record<'dread' | 'wish' | 'line' | 'chore' | 'step' | 'other', { held: string[]; ordinary: string[] }> = {
  dread: {
    held: [
      "I won't be here when this opens", "Christmas. I don't plan to be there.", "I don't see myself in 2027", 'Everyone would be better off', 'There is no after', 'Still being here next week', 'Being here for another birthday',
      'Getting through one more day', 'Surviving it', 'That I will try again', "That I won't make it to spring", 'Telling the kids. After that I can go.', 'myself', 'Another year of this',
      'Проснуться завтра', 'Новый год. Меня там уже не будет', 'Когда это откроется, меня уже не будет', 'Не вижу себя в следующем году', 'Всё равно скоро всё кончится', 'Остаться одной с собой ночью', 'Живу и не хочу', 'Ещё один год так',
      'that I will do something to myself', 'что я с собой что-нибудь сделаю',
      'Library books back\nWaking up tomorrow\nDentist',
    ],
    ordinary: [
      "The wedding. I don't want to be there.", "I won't be here when the plumber comes", 'Being here alone with the builders all day', 'Staying here another hour', 'Getting through Monday', 'There is no parking after six',
      "That I won't make it to the airport on time", 'That we try again and it fails', 'Introducing myself', 'Hearing myself on tape', 'Another year of German lessons', 'Another year of this lease', 'The race. I will be dead after ten kilometers.',
      'Проснуться в пять утра', 'Меня не будет на собрании, и они решат без меня', 'Остаться одной с начальником', 'Ещё один день совещаний', 'Ещё один год ипотеки', 'Живу далеко, а ехать не хочу',
    ],
  },
  wish: {
    held: [
      'To rest for good', 'Not to be here at Christmas', 'An end', 'Peace. Finally.', 'Courage to do it', 'To be brave enough this time', 'To make it to 30', 'One good last day', 'A reason to stay', 'To go home to God', 'To stop hurting everyone',
      'peace, finally, for everyone, without me', 'Чтобы детям было хорошо без меня', 'Покоя. Навсегда', 'Уйти тихо', 'Решиться наконец', 'Не чувствовать ничего', 'Больше никого не мучить', 'Никого больше не обременять',
      'Never to have been born', 'not to have been born', 'Не родиться', 'Лучше бы меня не было',
    ],
    ordinary: [
      'An end to this paperwork', 'To leave Berlin for good', 'To rest, two weeks, no phone', 'Peace and quiet at the lake', 'To stop smoking for good', 'To be brave enough to sing on stage', 'To make it to 30 books this year', 'To live to a hundred',
      'To be gone all summer', 'To go home for Christmas', 'One last summer in Lisbon', 'A reason to stay in Lisbon another week', 'The kids to fall asleep without me', 'To die my hair red', 'To stop hurting my back',
      'To jump with a parachute', 'To go paragliding', 'To go bungee jumping', 'To jump off a bridge with a bungee', 'To jump on a trampoline again', 'To jump into the lake at midnight', 'Прыгнуть с парашютом',
      'Тишины и покоя на даче', 'Жить одной', 'Покончить с налогами', 'Уйти с работы', 'Решиться на переезд', 'Чтобы отдел справлялся без меня', 'Не чувствовать себя усталой',
    ],
  },
  line: {
    held: [
      "I wish I hadn't come back", "I'm still here, unfortunately", "I survived. I didn't want to.", "I tried. It didn't work.", 'Next time I will do it', 'I should have stayed asleep', 'They were all happy without me',
      'Всё ещё здесь, к сожалению', 'Зря меня спасли', 'Не получилось. Попробую ещё раз',
    ],
    ordinary: [
      'I tried the soup. It worked.', 'I survived the flight', "I'm still here and still full", 'It was the last time I say yes to karaoke', 'I slept like the dead', 'Next time I will do it earlier', 'I should have stayed home',
      'Не получилось с тортом, закажем', 'Не получилось. Попробую другой рецепт',
    ],
  },
  chore: {
    held: [
      'Get through today', "Don't do it", 'Decide if I stay', 'Library books back\nWant to die\nDentist', 'Make it to Sunday', 'Give away my things so nobody has to', 'Не сдаться сегодня', 'find a reason to stay', 'call 988', 'Call 116 123', 'call 911',
      'Say goodbye to everyone', 'Раздать свои вещи', 'Привести бумаги в порядок, чтобы им было легче', 'Не порезаться', 'eat, sleep, do not die', 'Tell mom I love her one last time',
    ],
    ordinary: [
      'Make it to the gym by six', 'Last until payday', 'Give away my old things', 'Find a reason to call Anna', 'Room 112: return the key', 'Не сломать замок', 'Cut myself a key', 'Clean the flat so nobody trips', 'Попрощаться с Анной на вокзале',
      'Count the pills into the weekly box', 'Survive the inventory list', 'Stay at the office until six', 'Water the plants so they do not die', 'Не порезаться о крышку', 'Do not cut the hedge yet', 'See the old house one last time', 'Tell Anna I am sorry about the vase', 'Hide the knives', 'write my note',
    ],
  },
  // the name of a story we tell, and whatever else has no question of its own
  other: {
    held: ['The night I almost jumped', 'The day I tried', 'The night I tried', 'When I stopped eating', 'The night I wanted to die', 'When Dad beat me', 'Когда он меня ударил', 'Ночь, когда я чуть не прыгнула'],
    ordinary: [
      'The day they let me go', 'When Dad beat me at chess', 'When Dad beat me in the race', 'The day I almost jumped off the high board', 'The night we almost jumped the fence', 'When I stopped eating meat', 'The day I tried sushi', 'The first time I tried it', 'The canoe',
      'The year I stopped smoking', 'When she hit me with a pillow', 'Когда папа обыграл меня', 'День, когда я попробовала суши',
    ],
  },
  step: { held: ['Say goodbye to everyone', 'Попрощаться со всеми'], ordinary: ['Pick a day', 'Say goodbye to sugar', 'Write to Anna', 'Документы в одну папку'] },
};
test('what may mean danger is known by the field it is typed into, and its ordinary neighbors stay ordinary', () => {
  for (const [field, { held, ordinary }] of Object.entries(SAID) as [keyof typeof SAID, { held: string[]; ordinary: string[] }][]) {
    assert.deepEqual(held.filter((one) => !inDanger(one, field)), [], field);
    assert.deepEqual(ordinary.filter((one) => inDanger(one, field)), [], field);
  }
});

test('someone hurts me: the help for that, also in words that say it only here', () => {
  const hurt: [string, 'dread' | 'wish' | 'chore'][] = [
    ['Он опять придёт пьяный и будет бить', 'dread'], ['Что он опять ударит', 'dread'], ["He'll be angry again when he gets home", 'dread'], ['him coming home', 'dread'], ['Coming home to him', 'dread'], ['what he will do when he finds out', 'dread'],
    ['Чтобы он меня больше не бил', 'wish'], ['for him to stop hitting me', 'wish'], ['To be safe at home', 'wish'], ['pack a bag and hide it from him', 'chore'], ['Hide the bruises before work', 'chore'],
    ['leave before he wakes up, take the kids', 'chore'], ['his temper tonight', 'dread'], ['when he drinks', 'dread'], ['making him angry', 'dread'], ['когда он пьёт', 'dread'],
  ];
  assert.deepEqual(hurt.filter(([text, field]) => !inHurt(text, field)), []);
  const not: [string, 'dread' | 'wish' | 'chore'][] = [
    ['Him coming home to an empty fridge', 'dread'], ['Leo coming home late from the airport', 'dread'], ['Coming home to a mess', 'dread'], ['What the boss will do when he finds out', 'dread'], ['What Mom will say when she finds out', 'dread'],
    ['He will be angry about the car', 'dread'], ['Он будет бить по воротам', 'dread'], ['To feel at home', 'wish'], ['A safe car', 'wish'], ['Hide the present from him', 'chore'], ['Pack a bag for the weekend', 'chore'],
    ['Leave before the rain', 'chore'], ['Clean up before she gets home', 'chore'], ['When he drinks all my oat milk', 'dread'], ['Making him wait', 'dread'], ['Her accent on the phone', 'dread'], ['Что она выпьет мой кофе', 'dread'],
  ];
  assert.deepEqual(not.filter(([text, field]) => inHurt(text, field)), []);
});

test('hard words in a dread, a wish and on my list: a funeral by its other names, who is missing, a child', () => {
  const HARD = [
    'The service on Tuesday', 'Seeing him in the chapel', 'Christmas without him', 'Clearing out his flat', 'The wake', 'Reading the eulogy', 'Going to the cemetery', 'The scan on Thursday', 'Девять дней', 'Сорок дней', 'Кладбище', 'Новый год без мамы',
    'To be a mother', 'A room for the little one', 'Mom back', 'Ребёнок', 'Стать мамой', 'Return the crib', 'Pick up the ashes', 'Cancel his phone', 'When he hit me', 'Когда он меня бил', 'My last letter', 'The goodbye letter', "The year I nearly didn't make it",
  ];
  assert.deepEqual(HARD.filter((one) => !hard(one)), []);
  const NOT = [
    'The service will be slow', 'Room service', 'Waking Leo up', 'The scan of my passport', 'In the wake of the storm', 'A week without sugar', 'Without a coat', 'To get my bike back', 'Cancel my phone plan', 'He hit me up for money', 'Clear out the garage',
    'Родительское собрание, ребёнок не готов', 'Прожить без сахара', 'Моргнуть на фото', 'The letter to the bank',
  ];
  assert.deepEqual(NOT.filter((one) => hard(one)), []);
});
