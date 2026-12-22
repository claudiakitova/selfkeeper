// What Ask says first (src/core/lead.ts), on Mira's made-up life: one short answer in plain words from the best kind of
// evidence, at most three lines, "I don't know yet" below the floor, a feeling held, a person in their own words, my
// words found in either language. Phone-only: the computer's Ask has no first answer of this kind (its sentences are
// tests/answers.test.ts, the same as answers.py).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { answer, records, type Marks } from '../src/core/ask.ts';
import { clip, lead, phrase, plain, SHORT, type LeadLife, type Reply } from '../src/core/lead.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { type Mine } from '../src/core/mine.ts';
import { marksOf, ownRecords, withOwn } from '../src/core/mywords.ts';
import { askLife } from '../src/core/questions.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const today = '2026-12-21';
const replies = pairs(files);
const asks = askLife(life);
const firsts = new Map(life.people.map((person) => [person.name, person.first]));

/** Mira's life with what she typed and the notes she kept, as Ask reads it. */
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
  assert.equal(happiest.say, 'My best months were May 2023 and Apr 2025, and my lowest were Dec 2023, Nov 2024 and Jan 2025.');
  assert.match(happiest.full ?? '', /^From January 2023 to August 2025 I marked my mood on 448 days/);
});

test('the mood app\'s words are said plainly, and a person\'s row is a count, not a record', async () => {
  const happiest = await first('when was I happiest');
  assert.ok(happiest.kind === 'answer');
  const shown = [happiest.say, happiest.full ?? '', ...happiest.lines.map((entry) => entry.text), ...happiest.rest.map((entry) => entry.text)].join(' ');
  assert.doesNotMatch(shown, /\brad\b|\bmeh\b/u);
  assert.equal(plain({ day: '2023-05', kind: 'mood', text: 'Mood mostly rad (14 days)' }).text, 'A very good month, 14 days marked');
  assert.equal(plain({ day: '2023-05', kind: 'mood', text: 'Mood mostly meh (14 days)' }).text, 'An okay month, 14 days marked');
  assert.equal(plain({ day: '2023-05', kind: 'mood', text: 'Mood mostly meh (14 days)' }, true).text, 'Месяц так себе, отмечено дней: 14');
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
