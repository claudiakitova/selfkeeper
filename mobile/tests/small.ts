// The made-up life of the app and small lives of a few lines, asked as the screen asks them. For the tests of Ask.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { firstAnswer, lifeToAsk } from '../src/core/asked.ts';
import type { LeadLife, Reply } from '../src/core/lead.ts';
import { lifeWithByHand } from '../src/core/byhand.ts';
import { buildLife, type Note } from '../src/core/life.ts';
import type { Mine } from '../src/core/mine.ts';
import { withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { FileLife, type CalendarRow } from '../src/core/readers.ts';
import { withMaybeGone } from '../src/core/same.ts';
import { sampleFromJson, sampleMine, sampleWaiting } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url));
export const towns = new Towns(gunzipSync(read('../assets/towns.tsv.gz')).toString('utf8'));
export const TODAY = '2027-01-05';
export const say = (reply: Reply): string => (reply.kind === 'answer' ? reply.say : reply.kind === 'unknown' ? `? ${reply.why}` : reply.kind);
export type Ask = (question: string, before?: string) => Promise<Reply>;

const sample = sampleFromJson(JSON.parse(read('../src/data/sample-life.json').toString('utf8')));
const life = buildLife(sample.photos, [], [], towns, sample.files);
const [lines, replies] = [records(sample.files, life), pairs(sample.files)];
/** Asking Irene Brooks's life. */
export function irene(mine: Mine = {}, today = TODAY, more: Partial<Parameters<typeof lifeToAsk>[0]> = {}): Ask {
  const at = lifeToAsk({ life: lifeWithByHand(life, mine), files: sample.files, notes: [], mine, today, name: 'Irene Brooks', records: lines, pairs: replies, ...more });
  return async (question, before) => (await firstAnswer(question, at, before)).reply;
}
/** Asking her one question after the other, each with the one before it as the screen gives it. */
export function ireneTalks(today = TODAY): (question: string) => Promise<Reply> {
  const at = lifeToAsk({ life, files: sample.files, notes: [], mine: {}, today, name: 'Irene Brooks', records: lines, pairs: replies });
  let before: string | undefined;
  return async (question) => { const { reply, meant } = await firstAnswer(question, at, before); before = meant; return reply; };
}
/** Asking her as the app shows her: with what she wrote on her pages, her reminders and the towns. A mark of null takes one of hers away. */
export function ireneWithPages(marks: Record<string, string | null> = {}, today = TODAY): Ask {
  const mine = Object.fromEntries(Object.entries({ ...sampleMine(today), ...marks }).filter((one): one is [string, string] => one[1] !== null));
  return irene(mine, today, { reminders: sampleWaiting(today), towns, sample: true });
}

type Line = [day: string, text: string];
export type Made = {
  notes?: [day: string, title: string, note?: string][]; posts?: [day: string, text: string, where?: string][]; diary?: Line[]; moods?: Line[]; calendar?: CalendarRow[]; searches?: Line[]; asked?: Line[]; work?: Line[];
  /** a chat: what they wrote and what I answered, or what one of us wrote alone */
  replies?: [day: string, person: string, theirs: string, mine: string][]; said?: [day: string, chat: string, who: string, text: string][]; people?: string[];
  /** how many messages there were with somebody in a month */
  talk?: [month: string, name: string, n: number][];
  /** the last day somebody wrote */
  lasts?: Record<string, string>;
  /** a photo of a day and the town it was taken in, and the towns of a month from the location history */
  photos?: Line[]; visits?: Line[]; homes?: [town: string, from: string, until: string][];
  mine?: Mine; today?: string;
};
/** Asking a small life of a few lines. */
export function small(made: Made): Ask {
  const at = lifeOf(made);
  return async (question, before) => (await firstAnswer(question, at, before)).reply;
}
/** What Ask is given of such a life. */
export function lifeOf({ notes = [], posts = [], diary = [], moods = [], calendar = [], searches = [], asked = [], work = [], said = [], people = [], photos = [], visits = [], homes = [], talk = [], mine = {}, today = TODAY, ...rest }: Made): LeadLife {
  const f = new FileLife();
  const add = <T,>(map: Map<string, T[]>, key: string, item: T) => { if (!map.has(key)) map.set(key, []); map.get(key)?.push(item); };
  for (const [day, text, where = 'Facebook'] of posts) add(f.posts, day.slice(0, 7), [day, where, text]);
  for (const [day, text] of diary) add(f.diary, day.slice(0, 7), [day, text]);
  for (const [day, mood] of moods) add(f.moods, day.slice(0, 7), [day, mood]);
  for (const row of calendar) add(f.calendar, row[0].slice(0, 7), row);
  for (const [day, text] of searches) f.searches.set(day.slice(0, 7), new Map(f.searches.get(day.slice(0, 7))).set(text, 1));
  for (const [day, title] of asked) add(f.asked, day.slice(0, 7), [day, title]);
  for (const [month, text] of work) add(f.work, month.slice(0, 7), [month, text]);
  f.replies.push(...(rest.replies ?? []));
  f.said.push(...said);
  for (const name of new Set([...people, ...(rest.replies ?? []).map(([, person]) => person), ...said.map(([, chat]) => chat)])) f.people.set(name, { first: '2019-01-01', last: rest.lasts?.[name] ?? '2026-12-01', messages: 100, mine: 50 });
  for (const [month, name, n] of talk) f.talk.set(month, new Map(f.talk.get(month)).set(name, n));
  for (const [month, town] of visits) f.visits.set(month, new Map(f.visits.get(month)).set(town, 1));
  f.toldHomes.push(...homes);
  const own: Note[] = notes.map(([date, title, note = '']) => ({ id: `${date} ${title}`, date, title, note }));
  const built = lifeWithByHand(buildLife(photos.map(([day, place], i) => ({ id: `p${i}`, day, place })), own, [], towns, f), mine); // as ui/LifeContext.tsx does
  return lifeToAsk({ life: built, files: f, notes: own, mine: withDied(withMaybeGone(mine, built), built, f), today, name: 'Irene Brooks', records: records(f, built, own), pairs: pairs(f) });
}

/** Each question with what is said first: "? ..." for what isn't here, and the kind of a reply with no sentence of its own. */
export async function each(ask: Ask, want: [question: string, says: string | RegExp][]): Promise<void> {
  for (const [question, says] of want) {
    const got = say(await ask(question)).replace(/[\u00a0\u202f]/gu, ' ');
    if (typeof says === 'string') assert.equal(got, says, question);
    else assert.match(got, says, question);
  }
}
/** None of these questions gets an answer that looks like this. */
export async function none(ask: Ask, questions: string[], says: RegExp): Promise<void> {
  for (const question of questions) assert.doesNotMatch(say(await ask(question)), says, question);
}
