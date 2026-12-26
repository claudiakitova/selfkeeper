// A big theme that went quiet (core/quiet.ts): when it is big and when it is quiet, what a copy that ends early may not say, how often
// such a theme came back, the hard times it stays silent about, and what my two answers do. All made up.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { mineKey } from '../src/core/mine.ts';
import { Towns } from '../src/core/places.ts';
import { addDays } from '../src/core/dates.ts';
import { againLine, cameBack, cameBackWords, daysToPick, doneThemes, doneWith, gather, lastOver, markOf, oneQuiet, pickUp, quietNow, quietTitle, unmark, withMine, type QuietTheme, type Themes } from '../src/core/quiet.ts';
import { FileLife, type Reply } from '../src/core/readers.ts';
import type { Said } from '../src/core/said.ts';
import { withMaybeGone } from '../src/core/same.ts';
import { sampleFromJson } from '../src/core/sample.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const TODAY = '2026-12-10';
const months = (from: string, until: string) => {
  const out: string[] = [];
  for (let [y, m] = from.split('-').map(Number); `${y}-${String(m).padStart(2, '0')}` <= until; m === 12 ? ((y += 1), (m = 1)) : (m += 1)) out.push(`${y}-${String(m).padStart(2, '0')}`);
  return out;
};

type Made = { searches?: Record<string, string[]>; said?: Said[]; replies?: Reply[]; posts?: [string, string, string][]; diary?: [string, string][]; calendar?: [string, string][]; until?: string };
/** A life of searches, with what else I give it. Its copy ends on `until`. */
function made({ searches = {}, said = [], replies = [], posts = [], diary = [], calendar = [], until = '2026-12-08' }: Made): FileLife {
  const files = new FileLife();
  for (const [month, queries] of Object.entries(searches)) files.searches.set(month, new Map(queries.map((query) => [query, 1])));
  const by = <T extends [string, ...string[]]>(rows: T[]) => { const all = new Map<string, T[]>(); for (const row of rows) all.set(row[0].slice(0, 7), [...(all.get(row[0].slice(0, 7)) ?? []), row]); return all; };
  files.posts = by(posts) as FileLife['posts'];
  files.diary = by(diary) as FileLife['diary'];
  files.calendar = by(calendar) as FileLife['calendar'];
  files.said = said;
  files.replies = replies;
  const last = new Map<string, [string, string]>();
  for (const name of new Set([...said.map(([, chat]) => chat), ...replies.map(([, who]) => who)])) {
    const days = [...said.filter(([, chat]) => chat === name).map(([day]) => day), ...replies.filter(([, who]) => who === name).map(([day]) => day)].sort();
    last.set(name, [days[0], days[days.length - 1]]);
  }
  for (const [name, [first, end]] of last) files.people.set(name, { first, last: end, messages: 60, mine: 30 });
  files.gave.set('copy', new Map([['searches', ['2020-01-01', until]], ['Facebook posts', ['2020-01-01', until]]]));
  return files;
}
/** The cello in every month from the first to the last, among ordinary searches. */
const cello = (from: string, until: string, more: Record<string, string[]> = {}): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const month of months('2021-01', '2026-12')) out[month] = [`train to ulm ${month}`, ...(month >= from && month <= until ? ['cello strings', 'cello suite fingering'] : []), ...(more[month] ?? [])];
  return out;
};
function look(files: FileLife, mine: Mine = {}, today = TODAY, notes: Note[] = []) {
  const work = gather(files, today);
  let step = work.next();
  while (!step.done) step = work.next();
  const themes: Themes = withMine(step.value, notes, mine, today);
  const life = buildLife([], notes, [], towns, files);
  return { themes, life, all: quietNow({ life, files, mine, today, themes }) };
}
const names = (all: QuietTheme[]) => all.map(({ theme }) => theme.id);

test('two years of the cello, then nothing since May', () => {
  const said: Said[] = [['2026-05-09', 'Leo Hart', '', 'The cello needs a new string. I’ll get one on Monday.'], ['2026-04-02', 'Leo Hart', '', 'cello tonight, dinner at eight?'], ['2026-11-20', 'Leo Hart', '', 'see you at seven']];
  const { all, life } = look(made({ searches: cello('2024-06', '2026-05'), said }));
  assert.deepEqual(names(all), ['cello']);
  const [one] = all;
  assert.equal(quietTitle(one, TODAY), 'The cello has been quiet since May');
  assert.equal(quietTitle(one, '2027-01-04'), 'The cello has been quiet since May'); // also in January
  assert.deepEqual(one.bars.map(({ title, n }) => [title, n]), [['Late 2024', 6], ['Early 2025', 6], ['Late 2025', 6], ['Early 2026', 5], ['Late 2026', 0]]);
  assert.equal(one.last?.text, 'The cello needs a new string. I’ll get one on Monday.');
  assert.equal(lastOver(one.last!, life.people, TODAY), 'The last time I wrote about it, May 9, to Leo');
  assert.equal(one.until, null);
});

test('in Russian too, and a theme of many is "have"', () => {
  const searches = Object.fromEntries(months('2021-01', '2026-11').map((month) => [month, ['погода', ...(month >= '2024-01' && month <= '2026-06' ? ['шахматы дебюты', 'настольные игры'] : [])]]));
  const { all } = look(made({ searches }));
  assert.deepEqual(names(all).sort(), ['boardgames', 'chess']);
  assert.equal(quietTitle(all.find(({ theme }) => theme.id === 'boardgames')!, TODAY), 'Board games have been quiet since June');
});

test('not big, or not quiet: nothing', () => {
  assert.deepEqual(names(look(made({ searches: cello('2026-01', '2026-05') })).all), []); // five months aren't two years
  assert.deepEqual(names(look(made({ searches: cello('2024-06', '2026-10') })).all), []); // October is not long ago
  assert.deepEqual(names(look(made({ searches: cello('2021-01', '2023-06') })).all), []); // long gone
  // in my messages it is still there, and in my calendar
  assert.deepEqual(names(look(made({ searches: cello('2024-06', '2026-05'), said: [['2026-10-02', 'Leo Hart', '', 'cello lesson went well']] })).all), []);
  assert.deepEqual(names(look(made({ searches: cello('2024-06', '2026-05'), calendar: [['2026-11-02', 'Cello lesson']] })).all), []);
  // someone else asking about it doesn't make it mine
  assert.deepEqual(names(look(made({ searches: cello('2024-06', '2026-05'), said: [['2026-10-02', 'Leo Hart', 'Leo Hart', 'how is the cello?']] })).all), ['cello']);
  // a note I wrote here this week
  assert.deepEqual(names(look(made({ searches: cello('2024-06', '2026-05') }), {}, TODAY, [{ id: 'n1', date: '2026-12-02', title: 'Played the cello again', note: '' }]).all), []);
});

test('a copy that ended isn’t a theme that went quiet', () => {
  const searches = Object.fromEntries(Object.entries(cello('2024-01', '2026-05')).filter(([month]) => month <= '2026-05'));
  assert.deepEqual(names(look(made({ searches, until: '2026-05-30' })).all), []);
  // a copy up to the end of September can say it of June to September, and says how far it goes
  const later = Object.fromEntries(Object.entries(cello('2024-01', '2026-05')).filter(([month]) => month <= '2026-09'));
  const [one] = look(made({ searches: later, until: '2026-09-29' })).all;
  assert.equal(one.theme.id, 'cello');
  assert.equal(one.until, '2026-09');
  // posts that stopped, in a copy that goes on: the posts are known to have stopped
  const posts = months('2024-01', '2026-05').map((month): [string, string, string] => [`${month}-05`, 'Facebook', 'My cello and me']);
  assert.deepEqual(names(look(made({ searches: cello('2030-01', '2030-01'), posts })).all), ['cello']);
});

test('a theme that may go on in another language isn’t called quiet', () => {
  const german = ['zug nach ulm', 'wetter morgen', 'fahrrad kaufen', 'rezept apfelkuchen'];
  const life = (word: string) => Object.fromEntries(months('2021-01', '2026-11').map((month) => [month, month <= '2026-05' ? ['weather in ulm', 'train to bonn', ...(month >= '2024-01' ? [word] : [])] : german]));
  assert.deepEqual(names(look(made({ searches: life('knitting for beginners') })).all), []); // "stricken" isn't in the list
  assert.deepEqual(names(look(made({ searches: life('cello suite') })).all), ['cello']); // a cello is a cello
});

test('what sleeps every winter isn’t quiet', () => {
  const searches = Object.fromEntries(months('2021-01', '2026-12').map((month) => [month, ['train to ulm', ...(['03', '04', '05', '06', '07', '08'].includes(month.slice(5)) ? ['tomato seedlings', 'garden compost'] : [])]]));
  assert.deepEqual(names(look(made({ searches })).all), []);
});

test('how often such a theme was big again a year later, each spell once', () => {
  // twelve themes, two years each and then quiet: those with an even number came back after ten months
  const words = ['cello strings', 'violin bow', 'guitar chords', 'chess openings', 'pottery kiln', 'knitting yarn', 'sewing pattern', 'jigsaw 1000', 'hiking boots', 'bouldering shoes', 'telescope eyepiece', 'kayak rental'];
  const searches: Record<string, string[]> = {};
  words.forEach((word, i) => {
    const from = i % 3; // not all at once
    months('2020-01', '2026-11').forEach((month, at) => {
      searches[month] ??= ['train to ulm'];
      const back = at >= 24 + from + 10 && at <= 24 + from + 20 && i % 2 === 0;
      if ((at >= from && at < 24 + from) || back) searches[month].push(word);
    });
  });
  const { themes } = look(made({ searches }));
  const count = cameBack(themes, {}, TODAY)!;
  // twelve spells, and six more when those that came back went quiet for good
  assert.deepEqual(count, { yes: 6, all: 18 });
  assert.equal(cameBackWords(count), '18 big themes of mine went quiet before. 6 were big again a year later.');
  // too few cases: no count
  assert.equal(cameBack(look(made({ searches: cello('2021-01', '2023-06') })).themes, {}, TODAY), null);
});

test('one that hasn’t had its year yet isn’t counted', () => {
  const words = ['cello strings', 'violin bow', 'guitar chords', 'chess openings', 'pottery kiln', 'knitting yarn', 'sewing pattern', 'jigsaw 1000', 'hiking boots'];
  const searches = Object.fromEntries(months('2021-01', '2026-11').map((month) => [month, ['train to ulm', ...(month >= '2023-06' && month <= '2026-01' ? words : [])]]));
  assert.equal(cameBack(look(made({ searches })).themes, {}, TODAY), null);
});

test('nothing is said when it stopped at a hard time', () => {
  const searches = cello('2024-06', '2026-05');
  const quiet = (more: Made, mine: Mine = {}) => names(look(made({ searches, ...more }), mine).all);
  assert.deepEqual(quiet({}), ['cello']);
  assert.deepEqual(quiet({}, { 'care:2026-06': 'yes' }), []);
  assert.deepEqual(quiet({}, { 'care:2026': 'The year Dad was ill.' }), []);
  assert.deepEqual(quiet({}, { 'care:2025-01': 'yes' }), ['cello']); // long before
  for (const text of ['The funeral was on Tuesday', 'I broke my left wrist', 'My dad died last night', 'we broke up', 'мы расстались', 'похороны в среду', 'сломала руку']) assert.deepEqual(quiet({ said: [['2026-06-03', 'Anna Berg', '', text]] }), [], text);
  for (const text of ['Dad died on Sunday.', 'Surgery went well.', 'Had to sell the cello.', 'Физиотерапия после перелома']) assert.deepEqual(quiet({ diary: [['2026-06-03', text]] }), [], text);
  // the same words long after, and words that only look hard
  assert.deepEqual(quiet({ said: [['2026-11-03', 'Anna Berg', '', 'I broke my left wrist']] }), ['cello']);
  for (const text of ['my phone died', 'let’s split up the bill', 'you broke my favorite cup']) assert.deepEqual(quiet({ said: [['2026-06-03', 'Anna Berg', '', text]] }), ['cello'], text);
  // as people write it down when they can't say it, and ordinary days beside them
  const noted = (text: string) => names(look(made({ searches }), {}, TODAY, [{ id: 'n1', date: '2026-06-03', title: text, note: '' }]).all);
  for (const text of ['She is gone. I held her hand.', 'No heartbeat. Eleven weeks.', 'Leo moved out', 'Last day at the studio. They closed the studio', 'It has a name now. MS.', 'Lost my job', 'Christmas without him', 'Сорок дней', 'Leo and I broke up']) assert.deepEqual(noted(text), [], text);
  for (const text of ['Last day at the beach', 'Dinner at Mom’s', 'New strings for the lamp', 'Started a pottery class', 'Гости до ночи']) assert.deepEqual(noted(text), ['cello'], text);
});

test('what I wrote on the pages about what is ahead of me counts as a line of mine', () => {
  const searches = cello('2024-06', '2026-05');
  const quiet = (mine: Mine) => names(look(made({ searches }), mine).all);
  const wrote = (kind: 'dread' | 'wish' | 'chore', text: string, on: string, day = '') => ({ [mineKey.part(kind, 'a', 'text')]: text, [mineKey.part(kind, 'a', 'on')]: on, ...(day ? { [mineKey.part(kind, 'a', 'day')]: day } : {}) });
  assert.deepEqual(quiet(wrote('dread', 'Mom’s funeral', '2026-06-01', '2026-06-04')), []);
  assert.deepEqual(quiet(wrote('dread', 'Mom’s funeral', '2026-02-20', '2026-06-04')), []); // by its day
  assert.deepEqual(quiet(wrote('chore', 'Pick up the ashes', '2026-06-20')), []);
  assert.deepEqual(quiet({ 'day:2026-06-04': 'We buried her. She is gone.' }), []);
  assert.deepEqual(quiet(wrote('dread', 'Mom’s funeral', '2025-01-20')), ['cello']); // long before
  assert.deepEqual(quiet(wrote('dread', 'The presentation', '2026-06-01', '2026-06-04')), ['cello']);
  assert.deepEqual(quiet(wrote('chore', 'Sew on a button', '2026-06-20')), ['cello']);
});

test('a long life is read a few lines at a time, whatever they are', () => {
  const lines = Array.from({ length: 4000 }, (_, i) => `new cello strings ${i}`);
  const day = '2026-05-02';
  const kinds: [string, (files: FileLife) => void][] = [
    ['searches', (files) => files.searches.set('2026-05', new Map(lines.map((text) => [text, 1])))],
    ['hours', (files) => files.hours.set('2026-05', new Map(lines.map((text) => [text, 1])) as never)],
    ...(['asked', 'notes', 'diary', 'kept', 'stories', 'calendar'] as const).map((kind): [string, (files: FileLife) => void] => [kind, (files) => files[kind].set('all', lines.map((text) => [day, text, '']) as never)]),
    ...(['posts', 'comments', 'did'] as const).map((kind): [string, (files: FileLife) => void] => [kind, (files) => files[kind].set('all', lines.map((text) => [day, 'X', text]) as never)]),
    ['said', (files) => { files.said = lines.map((text): Said => [day, 'Anna Berg', '', text]); }],
    ['replies', (files) => { files.replies = lines.map((text): Reply => [day, 'Anna Berg', 'and?', text]); }],
  ];
  for (const [kind, fill] of kinds) {
    const files = new FileLife();
    fill(files);
    const work = gather(files, TODAY);
    let [step, steps] = [work.next(), 1];
    while (!step.done) [step, steps] = [work.next(), steps + 1];
    assert.equal(step.value.came.get('cello')?.lines.length, 4000, kind);
    assert.ok(steps > 20, `${kind}: ${steps} steps`);
  }
});

test('the made-up life is read from the day after it ended, and my answers have the day it is for me', () => {
  const files = made({ searches: cello('2024-06', '2026-05') });
  const { themes, life } = look(files);
  const at = { life, files, today: TODAY, themes };
  const ids = (mine: Mine, now?: string) => names(quietNow({ ...at, mine, now }));
  const rest = (day: string): Mine => Object.fromEntries([doneWith('cello', day)]);
  // in my own life both are today, and nothing differs
  for (const mine of [{}, rest(TODAY), rest('2026-12-09'), Object.fromEntries(pickUp({ id: 'cello' } as never, '2026-12-13').marks), Object.fromEntries(pickUp({ id: 'cello' } as never, '2026-12-09').marks)] as Mine[]) assert.deepEqual(ids(mine, TODAY), ids(mine), JSON.stringify(mine));
  // the made-up life on January 5: Undo stays until that day is over
  assert.deepEqual(ids(rest('2027-01-05'), '2027-01-05'), ['cello']);
  assert.deepEqual(ids(rest('2027-01-05'), '2027-01-06'), []);
  // a day I picked stands until it is over, too
  const again: Mine = Object.fromEntries(pickUp({ id: 'cello' } as never, daysToPick('2027-01-05')[0][1]).marks);
  assert.deepEqual([ids(again, '2027-01-05'), ids(again, '2027-01-06'), ids(again, '2027-01-07')], [['cello'], ['cello'], []]);
});

test('nor when it was someone’s who has died or whom I keep out', () => {
  const searches = cello('2024-06', '2026-05');
  const said: Said[] = [['2025-09-01', 'Paul Reed', '', 'hello'], ['2026-05-20', 'Paul Reed', '', 'cello at six?'], ['2026-11-01', 'Anna Berg', '', 'hi']];
  const quiet = (mine: Mine, lines = said) => names(look(made({ searches, said: lines }), mine).all);
  assert.deepEqual(quiet({}), ['cello']);
  assert.deepEqual(quiet({ [mineKey.personGone('Paul Reed')]: 'yes' }), []);
  assert.deepEqual(quiet({ [mineKey.personQuiet('Paul Reed')]: 'yes' }), []);
  // his chat goes on, but my line of the cello names him
  const named: Said[] = [['2025-01-01', 'Paul Reed', '', 'hello'], ['2025-02-01', 'Paul Reed', '', 'hi'], ['2026-05-20', 'Anna Berg', '', 'cello duets with Paul on Friday']];
  assert.deepEqual(quiet({}, named), ['cello']);
  assert.deepEqual(quiet({ [mineKey.personGone('Paul Reed')]: 'yes' }, named), []);
  // a chat from another app may be with someone who died, under another name of theirs (LifeContext.tsx marks it)
  const other = made({ searches, said: said.map(([day, chat, ...rest]) => [day, chat === 'Paul Reed' ? 'Paul' : chat, ...rest] as Said) });
  const { life, all } = look(other);
  assert.deepEqual(names(all), ['cello']);
  assert.deepEqual(names(look(other, withMaybeGone({ [mineKey.personGone('Paul Reed')]: 'yes' }, life)).all), []);
});

test('the last line shown is one for a screen someone else can see, or none', () => {
  const searches = cello('2024-06', '2026-05');
  const last = (said: Said[], mine: Mine = {}) => look(made({ searches, said }), mine).all[0]?.last;
  const plain: Said = ['2026-04-02', 'Leo Hart', '', 'cello tonight, dinner at eight?'];
  for (const text of ['cello after therapy', 'my salary went into the cello', 'can’t play the cello, my period started', 'cello and then sex']) assert.equal(last([plain, ['2026-05-09', 'Leo Hart', '', text]])?.text, plain[3], text);
  assert.equal(last([['2026-05-09', 'Leo Hart', '', 'cello after therapy']])?.kind, 'search');
  const { all, life } = look(made({ searches }));
  assert.equal(lastOver(all[0].last!, life.people, TODAY), 'One of my last searches, in May');
  const group: Said[] = [['2026-05-09', 'Quartet (group)', '', 'I’ll bring the cello'], ['2026-05-10', 'Quartet (group)', 'Mia', 'great']];
  const inGroup = look(made({ searches, said: group }));
  assert.equal(lastOver(inGroup.all[0].last!, inGroup.life.people, TODAY), 'The last time I wrote about it, May 9, in Quartet');
});

test('"Pick it up again" is a plan of mine, "Let it rest" never brings it up again, and both can be undone', () => {
  const files = made({ searches: cello('2024-06', '2026-05') });
  const [one] = look(files).all;
  assert.deepEqual(markOf({}, one, TODAY), { state: 'open', day: null });
  const { marks, note } = pickUp(one.theme, '2026-12-13');
  assert.deepEqual(note, { id: 'theme:cello:2026-12-13', date: '2026-12-13', title: 'The cello again', note: '' });
  const again: Mine = Object.fromEntries(marks);
  assert.deepEqual(markOf(again, one, TODAY), { state: 'again', day: '2026-12-13' });
  assert.equal(againLine('2026-12-13'), 'Again on Sunday, December 13');
  assert.deepEqual(names(look(files, again).all), ['cello']); // until that day, to undo it
  assert.deepEqual(names(look(files, again, '2026-12-14', [note]).all), []); // then it is up to me: the plan alone isn't the cello
  const done: Mine = Object.fromEntries([doneWith('cello', TODAY)]);
  assert.equal(markOf(done, one, TODAY).state, 'done');
  assert.deepEqual(names(look(files, done).all), ['cello']); // today, to undo it
  assert.deepEqual(names(look(files, done, '2026-12-11').all), []);
  assert.deepEqual(doneThemes(done).map(({ id }) => id), ['cello']);
  const undone: Mine = { ...done, ...Object.fromEntries(unmark('cello')) };
  assert.deepEqual(markOf(undone, one, TODAY), { state: 'open', day: null });
  assert.deepEqual(doneThemes(undone), []);
});

test('one at a time on My story: the one I just answered, or the biggest', () => {
  const searches = Object.fromEntries(months('2021-01', '2026-11').map((month) => [month, ['train to ulm', ...(month >= '2024-01' && month <= '2026-06' ? ['chess openings', 'chess clock', 'cello strings'] : [])]]));
  const files = made({ searches });
  const { all } = look(files);
  assert.deepEqual(names(all), ['chess', 'cello']);
  assert.equal(oneQuiet(all, {}, TODAY)?.theme.id, 'chess');
  assert.equal(oneQuiet(all, Object.fromEntries([doneWith('cello', TODAY)]), TODAY), null); // I let it rest: it is gone, and no other one comes up that day
  assert.equal(oneQuiet(all, Object.fromEntries(pickUp(all.find(({ theme }) => theme.id === 'cello')!.theme, addDays(TODAY, 1)).marks), TODAY)?.theme.id, 'cello');
  assert.equal(oneQuiet([], {}, TODAY), null);
});

test('three days to choose from, never the same one twice', () => {
  assert.deepEqual(daysToPick('2026-12-10'), [['Tomorrow', '2026-12-11'], ['Sunday', '2026-12-13'], ['Next Saturday', '2026-12-19']]); // a Thursday
  assert.deepEqual(daysToPick('2026-12-12'), [['Tomorrow', '2026-12-13'], ['Next Saturday', '2026-12-19'], ['Next Sunday', '2026-12-20']]); // a Saturday
  for (let i = 1; i <= 28; i++) assert.equal(new Set(daysToPick(`2026-12-${String(i).padStart(2, '0')}`).map(([, day]) => day)).size, 3);
});

test('Irene’s cello has been quiet since May, and seven of twelve such themes came back', () => {
  const { files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString()));
  const { all, themes } = look(files, {}, '2026-12-01');
  assert.deepEqual(names(all), ['cello']);
  assert.deepEqual(['2026-12-01', '2027-04-30', '2027-05-01'].map((day) => quietTitle(all[0], day)), ['The cello has been quiet since May', 'The cello has been quiet since May', 'The cello has been quiet since May 2026']);
  assert.deepEqual(all[0].bars.map(({ title, n }) => `${title}: ${n}`), ['Late 2024: 6', 'Early 2025: 4', 'Late 2025: 5', 'Early 2026: 5', 'Late 2026: 0']);
  assert.deepEqual([all[0].last?.day, all[0].last?.text, all[0].until], ['2026-05-08', "The cello needs a new string. The shop by the canal has them.", null]);
  assert.equal(cameBackWords(cameBack(themes, {}, '2026-12-01')!), '12 big themes of mine went quiet before. 7 were big again a year later.');
  // and with a time around May that I handle with care, not a word
  assert.deepEqual(names(look(files, { 'care:2026-05': 'yes' }, '2026-12-01').all), []);
});
