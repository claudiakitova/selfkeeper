// What Ask says first (src/core/lead.ts), on Irene's made-up life: one short answer in plain words from the best kind of
// evidence, at most three lines, "I don't know yet" below the floor, a feeling held, a person in their own words, my
// words found in either language. Phone-only: the computer's Ask has no first answer of this kind (its sentences are
// tests/answers.test.ts, the same as answers.py).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, NO_MARKS, records, type Entry, type Marks } from '../src/core/ask.ts';
import { clip, isFeeling, lead, phrase, plain, SHORT, writeTo, type LeadLife, type Reply } from '../src/core/lead.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { marksOf, ownRecords, withOwn } from '../src/core/mywords.ts';
import { askLife, landing, questionById } from '../src/core/questions.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('./fixtures/irene-2025.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const today = '2026-12-21';
const replies = pairs(files);
const asks = askLife(life);
const firsts = new Map(life.people.map((person) => [person.name, person.first]));

/** Irene's life with what she typed and the notes she kept, as Ask reads it. */
function lifeWith(mine: Mine = {}, notes: Note[] = []): LeadLife {
  const own = ownRecords(mine, asks, (name) => firsts.get(name), today);
  return { found: withOwn(records(files, life, notes), own), mine, today, people: life.people, pairs: replies };
}

async function first(question: string, at: LeadLife = lifeWith(), marks: Marks = marksOf(at.mine)): Promise<Reply> {
  return lead(await answer(at.found, question, undefined, Infinity, 30, today, marks), question, at, marks);
}
function say(reply: Reply): string {
  if (reply.kind === 'answer') return reply.say;
  if (reply.kind === 'unknown') return `I don't know yet. ${reply.why}`;
  if (reply.kind === 'held') return `held: ${reply.quote?.said ?? reply.note ?? ''}`;
  return 'written';
}
const words = (text: string) => text.split(/\s+/).length;

// ---------- 1. like a person ----------

test('the first answer is short, plain and from the best kind of evidence, with at most three lines', async () => {
  const leave = await first('why did I leave Studio Kran');
  assert.ok(leave.kind === 'answer');
  assert.match(leave.say, /^On May 27, 2024 I wrote: Last week at the studio\. I want to lead projects of my own/);
  assert.equal(leave.from, 'diary');
  assert.ok(leave.lines.some((entry) => entry.text === 'Left Studio Kran'));
  for (const question of ['when was I happiest', 'who do i text the most', 'am I sleeping enough', 'where did I go in 2023', 'when did I meet Leo',
    'how many trips did I take', 'which year did I take the most photos', 'what did I do in Japan']) {
    const reply = await first(question);
    assert.ok(reply.kind === 'answer', question);
    assert.ok(words(reply.say) <= SHORT + 3, `${question}: ${reply.say}`);
    assert.ok(reply.lines.length <= 3, question);
    // a count of messages and a mood row never lead
    assert.doesNotMatch(reply.say, /first message .* last message|Mood mostly/u, question);
  }
  const happiest = await first('when was I happiest');
  assert.ok(happiest.kind === 'answer' && happiest.from === 'counted');
  assert.equal(happiest.say, 'My best months were May 2023, Jun 2023 and Apr 2025, and my lowest were Dec 2023, Jan 2025 and Nov 2023.');
  assert.match(happiest.full ?? '', /^From January 2023 to August 2025 I marked my mood on 448 days/);
});

test('the mood app\'s words are said plainly, and a person\'s row is a count, not a record', async () => {
  const happiest = await first('when was I happiest');
  assert.ok(happiest.kind === 'answer');
  const shown = [happiest.say, happiest.full ?? '', ...happiest.lines.map((entry) => entry.text), ...happiest.rest.map((entry) => entry.text)].join(' ');
  assert.doesNotMatch(shown, /\brad\b|\bmeh\b/u);
  assert.equal(plain({ day: '2023-05', kind: 'mood', text: 'Mood mostly rad (14 days)' }).text, 'Mostly very good, 14 days marked');
  assert.equal(plain({ day: '2023-05', kind: 'mood', text: 'Mood mostly meh (14 days)' }).text, 'Mostly okay, 14 days marked');
  assert.equal(plain({ day: '2023-05', kind: 'mood', text: 'Mood mostly meh (14 days)' }, true).text, 'В основном «так себе», отмечено дней: 14');
  assert.equal(
    plain({ day: '2020-03-01', kind: 'person', text: 'Grandpa: first message Mar 1, 2020, last message Aug 28, 2025, 821 messages' }).text,
    'Grandpa: 821 messages, Mar 2020 to Aug 2025',
  );
});

test('a line is said as a sentence of mine, cut when long', () => {
  assert.equal(phrase({ day: '2021-03-14', kind: 'my note', text: 'Met Leo: At Anna\'s birthday party.' }), 'On Mar 14, 2021 I wrote: Met Leo: At Anna\'s birthday party.');
  assert.equal(phrase({ day: '2025-04-05', kind: 'calendar', text: 'Flight to Tokyo' }), 'On Apr 5, 2025, my calendar says: Flight to Tokyo');
  assert.equal(phrase({ day: '2025-04-05', kind: 'trip', text: 'Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025, 14 days, 26 photos: Two weeks in Japan' }), 'Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025: Two weeks in Japan');
  assert.equal(
    phrase({ day: '2021-02-24', kind: 'chat', text: 'Mom: “Call me when you can” Me: “tonight after work, I promise”' }),
    'On Feb 24, 2021 Mom wrote: “Call me when you can” I answered: “tonight after work, I promise”',
  );
  assert.equal(clip('one two three four', 3), 'one two three…');
});

// ---------- 2. I don't know yet, and ask back ----------

test('the testers\' confident wrong tops: answered when the data has it, "I don\'t know yet" when it doesn\'t', async () => {
  const expected: [string, string][] = [
    ['when did I last see Leo', 'I live with Leo Hart: we moved in together on Apr 1, 2022.'],
    ['when did I last see grandpa', "My data doesn't say when I last saw Grandpa. We last wrote on Aug 28, 2025."],
    ['who is my best friend', "I haven't said who my best friend is. I wrote most with Anna Berg: 1,240 messages."],
    ['which month did I take the most photos', 'I took the most photos in April 2025: 27.'],
    ['where did I work', 'LinkedIn says I work at Lumen Studio as Senior Designer, since Jun 2024. Before that: Studio Kran and Corner Books.'],
    ['what was my best month', 'My best month was May 2023. Next come Jun 2023 and Apr 2025.'],
    ['how many people are in my life', 'I wrote with 6 people in my chats. The most were Anna Berg (1,240 messages), Leo Hart (1,122) and Grandpa (821).'],
    ['why did I feel so bad in november', 'My lowest November was November 2023: as often okay as bad.'],
    ['what did I do on this day', 'On this day in 2022 I wrote to Anna Berg: “yes, but I\'m only halfway through the book”'],
    ['where was I born', "I don't know yet. My data doesn't say where I was born."],
    ['where did I grow up', "I don't know yet. My data doesn't say where I grew up."],
    ['what is my mom\'s name', "I don't know yet. My data doesn't say who my parents are."],
    ['did I ever go to Paris', "I don't know yet. Nothing here says so."],
  ];
  for (const [question, answer_] of expected) assert.equal(say(await first(question)), answer_, question);
  const born = await first('where was I born');
  assert.ok(born.kind === 'unknown' && born.tell === 'born' && born.rest.length === 0);
});

test('how something changed, two times in one question, and a stretch of days, said short', async () => {
  const said: [string, string][] = [
    ['How has my sleep changed?', 'In my latest 3 months with a sleep record, Apr 2025 to Jun 2025, I slept 7 h 16 min a night on average. That is about the same as before.'],
    ['Как изменился мой сон?', 'За последние 3 месяца с записями сна, апрель 2025 – июнь 2025, сон в среднем 7 ч 16 мин за ночь. Это примерно столько же, сколько раньше.'],
    ['Did I sleep better in 2024 or 2025?', 'I slept more in 2025: 7 h 19 min a night on average, against 7 h 7 min in 2024.'],
    ['How many books did I read from 2022 to 2024?', 'I read 2 books from 2022 to 2024: Pachinko by Min Jin Lee and Tomorrow and Tomorrow and Tomorrow by Gabrielle Zevin.'],
    ['What did I do from April 10 to 15, 2025?', 'Trip to Tokyo, Kyoto (Japan), Apr 5–18, 2025: Two weeks in Japan'],
  ];
  for (const [question, sentence] of said) assert.equal(say(await first(question)), sentence, question);
  // a reason is in my own words from before the new job, not in a line with the word "change"
  assert.match(say(await first('Why did I change jobs?')), /^On May 27, 2024 I wrote: Last week at the studio\. I want to lead projects of my own/);
  for (const question of ['Why did I leave my job?', 'Why did I quit my job?']) assert.match(say(await first(question)), /^On May 27, 2024 I wrote: Last week at the studio\. I want to lead projects of my own/, question);
  assert.match(say(await first('Почему я уволилась?')), /^27 мая 2024, мои слова: «Last week at the studio\./);
  // both years in full, not the first sentence alone
  assert.match(say(await first('How did I sleep in 2024 and 2025?')), /^In 2024 I slept .* In 2025 I slept /);
});

test('below the floor Ask says it doesn\'t know instead of showing what ranked first', async () => {
  // a made-up life with one line that only shares a common word with the question
  const at: LeadLife = { found: [{ day: '2024-01-02', kind: 'trip', text: 'Trip to Rome (Italy), Jan 2–5, 2024, 4 days, 3 photos' }], mine: {}, today, people: [], pairs: [] };
  const reply = await first('what did the doctor tell me about my knee', at, NO_MARKS);
  assert.equal(reply.kind, 'unknown');
});

test('an answer typed into the field is kept where the question card keeps it, and answers next time in both languages', async () => {
  const question = questionById('born', asks, {});
  assert.ok(question);
  const land = landing(question, 'Brno', '1990', asks, {}, today);
  let mine: Mine = {};
  for (const [key, value] of land.keep) mine = withMine(mine, key, value);
  assert.equal(mine[mineKey.answer('born')], 'Brno, 1990');
  const notes = land.note ? [{ id: 'n', ...land.note }] : [];
  const at = lifeWith(mine, notes);
  assert.equal(say(await first('where was I born', at)), 'I was born in Brno in 1990.');
  assert.equal(say(await first('где я родилась', at)), 'Место рождения: Brno, 1990.');
  // with no year the answer stays mine, as "my answer"
  const grew = questionById('grew-up', asks, {});
  assert.ok(grew);
  let mine2: Mine = {};
  for (const [key, value] of landing(grew, 'Brno', '', asks, {}, today).keep) mine2 = withMine(mine2, key, value);
  assert.equal(say(await first('where did I grow up', lifeWith(mine2))), 'I grew up in Brno.');
});

// ---------- 3. a feeling is held ----------

test('a feeling or one tired word is held: a kind line and the people I could write to, no numbers', async () => {
  for (const question of ['sad', 'so tired', 'lonely', 'I feel lonely', 'мне грустно', 'устала']) {
    assert.ok(isFeeling(question), question);
    const reply = await first(question);
    assert.ok(reply.kind === 'held', question);
    assert.ok(reply.quote && !/\d{2,}/.test(reply.quote.said), question);
    assert.ok(reply.writeTo.length > 0 && reply.writeTo.length <= 3, question);
  }
  for (const question of ['why was I sad in 2023', 'when was I happiest', 'how tired was I in May 2024']) assert.ok(!isFeeling(question), question);
  // a note I wrote myself for a day like this comes first
  const noted = await first('sad', lifeWith(withMine({}, mineKey.self('1'), 'Go for a walk by the canal. It always helps.')));
  assert.ok(noted.kind === 'held' && noted.note === 'Go for a walk by the canal. It always helps.');
});

test('who I could write to never names someone who has died or that I keep out of Today', async () => {
  const mine = withMine(withMine({}, mineKey.personGone('Grandpa'), 'March 2026'), mineKey.personQuiet('Anna Berg'), 'yes');
  const at = lifeWith(mine);
  const marks = marksOf(mine);
  const names = writeTo(at, marks);
  assert.ok(names.length && !names.includes('Grandpa') && !names.includes('Anna Berg'));
  const held = await first('so tired', at);
  assert.ok(held.kind === 'held' && held.quote?.who !== 'Grandpa' && held.quote?.who !== 'Anna Berg');
  assert.ok(!held.writeTo.includes('Grandpa') && !held.writeTo.includes('Anna Berg'));
  const call = await first('who should I call', at);
  assert.ok(call.kind === 'held' && call.open && !call.writeTo.includes('Grandpa'));
  // the ones Me calls my people stand first, also when somebody else wrote a day later
  const [closest] = writeTo(lifeWith({}), NO_MARKS);
  const later = lifeWith({});
  const people = later.people.map((person) => (person.name === closest ? { ...person, last: '2026-10-01' } : person));
  assert.equal(writeTo({ ...later, people }, NO_MARKS)[0], closest);
  // and whom I chose stands before them
  assert.equal(writeTo(lifeWith(withMine({}, mineKey.personClose('Sofia Lind'), 'yes')), NO_MARKS)[0], 'Sofia Lind');
});

test('a name alone is held with that person\'s newest kind words', async () => {
  for (const question of ['grandpa', 'дедушка']) {
    const reply = await first(question);
    assert.ok(reply.kind === 'held', question);
    assert.deepEqual(reply.quote, { who: 'Grandpa', said: 'Love you, sweetheart', day: '2025-08-16', replied: '2025-08-17' }); // I answered the next day
  }
});

// ---------- 4. a person ----------

test('who someone is: in my words when I said it, else our chat in a sentence with what I wrote about them, and a field to say it', async () => {
  const before = await first('who is Leo');
  assert.ok(before.kind === 'answer' && before.tell === 'person:Leo Hart' && before.from === 'counted');
  assert.match(before.say, /^Leo and I have written [\d,]+ messages here since \p{L}+ \d{4}, the last on \p{L}+ \d+, \d{4}\./u);
  assert.ok(before.lines[0].text.startsWith('Moved in with Leo')); // my own words first, then theirs
  assert.ok(before.lines.some((entry) => entry.text === 'Leo Hart: “I miss you”'));
  const said_ = await first('who is Leo', lifeWith(withMine({}, mineKey.personIs('Leo Hart'), 'my partner')));
  assert.ok(said_.kind === 'answer' && !said_.tell);
  assert.match(said_.say, /^Leo Hart is my partner\. We have written [\d,]+ messages here since /u);
  assert.equal(said_.from, 'mine');
  const gone = await first('who was Grandpa', lifeWith(withMine(withMine({}, mineKey.personIs('Grandpa'), "my mother's father"), mineKey.personGone('Grandpa'), 'March 2026')));
  assert.ok(gone.kind === 'answer');
  // nothing of a last message, and no birthday, for someone who has died
  assert.match(gone.say, /^Grandpa was my mother's father\. Grandpa passed away in March 2026\. We wrote [\d,]+ messages here, the first in \p{L}+ \d{4}\.(?: The most were in \d{4}\.)?$/u);
  assert.match(say(await first('кто такая Анна')), /^Мы с Anna написали друг другу [\d\s]+ сообщени[еяй]+ с \p{L}+ \d{4}, последнее /u);
  // a year I handle with care isn't named
  const most = async (mine = {}) => say(await first('who is Leo', lifeWith(mine)));
  const year = /The most were in (\d{4})/u.exec(await most())?.[1];
  if (year) assert.doesNotMatch(await most(withMine({}, mineKey.care(year), 'yes')), /The most were/u);
});

test('what someone wrote me is answered in their words, with dates, newest first', async () => {
  for (const question of ['what did grandpa write to me', 'что писал дедушка', 'what did Grandpa say about me']) {
    const reply = await first(question);
    assert.ok(reply.kind === 'answer' && reply.from === 'chats', question);
    assert.match(reply.say, /Love you, sweetheart/, question);
    assert.ok(reply.lines.every((entry: Entry) => entry.kind === 'their words' && entry.text.startsWith('Grandpa: “')), question);
    assert.ok(reply.lines.every((entry, i) => i === 0 || entry.day <= reply.lines[i - 1].day), question);
  }
});

test('what we talked about is quoted: the lines that say the most, theirs or mine, from that time and never from one in care', async () => {
  const at = { ...lifeWith(), toThem: () => [
    { person: 'Leo Hart', said: 'ok', reply: '', day: '2022-03-20', wrote: '2022-03-20' },
    { person: 'Leo Hart', said: 'Bring the blue lamp from the old kitchen, it will look good near the park window', reply: '', day: '2022-03-23', wrote: '2022-03-23' },
    { person: 'Leo Hart', said: 'The landlord finally fixed the heating in the flat this morning', reply: '', day: '2023-01-10', wrote: '2023-01-10' },
  ] };
  for (const question of ['What did Leo and I talk about in 2022?', 'What did I talk about with Leo in 2022?', 'О чём мы с Лео говорили в 2022?']) {
    const reply = await first(question, at);
    assert.ok(reply.kind === 'answer' && reply.from === 'chats', question);
    assert.match(reply.say, /Bring the blue lamp from the old kitchen/, question);
    assert.ok(reply.lines.length <= 3 && reply.lines.every((entry) => entry.day.startsWith('2022') && !/: “ok”$/.test(entry.text)), question);
  }
  assert.equal(say(await first('What did Leo and I talk about in 2019?', at)), "I don't know yet. This phone has nothing Leo and I wrote then.");
  const cared = { ...at, mine: withMine({}, mineKey.care('2022'), 'yes') };
  assert.doesNotMatch(say(await first('What did Leo and I talk about?', cared)), /blue lamp/);
  assert.match(say(await first('What did Leo and I talk about in 2022?', cared)), /blue lamp/); // the question names that time
});

// ---------- 5. my own words, in my language ----------

test('what I typed in Russian is found by a Russian question and an English one, before step averages', async () => {
  const mine = withMine({}, mineKey.day(today), 'Гуляли с папой по набережной, было холодно, но хорошо.');
  const at = lifeWith(mine);
  for (const question of ['когда я гулял с папой', 'when did I walk with dad']) {
    const reply = await first(question, at);
    assert.ok(reply.kind === 'answer' && reply.from === 'mine', question);
    assert.match(reply.say, /Гуляли с папой по набережной/, question);
    assert.match(reply.full ?? '', /6[,  ]667/, question); // the counted steps wait under "See everything"
  }
  // my answer to the card, typed in Russian, reads in Russian and is found in both languages
  const school = withMine({}, mineKey.answer('school'), 'Школа номер пять в Томске');
  const own = ownRecords(school, asks, () => undefined, today);
  assert.equal(own[0].text, 'Моя школа: Школа номер пять в Томске');
  const born = withMine({}, mineKey.answer('born'), 'Брно');
  assert.equal(ownRecords(born, asks, () => undefined, today)[0].text, 'Место рождения: Брно');
  for (const question of ['где я родился', 'where was I born']) {
    assert.match(say(await first(question, lifeWith(born))), /Брно/, question);
  }
  // a note "Born in Брно" (the card's note, as it is kept today) is found by the Russian question too
  const note = lifeWith({}, [{ id: 'n', date: '1990', title: 'Born in Брно', note: '' }]);
  assert.equal(say(await first('где я родился', note)), 'Место рождения: Брно, 1990.');
});
