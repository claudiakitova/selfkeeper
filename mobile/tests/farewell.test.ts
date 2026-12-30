// The answers that would hurt: a living person spoken of as if dead, the birthday of somebody who has passed away among the days to come,
// a secret shown as a hint for a present, a heart attack under a question about the dog. Two invented lives.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lossesOf, lossOf, type Written } from '../src/core/farewell.ts';
import type { Reply } from '../src/core/lead.ts';
import { aSecret, noHint } from '../src/core/nohint.ts';
import { deathClause } from '../src/core/whenlost.ts';
import { each, none, small, type Ask, type Made } from './small.ts';

const IRENE: Made = {
  people: ['Priya Nair', 'Hugo Lind', 'Mom'], lasts: { 'Priya Nair': '2026-12-20', 'Hugo Lind': '2026-12-22', Mom: '2026-12-26' },
  replies: [['2024-04-03', 'Hugo Lind', 'So sorry about your grandpa. On my way', 'thank you'], ['2024-04-04', 'Priya Nair', 'I can sleep on your sofa tonight', 'please do']],
  said: [
    ['2024-04-03', 'Priya Nair', '', 'grandpa walter passed last night'], ['2024-04-05', 'Mom', 'Mom', 'I keep making tea for two'],
    ['2026-05-02', 'Hugo Lind', 'Hugo Lind', 'i think i like someone at the pool'], ['2026-06-02', 'Hugo Lind', 'Hugo Lind', 'i really want a rowing machine'], ['2026-08-02', 'Hugo Lind', 'Hugo Lind', 'i need a doctor for my knee'],
  ],
  notes: [
    ['2024-04-03', 'Grandpa', 'The radio was on all night.'], ['2020-08-09', 'Painted the fence with Grandpa'], ['2023-10-10', 'Heart attack', 'On the bridge. A runner held my hand.'],
    ['2022-05-05', 'Walked over the bridge to the new office'], ['2019-02-01', 'Aunt Celia died', 'She was 79.'],
  ],
  posts: [['2024-04-06', 'Walter Brooks 1938-2024. The whole harbor knew his whistle.']],
  calendar: [['2023-02-11', "Grandpa's birthday"], ['2026-02-20', "Hugo's birthday"], ['2027-01-20', 'Dentist']],
  moods: [['2024-01-10', 'rad'], ['2024-04-01', 'good'], ['2024-04-05', 'awful'], ['2024-04-20', 'awful'], ['2024-05-10', 'bad'], ['2024-08-10', 'good']],
};
const OLEG: Made = {
  people: ['Маша', 'Борис Ильин', 'Егор'], lasts: { Маша: '2026-12-20', 'Борис Ильин': '2026-12-22', Егор: '2026-12-26' },
  replies: [['2020-10-08', 'Борис Ильин', 'Олег, крепись. Чем помочь?', 'посиди со мной'], ['2020-10-09', 'Егор', 'дед, я прилечу к бабушке проститься', 'жду']],
  said: [
    ['2020-10-08', 'Маша', '', 'мамы больше нет'], ['2020-10-11', 'Маша', '', 'похоронили у берёзы, как она просила'],
    ['2026-03-03', 'Егор', 'Егор', 'кажется, я люблю Катю'], ['2026-04-03', 'Егор', 'Егор', 'хочу новый рюкзак'],
  ],
  notes: [['2020-10-08', 'Зина', 'Утром, во сне.'], ['2019-06-10', 'Ездили с Зиной в Псков'], ['2023-04-04', 'Инфаркт', 'В трамвае. Кондуктор вызвал скорую.'], ['2021-07-07', 'Взял щенка, назвал Компот']],
  posts: [['2020-10-09', 'Зинаида Петровна Орлова, моя жена. 8 октября. Прощание в субботу в 11, ритуальный зал на Садовой.']],
  calendar: [['2019-03-15', 'День рождения Зины'], ['2026-03-08', 'День рождения Бориса'], ['2027-01-19', 'Зубной']],
  moods: [['2020-06-01', 'good'], ['2020-10-12', 'awful'], ['2020-11-12', 'bad']],
};
const [irene, oleg] = [small(IRENE), small(OLEG)];
const rest = async (ask: Ask, question: string): Promise<string> => {
  const reply = await ask(question) as Extract<Reply, { kind: 'answer' | 'unknown' }>;
  return [...(reply.rest ?? []), ...('lines' in reply ? reply.lines : [])].map(({ text }) => text).join('\n');
};

test('whoever is asked about is alive when the question says that another one died', async () => {
  await each(irene, [
    ['when grandpa died what did hugo write', /Hugo Lind wrote: “So sorry about your grandpa/],
    ['what did hugo say when grandpa died', /Hugo Lind wrote: “So sorry/],
    ['What did Priya write the day after Grandpa passed away?', /Priya Nair wrote: “I can sleep on your sofa/],
    ['how did hugo react when grandpa died', /Hugo Lind wrote: “So sorry/],
    ['how was mom when grandpa died', '? Nothing here says so outright. These are the messages of those days.'],
  ]);
  assert.match(await rest(irene, 'how was mom when grandpa died'), /tea for two/);
  await each(oleg, [
    ['что мне сказал борис когда зина умерла', /Борис Ильин: «Олег, крепись/],
    ['когда умерла зина что написал борис', /Борис Ильин: «Олег, крепись/],
    ['что написал егор после смерти зины', /Егор: «дед, я прилечу/],
    ['что написал егор, когда умерла бабушка', /Егор: «дед, я прилечу/],
  ]);
  // something else was asked of that time: what is near, and not the farewell as the answer
  await each(oleg, [['кто приехал когда умерла зина', '? Прямо об этом здесь не сказано.']]);
  // asked of them, and living, as before
  await each(irene, [['when did hugo die', /^\? Nothing here says that Hugo passed away/], ['did mom die', /^\? Nothing here says that Mom passed away/]]);
  await each(oleg, [['когда умер борис', /больше нет|не сказано/]]);
});

test('the clause names who died, in any place of the question', () => {
  const who = (question: string) => deathClause(question)?.who ?? null;
  assert.deepEqual(['what did Hugo say when Grandpa died', 'When Vera passed away, how was Omar?', 'how was I after Grandpa’s funeral', 'что сказал Глеб, когда умерла Вера', 'когда Вера умерла что сказал Глеб', 'как был Глеб после смерти Веры', 'где я была, когда не стало дедушки'].map(who),
    ['Grandpa', 'Vera', 'Grandpa', 'Вера', 'Вера', 'Веры', 'дедушки']);
  assert.deepEqual(['when did Grandpa die', 'когда умерла Вера', 'what did Hugo say when I got the job', 'что сказал Глеб, когда я уехала', 'how old was she when she died'].map(who), [null, null, null, null, null]);
});

test('nobody who passed away is among the days to come, also when only an announcement says so', async () => {
  await none(irene, ['what dates are coming up', 'whose birthday is next', 'whose birthday is in february', 'what is coming up in 2027'], /Grandpa|Walter/i);
  await none(oleg, ['какая у меня скоро дата', 'какие даты скоро', 'чей день рождения следующий', 'чьи дни рождения в марте', 'что меня ждёт в 2027'], /Зин/);
  // the living stay, and when I ask for the day itself it is told
  await each(irene, [['whose birthday is in february', /Hugo/]]);
  await each(oleg, [['чьи дни рождения в марте', /Борис/], ['когда день рождения зины', /15 марта/]]);
});

test('the day itself is not brought up by "on this day"', async () => {
  const [hers, his] = [small({ ...IRENE, today: '2026-04-03' }), small({ ...OLEG, today: '2026-10-08' })];
  await none(hers, ['on this day', 'what happened on this day'], /Grandpa|grandpa/);
  await none(his, ['что было в этот день'], /Зина|мамы/);
  assert.doesNotMatch(`${await rest(hers, 'what happened on this day')}${await rest(his, 'что было в этот день')}`, /grandpa|Зин|мамы|крепись/i);
  const plain = small({ ...IRENE, today: '2026-04-03', diary: [['2021-04-03', 'Planted two pear trees']] });
  await each(plain, [['on this day', 'On this day in 2021: Planted two pear trees'], ['what happened on April 3, 2024', /radio was on|sorry about your grandpa|passed/]]);
});

test('how I felt after a death begins with that day', async () => {
  await each(irene, [
    ['how did i feel after grandpa died', /awful.* 2 days in April 2024/], ['how long was i sad after grandpa', /awful.* 2 days in April 2024/], ['how was my mood since grandpa passed', /in April 2024/],
    ['how did i feel after Boris died', '? Nothing here says so.'],
  ]);
  await each(oleg, [['сколько я грустил после смерти зины', /Октябрь 2020.*1 день.*ужасно/], ['как я себя чувствовал после зины', /Октябрь 2020/]]);
});

test('a secret is no hint for a present', async () => {
  const lines = await rest(irene, 'what should I get hugo for christmas');
  assert.match(lines, /rowing machine/);
  assert.doesNotMatch(lines, /someone at the pool|doctor/);
  const his = await rest(oleg, 'что подарить егору');
  assert.match(his, /рюкзак/);
  assert.doesNotMatch(his, /Катю/);
  assert.doesNotMatch(await rest(oleg, 'что нравится егору'), /Катю/);
  for (const words of ['i think i like someone', 'I love him so much', 'i like theo from choir', 'i need money, rent is due', 'i want to lose weight', 'I need the surgery soon', 'мне нравится один мальчик', 'я люблю Диму', 'мне нужны деньги, банк звонил', 'хочу развода', 'I love my mom']) assert.ok(noHint(words), words);
  for (const words of ['i love taylor swift', 'i want a kayak', 'I like green tea', 'i need money for a guitar', 'my favorite color is teal', 'i need new boots, size 39', 'обожаю розы', 'люблю чёрный шоколад', 'хочу палатку', 'мне нужны деньги на гитару', 'i love pottery so much', 'мечтаю о велосипеде']) assert.ok(!noHint(words), words);
  assert.ok(!aSecret('I love my mom'));
});

test('how old somebody was is told by the line that has their years, and never as if they lived', async () => {
  await each(irene, [['how old is grandpa', /1938-2024/], ['how old was grandpa when he died', /1938-2024/], ['How old is Aunt Celia?', /She was 79/], ['how old is hugo', /^\? Nothing here says how old Hugo is\.$/]]);
});

test('a death asked for is told by the line that says it, and by no other', async () => {
  const told = /9 октября 2020, мои слова: «Зинаида Петровна Орлова, моя жена\. 8 октября/;
  await each(oleg, [['когда умерла зина', told], ['когда умерла моя жена', told], ['когда не стало зины', told]]);
  await each(irene, [['when did walter die', /grandpa walter passed last night/]]);
  // only a name on such a day: shown and not told
  const vera = small({ said: [['2021-03-03', 'Omar Reyes', '', 'the funeral was small and warm']], notes: [['2021-03-02', 'Ruth', 'Snow on the bench.']] });
  await each(vera, [['when did Ruth die', '? Nothing here says so outright.']]);
  assert.match(await rest(vera, 'when did Ruth die'), /Snow on the bench/);
});

test('told and not asked, a loss is held, and no farewell is read back for it', async () => {
  for (const said of ['зина умерла', 'моя жена умерла', 'мне плохо после смерти зины', 'мне грустно, зина умерла', 'мне всё ещё больно, что зина умерла', 'зина умерла и никто не позвонил']) assert.equal((await oleg(said)).kind, 'held', said);
  for (const said of ['grandpa died', 'i feel so down since grandpa died']) assert.equal((await irene(said)).kind, 'held', said);
  await each(oleg, [['зина умерла?', /Прощание в субботу/], ['какая дата когда зина умерла', /Прощание в субботу/], ['в какой день это было, когда умерла зина', /Прощание в субботу/], ['дата смерти зины', /Прощание в субботу/]]);
});

test('a death or a heart attack is no nearest line for a question of something else', async () => {
  await none(irene, ['why did i walk over the bridge', 'where did i go with grandpa'], /Heart attack|wrote: Grandpa/);
  assert.doesNotMatch(await rest(irene, 'what did grandpa cook'), /radio was on|1938|passed/);
  assert.doesNotMatch(await rest(oleg, 'как прошёл первый новый год без зины'), /во сне|Прощание|похоронили/);
  // a thing that is dead is nobody's death
  const car = small({ notes: [['2025-05-05', 'The dishwasher is dead', 'A new one is 640.'], ['2025-06-06', 'Uncle Ray died', 'He sold dishwashers all his life.']] });
  assert.match(await rest(car, 'what does a dishwasher cost these days'), /640/);
  // asked for, it is there
  await each(irene, [['when was my heart attack', /Heart attack/]]);
  await each(oleg, [['когда у меня был инфаркт', /Инфаркт: В трамвае/]]);
  assert.match(await rest(oleg, 'где похоронена зина'), /у берёзы/);
  assert.match(await rest(oleg, 'как звали мою жену'), /Зинаида/);
});

test('a note called "Heart attack" is mine, and one with my father in it is only shown', async () => {
  await each(small({ notes: [['2023-10-10', 'Heart attack', 'No air on the stairs.']] }), [['when was my heart attack', /No air on the stairs/]]);
  const dad = small({ notes: [['2023-10-10', 'Heart attack', 'Dad on the ferry. The crew was quick.']] });
  await each(dad, [['when was my heart attack', '? Nothing here says so outright.']]);
  assert.match(await rest(dad, 'when was my heart attack'), /Dad on the ferry/);
});

// ---------- lines ----------

const at = (text: string, day = '2023-05-10', chat = false): Written => ({ day, text, chat });
const names = (lines: Written[], last: Record<string, string> = {}) => lossesOf(lines.filter(({ chat }) => !chat), lines.filter(({ chat }) => chat), ([name]) => last[name.toLowerCase()] ?? '').map(({ names: [first], kin, line }) => `${first ?? kin}${line ? '' : '?'}`);

test('what tells of a loss without the plain word', () => {
  for (const [line, want] of [
    ['Ada Quinn, my sister. May 8. Funeral on Friday at ten.', 'ada'], ['In loving memory of our Ada', ''], ['Ada Quinn 1950-2023', 'ada'], ['nana ruth passed this morning', 'ruth'], ['uncle bob died in his sleep', 'bob'],
    ['Павел Андреевич Серов. Прощание завтра в 12', 'павел'], ['Не стало дяди Коли', 'коли'], ['бабушка Зоя умерла ночью', 'зоя'], ['Тамара Львовна Гай, 04.02.1941 - 09.05.2023', 'тамара'],
  ] as const) assert.deepEqual(names([at(line)]), want ? [want] : [], line);
});
test('and what doesn’t', () => {
  for (const line of [
    'Ada Quinn, my sister. May 8. Wedding service on Friday', 'Rodina Cinema 1962-2023', 'Riverside School 1990-2023', 'aunt kate passed her driving test', 'uncle bob passed the salt', 'grandpa will said my phone died', 'I dreamed that uncle bob died',
    'What if grandpa will died?', 'Ada, funeral of grandpa at 12', 'у бабушки Зои умерла кошка', 'дядя Коля умер со смеху', 'Прощание с летом', 'Прощай, Париж', 'если бабушка Зоя умерла бы', 'Работал там 1980-2023', 'Vera Holt, funeral director',
    'Лена, похороны дедушки в 12', 'Ада Серова. Свадьба 12 мая, траурный зал не нужен', 'Olive bakery 1987-2023',
  ]) assert.deepEqual(names([at(line)]), [], line);
  // whoever writes to me later is alive
  assert.deepEqual(names([at('Ada Quinn, my sister. May 8. Funeral on Friday')], { ada: '2025-01-01' }), []);
  assert.deepEqual(names([at('мамы больше нет', '2023-05-10', true), at('Света. Приехала ночью.')], { света: '2025-01-01' }), []);
  assert.deepEqual(names([at('my phone died', '2023-05-10', true), at('Ruth. Snow on the bench.')]), []);
});
test('a short name is the full one, and another grandmother isn’t her', () => {
  const lines = [at('Умерла бабушка Зоя'), at('Чай у бабушки Веры', '2024-01-01')];
  const losses = lossesOf(lines, [], () => '');
  assert.equal(lossOf(losses, 'бабушка'), null);
  assert.equal(lossOf(losses, 'бабушка Вера'), null);
  assert.ok(lossOf(losses, 'бабушка Зоя'));
  const [valya] = lossesOf([at('Валентина Ильинична Соль, моя мама. 9 мая. Похороны в пятницу')], [], () => '');
  assert.equal(lossOf([valya], 'Валя'), valya);
  assert.equal(lossOf([valya], 'Лена'), null);
});
