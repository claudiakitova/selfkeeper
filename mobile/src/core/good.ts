// Something good: one good thing at a time for a hard day. There is more than one kind: kind words someone wrote me with
// who and when ("Grandpa wrote: Come visit soon"), a photo of mine with its day and place, a trip, a line of my own
// that was glad or says what I love. Each card says which kind it is. Nothing to type and no counts. Kind and glad words
// are found by short lists in English and Russian; a line that also speaks of something hard is left out (gentle.ts).
//
// What never shows: anything from one of my lowest months or a month under the middle of my mood diary (well.ts:
// lowMonths), anything from a year or month I marked to handle with care, anyone I asked to keep quiet, and anything I
// said "Hide this" to. Someone I said has died: their words, and my lines that name them, only when I chose that
// person's words (goneWordsKey), and even then never words that ask for an answer I can't give ("Come visit soon").
// It begins with another card each time, and nothing comes twice in a row.
//
// Phone only: it reads my marks (core/mine.ts), so there is no Python twin. Gathering reads every reply once, so the
// screen does it after it shows and keeps the result (goodThings); the marks are applied each time (goodOrder), which is
// cheap.

import { firstName, saysWhatMatters, type OwnWord } from './about.ts';
import { touchesCare } from './care.ts';
import { inCare } from './chapters.ts';
import { count, dayNumber, joined, when } from './dates.ts';
import { hurts, takesBack } from './gentle.ts';
import type { Life, PhotoRecord } from './life.ts';
import { goodMark } from './markof.ts';
import { mineKey, marked, saidUnder, type Mine } from './mine.ts';
import type { Replied } from './moments.ts';
import { isGone, isQuiet } from './people.ts';
import { names } from './person.ts';
import type { Trip } from './places.ts';
import type { FileLife } from './readers.ts';
import { besideLinks, secret } from './secret.ts';
import { theirDay, type TheirDay } from './theirday.ts';
import { MAYBE_GONE, maybeGone } from './same.ts';
import { letRest } from './themes.ts';
import { mayMention, namesGone } from './thisday.ts';
import { lowMonths, moodMonths } from './well.ts';

/**
 * Words and phrases that make a message kind, one per line so anyone can read and add to them. A word matches at the
 * start of a word ("love" finds "Loved your story!", not "glove"). "I miss you" isn't here: on a bad night it can hurt
 * as much as it warms, so it needs a kinder word beside it.
 */
export const WARM = [
  // English
  'proud of you', 'love', 'thank', 'happy for you', 'so happy', 'glad', 'well done',
  'congrat', 'beautiful', 'amazing', 'wonderful', 'nice work', 'great job', 'good job', 'sweetheart', 'my dear',
  'darling', 'come visit', 'hugs', 'hug you', 'happy birthday', 'you can do it', 'believe in you', 'here for you', 'think of you',
  'thinking of you',
  // Russian
  'горжусь', 'люблю', 'любим', 'спасибо', 'благодар', 'рада за тебя', 'рад за тебя', 'молодец',
  'умница', 'милая', 'милый', 'родная', 'родной', 'солнышко', 'обнимаю', 'целую',
  'с днём рождения', 'с днем рождения', 'приезжай', 'верю в тебя', 'думаю о тебе',
];

const L = '\\p{L}';
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One pattern for the whole list, made once. */
const WARM_RE = new RegExp(`(?<!${L})(?:${WARM.map(escape).join('|')})`, 'iu');
/** "I don't love you", "не люблю": a kind word right after a "not" isn't kind. */
const NOT_RE = new RegExp(`(?<!${L})(?:not|never|don't|dont|doesn't|didn't|no longer|не|больше не)\\s+(?:${L}+\\s+)?(?:${WARM.map(escape).join('|')})`, 'iu');

/** Glad words of my own, in a note or a post: the list a line of mine needs one of. */
const GLAD = [
  // English
  'best', 'happy', 'happiest', 'love', 'my heart', 'laugh', 'wonderful', 'beautiful', 'amazing', 'perfect', 'so good', 'proud', 'promotion', 'celebrat', 'delicious',
  'sunshine', 'sunbeam', 'so much fun', 'unreal', 'magic', "can't believe it", 'around one table', 'grateful', 'thankful',
  // Russian
  'лучш', 'счастлив', 'счастье', 'люблю', 'обожаю', 'смеял', 'прекрасн', 'чудесн', 'красот', 'красив', 'горжусь', 'ура', 'весело', 'вкусно', 'благодар',
];
const GLAD_RE = new RegExp(`(?<!${L})(?:${GLAD.map(escape).join('|')})`, 'iu');
const NOT_GLAD_RE = new RegExp(`(?<!${L})(?:not|never|don't|dont|doesn't|didn't|isn't|wasn't|no longer|не)\\s+(?:${L}+\\s+)?(?:${GLAD.map(escape).join('|')})`, 'iu');

/** Whether someone's message is kind. */
export const warm = (text: string) => WARM_RE.test(text) && !NOT_RE.test(text) && !hurts(text) && !takesBack(text);

/** Whether a line of my own is glad. */
export const glad = (text: string) => GLAD_RE.test(text) && !NOT_GLAD_RE.test(text) && !hurts(text);

/** Words that ask for an answer: from someone who has died, they are the ones that hurt, so they never show by
 * themselves, even when I chose that person's words. */
const ASKS_RE = /(?<!\p{L})(?:miss|come (?:visit|over|home|and)|visit|see you|call me|waiting|when (?:will|are)|are you|скуча|соскуч|приезжай|приходи|жду|когда|позвони|увидимся|до встречи)|\?/iu;

export type Good =
  | ({ kind: 'words'; key: string; person: string; said: string } & TheirDay)
  | { kind: 'photo'; key: string; photoId: string; day: string; place: string | null; best: boolean }
  | { kind: 'trip'; key: string; photoId: string | null; day: string; until: string; place: string; days: number }
  | { kind: 'mine'; key: string; text: string; day: string };
export type GoodKind = Good['kind'];

/** A kind message, or a line of mine, longer than this is a letter, not a few words: left for its own page. */
export const LONGEST = 240;

type Gather = {
  life: Pick<Life, 'months' | 'trips'> | null;
  replies: Replied;
  photos: Map<string, Pick<PhotoRecord, 'day' | 'place'>>;
  /** my mood diary: what comes from my lowest months is never gathered */
  moods: FileLife['moods'];
  ownWords?: OwnWord[];
};

/** A photo from the middle of a trip, or null. */
function tripPhoto(life: Pick<Life, 'months'>, photos: Gather['photos'], trip: Pick<Trip, 'start' | 'end'>): string | null {
  const ids: string[] = [];
  for (const month of new Set([trip.start.slice(0, 7), trip.end.slice(0, 7)])) {
    for (const id of life.months.get(month)?.photoIds ?? []) {
      const day = photos.get(id)?.day;
      if (day && day >= trip.start && day <= trip.end) ids.push(id);
    }
  }
  return ids[Math.floor(ids.length / 2)] ?? null;
}

/**
 * Every good thing a life has, gathered once (the screen keeps it): the kind words people wrote me, each said once (the
 * newest time); my trips, each with a photo from it; one photo from each month that has photos; and lines of my own, from
 * my notes and posts, that are glad or say what I want, love or believe. Nothing from my low months. My marks are not
 * applied here: see goodOrder. Words stand alone: a photo beside words that aren't about it reads as if they were (her
 * correction for the memory cards).
 */
export function goodThings({ life, replies, photos, moods, ownWords = [] }: Gather): Good[] {
  const out: Good[] = [];
  const low = lowMonths(moods);
  const isLow = (day: string) => low.has(day.slice(0, 7));
  const words = new Map<string, Good & { kind: 'words' }>();
  for (const [answered, person, said, , wrote] of replies) {
    const text = said.trim();
    const at = theirDay(answered, wrote);
    const day = at.day;
    if (!text || text.length > LONGEST || isLow(answered) || isLow(day) || !warm(text) || secret(text) || besideLinks(text) === 0) continue;
    const key = `w:${person}\n${text.toLocaleLowerCase()}`;
    const before = words.get(key);
    if (before && before.day >= day) continue;
    words.set(key, { kind: 'words', key, person, said: text, ...at });
  }
  out.push(...words.values());
  if (life) {
    const best = new Set(moodMonths(moods).filter((month) => month[3] === 'good').map((month) => month[0]));
    const used = new Set<string>();
    for (const trip of life.trips) {
      if (isLow(trip.start) || isLow(trip.end) || !trip.places.length) continue;
      const id = tripPhoto(life, photos, trip);
      if (id) used.add(id);
      out.push({ kind: 'trip', key: `t:${trip.start}`, photoId: id, day: trip.start, until: trip.end, place: joined(trip.places.slice(0, 2)), days: trip.days });
    }
    for (const [month, view] of life.months) {
      if (!view.photoIds.length || low.has(month)) continue;
      const id = view.photoIds[Math.floor(view.photoIds.length / 2)];
      if (used.has(id)) continue; // already the picture of its trip
      const photo = photos.get(id);
      out.push({ kind: 'photo', key: `p:${id}`, photoId: id, day: photo?.day ?? month, place: photo?.place ?? null, best: best.has(month) });
    }
  }
  const said = new Set<string>();
  const add = (day: string, given: string) => {
    const text = given.trim();
    if (!text || said.has(text) || text.length > LONGEST || isLow(day) || secret(text) || besideLinks(text) === 0) return;
    said.add(text);
    out.push({ kind: 'mine', key: `m:${text}`, text, day });
  };
  for (const { day, text } of ownWords) if (!hurts(text) && ((saysWhatMatters(text) && !NEEDS.test(text.trim())) || warm(text))) add(day, text);
  for (const view of life?.months.values() ?? []) {
    for (const [day, , text] of view.posts) if (glad(text)) add(day, text);
    for (const { date, title, note } of view.notes) {
      const text = note.trim() ? `${title.trim()}: ${note.trim()}` : title;
      if (glad(text)) add(date, text);
    }
  }
  return out;
}

/** "I need more time" says what I lacked, not something good. */
const NEEDS = /^(?:i (?:really |still |just )?need|мне (?:очень )?нужн)/iu;

/** A number from a seed, the same every time: the order of one opening. */
function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------- my word on what shows ----------

const NOT_THIS = 'good-not:';
/** "Hide this": the thing never shows here again. Only its day is kept beside a mark that can't be read (markof.ts), never their words. */
export const notThisKey = (good: Pick<Good, 'key'>) => `${NOT_THIS}${goodMark(good.key)}`;

/** I chose to see the kind words of this person, who has died: "yes". */
export const goneWordsKey = mineKey.personGoodWords;

/** What I hid here, as [the key to clear, its name], the last one first. The name is read from my data, and when it isn't there any more
 * only what kind of thing it was and its day are said. */
export function takenOut(mine: Mine, goods: Good[] = []): [key: string, name: string][] {
  const out = saidUnder(mine, NOT_THIS);
  if (!out.length) return [];
  const names = new Map(goods.map((good) => [goodMark(good.key), good] as const));
  const KINDS: Record<string, string> = { w: 'Kind words', m: 'My own words', t: 'A trip', p: 'A photo' };
  return out.map(([id, day]): [string, string] => {
    const good = names.get(id);
    return [`${NOT_THIS}${id}`, good ? goodName(good) : `${KINDS[id[0]] ?? 'Something good'}${/^\d/u.test(day) ? `, ${when(day)}` : ''}`];
  }).reverse();
}

/** People who have died and whose kind words this life has, with whether I chose to see them here. */
export function goneWithWords(goods: Good[], mine: Mine): { name: string; shown: string; chosen: boolean }[] {
  const found = new Set<string>();
  for (const good of goods) if (good.kind === 'words' && isGone(mine, good.person) && !isQuiet(mine, good.person) && !ASKS_RE.test(good.said)) found.add(good.person);
  return [...found].map((name) => ({ name, shown: firstName(name), chosen: marked(mine, goneWordsKey(name)) }));
}

/** The names I said have died and whose words I didn't choose to see here, and whom my own lines say I lost (over.ts: withDied). */
const goneUnchosen = (mine: Mine): string[] => [
  ...saidUnder(mine, 'person:')
    .filter(([id]) => id.endsWith(':gone'))
    .map(([id]) => id.slice(0, -':gone'.length))
    .filter((name) => !marked(mine, goneWordsKey(name))),
  ...saidUnder(mine, MAYBE_GONE).map(([name]) => name),
];

/** My words without the marks of the dead whose words I did choose: then what I wrote about them may show too. */
const chosen = new WeakMap<Mine, Mine>();
function withoutChosen(mine: Mine): Mine {
  let left = chosen.get(mine);
  if (!left) chosen.set(mine, (left = Object.fromEntries(Object.entries(mine).filter(([key]) => !/^person:.*:gone$/su.test(key) || !marked(mine, goneWordsKey(key.slice('person:'.length, -':gone'.length)))))));
  return left;
}

/** Whether this good thing may show, by my marks: see the rules at the top of this file. */
export function allowed(good: Good, mine: Mine, gone: string[] = goneUnchosen(mine)): boolean {
  if (marked(mine, notThisKey(good)) || touchesCare((day) => inCare(mine, day), good)) return false;
  if (good.kind === 'trip') return !inCare(mine, good.until);
  if (good.kind === 'mine') return mayMention(mine, good.text) && !letRest(mine, good.text) && !(gone.length && namesGone(withoutChosen(mine), good.text)) && !gone.some((name) => names(good.text, name) || names(good.text, firstName(name)));
  if (good.kind === 'photo') return true;
  if (isQuiet(mine, good.person) || maybeGone(mine, good.person) || letRest(mine, good.said)) return false;
  return !isGone(mine, good.person) || (marked(mine, goneWordsKey(good.person)) && !ASKS_RE.test(good.said));
}

/** No more plain photos than this, or than there are other good things: otherwise a long life ends in a run of them. */
const PHOTOS = 6;

/**
 * The good things in this opening's order, without what my marks keep out: each kind shuffled, then taken in turn, so
 * the first few cards are of more than one kind. `turn` is another number each time the screen opens, so it begins with
 * another card and another kind; `last` is the card I saw last, which never comes first.
 */
export function goodOrder(goods: Good[], mine: Mine, today: string, turn = 0, last: string | null = null): Good[] {
  const next = seeded(dayNumber(today) * 1009 + turn);
  const gone = goneUnchosen(mine);
  // shuffled first, then what may not show is left out: taking one out never puts the rest in another order
  const of = <K extends GoodKind>(kind: K) => shuffled(goods.filter((good): good is Good & { kind: K } => good.kind === kind), next).filter((good) => allowed(good, mine, gone));
  const [words, trips, own] = [of('words'), of('trip'), of('mine')];
  // photos of my best months before the others
  const photos = of('photo').sort((a, b) => Number(b.best) - Number(a.best)).slice(0, Math.max(PHOTOS, words.length + trips.length + own.length));
  const kinds: Good[][] = [words, photos, own, trips].filter((list) => list.length);
  const from = kinds.length ? Math.abs(turn) % kinds.length : 0;
  const turned = [...kinds.slice(from), ...kinds.slice(0, from)];
  const out: Good[] = [];
  for (let i = 0; turned.some((list) => i < list.length); i++) for (const list of turned) if (i < list.length) out.push(list[i]);
  if (last && out.length > 1 && out[0].key === last) out.push(out.shift() as Good);
  return out;
}

/** What kind of good thing a card is, said over it. */
export function goodKindWords(good: Good): string {
  if (good.kind === 'words') return 'Kind words';
  if (good.kind === 'trip') return 'A trip of mine';
  if (good.kind === 'mine') return 'My own words';
  return good.best ? 'From one of my best months' : 'A photo of mine';
}

/** A good thing's name in one line, for the list of what I took out: "Leo wrote: “Love you”", "Berlin, Jun 27, 2023". */
export function goodName(good: Good): string {
  if (good.kind === 'words') return `${firstName(good.person)} wrote: “${good.said}”`;
  if (good.kind === 'mine') return `I wrote: “${good.text}”`;
  if (good.kind === 'trip') return `${good.place}, ${when(good.day.slice(0, 7))}, ${count(good.days, 'day')}`;
  return `A photo, ${good.place ? `${good.place}, ` : ''}${when(good.day)}`;
}
