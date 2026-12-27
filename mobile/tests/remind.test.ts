// "Remind me" (src/core/remind.ts): only what I asked for, on the day I asked, and nothing about someone who has died since, a date I
// hid or a plan I deleted. What stands on a locked phone is a birthday's name, or words I said may stand there.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import type { Known, Sure } from '../src/core/coming.ts';
import { setDateOff } from '../src/core/comesup.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import {
  canBefore, datesAhead, dropReminder, isSaying, lastDayAhead, listed, mayShow, reminderLine, reminderOf, remindersOf, sayingDay, sayingOf, sayings, setReminder, showsAtFirst, toggled, type Before, type Now,
} from '../src/core/remind.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { typedFile, typedFrom, withTyped } from '../src/core/typed.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const TODAY = '2026-12-26';
const now: Now = { day: TODAY, hour: 14 };
const irene: Known = { life: buildLife(photos, [], [], towns, files), files, mine: {}, today: TODAY };
const dates = (known: Known) => datesAhead(known, TODAY, lastDayAhead(TODAY), null);
const find = (all: Sure[], text: string): Sure & { day: string } => {
  const one = all.find((date) => date.text === text);
  assert.ok(one?.day, text);
  return { ...one, day: one.day };
};
const keep = (mine: Mine, words: [string, string | null][]): Mine => words.reduce((all, [key, value]) => withMine(all, key, value), mine);
const remind = (mine: Mine, date: { key: string; day: string }, before: Before[], shown = false) => keep(mine, setReminder(date, before, shown));
const plan = (date: string, title: string, note = ''): Note => ({ id: `k${date}`, date, title, note });
const planned = (notes: Note[], mine: Mine = {}): Known => ({ life: buildLife([], notes, [], towns, new FileLife()), files: new FileLife(), mine, today: TODAY });

test("Anna's birthday, a week before and on the day, at ten in the morning", () => {
  const anna = find(dates(irene), "Anna's birthday");
  const mine = remind({}, anna, ['0', '7'], true);
  assert.deepEqual(reminderOf(mine, anna.key)?.before, ['7', '0']);
  assert.equal(reminderLine(anna.day, { before: ['7', '0'] }, now), 'Reminder on March 6 and March 13');
  assert.deepEqual(sayings(dates(irene), mine, now).map(({ day, hour, title, body }) => [day, hour, title, body]), [
    ['2027-03-06', 10, "In a week: Anna's birthday", 'Saturday, March 13'],
    ['2027-03-13', 10, "Today: Anna's birthday", 'Saturday, March 13'],
  ]);
  // nothing I didn't ask for
  assert.deepEqual(sayings(dates(irene), {}, now), []);
  // the date's words are not kept beside my own
  assert.ok(!Object.entries(mine).some(([key, words]) => /anna/i.test(`${key} ${words}`)));
});

test('the same is told the phone once: its name holds all of it, and changes with what it says', () => {
  const anna = find(dates(irene), "Anna's birthday");
  const [once] = sayings(dates(irene), remind({}, anna, ['7'], true), now);
  const [again] = sayings(dates(irene), remind({}, anna, ['7', '0'], true), { day: '2027-01-02', hour: 8 });
  const [quiet] = sayings(dates(irene), remind({}, anna, ['7'], false), now);
  assert.equal(once.id, again.id);
  assert.notEqual(once.id, quiet.id);
  assert.ok(isSaying(once.id) && !isSaying('something else'));
});

test('someone who died, someone I keep out, a date I hid: the phone says nothing, and the list says why', () => {
  const grandpa = find(dates(irene), 'Grandpa turns 94');
  const mine = remind({}, grandpa, ['1'], true);
  assert.equal(sayings(dates(irene), mine, now).length, 1);
  for (const [key, words] of [[mineKey.personGone('Grandpa'), 'May 2027'], [mineKey.personQuiet('Grandpa'), 'yes'], setDateOff(grandpa, true), [mineKey.care(grandpa.day.slice(0, 7)), 'yes']] as [string, string][]) {
    const later = { ...irene, mine: withMine(mine, key, words) };
    if (key.startsWith('care:')) continue; // a birthday in a time I handle with care is Today's own rule (coming.test.ts)
    assert.deepEqual(sayings(dates(later), later.mine, now), [], key);
    const [row] = listed(dates(later), later.mine, now);
    assert.deepEqual([row.here, row.text], [false, 'A date on Jun 18, 2027'], key);
    assert.doesNotMatch(row.line, /\.$/);
  }
});

test('a plan I move takes its reminder along, and one I delete takes it away', () => {
  const [visa] = dates(planned([plan('2027-01-20', 'Pick up the visa')]));
  const mine = remind({}, { key: visa.key, day: '2027-01-20' }, ['1']);
  const moved = planned([{ ...plan('2027-01-20', 'Pick up the visa'), date: '2027-02-03' }], mine);
  assert.deepEqual(sayings(dates(moved), mine, now).map(({ day }) => day), ['2027-02-02']);
  assert.deepEqual(sayings(dates(planned([], mine)), mine, now), []);
});

test('only what is still to come can be chosen', () => {
  assert.deepEqual(canBefore('2027-03-13', now), ['30', '7', '1', '0']);
  assert.deepEqual(canBefore('2027-01-02', now), ['1', '0']); // a week before is today, and ten o'clock is over
  assert.deepEqual(canBefore('2027-01-02', { day: TODAY, hour: 9 }), ['7', '1', '0']);
  assert.deepEqual(canBefore(TODAY, now), []);
  assert.deepEqual(canBefore(null, now), []); // known only by its month
  assert.equal(sayingDay('2027-05-31', '30'), '2027-04-30');
  assert.equal(sayingDay('2027-03-30', '30'), '2027-02-28');
  assert.deepEqual(toggled(['7'], '0'), ['7', '0']);
  assert.deepEqual(toggled(['7', '0'], '7'), ['0']);
});

test('what stands on a locked phone', () => {
  const anna = find(dates(irene), "Anna's birthday");
  const mine: Pick<Sure, 'text' | 'why' | 'birthday'> = { text: 'Interview at the bakery', why: '', birthday: false };
  assert.equal(showsAtFirst({}, anna, false), true); // a birthday by its name
  assert.equal(showsAtFirst({}, anna, true), false); // with the app's lock on, only when I say so
  assert.equal(showsAtFirst({}, mine, false), false); // my own words, only when I say so
  assert.equal(showsAtFirst(remind({}, anna, ['1'], true), mine, false), false); // also when a birthday, or another plan, says its name
  assert.deepEqual(sayingOf({ text: mine.text, day: '2027-01-20' }, '1', false), { title: 'Tomorrow: a date I want to remember', body: 'A tap shows which one' });
  // what is hard is never said there, whatever I chose for another one, and still reminds me
  for (const text of ['Chemo', 'Court date', "Grandpa's funeral", 'Therapy at 5', 'Операция']) {
    assert.equal(mayShow({}, { text, why: '' }), false, text);
    const known = planned([plan('2027-01-20', text)]);
    const all = sayings(dates(known), remind({}, { key: dates(known)[0].key, day: '2027-01-20' }, ['1'], true), now);
    assert.deepEqual(all.map(({ title }) => title), ['Tomorrow: a date I want to remember'], text);
  }
  assert.equal(mayShow({}, { text: 'Dinner', why: 'After the biopsy' }), false);
});

test('an iPhone keeps 64: the nearest 60 are told', () => {
  const notes = Array.from({ length: 90 }, (_, i) => ({ ...plan('2027-02-01', `Plan ${i}`), id: `p${i}`, date: `2027-0${2 + Math.floor(i / 28)}-${String((i % 28) + 1).padStart(2, '0')}` }));
  const known = planned(notes);
  const mine = dates(known).reduce((all, date) => remind(all, { key: date.key, day: date.day as string }, ['1']), {} as Mine);
  const all = sayings(dates(known), mine, now);
  assert.equal(remindersOf(mine).length, 90);
  assert.equal(all.length, 60);
  assert.equal(all[0].day, '2027-01-31');
});

test('turned off, and back from my own file on another phone', () => {
  const anna = find(dates(irene), "Anna's birthday");
  const mine = remind({}, anna, ['1'], true);
  assert.deepEqual(keep(mine, dropReminder(reminderOf(mine, anna.key)!.id)), {});
  assert.deepEqual(keep(mine, setReminder(anna, [], true)), {});
  const page = typedFile({ mine, notes: [], homes: [] }, [], null, TODAY);
  assert.doesNotMatch(page.slice(0, page.indexOf('<script')), /remind/i); // a mark says nothing to a reader
  const back = typedFrom(page);
  assert.ok(back);
  assert.deepEqual(sayings(dates(irene), withTyped({ mine: {}, notes: [], homes: [] }, back).typed.mine, now).map(({ title }) => title), ["Tomorrow: Anna's birthday"]);
});

test('the app takes in only the parts that work on the phone, asks for no messages from a server, and leaves Android out', () => {
  const code = read('../src/data/remind.ios.ts').toString('utf8');
  assert.doesNotMatch(code, /from 'expo-notifications'|PushToken|Registration/);
  const app = JSON.parse(read('../app.json').toString('utf8')).expo;
  assert.deepEqual(app.plugins.find((one: unknown) => Array.isArray(one) && one[0] === 'expo-notifications')?.[1], { enableRemoteNotifications: false });
  assert.deepEqual(JSON.parse(read('../package.json').toString('utf8')).expo.autolinking.android.exclude, ['expo-notifications', 'expo-application']); // the second one only comes with the first, and asks Google Play where I found the app
});
