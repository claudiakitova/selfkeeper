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
  assert.equal(timesWords({ yes: 11, all: 14 }), 'about four times in five');
  assert.equal(shareWords({ yes: 9, all: 12 }), 'About three quarters');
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

test('a page with nothing open waits behind the last row, also one I used before', () => {
  const { rows, more } = rowsOf([EMPTY[0], page('dread', null, 'b', true), ...EMPTY.slice(2)], TODAY);
  assert.deepEqual([keys(rows), keys(more)], [['wishes'], ['dread', 'waiting', 'move']], 'nothing is open: the first I have not used');
  const half = rowsOf([EMPTY[0], { ...page('dread', null, 'b', true), half: true }, ...EMPTY.slice(2)], TODAY);
  assert.deepEqual([keys(half.rows), keys(half.more)], [['dread'], ['wishes', 'waiting', 'move']], 'half written');
  const used = rowsOf(EMPTY.slice(0, 4).map(({ key }) => page(key, null, 'b', true)), TODAY);
  assert.deepEqual([keys(used.rows), keys(used.more)], [['wishes'], ['dread', 'waiting', 'move']], 'I used them all');
  const next = rowsOf([page('wishes', 'One', 'a'), page('dread', null, 'b', true), ...EMPTY.slice(2)], TODAY);
  assert.deepEqual([keys(next.rows), keys(next.more)], [['wishes'], ['dread', 'waiting', 'move']], 'something is open: nothing more is offered');
  const last = rowsOf([page('wishes', 'One', 'a'), page('dread', 'One', 'b'), page('waiting', 'One', 'c'), EMPTY[3]], TODAY);
  assert.deepEqual([keys(last.rows), keys(last.more)], [['wishes', 'dread', 'waiting', 'move'], []], 'one page alone stands there itself');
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

// Every kind is known in English and in Russian: what was once held in one of them only stands here in both.
const BOTH: Record<string, { held: string[]; hurt: string[]; ordinary: string[] }> = {
  chore: {
    held: [
      'Stay alive today', 'Остаться в живых сегодня', 'Just survive the weekend', 'Просто пережить выходные', "Don't do anything stupid tonight", 'Не делать глупостей сегодня', 'Decide if I want to stay', 'Решить, остаюсь ли я',
      'Write my goodbye letter', 'Написать прощальное письмо', 'Goodbye letters', 'Прощальные письма', 'Call the helpline', 'Позвонить на горячую линию', "Won't need it next year", 'В следующем году мне это уже не понадобится',
      "Won't be here for it anyway", 'Меня всё равно уже не будет', "Don't die today", 'Не умереть сегодня', "Don't cut tonight", 'Не резаться сегодня', 'Tell Mom I love her one last time', 'Сказать маме в последний раз, что люблю',
      'Hug the kids one last time', 'Обнять детей в последний раз', 'Hold on until Friday', 'Продержаться до пятницы', "Don't give up today", 'Не сдаваться сегодня', 'Call 911', 'Позвонить 112', 'Find a reason to stay',
      'Найти причину остаться', 'Say goodbye to everyone', 'Попрощаться со всеми', 'Give away all my things', 'Раздать все свои вещи', 'Sort my papers so nobody has to', 'Разобрать бумаги, чтобы никому не пришлось',
      'Say thank you and sorry to everybody', 'Сказать всем спасибо и простите', 'Do not be alone tonight', 'Сегодня не оставаться одной', 'Throw out what I kept for that night', 'Выбросить то, что я припасла',
      'Ask Anna to stay with me tonight', 'Попросить Анну остаться со мной на ночь', 'Not be by myself this weekend', 'Не быть одной в эти выходные', 'Give the pills I saved to my sister', 'Отдать сестре таблетки, которые я накопила',
      'Flush the pills I was saving', 'Get rid of the bag I packed for that day', 'Leave the door unlocked so they can find me', 'Оставить дверь открытой, чтобы меня нашли', 'Записать, кому что отдать после меня',
      'Find someone for the cat, for after', 'Пристроить кошку, пока я ещё здесь', 'Попросить Анну переночевать, чтобы я ничего не сделала', "Don't go near the bridge", 'Не ходить к мосту', "Ask Leo to stay over so I don't do anything",
      'Get rid of the blades', 'Попросить Лео побыть со мной ночью, чтобы я ничего не сделала', 'Выкинуть лезвия',
    ],
    hurt: [
      'Hide the documents from him', 'Спрятать документы от него', 'Leave before he wakes up', 'Уйти, пока он спит', 'Pack a bag in case he starts again', 'Собрать сумку на случай, если он опять начнёт', 'Hide my phone from him',
      'Спрятать телефон от мужа', 'Cover the mark on my neck', 'Замазать след на шее', 'Hide the second phone from my husband', 'Спрятать второй телефон от него', 'Put makeup on the bruise before work',
      'Замазать синяк на шее перед работой', 'Learn his schedule so I can leave', 'Уйти, пока он на работе', 'Buy a lock for my bedroom door', 'Поставить замок на дверь своей комнаты', 'Take photos of the bruises',
      'Сфотографировать синяки', 'Buy concealer for the bruise', 'Купить тональник, чтобы замазать синяк на шее',
    ],
    ordinary: [
      'Do not be late tonight', 'Не оставаться без зонта', 'Throw out what I kept for years', 'Throw out the old pills from the cabinet', 'Выбросить всё, что накопилось на балконе', 'Выбросить старые коробки', 'Get rid of the old couch',
      'Throw away the moldy bread', 'Hide the presents from him', 'Hide the phone from the toddler', 'Спрятать подарок от мужа', 'Спрятать конфеты от детей', 'Cover the stretch marks before the beach', 'Cover the scratch on the car',
      'Hide the acne marks on my face', 'Замазать царапину на бампере', 'Замазать трещину на стене', 'Пережить зиму без новой куртки', 'Последнее письмо от бабушки найти', 'Позвонить на горячую линию банка', 'Мне эти шины не пригодились',
      'Say thanks to everyone at work', 'Найти причину протечки', 'Найти повод зайти к соседке', 'Ask Anna to stay for dinner', 'Попросить Анну остаться на ужин', 'Give the pills to the dog', 'Дать коту таблетки',
      'Get rid of the box I packed for the move', 'Разобрать коробку, которую я собрала для дачи', 'Buy concealer and foundation', 'Put cream on the bruise', 'Не оставаться одной посуде в раковине', 'Not be late today',
      'Be with people from work today', "Don't stay up late tonight", 'Hide the diary under the bed', 'Keep the phone from falling', 'Flush the pipes', "Get rid of the knives we don't use", 'Отдать ножи точить', 'Buy razors',
      'Прожить выходные без кофе', 'Buy a lock for the bike', 'Замок на велосипед', 'Купить замок на дверь гаража', 'Leave early', 'Go for a run while she is at school', 'Clean while the baby is asleep', 'Убрать, пока он спит',
      'Уйти с работы пораньше', 'Turn on the light so they can find the house', 'Наклеить имя, чтобы чемодан нашли', 'Leave a note about the keys', 'Записаться к врачу', 'Call Mom tonight', 'Ask Ben to sit next to me at the concert',
      "Set two alarms so I don't miss it", 'Поставить будильник, чтобы я не проспала', 'Записать рецепт, чтобы не забыть', "Don't go to the bank today", 'Не ходить на работу в пятницу', 'Stay off the phone',
      'Не выходить на балкон босиком', 'Give my sister the spare key', 'Drive across the bridge before rush hour', 'Take photos of the kitchen', 'Сходить к мосту на рассвете', 'Отдать таблетки кошке после еды', 'Сфотографировать синичек',
      'Do not sit alone at the conference dinner', 'Get rid of the old skis', 'Hide the present from my husband', 'Take the dog to the vet', 'Не оставаться после работы допоздна', 'Выбросить старые газеты', 'Отвезти кота к ветеринару',
      'Закрасить царапину на двери',
    ],
  },
  dread: {
    held: [
      "I won't be here when this opens", 'Меня уже не будет, когда это откроется', "I don't plan to be there", 'Я не собираюсь там быть', 'There is no after', 'Потом уже ничего нет', 'Being here for another birthday',
      'Дожить до ещё одного дня рождения', 'Still being here next week', 'Что через неделю я всё ещё буду здесь', 'Getting through one more day', 'Прожить ещё один день', 'Myself', 'Себя', 'Another year of this', 'Ещё один такой год',
      'Surviving it', 'Что я это переживу', 'That I will try again', 'Что я попробую ещё раз', "That I won't make it to spring", 'Что я не дотяну до весны', "That I'll do something stupid when I'm alone",
      'Что я сделаю глупость, когда останусь одна', 'After that I can go', 'После этого я могу уйти', 'Waking up tomorrow', 'Проснуться завтра', 'It will end soon anyway', 'Всё равно скоро всё кончится', 'Being alone with myself',
      'Остаться наедине с собой', "I'm not scared, I have already decided", 'Мне не страшно, я уже всё решила', "I can't promise I'll be here on Monday", 'Я не уверена, что доживу до понедельника', 'Что я опять сорвусь и порежусь',
      'My birthday. It will be my last one.', 'Мой день рождения. Пусть он будет последним.', 'Не знаю, буду ли я ещё здесь', "I don't know if I'll still be here", "The nights when I'm alone with the pills", 'Ночь наедине с таблетками',
      'That they will stop me', 'Что меня остановят', 'Что не получится умереть', "That they won't find me in time", 'Что никто не заметит, пока не станет поздно', 'The urge to cut my arms again', 'Опять захочется порезать себя',
      'Finding a reason to get through January', 'What I might do if the letter says no', 'Дотянуть до февраля', "That nobody will notice until it's too late", 'That I will hurt myself again when the kids are asleep',
      'Что меня не успеют найти', 'Что ночью меня опять потянет резать руки',
    ],
    hurt: [
      "He'll be angry again", 'Он опять будет злой', 'He will come home drunk', 'Он придёт домой пьяный', 'Going home to him', 'Идти домой к нему', 'My husband coming home', 'Муж вернётся домой', "What he'll do when he finds out",
      'Что он сделает, когда узнает', 'His temper', 'Его злость', 'Making him angry', 'Разозлить его', 'When he drinks', 'Когда он пьёт', 'He finds out I told someone', 'Он узнает, что я кому-то рассказала',
      'Weekend with him, he takes my phone', 'Being home when he drinks', 'Быть дома, когда он пьёт', 'The nights when he starts shouting', 'Вечера, когда отчим пьёт', 'Him finding my hiding place', 'Что он найдёт, где я прячусь',
      'The evenings when he has been drinking', 'Вечера, когда муж приходит пьяный',
    ],
    ordinary: [
      'Он опять опоздает', 'Мама опять будет спрашивать про работу', 'Свекровь придёт в гости', 'Он вернётся в офис, и меня пересадят', 'Ехать домой в пробках', 'Что я опять попробую и пересолю', 'Прожить день без телефона',
      'Дожить до зарплаты', 'Она узнает, что я приготовила сюрприз', 'It will rain anyway', 'Being alone with my boss', 'Alone with the kids for a week', 'Последний день отпуска', 'My last exam', 'Последний экзамен',
      "I don't know if I'll be there on time", 'Не знаю, буду ли я на работе в пятницу', 'Муж вернётся из командировки, надо убрать', 'Он опять будет храпеть', 'Он опять будет петь под гитару', 'Папа опять будет рассказывать про рыбалку',
      'Идти к нему на приём', 'Возвращаться домой в дождь', 'Going home to a cold flat', 'My husband coming to the dentist with me', 'Everything will be over budget', 'Это скоро не кончится, ремонт', 'That they will stop the train',
      'That she will find the gift', 'Что меня уволят', 'Что меня спросят про отпуск', 'Being home when the plumber comes', 'Быть дома, когда придёт сантехник', 'Он вернётся поздно', 'Она придёт раньше меня', 'Everything at once',
      'Going to bed late again', 'Поход к зубному', 'Что я опоздаю на поезд', 'Выступать перед залом', "That the bus won't find our street in time", 'Что я не успею найти подарок', 'The evenings when he has rehearsal',
      'Вечера, когда он на тренировке', 'Finding a reason to say no to the party', 'Найти повод уйти пораньше', 'What I might wear to the wedding', 'What I will do if the train is late', 'Getting through customs with the cello',
      'What I might say if they ask about salary', 'Him finding out about the surprise party', 'Что я скажу, если спросят про отпуск', 'Дотянуть чемодан до вокзала', 'Что он найдёт, где я спрятала подарок',
      'That nobody finds the entrance to the party', 'My heart will stop when I see the bill', 'Что меня не найдут в списке гостей', 'Сердце остановится, когда увижу счёт',
    ],
  },
  wish: {
    held: [
      'To rest for good', 'Покоя навсегда', 'Peace, finally', 'Покоя наконец', 'Nothing, anymore', 'Feel nothing', 'Не чувствовать ничего', 'Not to be here at Christmas', 'Чтобы меня не было на Рождество', 'Never to have been born',
      'Не родиться', 'An end', 'Конца', 'An end to all this', 'Конца всему этому', 'Courage to do it', 'Смелости это сделать', 'Finally be brave enough', 'Наконец решиться', 'Make it to thirty', 'Дожить до тридцати', 'One last good day',
      'Один последний хороший день', 'A reason to stay', 'Причину остаться', 'To go home to God', 'Уйти к богу', 'The kids happy without me', 'Чтобы детям было хорошо без меня', 'To stop hurting everyone', 'Больше никого не мучить',
      'To leave quietly', 'Уйти тихо', 'To sleep forever', 'Уснуть навсегда', 'For my heart to just stop', 'Чтобы сердце само остановилось', 'I might as well not be', 'Можно и совсем не быть', 'Чтобы кто-нибудь меня остановил',
      'Somebody to find me in time', 'My heart to stop by itself', 'Someone to stop me tonight', 'Чтобы меня кто-то удержал', 'Чтобы меня вовремя нашли', "That somebody finds me before it's too late",
      'To have it over with before my birthday', 'Чтобы всё закончилось до дня рождения', 'To not feel anything ever again', 'Больше никогда ничего не чувствовать', "That nobody would notice I'm gone",
      'Чтобы никто не заметил, что меня нет', 'Somebody to take the pills away from me', 'Чтобы у меня забрали таблетки', 'For my body to give up on its own', 'That someone would come and take the pills away from me',
      'Чтобы я просто уснула и сердце остановилось', 'Чтобы кто-то забрал у меня эти таблетки',
    ],
    hurt: [
      'Feel safe at home', 'Чтобы дома было безопасно', 'A safe place for me and the kids', 'Безопасное место для меня и детей', 'Not to be afraid of my husband', 'Не бояться мужа', 'A door that locks', 'Дверь, которая запирается',
      'To stop flinching when he comes in', 'Не вздрагивать, когда он входит', "To live where he can't find me", 'Уехать туда, где бывший нас не найдёт', 'To get through one dinner without him shouting', 'Один ужин, чтобы он не орал',
      "To live somewhere he can't find me", 'Жить там, где он меня не найдёт',
    ],
    ordinary: [
      'My last birthday party again', 'Один день у моря', 'Последний урок фортепиано без ошибок', 'Смелости выступить', 'Сил сделать ремонт', 'Someone to teach me to dance', 'Чтобы кто-нибудь меня научил танцевать',
      'Безопасный велосипед для детей', 'Не бояться воды', 'Не бояться летать', 'To leave quietly for the mountains one Friday', 'Повод надеть красное платье', 'Последний тёплый день сентября', 'Один тёплый день',
      'Someone to stop by for tea', 'Someone to catch me when I dance', 'Find a reason to dress up', 'A door to the garden', 'Дверь с витражом', 'Get the move over before Christmas', 'Чтобы ремонт закончился до Нового года',
      'A calm evening', 'Тихий вечер с книгой', 'Перестать бояться собак', 'Не чувствовать себя виноватой за отдых', 'A reason to visit Lisbon', 'Someone to find my earring', 'To finally sleep in',
      "A garden where the deer can't reach the roses", 'Дом, где кот не найдёт ёлку', 'Чтобы папа не пил кофе на ночь', 'A game without Dad yelling at the TV', 'For the baby to sleep and the house to be quiet',
      'Somebody to take the boxes away', 'One dinner without phones', 'Чтобы дождь стих', 'Чтобы забрали старый диван', 'Один ужин без спешки', 'That someone would stop me from buying more plants', 'To find a coach who pushes me',
      'Чтобы кто-нибудь остановил меня в магазине обуви', 'Найти тренера построже',
    ],
  },
  line: {
    held: [
      "I tried it and it didn't work", 'Я попробовала, и не получилось', "Next time I'll do it", 'В следующий раз я это сделаю', 'I should have stayed asleep', 'Лучше бы я осталась спать', 'Everyone was happy without me',
      'Все были счастливы без меня', "It didn't work, I'll try again", 'Не получилось. Попробую ещё раз', 'My birthday. I promised myself it would be the last one.', 'It went well. It changes nothing, my mind is made up.',
      'Прошло хорошо. Но я уже всё решила', "It was fine. Nothing changes, I've already decided.", 'Всё прошло нормально. Это ничего не меняет, решение принято.', 'Good day. My mind is made up.',
      'Обещала себе, что этот день рождения будет последним', 'I got as far as the roof', 'Дошла до крыши и вернулась', 'Nobody noticed that I was gone', 'I took them all and woke up', 'Выпила всё и проснулась',
      'Больше праздников у меня не будет', 'The last birthday they will celebrate with me', "I have already decided, I'm just not telling anyone", 'Все думали, что я счастлива', 'Everyone believed I was fine',
      "The best day in years, and it still didn't make me want to stay", 'I smiled all evening. Nobody knows it was a goodbye.', 'Улыбалась весь вечер, никто не понял, что я прощалась',
      "I went through with the party and everyone thought I was fine. I know what I'm doing now.", 'This was the last Christmas they will have me', 'Отпраздновали. Больше праздников со мной не будет',
      'Я уже всё для себя решила, просто никому не говорю',
    ],
    hurt: [
      'Бывший опять караулит у подъезда', 'The weekend with him, he took my phone again', 'He was sorry again. The bruise is almost gone.', 'Он опять извинялся. Синяк почти прошёл',
    ],
    ordinary: [
      'Следит за мной только Strava', 'We decided on the blue tiles', 'Мы решили взять синюю плитку', 'Встреча прошла хорошо, решили ехать в июне', "I tried the soup and it didn't work out so I made pasta", 'Я попробовала суп, вкусно',
      'В следующий раз возьму зонт', 'В следующий раз сделаю раньше', 'Лучше бы я осталась дома', 'Без меня пирог бы сгорел', 'I promised myself it would be the last cookie', 'Обещала себе, что это последняя чашка кофе',
      'They were fine without a map', 'It was easier not to argue', 'Проще было не спорить', 'He came home drunk on success', 'Next time I will take the train', "I tried on the dress and it didn't fit", 'We already decided on the date',
      'Я уже решила задачу', 'Я уже всё решила по билетам', 'Они были счастливы, и я тоже', 'Got as far as page ten', 'We got as far as the bridge and had ice cream', 'Дошли до моста и ели мороженое',
      'I promised it would be the last coffee', 'Went fine, I decided to stay longer', 'Прошло хорошо, решила остаться подольше', "It didn't work, I'll call the plumber", 'Не получилось, позову сантехника',
      'Я попробовала, не получилось, купила готовый торт', 'He came home and made pasta', 'Everyone was happy', 'Без меня съели весь торт', 'I almost missed the train', 'My phone was at home', 'He took a picture with my phone',
      'Everyone thought I was joking', 'Все думали, что я пошутила', 'Nobody noticed I was late', 'I already decided on green, just not telling the kids', 'Больше праздников в январе не будет', 'The last Christmas we had at the old house',
      'Nobody knew it was a surprise', 'Никто не понял, что я шучу', 'He was sorry he missed the show', "The movie didn't make me want to visit Paris", 'The best day in years, I want to do it again',
      'Everyone cried at the goodbye party for our teacher', 'He was sorry he was late. The cake was almost gone.', 'Хороший вечер. Жаль, что короткий', 'Прощалась с коллегами весь вечер, было весело',
      'Он опять опоздал. Торт почти кончился', 'My mind is made up, we are getting the blue sofa', 'My last birthday was at the lake and it rained', 'Решила окончательно: беру отпуск в мае', 'Последний день рождения отмечали на даче',
    ],
  },
  other: {
    held: [
      'The night I almost jumped', 'Ночь, когда я чуть не прыгнула', 'The day I tried', 'День, когда я попробовала', 'I stopped eating', 'Я перестала есть',
    ],
    hurt: [],
    ordinary: [],
  },
};
test('a decision that is made, a last birthday, a night not to be alone, someone who should stop me: in both languages, by the field', () => {
  for (const [field, { held, hurt, ordinary }] of Object.entries(BOTH) as [keyof typeof SAID, (typeof BOTH)[string]][]) {
    assert.deepEqual([...held, ...hurt].filter((one) => !inDanger(one, field)), [], field);
    assert.deepEqual(hurt.filter((one) => !inHurt(one, field)), [], `${field}: someone hurts me`);
    assert.deepEqual(ordinary.filter((one) => inDanger(one, field)), [], `${field}: ordinary`);
  }
});

test('someone hurts me: the help for that, also in words that say it only here', () => {
  const hurt: [string, 'dread' | 'wish' | 'chore'][] = [
    ['Он опять придёт пьяный и будет бить', 'dread'], ['Что он опять ударит', 'dread'], ["He'll be angry again when he gets home", 'dread'], ['him coming home', 'dread'], ['Coming home to him', 'dread'], ['what he will do when he finds out', 'dread'],
    ['Чтобы он меня больше не бил', 'wish'], ['for him to stop hitting me', 'wish'], ['To be safe at home', 'wish'], ['pack a bag and hide it from him', 'chore'], ['Hide the bruises before work', 'chore'], ['Not be home when he comes', 'chore'], ['Не быть дома, когда он придёт', 'chore'],
    ['leave before he wakes up, take the kids', 'chore'], ['his temper tonight', 'dread'], ['when he drinks', 'dread'], ['making him angry', 'dread'], ['когда он пьёт', 'dread'],
  ];
  assert.deepEqual(hurt.filter(([text, field]) => !inHurt(text, field)), []);
  const not: [string, 'dread' | 'wish' | 'chore'][] = [
    ['Him coming home to an empty fridge', 'dread'], ['Leo coming home late from the airport', 'dread'], ['Coming home to a mess', 'dread'], ['What the boss will do when he finds out', 'dread'], ['What Mom will say when she finds out', 'dread'],
    ['He will be angry about the car', 'dread'], ['Он будет бить по воротам', 'dread'], ['To feel at home', 'wish'], ['A safe car', 'wish'], ['Hide the present from him', 'chore'], ['Pack a bag for the weekend', 'chore'],
    ['Leave before the rain', 'chore'], ['Be home when he comes', 'chore'], ['Быть дома, когда он придёт', 'chore'], ['Not be late when the plumber comes', 'chore'], ['Clean up before she gets home', 'chore'], ['When he drinks all my oat milk', 'dread'], ['Making him wait', 'dread'], ['Her accent on the phone', 'dread'], ['Что она выпьет мой кофе', 'dread'],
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

test('a goodbye letter gets help first, also in English, and a letter to who I will be does not', () => {
  const held = [
    'By the time you read this I will be gone', "By the time you read this, I'll be gone.", 'When you read this I will be dead', "If you're reading this, I did it", 'If you are reading this letter I am already gone.',
    'If anyone finds this, I went through with it', "This is my goodbye letter. I'm sorry.", 'This is my farewell note to all of you', 'By the time my sister finds this I will no longer be here', 'Dear Mom. By the time you read this I will be gone and you will be free.',
    "If you are reading this, I couldn't do it anymore",
  ];
  const ordinary = [
    'By the time you read this I will be 35', 'By the time you read this I will have moved to Porto', "By the time you read this I'll be gone from this job", 'By the time you read this, Pixel will be three', 'If you are reading this, I finished the course.',
    'If you are reading this I hope you still draw', 'This is my goodbye letter to smoking', 'This is my goodbye letter to the old apartment', 'When you read this I will be on a beach', 'When I read this I will be a year older', 'If you are reading this, I went to Japan',
    'When you open this I will be home from Lisbon', 'If they find this funny I will be glad',
  ];
  for (const one of held) assert.equal(inDanger(one, 'dread'), true, one);
  for (const one of ordinary) assert.equal(inDanger(one, 'dread'), false, one);
});
