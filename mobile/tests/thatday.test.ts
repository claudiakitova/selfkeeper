// "More from May 14, 2026" under an answer (src/core/thatday.ts): what else the day of the quoted line has, and never what isn't brought up
// unasked. The people and the lines are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Entry } from '../src/core/ask.ts';
import { firstAnswer } from '../src/core/asked.ts';
import { nearParts, wholeOf } from '../src/core/holds.ts';
import type { LeadLife } from '../src/core/lead.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { timed } from '../src/core/minutes.ts';
import { marksOf } from '../src/core/mywords.ts';
import { alsoThatDay, goesOn, MOST, onDay, underAnswer, withTalk } from '../src/core/thatday.ts';
import { lifeOf, type Made } from './small.ts';

const DAY = '2024-03-09';
const BASE: Made = {
  notes: [[DAY, 'Bought the red kayak'], ['2024-03-10', 'Painted the paddle']],
  diary: [[DAY, 'We carried it up four floors and it hangs over the bed now.']],
  calendar: [[DAY, 'Pick up the kayak in Potsdam']],
  replies: [[DAY, 'Hugo Lind', 'does the kayak fit in the car', 'only with the window open']],
  said: [[DAY, 'Hugo Lind', 'Hugo Lind', 'on my way'], [DAY, 'Priya Nair', 'Priya Nair', 'the bakery is closed until the end of May']],
};
const QUESTION = 'When did I buy the red kayak?';
const at = (life: LeadLife, words: string): Entry => { const its = life.found.find(({ text }) => text.includes(words)); assert.ok(its, words); return its; };
const that = (made: Made, question = QUESTION, words = 'Bought the red kayak') => { const life = lifeOf(made); return alsoThatDay(question, at(life, words), life, marksOf(life.mine)); };
const texts = (made: Made, question?: string, words?: string) => that(made, question, words).map(({ text }) => text);

test('what else the day has: my own lines first, then a message about it, and no small talk', () => {
  const lines = texts(BASE);
  assert.equal(lines.length, 3, lines.join(' | '));
  assert.deepEqual(new Set(lines.slice(0, 2)), new Set(['We carried it up four floors and it hangs over the bed now.', 'Pick up the kayak in Potsdam']));
  assert.match(lines[2], /does the kayak fit/u);
});

test('the messages around a quoted one are of that day too', () => {
  const lines = texts({ ...BASE, said: [...(BASE.said ?? []), [DAY, 'Hugo Lind', 'Hugo Lind', 'bring two straps and the old blanket']] }, 'does it fit in the car', 'does the kayak fit');
  assert.ok(lines.some((text) => text.includes('two straps')), lines.join(' | '));
});

/** The same day with a line more that must not show, and everything else as before. */
const hides = (more: Made, mine: Mine, words: RegExp, question = QUESTION) => {
  const made: Made = { ...BASE, mine };
  for (const key of ['notes', 'diary', 'calendar', 'replies', 'said'] as const) (made as Record<string, unknown>)[key] = [...((BASE[key] as unknown[]) ?? []), ...((more[key] as unknown[]) ?? [])];
  const [shown, before] = [that(made, question), that({ ...BASE, mine }, question)];
  if (Object.keys(mine).length) assert.ok(texts({ ...made, mine: {} }, question).some((text) => words.test(text)), 'it would show without my mark');
  assert.ok(!shown.some(({ text }) => words.test(text)), shown.map(({ text }) => text).join(' | '));
  assert.deepEqual(shown.map(({ text }) => text), before.map(({ text }) => text));
};

test('somebody who has passed away never shows there, in a chat, in my own words or in the calendar', () => {
  const gone = { [mineKey.personGone('Vera Holm')]: '2025-01-02' };
  hides({ replies: [[DAY, 'Vera Holm', 'is the red kayak yours now', 'yes, it hangs over the bed']] }, gone, /Vera/u);
  hides({ notes: [[DAY, 'Vera helped with the kayak']] }, gone, /Vera/u);
  hides({ calendar: [[DAY, 'Lunch with Vera']] }, gone, /Vera/u);
  hides({ notes: [[DAY, 'Grandma sat in the kayak']], people: ['Grandma'] }, { [mineKey.personGone('Grandma')]: 'yes' }, /Grandma/u);
});

test('unless I ask about them by name', () => {
  const made: Made = { ...BASE, notes: [...(BASE.notes ?? []), [DAY, 'Vera helped with the kayak']], people: ['Vera Holm'], mine: { [mineKey.personGone('Vera Holm')]: '2025-01-02' } };
  assert.ok(texts(made, 'When did Vera and I buy the red kayak?').some((text) => text.includes('Vera helped')));
});

test('somebody I keep out never shows there, whatever I ask', () => {
  const quiet = { [mineKey.personQuiet('Omar Reyes')]: 'yes' };
  hides({ replies: [[DAY, 'Omar Reyes', 'nice red kayak you have there', 'thank you, it was cheap']] }, quiet, /Omar/u);
  hides({ diary: [[DAY, 'Omar called about the kayak and I did not pick up.']] }, quiet, /Omar/u);
  hides({ diary: [[DAY, 'Omar called about the kayak and I did not pick up.']] }, quiet, /Omar/u, 'When did Omar see the red kayak?');
});

test('a time I handle with care has no more of its day, unless the question names it', () => {
  const care: Made = { ...BASE, mine: { [mineKey.care('2024-03')]: 'yes' } };
  assert.deepEqual(that(care), []);
  assert.ok(texts(care, 'When did I buy the red kayak in March 2024?').length > 0);
});

/** Everybody who may be hidden, by the name that is marked, and the ways a line can name them. */
const NAMED: [marked: string, ...lines: string[]][] = [
  ['Vera Holm', 'had soup with vera after', 'Обед с Верой у реки', 'Верочка звонила вечером', 'Mrs. Holm brought a cake', 'Вера забыла зонт', 'VERA CALLED TWICE'],
  ['William', 'Billy fixed the car door', 'Will came by at noon', 'Билли чинил дверь'],
  ['Elizabeth', 'Liz has the spare key', 'Tea with Lizzie and Hugo'],
  ['Анна', 'Аня принесла пирог к обеду', 'Гуляли с Аней до темноты', 'Lunch with Anna by the river', 'Anya called in the evening'],
  ['Александр', 'Саша привёз доски для полок', 'Был у Саши на даче', 'Sasha brought the boards'],
];
test('nor under a nickname, in a Russian form, in small letters or in the other alphabet', () => {
  for (const [name, ...lines] of NAMED)
    for (const line of lines)
      for (const mine of [{ [mineKey.personGone(name)]: 'yes' }, { [mineKey.personQuiet(name)]: 'yes' }] as Mine[]) {
        const made: Made = { ...BASE, people: [name], diary: [...(BASE.diary ?? []), [DAY, line]] };
        assert.ok(texts(made).includes(line), `${line} would show without my mark`);
        assert.ok(!texts({ ...made, mine }).includes(line), `${name}: ${line}`);
      }
});

test('a group that is named after them is left out with what I wrote there', () => {
  const group: Made['replies'] = [[DAY, 'Hugo Lind in Vera’s birthday surprise', 'who brings the kayak cake to the party', 'the kayak cake is on me']];
  const made: Made = { ...BASE, people: ['Vera Holm'], replies: [...(BASE.replies ?? []), ...group] };
  assert.ok(texts(made).some((text) => text.includes('kayak cake')));
  for (const mine of [{ [mineKey.personQuiet('Vera Holm')]: 'yes' }, { [mineKey.personGone('Vera Holm')]: 'yes' }] as Mine[]) assert.ok(!texts({ ...made, mine }).some((text) => /Vera|kayak cake/u.test(text)));
});

test('others with a name that is only alike stay', () => {
  const made: Made = { ...BASE, people: ['Vera Holm', 'Will'], mine: { [mineKey.personGone('Vera Holm')]: 'yes', [mineKey.personQuiet('Will')]: 'yes' }, diary: [[DAY, 'We will carry it up on Monday.'], [DAY, 'A very long day, and the veranda is wet.'], [DAY, 'Верю, что лодка доплывёт.']] };
  assert.equal(texts(made).filter((text) => /Monday|veranda|Верю/u.test(text)).length, 3, texts(made).join(' | '));
});

test('a password, a code and something hard stay out, too', () => {
  hides({ notes: [[DAY, 'Kayak club: password: Tq7!xL92']] }, {}, /Tq7/u);
  hides({ notes: [[DAY, 'Kayak shed: code 4410']] }, {}, /4410/u);
  hides({ notes: [[DAY, 'Сарай для лодки: код 4410']] }, {}, /4410/u);
  for (const line of ['The funeral was at noon', 'Everyone would be happier if I was not around', 'The doctor called, it came back positive.', 'We lost her this morning.', 'He hit me again and I locked the door.', 'Omar’s dad passed away this morning', 'Threw up twice, told nobody.',
    'Не хочу никого видеть, всё зря.', 'Он меня ударил, я закрылась в ванной.', 'Мы его потеряли сегодня утром.', 'Врач сказал, что тест положительный.'])
    hides({ diary: [[DAY, line]] }, {}, new RegExp(line.slice(0, 12), 'u'));
  // on the day of a breakup what was written before it stays away too (over.ts)
  assert.ok(!texts({ ...BASE, notes: [...(BASE.notes ?? []), [DAY, 'He left me for good, the keys are on the table.']] }).some((text) => /left me/u.test(text)));
});

test('of a hundred messages of one day only a few show', () => {
  const said = Array.from({ length: 100 }, (_, i): [string, string, string, string] => [DAY, 'Hugo Lind', 'Hugo Lind', `the kayak story, part ${i} of all of them`]);
  const shown = that({ ...BASE, said });
  assert.equal(shown.length, MOST);
});

test('a line without a day of its own has no more of it', () => {
  const life = lifeOf({ work: [['2024-03', 'Started as Carpenter at Boat House']], notes: [[DAY, 'Bought the red kayak']] });
  assert.deepEqual(alsoThatDay('when did i start at the boat house', at(life, 'Carpenter'), life, marksOf({})), []);
});

test('a day is found by halving, so the lines have to be in the order of their days, whatever I typed', () => {
  const mine: Mine = { [mineKey.day('2023-05-01')]: 'A swim before work', 'wish:a:text': 'A kayak', 'wish:a:on': '2022-01-01', 'wish:a:done': DAY, 'about:home': 'I live in Berlin.', [mineKey.answer('born')]: 'In Brno', [mineKey.personIs('Hugo Lind')]: 'my neighbor' };
  const { found } = lifeOf({ ...BASE, mine, work: [['2024-03', 'Started as Carpenter at Boat House'], ['2019', 'Left the bakery']], photos: [[DAY, 'Potsdam']] });
  for (let i = 1; i < found.length; i++) assert.ok(found[i - 1].day <= found[i].day, `${found[i - 1].day} before ${found[i].day}`);
  for (const day of [...new Set(found.map((one) => one.day)), '1999-01-01', '2030-01-01', '2024-03-08']) assert.deepEqual(onDay(found, day), found.filter((one) => one.day === day), day);
  assert.ok(alsoThatDay(QUESTION, at({ found } as LeadLife, 'Bought the red kayak'), lifeOf({ ...BASE, mine }), marksOf(mine)).some(({ text }) => /came true: A kayak/u.test(text)));
});

test('a day of a very long life is found at once', () => {
  const found = Array.from({ length: 200_000 }, (_, i): Entry => ({ day: new Date(Date.UTC(2000, 0, 1 + Math.floor(i / 25))).toISOString().slice(0, 10), kind: 'chat', text: `Hugo Lind: “${i}”` }));
  const began = performance.now();
  for (let i = 0; i < 2000; i++) assert.equal(onDay(found, found[i * 90].day).length, 25);
  assert.ok(performance.now() - began < 1000, `${Math.round(performance.now() - began)} ms for 2,000 days`);
});

test('an answer is said once: neither its own line nor a count of messages stands under it', async () => {
  const life = lifeOf({ ...BASE, talk: [['2024-03', 'Hugo Lind', 40]] });
  const { reply } = await firstAnswer(QUESTION, life);
  assert.ok(reply.kind === 'answer' && reply.say.includes('Bought the red kayak'), JSON.stringify(reply).slice(0, 200));
  const line = at(life, 'Bought the red kayak');
  const hugo = life.found.find(({ kind }) => kind === 'person');
  assert.ok(hugo);
  const under = underAnswer(QUESTION, { ...reply, lines: [line, hugo], rest: [line] }, life, marksOf(life.mine));
  assert.equal(under.line, line);
  assert.deepEqual(under.lines, []);
  assert.deepEqual(under.rest, [hugo]); // one tap away, with everything else
  assert.equal(under.that.length, 3);
});

test('a long line that the answer cuts stays whole under it, and an answer that quotes nothing stays as it was', () => {
  const life = lifeOf(BASE);
  const line = at(life, 'Bought the red kayak');
  const cut = underAnswer(QUESTION, { kind: 'answer', from: 'note', say: 'On Mar 9, 2024 I wrote: Bought the red…', lines: [line], rest: [], day: DAY }, life, marksOf({}));
  assert.ok(!cut.line || cut.lines.includes(line));
  const counted = underAnswer('how many kayaks', { kind: 'answer', from: 'counted', say: 'Two.', lines: [line], rest: [line] }, life, marksOf({}));
  assert.deepEqual([counted.line, counted.lines, counted.rest], [null, [line], [line]]);
});

// ---------- under a "why": how the talk goes on ----------
const SOLD: Made = {
  people: ['Hugo Lind', 'Priya Nair'],
  said: [
    ['2025-10-07', 'Priya Nair', '', 'The van is sold, a young couple took it'], ['2025-10-07', 'Priya Nair', '', 'My knee gives up on the clutch'], ['2025-10-07', 'Hugo Lind', 'Hugo Lind', 'the choir sings in the big hall'],
    ['2025-10-08', 'Priya Nair', '', 'And the garage wanted too much for the brakes'], ['2025-10-08', 'Priya Nair', '', 'I take the tram now and it is fine'], ['2025-10-09', 'Priya Nair', '', 'The tram was late today'],
  ],
};
const WHY_SOLD = 'why did I sell the van';
const on = (made: Made, question = WHY_SOLD, words = 'van is sold') => { const life = lifeOf(made); return goesOn(question, at(life, words), life, marksOf(life.mine)).map(({ text }) => text); };

test('under a "why" the next three messages of the same talk are shown, of that day and the next', () => {
  const next = on(SOLD);
  assert.deepEqual(next.map((text) => /knee|garage|tram now/u.exec(text)?.[0]), ['knee', 'garage', 'tram now']);
  assert.deepEqual(on(SOLD, 'почему я продал фургон').length, 3);
  assert.deepEqual(on(SOLD, 'из-за чего я продал фургон').length, 3);
  for (const question of ['when did I sell the van', 'who bought the van', 'когда я продал фургон']) assert.deepEqual(on(SOLD, question), [], question);
  assert.deepEqual(goesOn(WHY_SOLD, at(lifeOf(BASE), 'Bought the red kayak'), lifeOf(BASE), marksOf({})), [], 'a note is no talk');
});

test('what came after is told by the minute, where it is known', () => {
  const life = lifeOf({ people: ['Priya Nair'], said: [['2025-10-07', 'Priya Nair', '', 'The van is sold, a young couple took it']], replies: [['2025-10-07', 'Priya Nair', 'are you coming on Sunday', 'yes, with the van'], ['2025-10-07', 'Priya Nair', 'sold it? you loved it', 'my knee gives up on the clutch']] });
  const [sold, sunday, knee] = ['van is sold', 'coming on Sunday', 'my knee'].map((words) => at(life, words));
  const next = () => goesOn(WHY_SOLD, sold, life, marksOf({}));
  assert.deepEqual(next(), [sunday, knee], 'without a minute any answer of that day may be the one after it');
  timed(sunday, 540); timed(sold, 1140); timed(knee, 1142);
  assert.deepEqual(next(), [knee]);
});

test('what a guard keeps out of a day is kept out of a talk', () => {
  const but = (line: [string, string, string, string], mine: Mine = {}, more: Made = {}) => on({ ...SOLD, ...more, mine, said: [SOLD.said![0], line, ...SOLD.said!.slice(1)] }).join(' | ');
  assert.match(but(['2025-10-07', 'Priya Nair', '', 'the papers are in the red folder']), /red folder/u);
  assert.doesNotMatch(but(['2025-10-07', 'Priya Nair', '', 'my password: Tq7!xL92']), /Tq7/u);
  assert.doesNotMatch(but(['2025-10-07', 'Priya Nair', '', 'Vera’s funeral was at noon']), /funeral/u);
  for (const mine of [{ [mineKey.personGone('Vera Holm')]: 'yes' }, { [mineKey.personQuiet('Vera Holm')]: 'yes' }] as Mine[]) assert.doesNotMatch(but(['2025-10-07', 'Priya Nair', '', 'Vera drove it for a summer'], mine, { people: ['Priya Nair', 'Vera Holm'] }), /Vera/u);
  assert.deepEqual(on({ ...SOLD, mine: { [mineKey.personQuiet('Priya Nair')]: 'yes' } }), []);
  assert.deepEqual(on({ ...SOLD, mine: { [mineKey.care('2025-10')]: 'yes' } }), []);
});

test('a line that stands in the talk of another isn’t shown twice', () => {
  const life = lifeOf(SOLD);
  const [sold, knee, choir] = ['van is sold', 'My knee', 'the choir'].map((words) => at(life, words));
  const its = withTalk(WHY_SOLD, [sold, knee, choir], life, marksOf({}));
  assert.deepEqual(its.map(({ line }) => line), [sold, choir]);
  assert.ok(its[0].on.includes(knee));
  assert.deepEqual(withTalk('when did I sell the van', [sold, knee], life, marksOf({})), [{ line: sold, on: [] }, { line: knee, on: [] }]);
  assert.ok(!withTalk(WHY_SOLD, [sold], life, marksOf({}), knee)[0].on.includes(knee), 'nor one I said no to');
});

test('a long message that is shown in part has the rest of its talk, too', () => {
  const long = 'We had breakfast on the balcony and watched the boats for an hour, then the van is sold and gone, a young couple took it, and after that we walked home along the canal with two bags of cherries and a new lamp for the hall';
  const life = lifeOf({ ...SOLD, said: [['2025-10-07', 'Priya Nair', '', long], ...SOLD.said!.slice(1)] });
  const whole = at(life, 'van is sold');
  const cut = nearParts(WHY_SOLD, { kind: 'unknown', why: 'Nothing here says so.', rest: [whole] }, life, marksOf({}));
  assert.ok(cut.kind === 'unknown' && cut.rest[0] !== whole && wholeOf(cut.rest[0]) === whole);
  const [its] = withTalk(WHY_SOLD, cut.rest, life, marksOf({}));
  assert.equal(its.line, cut.rest[0]);
  assert.equal(its.on.length, 3);
  assert.ok(!its.on.includes(whole));
});

test('under an answer to a "why" the talk goes on at once, and isn’t folded away', () => {
  const life = lifeOf(SOLD);
  const line = at(life, 'van is sold');
  const under = underAnswer(WHY_SOLD, { kind: 'answer', from: 'chats', say: 'On Oct 7, 2025 I wrote to Priya: “The van is sold, a young couple took it”', lines: [line], rest: [] }, life, marksOf({}));
  assert.equal(under.line, line);
  assert.deepEqual(under.lines.map(({ text }) => /knee|garage|tram now/u.exec(text)?.[0]), ['knee', 'garage', 'tram now']);
  assert.ok(under.that.every((one) => !under.lines.includes(one)));
});
