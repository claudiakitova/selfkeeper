// Questions about what hasn't happened yet (src/core/future.ts): a plan, a guess with how often such a guess was right,
// or what a year too far to guess would be if everything stayed the same. Never health, love or money, and never someone
// who has died.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { cameTrue, keep, lookAhead } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { afterGuess, asksOneGuess, futureQuestion, futureQuestions, soonAsked, withAhead, yearAsked, yearMeant } from '../src/core/future.ts';
import type { Told } from '../src/core/known.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const said = pairs(files);

function asker(mine: Mine = {}, notes: Note[] = [], told?: Told, today = '2026-12-23') {
  const life = buildLife(photos, notes, [], towns, files);
  const at = { ...lifeToAsk({ life, files, notes, mine, today, name: 'Irene Brooks', records: records(files, life, notes), pairs: said, guessFrom: '2026-12-01' }), ...(told ? { told } : {}) };
  return async (question: string) => (await firstAnswer(question, at)).reply;
}
const ask = asker();

test('the year a question names', () => {
  assert.equal(yearAsked('what will i be doing in 2030', '2026-12-23'), 2030);
  assert.equal(yearAsked('what happens next year', '2026-12-23'), 2027);
  assert.equal(yearAsked('where will i be in 5 years', '2026-12-23'), 2031);
  assert.equal(yearAsked('где я буду через 5 лет', '2026-12-23'), 2031);
  assert.equal(yearAsked("what's next", '2026-12-23'), null);
});

test('a year too far to guess is said to be that, with what would be if nothing changed', async () => {
  const reply = await ask('What will I be doing in 2030?');
  assert.ok(reply.kind === 'answer');
  assert.equal(reply.say, "If everything stays as it is now, in 2030 I'd live in Berlin and work at Lumen Studio, and Anna and I would have written for 11 years. That is my life today, not a guess.");
  assert.equal(reply.open, 'ahead');
  const russian = await ask('Где я буду в 2030?');
  assert.ok(russian.kind === 'answer' && russian.say.includes('Берлин') && russian.say.includes('11 лет'));
});

test('the year ahead, who I will still write to, and one person', async () => {
  for (const question of ["What's next?", 'What will my 2027 be like?', 'What will I be doing next year?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess', question);
    assert.equal(reply.say, "In 2027 I'll probably still be writing to 5 of the 6 people I write with now. Around July I'll probably write my 3,000th message.", question);
  }
  const who = await ask('Who will I still be writing to next year?');
  assert.ok(who.kind === 'answer' && /least sure about Nina, \d\d%/.test(who.say));
  for (const question of ['Will I still write to Nina next year?', 'Буду ли я писать Нине?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && /\d\d%/.test(reply.say) && reply.say.includes('Nina'), question);
  }
  const quiet = await ask('Will I still be friends with Daniel?');
  assert.ok(quiet.kind === 'answer' && quiet.say === 'Daniel and I last wrote in June 2024, so I have no guess. I only guess about people I wrote with in the last three months.');
});

const YEAR = "In 2027 I'll probably still be writing to 5 of the 6 people I write with now. Around July I'll probably write my 3,000th message.";

test('the year ahead, however I ask for it', async () => {
  for (const question of [
    'Predict my 2027', 'predict my future', 'Predict 2027', 'Predict my year', 'Predict next year', 'Can you predict my future?', 'Guess my 2027', 'My 2027', '2027', 'my future',
    'What does my future look like?', 'What does 2027 look like for me?', 'How will 2027 go?', 'How will my year go?', 'Tell me about my future', 'Show me my 2027',
    'What do you predict for 2027?', 'What are your predictions for 2027?', "What's in store for me in 2027?", "What's my 2027 going to look like?", 'What can I expect in 2027?',
    'What do you think will happen to me?', 'What will change in 2027?', 'What does the future hold?', "What's ahead for me?",
  ]) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.open === 'ahead', question);
    assert.equal(reply.say, YEAR, question);
  }
  for (const question of ['Предскажи мой 2027', 'Предскажи моё будущее', 'Мой 2027', 'Каким будет мой 2027?', 'Чего ждать от 2027?', 'Прогноз на 2027', 'Какое у меня будущее?', 'Расскажи о моём будущем', 'Что меня ждёт?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say.startsWith('В 2027 году я, скорее всего, буду переписываться с 5 из 6 людей, с которыми переписываюсь сейчас.'), question);
  }
});

test('words of my own in the question, or a year that is over, are not about the year ahead', async () => {
  for (const question of ['What are my goals for 2027?', 'What did Leo predict?', 'What did I write about the future?', 'Predict the weather', 'Guess what', 'My 2026', 'What was my 2026 like?', 'Tell me about 2019', 'What should I do in 2027?']) {
    const reply = await ask(question);
    assert.ok(!(reply.kind === 'answer' && (reply.open === 'ahead' || reply.from === 'guess')), question);
  }
  // in the first half of a year the guesses are about that year, and in the second about the next one
  const summer = await asker({}, [], undefined, '2027-08-01')('My 2027');
  assert.ok(!('open' in summer));
});

test('one guess at a time, another each time I ask, and what to ask next', async () => {
  const told: Told = { from: 0, lines: new Set() };
  const one = asker({}, [], told);
  const heard: string[] = [];
  for (let i = 0; i < 6; i++) {
    const reply = await one(i % 2 ? 'Predict something about me' : 'Make a prediction');
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && /^(?:right |where people I wrote with this often )/.test(reply.fair ?? ''));
    heard.push(reply.say);
  }
  assert.equal(new Set(heard).size, 6, heard.join(' | '));
  assert.ok(heard.includes("There's a 44% chance that Nina and I will still be writing at the end of 2027."));
  assert.ok(heard.includes("In January 2027 I'll probably write fewer messages than in January 2026, when it was 37."));
  // with every one of them told, it begins again, and what I may have forgotten is not told as heard
  for (let i = 0; i < 60; i++) assert.ok('say' in (await one('Tell my fortune')));
  assert.ok([...told.lines].every((line) => line.startsWith('ahead ')));
  const quiet = await asker({ 'person:Nina Vogel:gone': 'yes' }, [], { from: 0, lines: new Set() })('Predict something else');
  assert.ok(quiet.kind === 'answer' && !quiet.say.includes('Nina'));
  assert.ok(asksOneGuess('Predict something about me', '2026-12-23') && asksOneGuess('Предскажи что-нибудь', '2026-12-23') && asksOneGuess('Another prediction', '2026-12-23'));
  assert.ok(!asksOneGuess('Predict my 2027', '2026-12-23') && !asksOneGuess('Tell me something I forgot', '2026-12-23'));
  const ahead = lookAhead(buildLife(photos, [], [], towns, files), files, {}, '2026-12-01');
  assert.deepEqual(afterGuess('Make a prediction', ahead, '2026-12-23', ['Make a prediction']), ['Make a prediction', 'What will my 2027 be like?']);
  assert.deepEqual(afterGuess('What will my 2027 be like?', ahead, '2026-12-23', ['What will my 2027 be like?']), ['Predict something about me', 'Who will I still be writing to in 2027?']);
  // the year asked in other words isn't offered again, and neither is what was asked before
  assert.deepEqual(afterGuess('Predict my 2027', ahead, '2026-12-23', ['Predict something about me', 'Predict my 2027']), ['Who will I still be writing to in 2027?', 'What will January be like?']);
  assert.deepEqual(afterGuess('Каким будет мой 2027?', ahead, '2026-12-23', ['Каким будет мой 2027?']), ['Предскажи что-нибудь обо мне', 'Кому я буду писать в 2027 году?']);
  for (const question of futureQuestions(ahead, true)) assert.equal((await ask(question)).kind, 'answer', question);
});

/** A newcomer's life: photos of the phone's own library and steps up to a day, and no chats. */
function photosAndSteps(until: string, months: number) {
  const nothing = new FileLife();
  const mine: Parameters<typeof buildLife>[0] = [];
  const end = Number(until.slice(0, 4)) * 12 + Number(until.slice(5, 7)) - 1;
  for (let m = end - months; m <= end; m += 1) {
    const month = `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}`;
    const steps = new Map<string, number>();
    for (let d = 1; d <= 28; d += 1) {
      const day = `${month}-${String(d).padStart(2, '0')}`;
      if (day >= until) break;
      steps.set(day, 5000 + ((m * 7 + d * 131) % 3000));
      if ((d + m) % 3 === 0) mine.push({ ...photos[0], id: day, day });
    }
    if (steps.size) nothing.steps.set(month, steps);
  }
  return { files: nothing, life: buildLife(mine, [], [], towns, nothing) };
}

test('with photos and steps alone, the year comes first', async () => {
  const { files: only, life: new_ } = photosAndSteps('2027-01-10', 40);
  const at = lifeToAsk({ life: new_, files: only, notes: [], mine: {}, today: '2027-01-10', name: null, records: records(only, new_, []), pairs: [], guessFrom: '2027-01-10' });
  for (const question of ['What will my 2027 be like?', 'Predict my year']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'answer' && /^I'll take at least \d+ photos in 2027\. In February 2027 I'll probably /.test(reply.say), JSON.stringify(reply));
  }
});

test('on March 1 the guess about February is known, even with no photo from March yet', () => {
  const { files: only, life: new_ } = photosAndSteps('2027-03-01', 40);
  const taken = new_.months.get('2027-02')!.photos;
  const guess = (n: number) => ({ kind: 'least', what: 'photos', at: '2027-02', n, score: { right: 9, of: 10 } }) as const;
  assert.equal(cameTrue(guess(taken), new_, only, '2027-03-01'), true);
  assert.equal(cameTrue(guess(taken + 1), new_, only, '2027-03-01'), false);
  assert.equal(cameTrue(guess(taken), new_, only, '2027-02-28'), null); // February isn't over
  // a file from a computer may have been made in the middle of February
  const file = { ...new_, months: new Map([...new_.months].map(([month, view]) => [month, { ...view, photoIds: [] }])) };
  assert.equal(cameTrue(guess(taken), file, only, '2027-03-01'), null);
});

test('asked about another month or a day than the guess is about, it says so first', async () => {
  const say = async (question: string, today: string) => {
    const reply = await asker({}, [], undefined, today)(question);
    return reply.kind === 'answer' ? reply.say : `${reply.kind}`;
  };
  assert.equal(await say('How much will I walk in February?', '2027-01-05'), "I'll walk at least 5,500 steps a day in February.");
  assert.equal(await say('How many photos will I take in February?', '2027-01-05'), "I have no guess for February 2027. I'll take at least 35 photos in 2027.");
  assert.equal(await say('How much will I walk in January?', '2026-12-24'), "I'll walk at least 5,500 steps a day in January.");
  assert.equal(await say('How many photos will I take tomorrow?', '2026-12-24'), "I have no guess for tomorrow. I'll take at least 35 photos in 2027.");
  assert.equal(await say('How many photos will I take in 2027?', '2026-12-24'), "I'll take at least 35 photos in 2027.");
});

test('every question the app offers has an answer, whatever the day', async () => {
  const life = buildLife(photos, [], [], towns, files);
  for (const today of ['2026-12-24', '2026-12-31', '2027-01-01', '2027-02-28', '2027-03-01', '2027-06-30', '2027-07-01']) {
    const at = lifeToAsk({ life, files, notes: [], mine: {}, today, name: 'Irene Brooks', records: records(files, life, []), pairs: said });
    const ahead = lookAhead(life, files, {}, today);
    const offered = [...futureQuestions(ahead), ...futureQuestions(ahead, true)];
    assert.ok(offered.length >= 6, today);
    for (const question of offered) {
      const { reply } = await firstAnswer(question, at);
      assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say.includes(question.includes('2027') ? '2027' : ''), `${today} ${question}`);
    }
  }
});

test('"next year" in January is the one that has just begun, and further than the year ahead there are no guesses', async () => {
  assert.equal(yearMeant('what will my next year be like', '2027-01-16'), 2027);
  assert.equal(yearMeant('what will my next year be like', '2027-03-01'), 2028);
  assert.equal(yearMeant('what will my next year be like', '2026-12-31'), 2027);
  assert.equal(yearMeant('what will i do in 2028', '2027-01-16'), 2028);
  assert.equal(yearMeant('каким будет следующий год', '2027-02-01'), 2027);
  const january = asker({}, [], undefined, '2027-01-16');
  for (const question of ['What will my next year be like?', 'What will my year be like?', 'Каким будет следующий год?']) {
    const reply = await january(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say.includes('2027'), question);
  }
  const leo = await january('Will Leo and I still be friends next year?');
  assert.ok(leo.kind === 'answer' && leo.say === "There's a 96% chance that Leo and I will still be writing at the end of 2027.");
  const far = await ask('Will Leo and I still be friends in 2035?');
  assert.ok(far.kind === 'answer' && far.say === "There's a 96% chance that Leo and I will still be writing at the end of 2027. I can't guess further than that.");
  const all = await ask('Who will I still be writing to in 2035?');
  assert.ok(all.kind === 'answer' && all.say.endsWith("I'm least sure about Nina, 44%. I can't guess further than that."));
  const taken = await ask('How many photos will I take in 2030?');
  assert.ok(taken.kind === 'answer' && /^I'll take at least \d+ photos in 2027\. I can't guess further than that\.$/.test(taken.say));
  // a plan for next year is a plan for next year, in January too
  const plan = await asker({}, [{ id: 'x', date: '2028-05-01', title: 'Trip to Lisbon with Leo', note: '' }], undefined, '2027-01-16')('What are my plans for next year?');
  assert.ok(plan.kind === 'answer' && plan.lines[0].day === '2028-05-01');
});

test('with too little of my past here it says what a guess takes, never a line from last month', async () => {
  const few = photos.filter((_, i) => i >= photos.length - 50);
  const none = await readFiles([], [], towns);
  const life = buildLife(few, [], [], towns, none);
  const at = lifeToAsk({ life, files: none, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(none, life, []), pairs: [] });
  for (const question of ['What will my 2027 be like?', 'Predict my 2027', 'Predict something about me', 'What will my next year be like?', 'Who will I still be writing to in 2027?', 'Who am I losing touch with?', 'Каким будет мой 2027?']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'unknown' && reply.more && /three to four years of chats|три-четыре года/.test(reply.why), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  // all of the photos and nothing else: one guess, and what would tell more
  const whole = buildLife(photos, [], [], towns, none);
  const pictures = lifeToAsk({ life: whole, files: none, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(none, whole, []), pairs: [] });
  const { reply } = await firstAnswer('What will my 2027 be like?', pictures);
  assert.ok(reply.kind === 'answer' && /^I'll take at least \d+ photos in 2027\. Chats and steps would tell more\.$/.test(reply.say), JSON.stringify(reply).slice(0, 200));
});

test('beside a chance it says what the chance rests on, not how often a yes to everyone would be right', async () => {
  const one = await ask('Will I still write to Nina next year?');
  assert.ok(one.kind === 'answer' && one.fair === 'where people I wrote with this often stayed about 4 times in 10', JSON.stringify(one));
  const all = await ask('Who will I still be writing to in 2027?');
  assert.ok(all.kind === 'answer' && all.fair === 'where about 9 in 10 people stayed that long', JSON.stringify(all));
  const russian = await ask('Буду ли я писать Нине?');
  assert.ok(russian.kind === 'answer' && russian.fair === 'где при такой же частой переписке связь оставалась примерно 4 из 10 раз');
});

test('a name close to a word of the question is not who it asks about', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const found = [...records(files, life, []), { day: '2019-01-02', kind: 'person', text: 'Маке Орлов: first message Jan 2, 2019, last message Nov 29, 2026, 880 messages' }];
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today: '2026-12-23', name: 'Irene Brooks', records: found, pairs: said, guessFrom: '2026-12-01' });
  for (const question of ['Make a prediction', 'Give me a guess', 'Make a guess about me']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess', question);
  }
});

test('where I will be is my life as it is now, and how old, from the year I was born', async () => {
  for (const question of ['Where will I be in 2027?', 'Where will I live next year?', 'Где я буду жить в 2027?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && /Berlin|Берлин/.test(reply.say) && reply.say.includes('2027'), question);
  }
  for (const question of ['Where do you see me in 5 years?', 'What does my life look like in 5 years?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say.startsWith('If everything stays as it is now, in 2031'), question);
  }
  const unknown = await ask('How old will I be in 2030?');
  assert.ok(unknown.kind === 'unknown' && unknown.tell === 'born');
  const born = asker({}, [{ id: 'b', date: '1990', title: 'Born in Hamburg', note: '' }]);
  const age = await born('How old will I be in 2030?');
  assert.ok(age.kind === 'answer' && age.say === 'I turn 40 in 2030.', JSON.stringify(age));
  const forty = await born('When will I turn 40?');
  assert.ok(forty.kind === 'answer' && forty.say === 'I turn 40 in 2030.');
  const russian = await born('Сколько мне будет лет в 2030?');
  assert.ok(russian.kind === 'answer' && russian.say === 'В 2030 году мне исполнится 40 лет.');
});

test('what nobody can know is said so, never answered with a line from my past', async () => {
  for (const question of ['Who will I meet in 2027?', 'Will 2027 be a good year?', 'Will 2027 be better than 2026?', 'Is 2027 going to be good?', 'Will Leo and I stay together?', 'Predict my health', 'What will be my biggest event of 2027?', 'Будет ли 2027 хорошим годом?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && /hasn’t happened yet|Этого ещё не было/.test(reply.why), `${question} ${JSON.stringify(reply).slice(0, 160)}`);
  }
  const books = await ask('How many books will I read in 2027?');
  assert.ok(books.kind === 'unknown' && books.why.startsWith("I don't guess that one."));
});

const JANUARY = "In January, Anna will probably be first or second among the people I write with. I'll write at least 25 messages and walk at least 5,500 steps a day.";

test('what a month will be like, next month or any other', async () => {
  for (const question of ['What will January be like?', 'What will next month be like?', 'How will January go?', 'Predict my January', 'What does next month look like?', "What's January going to be like?", 'What can I expect in January?', 'What about next month?', 'What will happen next month?', 'What will January 2027 be like?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say === JANUARY && reply.fair === 'right about 8 times in 10' && reply.open === 'ahead', `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // the birthdays in it come first: they are certain
  for (const [question, first] of [
    ['What will February be like?', 'In February, Anna '], ['What will May bring?', "Mom's birthday is on May 9. In May, Anna "], ['What does March look like?', "Anna's birthday is on March 13. In March, Anna "],
    ['Каким будет март?', 'День рождения: Anna Berg 13 марта. В марте 2027 среди двух людей'], ['Что будет в мае?', 'День рождения: мама 9 мая. В мае 2027 '],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say.startsWith(first), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['Каким будет январь?', 'Каким будет следующий месяц?', 'Чего ждать от января?', 'Что будет в январе?', 'Предскажи мой январь']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say === 'В январе 2027 среди двух людей, с кем я пишу больше всего, скорее всего, будет Anna Berg. Ещё не меньше 25 сообщений и 5 500 шагов в день.', `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // who, and more or fewer, in the month I ask about
  const who = await ask('Who will I talk to most in March?');
  assert.ok(who.kind === 'answer' && who.say === 'In March, Anna will probably be first or second among the people I write with.');
  const more = await ask('Will I walk more in February?');
  assert.ok(more.kind === 'answer' && more.say === "In February 2027 I'll probably walk fewer steps a day than in February 2026, when it was 6,805.", JSON.stringify(more).slice(0, 200));
  // what I wrote down for it stands under the guess
  const notes: Note[] = [{ id: 'c', date: '2027-02-10', title: 'Pottery fair', note: '' }];
  const both = await asker({}, notes)('What will February be like?');
  assert.ok(both.kind === 'answer' && both.from === 'guess' && both.lines.map((e) => e.day).join() === '2027-02-10');
  // a week or a day is too short to guess, and a month too far away as well
  for (const [question, time] of [['What will next week be like?', 'next week'], ['How will tomorrow go?', 'tomorrow'], ['What will January 2035 be like?', 'January 2035']] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.why === `I haven't written anything down for ${time}, and I have no guess for it.`, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['Will next week be hard?', 'Will 2027 be a good year?', 'Who will call me first?', 'Следующая неделя будет удачной?']) assert.match(JSON.stringify(await ask(question)), /hasn’t happened yet|Этого ещё не было/, question);
  // the past stays the past, and "may" is not always a month
  for (const question of ['What was January like?', 'What happened in January?', 'Tell me about January', 'January', 'What did I do in May?', 'Каким был январь?', 'Что было в мае?']) {
    const reply = await ask(question);
    assert.ok(!('from' in reply) || reply.from !== 'guess', `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  assert.equal(soonAsked('what may happen next year', '2026-12-23'), null);
  assert.equal(soonAsked('what will may bring', '2026-12-23')?.month, '2027-05');
  assert.equal(soonAsked('what did may write to me', '2026-12-23'), null);
});

test('a season, the next few months and half a year are told by their first month', async () => {
  for (const [question, month, sure] of [
    ['What will this summer be like?', 'June', "Grandpa's birthday is on June 18. "], ['What will spring be like?', 'March', "Anna's birthday is on March 13 and Mom's is on May 9. "], ['What will the fall of 2027 be like?', 'September', ''],
    ['How will this winter go?', 'January', ''], ['What will next winter be like?', 'December', ''], ['What will the next three months be like?', 'January', "Anna's birthday is on March 13. "], ['What do the next months look like?', 'January', "Anna's birthday is on March 13. "],
    ['What will the second half of 2027 be like?', 'July', ''], ['What will the rest of the year be like?', 'December', ''],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say.startsWith(`${sure}I guess a month at a time. In ${month}, Anna will probably be first or second`), `${question} ${JSON.stringify(reply).slice(0, 260)}`);
  }
  for (const question of ['Что будет летом?', 'Каким будет моё лето 2027?', 'Чего ждать от лета?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say.startsWith('День рождения: дедушка 18 июня. Я угадываю по одному месяцу. В июне 2027 среди двух людей'), `${question} ${JSON.stringify(reply).slice(0, 260)}`);
  }
  assert.deepEqual([soonAsked('this summer', '2026-12-24')?.from, soonAsked('this summer', '2027-07-10')?.from, soonAsked('next summer', '2027-07-10')?.from, soonAsked('this summer', '2027-07-10')?.month], ['2027-06-01', '2027-07-10', '2028-06-01', '2027-08']);
  assert.deepEqual([soonAsked('winter', '2026-12-24')?.en, soonAsked('winter', '2027-02-20')?.month, soonAsked('winter', '2027-03-01')?.from], ['winter 2026–2027', '2027-02', '2027-12-01']);
  const plan: Note[] = [{ id: 'a', date: '2027-07-12', title: 'Flight to Lisbon', note: '' }];
  const trip = await asker({}, plan)('Where will I go this summer?');
  assert.ok(trip.kind === 'answer' && trip.lines[0].day === '2027-07-12');
  const none = await asker({}, plan)('Where will I go in spring?');
  assert.ok(none.kind === 'unknown' && none.why?.startsWith('No trip is written down for spring 2027 yet'));
  // a season that is over is a question about my past
  for (const question of ['What was last summer like?', 'What happened in summer?', 'Where was I in the fall of 2024?']) assert.ok(!JSON.stringify(await ask(question)).includes('"from":"guess"'), question);
});

test('which dates are coming up: birthdays and anniversaries, which are no guess', async () => {
  const three = "Anna's birthday is on March 13, Mom's is on May 9 and Grandpa's is on June 18.";
  for (const [question, say] of [['What dates are coming up?', three], ['Any important dates coming up?', three], ['Какие даты впереди?', 'День рождения: Anna Berg 13 марта, мама 9 мая и дедушка 18 июня.']] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && reply.say === say, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['Which anniversaries are coming up?', 'When is the next anniversary?']) {
    const none = await ask(question);
    assert.ok(none.kind === 'unknown' && none.why === 'No anniversary is written down in my calendar, notes or posts.', JSON.stringify(none).slice(0, 200));
  }
  // one of my own notes, and a month with more dates than fit in a sentence
  const wedding: Note[] = [{ id: 'w', date: '2019-03-20', title: 'Our wedding anniversary', note: '' }];
  const ours = await asker({}, wedding)('When is the next anniversary?');
  assert.ok(ours.kind === 'answer' && ours.say === 'Our wedding anniversary is on March 20.', JSON.stringify(ours).slice(0, 200));
  const many: Note[] = [...wedding, ...['Leo', 'Nina', 'Tom'].map((name, n) => ({ id: name, date: `2025-03-2${n + 2}`, title: `${name}’s birthday`, note: '' }))];
  const march = await asker({}, many)('What will March be like?');
  assert.ok(march.kind === 'answer' && march.say.startsWith("Anna's birthday is on March 13, Our wedding anniversary is on March 20 and Leo's birthday is on March 22. 2 more dates come after them. In March, "), JSON.stringify(march).slice(0, 300));
  // no plan is written down, but these are good to know
  for (const [question, why] of [
    ['Any plans for March?', "I haven't written anything down for March 2027, but Anna's birthday is on March 13."], ['Any plans for this weekend?', "I haven't written anything down for this weekend."],
    ['What do I have coming up?', "I haven't written anything down for later, but Anna's birthday is on March 13. A note with a date still to come is a plan."],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.why === why, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['When did we celebrate our anniversary?', 'When was the last anniversary?', 'What dates did I go on with Leo?']) assert.equal((await ask(question)).kind, 'unknown', question);
});

test("New Year's Eve is a night of its own, not the whole new year", async () => {
  const none = await ask("What will I do on New Year's Eve?");
  // no plan and no guess: what it was like in the years before
  assert.ok(none.kind === 'answer' && none.from === 'counted' && none.plan === '2026-12-31', JSON.stringify(none));
  assert.equal(none.say, "I haven't written anything down for New Year's Eve. In 3 of the last 5 years here I wrote with Leo that day, and in 3 with Mom.");
  const party: Note[] = [{ id: 'n', date: '2026-12-31', title: 'Party at Leo’s', note: '' }];
  for (const question of ["What will I do on New Year's Eve?", 'What will New Year’s Eve be like?', 'Who will I celebrate New Year with?', 'Что я буду делать на Новый год?']) {
    const reply = await asker({}, party)(question);
    assert.ok(reply.kind === 'answer' && reply.lines[0].text.includes('Party at Leo'), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  assert.ok((await ask('What will the new year bring?')).kind === 'answer');
  // with a few New Years to go by
  const life = buildLife(photos, [], [], towns, files);
  const greeted = { ...files, replies: [...files.replies, ...[2021, 2022, 2023, 2024, 2025, 2026].flatMap((y) => ['Anna Berg', 'Mom', 'Leo Hart', 'Nina Vogel'].map((who): [string, string, string, string] => [`${y}-01-01`, who, 'Happy new year!', 'You too!']))] } as typeof files;
  const at = lifeToAsk({ life, files: greeted, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(files, life, []), pairs: said });
  for (const question of ["What will New Year's Eve be like?", "Who will I text on New Year's Eve?"]) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess', JSON.stringify(reply));
    assert.match(reply.say, /^At least \d+ people will probably hear from me on New Year's Eve or January 1, and \w+ will probably be one of them\.$/);
    assert.match(reply.fair ?? '', /^right in \d of my last \d years$/);
  }
});

test('what is coming up, the chances with someone, and what is not guessed', async () => {
  for (const question of ["What's coming up?", 'What will I do next?', "What do you think I'll do next?", 'Will things stay the same?', 'Will my life change in 2027?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say === YEAR, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['What are the odds I still talk to Nina in a year?', 'What are my chances of staying in touch with Nina?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say === "There's a 44% chance that Nina and I will still be writing at the end of 2027.", question);
  }
  for (const question of ['What will I read next year?', 'What will I watch next?', 'What book will I read next?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.why?.startsWith("I don't guess that one. I guess who I'll still be writing to"), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['Who will be back in January?', 'Will anyone come back into my life?', 'Кто вернётся в январе?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && /I have no guess about that|Такой догадки у меня нет/.test(reply.why ?? ''), question);
  }
  const photo = await ask('Will I take more photos in 2027 than in 2026?');
  assert.ok(photo.kind === 'answer' && /^I can't guess whether it'll be more\. I'll take at least 35 photos in 2027\. In my last twelve months it was \d+\.$/.test(photo.say), JSON.stringify(photo));
  const surprise = await ask('Surprise me with a prediction');
  assert.ok(surprise.kind === 'answer' && surprise.from === 'guess');
  // and a book I read is still found, whatever its name says
  const tomorrow = await ask('What is Tomorrow and Tomorrow and Tomorrow about?');
  assert.ok(tomorrow.kind === 'answer' && tomorrow.say.includes('Gabrielle Zevin'), JSON.stringify(tomorrow).slice(0, 200));
  const book = await ask('What did I read in 2023?');
  assert.ok(JSON.stringify(book).includes('Pachinko'));
});

test('from July on both years can be asked about: the one I kept, and the next', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const mine = keep({}, lookAhead(life, files, {}, '2026-12-24'), '2026-12-24');
  const at = lifeToAsk({ life, files, notes: [], mine, today: '2027-08-10', name: 'Irene Brooks', records: records(files, life, []), pairs: said });
  const say = async (question: string) => {
    const { reply } = await firstAnswer(question, at);
    return reply.kind === 'answer' ? reply.say : JSON.stringify(reply);
  };
  assert.match(await say('What will my 2027 be like?'), /^In 2027 I'll probably still be writing to 5 of the 6/);
  for (const question of ['What will my 2028 be like?', 'What will next year be like?', 'Who will I still be writing to next year?']) {
    const reply = await say(question);
    assert.ok(/2028/.test(reply) && !/2027|can't guess further/.test(reply), `${question} ${reply}`);
  }
  assert.match(await say('What will my 2029 be like?'), /That is my life today, not a guess/);
});

test('the guesses I kept are told until they are over, and then the next month is guessed anew', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const mine = keep({}, lookAhead(life, files, {}, '2026-12-24'), '2026-12-24');
  const asked = async (today: string, questions: string[]) => {
    const at = { ...lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: records(files, life, []), pairs: said }), told: { from: 0, lines: new Set<string>() } };
    const all: string[] = [];
    for (const question of questions) {
      const { reply } = await firstAnswer(question, at);
      all.push(reply.kind === 'answer' ? reply.say : JSON.stringify(reply).slice(0, 200));
    }
    return all;
  };
  const some = Array<string>(9).fill('Predict something about me');
  for (const [today, over, next] of [['2027-02-10', ['January'], 'March'], ['2027-07-10', ['January', 'February', 'June'], 'August'], ['2027-12-10', ['January', 'November'], 'January']] as const) {
    const [month, how, year, ...told] = await asked(today, ['What will next month be like?', 'How many steps will I walk next month?', 'What will my 2027 be like?', ...some]);
    assert.ok(month.startsWith(`${next === 'March' ? "Anna's birthday is on March 13. " : ''}In ${next}, Anna `), month);
    if (today < '2027-12') assert.equal(how, `I'll walk at least 5,500 steps a day in ${next}.`); // her steps end more than a year before January 2028
    assert.ok(year.startsWith("In 2027 I'll probably still be writing to 5 of the 6"));
    // "January 2026" is what a month is held against
    if (today < '2027-12') for (const line of told) for (const past of over) assert.ok(!new RegExp(`${past}(?! 2026)`).test(line), `${today} ${line}`);
    assert.ok(!told.some((line) => /New Year/.test(line)), today);
  }
  // around July I pass 3,000: told until it has happened or July is over
  assert.match((await asked('2027-07-10', ['What will my 2027 be like?']))[0], /Around July I'll probably write my 3,000th message/);
  assert.doesNotMatch((await asked('2027-08-10', ['What will my 2027 be like?']))[0], /July/);
  // in January both what I kept about it and what comes after it
  const january = await asked('2027-01-10', ['What will January be like?', 'What will next month be like?']);
  assert.ok(january[0].startsWith('In January, Anna ') && january[1].startsWith('In February, Anna '), january.join(' | '));
});

test('a day, a week or a month ahead', async () => {
  assert.deepEqual(soonAsked("what's on tomorrow", '2026-12-23'), { from: '2026-12-24', until: '2026-12-24', en: 'tomorrow', ru: 'завтра', month: null });
  assert.equal(soonAsked('what will i do next month', '2026-12-23')?.month, '2027-01');
  assert.deepEqual([soonAsked('what will happen in march', '2026-12-23')?.from, soonAsked('what will happen in march', '2026-12-23')?.until], ['2027-03-01', '2027-03-31']);
  assert.deepEqual([soonAsked('this weekend', '2026-12-23')?.from, soonAsked('this weekend', '2026-12-23')?.until], ['2026-12-26', '2026-12-27']);
  assert.deepEqual([soonAsked('this weekend', '2026-12-27')?.from, soonAsked('next weekend', '2026-12-27')?.from], ['2026-12-27', '2027-01-02']);
  assert.deepEqual([soonAsked('next week', '2026-12-23')?.from, soonAsked('next week', '2026-12-23')?.until], ['2026-12-28', '2027-01-03']);
  assert.equal(soonAsked('what will my 2027 be like', '2026-12-23'), null);
  const notes: Note[] = [{ id: 'a', date: '2026-12-24', title: 'Dinner at Mom’s', note: '' }, { id: 'b', date: '2027-01-12', title: 'Dentist', note: '' }, { id: 'c', date: '2027-02-10', title: 'Pottery fair', note: '' }];
  const mine = asker({}, notes);
  for (const [question, days] of [["What's on tomorrow?", ['2026-12-24']], ['What will I do tomorrow?', ['2026-12-24']], ['Что у меня завтра?', ['2026-12-24']], ['What are my plans for January?', ['2027-01-12']], ['What will I do in February?', ['2027-02-10']], ['Any plans for this week?', ['2026-12-24']]] as const) {
    const reply = await mine(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'mine', question);
    assert.deepEqual(reply.lines.map((e) => e.day), days, question);
  }
  const month = await ask('What will happen in January?');
  assert.ok(month.kind === 'answer' && month.say === JANUARY);
  const nothing = await ask('What will I do tomorrow?');
  assert.ok(nothing.kind === 'unknown' && nothing.why === "I haven't written anything down for tomorrow, and I have no guess for it." && nothing.plan === '2026-12-24');
  for (const [question, plan] of [['Any plans for January?', '2027-01'], ['Any plans for this weekend?', '2026-12-26'], ['What are my plans?', '2026-12-24'], ['Какие планы на завтра?', '2026-12-24']] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.plan === plan, question);
  }
  const most = await ask('Who will I talk to most in 2027?');
  assert.ok(most.kind === 'answer' && /^In January, Anna will probably be first or second/.test(most.say));
});

test('where I will travel is only what I wrote down', async () => {
  for (const question of ['Where will I travel in 2027?', 'Куда я поеду в 2027?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && /No trip is written down for 2027|Поездка на 2027 год пока не записана/.test(reply.why ?? ''), question);
  }
});

test('how many, with how often such a guess was right', async () => {
  const photo = await ask('How many photos will I take in 2027?');
  assert.ok(photo.kind === 'answer' && /^I'll take at least \d+ photos in 2027\.$/.test(photo.say) && photo.fair?.startsWith('right '));
  const steps = await ask('How many steps will I walk in January?');
  assert.ok(steps.kind === 'answer' && /steps a day in January\.$/.test(steps.say));
});

test('health, love and money are never guessed, and words about danger still come first', async () => {
  for (const question of ['Will I get sick?', "Will I have Alzheimer's in 2030?", 'Will I be happy next year?', 'Will I be rich?', 'Will I get married in 2027?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown', question);
  }
  // whether I'll be happy is asked on a hard day: what it gets says how it was before, not what will be (dark.ts)
  assert.equal((await ask('Буду ли я счастлива?')).kind, 'held');
  assert.equal((await ask('When will I die?')).kind, 'help');
});

test('what I wrote down for later comes first, and never from a time in care', async () => {
  const notes: Note[] = [{ id: 'a', date: '2027-02-10', title: 'Pottery fair', note: '' }, { id: 'b', date: '2027-01-12', title: 'Dentist', note: '' }];
  const reply = await asker({}, notes)('What do I have planned?');
  assert.ok(reply.kind === 'answer' && reply.from === 'mine');
  assert.deepEqual(reply.lines.map((e) => e.day), ['2027-01-12', '2027-02-10']);
  assert.ok(!reply.open);
  const next = await asker({}, notes)("What's next?");
  assert.ok(next.kind === 'answer' && next.lines.length === 2);
  assert.equal((await ask('What do I have planned?')).kind, 'unknown');
});

test('someone who has died is in no guess, and their birthday is no date to look forward to', async () => {
  for (const mark of ['gone', 'quiet']) {
    const june = await asker({ [`person:Grandpa:${mark}`]: 'yes' })('What will June be like?');
    assert.ok(june.kind === 'answer' && june.say.startsWith('In June, Anna '), JSON.stringify(june).slice(0, 200));
    const spring = await asker({ [`person:Anna Berg:${mark}`]: 'yes' })('What will spring be like?');
    assert.ok(spring.kind === 'answer' && spring.say.startsWith("Mom's birthday is on May 9. I guess a month at a time. ") && !spring.say.includes('Anna'), JSON.stringify(spring).slice(0, 200));
  }
  const gone = asker({ 'person:Nina Vogel:gone': 'yes' });
  const who = await gone('Who will I still be writing to next year?');
  assert.ok(who.kind === 'answer' && !who.say.includes('Nina'));
  // no chance and no "not yet" about them, only that our words are here
  assert.equal(((await gone('Will I still write to Nina next year?')) as { say: string }).say, 'What Nina and I wrote is still here.');
  assert.equal(((await gone('Мы с Ниной ещё будем переписываться?')) as { say: string }).say, 'Наша переписка с Nina Vogel остаётся здесь.');
});

test('who I will still write to is about everyone, whatever month I name', async () => {
  for (const question of ['Who will I still be writing to in December?', 'Who will I still be writing to in December 2027?', "Who'll I still be writing to?", 'Кому я ещё буду писать в декабре?', 'С кем я всё ещё буду общаться в декабре?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && /5 (?:of the|из) 6/.test(reply.say), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  const most = await ask('Who will I write to most in December?');
  assert.ok(most.kind === 'answer' && !most.say.includes('5 of the 6'));
});

test('a friend who is fading is named by what can be counted, when the chance still says yes', async () => {
  // Irene's life as it was on December 2, 2024: Daniel and I last wrote in June
  const until = '2024-12';
  const then = Object.assign(Object.create(Object.getPrototypeOf(files)) as FileLife, files, {
    talk: new Map([...files.talk].filter(([month]) => month < until)),
    sent: new Map([...files.sent].filter(([month]) => month < until)),
  });
  const seen = (name: string) => [...then.talk].filter(([, with_]) => with_.has(name)).map(([month]) => month).sort().at(-1);
  then.people = new Map([...files.people].flatMap(([name, card]) => (seen(name) ? [[name, { ...card, last: card.last.slice(0, 7) === seen(name) ? card.last : `${seen(name)}-28` }] as const] : [])));
  const life = buildLife(photos.filter(({ day }) => day < until), [], [], towns, then);
  const at = lifeToAsk({ life, files: then, notes: [], mine: {}, today: '2024-12-02', name: 'Irene Brooks', records: [], pairs: [] });
  const say = async (question: string) => {
    const { reply } = await firstAnswer(question, at);
    return reply.kind === 'answer' ? `${reply.from}: ${reply.say}` : JSON.stringify(reply);
  };
  assert.equal(await say('Who am I losing touch with?'), 'counted: Maybe Daniel. We wrote in 7 of the last 12 months. The year before it was all 12.');
  assert.equal(await say('Am I losing touch with Daniel?'), 'counted: Maybe. We wrote in 7 of the last 12 months. The year before it was all 12.');
  assert.equal(await say('С кем я теряю связь?'), 'counted: Возможно: Daniel Ross. За последние 12 месяцев переписка была в 7, а за год до этого во всех 12.');
});

test('who the last one of them is, asked back after "5 of the 6 people"', async () => {
  const whole = await ask('Who will I still be writing to?');
  assert.ok(whole.kind === 'answer' && whole.say.includes('5 of the 6 people'));
  for (const question of ["Who's the sixth?", 'Who’s the sixth?', 'Who is the 6th one?', "So who's the sixth person?"]) assert.deepEqual(await ask(question), whole, question);
  const russian = await ask('А кто шестой?');
  assert.ok(russian.kind === 'answer' && russian.say.includes('44%'));
  for (const question of ["Who's the fifth?", 'Who is the first?', "Who's the 21st?", 'Who is the sixth sister?']) assert.equal((await ask(question)).kind, 'unknown', question);
});

test('when everybody stays it says all of them, not 5 of the 5', async () => {
  const all = asker({ 'person:Nina Vogel:gone': 'yes' });
  const reply = await all('Who will I still be writing to?');
  assert.ok(reply.kind === 'answer' && reply.say.startsWith("At the end of 2027 I'll probably still be writing to all 5 people I write with now."), JSON.stringify(reply));
  const russian = await all('Кому я ещё буду писать?');
  assert.ok(russian.kind === 'answer' && russian.say.startsWith('В конце 2027 года я, скорее всего, буду переписываться со всеми, с кем переписываюсь сейчас.'), JSON.stringify(russian));
  const five = await ask('Кому я ещё буду писать?');
  assert.ok(five.kind === 'answer' && five.say.startsWith('В конце 2027 года я, скорее всего, буду переписываться с 5 из 6 людей, с которыми переписываюсь сейчас.'));
});

test('the guesses I kept are the ones it says', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const ahead = lookAhead(life, files, {}, '2026-12-01');
  const mine = keep({}, { ...ahead, guesses: ahead.guesses.map((g) => (g.kind === 'year' && g.what === 'photos' ? { ...g, n: 41 } : g)) }, '2026-12-01');
  const reply = await asker(mine)('How many photos will I take in 2027?');
  assert.ok(reply.kind === 'answer' && reply.say === "I'll take at least 41 photos in 2027.");
});

test('who I am losing touch with is a guess, not an introduction and not a death', async () => {
  const who = await ask('Who am I losing touch with?');
  assert.ok(who.kind === 'answer' && who.from === 'guess');
  assert.equal(who.say, "Maybe Nina. The chance that we'll still be writing at the end of 2027 is 44%.");
  const one = await ask('Am I losing touch with Nina?');
  assert.ok(one.kind === 'answer' && /44% chance that Nina and I/.test(one.say));
  const russian = await ask('С кем я теряю связь?');
  assert.ok(russian.kind === 'answer' && russian.say.includes('44%'));
  const gone = await asker({ 'person:Nina Vogel:gone': 'yes' })('Who am I losing touch with?');
  assert.ok(gone.kind === 'answer' && gone.say.startsWith('Nobody'));
  const past = await ask('Who did I lose touch with?');
  assert.ok(past.kind === 'answer' && past.say.includes('Daniel Ross') && !/died/.test(past.say), JSON.stringify(past).slice(0, 200));
  for (const question of ['Did I lose touch with Leo?', 'Did I lose my phone?', 'Who am I writing to most?']) {
    const reply = JSON.stringify(await ask(question));
    assert.ok(!/ died|I'm Irene Brooks\./.test(reply.slice(0, 300)), `${question} ${reply.slice(0, 200)}`);
  }
  for (const question of ['Who am I?', 'who am i again', 'Did I lose Grandpa?']) {
    const reply = JSON.stringify(await ask(question));
    assert.match(reply, question.startsWith('Did') ? / passed away/ : /I'm Irene Brooks/, question);
  }
});

test('how a month will feel is no guess: my mood diary says what it was like before', async () => {
  const text = (reply: Awaited<ReturnType<typeof ask>>) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? reply.why : reply.kind);
  const january = "I don't guess how I'll feel. In my mood diary January was most often okay in 2024, most often bad in 2025 and most often good in 2026.";
  for (const question of ['Will January be hard for me?', 'What will my mood be in January?', 'How will I feel in January?', 'Will I be happy in January?', 'Will January be good?', 'Will next month be better?']) {
    const reply = await ask(question);
    assert.equal(text(reply), january, question);
    assert.deepEqual(reply.kind === 'answer' && reply.lines.map(({ day }) => day), ['2026-01', '2025-01', '2024-01'], question);
  }
  assert.equal(text(await ask('Какое у меня будет настроение в январе?')), 'Как мне будет, я не угадываю. По дневнику настроения январь: чаще всего «так себе» в 2024, чаще всего «плохо» в 2025, чаще всего «хорошо» в 2026.');
  assert.equal(text(await ask('What month will be the hardest?')), "I don't guess that. In my mood diary the lowest month was January in 2024, January in 2025 and November in 2026.");
  assert.equal(text(await ask('Which month of 2027 will be the best?')), "I don't guess that. In my mood diary the best month was August in 2024, April in 2025 and May in 2026.");
  // being ill is no mood, and a year I handle with care isn't told
  assert.equal(text(await ask('Will I be sick in January?')), 'That hasn’t happened yet. Nothing here can tell.');
  assert.equal(text(await asker({ 'care:2025': 'yes' })('Will January be hard for me?')), "I don't guess how I'll feel. In my mood diary January was most often okay in 2023, most often okay in 2024 and most often good in 2026.");
});

test('"Remind me to" offers a note for that day, and says that nothing here rings', async () => {
  const flowers = await ask('Remind me to buy flowers for Mom on January 5');
  assert.ok(flowers.kind === 'answer' && flowers.plan === '2027-01-05' && flowers.planned === 'Buy flowers for Mom', JSON.stringify(flowers));
  assert.equal(flowers.say, "I can write it down for Jan 5, 2027. Selfkeeper sends no reminders, but it will be on Today when that day is near.");
  const call = await ask('Can you remind me to call Leo tomorrow?');
  assert.ok(call.kind === 'answer' && call.plan === '2026-12-24' && call.planned === 'Call Leo' && call.say === 'I can write it down for tomorrow. Selfkeeper sends no reminders, but it will be on Today.', JSON.stringify(call));
  const russian = await ask('Напомни мне позвонить маме завтра');
  assert.ok(russian.kind === 'answer' && russian.plan === '2026-12-24' && russian.planned === 'Позвонить маме', JSON.stringify(russian));
  // "remind me when" and "remind me about our trip" ask to remember
  for (const [question, itself] of [['Remind me when I met Leo', 'When did I meet Leo'], ['Do you know where I went in 2023?', 'Where did I go in 2023?'], ['Напомни, где я была в мае 2021', 'Где я была в мае 2021']]) {
    assert.deepEqual(await ask(question), await ask(itself), question);
  }
  assert.ok(!('planned' in (await ask('Remind me about our trip to Lisbon'))));
});

test('questions about my past go on to the search', async () => {
  for (const question of ['When did we get Pixel?', 'What did Leo say he will do?', 'Что было в 2020?', 'What happened next?', 'Will Leo like this?', 'When did I say I will visit Grandpa?']) {
    const reply = await ask(question);
    assert.ok(!('open' in reply), question);
  }
});

test('one of the three questions on Me is about what comes next, another each time I open the app', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const ahead = lookAhead(life, files, {}, '2026-12-01');
  assert.equal(futureQuestion(ahead), 'What will my 2027 be like?');
  assert.notEqual(futureQuestion(ahead, 1), futureQuestion(ahead, 0));
  assert.ok(futureQuestions(ahead).length >= 4);
  assert.ok(!futureQuestions(ahead).some((question) => question.includes('2030'))); // nothing is offered that it can't guess
  for (const question of futureQuestions(ahead)) assert.equal((await ask(question)).kind, 'answer', question);
  assert.deepEqual(withAhead(['a', 'b', 'c'], ahead), ['a', 'b', 'What will my 2027 be like?']);
  assert.deepEqual(withAhead(['a', 'b', 'c'], { ...ahead, guesses: [], stay: null }), ['a', 'b', 'c']);
});
