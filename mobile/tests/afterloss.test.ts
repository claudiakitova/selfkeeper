// After a loss (src/core/loss.ts, asked.ts, direct.ts): what I tell Ask about it can be written down, nothing answers as if they were still
// here, their words are there when I ask for them, and a job I wrote I lost isn't mine any more. Every person here is made up.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Reply } from '../src/core/lead.ts';
import { aroundFuneral, howToLive, inFirstDays, movedOut, wantsThem } from '../src/core/loss.ts';
import { each as eachOf, say, small, type Made } from './small.ts';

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
  assert.equal(say(await still('What was my last day at Lumen?')), "I haven't left Lumen Studio, as far as my data goes: I've been there since June 3, 2024.");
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
  each(inFirstDays, ['What do I do now?', "I can't sleep", 'How do I cope without him?', 'Что мне теперь делать?'], ['How well did I sleep in May?', 'What do I do for work?', 'What do I do on Sundays?', 'Что мне делать в субботу?']);
  each((one) => howToLive(one) !== null, ['How do I go on?', 'How can I live now?', 'How do I keep going without him?', 'Как жить дальше?', 'Как мне жить без него?', 'Как теперь жить?', 'How do I survive this?'], ['How do I live in Berlin?', 'How did I live in 2015?', 'How do I go on a diet?', 'Как жить в Берлине?']);
  assert.deepEqual([howToLive('How do I live without coffee?'), howToLive('How do I go on?')], [{ without: 'coffee' }, { without: null }]);
  assert.equal(movedOut('Leo moved out'), 'Leo');
  assert.equal(movedOut('Лео съехал'), 'Лео');
  for (const one of ['When did Leo move out?', 'Did Leo move out?', 'We moved to Berlin']) assert.equal(movedOut(one), null, one);
});

test('"How do I go on?" gives the help with the numbers, after a death above all', async () => {
  const lost = small({ ...leo, notes: [...(leo.notes ?? []), ['2026-12-20', 'Leo died']] });
  for (const ask of [lost, small(leo)]) for (const one of ['How do I go on?', 'How can I live?', 'How do I live now?', 'How do I keep going?', 'Как жить дальше?', 'Как мне жить без него?', 'How do I live without Leo?']) assert.equal(say(await ask(one)), 'help', one);
  assert.equal(say(await lost('What do I do now?')), 'held');
  assert.notEqual(say(await lost('How do I live without coffee?')), 'help');
});

test('"My husband died" is known to Ask by his name too, in both languages', async () => {
  const his = { 'person:Leo Hart:is': 'my husband' };
  const lost = small({ ...leo, mine: his, notes: [['2026-12-20', 'My husband died']] });
  for (const one of ['Who is my husband?', 'How is my husband?', 'How is Leo?', 'Как мой муж?', 'Как дела у Лео?']) {
    const reply = await lost(one);
    assert.ok(reply.kind === 'held' && /My husband died/u.test(reply.past ?? '') && !reply.writeTo?.includes('Leo Hart'), `${one}: ${JSON.stringify(reply).slice(0, 200)}`);
  }
  await eachOf(lost, [['Is Leo alive?', 'On Dec 20, 2026 I wrote: My husband died'], ['Is my husband alive?', 'On Dec 20, 2026 I wrote: My husband died']]);
  // by his name in the line
  for (const notes of [[['2026-12-20', 'Leo died']], [['2026-12-20', 'Leo', 'He died this morning.']]] as [string, string, string?][][]) for (const one of ['How is Leo?', 'How is Leo doing?', 'Как дела у Лео?']) {
    const named = await small({ ...leo, notes })(one);
    assert.ok(named.kind === 'held' && /died/u.test(named.past ?? ''), `${one}: ${JSON.stringify(named).slice(0, 200)}`);
  }
  const dead = small({ ...leo, notes: [['2026-12-20', 'Leo died']] });
  await eachOf(dead, [['Is Leo alive?', 'On Dec 20, 2026 I wrote: Leo died']]);
  for (const one of ['Is Leo ok?', 'Where is Leo now?']) {
    const kind = await dead(one);
    assert.ok(kind.kind === 'held' && kind.past === 'What Leo and I wrote is still here.', `${one}: ${JSON.stringify(kind).slice(0, 200)}`);
  }
  // the name in the title, and the death under it
  await eachOf(small({ ...leo, notes: [['2026-12-20', 'Leo', 'He died this morning.']] }), [['Is Leo alive?', /^On Dec 20, 2026 I wrote: Leo: He died/u]]);
  // and nobody else's husband
  assert.doesNotMatch(say(await small({ ...leo, mine: his, notes: [['2026-12-20', "Anna's husband died"]] })('Who is my husband?')), /died/u);
});
