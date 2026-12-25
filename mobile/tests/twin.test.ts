// The twin on the phone against twin.py on the computer (fixture demo-twin.json): the same past replies for the same
// message, the same notes on how Irene writes, the same words sent to a model, and the same check of what it writes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { records, type Entry } from '../src/core/ask.ts';
import { buildLife } from '../src/core/life.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, latestReplies, readFiles, type Reply } from '../src/core/readers.ts';
import { askedWords, checked, draft, first, FIRST_SYSTEM, latest, loose, pairs, similar, SYSTEM, tokens, voice, type Pair } from '../src/core/twin.ts';
import { boxWords } from '../src/ui/ask/box.ts';
import { dateIn, FROM_MY_NUMBERS, kindName, langOf, lifeWords, nextQuestions, opens, twinWords, unbroken } from '../src/ui/ask/say.ts';
import { exportEntries, irene2025 } from './walk.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const want = JSON.parse(read('fixtures/demo-twin.json').toString());
const photos = JSON.parse(read('fixtures/demo-photos.json').toString()).photos;

async function irene(): Promise<{ found: Pair[]; life: Entry[] }> {
  const files = new FileLife();
  await readFiles(await exportEntries(await irene2025(), files.skipped), [], towns, files);
  return { found: pairs(files), life: records(files, buildLife(photos, [], [], towns, files), [], false) };
}

test('the same past replies for the same message as the computer', async () => {
  const { found } = await irene();
  const numbered = (some: Pair[]) => some.map((pair) => found.indexOf(pair));
  assert.equal(found.length, want.count);
  assert.deepEqual(numbered(latest(found)), want.latest);
  for (const { message, person, tokens: words, similar: close, loose: closest, draft: shown } of want.messages) {
    assert.deepEqual(tokens(message), words, message);
    assert.deepEqual(numbered(similar(found, message, person)), close, message);
    assert.deepEqual(numbered(loose(found, message, person)), closest, message);
    const result = await draft(found, [], message, undefined, person);
    assert.ok(result.kind === 'found');
    assert.deepEqual({ examples: numbered(result.examples), loose: result.loose ?? false, language: result.language ?? null }, shown, message);
  }
  const first = similar(found, 'See you at 7?')[0];
  assert.deepEqual([first.person, first.reply.split('\n')[0]], ['Leo Hart', "yes! I'll bring wine"]);
});

test('when no message is close enough, the closest ones that share a word, marked loose', async () => {
  const { found, life } = await irene();
  const result = await draft(found, life, 'Hey! Shall we get coffee next month?', undefined, 'Anna Berg');
  assert.ok(result.kind === 'found' && result.loose === true);
  assert.ok(result.kind === 'found' && result.examples.some((pair) => pair.reply === 'yes! the usual place at 11?'));
  assert.deepEqual(await draft(found, life, 'hey!'), { kind: 'found', examples: [] }); // a greeting isn't a shared word
  const how = await draft(found, life, 'how are you?');
  assert.ok(how.kind === 'found' && how.examples.length > 0 && !how.loose); // close enough: not marked
  const sent: string[] = [];
  const written = await draft(found, life, 'Hey! Shall we get coffee next month?', async (_, asked) => (sent.push(asked), 'yes'), 'Anna Berg');
  assert.ok(written.kind === 'written' && written.loose === true);
  assert.ok(sent[0].includes('They replied: yes! the usual place at 11?')); // the model gets the closest ones too
  // a greeting no message I answered has doesn't hold a message back: this one is close, not loose
  assert.equal(similar(found, 'Hey! Are you free for coffee on Saturday?')[0].reply, 'yes! the usual place at 11?');
});

test('a Russian message finds my replies to English ones, and says so (testers, Dec 13, 2026)', async () => {
  const { found } = await irene();
  for (const [russian, english, reply] of [
    ['Ты покормила Пикселя?', 'Did you feed Pixel?', 'twice. she says it was once'],
    ['Ты дома?', 'Are you home?', 'ten minutes away'],
    ['Как дела на работе?', 'How is work?', 'busy, but I like it'],
    ['Кофе в субботу?', 'Coffee on Saturday?', 'yes! the usual place at 11?'],
    ['КАК ДЕЛА НА РАБОТЕ', 'How is work?', 'busy, but I like it'],
  ]) {
    const shown = await draft(found, [], russian);
    assert.ok(shown.kind === 'found', russian);
    assert.equal(shown.examples[0].reply, reply, russian);
    assert.deepEqual([shown.loose, shown.language], [undefined, 'en'], russian);
    const same = await draft(found, [], english);
    assert.ok(same.kind === 'found' && same.language === undefined, english);
  }
  assert.deepEqual(tokens('С днём рождения!!'), tokens('Happy birthday!!'));
  assert.deepEqual(tokens('С днем рождения!!'), tokens('С днём рождения!!')); // ё or е
  const night = await draft(found, [], 'Good night, honey');
  assert.ok(night.kind === 'found' && !night.language);
  assert.deepEqual(night.examples.slice(0, 2).map((pair) => pair.said), ['Good night, my dear', 'Спокойной ночи']); // the same language first
  assert.equal(askedWords(found, 'Пиксель поел?')[0], 'pixel'); // a name in the other alphabet
});

test('how she writes is counted the same way', async () => {
  const { found } = await irene();
  assert.deepEqual(voice(found), want.voice);
  for (const { replies, voice: lines } of want.voices) assert.deepEqual(voice(replies.map((reply: string) => ({ reply }))), lines);
});

test('a model is sent the same words, whole and cut to a phone', async () => {
  const { found, life } = await irene();
  const sent: Record<string, string> = {};
  const whole = await draft(found, life, 'When did you meet Leo?', async (system, asked) => {
    Object.assign(sent, { system, prompt: asked });
    return "in 2021, at Anna's party";
  }, 'Anna Berg', [['hi', 'hey'], ['how are you', 'good, you?']]);
  assert.equal(sent.system, want.system);
  assert.equal(sent.system, SYSTEM);
  assert.equal(sent.prompt, want.prompt);
  assert.equal(whole.kind, 'written');
  if (whole.kind === 'written') {
    assert.deepEqual(
      { kind: whole.kind, text: whole.text, examples: whole.examples.map((pair) => found.indexOf(pair)), records: whole.records.map((entry) => [entry.day, entry.kind, entry.text]) },
      want.written,
    );
  }
  const talk: [string, string][] = [['one', '1'], ['two', '2'], ['three', '3'], ['four', '4']];
  await draft(found, life, 'See you at 7?', async (_, asked) => (sent.short = asked) && 'yes', 'Leo Hart', talk, [...SYSTEM].length + 700);
  assert.equal(sent.short, want.short);
  await draft(found, life, 'zzz', async (_, asked) => (sent.unknown = asked) && 'yes');
  assert.equal(sent.unknown, want.unknown);
});

test('a reply keeps only what the model was given', async () => {
  for (const { written, evidence, text } of want.checks) assert.equal(checked(written, evidence), text, written);
  const { found, life } = await irene();
  assert.deepEqual(await draft([], life, 'Lunch?'), { kind: 'nothing' });
  assert.equal((await draft(found, life, 'See you at 7?')).kind, 'found');
  assert.deepEqual(await draft(found, life, 'zzz'), { kind: 'found', examples: [] });
  assert.equal((await draft(found, life, 'See you at 7?', async () => 'at 9:30, with 12 friends')).kind, 'unchecked');
});

test('a pause splits a run of messages: my reply goes with the last burst only', () => {
  const life = new FileLife();
  life.conversation('Bo', [
    ['2021-05-01', false, 'Yes, after 8', 0], ['2021-05-01', false, 'Look at this view', 3600], ['2021-05-01', false, 'the lake!', 4000],
    ['2021-05-01', true, 'wow', 4100], ['2021-05-01', true, 'later: home now', 9000],
  ]);
  life.conversation('Zoë', [ // no time of day: what one side writes that day is one message
    ['2021-05-01', false, 'Yes, after 8', null], ['2021-05-01', false, 'Look at this view', null],
    ['2021-05-01', true, 'wow', null], ['2021-05-01', true, 'so pretty', null],
  ]);
  assert.deepEqual(life.replies, [
    ['2021-05-01', 'Bo', 'Look at this view\nthe lake!', 'wow'],
    ['2021-05-01', 'Zoë', 'Yes, after 8\nLook at this view', 'wow\nso pretty'],
  ]);
});

test('the phone keeps the latest replies, in the order found', () => {
  const many: Reply[] = Array.from({ length: 50 }, (_, n) => [`20${String(n % 20).padStart(2, '0')}-01-01`, 'Leo', 'hi', String(n)]);
  assert.deepEqual(latestReplies(many, 3), [many[19], many[38], many[39]]);
  assert.equal(latestReplies(many, 50), many);
});

test('the reply box stays a reply box until I close it, and the screen says which mode it is in', () => {
  // without the phone's own AI nothing is drafted, so no word says it is (the button on a person's page says the same)
  assert.equal(boxWords({ mode: 'reply', person: 'Leo Hart', drafted: 0, asked: 0 }).title, 'Help me answer');
  const reply = boxWords({ mode: 'reply', writes: true, person: null, drafted: 0, asked: 0 });
  assert.deepEqual([reply.title, reply.placeholder, reply.action, reply.returnKey], ['Draft my reply', 'Paste the message I got', 'Show how I’d answer', 'go']);
  assert.equal(boxWords({ mode: 'reply', person: 'Leo Hart', drafted: 0, asked: 0 }).placeholder, 'Paste what Leo Hart wrote');
  // after a draft (and after a question asked before it) the box is still for a message
  for (const asked of [0, 2]) {
    const after = boxWords({ mode: 'reply', writes: true, person: 'Leo Hart', drafted: 1, asked });
    assert.deepEqual([after.title, after.placeholder], ['Draft my reply', 'Paste another message']);
  }
  // closed with the x: Ask at once, even before a question
  const ask = boxWords({ mode: 'ask', person: 'Leo Hart', drafted: 1, asked: 0 });
  assert.deepEqual([ask.title, ask.placeholder, ask.action], ['Ask', 'Ask something else', 'Ask']);
  assert.equal(boxWords({ mode: 'ask', person: null, drafted: 0, asked: 0 }).placeholder, 'Ask about my life');
  // at the phone's largest text the field holds about nine letters: the hint is short there, and the name for a screen reader stays
  for (const asked of [0, 2]) {
    const big = boxWords({ mode: 'ask', person: null, drafted: 0, asked, large: true });
    assert.ok(big.placeholder.startsWith('Ask') && big.placeholder.length <= 9, big.placeholder);
    assert.equal(big.label, 'My question');
  }
  // nothing is ever sent: no mode names its button "Send"
  for (const mode of ['ask', 'reply', 'first'] as const) {
    for (const drafted of [0, 1]) {
      const words = boxWords({ mode, person: null, drafted, asked: 0 });
      assert.notEqual(words.action, 'Send');
      if (mode !== 'ask') assert.notEqual(words.placeholder, 'Ask something else');
    }
  }
});

test('the words around a result are in the language of the question or the message (testers, Dec 13, 2026)', () => {
  assert.equal(langOf('Кофе в субботу?'), 'ru');
  assert.equal(langOf('Did you feed Pixel?'), 'en');
  const ru = twinWords('ru', 'AI', { language: 'en' });
  assert.equal(ru.heading, 'Мои ответы на такие сообщения, на английском');
  assert.equal(twinWords('ru', 'AI', { loose: true }).heading, 'Мои ответы на самые похожие сообщения');
  assert.equal(twinWords('en', 'AI', { loose: true, language: 'ru' }).heading, 'The closest messages I answered, in Russian');
  assert.equal(twinWords('en', 'AI').heading, 'What I answered to messages like this');
  // when nothing is found, say what the twin looks for
  assert.match(twinWords('en', 'AI').lookFor, /^I look for messages like this one that I answered before\./);
  assert.ok(/[а-я]/.test(twinWords('ru', 'AI').never) && /[а-я]/.test(twinWords('ru', 'AI').lookFor));
  assert.equal(twinWords('ru', 'AI').answered(dateIn('ru', 'Nov 22, 2024')), 'Мой ответ, 22 ноября 2024');
  const life = lifeWords('ru', 'AI');
  assert.deepEqual([life.best, life.others, life.numbers], ['Лучшее совпадение', 'Другие совпадения', FROM_MY_NUMBERS.ru]);
  assert.equal(life.outside('июнь–август 2026'), 'Ничего за июнь–август 2026');
  assert.equal(life.ends('август 2025'), 'Последний месяц в моих данных: август 2025. Это самое позднее.');
  assert.equal(lifeWords('en', 'AI').ends('August 2025'), 'My data ends in August 2025. These are the latest.');
  assert.equal(life.meant([['лисабоне', 'лиссабоне']]), 'Поиск: «лиссабоне» вместо «лисабоне».');
  assert.deepEqual(nextQuestions('ru', '2020-03').map(([q]) => q), ['Что ещё было в марте 2020?', 'Какое у меня было настроение в марте 2020?', 'С кем была переписка в марте 2020?']);
  assert.equal(nextQuestions('ru', '2021')[0][0], 'Что ещё было в 2021 году?');
  assert.equal(nextQuestions('en', '2020-03')[0][0], 'What else happened in March 2020?');
  for (const lang of ['en', 'ru'] as const) for (const words of [lifeWords(lang, 'AI'), twinWords(lang, 'AI')]) assert.ok(!JSON.stringify(words).includes('—'));
  // the lines under a Russian answer: their dates and kinds in Russian too
  assert.equal(dateIn('ru', 'Mar 2020'), 'март 2020');
  assert.deepEqual([kindName('ru', 'calendar'), kindName('en', 'calendar'), kindName('en', 'time')], ['календарь', 'calendar', 'time tracker']);
});

test('a line with a day opens that day, a month line the month (testers, Dec 13, 2026)', () => {
  assert.equal(opens({ day: '2020-03-13', kind: 'calendar', text: "Anna's birthday" }).path, '/day/2020-03-13');
  assert.equal(opens({ day: '2025-04-05', kind: 'trip', text: 'Trip to Tokyo, Kyoto (Japan)' }).path, '/trip/2025-04-05');
  assert.equal(opens({ day: '2020-03', kind: 'messages', text: 'Anna Berg 54' }).path, '/month/2020-03');
  assert.equal(opens({ day: '2020', kind: 'searches', text: 'x' }).path, '/year/2020');
  assert.equal(opens({ day: '2021-03-14', kind: 'person', text: 'Leo Hart: first message Mar 14, 2021' }).path, '/person/Leo%20Hart');
});

test('writing first shows how I wrote to them last, and a model drafts from that, as on the computer', async () => {
  const { found } = await irene();
  const numbered = (some: Pair[]) => some.map((pair) => found.indexOf(pair));
  const sent: Record<string, string> = {};
  const opened = await first(found, want.first.person, async (system, asked) => (Object.assign(sent, { system, asked }), 'hey! long time. lunch soon?'));
  assert.equal(sent.system, want.first.system);
  assert.equal(sent.system, FIRST_SYSTEM);
  assert.equal(sent.asked, want.first.prompt);
  assert.ok(opened.kind === 'written');
  assert.equal(opened.text, want.first.text);
  assert.deepEqual(numbered(opened.examples), want.first.examples);
  const mom = await first(found, 'mom');
  assert.ok(mom.kind === 'found');
  assert.deepEqual(numbered(mom.examples), want.first.mom);
  assert.deepEqual(await first(found, 'Nobody'), { kind: 'nothing' });
  assert.equal((await first(found, 'Daniel Ross', async () => 'lunch on the 12th?')).kind, 'unchecked');
});

test('the box in write-first mode says I write first, and a pasted answer turns it into a reply', () => {
  assert.equal(boxWords({ mode: 'first', person: 'Daniel Ross', drafted: 0, asked: 0 }).title, 'How I wrote to Daniel Ross');
  const opening = boxWords({ mode: 'first', writes: true, person: 'Daniel Ross', drafted: 0, asked: 0 });
  assert.deepEqual([opening.title, opening.placeholder], ['Write first', 'When Daniel Ross answers, paste it here']);
  assert.equal(boxWords({ mode: 'first', writes: true, person: 'Daniel Ross', drafted: 1, asked: 0 }).title, 'Draft my reply');
});

test('a time slept is not broken across lines in an answer', () => {
  assert.equal(unbroken('I slept more in 2025: 7 h 19 min a night, against 7 h 7 min in 2024.'), 'I slept more in 2025: 7\u00a0h\u00a019\u00a0min a night, against 7\u00a0h\u00a07\u00a0min in 2024.');
  assert.equal(unbroken('в среднем 7 ч 19 мин за ночь'), 'в среднем 7\u00a0ч\u00a019\u00a0мин за ночь');
  assert.equal(unbroken('5 minutes later'), '5 minutes later');
});
