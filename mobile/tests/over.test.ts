// What is over by my own words (src/core/over.ts): someone or a pet who has died, and what someone and I ended, never come
// up by themselves, also when I marked nothing. And who only sounds like it stays: another person, a joke, another's divorce.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { sureDates } from '../src/core/coming.ts';
import { writeToday } from '../src/core/ahead-people.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { isQuiet, withEx } from '../src/core/people.ts';
import { hurtsMe, lostBy, over, whoIn, withDied, wroteTheyDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { joinSame, maybeGone, sameText } from '../src/core/same.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { upcoming } from '../src/core/today.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const note = (date: string, title: string, more = ''): Note => ({ id: `${date} ${title}`, date, title, note: more });
/** A few notes, and what else is in the life. */
function made(notes: Note[], add: (files: FileLife) => void = () => {}) {
  const files = new FileLife();
  add(files);
  return { life: buildLife([], notes, [], towns, files), files };
}
/** What comes in the next three years. */
const comes = (notes: Note[], add?: (files: FileLife) => void, mine: Mine = {}): string[] => {
  const { life, files } = made(notes, add);
  return sureDates({ life, files, mine: withDied(mine, life, files), today: '2024-12-24' }, '2025-01-01', '2027-12-31').map(({ text }) => text);
};
const chat = (name: string, first: string, last: string, n = 60) => (files: FileLife) => {
  for (let i = 0; i < n; i += 1) files.message(i === 0 ? first : last, name, i % 2 === 0);
};

test('someone who has died, by a line of mine: no birthday, no age and no years since', () => {
  const ninety = note('2023-06-18', 'Grandpa turned 90');
  assert.ok(comes([ninety]).includes('Grandpa turns 94'));
  assert.deepEqual(comes([ninety, note('2024', 'Grandpa died')]), [], 'a line that has only its year');
  for (const line of ["Grandpa's funeral", 'Grandpa died', 'We lost Grandpa today', 'My grandfather passed away', 'Rest in peace, Grandpa', 'In loving memory of my grandpa', 'Умер дедушка', 'Похороны дедушки', 'Дедушки не стало']) {
    assert.deepEqual(comes([ninety, note('2024-03-01', line)]), [], line);
  }
  // in my calendar, my diary, a post, or what I wrote to someone
  assert.deepEqual(comes([ninety], (files) => files.calendar.set('2024-03', [['2024-03-01', "Grandpa's funeral"]])), []);
  assert.deepEqual(comes([ninety], (files) => { files.moods.set('2024-03', [['2024-03-01', 'bad']]); files.diary.set('2024-03', [['2024-03-01', 'Grandpa died this morning.']]); }), []);
  assert.deepEqual(comes([ninety], (files) => files.posts.set('2024-03', [['2024-03-01', 'Facebook', 'My grandpa passed away last night.']])), []);
  assert.deepEqual(comes([ninety], (files) => files.said.push(['2024-03-01', 'Anna Berg', '', 'grandpa died today'])), []);
  assert.deepEqual(comes([ninety], (files) => files.replies.push(['2024-03-01', 'Anna Berg', 'How are you?', 'My grandpa died today.'])), []);
  // not by what somebody wrote about theirs, a dream, a joke or a phone
  assert.ok(comes([ninety], (files) => files.said.push(['2024-03-01', 'Anna Berg', 'Anna Berg', 'My grandpa died today'])).includes('Grandpa turns 94'));
  for (const line of ["Anna's grandpa died", 'I dreamed that Grandpa died', 'Grandpa died laughing', 'My phone died, Grandpa fixed it', "Grandpa read a poem at Nana's funeral", 'Lost to Grandpa at chess', 'Said goodbye to Grandpa at the station']) {
    assert.ok(comes([ninety, note('2024-03-01', line)]).includes('Grandpa turns 94'), line);
  }
  // I had two: the one who turned 90 later was alive
  assert.ok(comes([note('2010-03-01', "Grandpa's funeral"), ninety]).includes('Grandpa turns 94'));
});

test('a name as my lines have it: in small letters, in the other alphabet, with a Russian ending', () => {
  const died = (line: string, ...names: string[]) => over(made([note('2024-03-01', line)]).life).died(names);
  for (const [line, name] of [
    ['leo died', 'Leo Hart'], ['goodbye leo, sweet boy', 'Leo'], ['Лео умер', 'Leo'], ['Похороны Игоря', 'Igor Petrov'], ['Похороны Ильи', 'Ilya Popov'], ['Похороны Льва', 'Лев'], ['Умер Лёва', 'Лёва'], ['Похороны Петра', 'Пётр'], ['Не стало Павла', 'Павел'],
  ]) assert.ok(died(line, name), `${line}: ${name}`);
  for (const [line, name] of [['My phone died', 'Leo Hart'], ['Rex died', 'Leo'], ['Anna died', 'Annette Bell'], ['Похороны Марка', 'Маркус'], ['Leo died', 'Anna Berg']]) assert.ok(!died(line, name), `${line}: ${name}`);
});

test('a pet too', () => {
  const rex = note('2022-04-01', 'Adopted Rex');
  assert.ok(comes([rex]).includes('Three years since I adopted Rex'));
  for (const line of ['Rex died', 'Said goodbye to Rex', 'Put Rex to sleep', 'Had to let Rex go', 'Rex crossed the rainbow bridge', 'Goodbye, my sweet Rex', 'Rex passed this morning', 'Прощай, Rex']) assert.deepEqual(comes([rex, note('2024-03-01', line)]), [], line);
  assert.deepEqual(comes([note('2022-04-01', 'Взяли Рекса', 'Щенок'), note('2024-03-01', 'Усыпили Рекса')]), []);
  for (const line of ['Rex ate my shoes', 'Pixel died', 'Took Rex to sleep over at Mom’s']) assert.ok(comes([rex, note('2024-03-01', line)]).includes('Three years since I adopted Rex'), line);
});

test('someone in my chats: kept out of all that comes up by itself, unless they wrote long after', () => {
  const viktor = chat('Viktor Novak', '2019-02-02', '2024-02-20');
  const mine = { [mineKey.personIs('Viktor Novak')]: 'my grandfather, who taught me to fish' };
  const gone = (notes: Note[], add: (files: FileLife) => void, words: Mine = mine) => { const { life, files } = made(notes, add); return maybeGone(withDied(words, life, files), 'Viktor Novak'); };
  assert.equal(gone([], viktor), false);
  assert.equal(gone([note('2024-03-01', "Grandpa's funeral")], viktor), true);
  assert.equal(gone([note('2024-03-01', "Grandpa's funeral")], viktor, {}), false, 'nothing says he is my grandfather');
  assert.equal(gone([note('2024-03-01', 'Viktor died')], viktor, {}), true);
  // he wrote last week: it was the other one
  assert.equal(gone([note('2024-03-01', "Grandpa's funeral")], chat('Viktor Novak', '2019-02-02', '2024-12-18')), false);
  // not "Write to Viktor", and no birthday of his from my contacts
  const { life, files } = made([note('2024-03-01', 'Viktor died')], (f) => { viktor(f); chat('Anna Berg', '2019-02-02', '2024-12-18')(f); f.born.set('Viktor Novak', '2024-12-30'); });
  const seen = withDied({}, life, files);
  assert.deepEqual(upcoming(life, '2024-12-24', 5, [], new Set(), undefined, seen), []);
  assert.notEqual(writeToday({ life, files, mine: seen, ends: null, today: '2024-12-24', sample: false })?.params?.name, 'Viktor Novak');
  assert.equal(withDied(mine, made([], viktor).life), mine, 'the same words when there is no one');
});

test('the day I wrote that they died is kept for their page to ask with, until I say no', () => {
  const him = chat('Leo Hart', '2019-02-02', '2024-02-28');
  const asked = (words: Mine, ...notes: Note[]) => { const { life, files } = made(notes, him); return wroteTheyDied(withDied(words, life, files), 'Leo Hart'); };
  assert.deepEqual(asked({}, note('2024-03-04', 'Leo died')), { day: '2024-03-04', role: null });
  assert.deepEqual(asked({}, note('2024-03-20', 'Leo died'), note('2024-03-04', 'Leo died this morning')), { day: '2024-03-04', role: null }, 'the first line that says it');
  assert.deepEqual(asked({ [mineKey.personIs('Leo Hart')]: 'my husband' }, note('2024-03-04', 'My husband died')), { day: '2024-03-04', role: 'husband' });
  assert.equal(asked({}, note('2024-03-04', 'Broke up with Leo')), null);
  assert.deepEqual(asked({ [mineKey.personMayComeUp('Leo Hart')]: 'yes' }, note('2024-03-04', 'Leo died')), { day: '2024-03-04', role: null }, 'the box is no answer to that');
  // "didn't die" is about what I had written until that day
  const no = (day: string) => ({ [mineKey.personNotDied('Leo Hart')]: day });
  const inside = note('2024-01-10', 'Leo died a little inside. Leo died of shame.');
  assert.equal(asked(no('2024-03-05'), inside, note('2024-03-04', 'Leo died')), null);
  assert.deepEqual(asked(no('2024-01-11'), inside, note('2024-03-04', 'Leo died')), { day: '2024-03-04', role: null });
  assert.equal(asked({}), null);
});

test('"Leo didn’t die" ends that and nothing else: whoever hurt me, or left me, still doesn’t come up', () => {
  const him = chat('Leo Hart', '2019-02-02', '2024-02-28');
  const no = { [mineKey.personNotDied('Leo Hart')]: 'yes' };
  const seen = (words: Mine, ...notes: Note[]) => { const { life, files } = made(notes, him); const mine = withDied(words, life, files); return [lostBy(mine, 'Leo Hart'), hurtsMe(mine, 'Leo Hart'), wroteTheyDied(mine, 'Leo Hart')]; };
  const died = note('2024-03-04', 'Leo died');
  assert.deepEqual(seen(no, died), [null, false, null]);
  assert.deepEqual(seen(no, died, note('2024-02-01', 'Leo hit me again')), ['over', true, null]);
  assert.deepEqual(seen(no, died, note('2024-02-01', 'Broke up with Leo')), ['over', false, null]);
  assert.deepEqual(seen({ ...no, [mineKey.personIs('Leo Hart')]: 'my ex' }, died), [null, false, null]);
  assert.equal(isQuiet(withEx({ ...no, [mineKey.personIs('Leo Hart')]: 'my ex' }), 'Leo Hart'), true, 'my ex stays out');
  assert.deepEqual(seen({ ...no, [mineKey.personIs('Leo Hart')]: 'my husband' }, note('2024-03-04', 'My husband died')), [null, false, null]);
  // the box "Don't bring Leo up", which I untick myself, ends a parting and a hurt, and never a death; and only what I had written by that day
  const box = (day: string) => ({ [mineKey.personMayComeUp('Leo Hart')]: day });
  for (const day of ['yes', '2024-02-02']) assert.deepEqual(seen(box(day), note('2024-02-01', 'Leo hit me again')), [null, false, null], day);
  assert.deepEqual(seen(box('2024-01-30'), note('2024-02-01', 'Leo hit me again')), ['over', true, null]);
  assert.deepEqual(seen(box('2024-02-02'), note('2024-02-01', 'Broke up with Leo')), [null, false, null]);
  for (const day of ['yes', '2024-02-02', '2024-05-01']) assert.deepEqual(seen(box(day), note('2024-02-01', 'Broke up with Leo'), died), ['died', false, { day: '2024-03-04', role: null }], day);
});

test('every name they ever had here counts: one I changed, and one I joined', () => {
  const lost = (line: string, was: string, now: string, ...others: string[]) => {
    const words = { [`same:${was}`]: now };
    const { life, files } = made([note('2024-03-04', line)], (f) => { for (const name of [was, ...others]) chat(name, '2019-02-02', '2024-02-28')(f); const all = joinSame(f, sameText(words)); Object.assign(f, { people: all.people, talk: all.talk }); });
    return lostBy(withDied(words, life, files), now);
  };
  assert.equal(lost('Daniel died', 'Daniel Ross', 'Danny'), 'died');
  assert.equal(lost('Annie died', 'Annie', 'Anna Berg', 'Anna Berg'), 'died');
  assert.equal(lost('Leo died', 'Leo', 'Leon'), 'died');
  assert.equal(lost('Mom died', 'Mom', 'Ruth Brooks'), 'died');
  assert.equal(lost('Mom passed away this morning', 'Mom', 'Ruth Brooks'), 'died');
  assert.equal(lost('Dad died', 'Mom', 'Ruth Brooks'), null);
});

test('a note called by a name, with the death under it, is about that one and nobody else', () => {
  const all = (f: FileLife) => { for (const name of ['Leo Hart', 'Grandpa', 'Мама']) chat(name, '2019-02-02', '2024-02-28')(f); chat('Anna Berg', '2019-02-02', '2024-12-18')(f); };
  const lost = (title: string, under: string) => { const { life, files } = made([note('2024-03-01', title, under)], all); const mine = withDied({}, life, files); return ['Leo Hart', 'Grandpa', 'Мама', 'Anna Berg'].filter((name) => lostBy(mine, name) === 'died'); };
  for (const [title, under, who] of [['Leo', 'He died this morning.', 'Leo Hart'], ['Leo Hart', 'Died this morning', 'Leo Hart'], ['Leo', 'Anna called at six. He died this morning.', 'Leo Hart'], ['Leo', 'I got the call at six. He died this morning.', 'Leo Hart'], ['Grandpa', 'Died at 4 in the morning', 'Grandpa'], ['My grandpa', 'He is gone.', 'Grandpa'],
    ['Мама', 'Умерла сегодня утром.', 'Мама'], ['Мама', 'Не стало сегодня утром', 'Мама'], ['Leo', 'Watched the old movie. He died at the end.', ''], ['Leo', 'He made soup.', '']]) assert.deepEqual(lost(title, under).filter((name) => who || name === 'Leo Hart'), who ? [who] : [], `${title} / ${under}`);
});

test('somebody else’s family, and mine who is only away', () => {
  const all = (f: FileLife) => { for (const name of ['Leo Hart', 'Grandpa', 'Mom']) chat(name, '2019-02-02', '2024-02-28')(f); };
  const his = { [mineKey.personIs('Leo Hart')]: 'my husband' };
  const lost = (title: string, under = '') => { const { life, files } = made([note('2024-03-01', title, under)], all); const mine = withDied(his, life, files); return life.people.filter(({ name }) => lostBy(mine, name)).map(({ name }) => name); };
  for (const [line, under] of [['Anna’s grandpa is gone'], ["Anna's mom is dead"], ['Her mom is dead'], ['Anna told me her mom is dead'], ['Mom is gone, back on Sunday'], ['Mom died? No, she is fine'], ['Book: the mom died in chapter one'], ['My first husband died'], ['My husband is gone', 'He left for Rome till Friday'], ["Leo's mom died"]]) assert.deepEqual(lost(line, under), [], line);
  for (const [line, who] of [['Grandpa is gone', 'Grandpa'], ['Mom is dead', 'Mom'], ['My mom is gone. I left for Rome that day.', 'Mom'], ['My husband is gone', 'Leo Hart'], ['My husband died', 'Leo Hart'], ['Mom is gone. The funeral is on Friday', 'Mom']]) assert.ok(lost(line).includes(who), line);
});

test('"My husband died" is about the one I call that on their page, or whom I moved in with', () => {
  const both = (f: FileLife) => { chat('Leo Hart', '2019-02-02', '2024-02-28')(f); chat('Anna Berg', '2019-02-02', '2024-12-18')(f); };
  const lost = (line: string, words: Mine, more: Note[] = []) => {
    const { life, files } = made([note('2024-03-01', line), ...more], both);
    return lostBy(withDied(words, life, files), 'Leo Hart');
  };
  const his = { [mineKey.personIs('Leo Hart')]: 'my husband' };
  for (const line of ['My husband died', 'My husband passed away this morning', 'I lost my husband', 'We buried my husband today', 'Умер муж', 'Мужа не стало', 'Похоронили мужа']) assert.equal(lost(line, his), 'died', line);
  for (const line of ["Anna's husband died", 'Her husband died', 'У Ани умер муж', "My husband's mother died", 'My husband died laughing', 'Муж не умер', 'My wife died']) assert.equal(lost(line, his), null, line);
  for (const [who, line] of [['my best friend', 'My best friend died'], ['my son', 'My son died'], ['my partner', 'My partner died']]) assert.equal(lost(line, { [mineKey.personIs('Leo Hart')]: who }), 'died', line);
  assert.equal(lost('A friend of the neighbors died', { [mineKey.personIs('Leo Hart')]: 'my best friend' }), null);
  // I said it of nobody: the one I moved in with is quiet then, and nobody else is
  assert.equal(lost('My husband died', {}), null);
  assert.equal(lost('My husband died', {}, [note('2022-04-01', 'Moved in with Leo')]), 'over');
  assert.equal(lost('My husband died', { [mineKey.personIs('Leo Hart')]: 'my brother' }, [note('2022-04-01', 'Moved in with Leo')]), null);
  assert.equal(lost('My husband died', { [mineKey.personIs('Leo Hart')]: 'my ex-husband' }), null);
});

test('what someone and I ended', () => {
  const met = [note('2015-07-04', 'Met Tom'), note('2017-01-01', 'Moved in with Tom')];
  assert.ok(comes(met).includes('Ten years since I met Tom'));
  for (const line of ['Broke up with Tom', 'Tom and I broke up', 'We broke up', 'Divorced', 'The divorce is final', 'Tom left me', 'Расстались с Томом', 'Мы развелись']) assert.deepEqual(comes([...met, note('2020-02-01', line)]), [], line);
  for (const text of ['we broke up', 'Tom and I split up last night', "I'm getting divorced", 'he broke up with me']) {
    assert.ok(!comes([note('2015-07-04', 'Got married'), ...met], (files) => files.said.push(['2020-02-01', 'Anna Berg', '', text])).some((one) => /married|moved in/.test(one)), text);
  }
  // our wedding, and its day in my calendar
  assert.deepEqual(comes([note('2015-07-04', 'Our wedding'), note('2015-07-04', 'Got married'), note('2015-07-04', 'Our wedding anniversary'), note('2020-02-01', 'We got divorced')]), []);
  assert.ok(comes([note('2015-07-04', 'Our wedding anniversary')]).includes('Our wedding anniversary'));
  // whom I met after it stays, and so does a friend when it was with another one
  const after = comes([...met, note('2020-02-01', 'Broke up with Tom'), note('2021-03-14', 'Met Leo'), note('2012-05-05', 'Met Anna')]);
  assert.ok(after.includes('Four years since I met Leo') && after.includes('13 years since I met Anna') && !after.some((text) => text.includes('Tom')), after.join());
  // somebody else's
  for (const line of ['Anna got divorced', 'My parents are getting divorced', "Helped Anna after her breakup", 'Mom and Dad separated', 'Broke up the concrete in the yard with Leo']) assert.ok(comes([...met, note('2020-02-01', line)]).includes('Ten years since I met Tom'), line);
  // together again
  assert.ok(comes([...met, note('2018-02-01', 'Broke up with Tom'), note('2019-02-01', 'Moved in with Tom')]).includes('Ten years since I met Tom'));
  // an ex by my own word, and a trip with one
  assert.ok(!comes([], (files) => { chat('Ann Lee', '2010-01-01', '2024-12-01')(files); chat('Tom Reed', '2015-07-04', '2024-12-01')(files); }, { [mineKey.personIs('Tom Reed')]: 'my ex-husband' }).some((text) => text.includes('Tom')));
});

test('whom a line names', () => {
  assert.deepEqual(whoIn('Moved in with Leo'), ['leo']);
  assert.deepEqual(whoIn('Tom and I broke up'), ['tom']);
  assert.deepEqual(whoIn('Krakow with Grandpa'), ['Grandpa']);
  assert.deepEqual(whoIn('Met in March'), []);
});

test("Irene's year has every date it had, and the rule costs next to nothing", () => {
  const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
  const life = buildLife(photos, [], [], towns, files);
  const mine = {};
  assert.equal(withDied(mine, life, files), mine);
  assert.equal(sureDates({ life, files, mine, today: '2026-12-24' }, '2027-01-01', '2027-12-31').length, 12);
  const big = new FileLife();
  for (let i = 0; i < 40000; i += 1) big.said.push([`20${10 + (i % 15)}-05-05`, `Person ${i % 400}`, '', i % 200 ? 'see you at seven then, I will bring the cake' : 'my phone died, sorry, call me later']);
  const lots = buildLife([], [], [], towns, big);
  const start = performance.now();
  over(lots, big).died(['Anna']);
  assert.ok(performance.now() - start < 400, `${performance.now() - start}`);
});
