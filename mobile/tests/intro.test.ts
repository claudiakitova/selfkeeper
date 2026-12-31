// The introduction (src/ui/intro.tsx): what it says of Irene's life is what the app says of it, and what it explains says "you".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { readPeople, timesNow } from '../src/core/ahead-people.ts';
import { apartIn } from '../src/core/ahead-me.ts';
import { chores, underAnHour } from '../src/core/chores.ts';
import { better, dreads } from '../src/core/dread.ts';
import { BORN_KEY, study } from '../src/core/move.ts';
import { sampleMine } from '../src/core/sample.ts';
import { byWait } from '../src/core/sources.ts';
import { cameTrue, cameTrueWords, wishes } from '../src/core/wishes.ts';
import { ireneWithPages, say, TODAY } from './small.ts';

const read = (path: string) => readFileSync(new URL(`../src/ui/${path}`, import.meta.url), 'utf8');
const [intro, start] = [read('intro.tsx'), read('start.tsx')];
const words = intro.replace(/\s+/gu, ' ');

test("the answers on the pages are the app's own", async () => {
  const ask = ireneWithPages();
  const says = async (question: string, answer: RegExp, page: string) => {
    assert.match(say(await ask(question)), answer, question);
    assert.ok(words.includes(question.replace("'", '&apos;')) || words.includes(question), `on a page: ${question}`);
    assert.ok(words.includes(page), page);
  };
  await says('When did I meet Leo?', /Mar 14, 2021 .*At Anna's birthday party/u, "On March 14, 2021, at Anna's birthday party.");
  await says('Who am I losing touch with?', /^Maybe Daniel\. We last wrote in June 2024\.$/u, 'Maybe Daniel. We last wrote in June 2024.');
  await says('How will a new job go?', /the first month was one of my best\. July was low, and by August I was back up\.$/u, 'the first month was one of my best. July was low, and by August I was back up.');
  // the questions of What it predicts get an answer in Ask too, and not that nobody can tell
  for (const question of ['Where will I go next?', 'Will my wishes come true?', 'Will it be as bad as I think?', 'Will an old friend write back?', 'Will I move?']) {
    assert.ok(words.includes(`title="${question}"`), question);
    assert.equal((await ask(question)).kind, 'answer', question);
  }
});

test("Irene's counts are the ones on her pages, and the page says that they are an example", () => {
  const mine = sampleMine(TODAY);
  const apart = apartIn({ life: null, files: null, mine, today: TODAY } as never);
  const count = better(dreads(mine, TODAY, apart));
  assert.ok(words.includes(`share={[${count?.yes}, ${count?.all}, '${count?.yes} of ${count?.all} times']}`));
  const came = cameTrue(wishes(mine, TODAY, apart), TODAY);
  assert.match(came ? cameTrueWords(came) : '', /^About three in five/u);
  assert.ok(words.includes("share={[3, 5, '3 of 5 wishes']}"));
  const first = timesNow(readPeople({ life: { people: [] }, files: { said: [], replies: [], talk: new Map() }, mine, ends: null, today: TODAY, sample: true } as never));
  assert.ok(words.includes(`share={[${first.sameDay}, ${first.times.length}, '${first.sameDay} of ${first.times.length} times']}`));
  const done = underAnHour(chores(mine, [], TODAY, apart));
  assert.ok(words.includes(`share={[${done?.yes}, ${done?.all}, '${done?.yes} of ${done?.all} chores']}`));
  // moving is counted from other people: this is what the page shows somebody of her age who says yes
  assert.deepEqual(study(Number(mine[BORN_KEY]), 'yes', TODAY)?.count, { yes: 70, all: 100 });
  assert.ok(words.includes("share={[7, 10, '7 of 10 times']}"));
  assert.ok(words.includes('The numbers here are an example from a made-up life.'));
  assert.doesNotMatch(intro, /share=\{\[[^\]]*Irene/u);
  // "her" alone left people asking who that is
  const plain = intro.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gmu, '').replace(/styles\.her|\bher:/gu, '');
  assert.doesNotMatch(plain, /(?<!\p{L})(?:she|her|hers)(?!\p{L})/iu);
});

test('the first page says what it is for, and a longer page says how', () => {
  for (const reason of ['Keep your data', 'Worry less', 'Trust yourself']) {
    assert.ok(words.includes(`'${reason}']`), reason);
    assert.ok(words.includes(`title="${reason}"`), reason);
  }
});

test('Where to start offers more than photos, and what is pressed there opens its page', () => {
  for (const title of ['Photos', 'Chats, posts and music', 'Something you write', 'Will I move?']) assert.ok(start.includes(`title="${title}"`), title);
  assert.match(start, /'More from this phone'[^]*You turn on each one yourself/u);
});

test('what explains the app says you, and only what is asked or pressed says I', () => {
  for (const [name, code] of [['intro.tsx', intro], ['start.tsx', start.slice(start.indexOf('function WhereToStart'), start.indexOf('export function Reading')).replace(/detail="([^"]*)"/gu, '\n$1\n')]]) {
    const plain = code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|&quot;.*?&quot;|“[^”]*”/gmu, '').split('\n').map((line) => line.trim())
      .filter((line) => /^[A-Z&a-z][^={}<>;]*$/u.test(line) && / /u.test(line) && !/^(?:import|export|const|return|function)\b/u.test(line));
    assert.ok(plain.length > (name === 'intro.tsx' ? 35 : 3), `${name}: ${plain.length} lines`);
    for (const line of plain) assert.doesNotMatch(line.replaceAll('&apos;', "'"), /(?<![\p{L}'])(?:I|I'm|I've|I'd|my|mine|me)(?![\p{L}])/u, `${name}: ${line}`);
  }
  assert.ok(intro.slice(intro.indexOf('function Asked'), intro.indexOf('function Asked') + 700).includes('In the app, “I” is you. Here it&apos;s Irene.'), 'over the first questions');
});

test('how long a copy takes is what the list of services says', () => {
  const when = (name: string) => byWait().find(({ names }) => names.some((each) => each.startsWith(name)))?.when;
  assert.equal(when('WhatsApp'), 'Right away');
  assert.deepEqual(byWait().at(-1), { when: 'Up to a month', names: ['Instagram', 'Spotify'] });
});
