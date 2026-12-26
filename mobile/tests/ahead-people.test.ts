// What waits for a word from me (src/core/ahead-people.ts): the card on Me, the rows on People, and the made-up life.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { noDayToday, plansNow, readPeople, sampleEvenings, timesNow, writeToday, yearNow, type Given } from '../src/core/ahead-people.ts';
import { buildLife } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { eveningsFree } from '../src/core/noday.ts';
import { quietKept } from '../src/core/people.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { hideWriting, openings, silenceWords, whereWeStopped } from '../src/core/silence.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const irene = (mine: Mine = {}, today = '2026-12-25'): Given => ({ life, files, mine, ends: null, today, sample: true });

test('Irene has someone to write to and two plans with no day, whenever her life is opened', () => {
  for (const today of ['2026-12-25', '2027-03-03', '2028-07-01']) {
    assert.deepEqual(writeToday(irene({}, today)), { key: 'write', title: 'Write to Daniel Ross', detail: 'We last wrote in June 2024.', button: 'Ask Daniel something', to: '/silence', params: { name: 'Daniel Ross' }, hide: hideWriting('Daniel Ross', 'Daniel', today) }, today);
    assert.deepEqual(plansNow(readPeople(irene({}, today))).map(({ title }) => title), ['The exhibition with Grandpa', 'Coffee with Nina'], today);
  }
  const { hide, ...plan } = noDayToday(irene())!;
  assert.deepEqual([hide?.kind, hide?.id, hide?.part], ['noday', '2026-11-24:exhibition:Grandpa', 'gone']);
  assert.deepEqual(plan, { key: 'noday', title: 'The exhibition with Grandpa has no day yet', detail: 'We said it on November 24.', button: 'Pick a day', to: '/noday', params: { id: '2026-11-24:exhibition:Grandpa' } });
  assert.equal(noDayToday(irene({}, '2027-03-03'))?.detail, 'We said it on November 24, 2026.');
});

test('her page: where they stopped, ways to begin, and the count beside its list', () => {
  const now = readPeople(irene());
  assert.deepEqual(whereWeStopped(now, 'Daniel Ross').map(({ text }) => text), ['The bike is fixed! Now I only need a reason to ride it']);
  assert.equal(openings(now, life.people.find(({ name }) => name === 'Daniel Ross')!)[0], 'Do you still ride a bike?');
  const times = timesNow(now);
  assert.deepEqual([times.times.length, times.sameDay, times.later], [14, 8, 5]);
  assert.match(silenceWords(times)!.words, /14 times.* 8 answered the same day\.$/);
  assert.match(silenceWords(times)!.note, /^5 more wrote back later\. One time there is no answer in my chats\./);
  assert.ok(yearNow(now)?.often && yearNow(now)?.some);
  for (const today of ['2026-12-25', '2027-06-14']) assert.equal(eveningsFree(sampleEvenings(today), today).length, 4);
});

test('no number stands beside a name on the card, and what I mark takes it off and brings it back', () => {
  assert.ok(!/\d+ times|answered|in ten|%/.test(JSON.stringify(writeToday(irene()))));
  const quiet = Object.fromEntries(quietKept({}, 'Daniel Ross', true, '2027-01-05').filter(([, words]) => words)) as Mine;
  assert.equal(writeToday(irene(quiet)), null);
  assert.equal(writeToday(irene({ [mineKey.personGone('Daniel Ross')]: 'yes' })), null);
  assert.equal(writeToday(irene({ [mineKey.part('letter', 'Daniel Ross', 'on')]: '2026-12-25' })), null);
  const id = '2026-11-24:exhibition:Grandpa';
  assert.equal(noDayToday(irene({ [mineKey.part('noday', id, 'offered')]: '2026-12-29' }))?.title, 'Coffee with Nina has no day yet');
  assert.equal(noDayToday(irene({ [mineKey.part('noday', id, 'gone')]: 'yes', [mineKey.personQuiet('Nina Vogel')]: 'yes' })), null);
});

test('her made-up lines are in nobody else’s life, and an empty life has nothing', () => {
  const mine = readPeople({ ...irene(), sample: false });
  assert.equal(mine.files, files);
  assert.deepEqual(plansNow(mine), []);
  assert.equal(readPeople(irene()).files, readPeople(irene()).files, 'put together once');
  const none = { life: buildLife([], [], [], towns), files: new FileLife(), mine: {}, ends: null, today: '2026-12-25', sample: false };
  assert.deepEqual([writeToday(none), noDayToday(none), yearNow(readPeople(none))], [null, null, null]);
});
