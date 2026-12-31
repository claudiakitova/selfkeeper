// "Which languages do I speak?": which ones I write in, counted in my own lines, for nobody writes that down. What I speak and never write
// isn't known, so it is said as what it is.
//
// In English and Russian. Phone-only.

import type { LeadLife, Reply } from './lead.ts';
import { OWN } from './lead.ts';
import { learnedTongues } from './mybasics.ts';
import { toldOf } from './nearest.ts';
import { NAMES, ofScript, tongueOf, wordsOf, type Tongue } from './tongues.ts';
import * as ru from './words.ts';

const ASKED = /^(?:(?:so|and) )?(?:(?:what|which|how many) languages? (?:do|can|did) i (?:speak|know|write|talk|use|understand)(?: in)?|(?:what|which) (?:is|are) my languages?)$/iu;
const ASKED_RU = /^(?:(?:а|и|ну) )?(?:(?:какие|какими|сколько|сколькими) язык\p{L}* (?:я )?(?:знаю|владею|говорю)|на (?:каких|скольких) языках (?:я )?(?:говорю|пишу|общаюсь))$/iu;
const IN_RU: Partial<Record<Tongue, string>> = {
  en: 'английском', de: 'немецком', fr: 'французском', es: 'испанском', it: 'итальянском', pt: 'португальском', nl: 'нидерландском', pl: 'польском', tr: 'турецком', sv: 'шведском', cs: 'чешском', fi: 'финском',
  ro: 'румынском', hu: 'венгерском', ru: 'русском', uk: 'украинском', ja: 'японском', ko: 'корейском', zh: 'китайском', he: 'иврите', el: 'греческом', ka: 'грузинском', hy: 'армянском', th: 'тайском',
};
/** Written in letters of its own: a few lines are proof enough, where "die" and "was" are words of two languages. */
const OWN_LETTERS = new Set<Tongue>(['ru', 'uk', 'ja', 'ko', 'zh', 'he', 'el', 'ka', 'hy', 'th']);
const LOOKED_AT = 2500; // so many of my lines, taken evenly, tell the shares well enough
const and = (some: string[], word: string): string => (some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} ${word} ${some[some.length - 1]}`);

/** «турецкий и польский»: what I learn besides, by my notes. */
export function aboutMyLanguages(question: string, life: LeadLife): Reply | null {
  const q = question.replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const russian = ru.isCyrillic(q);
  if (!(russian ? ASKED_RU : ASKED).test(q)) return null;
  const mine = life.found.filter(({ kind }) => kind === 'chat' || (OWN.has(kind) && kind !== 'calendar'));
  const step = Math.max(1, Math.floor(mine.length / LOOKED_AT));
  const sure = new Map<Tongue, number>();
  const script = { cyrillic: 0, han: 0 };
  for (let i = 0; i < mine.length; i += step) {
    const told = toldOf(mine[i]);
    const text = told ? told.mine : mine[i].text;
    if (!text || /https?:/u.test(text) || wordsOf(text).length < 3) continue;
    const is = tongueOf(text);
    // "the die was cast" has German words, and is English
    if (is && 'tongue' in is && is.tongue !== 'en' && wordsOf(text).filter((word) => /^[a-z']+$/iu.test(word) && ru.isReal(word.toLowerCase())).length * 2 > wordsOf(text).length) continue;
    if (is && 'tongue' in is) sure.set(is.tongue, (sure.get(is.tongue) ?? 0) + 1);
    else if (is) script[is.script] += 1;
  }
  for (const one of ['cyrillic', 'han'] as const) { const of = script[one] ? ofScript(one, sure) : null; if (of) sure.set(of, (sure.get(of) ?? 0) + script[one]); }
  const all = [...sure.values()].reduce((sum, n) => sum + n, 0);
  // a word or two of another language in a line isn't one I write in
  const some = [...sure].filter(([tongue, n]) => n >= Math.max(10, all * (OWN_LETTERS.has(tongue) ? 0.03 : 0.06)) && (russian ? IN_RU[tongue] : NAMES[tongue])).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (!some.length) return null;
  const names = some.map(([tongue]) => (russian ? IN_RU[tongue] : NAMES[tongue]) as string);
  const of = (n: number) => Math.round((n / all) * 100);
  const say = russian ? `По моим строкам видно, на чём я пишу: на ${and(names, 'и')}.${some.length > 1 ? ` Из каждых ста: ${some.map(([, n], i) => `${of(n)} на ${names[i]}`).join(', ')}.` : ''}`
    : `Going by my own lines, I write in ${and(names, 'and')}.${some.length > 1 ? ` Of every hundred, ${and(some.map(([, n], i) => `${of(n)} are in ${names[i]}`), 'and')}.` : ''}`;
  const also = learnedTongues(life, some.map(([tongue]) => NAMES[tongue] as string), null);
  const learned = !also.length ? '' : russian ? ` В моих записях есть и ${and(also.map(({ inRussian }) => inRussian), 'и')}.` : ` In my notes I also learn ${and(also.map(({ en }) => en), 'and')}.`;
  return { kind: 'answer', from: 'counted', say: `${say}${learned}`, lines: also.map(({ line }) => line).slice(0, 3), rest: [], sure: true };
}
