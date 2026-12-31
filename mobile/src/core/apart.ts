// Whether what is asked stands together in a line, and is said of the ones who are asked about. A long post has a word of everything: "how do I
// greet Vera" was told by a page on something else, for a greeting stood in one sentence of it and Vera in another. And "what do I call Vera"
// was told by "I call this queue a snail parade" in a message to her: the verb is there, with another doer and another object.
//
// So of a long line the things asked have to stand in one sentence or in two that follow each other, with "she" or «он» after a name and with
// a title for what the whole text is about. And where somebody does something to somebody, the line has to have the same doer and the same
// other one: a habit is asked of every line so, what happened once only of the long ones, for a short line is about one thing.
//
// In English and Russian. Phone-only.

import { everyday } from './allnames.ts';
import type { Entry } from './ask.ts';
import { sameName } from './again.ts';
import { hushedIn } from './hushed.ts';
import { firstOf } from './names.ts';
import { namesThem, type Who } from './relatives.ts';
import { toldOf } from './told.ts';
import type { Knows } from './whosedeed.ts';
import * as ru from './words.ts';

/** What is asked, as holds.ts reads a question. `light`: a word that needn't be said ("usually"). */
export type Asks = { q: string; others: Who[]; things: { light: boolean; has: (text: string) => boolean }[]; /** whom I know, for whosedeed.ts */ knows?: Knows };

/** More words than this, and a line has room for two matters. */
export const LONG = 30;
/** What is dictated has no sentences: it is cut by so many words. */
const CHUNK = 25;
const plain = (text: string): string => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘]/gu, "'");
const tokensOf = (text: string): string[] => text.match(/[\p{L}\d][\p{L}\p{M}\d'’]*/gu) ?? [];
export const isLong = (entry: Entry): boolean => entry.text.length > 120 && entry.text.split(/\s+/u).length > LONG;

export type Side = { /** null for me */ by: string | null; /** the one it is said to, in a chat of two; null for me */ to?: string | null; parts: string[] };
const CUT = new WeakMap<Entry, Side[]>();
/** Where a sentence ends: also at a smile, «да)», and not at the end of a remark (like this one). */
const ENDS = /(?<=[.!?…]|(?<!\([^()]*)\))\s+|\n+/u;
const cut = (text: string): string[] => text.split(ENDS).flatMap((part) => { const words = part.split(/\s+/u); return Array.from({ length: Math.ceil(words.length / CHUNK) }, (_, i) => words.slice(i * CHUNK, (i + 1) * CHUNK).join(' ')); }).filter((part) => /[\p{L}\d]/u.test(part));
/** A line in sentences, by who says them. */
export function sidesOf(entry: Entry): Side[] {
  let its = CUT.get(entry);
  if (!its) {
    const told = toldOf(entry);
    its = !told ? [{ by: null, parts: cut(entry.text) }] : [
      ...(told.words ? [{ by: told.by, ...(told.group ? {} : { to: null }), parts: cut(told.words) }] : []),
      ...(told.mine ? [{ by: null, ...(told.group ? {} : { to: told.to ?? told.by }), parts: cut(told.mine) }] : []),
    ];
    CUT.set(entry, its);
  }
  return its;
}

// ---------- who is meant ----------

export const isThem = (name: string | null | undefined, who: Who): boolean => !!name && (who.name ? name === who.name : !!who.first && sameName(firstOf(name), who.first));
/** Whether one word is them. A word of every day in small letters is no name: "may" isn't May. */
export const isTheirs = (word: string, who: Who): boolean => !(!who.kin && !/^\p{Lu}/u.test(word) && !ru.isCyrillic(word) && everyday(word)) && namesThem(who, word);
const names = (text: string, who: Who): boolean => tokensOf(text).some((word) => isTheirs(word, who));
const SHE = /^(?:she|her|hers|она|ее|ей|ней|нее|нею)$/u;
const HE = /^(?:he|him|his|он|его|ему|ним|нем|него)$/u;
const WOMEN = new Set(['mom', 'daughter', 'sister', 'wife', 'grandma', 'niece', 'aunt', 'granddaughter']);
const MEN = new Set(['dad', 'son', 'brother', 'husband', 'grandpa', 'nephew', 'uncle', 'grandson']);
/** "She" of a woman, "he" of a man, and either of somebody only known by a name. */
const stands = (word: string, { kin }: Who): boolean => (!kin || WOMEN.has(kin) ? SHE.test(word) : false) || (!kin || !WOMEN.has(kin) ? HE.test(word) : false);
/** Whether "she" in a sentence is the one that was named before it: by the title, or a sentence or two back with nothing but "she" between. */
function goesOn(parts: string[], i: number, who: Who, head: string): boolean {
  const said = (n: number): boolean => tokensOf(plain(parts[n])).some((word) => stands(word, who));
  if (!said(i)) return false;
  if (head && names(head, who)) return true;
  for (let n = i - 1; n >= Math.max(0, i - 3); n--) { if (names(parts[n], who)) return true; if (!said(n)) return false; }
  return false;
}

// ---------- who does it, and to whom ----------

type Doing = { doer: 'me' | Who | null; to: 'me' | Who | null; /** "with Vera", «от Веры»: the word before the other one */ by: string; /** the word that says what is done */ verb: string; /** asked of a habit: "how do I", «что она обычно» */ usual: boolean };
const BETWEEN = new Set('usually always often normally typically generally mostly ever never still really even first last finally again both обычно всегда часто никогда еще уже опять снова больше чаще вообще сначала впервые раньше с со'.split(' '));
/** "Say goodbye", "take care": what is done is in the next word. */
const LIGHT_VERBS = new Set('say said make made take took have had get got give gave go went do did be feel felt keep kept'.split(' '));
const USUAL = /(?<!\p{L})(?:usually|always|often|normally|typically|every (?:day|time|morning|evening|night)|обычно|всегда|часто|каждый (?:раз|день))(?!\p{L})/u;
const I_DO = /^\p{L}{2,}(?:[юу]|[еи]м)(?:с[ья])?$/u;
const THEY_DO = /^\p{L}{2,}(?:[еи]т|[уюая]т)(?:ся)?$/u;
const DID = /^\p{L}{2,}л[аио]?(?:с[ья])?$/u;
/** «Маме снится», «Зое нравится»: the one in the dative is who it is about. */
const HAPPENS_TO = /^(?:сн\p{L}+|присн\p{L}+|нрав\p{L}+|понрав\p{L}+|хоч\p{L}+ся|хотел\p{L}+сь|каж\p{L}+|казал\p{L}+)$/u;
/** What makes somebody no object of what is done: "met the train with Vera" doesn't meet her. */
const BESIDE = /^(?:у|с|со|о|об|обо|от|про|из-за|без|with|without|of|from|about)$/u;
const BEFORE_WHOM = /^(?:у|с|со|к|ко|о|об|обо|от|для|про|за|на|из|до|без|перед|из-за|with|to|for|of|from|about|at|by|on|than)$/u;

const beside = (words: string[], to: Doing['to']): string => { const before = to && to !== 'me' ? words[to.from - 1] ?? '' : ''; return BESIDE.test(before) ? before : ''; };
/** Who does what to whom in a question, null when it says none of it. */
export function doingIn(q: string, others: Who[]): Doing | null {
  const words = q.split(' ');
  const whos = others.filter(({ from }) => from >= 0);
  const inWho = (i: number): boolean => whos.some(({ from, to }) => i >= from && i <= to);
  if (/^(?:who|whose|кто|чей|чья|чье|чьи)(?!\p{L})/u.test(q)) return null;
  // "why is Vera leaving" and "does Omar owe me", said in the present, are asked of one time
  const once = !/^(?:(?:so|and|а|и|ну) )?(?:how|what|which|where|as|как\p{L}*|что|чем|чему|чего|о чем|на что|где|в чем)(?!\p{L}| come)/u.test(q) && !USUAL.test(q);
  if (!ru.isCyrillic(q)) {
    const does = words.findIndex((word, i) => i < 7 && /^(?:do|does|did)$/u.test(word));
    if (does < 0) {
      // "what scares Vera"
      const [one] = whos;
      return one && whos.length === 1 && /^what$/u.test(words[0]) && /(?:s|ed)$/u.test(words[1] ?? '') && !/^(?:is|was|does|has|ss)$/u.test(words[1]) && one.from === 2 ? { doer: null, to: one, by: '', verb: words[1], usual: /s$/u.test(words[1]) } : null;
    }
    const mine = /^(?:i|we)$/u.test(words[does + 1] ?? '');
    const doer = mine ? 'me' : whos.find(({ from }) => from === does + 1 || (from === does + 2 && /^(?:my|our)$/u.test(words[does + 1])));
    if (!doer) return null;
    let at = doer === 'me' ? does + 2 : doer.to + 1;
    while (BETWEEN.has(words[at] ?? '') || (LIGHT_VERBS.has(words[at] ?? '') && at + 1 < words.length && !inWho(at + 1) && !/^(?:me|us|to|with|about|for|at|in|on|a|the|my)$/u.test(words[at + 1]))) at += 1;
    if (!words[at] || inWho(at)) return null;
    const to = doer === 'me' ? whos.find(({ from }) => from > does + 1) ?? null : words.slice(at).some((word) => /^(?:me|us)$/u.test(word)) ? 'me' : whos.find((who) => who !== doer && who.from > at) ?? null;
    return { doer, to, by: beside(words, to), verb: words[at], usual: (!once && /^(?:do|does)$/u.test(words[does])) || USUAL.test(q) };
  }
  const mine = words.some((word) => /^(?:я|мы)$/u.test(word));
  const free = words.map((word, i) => ({ word, i })).filter(({ word, i }) => i > 0 && !inWho(i) && !BETWEEN.has(word) && !BEFORE_WHOM.test(word) && word.length > 2);
  if (mine) {
    const me = words.findIndex((word) => /^(?:я|мы)$/u.test(word));
    const verb = [...free.filter(({ i }) => i > me), ...free.filter(({ i }) => i < me)].find(({ word }) => I_DO.test(word) || DID.test(word))?.word;
    const to = whos.find(({ from }) => words[from - 1] !== 'у') ?? null;
    return verb ? { doer: 'me', to, by: beside(words, to), verb, usual: (!once && !DID.test(verb)) || USUAL.test(q) } : null;
  }
  // the search may have asked it by an English word: «что Vera dreamed»
  const verb = (free.find(({ word }) => THEY_DO.test(word) || DID.test(word)) ?? free.find(({ word, i }) => /^[a-z]{4,}$/u.test(word) && whos.some(({ to }) => to === i - 1)))?.word;
  if (!verb) return null;
  const alone = whos.filter(({ from }) => !BEFORE_WHOM.test(words[from - 1] ?? ''));
  const doer = HAPPENS_TO.test(verb) ? alone.find(({ at }) => at.has(2)) ?? alone[0] : alone.find(({ at }) => at.has(0)) ?? alone.find(({ kin }) => !kin);
  if (!doer) return null;
  const to = words.some((word) => /^(?:меня|мне|мной|нас|нам|нами)$/u.test(word)) ? 'me' : whos.find((who) => who !== doer) ?? null;
  return { doer, to, by: beside(words, to), verb, usual: (!once && THEY_DO.test(verb)) || USUAL.test(q) };
}

type Form = 'first' | 'second' | 'third' | 'did' | 'to do' | 'do it' | 'none';
/** The form a Russian word has, when it is a verb. `verb`: the one of the question, to know «пишу» from «кошку». */
export function formOf(word: string, verb: string): Form {
  const one = word.replace(/с[ья]$/u, '');
  if (one.length < 3) return 'none';
  if (DID.test(word)) return 'did';
  if (/(?:ешь|ишь|ете|ите)$/u.test(one) && !/(?:йте|ьте)$/u.test(one)) return 'second';
  if (/(?:ть|ти|чь)$/u.test(one)) return 'to do';
  if (/(?:[аеиоуыэюя]ю|[бвлмнпр]лю|[жчшщдт]у)$/u.test(one) || (one === verb && !/(?:ет|ит|ут|ют|ат|ят)$/u.test(one)) || /(?:[аеиоя]ем|[жчшщлнр]им)$/u.test(one)) return 'first';
  if (/(?:ет|ит|ут|ют|ат|ят)$/u.test(one)) return 'third';
  return /(?:й|йте|и|ь|ьте)$/u.test(one) ? 'do it' : 'none';
}
const I = /^(?:i|we|i'm|i've|i'd|i'll|we're|we've|we'd|я|мы)$/u;
const TO_ME = /^(?:me|us|my|our|меня|мне|мной|нас|нам|нами|мо[йяею]|моего|моей|моих|мои)$/u;
const YOU = /^(?:you|your|yours|u|ur|you're|you've|ты|тебя|тебе|тобой|тво\p{L}+|вы|вас|вам|вами|ваш\p{L}*)$/u;
const ANOTHER = /^(?:he|she|they|it|it's|he's|she's|you|u|он|она|они|оно|ты|вы|кто|это|который|которая|которые)$/u;
/** What one gives the other gets: "I owe Omar" is told by "can you lend me 40". */
const BOTH_WAYS = /^(?:ow(?:e|es|ed)|lend|lent|borrow\p{L}*|give|gave|gives|get|gets|got|receive\p{L}*|buy|bought|sell|sold|teach|taught|learn\p{L}*|pa(?:y|id|ys)|долж\p{L}+|занял\p{L}?|одолж\p{L}+|да[лю]\p{L}?|получ\p{L}+|подар\p{L}+|дарил\p{L}?|дарит|купил\p{L}?|продал\p{L}?|научил\p{L}?|учил\p{L}?|плат\p{L}+|заплат\p{L}+|верну\p{L}+)$/u;
/** What is done by saying it: "sorry", «спасибо», "good night". */
const BY_MIND = /^(?:think|feel|like|love|hate|believe|want|prefer|enjoy|дума\p{L}+|счита\p{L}+|люб\p{L}+|нрав\p{L}+|хочет|относ\p{L}+)$/u;
/** A word that says what somebody thinks of a thing. */
const OF_MIND = /(?<!\p{L})(?:th(?:ink|ought)|fe(?:el|lt)|lik(?:e|ed|es)(?!\p{L})|lov|hat(?:e|ed|es)(?!\p{L})|belie|want|prefer|enjoy|favou?rite|best|worst|better|worse|amaz|beautiful|awful|terribl|great|boring|дума|счит|люб|нрав|понрав|хоч|хоте|относ|обож|ненавид|лучш|худш|красив|ужасн|прекрасн|классн|скучн|круто|бесит|надоел)/iu;
const BY_SAYING = /^(?:sorry|thanks|thank|thx|hi|hello|hey|bye|goodbye|congrat\p{L}*|night|morning|извини\p{L}*|прости\p{L}*|прощай\p{L}*|спасибо|благодарю|привет\p{L}*|здравствуй\p{L}*|пока|поздравля\p{L}+|обнима\p{L}+|целую)$/u;

/** Who does it, by the words before it: 'me', 'them' the one asked about, 'other', or null when nobody is named. */
function doerAt(words: string[], at: number, who: Who | null, chained: boolean): 'me' | 'them' | 'other' | null {
  for (let i = at - 1; i >= Math.max(0, at - 8); i--) {
    const word = plain(words[i]);
    if (I.test(word)) return 'me';
    if (who && !/['’]s$/u.test(words[i]) && isTheirs(words[i], who) && !BEFORE_WHOM.test(plain(words[i - 1] ?? '')) && !/^\p{L}{2,}(?:у|ю|ой|ей|ом|ем|ы)$/u.test(ru.isCyrillic(word) ? word : '')) return 'them';
    if (who && chained && stands(word, who) && /^(?:she|he|она|он)$/u.test(word)) return 'them';
    if (ANOTHER.test(word)) return 'other';
    if (i > 0 && /^\p{Lu}\p{Ll}/u.test(words[i]) && !TO_ME.test(word) && !ru.SMALL.has(word) && !BEFORE_WHOM.test(plain(words[i - 1])) && !/['’]s$/u.test(words[i]) && !(who && isTheirs(words[i], who))) return 'other';
  }
  return null;
}
/** Whether a sentence has the doing that is asked, at one of its words. */
function fitsAt(doing: Doing, side: Side, i: number, head: string, words: string[], at: number): boolean {
  const { doer, to, verb, usual } = doing;
  const word = plain(words[at]);
  const low = words.map(plain);
  const has = (is: RegExp): boolean => low.some((one) => is.test(one));
  const other = doer !== 'me' && doer ? doer : null;
  const whom = to !== 'me' && to ? to : null;
  const here = (who: Who): boolean => words.some((one, n) => isTheirs(one, who) && (!!doing.by || !BESIDE.test(low[n - 1] ?? ''))) || goesOn(side.parts, i, who, head);
  const mine = side.by === null;
  const form = ru.isCyrillic(word) ? formOf(word, verb) : null;
  // the thing itself, where what is done to it is asked: "a gift from Vera" says what she gave, and no habit
  if (form === 'none' && usual && !BY_SAYING.test(word)) return false;
  // «хвалю» is no «хвалюсь»
  if (form && form !== 'none' && ru.isCyrillic(verb) && !BY_SAYING.test(word) && /с[ья]$/u.test(verb) !== /с[ья]$/u.test(word)) return false;
  // «простудился» is not said of Mom, nor «простудилась» of a brother
  if (form === 'did' && other?.kin && !HAPPENS_TO.test(verb) && ((WOMEN.has(other.kin) && /л(?:ся)?$/u.test(word)) || (MEN.has(other.kin) && /ла(?:сь)?$/u.test(word)))) return false;
  const said = BY_SAYING.test(word) && at < 4;
  // "you praised him to me"
  if (to && [low[at - 1], low[at + 1]].some((one) => /^(?:его|ее|их|him|them|it)$/u.test(one ?? '')) && !(whom && here(whom))) return false;
  // «благодарим за покупку» is what a shop says
  if (form === 'first' && doer === 'me' && /м(?:с[ья])?$/u.test(word) && I_DO.test(verb) && !/м(?:с[ья])?$/u.test(verb) && !has(/^мы$/u)) return false;

  // whom it is done to
  const toFits = to === null ? true
    : to === 'me' ? (mine ? has(TO_ME) : has(YOU) || (said && side.to === null))
    : whom && isThem(side.to, whom) ? has(YOU) || (!doing.by && (said || form === 'first' || (!form && low[at - 1] === 'i'))) || here(whom)
    : whom && isThem(side.by, whom) ? has(TO_ME)
    : !!whom && here(whom);
  if (!toFits) return false;

  if (doer === null) { const then = side.parts[i].split(/[;:.!?]|\s[–-]\s/u).map(tokensOf).find((some) => some.includes(words[at])) ?? []; const from = then.indexOf(words[at]); return !!whom && then.slice(from + 1, from + 5).some((one, n) => (isTheirs(one, whom) || stands(plain(one), whom)) && !BEFORE_WHOM.test(plain(then[from + n] ?? ''))); }
  const by = doerAt(words, at, other ?? whom, other ? goesOn(side.parts, i, other, head) || names(head, other) : false);
  if (doer === 'me') {
    if (mine) return form ? form === 'first' || (form === 'did' && (by === 'me' || (by === null && (!usual || at < 2)))) || ((form === 'to do' || form === 'none') && (by === 'me' || (!usual && has(TO_ME)))) || said
      : by === 'me' || said || (by === null && at < 3);
    // they say it of me: "you always calm me down"
    return has(YOU) && (form ? form === 'second' || form === 'did' : by === 'other');
  }
  if (!other) return false;
  if (!mine && isThem(side.by, other)) return said || (form ? form === 'first' || (form === 'did' && by !== 'other') || ((form === 'to do' || form === 'none') && (by === 'me' || (!usual && has(TO_ME)))) : by === 'me' || (by === null && at < 2));
  // I say it to them: "you snore"
  if (mine && isThem(side.to, other) && has(YOU)) return form ? form === 'second' || form === 'did' : by === 'other';
  if (by === 'them') return !(form === 'first' || form === 'second' || form === 'do it');
  // «позвонила мама»
  return !!form && (form === 'did' || form === 'third') && by !== 'me' && words.slice(at + 1, by === null ? at + 7 : at + 3).some((one) => isTheirs(one, other) && !/(?:у|ю|ой|ей|ом|ем)$/u.test(plain(one)));
}

/** Whether what a sentence thinks is thought by the one who is asked about. */
function mindOf({ doer }: Doing, side: Side, i: number, head: string): boolean {
  if (doer === null || doer === 'me') return side.by === null;
  if (side.by !== null && isThem(side.by, doer)) return true;
  return names(side.parts[i], doer) || goesOn(side.parts, i, doer, head) || (side.by === null && isThem(side.to, doer) && tokensOf(plain(side.parts[i])).some((word) => YOU.test(word)));
}

// ---------- the line ----------

/** Lines of mine and of my chats: a calendar or a list has no sentences. */
const TOLD_IN = /^(?:chat|diary|my line|my answer|my words|my note|Keep note|comment|Facebook post|Instagram post|X post|Instagram story)$/u;
/** Why a line isn't told though it has every word: 'apart', they stand in different places of a long text; 'other', somebody else does it, or to
 * somebody else. Null when it may be told. `head`: its title. */
export function apartIn(asks: Asks, entry: Entry, head = ''): 'apart' | 'other' | null {
  if (!TOLD_IN.test(entry.kind)) return null;
  const long = isLong(entry);
  const doing = doingIn(asks.q, asks.others);
  const usual = !!doing?.usual && asks.others.length > 0;
  if (!long && !usual) return null;
  const sides = sidesOf(entry);
  const all = sides.flatMap(({ parts }) => parts);
  const some = asks.things.filter(({ light }) => !light);
  const matter = (some.length ? some : asks.things).map(({ has }) => has).filter((has) => has(all.join(' ')));
  const partner = (who: Who): boolean => sides.some(({ by, to }) => isThem(by, who) || isThem(to, who));

  // «Верунчик» may be a name that only the other rules know: then nothing can be said of who does it
  const known = (who: Doing['doer']): boolean => who === null || who === 'me' || partner(who) || names(entry.text, who);
  if (doing && asks.others.length && known(doing.doer) && known(doing.to) && !BOTH_WAYS.test(doing.verb)) {
    const does = asks.things.find(({ has }) => has(doing.verb))?.has;
    let any = false;
    let fits = false;
    if (does) for (const side of sides) for (const [i, part] of side.parts.entries()) {
      if (fits || !does(part)) continue;
      const words = tokensOf(part);
      const one = words.map((_, n) => n).filter((n) => does(words[n]));
      // "got married" is one word for «поженились»
      const at = one.length ? one : words.map((_, n) => n).filter((n) => does(words.slice(n, n + 3).join(' ')));
      any ||= at.length > 0;
      // «отмечаю, что …» is no holiday: one word doesn't stand for two of them
      const alone = (n: number): boolean => usual && matter.length > 1 && matter.some((has) => has !== does && !has(all.join(' ').replaceAll(words[n], ' ')));
      fits = at.some((n) => fitsAt(doing, side, i, head, words, n) && !alone(n));
    }
    if (any && !fits) return 'other';
    // "what does Vera think of Oslo" and "Vera came to Oslo"
    if (!any && usual && BY_MIND.test(doing.verb) && !sides.some((side) => side.parts.some((part, i) => matter.some((has) => has(part)) && OF_MIND.test(part) && mindOf(doing, side, i, head)))) return 'other';
    if (any && usual && !long) return null;
  }
  if (!long) return null;

  const needs = [...matter, ...asks.others.filter((who) => !partner(who) && (names(entry.text, who))).map((who) => (text: string): boolean => names(text, who))];
  if (needs.length < 2) return null;
  const persons = asks.others.filter((who) => !partner(who));
  // a title says what all of it is about, and so does the first sentence of a post
  const open = head || (/^(?:chat|diary)$/u.test(entry.kind) ? '' : all[0]);
  const stand = all.some((_, i) => {
    const both = `${all[i]} ${all[i + 1] ?? ''}`;
    return needs.every((has, n) => has(both) || (!!open && has(open)) || (n >= matter.length && [i, i + 1].some((at) => at < all.length && goesOn(all, at, persons[n - matter.length], head))));
  });
  return stand ? null : 'apart';
}

// ---------- a word that means something else there ----------

const FIGURES: RegExp[] = [
  /(?<!\p{L})(?:so[- ]called|call(?:ed|ing|s)? (?:it (?:a|quits|even)|off|for)|(?:no )?thanks to|wake[- ]up call|close call)(?!\p{L})/giu,
  /(?<!\p{L})(?:kiss(?:ed)? \p{L}+ goodbye|(?:say|said|saying) (?:goodbye|hello) to (?!him|her|them|you|me|us|everyone|everybody|my|our)\p{Ll}+|(?:goodbye|hello|bye),? (?!to|from|and|my|dear|there|again|everyone|love|darling|honey|mom|dad|grandma|grandpa)\p{Ll}{4,})(?!\p{L})/giu,
  /(?<!\p{L})(?:благодаря|так(?:ой|ая|ое|ие|ого|их) называем\p{L}+|так называем\p{L}+|и то хлеб|не хлебом единым|язык не поворачивается назвать|назв\p{L}+ (?:улицы|фильма|книги|станции))(?!\p{L})/giu,
  // a greeting opens what is said: in the middle of a sentence it is a turn of speech, unless it is sent or said to somebody
  /(?<=\p{L},? )(?<!(?:переда|посыла|шл|говор|сказа|пиш|писа|крич|крикну|ответ|мо|больш|всем)\p{L}*,? )(?:привет|здравствуй|прощай)(?!\p{L})/giu,
];
const FIGURE_WORDS = /(?<!\p{L})(?:call|thank|hello|hi$|goodbye|greet|say (?:hi|bye)|благодар|называ|назва|зову|приветств|привет|здорова|проща|хлеб)/u;
/** Whether a line shares only a turn of speech with the question: "thanks to the rain" thanks nobody. */
export function onlyAFigureOf(asks: Asks, text: string): boolean {
  if (!FIGURE_WORDS.test(asks.q)) return false;
  const without = FIGURES.reduce((said, one) => said.replace(one, ' '), text);
  return without !== text && asks.things.some(({ light, has }) => !light && has(text) && !has(without));
}

// ---------- what nobody asked about ----------

/** Drugs and sex, which hushed.ts has only as an illness. */
const ALSO_PRIVATE = /(?<!\p{L})(?:marijuana|cannabis|stoned|shrooms|magic mushrooms|psilocybin|lsd|mdma|ketamine|got high|sex|orgasm\p{L}*|porn\p{L}*|naked|antidepressants?|psychiatrist|марихуан\p{L}*|накури\p{L}*|косяк\p{L}*|псилоциб\p{L}*|кетамин\p{L}*|мдма|лсд|наркотик\p{L}*|секс\p{L}*|оргазм\p{L}*|порно\p{L}*|антидепрессант\p{L}*|психиатр\p{L}*|обезболив\p{L}*)(?!\p{L})/iu;
/** A question that asks for something of that kind, or for how somebody is. */
const ASKS_OF_IT = /(?<!\p{L})(?:sick|ill|illness|health|healthy|doctor|hospital|pills?|medic\p{L}*|meds|hurt|pain|feel|feeling|felt|therap\p{L}*|drugs?|high|drink|drunk|smok\p{L}*|money|debts?|owe|owed|pay|paid|afford|broke|rent|job|fired|laid|sex|sleep with|wrong with|worst|hard|hardest|scar\p{L}*|afraid|cry|cried|sad|bol\p{L}*|боле\p{L}*|боли\p{L}*|болит|здоров\p{L}*|врач\p{L}*|больниц\p{L}*|таблет\p{L}*|лекарств\p{L}*|чувств\p{L}*|терап\p{L}*|наркотик\p{L}*|кур\p{L}+|пил|пила|пью|деньг\p{L}*|денег|долг\p{L}*|долж\p{L}*|плат\p{L}+|заплат\p{L}+|работ\p{L}*|уволи\p{L}*|секс\p{L}*|хуже|худш\p{L}*|трудн\p{L}*|тяж\p{L}*|бо[ия]\p{L}+|плак\p{L}*|груст\p{L}*|happened|случи\p{L}*|произош\p{L}*)(?!\p{L})/iu;
const PRIVATE = new Map<string, boolean>();
function isPrivate(text: string): boolean {
  let its = PRIVATE.get(text);
  if (its === undefined) { if (PRIVATE.size > 20000) PRIVATE.clear(); PRIVATE.set(text, (its = ALSO_PRIVATE.test(text) || hushedIn(text).size > 0)); }
  return its;
}
/** Whether a text speaks of health, drugs, sex or money trouble where the question asks for nothing like it. */
export const bringsUp = (question: string, text: string): boolean => !ASKS_OF_IT.test(question) && !isPrivate(question) && isPrivate(text);

// ---------- the part that answers ----------

/** The one sentence of a long text that has all of what is asked, a title's words aside; null when no one sentence has it. A sentence that goes on
 * with "she" is told with the one before it, for else nobody knows who that is. */
export function sentenceWith(asks: Asks, text: string, fits: (part: string) => boolean, head = '', /** with the one after it */ next = false): string | null {
  const parts = text.split(ENDS).filter((part) => /[\p{L}\d]/u.test(part));
  if (parts.length < 3) return null;
  const some = asks.things.filter(({ light }) => !light);
  const needs = [...(some.length ? some : asks.things).map(({ has }) => has), ...asks.others.map((who) => (part: string): boolean => names(part, who))].filter((has) => has(text) && !(head && has(head)));
  if (!needs.length) return null;
  const at = parts.findIndex((part) => needs.every((has) => has(part)) && fits(part));
  if (at < 0 || tokensOf(plain(parts[at])).slice(0, 4).some((word) => SHE.test(word) || HE.test(word))) return null;
  const from = text.indexOf(parts[at]);
  return next && parts[at + 1] ? text.slice(from, text.indexOf(parts[at + 1], from + parts[at].length) + parts[at + 1].length) : parts[at];
}
