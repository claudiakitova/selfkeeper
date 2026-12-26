// How it went last time (src/core/again.ts, party.ts) and how long something has been (since.ts): "How will a new job go?"
// is told by the last one, from my own lines and moods, never by a guess, and a hard time never comes up by itself.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { askedAgain, quote, sameName, tidy } from '../src/core/again.ts';
import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import { mineKey, type Mine } from '../src/core/mine.ts';
import { Towns, type ToldHome } from '../src/core/places.ts';
import { FileLife } from '../src/core/readers.ts';
import { sampleFromJson } from '../src/core/sample.ts';
import { howLong } from '../src/core/since.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
const { photos, files } = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const life = buildLife(photos, [], [], towns, files);
const TODAY = '2026-12-24';
const all = records(files, life);
const theirs = pairs(files);

/** Asking the made-up life of the app, with my marks and on any day. */
function irene(mine: Mine = {}, today = TODAY) {
  const at = lifeToAsk({ life, files, notes: [], mine, today, name: 'Irene Brooks', records: all, pairs: theirs });
  return async (question: string) => (await firstAnswer(question, at)).reply;
}

type Made = { notes?: [day: string, title: string, note?: string][]; diary?: [day: string, text: string][]; calendar?: [day: string, title: string][]; work?: [month: string, text: string][]; moods?: Record<string, string>; people?: string[]; said?: [day: string, to: string, text: string][]; homes?: ToldHome[]; mine?: Mine; today?: string; change?: (at: LeadLife) => LeadLife };
/** Asking a small made-up life: a few notes, diary lines, jobs, and moods by month ("good", "bad"), twelve days each. */
function small({ notes = [], diary = [], calendar = [], work = [], moods = {}, people = [], said = [], homes, mine = {}, today = TODAY, change = (at) => at }: Made) {
  const f = new FileLife();
  const add = <T,>(map: Map<string, T[]>, key: string, item: T) => { if (!map.has(key)) map.set(key, []); map.get(key)?.push(item); };
  for (const [day, text] of diary) add(f.diary, day.slice(0, 7), [day, text]);
  for (const [day, title] of calendar) add(f.calendar, day.slice(0, 7), [day, title]);
  for (const [month, text] of work) add(f.work, month, [month, text]);
  for (const [month, mood] of Object.entries(moods)) f.moods.set(month, Array.from({ length: mood.startsWith('few ') ? 3 : 12 }, (_, n) => [`${month}-${String(n + 1).padStart(2, '0')}`, mood.replace('few ', '')]));
  for (const name of people) f.people.set(name, { first: '2019-01-01', last: today, messages: 100, mine: 50 });
  for (const [day, to, text] of said) f.said.push([day, to, '', text]);
  const mineOwn: Note[] = notes.map(([date, title, note = '']) => ({ id: `${date} ${title}`, date, title, note }));
  const built = buildLife([], mineOwn, (homes ?? []).map((home, n) => ({ ...home, id: String(n) })), towns, f);
  const at = change(lifeToAsk({ life: built, files: f, notes: mineOwn, mine, today, name: 'Irene Brooks', records: records(f, built, mineOwn), pairs: pairs(f), homes }));
  return async (question: string) => (await firstAnswer(question, at)).reply;
}
const say = (reply: Reply) => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? `? ${reply.why}` : reply.kind);
const NOTHING = '? Nothing here says so.';
const NOT_YET = '? That hasn’t happened yet. Nothing here can tell.';
const BACK_UP = 'Last time, in June 2024, the first month was one of my best. July was low, and by August I was back up.';
const MOVE = '“Moved in with Leo: The apartment near the park.” The next day: “Boxes everywhere. We wanted a home with room for both our desks.”';

test('a new job: how the last one went, by my moods, with my own lines from it', async () => {
  const ask = irene();
  for (const question of ['How will a new job go?', 'how will my new job go', 'new job, how will it go', 'What happened last time I changed jobs?', 'What should I expect at a new job?', 'how did it go last time i started a new job', 'New job... what to expect?']) assert.equal(say(await ask(question)), BACK_UP, question);
  for (const question of ['Will I like my new job?', 'Will the new job be hard?', 'should i be nervous about the new job']) assert.equal(say(await ask(question)), `I can't know that yet. ${BACK_UP}`, question);
  const reply = await ask('How will a new job go?');
  assert.ok(reply.kind === 'answer' && reply.sure);
  assert.deepEqual([reply.from, reply.day], ['moods', '2024-06-03']);
  assert.deepEqual(reply.lines.map(({ day, kind }) => `${day} ${kind}`), ['2024-05-27 diary', '2024-06-03 diary', '2024-06-11 X post']);
  for (const question of ['Как было в прошлый раз, когда я сменила работу?', 'Как сложится новая работа?', 'Чего ждать от новой работы?']) assert.equal(say(await ask(question)), 'В прошлый раз, в июне 2024 года, первый месяц был одним из лучших. Июль был тяжёлым, а в августе снова стало хорошо.', question);
  // the first day of one job, and a job by its company
  assert.equal(say(await ask('How did my first day at Lumen go?')), 'On Jun 3, 2024 I wrote: “First day at Lumen. Everyone was kind.” Eight days later: “Senior designer! Still can\'t believe it.”');
  assert.equal(say(await ask('How did it go when I started at Lumen?')), 'In June 2024, the first month was one of my best. July was low, and by August I was back up.');
});

test('a job with no LinkedIn, no moods or too few of them: my own lines of its first weeks', async () => {
  const notes: Made['notes'] = [['2023-02-06', 'First day at the new job'], ['2023-02-20', 'Two weeks in. I know where the good coffee is.']];
  const told = 'Last time, on Feb 6, 2023, I wrote: “First day at the new job.” Two weeks later: “Two weeks in. I know where the good coffee is.”';
  const same = (moods: Made['moods']) => small({ notes: [...notes, ['2023-02-08', 'My team eats lunch together']], moods });
  assert.equal(say(await small({ notes: [notes[0], ['2023-02-20', 'Two weeks at work. I know where the good coffee is.']] })('How will a new job go?')), told.replace('Two weeks in.', 'Two weeks at work.'));
  assert.match(say(await same({})('How will a new job go?')), /^Last time, on Feb 6, 2023, I wrote: “First day at the new job.” Two days later: “My team eats lunch together.”$/u);
  // three marked days aren't a month, and six months are needed to say which are good
  const some = { '2023-03': 'awful', '2023-04': 'rad', '2023-05': 'meh', '2023-06': 'meh', '2023-07': 'bad', '2023-08': 'good' };
  assert.doesNotMatch(say(await same({ ...some, '2023-02': 'few rad' })('How will a new job go?')), /month/u);
  assert.match(say(await same({ ...some, '2023-02': 'rad' })('How will a new job go?')), /^Last time, in February 2023, the first month was one of my best\. March was low, and by April I was back up\.$/u);
  // nothing here that a job began: nothing is told of one
  assert.equal(say(await small({ notes: [['2023-02-06', 'Dinner with Sam']] })('How will a new job go?')), NOT_YET);
  // a gym isn't a job, and neither is an interview or a job I left
  assert.equal(say(await small({ notes: [['2023-02-06', 'Started at the gym']] })('How will a new job go?')), NOT_YET);
  for (const question of ['How will it be to quit my job?', 'How did it go last time I quit my job?']) assert.doesNotMatch(say(await irene()(question)), /Last time|best/u, question);
});

test('every way three months can go makes a sentence, in both languages', async () => {
  const kinds = ['good', 'hard', ''] as const;
  const seen = new Set<string>();
  for (const a of kinds) for (const b of [...kinds, null]) for (const c of [...kinds, null]) {
    const months = ([['2024-06', a], ['2024-07', b], ['2024-08', c]] as const).flatMap(([month, kind]) => (kind === null ? [] : [[month, 1, 12, kind] as [string, number, number, 'good' | 'hard' | '']]));
    const ask = small({ work: [['2024-06', 'Started as Baker at Rye']], change: (at) => ({ ...at, well: () => ({ months, sides: [] }) }) });
    for (const question of ['How will a new job go?', 'Как пойдёт новая работа?']) {
      const text = say(await ask(question));
      assert.match(text, question.startsWith('How') ? /^Last time, in June 2024, the first month was (?:one of my (?:best|lowest)|an ordinary one)\.(?: [A-Z][^.]+\.)?$/u : /^В прошлый раз, в июне 2024 года, первый месяц был [^.]+\.(?: [А-Я][^.]+\.)?$/u, `${a} ${b} ${c}`);
      assert.ok(!/undefined|null/.test(text) && (b === null && c === null) === (text.split('. ').length === 1), text);
      seen.add(text);
    }
  }
  assert.equal(seen.size, 2 * 3 * (9 + 3 + 3 + 1));
  // a job that began at the end of a month: its first full month
  const late = small({ diary: [['2024-06-27', 'First day at Rye. My hands smell of bread.']], work: [['2024-06', 'Started as Baker at Rye']], change: (at) => ({ ...at, well: () => ({ months: [['2024-06', 1, 12, 'hard'], ['2024-07', 1, 12, 'good'], ['2024-08', 1, 12, 'good']], sides: [] }) }) });
  assert.equal(say(await late('How will a new job go?')), 'Last time, in June 2024, the first full month was one of my best. August was good too.');
  // a month that isn't over isn't told
  const now = small({ work: [['2024-06', 'Started as Baker at Rye']], today: '2024-08-15', change: (at) => ({ ...at, well: () => ({ months: [['2024-06', 1, 12, 'good'], ['2024-07', 1, 12, 'good'], ['2024-08', 1, 12, 'hard']], sides: [] }) }) });
  assert.equal(say(await now('How will a new job go?')), 'Last time, in June 2024, the first month was one of my best. July was good too.');
});

test('a move, a pet and a class: what I wrote then', async () => {
  const ask = irene();
  for (const question of ['What will it be like to move?', 'How did it go last time I moved?', 'last time i moved', 'How was my last move?', 'moving again.. what should i expect']) assert.equal(say(await ask(question)), `Last time, on Apr 1, 2022, I wrote: ${MOVE}`, question);
  for (const question of ['Will the move be hard?', 'is moving hard?', 'Will I regret moving?']) assert.equal(say(await ask(question)), `I can't know that yet. Last time, on Apr 1, 2022, I wrote: ${MOVE}`, question);
  assert.equal(say(await ask('How was moving in with Leo?')), `On Apr 1, 2022 I wrote: ${MOVE}`);
  // half a sentence, with how I feel about it
  assert.equal(say(await ask('scared to move, how did it go last time')), `Last time, on Apr 1, 2022, I wrote: ${MOVE}`);
  assert.equal(say(await ask('was moving stressful')), `On Apr 1, 2022 I wrote: ${MOVE}`);
  assert.equal(say(await ask('How did the first week with Pixel go?')), 'On Mar 9, 2024 I wrote: “Brought Pixel home. She hid under the sofa for three hours.” The next day: “Meet Pixel. She owns us now.”');
  assert.match(say(await ask('Как пройдёт переезд?')), /^В прошлый раз, 1 апреля 2022, мои слова: «Moved in with Leo: The apartment near the park»\. На следующий день: «Boxes everywhere\./u);
  assert.match(say(await ask('Будет ли тяжело переехать?')), /^Этого пока не узнать\. В прошлый раз, 1 апреля 2022/u);
  for (const question of ['What should I expect from a new cat?', 'new cat - what should i expect?']) assert.equal(say(await ask(question)), 'Last time, on Mar 9, 2024, I wrote: “Brought Pixel home. She hid under the sofa for three hours.” The next day: “Meet Pixel. She owns us now.”', question);
  assert.match(say(await ask('How did my pottery class go?')), /^On Oct 6, 2025 I wrote: “Started a pottery class/u);
  // a home I typed is a move too, and only the move: a home I was born in began before anything
  const homes: ToldHome[] = [{ place: 'Brno', from: '1990-05', until: '2021-08' }, { place: 'Vienna', from: '2021-09', until: '' }];
  assert.match(say(await small({ homes, diary: [['2021-09-04', 'The neighbors brought plums. I found the light switches.']] })('How will the move go?')), /^Last time, on Sep 4, 2021, I wrote: “The neighbors brought plums\./u);
  // somebody else's, and moving on, are none of mine
  for (const question of ["How will Leo's move go?", 'How will her move go?', 'How do I move on?', 'Как пройдёт переезд Лео?']) assert.doesNotMatch(say(await ask(question)), /Last time|прошлый раз/u, question);
  assert.equal(say(await small({ notes: [['2023-05-05', 'Anna moved to Paris']] })('How will the move go?')), NOT_YET);
});

test('a trip: the last one there, and a place I have never been to', async () => {
  const ask = irene();
  assert.equal(say(await ask('How will my trip to Japan go?')), 'Last time, Apr 5–18, 2025, it was Tokyo and Kyoto for 14 days. I wrote: “Two weeks in Japan, and I want to stay forever.”');
  for (const question of ['What was it like last time in Lisbon?', 'How was the trip to Lisbon?', 'How was Lisbon?']) assert.equal(say(await ask(question)), 'Last time, Jul 2–7, 2022, it was Lisbon and Cascais for 6 days. I wrote: “Same city, one year later.”', question);
  assert.match(say(await ask('How was Lisbon in 2021?')), /^It was Lisbon and Sintra for 9 days, Aug 13–21, 2021\./u);
  assert.match(say(await ask('how was it last time in krakow')), /^Last time, May 14–18, 2026, it was Kraków for 5 days\./u);
  for (const question of ['How did my last trip go?', 'How did it go the last time I traveled?', 'What happened last time I went on a trip?', 'how was it last time i travelled']) assert.match(say(await ask(question)), /^My last trip was to Kraków, May 14–18, 2026, 5 days\. I wrote: “Grandpa found the street/u, question);
  assert.match(say(await ask('Как прошло в прошлый раз, когда я путешествовала?')), /^Последняя поездка: Краков, 14–18 мая 2026, 5 дней\. Мои слова: /u);
  assert.match(say(await ask('How will my trip to Peru go?')), /^No trip to Peru is here yet\. My last trip was to Kraków/u);
  assert.match(say(await ask('Как пройдёт поездка в Японию?')), /^В прошлый раз, 5–18 апреля 2025: Токио и Киото, 14 дней\./u);
  assert.match(say(await ask('Как пройдёт поездка в Перу?')), /^Поездки сюда \(Перу\) здесь ещё нет\. Последняя поездка: Краков/u);
  for (const question of ['how was the trip with grandpa', 'Как прошла поездка с дедушкой?']) assert.match(say(await ask(question)), /Grandpa found the street he grew up on/u, question);
  const reply = await ask('How will my trip to Japan go?');
  assert.ok(reply.kind === 'answer' && reply.day === '2025-04-05' && reply.from === 'trips');
  // the weather there, and Leo's trip, are other questions
  for (const question of ['How was the weather in Lisbon?', "How will Leo's trip to Oslo go?", 'How was June 2025?', 'How was my day?']) assert.doesNotMatch(say(await ask(question)), /Last time|last trip|It was/u, question);
});

test('any other thing: the last line of mine or of my calendar that names it', async () => {
  const ask = small({
    notes: [['2023-05-05', 'Exam in statistics', 'I knew more than I thought.'], ['2022-05-06', 'Exam in optics'], ['2024-04-01', 'Marathon', 'Slow and happy. Four hours ten.']],
    calendar: [['2023-05-05', 'Exam'], ['2024-02-01', 'Dentist'], ['2024-03-12', 'Job interview']], diary: [['2024-03-12', 'The interview was short and kind. I talked too fast.']], people: ['Anna Berg'],
  });
  assert.equal(say(await ask('How will my exam go?')), 'Last time, on May 5, 2023, I wrote: “Exam in statistics: I knew more than I thought.”');
  assert.equal(say(await ask('How will the interview go?')), 'Last time, on Mar 12, 2024, I wrote: “The interview was short and kind. I talked too fast.”');
  assert.equal(say(await ask('What happened last time I ran a marathon?')), NOTHING); // no line says I ran it
  assert.equal(say(await ask('How will the marathon go?')), 'Last time, on Apr 1, 2024, I wrote: “Marathon: Slow and happy. Four hours ten.”');
  assert.equal(say(await ask('How will the dentist go?')), 'Last time, on Feb 1, 2024, my calendar said: “Dentist.”');
  // words of time and people alone name no thing
  for (const question of ['How will the next three months go?', 'What happened last time I saw Anna?', 'How will tomorrow go?', 'What will 2027 be like?']) assert.doesNotMatch(say(await ask(question)), /Last time/u, question);
});

test('a parting, an illness and a loss are never told as last time', async () => {
  const hard = small({
    notes: [['2023-02-06', 'New job after I got fired'], ['2024-03-03', 'Moved in alone after the breakup'], ['2023-04-05', 'Surgery went fine'], ['2022-01-10', 'Adopted Rex'], ['2025-02-02', 'Rex died today'], ['2025-03-03', 'Funeral in Graz']],
    diary: [['2024-03-04', 'He left me and I have boxes everywhere']],
  });
  for (const question of ['How will a new job go?', 'How will the move go?', 'How did it go last time I moved?', 'How will my surgery go?', 'What should I expect from a new dog?', 'How did it go last time I got a dog?', 'How long have I had Rex?']) assert.doesNotMatch(say(await hard(question)), /Last time|Once before|I wrote|since/u, question);
  assert.doesNotMatch(say(await hard('How did the last funeral go?')), /Last time/u);
  // health, money, love and death keep the answers they had
  for (const question of ['How will my surgery go?', 'Will I be happy at my new job?', 'How will the wedding go?', 'What will it be like to be rich?', 'How long have I been sad?', 'How long have I been in therapy?', 'How long since we broke up?']) assert.doesNotMatch(say(await irene()(question)), /Last time|, since|years and/u, question);
  // the first weeks may have tears in them: that is how it went
  assert.match(say(await small({ notes: [['2023-02-06', 'First day at the new job']], diary: [['2023-02-07', 'Cried in the stairwell at work, then laughed with Mia.']] })('How will a new job go?')), /Cried in the stairwell/u);
});

test('a time in care stays closed unless its year is named, and nobody gone or kept out comes up', async () => {
  const care = irene({ [mineKey.care('2022-04')]: 'yes' });
  assert.doesNotMatch(say(await care('How will the move go?')), /2022|Last time/u);
  assert.equal(say(await care('How did it go last time I moved?')), '? That is from a time I handle with care. It is in My story.');
  assert.match(say(await care('How was the move in April 2022?')), /^On Apr 1, 2022 I wrote: “Moved in with Leo/u);
  assert.match(say(await irene({ [mineKey.care('2022')]: 'yes' })('How was the move in 2022?')), /^On Apr 1, 2022 I wrote/u);
  const months = irene({ [mineKey.care('2024-07')]: 'yes' });
  assert.equal(say(await months('How will a new job go?')), 'Last time, in June 2024, the first month was one of my best. August was good too.');
  // the one before it is told as an earlier one
  const two: Made = { notes: [['2019-03-04', 'Moved to Graz', 'Fourth floor, no lift.'], ['2023-02-06', 'Moved to Vienna']] };
  assert.equal(say(await small(two)('How will the move go?')), 'Last time, on Feb 6, 2023, I wrote: “Moved to Vienna.”');
  assert.equal(say(await small({ ...two, mine: { [mineKey.care('2023')]: 'yes' } })('How will the move go?')), 'Once before, on Mar 4, 2019, I wrote: “Moved to Graz: Fourth floor, no lift.”');
  for (const mark of [mineKey.personGone('Leo Hart'), mineKey.personQuiet('Leo Hart')]) assert.doesNotMatch(say(await irene({ [mark]: 'yes' })('How will the move go?')), /Leo/u, mark);
  const grandpa = irene({ [mineKey.personGone('Grandpa')]: 'yes' });
  assert.doesNotMatch(say(await grandpa("How will Grandpa's birthday go?")), /turns|94/u);
  assert.doesNotMatch(say(await grandpa('How will my trip go?')), /Grandpa/u);
  // asked for by name, his day is told
  assert.match(say(await grandpa("How was Grandpa's birthday in 2023?")), /Four generations around one table/u);
});

test('a job that has just begun is not the last time', async () => {
  const work: Made['work'] = [['2020-02', 'Started as Baker at Rye'], ['2026-12', 'Started as Baker at Salt']];
  const ask = small({ work, notes: [['2020-02-03', 'First day at Rye', 'Flour everywhere.'], ['2026-12-07', 'First day at Salt']] });
  assert.equal(say(await ask('How will my new job go?')), 'Last time, on Feb 3, 2020, I wrote: “First day at Rye: Flour everywhere.”');
  assert.equal(say(await ask('How did it go last time I changed jobs?')), 'Last time, on Dec 7, 2026, I wrote: “First day at Salt.”');
});

test("somebody's birthday: what I wrote about it, and a year with nothing says so", async () => {
  const ask = irene();
  const table = 'On Jun 18, 2023 I wrote: “Grandpa turned 90 today. Four generations around one table.”';
  for (const question of ["What did I do for Grandpa's birthday?", "How did Grandpa's birthday go?", "How was Grandpa's birthday in 2023?"]) assert.equal(say(await ask(question)), table, question);
  const next = await ask("How will Grandpa's birthday go?");
  assert.equal(say(next), `Grandpa turns 94 on June 18. ${table}`);
  assert.ok(next.kind === 'answer' && next.plan === '2027-06-18' && next.day === '2023-06-18');
  assert.equal(say(await ask("How was Mom's birthday last year?")), 'Nothing here is written about Mom\'s birthday in 2025. On May 9, 2021 I wrote: “Happy birthday, Mom. Thank you for everything.”');
  assert.equal(say(await ask('Как прошёл день рождения мамы в прошлом году?')), 'О дне рождения мамы в 2025 году здесь ничего не написано. 9 мая 2021, мои слова: «Happy birthday, Mom. Thank you for everything».');
  assert.equal(say(await ask('What did I write to Anna for her last birthday?')), '? Nothing I wrote to Anna on Mar 13, 2026 is here.');
  assert.equal(say(await ask("How was Leo's birthday last year?")), "? Leo's birthday isn't in my data.");
  // when it is, whose it is, and what to give are other questions
  assert.match(say(await ask("When is Mom's birthday?")), /^Mom's birthday is on May 9/u);
  assert.match(say(await ask('Что подарить маме на день рождения?')), /о желаниях/u);

  const sam = small({
    people: ['Sam Reed'], calendar: [['2024-08-08', "Sam's birthday"], ['2025-08-08', "Sam's birthday"], ['2026-08-08', "Sam's birthday"]],
    diary: [['2025-08-10', "Sam's birthday party. I baked the cake and it leaned."]], notes: [['2024-08-01', 'Bought a kite for Sam']],
    said: [['2026-08-08', 'Sam Reed', 'Happy birthday, Sam! See you at six.'], ['2025-08-08', 'Sam Reed', 'Happy birthday!!']],
  });
  assert.equal(say(await sam('What did I write to Sam for his last birthday?')), 'On Aug 8, 2026 I wrote to Sam: “Happy birthday, Sam! See you at six.”');
  assert.equal(say(await sam('Did I write to Sam on his birthday?')), 'Yes. On Aug 8, 2026 I wrote to Sam: “Happy birthday, Sam! See you at six.”');
  assert.equal(say(await sam("Did I forget Sam's birthday?")), 'No. On Aug 8, 2026 I wrote to Sam: “Happy birthday, Sam! See you at six.”');
  assert.equal(say(await sam("How was Sam's birthday last year?")), "On Aug 10, 2025 I wrote: “Sam's birthday party. I baked the cake and it leaned.”");
  assert.equal(say(await sam("How will Sam's birthday go?")), "Sam's birthday is on August 8. On Aug 10, 2025 I wrote: “Sam's birthday party. I baked the cake and it leaned.”");
  assert.equal(say(await sam('What did I give Sam for his birthday?')), 'On Aug 1, 2024 I wrote: “Bought a kite for Sam.”');
  assert.equal(say(await sam('What did I give Sam for his birthday last year?')), '? Nothing here says what I gave Sam for a birthday in 2025.');
});

test('how long it has been, from the first day my life has for it', async () => {
  const ask = irene();
  const told: [string, string][] = [
    ['How long have I had Pixel?', 'Two years and nine months, since March 9, 2024.'],
    ['how long has pixel been with us', 'Two years and nine months, since March 9, 2024.'],
    ['How long since I adopted Pixel?', 'Two years and nine months, since March 9, 2024.'],
    ['How many days have I had Pixel?', '1,020 days, since March 9, 2024.'],
    ['How long have Leo and I lived together?', 'Four years and eight months, since April 1, 2022.'],
    ['How long have I lived in this flat?', 'Four years and eight months, since April 1, 2022.'],
    ['How long have I lived in Berlin?', 'At least seven years and eleven months: my data begins in January 2019.'],
    ['How long have I worked at Lumen Studio?', 'Two years and six months, since June 3, 2024.'],
    ['how long have i been in this job', 'Two years and six months, since June 3, 2024.'],
    ['How long did I work at Studio Kran?', 'Three years and six months, from December 1, 2020 to May 2024.'],
    ['How many days since I met Leo?', '2,111 days, since March 14, 2021.'],
    ['How long ago did I meet Leo?', 'Five years and nine months ago, on March 14, 2021.'],
    ['How long have Leo and I been together?', "Five years and nine months, since March 14, 2021. That is since I met Leo: when we got together isn't written here."],
    ['how many days since the move', '1,728 days, since April 1, 2022.'],
    ['How long since my trip to Japan?', 'One year and eight months, since April 18, 2025.'],
    ['How long has it been since Lisbon?', 'Four years and five months, since July 7, 2022.'], // the last of two trips
    ['how long at lumen', 'Two years and six months, since June 3, 2024.'],
    ['how many days between adopting pixel and japan', '392 days, from March 9, 2024 to April 5, 2025.'],
    ['how long between meeting leo and moving in', 'One year, from March 14, 2021 to April 1, 2022.'],
    ['When will it be 2,000 days since I met Leo?', 'It was September 4, 2026, 111 days ago: 2,000 days since March 14, 2021.'],
    ['when will it be 10 years since i met leo', 'It will be March 14, 2031, in four years and two months: 10 years since March 14, 2021.'],
    ['Сколько лет у меня Pixel?', 'Два года и девять месяцев, с 9 марта 2024.'],
    ['Сколько у меня Пиксель?', 'Два года и девять месяцев, с 9 марта 2024.'],
    ['Как давно я переехала к Лео?', 'Четыре года и восемь месяцев, с 1 апреля 2022.'],
    ['Сколько прошло от знакомства с Лео до переезда?', 'Один год, с 14 марта 2021 по 1 апреля 2022.'],
    ['Сколько мы живём вместе с Лео?', 'Четыре года и восемь месяцев, с 1 апреля 2022.'],
    ['Сколько я живу в Берлине?', 'Не меньше семи лет и одиннадцати месяцев. Мои данные начинаются с января 2019.'],
    ['Как давно я работаю в Lumen Studio?', 'Два года и шесть месяцев, с 3 июня 2024.'],
    ['Сколько дней назад я встретила Лео?', '2 111 дней назад, 14 марта 2021.'],
    ['Когда будет 3000 дней, как я встретила Лео?', 'Это будет 31 мая 2029, через два года и пять месяцев: 3 000 дней с 14 марта 2021.'],
  ];
  for (const [question, answer] of told) assert.equal(say(await ask(question)).replace(/\u00a0/gu, ' '), answer, question);
  const reply = await ask('How long have I had Pixel?');
  assert.ok(reply.kind === 'answer' && reply.day === '2024-03-09' && reply.lines.length === 1);
  // what nothing here says a beginning for, and the last time I wrote to somebody, keep their answers
  for (const question of ['How long have I waited?', 'How long have I slept?', 'How long have I been working?', 'How long have I been married?', 'How long since I last wrote to Anna?', 'How long since Grandpa died?', 'How long have I known Leo?', 'How long was I in Japan?', 'how long since the wedding', 'How long since the art class?']) assert.doesNotMatch(say(await ask(question)), /, since [A-Z]|, from [A-Z]/u, question);
});

test('how long: homes I typed, months, round days, and what has ended', async () => {
  const homes: ToldHome[] = [{ place: 'Brno', from: '1990-05', until: '2021-08' }, { place: 'Vienna', from: '2021-09', until: '' }];
  const ask = small({ homes, notes: [['2024-02', 'Started learning Spanish'], ['2026-12-10', 'Adopted Rex'], ['2024-02-29', 'Quit smoking']], calendar: [['2026-11-20', 'Haircut'], ['2026-05-20', 'Haircut']] });
  assert.equal(say(await ask('How long have I lived in Vienna?')), 'Five years and three months, since September 2021.');
  assert.equal(say(await ask('How long did I live in Brno?')), '31 years and 4 months, from May 1990 to August 2021.');
  assert.equal(say(await ask('How long have I been learning Spanish?')), 'Two years and ten months, since February 2024.');
  assert.equal(say(await ask('How many days have I been learning Spanish?')), '34 months, since February 2024.'); // its day isn't known
  assert.equal(say(await ask('How long have I had Rex?')), 'Two weeks, since December 10, 2026.');
  assert.equal(say(await ask('How long since my last haircut?')), 'One month, since November 20, 2026.');
  assert.equal(say(await ask('When will it be 3 years since I quit smoking?')), 'It will be February 28, 2027, in 66 days: 3 years since February 29, 2024.');
  assert.equal(say(await ask('When will it be 14 days since I adopted Rex?')), 'It is today, December 24, 2026: 14 days since December 10, 2026.');
  // never counted on after the end
  const ended = small({ notes: [['2020-01-10', 'Adopted Rex'], ['2025-02-02', 'Rex died today'], ['2021-06-05', 'Moved in with Tom'], ['2023-03-03', 'Tom and I broke up']], people: ['Tom Vale'] });
  for (const question of ['How long have I had Rex?', 'How long have Tom and I lived together?', 'How long have we been together?']) assert.doesNotMatch(say(await ended(question)), /since/u, question);
  const gone = irene({ [mineKey.personGone('Leo Hart')]: 'yes' });
  for (const question of ['How long have Leo and I lived together?', 'How long have we been together?']) assert.doesNotMatch(say(await gone(question)), /, since/u, question);
  // the words themselves
  assert.deepEqual([howLong('2026-12-20', TODAY, null, false), howLong('2026-12-01', TODAY, null, false), howLong('2025-12-24', TODAY, null, false), howLong('2010-01-01', TODAY, null, false), howLong('2026-12-23', TODAY, 'day', false), howLong('2026-12-03', TODAY, null, true), howLong('2024-11-24', TODAY, null, true)], ['four days', 'three weeks', 'one year', '16 years and 11 months', '1 day', 'три недели', 'два года и один месяц']);
});

test('what is asked: the questions that are about another time, and the ones that are not', () => {
  const next = (question: string) => { const asked = askedAgain(question); return asked && [asked.next, asked.yesNo, asked.about]; };
  assert.deepEqual(next('How will a new job go?'), [true, false, 'a new job']);
  assert.deepEqual(next('Will the move be hard?'), [true, true, 'the move']);
  assert.deepEqual(next('So how did it go the last time I moved?'), [false, false, 'moved']);
  assert.deepEqual(next('Как пройдёт переезд?'), [true, false, 'переезд']);
  for (const question of ['Who will I talk to most?', 'How many people will come?', 'Where will I live?', 'How long have I had Pixel?', 'What did I do yesterday?', '']) assert.equal(next(question), null, question);
  assert.equal(tidy('So, new job... how will it go for me?!'), 'new job, how will it go');
  assert.equal(quote('Rested', false), '“Rested.”');
  assert.equal(quote('Ура!', true), '«Ура!»');
  // a name is known by its whole word, in either alphabet, and by what family is called
  for (const [name, word] of [['Leo Hart', 'leo'], ['Leo Hart', "Leo's"], ['Leo Hart', 'Лео'], ['Pixel', 'Пиксель'], ['Grandpa', 'grandfather'], ['Grandpa', 'дедушкой'], ['Лена', 'Лене']]) assert.ok(sameName(name, word), `${name} ${word}`);
  for (const [name, word] of [['Leo Hart', 'art'], ['Moved', 'wedd'], ['Leo Hart', 'le'], ['Anna Berg', 'an'], ['Leo Hart', 'Sam']]) assert.ok(!sameName(name, word), `${name} ${word}`);
});
