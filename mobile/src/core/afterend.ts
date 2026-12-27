// A question about a time my copies don't reach: "How many messages did I write last month?" when my chats end in November. Nothing is
// counted then, as if it had been none, and no other line of that month stands in for an answer: it says where that part of my data
// ends. Steps, sleep and moods say so by themselves (answers.ts). Phone-only.

import { inRussian, timesIn, type Entry } from './ask.ts';
import { monthTitle, when } from './dates.ts';
import { FUTURE } from './future.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

type Part = { en: RegExp; ru: RegExp; is: (kind: string) => boolean; says: (month: string) => string; saysRu: string };
const of = (...kinds: string[]) => (kind: string) => kinds.includes(kind);
const PARTS: Part[] = [
  {
    en: /\b(?:messages?|texts?|texted|texting|chats?|chatted)\b|\b(?:talk|talked|write|wrote|spoke|speak|writing|talking) (?:to|with|most)\b/u,
    ru: /сообщени|переписыва|переписк|(?:с кем|кому) (?:я )?(?:\p{L}+ )*(?:писал|говорил|общал)/u,
    is: of('messages', 'chat'), says: (month) => `My chats here end in ${month}`, saysRu: 'Мои переписки здесь заканчиваются:',
  },
  { en: /\b(?:photos?|pictures?|pics)\b/u, ru: /фото|снимк/u, is: of('photos'), says: (month) => `The newest photo here is from ${month}`, saysRu: 'Самое новое фото здесь:' },
  { en: /\b(?:listen(?:ed|ing)?|music|songs?|artists?|bands?|albums?|tracks?)\b/u, ru: /слушал|музык|песн/u, is: of('music'), says: (month) => `My music here ends in ${month}`, saysRu: 'Моя музыка здесь заканчивается:' },
  { en: /\b(?:posts?|posted|tweets?|tweeted)\b/u, ru: /(?<!\p{L})пост(?:ов|ы|а)?(?!\p{L})|публикаци/u, is: (kind) => / post$/u.test(kind), says: (month) => `The newest post here is from ${month}`, saysRu: 'Самый новый пост здесь:' },
  { en: /\b(?:search(?:ed|es)?|googled?|look(?:ed)? up)\b/u, ru: /(?<!\p{L})(?:искал|гуглил)/u, is: of('searches'), says: (month) => `My searches here end in ${month}`, saysRu: 'Мои поиски здесь заканчиваются:' },
  { en: /\b(?:watch(?:ed)?|films?|movies?|tv shows?|series)\b/u, ru: /смотрел|фильм|сериал/u, is: of('watched'), says: (month) => `The newest film or show here is from ${month}`, saysRu: 'Самый новый фильм или сериал здесь:' },
  { en: /\bbooks?\b|\bdid (?:i|we) read\b/u, ru: /(?<!\p{L})(?:прочитал|читал|книг)/u, is: of('book read'), says: (month) => `The newest book here is from ${month}`, saysRu: 'Самая новая книга здесь:' },
  { en: /^where (?:was|were|did|have) (?:i|we)\b|\b(?:trips?|travell?ed|travel)\b/u, ru: /^где (?:я|мы) был|^куда (?:я|мы) (?:\p{L}+ )?(?:ездил|летал)|поездк|путешеств/u, is: of('photos', 'trip', 'location history'), says: (month) => `What I have about where I was ends in ${month}`, saysRu: 'То, что известно о моих местах, заканчивается:' },
];

/** The two ways to say that nothing was found (lead.ts). */
const NOTHING = /^Nothing here (?:says so|is from)|ничего (?:нет|не сказано)\.$/u;
/** "Lately" has its own answer, with the newest of everything (lately.ts). */
const LATELY = /\b(?:lately|recently|these days)\b|(?<!\p{L})(?:недавно|в последнее время)(?!\p{L})/iu;

/** The last month something of a part is from, or null when there is none of it or only a year is known. */
function endOf(found: readonly Entry[], is: Part['is']): string | null {
  let last = '';
  for (const { kind, day } of found) if (is(kind) && day.length > 6 && day > last) last = day;
  return last ? last.slice(0, 7) : null;
}

/** Where that part of my data ends, when the whole time the question names is after it and isn't still to come. */
export function afterTheEnd(question: string, reply: Reply, at: Pick<LeadLife, 'found' | 'today'>): Reply | null {
  if (reply.kind !== 'answer' && reply.kind !== 'unknown') return null;
  const { times, vague } = timesIn(question, at.today);
  if (vague || times.length !== 1 || LATELY.test(question) || FUTURE.test(question.toLowerCase())) return null; // "Will I travel this year?" asks for what is still to come
  const [[label, first]] = times;
  const number = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
  if (first > number(at.today)) return null;
  const russian = inRussian(question);
  // it already says why there is nothing: "No book here is from May 2026."
  if (reply.kind === 'unknown' && !NOTHING.test(reply.why)) return null;
  const plain = question.toLowerCase().replace(/[’‘]/gu, "'").trim();
  for (const { en, ru: said, is, says, saysRu } of PARTS) {
    if (!(russian ? said : en).test(plain)) continue;
    const end = endOf(at.found, is);
    if (!end || number(end) >= first) continue;
    const say = russian ? `${saysRu} ${ru.date(when(end))}. Позже здесь ничего нет.` : `${says(monthTitle(end))}, so I can't say for ${label}.`;
    return { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true, open: 'more' };
  }
  return null;
}
