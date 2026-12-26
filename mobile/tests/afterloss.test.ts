// After a loss (src/core/loss.ts, asked.ts, direct.ts): what I tell Ask about it can be written down, nothing answers as if they were still
// here, their words are there when I ask for them, and a job I wrote I lost isn't mine any more. Every person here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Reply } from '../src/core/lead.ts';
import { aroundFuneral, inFirstDays, movedOut, wantsThem } from '../src/core/loss.ts';
import { say, small, type Made } from './small.ts';

const leo: Made = {
  talk: [['2025-02', 'Leo Hart', 400], ['2026-06', 'Leo Hart', 300], ['2026-11', 'Leo Hart', 200], ['2026-12', 'Anna Berg', 150], ['2025-03', 'Anna Berg', 90]],
  replies: [['2026-05-12', 'Leo Hart', 'Love you', 'Love you more'], ['2026-06-14', 'Leo Hart', 'Miss you too', 'Come home soon'], ['2026-11-20', 'Leo Hart', 'See you at 7?', "yes! I'll bring wine"], ['2026-12-20', 'Anna Berg', 'You did so well today', 'Thank you']],
  notes: [['2022-04-01', 'Moved in with Leo']],
};
const has = (reply: Reply) => ('write' in reply ? reply.write : undefined);

test('a loss told in Ask gets a kind sentence, and can be written down', async () => {
  const ask = small(leo);
  for (const one of ['Leo died', 'Leo moved out', 'Лео умер', 'Лео съехал']) {
    const reply = await ask(one);
    assert.ok(reply.kind === 'held', `${one}: ${say(reply)}`);
    assert.ok(has(reply), `${one} can be written down`);
  }
  // no loss of mine
  for (const one of ['When did Leo move to Berlin?', 'Who is Leo?', 'What did Leo write to me?']) assert.ok(!has(await ask(one)), one);
});

test('their messages are there when I ask for them, whichever way I say it', async () => {
  const ask = small(leo);
  for (const one of ["Show me Leo's messages", "Read me Leo's messages", "Leo's messages", 'What Leo wrote to me', 'Прочитай мне сообщения Лео']) assert.match(say(await ask(one)), /See you at 7\?/u, one);
  for (const one of ['Show me something good about Leo', 'Kind words from Leo']) assert.match(say(await ask(one)), /love you/iu, one);
});

test('the day we moved in together answers nothing after a line about an end', async () => {
  const saw = async (made: Made) => say(await small(made)('When did I last see Leo?'));
  const with_ = (...notes: [string, string][]) => ({ ...leo, notes: [...(leo.notes ?? []), ...notes] });
  assert.match(await saw(leo), /^I live with Leo Hart/u);
  assert.match(await saw(with_(['2026-08-20', 'Dinner with Leo'])), /^I live with Leo Hart/u);
  for (const line of ['Leo died', 'Broke up with Leo', 'Leo moved out', "Leo's funeral"]) assert.doesNotMatch(await saw(with_(['2026-12-20', line])), /I live with|Moved in/u, line);
});

test('a job I wrote I lost: its last day, and no other first day in its place', async () => {
  const work: [string, string][] = [['2020-12', 'Started as Designer at Studio Kran'], ['2024-05', 'Left Studio Kran'], ['2024-06', 'Started as Senior Designer at Lumen Studio']];
  const first: [string, string, string?] = ['2024-06-03', 'First day at Lumen', 'Everyone was kind.'];
  const lost = small({ work, notes: [first, ['2026-12-10', 'Lost my job at Lumen']] });
  for (const one of ['What was my last day at Lumen?', 'When did I last change jobs?', 'When did I leave Lumen?', 'Where did I work last?', 'When did I lose my job?']) assert.equal(say(await lost(one)), 'On Dec 10, 2026 I wrote: Lost my job at Lumen', one);
  assert.match(say(await lost('Когда я ушла из Lumen?')), /^10 декабря 2026, мои слова/u);
  assert.match(say(await lost('When did I leave Studio Kran?')), /May 2024/u);
  const still = small({ work, notes: [first] });
  assert.equal(say(await still('What was my last day at Lumen?')), '? My last day there isn’t written here.');
  assert.match(say(await still('What was my last day at Studio Kran?')), /May 2024/u);
  assert.match(say(await still('When did I last change jobs?')), /Lumen Studio/u);
});

test('what is asked in the first days, and what only sounds like it', () => {
  const each = (is: (said: string) => boolean, yes: string[], no: string[]) => {
    assert.deepEqual(yes.filter((one) => !is(one)), []);
    assert.deepEqual(no.filter((one) => is(one)), []);
  };
  each(wantsThem, ['I just want to be with him', 'I want to be with her again', 'Хочу к нему'], ['I want to be with him when he is at the doctor', 'When was I with him?', 'I want to see him on Friday', 'I want to go to Lisbon with him']);
  each(aroundFuneral, ['What should I say at the funeral?', 'How do I tell people Leo died?', 'The funeral is tomorrow', "I'm at the funeral", 'Что сказать на похоронах?', 'Завтра похороны'], ['When was the funeral?', 'Who came to the funeral?', 'Когда были похороны?', 'What did I wear at the wedding?']);
  each(inFirstDays, ['What do I do now?', "I can't sleep", 'How do I go on without him?', 'Что мне теперь делать?'], ['How well did I sleep in May?', 'What do I do for work?', 'What do I do on Sundays?', 'Что мне делать в субботу?']);
  assert.equal(movedOut('Leo moved out'), 'Leo');
  assert.equal(movedOut('Лео съехал'), 'Лео');
  for (const one of ['When did Leo move out?', 'Did Leo move out?', 'We moved to Berlin']) assert.equal(movedOut(one), null, one);
});
