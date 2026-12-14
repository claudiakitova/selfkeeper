// Something good: one good thing at a time for a hard day. A photo of mine with its day and place, a few kind words
// someone wrote me with who and when ("Grandpa wrote: Come visit soon"), or a line of my own. Nothing to type and no
// counts. Kind words are found by a short list of words and phrases in English and Russian, in the messages people
// wrote me that the life keeps with each of my replies (FileLife.replies). Never from someone I asked to keep quiet, and
// never from a year or month I marked to handle with care; someone I said has died is welcome here, since their words
// are what I'd want, unless I also asked to keep them quiet. The same thing never comes twice in a row, and the order
// is another one each day.
//
// Phone only: it reads my marks (core/mine.ts), so there is no Python twin. Gathering reads every reply once, so the
// screen does it after it shows and keeps the result (goodThings); the marks are applied each time (goodOrder), which is
// cheap.

import { dayNumber } from './dates.ts';
import { saysWhatMatters } from './about.ts';
import type { Life, PhotoRecord } from './life.ts';
import { marked, mineKey, type Mine } from './mine.ts';
import type { Replied } from './moments.ts';

/**
 * Words and phrases that make a message kind, one per line so anyone can read and add to them. A word matches at the
 * start of a word ("love" finds "Loved your story!", not "glove").
 */
export const WARM = [
  // English
  'proud of you', 'love', 'miss you', 'missed you', 'thank', 'happy for you', 'so happy', 'glad', 'well done',
  'congrat', 'beautiful', 'amazing', 'wonderful', 'nice work', 'great job', 'good job', 'sweetheart', 'my dear',
  'darling', 'come visit', 'hugs', 'hug you', 'happy birthday', 'you can do it', 'believe in you', 'here for you', 'think of you',
  'thinking of you',
  // Russian
  'горжусь', 'люблю', 'любим', 'скучаю', 'соскучил', 'спасибо', 'благодар', 'рада за тебя', 'рад за тебя', 'молодец',
  'умница', 'милая', 'милый', 'родная', 'родной', 'солнышко', 'обнимаю', 'целую',
  'с днём рождения', 'с днем рождения', 'приезжай', 'верю в тебя', 'думаю о тебе',
];

const L = '\\p{L}';
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One pattern for the whole list, made once. */
const WARM_RE = new RegExp(`(?<!${L})(?:${WARM.map(escape).join('|')})`, 'iu');
/** "I don't love you", "не люблю": a kind word right after a "not" isn't kind. */
const NOT_RE = new RegExp(`(?<!${L})(?:not|never|don't|dont|doesn't|didn't|no longer|не|больше не)\\s+(?:${L}+\\s+)?(?:${WARM.map(escape).join('|')})`, 'iu');

/** Whether someone's message is kind. */
export const warm = (text: string) => WARM_RE.test(text) && !NOT_RE.test(text);

export type Good =
  | { kind: 'words'; key: string; person: string; said: string; day: string; photoId: string | null }
  | { kind: 'photo'; key: string; photoId: string; day: string; place: string | null }
  | { kind: 'mine'; key: string; text: string };

/** A kind message longer than this is a letter, not a few kind words: left for the person's page. */
const LONGEST = 240;

/**
 * Every good thing a life has, gathered once (the screen keeps it): the kind words people wrote me, each said once
 * (the newest time), with a photo of mine from that month when there is one; one photo from each month that has photos;
 * and sentences of my own where I say what I want, love or believe. Marks are not applied here: see goodOrder.
 */
export function goodThings(
  life: Pick<Life, 'months'> | null,
  replies: Replied,
  photos: Map<string, Pick<PhotoRecord, 'day' | 'place'>>,
  ownWords: string[] = [],
): Good[] {
  const out: Good[] = [];
  const words = new Map<string, Good & { kind: 'words' }>();
  for (const [day, person, said] of replies) {
    const text = said.trim();
    if (!text || text.length > LONGEST || !warm(text)) continue;
    const key = `w:${person}\n${text.toLocaleLowerCase()}`;
    const before = words.get(key);
    if (before && before.day >= day) continue;
    words.set(key, { kind: 'words', key, person, said: text, day, photoId: null });
  }
  for (const good of words.values()) {
    // Words stand alone: a photo from the same month is another moment, and a photo beside words that aren't about it
    // reads as if they were (her correction for the memory cards: a photo and unrelated words are never on one card).
    good.photoId = null;
    out.push(good);
  }
  for (const [month, view] of life?.months ?? []) {
    if (!view.photoIds.length) continue;
    const id = view.photoIds[Math.floor(view.photoIds.length / 2)];
    const photo = photos.get(id);
    out.push({ kind: 'photo', key: `p:${id}`, photoId: id, day: photo?.day ?? month, place: photo?.place ?? null });
  }
  for (const text of new Set(ownWords)) if (saysWhatMatters(text) || warm(text)) out.push({ kind: 'mine', key: `m:${text}`, text });
  return out;
}

/** A number from a seed, the same every time: the order of a day. */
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

/** Whether a day falls in a year or a month I marked to handle with care. */
const inCare = (mine: Mine, day: string) => marked(mine, mineKey.care(day.slice(0, 4))) || (day.length >= 7 && marked(mine, mineKey.care(day.slice(0, 7))));

/** Whether this good thing may show, by my marks. */
export function allowed(good: Good, mine: Mine): boolean {
  if (good.kind === 'mine') return true;
  if (inCare(mine, good.day)) return false;
  return good.kind !== 'words' || !marked(mine, mineKey.personQuiet(good.person));
}

/**
 * The good things in today's order, without what my marks keep out: each kind shuffled by the day, then taken in turn
 * (kind words, a photo, a line of mine, kind words...), so one kind doesn't fill the start and nothing shows twice in a
 * row. Another day, another order.
 */
export function goodOrder(goods: Good[], mine: Mine, today: string): Good[] {
  const next = seeded(dayNumber(today));
  const kinds = (['words', 'photo', 'mine'] as const).map((kind) => shuffled(goods.filter((g) => g.kind === kind && allowed(g, mine)), next));
  const out: Good[] = [];
  for (let i = 0; kinds.some((list) => i < list.length); i++) for (const list of kinds) if (i < list.length) out.push(list[i]);
  return out;
}
