// What comes up by itself: each kind on or off, one memory and one date taken out for good, and everything I hid in one list to bring back.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { offNow, readPeople } from '../src/core/ahead-people.ts';
import { hiddenDates, sureDates } from '../src/core/coming.ts';
import { changesOff, COMES_UP, comesUp, dateId, dateKey, dateOff, datesOff, dayOff, daysOff, fromCalendar, sameOff, setChangesOff, setComesUp, setDateOff, setDayOff, setSameOff } from '../src/core/comesup.ts';
import { hiddenElsewhere, hiddenThings } from '../src/core/hidden.ts';
import { letGo } from '../src/core/letgo.ts';
import { buildLife } from '../src/core/life.ts';
import { meCard } from '../src/core/me-ahead.ts';
import { mineKey, withMine, type Mine } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { askLife, homesNotAsked, putOff, pickQuestion, questionById, TIRED_DAYS, undoPutOff } from '../src/core/questions.ts';
import { joining, skipKey } from '../src/core/same.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { hideWriting, silentToday, type Know } from '../src/core/silence.ts';
import { aboutTheApp } from '../src/core/theapp.ts';
import { marksOf, memories, memoryOf, yearLines } from '../src/core/thisday.ts';
import { addDays, when } from '../src/core/dates.ts';
import { shorten } from '../src/core/story.ts';
import { upcoming } from '../src/core/today.ts';

const TODAY = '2027-01-05';
const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
const life = buildLife(photos, [], [], towns, files);
const keep = (mine: Mine, writes: readonly (readonly [string, string | null])[]): Mine => writes.reduce((now, [key, words]) => withMine(now, key, words), mine);

test('everything comes up until I say no, and comes back when I say yes', () => {
  for (const what of COMES_UP) {
    assert.equal(comesUp({}, what), true);
    const off = keep({}, [setComesUp(what, false)]);
    assert.equal(comesUp(off, what), false);
    assert.deepEqual(COMES_UP.filter((one) => !comesUp(off, one)), [what]);
    assert.deepEqual(keep(off, [setComesUp(what, true)]), {});
    assert.notEqual(marksOf(off), marksOf({}), 'the pages see that it changed');
  }
});

test('a day I said "Not this one" to is no memory anymore, on Me and on Today, and nothing else changes', () => {
  const told = memories(life, TODAY, undefined, files.replies, {}).cards;
  assert.ok(told.length > 1);
  const mine = keep({}, [setDayOff(told[0].day, true)]);
  assert.ok(dayOff(mine, told[0].day) && !dayOff(mine, told[1].day));
  const now = memories(life, TODAY, undefined, files.replies, mine).cards;
  assert.ok(now.length && !now.some(({ day }) => day === told[0].day));
  const [row] = yearLines(life, TODAY, undefined, files.replies, {});
  assert.ok(!yearLines(life, TODAY, undefined, files.replies, keep({}, [setDayOff(row.card.day, true)])).some(({ card }) => card.day === row.card.day));
  assert.deepEqual(daysOff(keep(mine, [setDayOff('2020-02-02', true)])), [told[0].day, '2020-02-02'].sort().reverse());
});

test('a date I took off is gone in every year, by whatever number it is told', () => {
  const known = { life, files, mine: {} as Mine, today: TODAY };
  const all = sureDates(known, '2027-01-01', '2028-12-31');
  const pixel = all.filter(({ text }) => /Pixel/.test(text));
  assert.ok(pixel.length > 1, 'years and days of the same thing');
  assert.equal(new Set(pixel.map(({ key }) => dateId(key))).size, 1);
  const mine = keep({}, [setDateOff(pixel[0], true)]);
  const left = sureDates({ ...known, mine }, '2027-01-01', '2028-12-31');
  assert.ok(!left.some(({ text }) => /Pixel/.test(text)));
  assert.equal(left.length, all.length - pixel.length);
  assert.deepEqual(datesOff(mine, hiddenDates({ ...known, mine })), [[Object.keys(mine)[0], pixel[0].text]], 'its words are read from my data');
  assert.doesNotMatch(JSON.stringify(mine), /Pixel/, 'and never kept beside what I typed');
  assert.match(datesOff(mine)[0][1], /^A date, /u, 'when the note is gone only the day is said');
  assert.deepEqual(keep(mine, datesOff(mine).map(([key]) => [key, null])), {});
  // every date of the page has a name of its own that is the same a year later
  const years = [all.filter(({ day, month }) => (day ?? month ?? '').startsWith('2027')), all.filter(({ day, month }) => (day ?? month ?? '').startsWith('2028'))].map((some) => new Set(some.filter(({ kind }) => kind === 'birthday').map(({ key }) => dateId(key))));
  assert.ok(years[0].size > 2);
  assert.deepEqual([...years[0]].sort(), [...years[1]].sort());
});

test('a birthday I took off My 2027 is not near on Today either', () => {
  const [next] = sureDates({ life, files, mine: {}, today: TODAY }, TODAY, '2027-12-31').filter(({ kind }) => kind === 'birthday');
  const before = addDays(next.day as string, -3);
  assert.ok(upcoming(life, before, 9).some(({ day }) => day === next.day));
  assert.ok(!upcoming(life, before, 9, undefined, undefined, undefined, keep({}, [setDateOff(next, true)])).some(({ day, birthday }) => birthday && day === next.day));
});

test('an event of my calendar is only itself, and goes when the calendar is taken out', () => {
  assert.equal(dateId('calendar 2027-02-01 Dentist'), 'calendar 2027-02-01 Dentist');
  assert.equal(dateId('mine 2027-05-01'), dateId('mine 2028-05-01'));
  assert.equal(dateId('since 2024-03-09 Adopted Pixel 2027-03-09'), dateId('days 2024-03-09 Adopted Pixel 1000'));
  assert.equal(dateId('friend Leo Hart 2027-03-09'), dateId('days Leo Hart 3000'));
  assert.notEqual(dateId('friend Leo Hart 2027-03-09'), dateId('friend Anna Berg 2027-03-09'));
  const mine = keep({}, [setDateOff({ key: 'calendar 2027-02-01 Dentist', kind: 'calendar', day: '2027-02-01', month: '2027-02' }, true), setDateOff({ key: 'friend Leo Hart 2027-03-09', kind: 'friend', day: '2027-03-09', month: '2027-03' }, true)]);
  assert.ok(dateOff(mine, 'calendar 2027-02-01 Dentist') && !dateOff(mine, 'calendar 2027-02-08 Dentist'));
  assert.doesNotMatch(JSON.stringify(mine), /Dentist|Leo/);
  assert.deepEqual(datesOff(mine).map(([, text]) => text), ['A date from my calendar, Feb 1, 2027', 'A date, Mar 9, 2027']);
  assert.deepEqual(fromCalendar(mine), [dateKey('calendar 2027-02-01 Dentist')]);
});

const know = (mine: Mine): Know => readPeople({ life, files, mine, ends: null, today: TODAY, sample: true });
test('whoever I hide today makes room for nobody else today, and with that off nobody is suggested', () => {
  assert.equal(silentToday(know({}), TODAY)?.name, 'Daniel Ross');
  const hide = hideWriting('Oliver', 'Oliver', TODAY);
  const mine = { [mineKey.part(hide.kind, hide.id, hide.part)]: hide.value as string };
  assert.equal(silentToday(know(mine), TODAY), null);
  assert.equal(silentToday(know(mine), addDays(TODAY, 1))?.name, 'Daniel Ross');
  assert.equal(silentToday(know(keep({}, [setComesUp('people', false)])), TODAY), null);
});

test('without the card for today only a clock that runs and what I closed until today are left on Me', () => {
  const things = [{ key: 'write', title: 'Write to Daniel Ross', detail: '', button: '', to: '/silence' }];
  const has = { dreads: [], moves: [], chores: [], things, today: TODAY };
  assert.equal(meCard({ ...has, mine: {} })?.title, 'Write to Daniel Ross');
  assert.equal(meCard({ ...has, mine: keep({}, [setComesUp('card', false)]) }), null);
});

test('a question I put off three times rests for months, and Undo counts it back', () => {
  const asks = askLife(life, []);
  const question = pickQuestion(asks, {}, TODAY)!;
  let mine: Mine = {};
  let day = TODAY;
  const comes = (on: string) => Array.from({ length: 60 }, (_, turn) => pickQuestion(asks, mine, on, turn)?.id).includes(question.id);
  for (let i = 0; i < 3; i++, day = addDays(day, 8)) {
    assert.ok(comes(day), `asked again, ${i}`);
    mine = keep(mine, putOff(question, day, false, mine));
  }
  assert.ok(!comes(day), 'not after a week');
  assert.ok(comes(addDays(day, TIRED_DAYS)), 'after some months');
  assert.equal(keep(mine, undoPutOff(question, mine))[`ask:times:${question.id}`], '2');
});

test('where I’d rather not say I lived is not asked on My story either', () => {
  assert.deepEqual(homesNotAsked({ 'ask:never:home:2019-2020': 'yes', 'ask:never:year:2020': 'yes' }), [[2019, 2020]]);
  assert.deepEqual(homesNotAsked({}), []);
});

test('everything I hid is in one list, and each comes back with its own marks', () => {
  const asks = askLife(life, []);
  const question = pickQuestion(asks, {}, TODAY)!;
  const read = readPeople({ life, files, mine: {}, ends: null, today: TODAY, sample: true });
  assert.deepEqual(hiddenThings({}, asks, offNow(read)), []);
  const mine = keep({}, [
    ['about-hidden:home', 'yes'],
    [mineKey.personQuiet('Leo Hart'), 'yes'],
    [mineKey.personOff('Book Shop'), 'yes'], [mineKey.personQuiet('Book Shop'), 'yes'],
    [mineKey.personNotDied('Anna Berg'), '2027-01-02'],
    [mineKey.personQuiet('Grandpa'), 'yes'], [mineKey.personGone('Grandpa'), 'March 2026'],
    [mineKey.part('letter', 'Daniel Ross', 'off'), '2027-01-02'],
    setDayOff('2021-01-05', true), setDateOff({ key: 'mine 2027-05-01', kind: 'birthday', day: '2027-05-01', month: '2027-05' }, true),
    ...putOff(question, '2027-01-02', true),
    [mineKey.part('chore', 'k1', 'text'), 'Sew on the buttons'], [mineKey.part('chore', 'k1', 'hidden'), 'yes'],
    [mineKey.part('place', 'Kyoto', 'out'), '2027-01-02'],
  ]);
  const list = hiddenThings(mine, asks, [{ id: 'p1', title: 'Coffee with Kai' }]);
  assert.deepEqual(list.map(({ title }) => title), ['Where I live', 'Book Shop', 'Leo Hart', 'Anna Berg', 'Writing to Daniel Ross', 'Coffee with Kai', 'Jan 5, 2021', 'A birthday, May 1', question.words, 'Sew on the buttons', 'Kyoto']);
  let back = mine;
  for (const one of list) back = keep(back, one.back);
  assert.deepEqual(hiddenThings(back, asks), []);
  assert.deepEqual(questionById(question.id, asks, back)?.words, question.words);
  assert.ok(back[mineKey.personGone('Grandpa')] && back[mineKey.part('chore', 'k1', 'text')], 'nothing else is taken away');
});

test('the question about two names, hidden on People, is first in the list, and comes back from there', () => {
  const mine = keep({}, [setSameOff(true), [mineKey.personQuiet('Leo Hart'), 'yes']]);
  const [first, second] = hiddenThings(mine, askLife(life, []));
  assert.deepEqual([first.title, second.title], ['The question “Same person?”', 'Leo Hart']);
  assert.equal(sameOff(keep(mine, first.back)), false);
});

test('the pairs I skipped are one row, without those I joined since, and can be asked about again', () => {
  const mine = keep({}, [[skipKey('Leo Hart', 'Leo H.'), '2027-01-02'], [skipKey('Anna Berg', 'anna.berg.design'), '2027-01-02']]);
  const [row, ...rest] = hiddenThings(mine, askLife(life, []));
  assert.deepEqual([row.title, row.detail, rest.length], ['Names I skipped', '2 pairs that “Same person?” doesn’t ask about', 0]);
  assert.deepEqual(keep(mine, row.back), {});
  assert.deepEqual([row.done, hiddenThings(keep(mine, [setSameOff(true)]), askLife(life, []))[1].done], ['I’ll be asked about them again, on People.', 'I’ll be asked about them again once “Same person?” is back.']);
  const joined = keep(mine, joining(mine, 'Leo H.', 'Leo Hart'));
  assert.equal(hiddenThings(joined, askLife(life, []))[0].detail, '1 pair that “Same person?” doesn’t ask about');
});

test('a memory I hid is known by how it begins, and pages with a list of their own are named', () => {
  const [{ day }] = memories(life, TODAY, undefined, files.replies, {}).cards;
  const marks = keep({}, [setDayOff(day, true)]);
  const memory = (one: string) => memoryOf(life, one, files.replies, marks);
  assert.ok(memory(day));
  assert.equal(hiddenThings(marks, askLife(life, []), [], { memory })[0].detail, `A memory: ${shorten(memory(day) as string, 70)}`);
  assert.deepEqual(Object.values(marks), ['yes'], 'nothing it says is kept');
  // the chat or the note is gone: only the day is left
  assert.deepEqual(hiddenThings(marks, askLife(life, []), [], { memory: () => null }).map(({ title, detail }) => [title, detail]), [[when(day), 'A memory']]);
  assert.deepEqual(hiddenElsewhere({}), []);
  const mine = keep({}, [
    [mineKey.care('2023'), 'The year Grandpa died'], [mineKey.care('2021-03'), 'yes'],
    ['good-not:k', 'Berlin'], ['think-not:k', 'I love rain'], [mineKey.part('town', 'Sintra', 'off'), 'yes'], [mineKey.part('land', 'Spain', 'off'), 'yes'], [mineKey.when('book', 'Momo'), '?'], [mineKey.when('book', 'Emma'), '2010'],
  ]);
  assert.deepEqual(hiddenElsewhere(mine).map(({ title, detail, to }) => [title, detail, to]), [
    ['2023', 'I handle it with care', '/year/2023'], ['Mar 2021', 'I handle it with care', '/month/2021-03'],
    ['Something good', '1 thing I took out', '/good'], ['How I think', '1 line I took out', '/think'], ['Countries and towns', '2 names I took off', '/countries'],
    ['Shows and books without a date', '1 title I don’t remember', '/undated'],
  ]);
});

test('Ask knows where things are stopped, and where what I hid is', () => {
  for (const q of ['Stop asking me questions', "Don't ask me questions", 'No more questions', 'stop showing me memories', "I don't want to see birthdays", 'Turn off memories', 'How do I turn off questions?', "Don't suggest people to write to", "stop suggesting people to write to", 'не задавай мне вопросы', 'хватит спрашивать', 'как отключить воспоминания'])
    assert.equal(aboutTheApp(q)?.open, 'comesup', q);
  for (const q of ['What did I hide?', 'What have I hidden', 'where can i find what i hid', 'что я скрыла?', 'How do I bring back the same person question?', 'Where can I get back the box about two names']) assert.equal(aboutTheApp(q)?.open, 'comesup', q);
  // about my life, not about the app
  for (const q of ['What did I hide from Mom?', "What questions did Leo ask me?", 'What are my best memories?', 'When did I stop writing to Daniel?', 'Which birthdays are in March?', 'Why did I stop asking questions at work?', "I don't want to call anyone"]) assert.notEqual(aboutTheApp(q)?.open, 'comesup', q);
  const answer = letGo("Don't suggest writing to Daniel", life.people, {});
  assert.equal(answer?.say, 'On Daniel’s page I can tap “Don’t ask me to write to Daniel”. Nothing else changes then.');
  assert.match(letGo("Don't suggest writing to Daniel", life.people, { [mineKey.part('letter', 'Daniel Ross', 'off')]: '2027-01-02' })?.say ?? '', /anymore/);
  assert.match(letGo("Don't show me Daniel anymore", life.people, {})?.say ?? '', /bring Daniel up/);
  // to take somebody off is on their page too, and a Russian order finds a name in Latin letters
  for (const said of ['Delete Daniel', 'Remove Daniel Ross', 'How do I remove Daniel?']) assert.match(letGo(said, life.people, {})?.say ?? '', /Take Daniel off People/, said);
  assert.match(letGo('Удали Лео', life.people, {})?.say ?? '', /Take Leo off People/);
  for (const said of ['Не показывай мне Лео', 'Скрой Лео']) assert.equal(letGo(said, life.people, {})?.person, 'Leo Hart', said);
  for (const said of ["Delete Daniel's birthday", 'Delete everything', 'Удали запись про Анну', 'Remove the tag']) assert.equal(letGo(said, life.people, {}), null, said);
});

test('what changed: off My story until something else has changed, with the way back in Settings', () => {
  const now = ['searches:german', 'asked'];
  assert.equal(changesOff({}, now), false);
  const off = withMine({}, ...setChangesOff(now, true));
  assert.equal(changesOff(off, now), true);
  assert.equal(changesOff(off, ['asked']), true); // one fewer is nothing new
  assert.equal(changesOff(off, [...now, 'music:new']), false);
  assert.deepEqual(hiddenElsewhere(off).map(({ title, to }) => [title, to]), [['What changed while I wasn’t looking', '/shifted']]);
  assert.deepEqual(withMine(off, ...setChangesOff(now, false)), {});
});
