// Questions about what hasn't happened yet (src/core/future.ts): the dates I already know and my plans, or what a year too
// far for them would be if everything stayed the same. A guess, with how often such a guess was right, only when I ask for
// one. Never health, love or money, and never someone who has died.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { outcome } from '../src/core/ahead.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk, toCome } from '../src/core/asked.ts';
import { afterGuess, asksOneGuess, futureQuestion, futureQuestions, soonAsked, yearAsked, yearMeant } from '../src/core/future.ts';
import type { Told } from '../src/core/known.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, readFiles } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';
import { each, irene } from './small.ts';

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
/** What the questions to offer are made from, for Irene. */
const coming = (today = '2026-12-23', notes: Note[] = []) => toCome({ life: buildLife(photos, notes, [], towns, files), files, mine: {}, today }, today);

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
  assert.equal(reply.say, "On March 14 it's nine years since I met Leo. If everything stays as it is now, in 2030 I'd live in Berlin and work at Lumen Studio, and Anna and I would have written for 11 years. That is my life today, not a guess.");
  assert.ok(!reply.open);
  const russian = await ask('Где я буду в 2030?');
  assert.ok(russian.kind === 'answer' && russian.say.includes('Берлин') && russian.say.includes('11 лет'));
});

test('the year ahead, who I will still write to, and one person', async () => {
  for (const question of ['What will my 2027 be like?', 'What will I be doing next year?', "What's coming in 2027?", "What's special about 2027?"]) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && reply.open === 'ahead', question);
    assert.equal(reply.say, YEAR, question);
  }
  // what is next are the nearest dates
  const next = await ask("What's next?");
  assert.ok(next.kind === 'answer' && next.from === 'data' && next.say === NEXT, JSON.stringify(next));
  const who = await ask('Who will I still be writing to next year?');
  assert.ok(who.kind === 'answer' && who.say === "I can't know that yet. In November 2026 I wrote most with Grandpa and Anna.", JSON.stringify(who));
  for (const question of ['Will I still write to Nina next year?', 'Буду ли я ещё писать Нине?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'counted' && /^I can't know that yet\. We wrote in 6 of|^Этого пока никто не знает\. За последние 12 месяцев переписка была в 6/.test(reply.say), question);
  }
  const quiet = await ask('Will I still be friends with Daniel?');
  assert.ok(quiet.kind === 'answer' && quiet.say === "I can't know that yet. We last wrote in June 2024.");
});

const FOUR = "On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. Mom's birthday is on May 9. Grandpa turns 94 on June 18. And 8 more dates.";
const YEAR = `I already know 12 dates in my 2027. ${FOUR}`;
const MONTHS = `I already know 12 dates in the next twelve months. ${FOUR}`;
const NEXT = "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. And 8 more dates.";
const GUESSED = "I already know 12 dates in my 2027. The rest is a guess. In 2027 I'll probably still be writing to 5 of the 6 people I write with now. Around July I'll probably write my 3,000th message.";

test('the year ahead, however I ask for it', async () => {
  for (const [say, from, questions] of [
    [YEAR, 'data', ['My 2027', '2027', 'What does 2027 look like for me?', 'How will 2027 go?', 'Show me my 2027', "What's in store for me in 2027?", "What's my 2027 going to look like?", 'What can I expect in 2027?', 'What will change in 2027?', 'What will 2027 bring?']],
    [MONTHS, 'data', ['my future', 'What does my future look like?', 'How will my year go?', 'Tell me about my future', 'What do you think will happen to me?', 'What does the future hold?']],
    [NEXT, 'data', ["What's ahead for me?", "What's next for me?", 'What do I have to look forward to?', 'What am I looking forward to?']],
    // a guess comes only when I ask for one, and the dates come before it
    [GUESSED, 'guess', ['Predict my 2027', 'predict my future', 'Predict 2027', 'Predict my year', 'Predict next year', 'Can you predict my future?', 'Guess my 2027', 'What do you predict for 2027?', 'What are your predictions for 2027?']],
  ] as const) {
    for (const question of questions) {
      const reply = await ask(question);
      assert.ok(reply.kind === 'answer' && reply.from === from && reply.open === (from === 'data' ? 'ahead' : undefined), question);
      assert.equal(reply.say, say, question);
    }
  }
  for (const [from, starts, questions] of [
    ['data', 'В моём 2027 я уже знаю 12 дат. 14 марта будет 6 лет: «Met Leo». ', ['Мой 2027', 'Каким будет мой 2027?', 'Чего ждать от 2027?']],
    ['data', 'На ближайшие двенадцать месяцев я уже знаю 12 дат. ', ['Какое у меня будущее?', 'Расскажи о моём будущем']],
    ['data', '9 марта будет 3 года: «Adopted Pixel the cat». 13 марта день рождения: Anna. ', ['Что меня ждёт?', 'Что дальше?']],
    ['guess', 'В моём 2027 я уже знаю 12 дат. Остальное только догадка. В 2027 году я, скорее всего, буду переписываться с 5 из 6 людей, с которыми переписываюсь сейчас.', ['Предскажи мой 2027', 'Предскажи моё будущее', 'Прогноз на 2027']],
  ] as const) {
    for (const question of questions) {
      const reply = await ask(question);
      assert.ok(reply.kind === 'answer' && reply.from === from && reply.say.startsWith(starts), `${question} ${JSON.stringify(reply).slice(0, 300)}`);
    }
  }
});

test('words of my own in the question, or a year that is over, are not about the year ahead', async () => {
  for (const question of ['What are my goals for 2027?', 'What did Leo predict?', 'What did I write about the future?', 'Predict the weather', 'Guess what', 'My 2026', 'What was my 2026 like?', 'Tell me about 2019', 'What should I do in 2027?']) {
    const reply = await ask(question);
    assert.ok(!(reply.kind === 'answer' && (reply.open === 'ahead' || reply.from === 'guess')), question);
  }
  // "my 2027" in its own summer is what it was so far, and what is still to come in it is asked for with a word about it
  const summer = asker({}, [], undefined, '2027-08-01');
  assert.ok(!('open' in (await summer('My 2027'))));
  const rest = await summer("What's still coming in 2027?");
  assert.ok(rest.kind === 'answer' && rest.say === "On September 22 it's 2,000 days since I moved in with Leo. On October 6 it's two years since I started a pottery class.", JSON.stringify(rest));
  const over = await asker({}, [], undefined, '2027-12-20')("What's coming in 2027?");
  assert.ok(over.kind === 'answer' && over.say.startsWith('No more dates in 2027. The next ones are in 2028. '), JSON.stringify(over));
});

test('one guess at a time, another each time I ask, and what to ask next', async () => {
  const told: Told = { from: 0, lines: new Set() };
  const one = asker({}, [], told);
  const heard: string[] = [];
  for (let i = 0; i < 5; i++) {
    const reply = await one(i % 2 ? 'Predict something about me' : 'Make a prediction');
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && /^right /.test(reply.fair ?? ''));
    heard.push(reply.say);
  }
  assert.equal(new Set(heard).size, 5, heard.join(' | '));
  assert.ok(!heard.some((line) => line.includes('%')), heard.join(' | '));
  assert.ok(heard.includes("In January 2027 I'll probably write fewer messages than in January 2026, when it was 37."));
  // with every one of them told, it begins again, and what I may have forgotten is not told as heard
  for (let i = 0; i < 60; i++) assert.ok('say' in (await one('Tell my fortune')));
  assert.ok([...told.lines].every((line) => line.startsWith('ahead ')));
  const quiet = await asker({ 'person:Nina Vogel:gone': 'yes' }, [], { from: 0, lines: new Set() })('Predict something else');
  assert.ok(quiet.kind === 'answer' && !quiet.say.includes('Nina'));
  assert.ok(asksOneGuess('Predict something about me', '2026-12-23') && asksOneGuess('Предскажи что-нибудь', '2026-12-23') && asksOneGuess('Another prediction', '2026-12-23'));
  assert.ok(!asksOneGuess('Predict my 2027', '2026-12-23') && !asksOneGuess('Tell me something I forgot', '2026-12-23'));
  const ahead = coming();
  assert.deepEqual(afterGuess('Make a prediction', ahead, '2026-12-23', ['Make a prediction']), ['Make a prediction', "What's coming in 2027?"]);
  assert.deepEqual(afterGuess('How many photos will I take?', ahead, '2026-12-23', ['How many photos will I take?']), ["What's coming in 2027?", 'What was my most unusual month?']);
  // what was asked before isn't offered again
  assert.deepEqual(afterGuess('Predict my 2027', ahead, '2026-12-23', ["What's coming in 2027?", 'Predict my 2027']), ['What was my most unusual month?', 'Whose birthday is next?']);
  assert.deepEqual(afterGuess('Предскажи мой 2027', ahead, '2026-12-23', ['Предскажи мой 2027']), ['Что впереди в 2027 году?', 'Какой месяц был самым необычным?']);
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

test('with photos and steps alone, a guess about the year says that first', async () => {
  const { files: only, life: new_ } = photosAndSteps('2027-01-10', 40);
  const at = lifeToAsk({ life: new_, files: only, notes: [], mine: {}, today: '2027-01-10', name: null, records: records(only, new_, []), pairs: [], guessFrom: '2027-01-10' });
  for (const question of ['Predict my 2027', 'Predict my year']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'answer' && /^I'll take at least \d+ photos in 2027\./.test(reply.say) && !/steps a day/.test(reply.say), JSON.stringify(reply));
  }
});

test('on March 1 the guess about February is known, even with no photo from March yet', () => {
  const { files: only, life: new_ } = photosAndSteps('2027-03-01', 40);
  const taken = new_.months.get('2027-02')!.photos;
  const guess = (n: number) => ({ kind: 'least', what: 'photos', at: '2027-02', n, score: { right: 9, of: 10 } }) as const;
  assert.equal(outcome(guess(taken), new_, only, '2027-03-01').was, true);
  assert.equal(outcome(guess(taken + 1), new_, only, '2027-03-01').was, false);
  assert.equal(outcome(guess(taken), new_, only, '2027-02-28').was, null); // February isn't over
  // a file from a computer may have been made in the middle of February
  const file = { ...new_, months: new Map([...new_.months].map(([month, view]) => [month, { ...view, photoIds: [] }])) };
  assert.equal(outcome(guess(taken), file, only, '2027-03-01').was, null);
});

test('asked about another month or a day than the guess is about, it says so first', async () => {
  const say = async (question: string, today: string) => {
    const reply = await asker({}, [], undefined, today)(question);
    return reply.kind === 'answer' ? reply.say : `${reply.kind}`;
  };
  // steps come from Health: they are never guessed, and what they were is counted
  assert.equal(await say('How much will I walk in February?', '2027-01-05'), "I can't know that yet. In February 2026 I walked 6,805 steps a day.");
  assert.equal(await say('How many photos will I take in February?', '2027-01-05'), "I have no guess for February 2027. I'll take at least 35 photos in 2027.");
  assert.equal(await say('How many steps will I walk in 2027?', '2026-12-24'), "I can't know that yet. In the last 12 months I walked 6,587 steps a day.");
  assert.equal(await say('How many photos will I take tomorrow?', '2026-12-24'), "I have no guess for tomorrow. I'll take at least 35 photos in 2027.");
  assert.equal(await say('How many photos will I take in 2027?', '2026-12-24'), "I'll take at least 35 photos in 2027.");
});

test('every question the app offers has an answer, whatever the day', async () => {
  const life = buildLife(photos, [], [], towns, files);
  for (const today of ['2026-12-24', '2026-12-31', '2027-01-01', '2027-02-28', '2027-03-01', '2027-06-30', '2027-07-01']) {
    const at = lifeToAsk({ life, files, notes: [], mine: {}, today, name: 'Irene Brooks', records: records(files, life, []), pairs: said });
    const offered = [...futureQuestions(coming(today)), ...futureQuestions(coming(today), true)];
    assert.ok(offered.length >= 4, today);
    for (const question of offered) {
      const { reply } = await firstAnswer(question, at);
      assert.ok(reply.kind === 'answer' && reply.from !== 'guess', `${today} ${question} ${JSON.stringify(reply).slice(0, 200)}`);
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
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && /2027|in the next twelve months/.test(reply.say), `${question} ${JSON.stringify(reply)}`);
  }
  const leo = await january('Will Leo and I still be friends next year?');
  assert.ok(leo.kind === 'answer' && leo.say.startsWith("I can't know that yet. We wrote in "), JSON.stringify(leo));
  const far = await ask('Will Leo and I still be friends in 2035?');
  assert.ok(far.kind === 'answer' && far.say === "I can't know that yet. We wrote in every one of the last 12 months, and of the 12 before.");
  const all = await ask('Who will I still be writing to in 2035?');
  assert.ok(all.kind === 'answer' && all.say === "I can't know that yet. In November 2026 I wrote most with Grandpa and Anna.");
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
  for (const question of ['Predict my 2027', 'Predict something about me', 'Who will I still be writing to in 2027?', 'Who am I losing touch with?', 'Предскажи мой 2027']) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'unknown' && reply.more && /three to four years of chats|три-четыре года/.test(reply.why), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  // no date either: it says so, with a way to add more and to write a plan down
  const empty = buildLife([], [], [], towns, none);
  const nothing = lifeToAsk({ life: empty, files: none, notes: [], mine: {}, today: '2026-12-24', name: null, records: [], pairs: [] });
  for (const [question, why] of [['What will my 2027 be like?', 'No date for 2027 is here yet: no birthday, no anniversary and no plan.'], ["What's next?", 'No date is here yet: no birthday, no anniversary and no plan.'], ['Каким будет мой 2027?', 'Дат на 2027 год здесь пока нет: ни дней рождения, ни годовщин, ни планов.']] as const) {
    const { reply } = await firstAnswer(question, nothing);
    assert.ok(reply.kind === 'unknown' && reply.more && reply.plan && reply.why === why, `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // all of the photos and nothing else: one guess, and what would tell more
  const whole = buildLife(photos, [], [], towns, none);
  const pictures = lifeToAsk({ life: whole, files: none, notes: [], mine: {}, today: '2026-12-24', name: 'Irene Brooks', records: records(none, whole, []), pairs: [] });
  const { reply } = await firstAnswer('Predict my 2027', pictures);
  assert.ok(reply.kind === 'answer' && /The rest is a guess\. I'll take at least \d+ photos in 2027\. Chats and steps would tell more\.$/.test(reply.say), JSON.stringify(reply).slice(0, 200));
});

test('no answer puts a number on whether someone stays', async () => {
  for (const question of ['Will Leo and I still be writing?', 'What are the odds that Leo and I will still be friends?', 'How likely is it that Nina and I still write in a year?', 'Predict if Nina and I will still be writing', 'Who will I still be writing to?', 'What are the chances that Mom still writes to me?', 'Мы с Лео будем ещё переписываться?', 'Какой шанс, что мы с Ниной ещё будем общаться?', 'С кем я буду переписываться в 2027?']) {
    const reply = await ask(question);
    const said = JSON.stringify(reply);
    assert.ok(!/\d%|chance that|times in 10/.test(said), `${question} ${said.slice(0, 300)}`);
    assert.ok(reply.kind === 'answer' && /^(?:I can't know that yet\.|Этого пока никто не знает\.) \S/.test(reply.say), `${question} ${said.slice(0, 300)}`);
  }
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
    assert.ok(reply.kind === 'answer' && reply.say.startsWith("On March 14 it's ten years since I met Leo. If everything stays as it is now, in 2031"), `${question} ${JSON.stringify(reply)}`);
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
  assert.ok(books.kind === 'unknown' && books.why === "I can't know that yet.");
});

const JANUARY = "I haven't written anything down for January 2027. I took no trip in the 8 Januarys here; home was Berlin. I wrote most with Anna, Leo and Mom.";
const JANUARY_GUESSED = "In January, Anna will probably be first or second among the people I write with. I'll write at least 25 messages.";

test('what a month will be like, next month or any other', async () => {
  // with no date and no plan in it, what my Januaries were like, and a way to write a plan down
  for (const question of ['What will January be like?', 'What will next month be like?', 'How will January go?', 'What does next month look like?', "What's January going to be like?", 'What can I expect in January?', 'What about next month?', 'What will happen next month?', 'What will January 2027 be like?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'counted' && reply.say === JANUARY && reply.plan === '2027-01', `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // the dates in it are certain, so they are the answer
  for (const [question, say] of [
    ['What will May bring?', "Mom's birthday is on May 9. On May 14 it's one year since Kraków."],
    ['What does March look like?', "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo."],
    ["What's coming in March?", "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo."],
    ['Каким будет март?', '9 марта будет 3 года: «Adopted Pixel the cat». 13 марта день рождения: Anna. 14 марта будет 6 лет: «Met Leo».'],
    ['Что будет в мае?', '9 мая день рождения: мама. 14 мая будет 1 год поездке: Краков.'],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && reply.say === say && !!reply.plan, `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  for (const question of ['Каким будет январь?', 'Каким будет следующий месяц?', 'Чего ждать от января?', 'Что будет в январе?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say === 'На январь 2027 пока ничего не записано. В январе за 8 лет ни одной поездки, дом: Берлин. Больше всего переписки с Anna, Leo и мамой.', `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // a guess about a month comes only when I ask for one
  for (const [question, say] of [
    ['Predict my January', JANUARY_GUESSED], ["What's your guess about January?", JANUARY_GUESSED],
    ['Предскажи мой январь', 'В январе 2027 среди двух людей, с кем я пишу больше всего, скорее всего, будет Anna Berg. Ещё не меньше 25 сообщений.'],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say === say && !!reply.fair && !reply.open, `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  const dated = await ask('Predict my March');
  assert.ok(dated.kind === 'answer' && dated.from === 'guess' && dated.say.startsWith("On March 9 it's three years since I adopted Pixel the cat. ") && dated.say.includes('In March, Anna will probably'), JSON.stringify(dated).slice(0, 300));
  // who, and more or fewer, in the month I ask about
  const who = await ask('Who will I talk to most in March?');
  assert.ok(who.kind === 'answer' && who.say === 'In March, Anna will probably be first or second among the people I write with.');
  const more = await ask('Will I walk more in February?');
  assert.ok(more.kind === 'answer' && more.from === 'counted' && more.say === "I can't know that yet. In February 2026 I walked 6,805 steps a day.", JSON.stringify(more).slice(0, 200));
  // what I wrote down for it is the answer
  const notes: Note[] = [{ id: 'c', date: '2027-02-10', title: 'Pottery fair', note: '' }];
  const both = await asker({}, notes)('What will February be like?');
  assert.ok(both.kind === 'answer' && both.from === 'mine' && both.lines.map((e) => e.day).join() === '2027-02-10');
  // a week or a day is too short for a guess, and a month can be too far away for one
  for (const [question, time] of [['What will next week be like?', 'next week'], ['How will tomorrow go?', 'tomorrow'], ['Predict tomorrow', 'tomorrow, and I have no guess for it'], ['Predict January 2035', 'January 2035, and I have no guess for it']] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.why === `I haven't written anything down for ${time}.`, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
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

test('a season, the next few months and half a year are told by their dates, and a guess by their first month', async () => {
  const march = "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo.";
  for (const [question, say] of [
    ['What will this summer be like?', "On June 3 it's three years since I started at Lumen Studio. Grandpa turns 94 on June 18. On July 2 it's five years since Lisbon and Cascais."],
    ['What will the fall of 2027 be like?', "On September 22 it's 2,000 days since I moved in with Leo. On October 6 it's two years since I started a pottery class."],
    ['What will the next three months be like?', march], ['What do the next months look like?', march], ["What's coming in the next few months?", march],
    ['Что будет летом?', '3 июня будет 3 года с начала работы: Lumen Studio. 18 июня день рождения: дедушка, 94 года. 2 июля будет 5 лет поездке: Лиссабон и Кашкайш.'],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && reply.say === say, `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // nothing known in it: what my winters were like
  const winter = await ask('How will this winter go?');
  assert.ok(winter.kind === 'answer' && winter.say.startsWith("I haven't written anything down for winter 2026–2027. ") && winter.say.includes('winters here'), JSON.stringify(winter).slice(0, 300));
  for (const [question, month] of [['Predict my summer', 'June'], ['Predict the second half of 2027', 'July'], ['Predict the rest of the year', 'December']] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess' && reply.say.includes(`I guess a month at a time. In ${month}, Anna will probably be first or second`), `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  assert.deepEqual([soonAsked('this summer', '2026-12-24')?.from, soonAsked('this summer', '2027-07-10')?.from, soonAsked('next summer', '2027-07-10')?.from, soonAsked('this summer', '2027-07-10')?.month], ['2027-06-01', '2027-07-10', '2028-06-01', '2027-08']);
  assert.deepEqual([soonAsked('winter', '2026-12-24')?.en, soonAsked('winter', '2027-02-20')?.month, soonAsked('winter', '2027-03-01')?.from], ['winter 2026–2027', '2027-02', '2027-12-01']);
  const plan: Note[] = [{ id: 'a', date: '2027-07-12', title: 'Flight to Lisbon', note: '' }];
  const trip = await asker({}, plan)('Where will I go this summer?');
  assert.ok(trip.kind === 'answer' && trip.lines[0].day === '2027-07-12');
  const none = await asker({}, plan)('Where will I go in spring?');
  assert.ok(none.kind === 'answer' && none.say.startsWith('No trip is written down for spring 2027 yet.') && none.plan === '2027-03');
  // a season that is over is a question about my past
  for (const question of ['What was last summer like?', 'What happened in summer?', 'Where was I in the fall of 2024?']) assert.ok(!JSON.stringify(await ask(question)).includes('"from":"guess"'), question);
});

test('which dates are coming up: birthdays and anniversaries, which are no guess', async () => {
  for (const [question, say] of [
    ['What dates are coming up?', NEXT], ['Any important dates coming up?', NEXT], ['What are the important dates of 2027?', FOUR],
    ['Какие даты впереди?', '9 марта будет 3 года: «Adopted Pixel the cat». 13 марта день рождения: Anna. 14 марта будет 6 лет: «Met Leo». 1 апреля будет 5 лет: «Moved in with Leo». И ещё 8 дат.'],
    ['Which anniversaries are coming up?', "On March 9 it's three years since I adopted Pixel the cat. On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. On April 5 it's two years since Japan. And 5 more dates."],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && reply.open === 'ahead' && reply.say === say, `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // one of my own notes, and a month with more dates than fit in a few sentences: no more than two birthdays of them
  const wedding: Note[] = [{ id: 'w', date: '2019-03-20', title: 'Our wedding anniversary', note: '' }];
  const ours = await asker({}, wedding)('When is the next anniversary?');
  assert.ok(ours.kind === 'answer' && ours.say.includes('Our wedding anniversary is on March 20.'), JSON.stringify(ours).slice(0, 300));
  const many: Note[] = [...wedding, ...['Leo', 'Nina', 'Tom'].map((name, n) => ({ id: name, date: `2025-03-2${n + 2}`, title: `${name}’s birthday`, note: '' }))];
  const march = await asker({}, many)('What will March be like?');
  assert.ok(march.kind === 'answer' && march.say === "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo. Our wedding anniversary is on March 20. Leo's birthday is on March 22. And 2 more dates.", JSON.stringify(march).slice(0, 400));
  // no plan is written down, but these are good to know
  for (const [question, why] of [
    ['Any plans for March?', "I haven't written anything down for March 2027. On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo."], ['Any plans for this weekend?', "I haven't written anything down for this weekend."],
    ['What do I have coming up?', "I haven't written anything down for later. Mom's birthday is on May 9. Grandpa turns 94 on June 18. A note with a date still to come is a plan."],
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
    assert.ok(reply.kind === 'answer' && reply.from === 'counted' && reply.say.includes('In 3 of the last 5 years here I wrote with Leo that day'), JSON.stringify(reply)); // what is counted, not a guess
  }
  for (const question of ["Predict my New Year's Eve", "What's your guess about New Year's Eve?"]) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'answer' && reply.from === 'guess', JSON.stringify(reply));
    assert.match(reply.say, /^At least \d+ people will probably hear from me on New Year's Eve or January 1, and \w+ will probably be one of them\.$/);
    assert.match(reply.fair ?? '', /^right in \d of my last \d years$/);
  }
});

test('what is coming up, the odds with someone, and what is not guessed', async () => {
  for (const [question, say] of [["What's coming up?", NEXT], ['What will I do next?', MONTHS], ["What do you think I'll do next?", MONTHS], ['Will things stay the same?', MONTHS], ['Will my life change in 2027?', YEAR]] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say === say, `${question} ${JSON.stringify(reply).slice(0, 200)}`);
  }
  for (const question of ['What are the odds I still talk to Nina in a year?', 'What are my chances of staying in touch with Nina?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.say === "I can't know that yet. We wrote in 6 of the last 12 months. The year before it was 2.", question);
  }
  for (const question of ['What will I read next year?', 'What will I watch next?', 'What book will I read next?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.why === "I can't know that yet. What I know about the time ahead is its birthdays, anniversaries and my plans.", `${question} ${JSON.stringify(reply).slice(0, 200)}`);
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

test('from July on both years can be asked about, each by its own dates', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const at = lifeToAsk({ life, files, notes: [], mine: {}, today: '2027-08-10', name: 'Irene Brooks', records: records(files, life, []), pairs: said });
  const say = async (question: string) => {
    const { reply } = await firstAnswer(question, at);
    return reply.kind === 'answer' ? reply.say : JSON.stringify(reply);
  };
  assert.equal(await say('What will the rest of my 2027 be like?'), await say("What's left of 2027?"));
  assert.match(await say("What's left of 2027?"), /^On September 22 it's 2,000 days since I moved in with Leo\. On October 6 /);
  assert.match(await say('What will my 2028 be like?'), /^I already know \d+ dates in my 2028\. .*On March 14 it's seven years since I met Leo\. /);
  const next = await say('Who will I still be writing to next year?');
  assert.match(next, /^I can't know that yet\. In [A-Z][a-z]+ \d{4} I wrote most with /);
  assert.match(await say('What will my 2029 be like?'), /That is my life (?:today|as of \p{L}+ \d{4}), not a guess/u);
});

test('a guess says nothing of a month that is over', async () => {
  const life = buildLife(photos, [], [], towns, files);
  const some = async (today: string, question: string, times: number) => {
    const at = { ...lifeToAsk({ life, files, notes: [], mine: {}, today, name: 'Irene Brooks', records: records(files, life, []), pairs: said }), told: { from: 0, lines: new Set<string>() } };
    const all: string[] = [];
    for (let i = 0; i < times; i += 1) {
      const { reply } = await firstAnswer(question, at);
      all.push(reply.kind === 'answer' ? reply.say : JSON.stringify(reply).slice(0, 200));
    }
    return all;
  };
  const [march] = await some('2027-02-10', 'Predict next month', 1);
  assert.ok(march.includes('In March, Anna '), march);
  // "January 2026" is what a month is held against
  for (const line of await some('2027-02-10', 'Predict something about me', 9)) assert.ok(!/January(?! 2026)|New Year/.test(line), line);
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
  assert.ok(nothing.kind === 'unknown' && nothing.why === "I haven't written anything down for tomorrow." && nothing.plan === '2026-12-24');
  for (const [question, plan] of [['Any plans for January?', '2027-01'], ['Any plans for this weekend?', '2026-12-26'], ['What are my plans?', '2026-12-24'], ['Какие планы на завтра?', '2026-12-24']] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown' && reply.plan === plan, question);
  }
  const most = await ask('Who will I talk to most in 2027?');
  assert.ok(most.kind === 'answer' && /^In January, Anna will probably be first or second/.test(most.say));
});

test('where I will travel is what I wrote down, or how often I went before', async () => {
  const said = async (question: string, marks: Record<string, string> = {}) => {
    const reply = await asker(marks)(question);
    return reply.kind === 'answer' ? `${reply.from}: ${reply.say}` : reply.kind === 'unknown' ? reply.why : reply.kind;
  };
  assert.equal(await said('Where will I travel in 2027?'), 'trips: No trip is written down for 2027 yet. I took a trip in 6 of the last 8 years, the latest to Kraków in May 2026.');
  assert.equal(await said('Куда я поеду в 2027?'), 'trips: Поездка на 2027 год пока не записана. Из последних 8 лет поездки были в 6, последняя: Краков, май 2026.');
  // a trip in a time I handle with care isn't told
  assert.equal(await said('Where will I travel in 2027?', { 'care:2026-05': 'yes' }), 'trips: No trip is written down for 2027 yet. I took a trip in 5 of the last 8 years, the latest to Tokyo in April 2025.');
});

test('whether someone will write tomorrow is told by how often we write, never as a chance', async () => {
  const said = async (question: string) => {
    const reply = await ask(question);
    return reply.kind === 'answer' ? `${reply.from}: ${reply.say}` : JSON.stringify(reply);
  };
  assert.equal(await said('Will Anna write to me tomorrow?'), "counted: I can't know that yet. We wrote in every one of the last 12 months, and of the 12 before.");
  assert.equal(await said('Will Nina text me next week?'), "counted: I can't know that yet. We wrote in 6 of the last 12 months. The year before it was 2.");
  assert.equal(await said('Will Daniel write to me tomorrow?'), "counted: I can't know that yet. We last wrote in June 2024.");
  assert.equal(await said('Who will write to me first?'), "counted: I can't know that yet. In November 2026 I wrote most with Grandpa and Anna.");
  for (const question of ['Who will I lose touch with?', 'Who will I stop talking to?']) assert.equal(await said(question), await said('Who am I losing touch with?'), question);
  // asked for the odds too: how it went, and no number about someone (Dec 25, 2026)
  for (const question of ['Will Nina and I still be writing next year?', 'What are the odds that Nina and I will still be friends?']) assert.equal(await said(question), "counted: I can't know that yet. We wrote in 6 of the last 12 months. The year before it was 2.", question);
});

test("who will write to me on New Year's Eve is told by the years before", async () => {
  for (const question of ["Who will write to me on New Year's Eve?", 'Кто мне напишет на Новый год?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'counted' && /In 3 of the last 5 years here I wrote with Leo|За последние 5 лет/.test(reply.say), `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
});

test('how many, with how often such a guess was right', async () => {
  const photo = await ask('How many photos will I take in 2027?');
  assert.ok(photo.kind === 'answer' && /^I'll take at least \d+ photos in 2027\.$/.test(photo.say) && photo.fair?.startsWith('right '));
  for (const question of ['How many steps will I walk in January?', 'Predict my steps in January']) {
    const steps = await ask(question);
    assert.ok(steps.kind === 'answer' && steps.from === 'counted' && steps.say === "I can't know that yet. In January 2026 I walked 6,457 steps a day.", question);
  }
});

test('health, love and money are never guessed, and words about danger still come first', async () => {
  for (const question of ['Will I get sick?', 'Will I be happy next year?', 'Will I be rich?', 'Will I get married in 2027?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'unknown', question);
  }
  // afraid of forgetting: no guess, and what is kept here (dark.ts)
  const afraid = await ask("Will I have Alzheimer's in 2030?");
  assert.ok(afraid.kind === 'held' && /^What I've lived is kept here: /.test(afraid.past ?? ''), JSON.stringify(afraid).slice(0, 200));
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
    assert.ok(june.kind === 'answer' && june.say === "On June 3 it's three years since I started at Lumen Studio.", JSON.stringify(june).slice(0, 200));
    const spring = await asker({ [`person:Anna Berg:${mark}`]: 'yes' })('What will spring be like?');
    assert.ok(spring.kind === 'answer' && spring.say.includes("Mom's birthday is on May 9.") && !spring.say.includes('Anna'), JSON.stringify(spring).slice(0, 200));
    const year = await asker({ [`person:Anna Berg:${mark}`]: 'yes', [`person:Leo Hart:${mark}`]: 'yes' })("What's coming in 2027?");
    assert.ok(year.kind === 'answer' && !/Anna|Leo/.test(JSON.stringify(year)), JSON.stringify(year).slice(0, 300));
  }
  const gone = asker({ 'person:Nina Vogel:gone': 'yes' });
  const who = await gone('Who will I still be writing to next year?');
  assert.ok(who.kind === 'answer' && !who.say.includes('Nina'));
  // no chance and no "not yet" about them, only that our words are here, with their own (seethem.ts)
  const still = await gone('Will I still write to Nina next year?');
  assert.ok(still.kind === 'held' && still.past === 'What Nina and I wrote is still here.' && still.writeTo.length && !still.writeTo.includes('Nina Vogel'), JSON.stringify(still).slice(0, 300));
  assert.equal(((await gone('Мы с Ниной ещё будем переписываться?')) as { say: string }).say, 'Наша переписка с Nina Vogel остаётся здесь.');
});

test('who I will still write to is about everyone, whatever month I name', async () => {
  for (const question of ['Who will I still be writing to in December?', 'Who will I still be writing to in December 2027?', "Who'll I still be writing to?", 'Кому я ещё буду писать в декабре?', 'С кем я всё ещё буду общаться в декабре?']) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && /^(?:I can't know that yet\. In November 2026 I wrote most with|Этого пока никто не знает\. Больше всего сообщений в ноябре 2026: )/.test(reply.say), `${question} ${JSON.stringify(reply).slice(0, 200)}`);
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
  assert.ok(whole.kind === 'answer' && whole.say === "I can't know that yet. In November 2026 I wrote most with Grandpa and Anna.");
  for (const question of ["Who's the sixth?", 'Who’s the sixth?', 'Who is the 6th one?', "So who's the sixth person?"]) assert.deepEqual(await ask(question), whole, question);
  const russian = await ask('А кто шестой?');
  assert.ok(russian.kind === 'answer' && !russian.say.includes('%') && russian.say.startsWith('Этого пока никто не знает.'));
  for (const question of ["Who's the fifth?", 'Who is the first?', "Who's the 21st?", 'Who is the sixth sister?']) assert.equal((await ask(question)).kind, 'unknown', question);
});

test('when everybody stays it says all of them, not 5 of the 5', async () => {
  const all = asker({ 'person:Nina Vogel:gone': 'yes' });
  const reply = await all('Predict my 2027');
  assert.ok(reply.kind === 'answer' && reply.say.includes("In 2027 I'll probably still be writing to all 5 people I write with now."), JSON.stringify(reply));
  const russian = await all('Предскажи мой 2027');
  assert.ok(russian.kind === 'answer' && russian.say.includes('В 2027 году я, скорее всего, буду переписываться со всеми, с кем переписываюсь сейчас.'), JSON.stringify(russian));
});

test('who I am losing touch with is counted, never a chance, an introduction or a death', async () => {
  const said = async (question: string, marks: Record<string, string> = {}) => {
    const reply = await asker(marks)(question);
    return reply.kind === 'answer' ? `${reply.from}: ${reply.say}` : JSON.stringify(reply);
  };
  assert.equal(await said('Who am I losing touch with?'), 'counted: Maybe Daniel. We last wrote in June 2024.');
  assert.equal(await said('Am I losing touch with Daniel?'), 'counted: We last wrote in June 2024.');
  // seldom, and still more often than before: a chance of 44% called that losing touch
  assert.equal(await said('Am I losing touch with Nina?'), "counted: It doesn't look like it. We wrote in 6 of the last 12 months. The year before it was 2.");
  assert.equal(await said('Are Leo and I drifting apart?'), "counted: It doesn't look like it. We wrote in every one of the last 12 months, and of the 12 before.");
  assert.equal(await said('С кем я теряю связь?'), 'counted: Возможно: Daniel Ross. Последнее сообщение: июнь 2024.');
  assert.equal(await said('Теряю ли я связь с Ниной?'), 'counted: Не похоже. За последние 12 месяцев переписка была в 6, а за год до этого в 2.');
  // nobody who has died, whom I keep out of Today, or who is my ex
  const nobody = 'counted: Nobody, as far as I can see. I write with Anna, Leo and Grandpa at least as often as a year ago.';
  const marks: Record<string, string>[] = [{ 'person:Daniel Ross:gone': 'yes' }, { 'person:Daniel Ross:quiet': 'yes' }, { 'person:Daniel Ross:is': 'my ex' }];
  for (const mark of marks) assert.equal(await said('Who am I losing touch with?', mark), nobody, JSON.stringify(mark));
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
  const january = "I can't know how I'll feel. In my mood diary January was most often okay in 2024, most often bad in 2025 and most often good in 2026.";
  for (const question of ['Will January be hard for me?', 'What will my mood be in January?', 'How will I feel in January?', 'Will I be happy in January?', 'Will January be good?', 'Will next month be better?']) {
    const reply = await ask(question);
    assert.equal(text(reply), january, question);
    assert.deepEqual(reply.kind === 'answer' && reply.lines.map(({ day }) => day), ['2026-01', '2025-01', '2024-01'], question);
  }
  assert.equal(text(await ask('Какое у меня будет настроение в январе?')), 'Как мне будет, никто не знает. По дневнику настроения январь: чаще всего «так себе» в 2024, чаще всего «плохо» в 2025, чаще всего «хорошо» в 2026.');
  assert.equal(text(await ask('What month will be the hardest?')), "I can't know that. In my mood diary the lowest month was January in 2024, January in 2025 and November in 2026.");
  assert.equal(text(await ask('Which month of 2027 will be the best?')), "I can't know that. In my mood diary the best month was August in 2024, April in 2025 and May in 2026.");
  // being ill is no mood, and a year I handle with care isn't told
  assert.equal(text(await ask('Will I be sick in January?')), 'That hasn’t happened yet. Nothing here can tell.');
  assert.equal(text(await asker({ 'care:2025': 'yes' })('Will January be hard for me?')), "I can't know how I'll feel. In my mood diary January was most often okay in 2023, most often okay in 2024 and most often good in 2026.");
});

test('"Remind me to" offers a note for that day, and says that my phone can remind me', async () => {
  const flowers = await ask('Remind me to buy flowers for Mom on January 5');
  assert.ok(flowers.kind === 'answer' && flowers.plan === '2027-01-05' && flowers.planned === 'Buy flowers for Mom', JSON.stringify(flowers));
  assert.equal(flowers.say, "I can write it down for Jan 5, 2027. Under it I choose when my phone reminds me, and it will be on Today when that day is near.");
  const call = await ask('Can you remind me to call Leo tomorrow?');
  assert.ok(call.kind === 'answer' && call.plan === '2026-12-24' && call.planned === 'Call Leo' && call.say === 'I can write it down for tomorrow. Under it I choose when my phone reminds me, and it will be on Today.', JSON.stringify(call));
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

test('what is offered about the time ahead is known for certain, another each time I open the app', async () => {
  const ahead = coming();
  assert.deepEqual(futureQuestions(ahead), ["What's coming in 2027?", 'What was my most unusual month?', 'Whose birthday is next?']);
  assert.deepEqual(futureQuestions(coming('2026-12-23', [{ id: 'p', date: '2027-02-10', title: 'Pottery fair', note: '' }])).at(-1), 'What are my plans for 2027?');
  assert.equal(futureQuestion(ahead), "What's coming in 2027?");
  assert.notEqual(futureQuestion(ahead, 1), futureQuestion(ahead, 0));
  for (const question of [...futureQuestions(ahead), ...futureQuestions(ahead, true)]) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from !== 'guess', question);
  }
  assert.equal(futureQuestion({ year: '2027', dates: [], unusual: false }), null);
  // in October the year is still this one
  assert.equal(coming('2026-10-30').year, '2026');
});

test('how old someone is, was or will be, from the day they were born', async () => {
  for (const [question, say] of [
    ['How old is Grandpa?', 'Grandpa is 93, and turns 94 on June 18, 2027. From a note of mine, Jun 18, 2023.'], ['How old will Grandpa be?', 'Grandpa turns 94 on June 18, 2027. From a note of mine, Jun 18, 2023.'],
    ['How old was my grandpa in 2025?', 'Grandpa turned 92 on June 18, 2025. From a note of mine, Jun 18, 2023.'], ['When will Grandpa turn 100?', 'Grandpa turns 100 on June 18, 2033. From a note of mine, Jun 18, 2023.'],
    ['Will Grandpa turn 94 next year?', 'Grandpa turns 94 on June 18, 2027. From a note of mine, Jun 18, 2023.'], ['Сколько лет дедушке?', 'Дедушка: сейчас 93 года, 18 июня 2027 исполнится 94 года.'], ['Когда дедушке будет 95?', 'Дедушка: 18 июня 2028 исполнится 95 лет.'],
  ] as const) {
    const reply = await ask(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'data' && reply.say === say, `${question} ${JSON.stringify(reply).slice(0, 300)}`);
  }
  // no year for Anna, me, a thing, or a time it can't count to; and nothing is counted on for someone who has died
  for (const question of ['How old is Anna?', 'How old will I be in 2030?', 'How old is Pixel?', 'How old was Grandpa when I met Leo?']) assert.equal((await ask(question)).kind, 'unknown', question);
  const gone = await asker({ 'person:Grandpa:gone': 'yes' })('How old is Grandpa?');
  assert.ok(!/93|94/.test(JSON.stringify(gone).slice(0, 200)), JSON.stringify(gone).slice(0, 200));
});

test('more steps today than yesterday: what is counted so far, and no guess', async () => {
  const { files: only, life: new_ } = photosAndSteps('2027-01-10', 4);
  const at = lifeToAsk({ life: new_, files: only, notes: [], mine: {}, today: '2027-01-09', name: null, records: records(only, new_, []), pairs: [] });
  for (const [question, say] of [
    ['Will I walk more today than yesterday?', /^Yesterday I walked [\d,]+ steps\. Today it's [\d,]+ so far\.$/], ['Will I walk more this week?', /^Last week I walked [\d,]+ steps a day\. This week it's [\d,]+ a day so far\.$/],
    ['Пройду ли я сегодня больше, чем вчера?', /^Вчера было \d+[\s\u00a0]\d+ шагов\. Сегодня пока \d+[\s\u00a0]\d+\.$/],
  ] as const) {
    const { reply } = await firstAnswer(question, at);
    assert.ok(reply.kind === 'answer' && reply.from === 'counted' && say.test(reply.say), `${question} ${JSON.stringify(reply)}`);
  }
  const none = await ask('Will I walk more today than yesterday?');
  assert.ok(none.kind === 'unknown' && none.why === 'There are no steps here from yesterday, so there is nothing to compare.');
});

test('where I live is told as of the month my data ends in, in both languages', async () => {
  await each(irene({}, '2027-01-05'), [
    ['Where will I live in 2027?', "If everything stays as it is now, in 2027 I'd live in Berlin and work at Lumen Studio, and Anna and I would have written for 8 years. That is my life as of November 2026, not a guess."],
    ['Где я буду жить в 2027?', 'Если всё останется как сейчас, в 2027 году: дом: Берлин, работа: Lumen Studio, Anna Berg и я на связи 8 лет. Это моя жизнь на ноябрь 2026 года, а не догадка.'],
    ['Расскажи обо мне', 'Меня зовут Irene Brooks. Дом (ноябрь 2026): Берлин. Близкие: Anna, Leo и дедушка. Работа по LinkedIn (ноябрь 2026): Lumen Studio, senior designer.'],
  ]);
});
