// Questions about dates by what they are (src/core/occasions.ts): anniversaries, birthdays of a season or a year, what to
// celebrate and what not to forget, from the same dates as My 2027.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import { buildLife, type Life, type Note } from '../src/core/life.ts';
import type { Reply } from '../src/core/lead.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const irene = buildLife(photos, [], [], towns, files);
const asking = (life: Life, from: FileLife, mine: Mine = {}, today = '2026-12-24') => {
  const at = lifeToAsk({ life, files: from, notes: [], mine, today, name: 'Irene Brooks', records: records(from, life, []), pairs: pairs(from) });
  return async (question: string): Promise<Reply> => (await firstAnswer(question, at)).reply;
};
const ask = asking(irene, files);
const said = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? `? ${reply.why}` : reply.kind);

const LEO = "On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo.";
const YEAR = "On March 14 it's six years since I met Leo. On April 1 it's five years since I moved in with Leo. Mom's birthday is on May 9. Grandpa turns 94 on June 18. And 8 more dates.";

test('anniversaries, of a time and of two people', async () => {
  for (const question of ['When is our anniversary?', 'When is my anniversary with Leo?', "When's our next anniversary?"]) assert.equal(said(await ask(question)), LEO, question);
  assert.equal(said(await ask('When is my anniversary with Anna?')), '? No anniversary with Anna is written down here.');
  assert.equal(said(await ask('Any anniversaries in March?')), "On March 9 it's three years since I adopted Pixel the cat. On March 14 it's six years since I met Leo.");
  // none in that time: the nearest one after it
  assert.equal(said(await ask('Any anniversaries in February?')), "? No anniversary is written down here for February 2027. On March 9 it's three years since I adopted Pixel the cat.");
  assert.match(said(await ask('What anniversaries are coming up?')), /^On March 9 .* And 5 more dates\.$/);
  assert.match(said(await ask('Anniversaries in 2027')), /^On March 14 .* On July 2 it's five years since Lisbon and Cascais\. /);
  assert.equal(said(await ask('Когда наша годовщина?')), '14 марта будет 6 лет: «Met Leo». 1 апреля будет 5 лет: «Moved in with Leo».');
  assert.equal(said(await ask('Какие годовщины в марте?')), '9 марта будет 3 года: «Adopted Pixel the cat». 14 марта будет 6 лет: «Met Leo».');
});

test('birthdays of a season or a year, what to celebrate and what not to forget', async () => {
  assert.equal(said(await ask('Birthdays this spring')), "Anna's birthday is on March 13. Mom's birthday is on May 9.");
  assert.equal(said(await ask('Which birthdays are in 2027?')), "Anna's birthday is on March 13. Mom's birthday is on May 9. Grandpa turns 94 on June 18.");
  assert.equal(said(await ask('Чьи дни рождения весной?')), '13 марта день рождения: Anna. 9 мая день рождения: мама.');
  // a month's birthdays keep their own answer, with the lines they come from
  const march = await ask('Any birthdays in March?');
  assert.ok(march.kind === 'answer' && march.say === "The birthday in March is Anna's on March 13." && march.lines.length === 1);
  for (const question of ['What should I celebrate in 2027?', 'What dates should I remember?', 'What dates should I not forget?']) assert.equal(said(await ask(question)), YEAR, question);
  assert.equal(said(await ask('What can I celebrate in March?')), "On March 9 it's three years since I adopted Pixel the cat. Anna's birthday is on March 13. On March 14 it's six years since I met Leo.");
  const answer = await ask('What dates should I remember?');
  assert.ok(answer.kind === 'answer' && answer.open === 'ahead' && answer.from === 'data', 'and it opens the page');
});

test('other questions with the same words stay theirs', async () => {
  for (const question of ["What should I do to celebrate Anna's birthday?", 'How should we celebrate our anniversary?', 'What should I give Leo for our anniversary?', 'What did we do on our anniversary?', "When is Anna's birthday?", 'What did I celebrate in 2021?']) {
    const reply = await ask(question);
    assert.ok(!(reply.kind === 'answer' && reply.open === 'ahead') && !said(reply).includes('written down here'), `${question}: ${said(reply)}`);
  }
});

test('nothing of what is over, and nobody I keep out', async () => {
  const note = (date: string, title: string): Note => ({ id: `${date} ${title}`, date, title, note: '' });
  const life = (notes: Note[]) => {
    const none = new FileLife();
    return asking(buildLife([], notes, [], towns, none), none);
  };
  const married = [note('2016-06-02', 'Married Tom'), note('2014-02-01', 'Met Tom')];
  assert.match(said(await life(married)('When is our anniversary?')), /13 years since I met Tom.*11 years since I married Tom/);
  assert.equal(said(await life([...married, note('2024-05-05', 'Tom and I got divorced')])('When is our anniversary?')), '? No anniversary is written down here.');
  const quiet = asking(irene, files, { [mineKey.personQuiet('Leo Hart')]: 'yes' });
  assert.equal(said(await quiet('When is our anniversary?')), '? No anniversary is written down here.');
});

test("how long until an anniversary, how long we have been together, and one person's birthday in a year", async () => {
  assert.equal(said(await ask('How many days until our anniversary?')), "80 days until it's six years since I met Leo, Sunday, March 14, 2027.");
  assert.equal(said(await ask('Сколько дней до нашей годовщины?')), '80 дней. 14 марта будет 6 лет: «Met Leo».');
  for (const question of ['how long have we been together', 'How long have Leo and I been together?']) assert.equal(said(await ask(question)), "Five years and nine months, since March 14, 2021. That is since I met Leo: when we got together isn't written here.", question);
  assert.match(said(await ask('How long have Anna and I been together?')), /^The first message between Anna Berg and me here is from /);
  assert.equal(said(await ask("What day is Grandpa's birthday next year?")), 'Grandpa turns 94 on Friday, June 18, 2027.');
  assert.equal(said(await ask("What day of the week is Anna's birthday in 2027?")), "Anna's birthday is on Saturday, March 13, 2027.");
  assert.equal(said(await ask('Когда день рождения дедушки в 2027?')), '18 июня день рождения: дедушка, 94 года, пятница.');
});

test('questions typed in a hurry', async () => {
  for (const question of ['whats comin up in 2027', "What's coming up in 2027?", "What's coming up next year?", "What's coming up in the new year?"]) assert.equal(said(await ask(question)), `I already know 12 dates in my 2027. ${YEAR}`, question);
  assert.match(said(await ask('Is anything coming up?')), /^On March 9 it's three years since I adopted Pixel the cat\. /);
  assert.equal(said(await ask('birthdays this month')), "No birthday comes up in December. The next one is Anna's on March 13.");
  assert.equal(said(await ask('whens gramps bday')), "Grandpa's birthday is on June 18, from my notes.");
  assert.equal(said(await ask('how many days till moms bday')), "136 days until Mom's birthday, Sunday, May 9, 2027.");
  assert.equal(said(await ask('whens the last time i talked to daniel')), 'The last message between Daniel Ross and me was on Jun 25, 2024.');
  // said, not asked, and a loss that isn't written down
  assert.match(said(await ask("I'm scared of my new job")), /^Last time, in June 2024, the first month was one of my best\./);
  assert.match(said(await ask("I'm adopting a cat tomorrow")), /Brought Pixel home/);
  assert.equal(said(await ask('How long since Grandma died?')), '? Nothing here says that Grandma passed away.');
});
