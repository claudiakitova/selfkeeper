// "Who is my brother?", "What's my grandmother's name?", "Do I have a sister?", «Как зовут мою маму?»: a line of mine that says "my brother
// Hugo", or a note about my father. A post with the word "father" in it is about anybody's.
//
// In English and Russian. Phone-only.

import type { Entry, Marks } from './ask.ts';
import { careHidden } from './ask.ts';
import { kinOf } from './kin.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import { isAnimal } from './oneplace.ts';
import * as ru from './words.ts';

const WHO = /^(?:(?:so|and) )?(?:who(?: is| was| are|'s)|tell me about) my (\p{L}+)$/iu;
const NAMED = /^(?:(?:so|and) )?what(?: is| was|'s) (?:my (\p{L}+?)(?:'s|s)? name|the name of my (\p{L}+))$/iu;
const HAVE = /^(?:(?:so|and) )?(?:do i have (?:a |an |any )?(\p{L}+)|how many (\p{L}+) do i have)$/iu;
const WHO_RU = /^(?:(?:а|и) )?(?:кто (?:был\p{L}? )?мо(?:й|я|и)|расскажи (?:про|о|об|обо) мо\p{L}+) (\p{L}+)$/iu;
const NAMED_RU = /^(?:(?:а|и) )?как (?:зовут|звали|зовут-то) мо\p{L}+ (\p{L}+)$|^(?:а )?как мо\p{L}+ (\p{L}+) (?:зовут|звали)$/iu;
const HAVE_RU = /^(?:(?:а|и) )?(?:есть ли у меня|у меня есть|сколько у меня) (\p{L}+)$/iu;
const SEVERAL: [RegExp, string[]][] = [[/^(?:siblings?|братья|братья и сестры|сестры)$/iu, ['brother', 'sister']], [/^(?:grandparents?)$/iu, ['grandmother', 'grandfather']], [/^(?:kids?|children|дети|детей)$/iu, ['son', 'daughter']], [/^(?:brothers|братьев)$/iu, ['brother']], [/^(?:sisters|сест[её]р)$/iu, ['sister']]];
/** What a word for one of a family says somebody is: the ones of kin.ts and those that need "my" beside them. */
const MORE: [string, RegExp][] = [
  ['son', /^(?:sons?|сын(?:а|у|ом|е|ок|очек|овья|овей)?)$/iu], ['daughter', /^(?:daughters?|доч(?:ь|ери|ерью|ка|ки|ке|ку|кой))$/iu], ['cousin', /^(?:cousins?|кузен\p{L}*|кузин\p{L}*)$/iu],
  ['uncle', /^(?:uncles?|дяд(?:я|и|е|ю|ей))$/iu], ['aunt', /^(?:aunt(?:s|ie)?|т[её]т(?:я|и|е|ю|ей|ка|ки|ке|ку|кой))$/iu], ['nephew', /^(?:nephews?|племянник\p{L}*)$/iu], ['niece', /^(?:nieces?|племянниц\p{L}*)$/iu],
  ['husband', /^(?:husband|муж(?:а|у|ем|е)?)$/iu], ['wife', /^(?:wife|жен(?:а|ы|е|у|ой))$/iu],
];
const kinName = (word: string): string | null => MORE.find(([, is]) => is.test(word))?.[0] ?? kinOf(word.toLowerCase())?.toLowerCase() ?? null;
const MINE = /^(?:my|мо(?:й|я|е|и|его|ей|ему|ю|им|[её]м|их|ими))$/iu;
/** Not one of these is a name, though it starts with a capital letter. */
const NO_NAME = /^(?:The|This|That|And|But|Then|She|He|We|You|They|It|My|Our|Today|Now|So|Who|What|When|I|И|А|Но|Это|Он|Она|Мы|Вы|Ты|Я|Сегодня|Теперь|Только|Опять|Если|Когда)$/u;
/** "My grandmother was called Rosa", "My brother's name is Hugo", «бабушку звали Розой». */
const CALLED = /^(?:(?:'s|’s)? (?:name )?(?:is |was )?(?:named |called )|(?:'s|’s) name (?:is |was )|,? (?:все )?(?:звали|зовут) |,? (?:[Uu]ncle|[Aa]unt|[Дд]яд[яюи]|[Тт][её]т[яюи]) )(\p{Lu}\p{Ll}+)/u;
/** «Соседа моей бабушки зовут Лев»: the name is his and not hers. */
const HAS_A_NAME = /^,? (?:все )?(?:звали|зовут) /u;
const A_DEATH = /(?<!\p{L})(?:died|passed away|dead|funeral|умер\p{L}*|похорон\p{L}*|не стало)(?!\p{L})/iu;

export type KinAsked = { kins: string[]; named: boolean; have: boolean };
export function kinAsked(question: string): KinAsked | null {
  const q = question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/\s+/gu, ' ').trim();
  const is = (one: RegExp) => { const found = one.exec(q); return found?.slice(1).find(Boolean) ?? null; };
  const russian = ru.isCyrillic(q);
  const named = is(russian ? NAMED_RU : NAMED);
  const have = is(russian ? HAVE_RU : HAVE);
  const word = named ?? have ?? is(russian ? WHO_RU : WHO);
  if (!word) return null;
  const kins = SEVERAL.find(([some]) => some.test(word))?.[1] ?? [kinName(word)].filter((one): one is string => one !== null);
  return kins.length ? { kins, named: !!named, have: !!have } : null;
}

type Told = { entry: Entry; name: string | null; worth: number; at: number };
const upper = (text: string) => text.slice(0, 1).toUpperCase() + text.slice(1);
/** A word for somebody of my family in a line of mine, with "my" before it: `mine` is that word, `of` the one before it. */
type Named = { line: number; entry: Entry; kin: string; word: string; index: number; mine: string; at: number; of: string | undefined };
const NAMED_IN = new WeakMap<Entry[], Named[]>();
/** Every such word in my lines, read once for a life: one question about my family is asked in several ways, and each read all of them. */
function familyIn(found: Entry[]): Named[] {
  let all = NAMED_IN.get(found);
  if (all) return all;
  NAMED_IN.set(found, (all = []));
  const kins = new Map<string, string | null>();
  for (const [line, entry] of found.entries()) {
    if (!OWN.has(entry.kind) || entry.text.length > 6000 || !/my|мо/iu.test(entry.text)) continue;
    const words = [...entry.text.matchAll(/\p{L}[\p{L}'’-]*/gu)];
    for (const [i, { 0: word, index }] of words.entries()) {
      if (i === 0 || word.length < 3 || /['’]s$/u.test(words[i - 1][0]) || !(MINE.test(words[i - 1][0]) || (i > 1 && MINE.test(words[i - 2][0]) && /^\p{Ll}/u.test(words[i - 1][0])))) continue;
      let kin = kins.get(word);
      if (kin === undefined) kins.set(word, (kin = kinName(word)));
      if (kin) all.push({ line, entry, kin, word, index, mine: words[i - 1][0], at: words[i - 1].index, of: i > 1 ? words[MINE.test(words[i - 1][0]) ? i - 2 : i - 3]?.[0] : undefined });
    }
  }
  return all;
}
/** The sentence a word stands in. */
const sentenceOf = (text: string, at: number): string => { const from = Math.max(...['.', '!', '?', '\n'].map((one) => text.lastIndexOf(one, at - 1))) + 1; return /^[^.!?\n]*/u.exec(text.slice(from))![0]; };
/** What my own lines say of somebody of my family, the one that says who they are first. */
function toldOf(kins: string[], life: LeadLife, hide: ((entry: Entry) => boolean) | null): Told[] {
  const out: Told[] = [];
  let done = -1; // a line is told once
  for (const { line, entry, kin, word, index, mine, at, of } of familyIn(life.found)) {
    if (line === done || !kins.includes(kin) || entry.day > life.today || hide?.(entry)) continue;
    const after = entry.text.slice(index + word.length);
    if (HAS_A_NAME.test(after) && (/^(?:моей|моих)$/iu.test(mine) || (of && kinName(of)))) continue;
    const next = (CALLED.exec(after) ?? /^,? (\p{Lu}\p{Ll}+)/u.exec(after))?.[1];
    const name = next && !NO_NAME.test(next) && kinName(next) === null ? next : null;
    // "my daughter Pixel knocked the vase over", and Pixel is the cat
    if ((kin === 'son' || kin === 'daughter') && isAnimal(name, sentenceOf(entry.text, at), life)) continue;
    const note = entry.kind === 'my note' || entry.kind === 'Keep note' || entry.kind === 'my line' || entry.kind === 'my answer';
    const title = headOf(entry.text);
    out.push({ entry, name, at, worth: (name ? 4 : 0) + (/^, (?:an?|the) \p{Ll}/u.test(after) ? 3 : 0) + (note ? 2 : 0) + (title && title.includes(word) ? 1 : 0) - (A_DEATH.test(title || entry.text) ? 1.5 : 0) });
    done = line;
  }
  return out.sort((a, b) => b.worth - a.worth || (a.entry.day < b.entry.day ? -1 : 1));
}
const fromOf = (entry: Entry): 'post' | 'diary' | 'note' | 'mine' => (entry.kind.endsWith('post') || entry.kind === 'Instagram story' || entry.kind === 'comment' ? 'post' : entry.kind === 'diary' ? 'diary' : entry.kind === 'my note' || entry.kind === 'Keep note' ? 'note' : 'mine');

/** Of a long note the sentence that says it, under its title. */
function piece(entry: Entry, at: number): Entry {
  if (entry.text.slice(0, at).split(/\s+/u).length < 14) return entry;
  const title = headOf(entry.text);
  if (at < title.length + 2) return entry;
  let from = Math.max(...['. ', '! ', '? ', '; ', '\n', ': '].map((end) => { const i = entry.text.lastIndexOf(end, at - 1); return i < 0 ? 0 : i + end.length; }));
  // of a long sentence the few words before it are enough
  const before = [...entry.text.slice(from, at).matchAll(/\S+/gu)];
  const long = before.length > 9;
  if (long) from += before[before.length - 5].index;
  return { ...entry, text: long ? `…${entry.text.slice(from).trim()}` : upper(entry.text.slice(from).trim()) };
}

/** Who they are by the line of mine that says it. Null when it is no question about my family. */
export function byMyFamily(question: string, life: LeadLife, marks: Marks): Reply | null {
  const asked = kinAsked(question);
  if (!asked) return null;
  const russian = ru.isCyrillic(question);
  const all = toldOf(asked.kins, life, careHidden(marks, question, life.today));
  // a marriage may be over: whois.ts knows who it is now
  const best = asked.kins.some((kin) => kin === 'husband' || kin === 'wife') ? undefined : all.find(({ name }) => name !== null) ?? (asked.named ? undefined : all[0]);
  if (!best || best.worth < 2) return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: all.slice(0, 4).map(({ entry }) => entry), sure: true, settled: true };
  const reply: Reply = { kind: 'answer', from: fromOf(best.entry), say: phrase(piece(best.entry, best.at), russian), lines: [best.entry, ...all.filter((one) => one !== best && one.worth >= 2).map(({ entry }) => entry)].slice(0, 3), rest: [], sure: true, ruled: true };
  return reply;
}
