// "Which year was the hardest?", "What was the best year of my life?", «Какой год был самым счастливым?»: the years of my mood diary, by their
// average, with the years it knows said beside it. And "What have I made with my own hands?", "What have I published?": what my notes say I did.
//
// In English and Russian. Phone-only.

import { careHidden, type Entry, type Marks } from './ask.ts';
import { dateOf, phrase, type LeadLife, type Reply } from './lead.ts';
import { headOf } from './nearest.ts';
import * as ru from './words.ts';

const asWords = (question: string) => question.replace(/[’‘`]/gu, "'").replace(/[?!.\s]+$/u, '').replace(/ё/gu, 'е').replace(/\s+/gu, ' ').replace(/^(?:so|and|а|и|ну) /iu, '').trim();
const HOW = '(?<how>best|happiest|greatest|worst|hardest|saddest|toughest|most difficult|lowest)';
const HOW_RU = '(?<howRu>лучш\\p{L}+|счастлив\\p{L}+|худш\\p{L}+|тяжел\\p{L}+|трудн\\p{L}+|сложн\\p{L}+|грустн\\p{L}+|плох\\p{L}+)';
const YEAR = [
  new RegExp(`^(?:(?:which|what) (?:year|one of my years) (?:was|has been) (?:my |the )?${HOW}(?: (?:year|one|for me|of my life|in my life))*|what(?:'s| is| was)? (?:my|the) ${HOW} year(?: (?:of|in) my life| for me| ever)?|(?:my|the) ${HOW} year(?: of my life)?)$`.replace(/\(\?<how>/gu, '('), 'iu'),
  new RegExp(`^(?:как(?:ой|им) (?:был )?год (?:был )?(?:в моей жизни |для меня |у меня )?(?:сам\\p{L}+ )?${HOW_RU}(?: (?:в моей жизни|для меня))?|(?:какой )?(?:мой |был )?(?:сам\\p{L}+ )?${HOW_RU} год(?: (?:в моей жизни|моей жизни|для меня))?)$`.replace(/\(\?<howRu>/gu, '('), 'iu'),
];
const LOW = /worst|hardest|saddest|toughest|difficult|lowest|худш|тяжел|трудн|сложн|грустн|плох/iu;
const MOOD = /^Mood (\d(?:\.\d+)?) on average \((\d+) days?\)/u;

/** The years by my mood diary: a year needs sixty days with a mark, and there have to be two of them. */
export function byYearFelt(question: string, life: LeadLife): Reply | null {
  const q = asWords(question);
  if (!YEAR.some((one) => one.test(q))) return null;
  const russian = ru.isCyrillic(q);
  const years = new Map<string, { sum: number; days: number; lines: Entry[] }>();
  for (const entry of life.found) {
    const said = entry.kind === 'mood' && entry.day.length === 7 && entry.day <= life.today.slice(0, 7) ? MOOD.exec(entry.text) : null;
    if (!said) continue;
    const of = years.get(entry.day.slice(0, 4)) ?? { sum: 0, days: 0, lines: [] };
    of.sum += Number(said[1]) * Number(said[2]); of.days += Number(said[2]); of.lines.push(entry);
    years.set(entry.day.slice(0, 4), of);
  }
  const all = [...years].filter(([, { days }]) => days >= 60).map(([year, { sum, days, lines }]) => ({ year, mood: sum / days, lines }));
  if (all.length < 2) return null;
  const low = LOW.test(q);
  const order = [...all].sort((a, b) => (low ? a.mood - b.mood : b.mood - a.mood));
  const [top, next] = order;
  const said = (mood: number) => (russian ? mood.toFixed(1).replace('.', ',') : mood.toFixed(1));
  if (said(top.mood) === said(order[order.length - 1].mood)) return null;
  // a fifth of a point between the best and the hardest is little, and it is said
  const close = Math.abs(order[order.length - 1].mood - top.mood) < 0.35;
  const from = all.map(({ year }) => year).sort();
  const say = russian
    ? `По дневнику настроения ${low ? 'самым тяжёлым' : 'лучшим'} был ${top.year} год: в среднем ${said(top.mood)}. Дальше ${next.year}: ${said(next.mood)}. ${close ? 'Разница между годами небольшая. ' : ''}Настроение здесь с ${from[0]} по ${from[from.length - 1]} год.`
    : `By my mood diary, ${top.year} was my ${low ? 'hardest' : 'best'} year: ${said(top.mood)} on average. Next comes ${next.year}, ${said(next.mood)}. ${close ? 'The years are close to each other. ' : ''}It knows only ${from[0]} to ${from[from.length - 1]}.`;
  return { kind: 'answer', from: 'counted', say, lines: top.lines.slice(0, 3), rest: top.lines.slice(3), sure: true, ruled: true };
}

/** What one makes, by the verb that asks and the ones a note may have for it. */
const DONE: { asks: RegExp; does: RegExp }[] = [
  { asks: /^(?:knit(?:ted)?|crochet(?:ed)?|(?:с)?вязал\p{L}?)$/iu, does: /knit(?:ted|ting)?|crochet(?:ed|ing)?|(?:с|до)?вязал\p{L}?/iu },
  { asks: /^(?:sew|sewn|sewed|(?:с)?шил\p{L}?)$/iu, does: /sew(?:ed|ing|n)?|(?:с)?шила?/iu },
  { asks: /^(?:paint(?:ed)?|draw|drawn|(?:на)?рисовал\p{L}?)$/iu, does: /paint(?:ed|ing)|drew|drawing|(?:на)?рисовала?/iu },
  { asks: /^(?:publish(?:ed)?|release(?:d)?|(?:о|вы)публиковал\p{L}?|опубликовал\p{L}?|выпустил\p{L}?)$/iu, does: /published|released|had (?:\p{L}+ ){1,3}published|опубликовала?|выпустила?/iu },
  { asks: /^(?:build|built|creat(?:e|ed)|launch(?:ed)?|develop(?:ed)?|program(?:med)?|построил\p{L}?|создал\p{L}?|запустил\p{L}?|разработал\p{L}?)$/iu, does: /built|created|launched|released|developed|программировала?|создала?|запустила?|разработала?|построила?/iu },
  { asks: /^(?:make|made|(?:с)?делал\p{L}? своими руками|смастерил\p{L}?)$/iu, does: /made|built|created|knitted|sewed|crocheted|painted|finished (?:knitting|sewing|painting)|связала?|сшила?|нарисовала?|создала?|смастерила?|сделала? своими руками/iu },
];
const WHAT_DID_I = /^(?:what(?: (?:things|all))? (?:have i|did i)(?: ever)? (?<verb>\p{L}+)(?: (?:with my (?:own )?hands|myself|by hand|in my life|so far|ever))?|что я(?: (?:когда-либо|вообще))? (?<ru>\p{L}+(?: своими руками)?)(?: (?:в жизни|сама?|за всю жизнь))?)$/iu;
/** "I made a decision", "I made space": nothing that can be held. */
const NOT_A_THING = /(?<!\p{L})(?:made|created|built) (?:(?:a|an|the|my|some|another|up|it|him|her|them|us|new|final|big|\p{L}+ly) )*(?:decisions?|space|plans?|friends?|up|sure|money|mistakes?|peace|progress|choices?|lists?|promises?|deals?|it|room|time|efforts?|appointments?|jokes?|calls?|accounts?|profiles?|way)(?!\p{L})/iu;
export function whatIMade(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = asWords(question);
  const asked = WHAT_DID_I.exec(q)?.groups;
  const verb = asked?.verb ?? asked?.ru;
  const kind = verb ? DONE.find(({ asks }) => asks.test(verb)) : undefined;
  if (!kind) return null;
  const russian = ru.isCyrillic(q);
  const hide = careHidden(marks, question, life.today);
  const did = new RegExp(`^(?:finally |today )?(?:(?:i|we)(?:'ve)?(?: \\p{L}+ly| finally| just| finished| have)? (?:${kind.does.source})|я (?:\\p{L}+ )?(?:${kind.does.source})|(?:${kind.does.source}))(?!\\p{L})`, 'iu');
  const its = life.found.filter((entry) => {
    if (!['my note', 'Keep note', 'my line'].includes(entry.kind) || entry.day > life.today || hide?.(entry)) return false;
    const title = headOf(entry.text) || (entry.text.length < 90 ? entry.text : '');
    return did.test(title) && !NOT_A_THING.test(title);
  }).sort((a, b) => (a.day < b.day ? 1 : -1));
  if (!its.length) return null;
  if (its.length === 1) return { kind: 'answer', from: 'note', say: phrase(its[0], russian), lines: its, rest: [], sure: true, ruled: true };
  const named = its.slice(0, 5).map((entry) => `${(headOf(entry.text) || entry.text).replace(/[.!]+$/u, '')} (${dateOf(entry.day.slice(0, 7), russian)})`);
  const head = russian ? (its.length > 5 ? `По моим записям, последние из ${its.length}` : 'По моим записям') : its.length > 5 ? `By my notes, the latest of ${its.length}` : 'By my notes';
  return { kind: 'answer', from: 'note', say: `${head}: ${named.join('; ')}.`, lines: its.slice(0, 3), rest: its.slice(3, 10), sure: true, ruled: true };
}
