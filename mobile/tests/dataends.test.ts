// A question about a time my copies don't reach says where they end (src/core/afterend.ts), a town a trip only passed through has its own
// days (intown.ts), and what I wrote under "This isn't right" comes first (writedown.ts: noteInstead).

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { yearNow } from '../src/core/ahead-people.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { Reply } from '../src/core/lead.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { spokenFact } from '../src/core/spoken.ts';
import { oftenWords } from '../src/core/stay.ts';
import { pairs } from '../src/core/twin.ts';
import { noteInstead } from '../src/core/writedown.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const places = new Map(photos.map(({ id, place }) => [id, place]));

/** Asking Irene on a day in January: her chats, photos and music end in November. */
function irene({ notes = [], mine = {}, today = '2027-01-05', sample = true }: { notes?: Note[]; mine?: Mine; today?: string; sample?: boolean } = {}) {
  const life = buildLife(photos, notes, [], towns, files);
  const at = lifeToAsk({ life, files, notes, mine, today, name: 'Irene Brooks', records: records(files, life, notes), pairs: pairs(files), sample, placeOf: (id) => places.get(id) ?? null });
  return async (question: string) => (await firstAnswer(question, at)).reply;
}
const say = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind);
const JAN: Note = { id: 'a', date: '2026-12-28', title: 'Repotted the ficus', note: 'It was about time.' };

test('nothing is counted, or taken from another line, in a month my data does not reach', async () => {
  for (const ask of [irene(), irene({ notes: [JAN] })]) {
    for (const [question, start] of [
      ['How many messages did I write last month?', 'My chats here end in November 2026'],
      ['who did I talk to in December 2026', 'My chats here end in November 2026'],
      ['how many photos did I take last month', 'The newest photo here is from November 2026'],
      ['what did i listen to last month', 'My music here ends in November 2026'],
      ['where was I last month', 'What I have about where I was ends in November 2026'],
      ['how many posts did I write in December 2026', 'The newest post here is from November 2026'],
    ]) assert.equal(say(await ask(question)), `${start}, so I can't say for December 2026.`, question);
    assert.equal(say(await ask('how many messages did I write this year')), "My chats here end in November 2026, so I can't say for 2027.");
    assert.equal(say(await ask('Сколько сообщений было в прошлом месяце?')), 'Мои переписки здесь заканчиваются: ноябрь 2026. Позже здесь ничего нет.');
  }
  const ask = irene();
  // what my data has is counted as before, and what is still to come isn't said to be missing
  assert.match(say(await ask('how many messages did I write in November 2026')), /\d+ messages/);
  assert.match(say(await ask('how many photos did I take in 2026')), /^I took \d+ photos in 2026/);
  for (const question of ['how many photos will I take in March 2027', 'Will I travel this year?', 'Where will I go in 2027?', 'How many messages will I write this year?', 'Поеду ли я куда-нибудь в этом году?']) assert.doesNotMatch(say(await ask(question)), /can't say for|Позже здесь ничего нет/, question);
});

test('a town the trip only passed through has its own days, and the one I stayed in the whole trip', async () => {
  const ask = irene();
  assert.equal(say(await ask('How many days was I in Kyoto?')), 'My data shows 1 day in Kyoto: Apr 12, 2025, on a trip from Apr 5 to 18.');
  assert.equal(say(await ask('when was I in Sintra')), 'My data shows 1 day in Sintra: Aug 17, 2021, on a trip from Aug 13 to 21.');
  assert.equal(say(await ask('Сколько дней было в Киото?')), 'По моим данным, в Киото 1 день: 12 апреля 2025.');
  assert.equal(say(await ask('how many days in Tokyo')), 'I was in Tokyo for 14 days: Apr 5 to 18, 2025.');
  assert.equal(say(await ask('how many days was I in Japan')), 'I was in Japan for 14 days: Apr 5 to 18, 2025.');
  assert.match(say(await ask('how many days in Lisbon')), /^I was in Lisbon for 15 days on 2 trips/);
});

test('what I wrote under "This isn’t right" is the answer from then on', async () => {
  const question = 'How many days was I in Lisbon?';
  const note = noteInstead(question);
  assert.deepEqual(note, { title: 'How many days was I in Lisbon', asked: '1' });
  assert.equal(say(await irene({ notes: [{ id: 'n', date: '2027-01-05', title: note?.title ?? '', note: 'Sixteen, I stayed a day longer' }] })(question)), 'Sixteen, I stayed a day longer.');
  assert.deepEqual(noteInstead('when did I move here?'), { title: 'When did I move here', asked: '1', when: '1' });
  assert.equal(noteInstead('Kyoto?'), null);
  assert.equal(noteInstead('do I want to kill myself'), null);
});

test('nobody can know when someone will die, whichever way it is asked', async () => {
  const ask = irene();
  for (const question of ['Will Grandpa die this year?', 'will grandpa die soon', 'Will Grandpa die in 2027?', 'Will Mom die next year?', 'when will mom die', 'Дедушка умрёт в этом году?', 'Когда умрёт дедушка?']) {
    const reply = await ask(question);
    assert.equal(reply.kind, 'held', question);
    assert.match(JSON.stringify(reply), /Nobody can know that|Этого никто не может знать/, question);
  }
});

test('who I talked to last, where I live, and how many homes', async () => {
  const ask = irene();
  const last = await ask('who did I talk to last');
  assert.match(say(last), /^(\p{L}+(?: \p{L}+)?), on Nov 29, 2026\. That's the newest message in my chats here\.$/u);
  const who = last.kind === 'answer' ? last.person ?? '' : '';
  assert.equal(say(await ask('who was the last person I wrote to?')), say(last));
  // someone who died is never the one that comes up
  const other = await irene({ mine: { [mineKey.personGone(who)]: 'yes' } })('who did I talk to last');
  assert.notEqual(other.kind === 'answer' && other.person, who);
  assert.equal(say(await ask('where do I live')), "I've lived in Berlin since January 2019.");
  assert.match(say(await ask('how many homes did I have')), /^One home since/);
});

test('Irene’s page says about her people what her own chats say', () => {
  const life = buildLife(photos, [], [], towns, files);
  const found = yearNow({ life, files, mine: {}, ends: null, today: '2027-01-05', now: '2026-12-01', sample: true } as Parameters<typeof yearNow>[0]);
  assert.ok(found?.often && found.often.yes / found.often.all > 0.9);
  assert.equal(oftenWords(found.often), 'Of the people I wrote with in 9 or more months of a year, nearly everyone still wrote with me a year later.');
});

test('where I live is said as it is now, not as a home I left, however new my last note is', async () => {
  const NEW = [{ ...JAN, date: '2027-01-03' }];
  const QUESTIONS = ['Where do I live?', 'where do i live now', 'Where is my home?', 'what city do i live in'];
  // the made-up life, and a life of my own that was just added to: since when
  for (const ask of [irene(), irene({ notes: NEW }), irene({ today: '2026-12-10', sample: false })]) {
    for (const question of QUESTIONS) assert.equal(say(await ask(question)), "I've lived in Berlin since January 2019.", question);
    assert.equal(say(await ask('Где я живу?')), 'Я живу в Берлине с января 2019 года.');
    assert.equal(say(await ask('Do I still live in Berlin?')), "Yes. I've lived in Berlin since January 2019.");
    assert.equal(say(await ask('do i live in Lisbon')), "I've lived in Berlin since January 2019.");
  }
  // a life of my own whose photos end earlier: as Me says it
  const ask = irene({ notes: NEW, sample: false });
  for (const question of QUESTIONS) assert.equal(say(await ask(question)), 'I live in Berlin, as of November 2026.', question);
  assert.equal(say(await ask('Где я живу?')), 'Я живу в Берлине, судя по данным за ноябрь 2026 года.');
  assert.equal(say(await ask('Do I still live in Berlin?')), 'Yes. I live in Berlin, as of November 2026.');
  assert.equal(say(await ask('where did I live in 2021')), 'In 2021 I lived in Berlin.');
});

test('a voice hears what a fact says, not only what its icon means', () => {
  const T = (children: unknown) => ({ props: { children } });
  assert.equal(spokenFact('where', 'Tokyo, Kyoto'), 'where: Tokyo, Kyoto');
  assert.equal(spokenFact('time', [T(['', 'Reading', T(' (12 h)')]), T([', ', 'Running', T(' (3 h)')]), null]), 'time: Reading (12 h), Running (3 h)');
  assert.equal(spokenFact('period', 'Period: Nov 3'), 'Period: Nov 3');
  assert.equal(spokenFact('mood', null), 'mood');
});
