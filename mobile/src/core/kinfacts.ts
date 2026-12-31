// One family of questions Ask has rules of its own for (families.ts): family, health and animals: births and what a baby weighed, ages at some day, school and class, an illness, medicines, days in a hospital, a vet.
//
// These are told in other words than they are asked in: "when was Nell born" is answered by "she's here! 7 lbs 2 oz", "what pills do I
// take" by "back on metformin". So a question is read for the kind of fact it wants, the lines that tell such a fact are found by the
// words such facts are told in, and each is kept only when it tells it of the one who is asked about: "my neighbor has the flu" is no
// illness of mine. An answer about health quotes what was written and gives no advice.
//
// In English and Russian. Phone-only.

import { anotherIn } from './holds.ts';
import { dayIn, hasDied } from './whowhat.ts';
import { linesWith, words as stemsOf, wordsIn, type Entry, type Marks } from './ask.ts';
import { sameName } from './again.ts';
import { ageTold } from './agetold.ts';
import { asWords, closest } from './closest.ts';
import { addDays, dayNumber } from './dates.ts';
import type { FromLines } from './families.ts';
import { kinOf } from './kin.ts';
import { inSteps } from './insteps.ts';
import { clip, dateOf, fromOf, OWN, phrase, type From, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { around, timeAskedOf, toldOf } from './nearest.ts';
import { isMyChild as isMyChildBy } from './oneplace.ts';
import { cases } from './pets.ts';
import { low, namesThem, saidOf, whosIn, type Who } from './relatives.ts';
import { myBirthYear } from './known.ts';
import { stepsBack } from './wholeasked.ts';
import { ageSaid, them } from './whose.ts';
import * as ru from './words.ts';

/** A question as the rules here read it. */
type K = { q: string; words: string[]; russian: boolean; whos: Who[]; life: LeadLife; marks: Marks; reply: Reply; then: ((day: string) => boolean) | null; /** the animal it names, once looked for */ pet?: Whom | null };
/** Somebody asked about; `pet`: the words for their kind of animal. */
type Whom = Who & { pet?: RegExp };
const MYSELF: Whom = { me: true, at: new Set(), said: 'i', from: 0, to: 0 };

const whole = (body: string, flags = 'iu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, flags);

/** "When did he break it", «болела я когда»: a day is asked for, and "what did I read when I was ill" asks for a book. */
const asksWhen = (q: string): boolean => /(?<!\p{L})(?:when|what (?:day|date|year|month)|когда|в каком (?:году|месяце)|какого числа|в какой день|дата|с какого года)(?!\p{L})/u.test(q)
  && !/^(?:and |а |и )?(?:what(?!s? (?:day|date|year|month))|who|where|how|why|which|что|кто|где|куда|как(?!ого числа)|сколько|почему|зачем|чем|кому|у кого|с кем)(?!\p{L})/u.test(q);

// ---------- a line taken apart ----------

/** What one person said in a line. `by` null: me. */
type Piece = { entry: Entry; by: string | null; whom: string | null; group: string | null; text: string; parts: Part[] };
type Part = { text: string; asks: boolean };
/** The same length as what was written, so a place in one is the same place in the other. */
const clean = (text: string) => text.replace(/[’‘`´]/gu, "'").replace(/ё/gu, 'е').replace(/Ё/gu, 'Е');
const NO_END = /(?<!\p{L})(?:dr|mr|mrs|ms|st|vs|ул|им|тыс|руб|г)$/iu;
/** The sentences of a text: "Dr. Moss" and "7.5" end none. */
function partsOf(text: string): Part[] {
  const out: Part[] = [];
  let from = 0;
  for (const end of text.matchAll(/[.!?…]+(?=[\s"”)]|$|\p{Extended_Pictographic})|[!?]+|\n+/gu)) {
    if (end[0] === '.' && NO_END.test(text.slice(from, end.index))) continue;
    const one = text.slice(from, end.index).trim();
    if (one) out.push({ text: one, asks: end[0].includes('?') });
    from = end.index + end[0].length;
  }
  const last = text.slice(from).trim();
  if (last) out.push({ text: last, asks: false });
  return out;
}
const PIECES = new WeakMap<Entry, Piece[]>();
function piecesOf(entry: Entry): Piece[] {
  let its = PIECES.get(entry);
  if (its) return its;
  its = [];
  const add = (by: string | null, whom: string | null, group: string | null, said: string) => { const text = clean(said); if (text.trim()) (its as Piece[]).push({ entry, by, whom, group, text, parts: partsOf(text) }); };
  if (entry.kind === 'chat') {
    const told = toldOf(entry);
    if (told) {
      const whom = told.group ? null : told.by ?? told.to;
      if (told.words) add(told.by, whom, told.group, told.words);
      if (told.mine) add(null, whom, told.group, told.mine);
    }
  } else if (OWN.has(entry.kind) || entry.kind === 'calendar') add(null, null, null, entry.text);
  PIECES.set(entry, its);
  return its;
}

// ---------- the lines a kind of fact may be in ----------

/** The words of a life by their first three letters, once, and the lines found for each kind of fact. */
type Kept = { heads: Map<string, string[]>; lines: Map<string, Entry[]>; names: Map<string, string> | null };
const KEPT = new WeakMap<Entry[], Kept>();
function keptOf(life: LeadLife): Kept {
  let its = KEPT.get(life.found);
  if (!its) {
    const heads = new Map<string, string[]>();
    for (const chats of [false, true]) for (const word of wordsIn(life.found, chats)) { const head = word.slice(0, 3); const had = heads.get(head); if (had) had.push(word); else heads.set(head, [word]); }
    KEPT.set(life.found, (its = { heads, lines: new Map(), names: null }));
  }
  return its;
}
/** The lines with a word that begins so, the oldest first: "covid ковид"; "=er" is that word alone. */
function linesOn(starts: string, life: LeadLife): Entry[] {
  const { heads, lines } = keptOf(life);
  let its = lines.get(starts);
  if (!its) {
    const stems = new Set<string>();
    for (const start of starts.split(' ')) {
      for (const stem of [start.replace('=', ''), ...stemsOf(start.replace('=', ''))]) stems.add(stem);
      if (start[0] === '=') continue;
      for (const word of heads.get(start.slice(0, 3)) ?? []) if (word.startsWith(start)) stems.add(word);
    }
    its = [false, true].flatMap((chats) => linesWith(life.found, stems, chats)).filter(({ kind, day }) => day.length === 10 && (kind === 'chat' || kind === 'calendar' || OWN.has(kind))).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
    lines.set(starts, its);
  }
  return its;
}

// ---------- of whom a sentence tells ----------

/** The one a word stands for, and who used it: "mom" from my sister is my mother too, from a friend it isn't. */
type Owner = { me?: true; by?: string; word?: string; speaker: string | null };

const ME = new Set("i i'm im i've ive i'd me myself я меня мне мной мною".split(' '));
const WE = new Set("we we're we've us мы нас нам нами".split(' '));
const YOU = new Set("you u you're ur youre you've ты тебя тебе тобой вы вас вам".split(' '));
const THEY = new Set("he she he's she's hes shes him her his they they're them он она они его ее ей ему него нее ней нему их им".split(' '));
const MY = new Set('my our мой моя мое мои мою моего моей моих моем наш наша наше наши нашу нашего нашей'.split(' '));
/** Words for people that are no names: what is said of them isn't said of me. */
const SOMEBODY = /^(?:friends?|boss|bosses|neighbou?rs?|co-?workers?|roommates?|kids?|bab(?:y|ies)|guys?|girls?|boys?|man|men|woman|women|lady|teachers?|clients?|customers?|patients?|cousins?|aunt(?:ie)?s?|uncles?|nieces?|nephews?|sons?|daughters?|husbands?|wife|boyfriend|girlfriend|bf|gf|partner|parents?|twins?|people|everyone|everybody|someone|somebody|mother|father|grand\p{L}+|подруг\p{L}*|друг|друга|другу|друзья|друзей|сосед\p{L}*|коллег\p{L}*|начальни\p{L}*|учител\p{L}*|малыш\p{L}*|ребен\p{L}*|дет(?:и|ей|ям)|мальчик\p{L}*|девочк\p{L}*|двоюродн\p{L}*|тет(?:я|и|е|ю|ей)|дяд\p{L}{1,2}|муж(?:а|у|ем|е)?|жен(?:а|ы|е|у|ой)|сын(?:а|у|ом|е)?|доч\p{L}+|племянни\p{L}+|свекр\p{L}+|тещ\p{L}+|тест(?:ь|я|ю)|внук\p{L}*|внучк\p{L}*|парень|парня|девушк\p{L}*|родител\p{L}*|кто-?то)$/iu;
const ANIMAL = /^(?:cats?|kitty|kittens?|dogs?|pupp?(?:y|ies)?|parrot|hamster|rabbit|bunny|кот|кот[аыуе]|коты|котом|кошк\p{L}*|кошеч\p{L}*|котен\p{L}*|котик\p{L}*|собак\p{L}*|собач\p{L}*|пес|пса|псу|псом|щен\p{L}*|попуга\p{L}*|хомяк\p{L}*|кролик\p{L}*)$/iu;
/** Who says it isn't who has it: "dr moss says it's strep", "she thinks it's mumps". */
const SAYS = /(?<!\p{L})(?:(?:the )?(?:dr|doctor|doc|vet|nurse|врач|доктор|ветеринар)(?:\.? \p{L}+)??|he|she|they|он|она|они) (?:also )?(?:says?|said|told (?:me|us)|thinks?|сказал\p{L}*|говорит|считает)(?: that| что)?(?!\p{L})|(?<!\p{L})(?:dr|doctor|доктор)\.? \p{L}+/giu;
/** A subject that is nobody known: "Vince has the flu", «у вани ветрянка». */
const OTHERS = /^\P{L}*(?!(?:it|this|that|there|who|what|just|finally|still|now|today|yesterday|also|and|so|then|got|have|had|sugar|blood|test|results?)(?!\p{L}))(\p{L}+) (?:has|had|have|is|are|was|were|got|tested|went|came|caught|gets)(?!\p{L})|(?<!\p{L})у (?!меня|нас|тебя|вас|нее|него|них)(\p{L}+)/iu;

/** Everybody I write with by the forms of the first name: «грише», «анной». */
function namesOf(life: LeadLife): Map<string, string> {
  const kept = keptOf(life);
  if (!kept.names) {
    kept.names = new Map();
    for (const { name, group } of life.people) if (!group) for (const form of cases(low(firstOf(name)))) if (form.length > 1 && !kept.names.has(form)) kept.names.set(form, name);
  }
  return kept.names;
}
type Token = { at: number; end: number; kind: 'me' | 'we' | 'you' | 'they' | 'one'; word: string };
const THEIRS = new Set('his her their your ur его ее их твой твоя твою твоей твоего твоему твоем твои твоих ваш ваша вашу вашей вашего ваши'.split(' '));
/** The words of a sentence that stand for somebody. */
function tokensOf(text: string, life: LeadLife, who: Whom | null): Token[] {
  const out: Token[] = [];
  const names = namesOf(life);
  const all = [...text.matchAll(/\p{L}[\p{L}'-]*/gu)];
  all.forEach((one, i) => {
    const word = one[0];
    const small = word.toLowerCase();
    const bare = small.replace(/'s$/u, '');
    if (small.length > 2 && new Set(small).size === 1) return; // "aaaa" at the end of a sentence is nobody
    const put = (kind: Token['kind']) => { out.push({ at: one.index, end: one.index + word.length, kind, word: word.replace(/'s$/iu, '') }); };
    const known = (each: string | undefined): boolean => each !== undefined && (kinOf(each) !== null || SOMEBODY.test(each) || ANIMAL.test(each));
    if (small.length > 4 && small.endsWith('s') && names.has(small.slice(0, -1))) out.push({ at: one.index, end: one.index + word.length, kind: 'one', word: word.slice(0, -1) }); // "kelseys wedding"
    else if (ME.has(small)) put('me');
    else if (WE.has(small)) put('we');
    else if (YOU.has(small)) put('you');
    else if (THEY.has(small)) put('they');
    else if (MY.has(small)) { const [next, after] = [all[i + 1]?.[0].replace(/'s$/iu, ''), all[i + 2]?.[0].replace(/'s$/iu, '')]; if (!known(next) && !known(after) && !(next && names.has(next.toLowerCase()))) put('me'); }
    else if (known(bare) && /(?<!\p{L})я у $/iu.test(text.slice(0, one.index))) return; // «я у мамы умница» is a saying about me
    else if (known(bare)) {
      // "her mom", "Rosa's mom", «мама Розы»: somebody else's, and nobody I could be asked about by that word
      const [last, next] = [all[i - 1]?.[0], all[i + 1]?.[0]];
      const others = (last !== undefined && (THEIRS.has(last.toLowerCase()) || /'s$/iu.test(last) || (/^\p{Lu}\p{L}+(?:ин|ын)(?:а|у|ой|ого)?$/u.test(last) && text.slice(all[i - 1].index + last.length, one.index) === ' '))) || (kinOf(bare) !== null && next !== undefined && text.slice(one.index + word.length, all[i + 1].index) === ' ' && ((/^\p{Lu}\p{Ll}+(?:[аяыиу]|ой|ей)$/u.test(next) && names.has(next.toLowerCase())) || /^of$/iu.test(next)));
      out.push({ at: one.index, end: one.index + word.length, kind: 'one', word: others ? '' : word.replace(/'s$/iu, '') });
    }
    else if (names.has(bare) && (/^\p{Lu}/u.test(word) || !(ru.ORDINARY.has(bare) || ru.COMMON.has(bare)))) put('one');
    else if (petForms(life).has(bare) || (who && !who.me && bare.length > 2 && !bare.includes('-') && namesThem(who, bare))) put('one');
  });
  return out;
}
/** "Rosa, he's fine", «сынок, я уже дома», «бабуль, как дедушка»: a word that calls the one it is written to, and tells nothing of them. */
const calls = (piece: Piece, text: string, { at, end, kind, word }: Token): boolean => kind === 'one' && ((!text.slice(0, at).trim() && /^\s*,(?! \p{L}+ (?:and|и) )/u.test(text.slice(end)))
  || (piece.by === null && piece.whom !== null && (low(firstOf(piece.whom)) === low(word) || (kinOf(word) !== null && kinOf(word) === kinOfName(piece.whom)))));
/** Whom the word at a place in a sentence is said of: the one named last before it, else after it, else before in the message, else the one who writes. */
function ownersAt(piece: Piece, i: number, at: number, end: number, life: LeadLife, who: Whom | null): Owner[] {
  const text = piece.parts[i].text.replace(SAYS, (said) => ' '.repeat(said.length));
  const tokens = tokensOf(text, life, who).filter((one) => !calls(piece, text, one));
  const speaker = piece.by;
  const itself: Owner = speaker === null ? { me: true, speaker } : { by: speaker, speaker };
  const before = tokens.filter((one) => one.end <= at);
  const after = tokens.filter((one) => one.at >= end);
  const named = (list: Token[]) => list.filter(({ kind }) => kind === 'one');
  const as = (one: Token): Owner[] => {
    if (one.kind === 'me') return [itself];
    if (one.kind === 'we') return [itself, ...named(tokens).filter((each) => each.at > one.at).map(({ word }) => ({ word, speaker }))];
    if (one.kind === 'you') return speaker === null ? (piece.whom ? [{ by: piece.whom, speaker }] : []) : piece.group ? [] : [{ me: true, speaker }];
    if (one.kind === 'one') return [{ word: one.word, speaker }];
    // "he": the one named last before it, here or in the messages before
    const last = named(tokens.filter((each) => each.at < one.at)).at(-1) ?? piece.parts.slice(0, i).flatMap((part) => named(tokensOf(part.text, life, who))).at(-1);
    const nobody = last ? null : OTHERS.exec(text.slice(0, at)); // "Vince hurt his leg", whoever Vince is
    return last ? [{ word: last.word, speaker }] : nobody ? [{ word: nobody[1] ?? nobody[2], speaker }] : spokenOf(piece, life, who);
  };
  const last = before.at(-1);
  if (last) {
    const out = as(last);
    // «у меня и у Гриши», "me and Rosa"
    for (let n = before.length - 2, next = last; n >= 0 && /^(?:[\s,&]|and|with|my|и|у|с|со)+$/iu.test(text.slice(before[n].end, next.at)) && text.slice(before[n].end, next.at).trim(); next = before[n], n--) out.push(...as(before[n]));
    if (last.kind === 'one' && /^(?:'s)?\s+(?:says?|said|thinks?|сказал\p{L}*|говорит|пишет)(?!\p{L})/iu.test(text.slice(last.end))) return [];
    // "Rosa's baby has a cold" is told of the baby: both words stand there, and the last one is it
    return out;
  }
  // "got the flu too, Rosa" to Rosa calls her, and says it of me
  const rest = after.filter(({ kind, word }) => !(kind === 'one' && piece.whom !== null && (low(firstOf(piece.whom)) === low(word) || (kinOf(word) !== null && kinOf(word) === kinOfName(piece.whom)))));
  if (rest.length && rest[0].kind !== 'they' && rest[0].at - end < 40) return rest.flatMap(as);
  // «поедешь к врачу» is told of the one it is written to
  if (/(?<!\p{L})(?!лишь(?!\p{L}))\p{L}{2,}(?:ешь|ишь)(?:ся)?(?!\p{L})/iu.test(text)) return speaker === null ? (piece.whom ? [{ by: piece.whom, speaker }] : []) : piece.group ? [] : [{ me: true, speaker }];
  const carried = piece.parts.slice(piece.parts.length > 5 ? Math.max(0, i - 1) : 0, i).flatMap((part) => named(tokensOf(part.text.replace(SAYS, (said) => ' '.repeat(said.length)), life, who))).at(-1);
  // «Анна сидит с ним. делают укол» is told of him, who was named before; in a diary such a sentence is about me
  if (carried && piece.entry.kind === 'chat') return /(?<!\p{L})(?:с|к|у|with|to|by) (?:him|her|ним|ней|нему|него|нее)[^\p{L}]*$/iu.test(piece.parts[i - 1]?.text ?? '') ? spokenOf(piece, life, who).filter(({ word }) => low(word ?? '') !== low(carried.word)) : [{ word: carried.word, speaker }];
  const other = OTHERS.exec(text.slice(0, at));
  if (other) return [{ word: other[1] ?? other[2], speaker }];
  // «плавает каждое утро», with nobody named: they, of whom the talk is
  return /^\P{L}*(?:\p{L}{2,}(?:ает|яет|ует|еет|ется|ится|ала|яла|ила|ела))(?!\p{L})/iu.test(text) && speaker !== null && !/(?:ала|яла|ила|ела)$/iu.test(/\p{L}+/u.exec(text)?.[0] ?? '') ? spokenOf(piece, life, who) : answeredOf(piece, life, who) ?? [itself];
}
/** "Did he have it?" "he did, yes": a few words that name nobody answer of the one the question was about. */
function answeredOf(piece: Piece, life: LeadLife, who: Whom | null): Owner[] | null {
  if (piece.by !== null || piece.text.split(/\s+/u).length > 5) return null;
  const theirs = piecesOf(piece.entry).find(({ by }) => by !== null);
  const last = theirs?.parts.at(-1);
  if (!theirs || !last) return null;
  const tokens = tokensOf(last.text, life, who).filter((one) => !calls(theirs, last.text, one));
  if (!tokens.length || tokens.some(({ kind }) => kind === 'you' || kind === 'me' || kind === 'we')) return null;
  const one = tokens.filter(({ kind }) => kind === 'one').at(-1);
  return one ? [{ word: one.word, speaker: theirs.by }] : [{ word: '', speaker: theirs.by }];
}
/** The only one named in the messages just before: "how is Rosa" "she has the flu". */
function spokenOf(piece: Piece, life: LeadLife, who: Whom | null): Owner[] {
  const before = [...around(piece.entry, life.found, 2, 0).before.flatMap(piecesOf), ...piecesOf(piece.entry).filter((each) => each !== piece && each.by !== null)];
  const its = new Map(before.flatMap((each) => each.parts.flatMap((part) => tokensOf(part.text, life, who).filter((one) => one.kind === 'one' && !calls(each, part.text, one)).map(({ word }): [string, Owner] => [low(word), { word, speaker: each.by }]))));
  return its.size === 1 ? [...its.values()] : [];
}
const NEAR = new Set(['Mom', 'Dad', 'Sister', 'Brother', 'Grandma', 'Grandpa']);
/** An aunt who writes to me that they took Grandpa to the hospital means mine. */
const THEIR_TOO = /^(?:т[её]тя|дядя|aunt(?:ie|y)?|uncle|cousin|кузен|кузина)(?!\p{L})/iu;
const kinOfName = (name: string): string | null => kinOf(firstOf(name)) ?? (name.includes(' ') ? kinOf(name.split(' ').at(-1) as string) : null);
/** A child of mine by how they call me; a chat I named «Мама» is none, however often «папа» begins her messages. */
const isMyChild = (life: LeadLife, name: string | null): boolean => name !== null && !NEAR.has(kinOfName(name) ?? '') && isMyChildBy(name, life);
/** Whether that is the one asked about. */
function isThem(k: K, who: Whom, owner: Owner): boolean {
  if (who.me) return !!owner.me;
  if (owner.me) return false;
  if (owner.by) return !!who.name && who.name === owner.by;
  const word = owner.word ?? '';
  if (!word) return false;
  const mine = owner.speaker === null || NEAR.has(kinOfName(owner.speaker) ?? '') || (THEIR_TOO.test(owner.speaker) && (kinOf(word) ?? '').startsWith('Grand'));
  if (who.pet && who.pet.test(word)) return mine;
  if (kinOf(word) !== null || SOMEBODY.test(word)) {
    if (!mine) return false;
    if (who.kin && !who.of && namesThem(who, word)) return true;
    const [its] = whosIn([word.toLowerCase()], k.life, k.marks);
    return !!its && !its.me && ((!!its.name && its.name === who.name) || (!!its.kin && its.kin === who.kin && !who.of && !its.of) || (!!its.first && !!who.first && its.first === who.first));
  }
  return !ANIMAL.test(word) && namesThem(who, word) && !sharesName(k, who);
}
/** Another of my people has the same first name, and I write with them too: a name in a line doesn't say which of them it is. */
function sharesName(k: K, who: Whom): boolean {
  if (!who.name || who.kin || k.words.join(' ').includes(low(who.name))) return false;
  const first = low(firstOf(who.name));
  const its = k.life.people.filter(({ name, group }) => !group && low(firstOf(name)) === first).map(({ messages }) => messages).sort((a, b) => b - a);
  return its.length > 1 && its[1] * 5 > its[0];
}

/** One place where a line tells a fact. */
type Fact = { entry: Entry; piece: Piece; i: number; at: number; said: string; /** quoted from this sentence on */ here?: true };
/** Not so, or not yet: "I don't have covid", "maybe it's the flu", «боюсь что диабет». */
const NOT = /(?<![\p{L}'])(?:no|not|never|without|isn't|wasn't|aren't|don't|doesn't|didn't|haven't|hasn't|cant|can't|dont|doesnt|didnt|isnt|wasnt|не|нет|без|ни|никакого|никакой)\s+(?:\p{L}+\s+){0,2}$/iu;
const PERHAPS = /(?<!\p{L})(?:if|maybe|might|could|perhaps|hope|hopefully|afraid|scared|wish|worried|feels like|like i have|as if|i think|probably|if only|if not|jk|lol|если|вдруг|может|наверн\p{L}+|боюсь|кажется|похоже|как будто|чтобы|типа|хоть бы|лишь бы|хочу|надеюсь|думала|думал|вроде|говорят|they say|supposedly)(?!\p{L})/iu;
/** The places in these lines that tell what `said` looks for, of `who` when one is asked about, the oldest first. */
function factsOf(k: K, lines: Entry[], said: RegExp, who: Whom | null, loose = false): Fact[] {
  const out: Fact[] = [];
  const every = new RegExp(said.source, 'giu');
  for (const entry of lines) {
    if (entry.day > k.life.today && !loose) continue;
    for (const piece of piecesOf(entry)) {
      let [others, made] = [false, false]; // "Ravi had his appendix out. I read a book during the surgery": the first who is told to have it had it
      piece.parts.forEach((part, i) => {
        if (made ||= /(?<!\p{L})(?:например|for example|for instance|e\.g|допустим|скажем так|imagine|представь\p{L}*)(?!\p{L})/iu.test(part.text)) return; // "only for a good reason. for example a war. a broken leg"
        if (part.asks && !loose) return;
        for (const one of part.text.matchAll(every)) {
          if (NOT.test(part.text.slice(0, one.index)) || PERHAPS.test(part.text.slice(0, one.index))) continue;
          if (who && others && /(?<!\p{L})(?:the|this|that|эт\p{L}+)\s+$/iu.test(part.text.slice(0, one.index))) continue;
          if (who && !ownersAt(piece, i, one.index, one.index + one[0].length, k.life, who).some((owner) => isThem(k, who, owner))) { others = true; continue; }
          out.push({ entry, piece, i, at: one.index, said: one[0] });
          return;
        }
      });
    }
  }
  return out;
}
/** One of each line. */
const onceEach = (facts: Fact[]): Fact[] => { const had = new Set<Entry>(); return facts.filter(({ entry }) => !had.has(entry) && had.add(entry)); };
const inTime = (k: K, facts: Fact[]): Fact[] => (k.then ? facts.filter(({ entry }) => (k.then as (day: string) => boolean)(entry.day)) : facts);

// ---------- what is said ----------

const lettersOf = (text: string) => low(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** The line as a sentence, cut to the part that tells it when the whole would lose it. */
function quote(k: K, { entry, piece, i, at, said, here }: Fact): string {
  const all = phrase(entry, k.russian);
  const its = lettersOf(clip(piece.parts[i].text, 9).replace(/…$/u, ''));
  const shown = !said || lettersOf(all).includes(lettersOf(clip(said, 4).replace(/…$/u, '')));
  if (lettersOf(all).includes(its) && shown && !here) return all;
  const from = entry.kind === 'chat' ? toldOf(entry) : null;
  let { text } = piece.parts[i];
  if (!shown && text.slice(0, at).split(/\s+/u).length > 12) {
    // a long sentence is told from the clause that has it
    const start = Math.max(...[', ', ': ', ' - ', ' – ', '; ', ' (', ' and ', ' и '].map((end) => { const j = text.lastIndexOf(end, at - 1); return j < 0 ? -1 : j + end.length; }), 0);
    // and never from its last word or two
    const back = /(?:\S+\s+){0,7}\S*$/u.exec(text.slice(0, at));
    text = `…${text.slice(text.slice(start).split(/\s+/u).length < 7 ? at - (back?.[0].length ?? 0) : start)}`;
  }
  text = text.replace(/^[^\p{L}\p{N}…]+/u, '');
  for (const { text: more } of piece.parts.slice(i + 1)) { if (`${text}. ${more}`.split(/\s+/u).length > 18) break; text = `${text}. ${more}`; }
  if (!from) return phrase({ ...entry, text }, k.russian);
  const head = piece.by === null ? (from.group ? `Me in ${from.group}` : `Me to ${from.by ?? from.to}`) : from.group ? `${piece.by} in ${from.group}` : piece.by;
  return phrase({ ...entry, text: `${head}: “${text}”` }, k.russian);
}
/** Whether what was found before already tells this line. */
const already = (k: K, { piece, i }: Fact): boolean => k.reply.kind === 'answer' && lettersOf(k.reply.say).includes(lettersOf(clip(piece.parts[i].text, 7).replace(/…$/u, '')));
/** What was found before says it already, and no other rule is asked. */
const KEEP: FromLines = { reply: { kind: 'unknown', why: '', rest: [] }, uses: [] };
/** An answer made of these places, with what they add up to first. */
function told(k: K, facts: Fact[], lead = '', more: Entry[] = []): FromLines {
  const some = onceEach(facts).slice(0, 3);
  const lines = [...new Set([...some.map(({ entry }) => entry), ...more])];
  const from: From = lead ? 'counted' : fromOf(lines[0]);
  return { reply: { kind: 'answer', say: [lead, ...new Set(some.map((fact) => quote(k, fact)))].filter(Boolean).join(' '), from: from === 'counted' && !/\d/u.test(lead) ? fromOf(lines[0]) : from, lines, rest: [], sure: true }, uses: lines };
}
const cap = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
const daysSaid = (n: number, russian: boolean) => (russian ? `${n} ${ru.plural(n, 'день', 'дня', 'дней')}` : `${n} ${n === 1 ? 'day' : 'days'}`);
const between = (a: string, b: string): number => dayNumber(b) - dayNumber(a);
/** All that tells it is of somebody else: "when did my mom have a stroke" is no question about a friend's mother. With nothing found, the nearest line would be shown
 * next (holds.ts), and it would be one of these. */
function ofAnother(k: K, all: Fact[], who: Whom | null): FromLines | null {
  const { reply } = k;
  if (!who || (reply.kind === 'answer' && !['chats', 'note', 'post', 'diary', 'mine'].includes(reply.from))) return null;
  const facts = reply.kind === 'answer' ? all.filter((fact) => already(k, fact)).slice(0, 1) : all;
  const owners = facts.map((fact) => ownersAt(fact.piece, fact.i, fact.at, fact.at + fact.said.length, k.life, who));
  if (!owners.length || owners.some((each) => !each.length || each.some((owner) => isThem(k, who, owner)))) return null;
  return NOTHING_SAID(k);
}
/** The same, and also when the line found before has the words but tells it of nobody: "I'd need a good reason, like a broken arm". */
const unsaid = (k: K, all: Fact[], who: Whom | null): FromLines | null => ofAnother(k, all, who) ?? (all.some((fact) => already(k, fact) || (k.reply.kind === 'answer' && k.reply.lines.includes(fact.entry))) ? null : onlyWords(k, /(?!)/u));
const NOTHING_SAID = (k: K): FromLines => ({ reply: { kind: 'unknown', why: k.russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [] }, uses: [] });
/** The line found before only shares words with the question, and doesn't tell what such lines tell: "when did I break my arm" and "the arm of the chair broke". */
const onlyWords = (k: K, tells: RegExp): FromLines | null => (k.reply.kind === 'answer' && ['chats', 'note', 'post', 'diary', 'mine', 'calendar'].includes(k.reply.from) && !tells.test(clean(k.reply.say)) && !k.reply.lines.some(({ text }) => tells.test(clean(text))) ? NOTHING_SAID(k) : null);
// ---------- births ----------

const WEIGHT = whole(String.raw`\d{1,2}(?:\.\d+)? ?(?:lbs?|pounds?)\.?(?:,? (?:and )?\d{1,2}(?:\.\d+)? ?(?:oz|ounces?))?|[1-6][.,]\d{1,3} ?(?:kgs?|kilos?|кг|кило\p{L}*)|[1-6]\d{3} ?(?:g|gr|grams?|г(?! ?(?:\.|од))|гр|грамм\p{L}*)|(?!20[0-4]\d)[2-5]\d{3}`);
const LENGTH = /(?<!\d)(?:[45]\d ?(?:см|cm)|(?<=\d{4}(?:\s*(?:,|и|\/)?\s*))[45]\d(?!\d)|\d{2}(?:\.\d+)? ?(?:inches|in(?!\p{L})))/iu;
const CLOCK = /(?<!\d)\d{1,2}[:.]\d\d ?(?:[ap]\.?m\.?)?(?!\d)|(?<!\d)\d{1,2} ?[ap]m(?!\p{L})/iu;
const HAD_BABY = String.raw`(?:had|welcomed|delivered) (?:a|the|our|my|her|his|their) (?:\p{L}+ )?(?:baby|boy|girl|son|daughter|twins)(?! (?:shower|clothes|over|monitor|brother|sister|yesterday's))|gave birth|родил[аи]?`;
const WAS_BORN = String.raw`(?<!(?:i|we|you|u) (?:was |were )?)(?:was |were |is |been |got |just |finally )?born(?! (?:in|to|for|into|with|ready|on|and raised))|родил(?:ся|ась|ись)|появил(?:ся|ась|ись) на свет`;
const IS_HERE = String.raw`(?:is|are|he's|she's|they're|hes|shes|theyre|baby|twins) (?:finally |both |all )?(?:here|arrived|out)|arrived`;
const BORN_HERE = whole(`${HAD_BABY}|${WAS_BORN}|${IS_HERE}`);
const BORN_NEWS = whole(String.raw`(?:had|have|has) (?:a|another|our|my|her|their) (?:\p{L}+ )?(?:baby|boy|girl|son|daughter|twins)|gave birth|(?:became|become|are) (?:a )?(?:mom|dad|mother|father|parents)|родила|стал[аи]? (?:мамой|папой|родителями)|(?:сын|дочь|дочка|девочка|мальчик) родил\p{L}+`);
const A_BABY = whole(String.raw`bab(?:y|ies)|newborn|twins?|born|birth|grand(?:ma|pa|parents?|mother|father)|aunt\p{L}*|uncle|lbs?|pounds?|girl|boy|родил\p{L}*|рожд\p{L}*|девочк\p{L}+|мальчик\p{L}*|малыш\p{L}*|дочк\p{L}+|сын\p{L}*|двойн\p{L}+|близнец\p{L}*`);
const BIRTH_LINES = 'born birth newborn twin baby babi =lbs =lb pound welcom deliver родил родилс рожд девочк мальчик двойн близнец';
/** A pregnancy that ended is nothing awaited, and nothing to be reminded of by such a question. */
const LOST = whole(String.raw`abort\p{L}*|miscarr\p{L}*|stillb\p{L}*|lost (?:the|our|her|my) (?:baby|pregnancy)|pregnancy (?:has )?ended|terminat\p{L}*|аборт\p{L}*|выкидыш\p{L}*|прервал\p{L}*|прерыва\p{L}*|замерш\p{L}*|потеряла (?:ребенка|малыша)`);
/** What makes it the news of a birth and no talk of where somebody famous was born. */
const NEWS_OF_IT = whole(String.raw`bab(?:y|ies)|newborn|twins?|girl|boy|son|daughter|grand(?:son|daughter|child)|niece|nephew|today|tonight|last night|this morning|just|девочк\p{L}+|мальчик\p{L}*|малыш\p{L}*|дочк\p{L}+|доч[ьи]|сын\p{L}{0,2}|двойн\p{L}+|близнец\p{L}*|внук|внучка|племянни\p{L}+|сегодня|вчера|ночью|утром|только что`);
const NO_CHILD = whole(String.raw`kittens?|pupp(?:y|ies)|chicks?|calf|calves|lambs?|foals?|goslings?|ducklings?|singer|writer|poet|king|queen|котят\p{L}*|щен\p{L}+|цыпля\p{L}+|телен\p{L}+|ягн\p{L}+|жереб\p{L}+|гус\p{L}+|утят\p{L}*|детеныш\p{L}*|пев\p{L}{2,3}|писател\p{L}+|поэт\p{L}*|геро\p{L}+`);
/** A birth told on its day. `had`: the one named or writing is who had the baby. */
type Birth = { fact: Fact; text: string; weight: string | null; had: boolean };
const BIRTHS = new WeakMap<Entry[], Birth[]>();
function births(k: K): Birth[] {
  let its = BIRTHS.get(k.life.found);
  if (its) return its;
  its = [];
  for (const fact of factsOf(k, linesOn(BIRTH_LINES, k.life), BORN_HERE, null)) {
    const { piece, entry, i, at, said } = fact;
    const line = piece.parts[i].text;
    const all = piece.text;
    if (entry.kind === 'comment' || entry.kind === 'calendar' || !A_BABY.test(all) || LOST.test(all) || NO_CHILD.test(line)) continue;
    if (!NEWS_OF_IT.test(line) && !WEIGHT.test(all) && !CLOCK.test(all) && all.split(/\s+/u).length > 8) continue;
    // "the day he was born", «когда она родилась, шел снег» tell of another day, and so does another year
    if (/(?<!\p{L})(?:when|after|before|since|until|day|night|year|once|where|who|whose|which|когда|после|до|день|как|пока|где|кто|кому|котор\p{L}+)\s+(?:\p{L}+\s+){0,3}$/iu.test(line.slice(0, at))) continue;
    if (/(?<!\p{L})(?:i|we|you|u|я|ты|мы|вы)(?: \p{L}+){0,2} $/iu.test(line.slice(0, at)) && /born|родил(?:ся|ась|ись)/iu.test(said)) continue;
    if (/^родил(?:ся|ась|ись)$/iu.test(said) && /^ (?:я|ты|мы|вы|в \p{Lu})/u.test(line.slice(at + said.length))) continue;
    if ((line.match(/(?<!\d)(?:1[5-9]|20)\d\d(?!\d)/gu) ?? []).some((year) => year !== entry.day.slice(0, 4) && !WEIGHT.test(year))) continue;
    if (/(?<!\p{L})(?:ago|years? old|лет назад|года? назад|будет|will|going to|gonna|due|expecting|pregnant|беременн\p{L}*)(?!\p{L})/iu.test(line)) continue;
    const had = new RegExp(whole(HAD_BABY).source, 'iu').test(said);
    if (/here|out|arrived/iu.test(said) && !WEIGHT.test(all) && !CLOCK.test(all) && !/(?<!\p{L})(?:twins|newborn|grand\p{L}+|baby (?:girl|boy))(?!\p{L})/iu.test(all)) continue; // a sweetheart at the door is called so too
    // "whats her name" "June": the messages after it belong to it
    const near = [...piecesOf(entry).filter((one) => one !== piece), ...around(entry, k.life.found, 0, 4).after.flatMap(piecesOf)];
    const weigh = /(?<!\p{L})(?:baby|girl|boy|born|here|девочк\p{L}+|мальчик\p{L}*|родил\p{L}*|дочк\p{L}+|сын\p{L}*|she|he|lbs?|кг|грамм\p{L}*|вес\p{L}*|both|pounds?)(?!\p{L})/iu;
    const weight = WEIGHT.exec(all)?.[0] ?? near.map(({ text }) => (weigh.test(text) ? WEIGHT.exec(text)?.[0] : undefined)).find(Boolean) ?? null;
    its.push({ fact, text: [all, ...near.map(({ text }) => text)].join('\n'), weight, had });
  }
  BIRTHS.set(k.life.found, its);
  return its;
}
const BABY_WORD = /^(?:bab(?:y|ies)|newborn|twins?|kid|child|son|daughter|boy|girl|дочк\p{L}|доч\p{L}+|сын\p{L}{0,2}|ребен\p{L}*|малыш\p{L}*|двойн\p{L}+|близнец\p{L}*|младенец|младенц\p{L}+)$/u;
/** The one who had this baby. */
function parentOf(k: K, { fact: { piece, i, at, said }, had }: Birth): Owner[] {
  // "my brother's wife had a boy", «у соседки родился сын»: it is told of others
  if (had || tokensOf(piece.parts[i].text.slice(0, at), k.life, null).some(({ kind }) => kind === 'one') || OTHERS.test(piece.parts[i].text.slice(0, at))) return ownersAt(piece, i, at, at + said.length, k.life, null);
  return /(?<!\p{L})(?:внук\p{L}*|внучк\p{L}*|племян\p{L}+|grand(?:son|daughter|child)\p{L}*|niece|nephew)(?!\p{L})/iu.test(piece.text) ? [] : [piece.by === null ? { me: true, speaker: null } : { by: piece.by, speaker: piece.by }];
}
const named = (k: K, word: string): Whom | null => whosIn([word], k.life, k.marks)[0] ?? null;
const isBy = (k: K, birth: Birth, kin: string[]): boolean => kin.some((word) => { const who = named(k, word); return who !== null && parentOf(k, birth).some((owner) => isThem(k, who, owner)); });
const SIBLINGS = ['sister', 'brother'];
const MY_CHILDREN = ['son', 'daughter'];
/** The births a question asks about, by the baby's name, by whose baby it is, or by what it is to me. */
function birthsOf(k: K): Birth[] {
  const all = births(k);
  const generic = k.words.some((word) => BABY_WORD.test(word.replace(/'?s$/u, 'y').replace(/^(?:babyy|babey)$/u, 'baby')) || BABY_WORD.test(word));
  const others = k.whos.filter((one) => !one.me);
  const who = others.find((one) => one.name && !BABY_WORD.test(one.said)) ?? others[0] ?? (generic ? null : strangerIn(k)); // «когда у ани родилась дочка» asks of Anya's
  const twins = k.words.some((word) => /^(?:twins?|двойн\p{L}+|близнец\p{L}*)$/u.test(word));
  const some = twins ? all.filter(({ text }) => /twin|both|двойн|близнец|двое/iu.test(text)) : all;
  if (!who) return generic ? some : [];
  if (who.entry) { const its = some.filter(({ fact }) => fact.entry === who.entry); if (its.length) return its; }
  if (who.of) return some.filter((birth) => parentOf(k, birth).some((owner) => isThem(k, who.of as Who, owner)));
  if (who.kin === 'niece' || who.kin === 'nephew') return some.filter((birth) => isBy(k, birth, SIBLINGS));
  if (who.kin === 'grandson' || who.kin === 'granddaughter') return some.filter((birth) => isBy(k, birth, MY_CHILDREN) || isMyChild(k.life, birth.fact.piece.by));
  if (who.first && !who.name) return some.filter(({ text, fact }) => namesThem(who, text) && !(fact.piece.by !== null && namesThem(who, firstOf(fact.piece.by))));
  if (generic || /(?<!\p{L})(?:have|had|give birth|gave birth|родил[аи]?)(?!\p{L})/u.test(k.q)) return some.filter((birth) => parentOf(k, birth).some((owner) => isThem(k, who, owner)));
  // a baby of my people has no chat of its own, but may be called as one of them
  return [];
}
const newest = <One extends { entry: Entry }>(facts: One[]): One[] => [...facts].sort((a, b) => (a.entry.day < b.entry.day ? 1 : a.entry.day > b.entry.day ? -1 : 0));

function ofBirth(k: K): FromLines | null {
  const { q } = k;
  const weighed = /(?<!\p{L})(?:weigh(?:t|ed)?|heavy|big|pounds|весил[аио]?|вес(?:ом)?|весит|грамм\p{L}*|килограмм\p{L}*)(?!\p{L})/u.test(q);
  const tall = /(?<!\p{L})(?:how (?:long|tall) (?:was|were)|рост(?:ом)?)(?!\p{L})/u.test(q);
  const hour = /(?<!\p{L})(?:what time|во сколько|в котором часу)(?!\p{L}| лет)/u.test(q);
  const when = asksWhen(q);
  const who = /^(?:who (?:all )?(?:had|has had|just had|gave birth|got)|whose (?:baby|kid)|кто (?:\p{L}+ )?родил\p{L}*|у кого (?:\p{L}+ )?(?:родил\p{L}+|двойн\p{L}+|близнец\p{L}+))/u.test(q);
  const born = /(?<!\p{L})(?:born|birth|рожал[аи]?|(?:have|had|has) (?:\p{L}+ ){0,2}(?:baby|twins|kid|son|daughter)|родил\p{L}*|рождени\p{L}+|baby|twins|новорожден\p{L}+)(?!\p{L})/u.test(q);
  if (who) {
    if (!/baby|twin|birth|родил|двойн|близнец|kid|son|daughter|girl|boy/u.test(q)) return null;
    const sorted = newest(inTime(k, birthsWord(k).map(({ fact }) => fact)));
    return sorted.length ? (already(k, sorted[0]) ? KEEP : told(k, sorted)) : k.then ? null : onlyWords(k, BORN_NEWS);
  }
  if ((!born && !weighed && !tall && !hour) || /(?<!\p{L})(?:how old|due|expect\p{L}*|сколько (?:\p{L}+ ){0,3}лет)(?!\p{L})/u.test(q)) return null;
  if (!weighed && !tall && !hour && !when) return null;
  if (k.whos[0]?.me && !k.whos.some((one) => !one.me)) return null;
  // «когда день рождения у Лары» is told by her birthday, and by the news of a baby only where there is none
  if (when && /(?<!\p{L})(?:birthday|b-?day|д(?:ень|ня) рождени\p{L}+)(?!\p{L})/u.test(q) && k.reply.kind === 'answer' && /(?<!\p{L})(?:birthday|день рождения)(?!\p{L})/iu.test(k.reply.say)) return null;
  const its = birthsOf(k);
  // «когда Лара рожала» and a line about wanting no children
  if (!its.length) return born && when && !k.then && k.whos.some((one) => !one.me) && !/(?<!\p{L})(?:born|birthday|родил(?:ся|ась|ись)|рождени\p{L}+)(?!\p{L})/u.test(q) ? onlyWords(k, new RegExp(`${BORN_HERE.source}|${BORN_NEWS.source}`, 'iu')) : null;
  const last = /(?<!\p{L})(?:first|older|oldest|перв\p{L}+|старш\p{L}+)(?!\p{L})/u.test(q) || k.whos.some((one) => one.first && !one.name) ? its[0] : its[its.length - 1];
  if (weighed) return last.weight ? told(k, weightFact(k, last), '') : null;
  if (tall) return LENGTH.test(last.text) ? told(k, [last.fact]) : null;
  if (hour) return CLOCK.test(last.fact.piece.text) ? told(k, [last.fact]) : null;
  if (!born) return null;
  return already(k, last.fact) || (k.reply.kind === 'answer' && k.reply.say.includes(dateOf(last.fact.entry.day, k.russian))) ? KEEP : told(k, [last.fact]);
}
const birthsWord = (k: K): Birth[] => (/twin|двойн|близнец/u.test(k.q) ? births(k).filter(({ text }) => /twin|both|двойн|близнец|двое/iu.test(text)) : births(k));
/** The sentence that has the weight, which may be the one after the news or the next message. */
function weightFact(k: K, { fact }: Birth): Fact[] {
  const at = fact.piece.parts.findIndex(({ text }) => WEIGHT.test(text));
  if (at >= 0) return [{ ...fact, i: Math.min(at, fact.i) }];
  for (const entry of [fact.entry, ...around(fact.entry, k.life.found, 0, 4).after]) for (const piece of piecesOf(entry)) { const i = piece.parts.findIndex(({ text }) => WEIGHT.test(text)); if (i >= 0) return [fact, { entry, piece, i, at: 0, said: '' }]; }
  return [fact];
}

const ROLES: [asked: RegExp, said: string, kin: string[]][] = [
  [/(?<!\p{L})(?:aunt(?:ie|y)?|uncle|тет(?:я|ей|ю|кой)|дяд(?:я|ей|ю))(?!\p{L})/u, String.raw`aunt(?:ie|y)?|uncle|t[ií][ao]|тет(?:я|ка|ей)|дяд(?:я|ей)`, SIBLINGS],
  [/(?<!\p{L})(?:grand(?:ma|pa|mother|father|parents?)|gramps|бабушк\p{L}+|дедушк\p{L}+|дед(?:ом)?)(?!\p{L})/u, String.raw`grand(?:ma|pa|mother|father|parents?)|gramps|бабушк(?:а|ой|и)|дед(?:ушка|ушкой|ом)?`, MY_CHILDREN],
];
/** "When did I become an aunt", "am I gonna be an uncle", «когда я стала тетей». */
function ofRole(k: K): FromLines | null {
  const { q } = k;
  const role = ROLES.find(([asked]) => asked.test(q));
  if (!role || !/(?<!\p{L})(?:i|we|я|мы)(?!\p{L})/u.test(q) || k.whos.some((one) => one.name && !one.me)) return null;
  const became = /(?<!\p{L})(?:did (?:i|we) (?:become|get to be|turn into)|have (?:i|we) been|(?:i|we) became|стал[аи]?|(?:сколько|давно) .*(?:я|мы)|(?:я|мы) .*(?:сколько|давно))(?!\p{L})/u.test(q);
  const will = /(?<!\p{L})(?:(?:am i|are we|will i|i'm|im) (?:gonna |going to |about to |ever )?(?:be|become)?|стану|станем|буду)(?!\p{L})/u.test(q) && !became;
  if (!became && !will) return null;
  const its = births(k).filter((birth) => isBy(k, birth, role[2]) || (role[2] === MY_CHILDREN && isMyChild(k.life, birth.fact.piece.by)));
  if (became) {
    // «я тетя!!», "you're an uncle now", said when it was so
    const says = whole(String.raw`(?:i'm|im|i am|we're|we are|you're|ur|you are|became|become|makes (?:me|you)|я|мы|ты|вы)(?: (?:officially|now|finally|теперь|уже|снова|дважды|стал[аи]?|an?))* (?:${role[1]})`);
    const news = factsOf(k, linesOn('aunt uncle =tia =tio grandpa grandma grandparent grandmoth grandfath gramp тет дяд бабушк дедушк', k.life), says, null).filter(({ piece, i, at, said }) => (piece.by === null ? !/^(?:ты|вы|you|ur)(?!\p{L})/iu.test(said) : /^(?:ты|вы|you|ur|makes you)/iu.test(said)) && !/going|gonna|soon|скоро|буд|will/iu.test(piece.parts[i].text) && at >= 0);
    const first = its[0]?.fact ?? news[0];
    if (!first) return null;
    const same = news.find(({ entry }) => between(first.entry.day, entry.day) >= 0 && between(first.entry.day, entry.day) < 4);
    return told(k, same && same.entry !== first.entry ? [first, same] : [first]);
  }
  const coming = expected(k, role[2], role[1]);
  if (coming.length) return already(k, coming[0]) ? KEEP : told(k, coming);
  const due = k.life.found.filter(({ day, kind, text }) => day > k.life.today && kind === 'calendar' && DUE.test(text) && role[2].some((word) => { const who = named(k, word); return who !== null && namesThem(who, text); }));
  return due.length === 1 ? { reply: { kind: 'answer', say: phrase(due[0], k.russian), from: 'calendar', lines: due, rest: [], sure: true }, uses: due } : null;
}
const PREGNANT = whole(String.raw`pregnant|expecting (?:a|our|her|their|twins)|having (?:a|another|our) baby|baby on the way|due (?:in |on )?(?:date|\p{L}+ \d{1,2}|january|february|march|april|may|june|july|august|september|october|november|december)|беременн?(?:а|ы|на|ая)|жд(?:ем|ет|ут) (?:ребенка|малыша|девочку|мальчика|двойню)|скоро (?:родит|рожать)|в положении`);
/** The newest news of a baby still to come: from those named, or anybody. */
function expected(k: K, kin: string[] | null, role: string | null = null): Fact[] {
  const { life } = k;
  const lines = linesOn('pregnan expect baby due беремен ждем ждет ждут родит рожа положени', life);
  const ended = linesOn('abort miscarr terminat ended pregnan аборт выкидыш прервал прерыва замерш', life).some((entry) => between(entry.day, life.today) < 300 && piecesOf(entry).some(({ by, text }) => by === null && LOST.test(text)));
  const news = factsOf(k, lines, PREGNANT, null).filter((fact) => {
    if (fact.entry.kind === 'comment' || between(fact.entry.day, life.today) > 300 || LOST.test(fact.piece.text)) return false;
    const owners = ownersAt(fact.piece, fact.i, fact.at, fact.at + fact.said.length, life, null);
    if (ended && owners.some(({ me }) => me)) return false;
    // "Dana is pregnant" from my brother is his news too
    return !kin || kin.some((word) => { const who = named(k, word); return who !== null && (fact.piece.by !== null && fact.piece.by === who.name ? !owners.some(({ me, by }) => me || (by && by !== who.name)) : owners.some((owner) => isThem(k, who, owner))); });
  });
  const will = role ? factsOf(k, linesOn('aunt uncle =tia =tio grandpa grandma grandparent тет дяд бабушк дедушк', life), whole(String.raw`(?:you're|youre|ur|you are|i'm|im|i am|we're|ты|я|мы)(?: \p{L}+){0,2} (?:be|become|станешь|стану|станем|будешь|буду)(?: an?)? (?:${role})|(?:станешь|стану|станем|будешь|буду) (?:${role})`), null, true).filter(({ entry, piece, said }) => entry.day <= life.today && between(entry.day, life.today) < 300 && (piece.by === null ? /^(?:i|i'm|im|я|мы|we|we're)(?!\p{L})/iu.test(said) : /^(?:you|you're|youre|ur|ты)(?!\p{L})|будешь|станешь/iu.test(said))) : [];
  const sex = kin ? factsOf(k, linesOn('girl boy девочк мальчик', life), GIRL_OR_BOY, null).filter(({ entry, piece }) => between(entry.day, life.today) < 250 && kin.some((word) => { const who = named(k, word); return !!who?.name && who.name === piece.by; })) : [];
  const all = [...news, ...will, ...sex].sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : 0));
  // one that was born since isn't awaited any more
  return all.length && births(k).some((birth) => birth.fact.entry.day > all[all.length - 1].entry.day && (!kin || isBy(k, birth, kin))) ? [] : onceEach(all).slice(0, 2);
}
const GIRL_OR_BOY = whole(String.raw`(?:it's|its|having|will be) a (?:girl|boy)|a (?:girl|boy)!|(?:это|будет|у нас|ждем) (?:девочк[ау]|мальчика?)`);
const DUE = whole(String.raw`due(?: date)?|baby (?:is )?(?:due|coming)|роды|пдр|рожать|дата родов`);
/** "How many days until the baby", "what are they naming the baby", "is it a boy or a girl", «когда рожать». */
function ofComing(k: K): FromLines | null {
  const { q, life, russian } = k;
  if (!/(?<!\p{L})(?:baby|due|pregnan\p{L}+|expecting|having|ребен\p{L}*|малыш\p{L}*|родит|рожать|беремен\p{L}*|жд(?:ет|ут))(?!\p{L})/u.test(q)) return null;
  const ahead = life.found.filter(({ day, kind, text }) => day > life.today && kind === 'calendar' && DUE.test(text) && /baby|due date|роды|пдр/iu.test(text));
  if (/(?<!\p{L})(?:how (?:many (?:days|weeks|months)|long|soon)|сколько (?:дней|недель|месяцев|осталось|еще))(?!\p{L}).*(?<!\p{L})(?:until|till|til|before|left|to go|до|осталось|baby|due)(?!\p{L})/u.test(q)) {
    if (ahead.length !== 1) return null;
    const n = between(life.today, ahead[0].day);
    return { reply: { kind: 'answer', say: russian ? `${daysSaid(n, true)}: ${phrase(ahead[0], true)}` : `${daysSaid(n, false)}. ${phrase(ahead[0])}`, from: 'counted', lines: ahead, rest: [], sure: true }, uses: ahead };
  }
  if (/^when (?:is|are|s) .*(?<!\p{L})due(?!\p{L})|^когда .*(?<!\p{L})(?:родит|рожать|роды|родится)(?!\p{L})/u.test(q)) return ahead.length !== 1 ? (k.reply.kind === 'answer' && LOST.test(clean(k.reply.say)) ? NOTHING_SAID(k) : null) : k.reply.kind === 'answer' && k.reply.say.includes(dateOf(ahead[0].day, russian)) ? KEEP : { reply: { kind: 'answer', say: phrase(ahead[0], russian), from: 'calendar', lines: ahead, rest: [], sure: true }, uses: ahead };
  const naming = /(?<!\p{L})(?:nam(?:e|es|ed|ing)|call(?:ed|ing)?|назовут|назвать|назов\p{L}+|имя|звать|зовут)(?!\p{L})/u.test(q);
  if (naming && !/(?<!\p{L})(?!(?:the|this|that|their|our|new|her|his|my|name|is|unborn|nam\p{L}+|call\p{L}*)(?!\p{L}))\p{L}+'?s? (?:baby|kid|son|daughter)(?!\p{L})/u.test(q) && /(?<!\p{L})(?:they|she|he|we|are|gonna|going|will|baby|ребен\p{L}+|малыш\p{L}*|хотят|назовут|собира\p{L}+)(?!\p{L})/u.test(q) && !k.whos.some((one) => !one.me)) {
    // "name???" "we're thinking Nell": the news of the baby and the talk after it
    const lines = linesOn('name nam think call назов назв имя имен выбр дума', life).filter(({ day, kind }) => kind === 'chat' && between(day, life.today) < 300);
    const facts = factsOf(k, lines, whole(String.raw`(?:we're|we are|we r|were|they're|they are|we|мы) (?:thinking|naming|going with|calling|gonna (?:name|call)|named|decided on|думаем|назовем|решили|выбрали)|(?:naming|calling|gonna (?:name|call)) (?:her|him|it|the baby)|her name (?:is|will be) (?:gonna be |going to be )?|his name (?:is|will be) (?:gonna be )?|назовем (?:ее|его)?|назвать хотим|будет (?:зваться )?\p{Lu}\p{L}+`), null)
      .filter(({ entry, piece }) => { const talk = [...piecesOf(entry).map(({ text }) => text), ...around(entry, life.found, 4, 1).before.flatMap(piecesOf).map(({ text }) => text)].join('\n'); return /(?<!\p{L})(?:name|baby|girl|boy|pregnan\p{L}*|due|имя|назов\p{L}+|девочк\p{L}*|мальчик\p{L}*|малыш\p{L}*)(?!\p{L})/iu.test(talk) && !/(?<!\p{L})(?:cat|dog|puppy|kitten|car|band|кот|кошк\p{L}+|собак\p{L}+)(?!\p{L})/iu.test(talk) && piece.by !== null; });
    const [best] = newest(facts);
    const its = ahead.filter(({ text }) => /baby (?!due|shower|girl|boy)\p{L}+/iu.test(text)).slice(0, 1);
    if (!best && !its.length) return null;
    if (!best) return { reply: { kind: 'answer', say: phrase(its[0], russian), from: 'calendar', lines: its, rest: [], sure: true }, uses: its };
    return already(k, best) ? KEEP : told(k, [best], '', its);
  }
  if (/(?<!\p{L})(?:boy or (?:a )?girl|girl or (?:a )?boy|what (?:are|is) (?:they|she|\p{L}+) having|мальчик или девочка|кого (?:они )?жд(?:ут|ет)|кто (?:у них )?(?:будет|родится)|gender|пол ребенка)(?!\p{L})/u.test(q)) {
    const facts = newest(factsOf(k, linesOn('girl boy девочк мальчик', life), GIRL_OR_BOY, null).filter(({ entry }) => between(entry.day, life.today) < 300 && !births(k).some(({ fact }) => fact.entry === entry)));
    return facts.length ? (already(k, facts[0]) ? KEEP : told(k, [facts[0]])) : null;
  }
  if (/^(?:who(?:'s| is|s)? (?:\p{L}+ )?(?:pregnant|expecting|having)|кто (?:\p{L}+ )?(?:беремен\p{L}*|жд\p{L}+ (?:ребенка|малыша)|скоро родит))/u.test(q)) { const facts = expected(k, null); return facts.length ? (already(k, facts[0]) ? KEEP : told(k, facts)) : onlyWords(k, /(?!)/u); }
  return null;
}

/** "What was the weather when I was born", «в какой день недели я родилась»: only others can tell it. */
function ofMyBirth(k: K): FromLines | null {
  if (!/(?<!\p{L})(?:(?:when|day|night|how|where|time) i was born|я родил(?:ся|ась)|меня родил[аи]|my birth)(?!\p{L})/u.test(k.q) || /(?<!\p{L})(?:year|старше|году|лет|certificate|свидетельств\p{L}*|chart|карт\p{L}+)(?!\p{L})/u.test(k.q)) return null;
  if (/^(?:when was i born|when i was born|когда я родил(?:ся|ась))$/u.test(k.q)) return null;
  const facts = factsOf(k, linesOn('born birth родил рожа', k.life), whole(String.raw`you were born|u were born|ur were born|when i had you|gave birth to you|ты (?:\p{L}+ )?родил(?:ся|ась)|тебя (?:\p{L}+ )?родила|родила тебя|тебя рожала|рожала тебя`), null).filter(({ entry, piece }) => entry.kind === 'chat' && piece.by !== null && !piece.group);
  return facts.length ? (already(k, facts[0]) ? KEEP : told(k, facts.slice(0, 2))) : null;
}

// ---------- health ----------

/** One matter of health: how the words of its lines begin, what says that somebody has it, and what else belongs to it. */
type Topic = { id: string; starts: string; ill: RegExp | null; any: RegExp; lasting: boolean };
const TOPICS: Topic[] = String.raw`
covid | covid corona ковид корон | covid(?:[- ]?19)?|coronavirus|the rona|ковид\p{L}*|коронавирус\p{L}* |
flu | flu influen грипп | flu|influenza|грипп\p{L}* |
cold | cold простуд простыл орви | (?:a|the|bad|head|nasty|this|another) cold(?! (?:beer|day|night|shower|water|one|drink|brew|front|weather|war|call|snap|bucket|spell))|простуд\p{L}*|простыл\p{L}*|орви |
chickenpox | chickenpox pox ветрян | chicken ?pox|ветрянк\p{L}* |
strep | strep tonsil ангин | strep(?: throat)?|tonsillitis|ангин\p{L}* | throat|горл\p{L}*
lungs | pneumon bronchit asthma пневмон воспален бронхит астм | pneumonia|bronchitis|asthma|пневмони\p{L}*|воспалени\p{L}+ легких|бронхит\p{L}*|астм\p{L}* | lungs?|легки(?:е|х)
stomach flu | norovir rotavir poison отрав ротавир | (?:stomach|food) (?:flu|bug|poisoning)|norovirus|rotavirus|отравил\p{L}*|отравлени\p{L}*|ротавирус\p{L}* |
*diabetes | diabet диабет a1c sugar сахар инсулин insulin | (?:type (?:1|2|one|two) )?diabet\p{L}*|got the sugar|диабет\p{L}* | a1c|blood sugar|my sugar|sugar is|glucose|insulin|сахар(?: в крови)?|инсулин\p{L}*
*thyroid | thyroid hypothyr hyperthyr hashimot щитовид гипотир гипертир тиреоид | hypothyroid\p{L}*|hyperthyroid\p{L}*|hashimoto\p{L}*|гипотиреоз\p{L}*|гипертиреоз\p{L}*|тиреоидит\p{L}* | thyroid|щитовидк\p{L}*|щитовидн\p{L}*
*heart | heart cardiac cardio stent инфаркт сердц сердеч кардио стент аритм стенокард | heart (?:attack|failure|disease|surgery)|cardiac arrest|инфаркт\p{L}*|аритми\p{L}*|стенокарди\p{L}*|сердечн\p{L}+ приступ\p{L}* | heart(?! (?:emoji|broken|break|shaped))|cardiolog\p{L}*|stents?|stress test|сердц\p{L}*|кардиолог\p{L}*|стент\p{L}*
*stroke | stroke инсульт | (?:a|had|mini|another|the) stroke|инсульт\p{L}* |
*cancer | cancer tumor chemo leukem lymphom melanom рак онколог опухол лейкем лимфом меланом хими | (?:\p{L}+ )?cancer|tumou?r|leukemia|lymphoma|melanoma|рак(?: \p{L}+)?|онкологи\p{L}+|опухол\p{L}*|лейкеми\p{L}*|лимфом\p{L}*|меланом\p{L}* | chemo\p{L}*|radiation|химиотерапи\p{L}*
*depression | depress депресс | (?:clinical |major |postpartum )?depression|депресси\p{L}* | depressed|antidepress\p{L}*|антидепресс\p{L}*
*anxiety | anxiet panic тревожн паническ | anxiety(?: disorder)?|panic attacks?|тревожн\p{L}+ расстройств\p{L}*|паническ\p{L}+ атак\p{L}* |
*bipolar | bipolar биполяр бар | bipolar(?: disorder)?|биполярн\p{L}+(?: расстройств\p{L}*)? |
*adhd | adhd сдвг | adhd|сдвг |
*ptsd | ptsd птср | ptsd|птср |
*migraine | migrain мигрен headach голов | migraines?|мигрен\p{L}* | headaches?|my head|голов(?:а|у|ы|ой|е)|головн\p{L}+ бол\p{L}+
*pressure | pressure hypertens давлен гипертон | high blood pressure|hypertension|гипертони\p{L}* | blood pressure|давлени\p{L}*
*cholesterol | cholester холестер | high cholesterol|(?:высок\p{L}+|повышен\p{L}+) холестерин\p{L}* | cholesterol|холестерин\p{L}*
*arthritis | arthrit артрит артроз подагр gout | arthritis|gout|артрит\p{L}*|артроз\p{L}*|подагр\p{L}* |
*allergy | allerg аллерг | allerg(?:y|ies|ic)(?: to \p{L}+)?|аллерги\p{L}*(?: на \p{L}+)? | hives|крапивниц\p{L}*
*anemia | anemi анеми ferritin ферритин | an[a]?emia|анеми\p{L}* | ferritin|low iron|ферритин\p{L}*|железо
*epilepsy | epilep seizur эпилепс | epilepsy|seizures?|эпилепси\p{L}*|приступ эпилепсии |
*dementia | dementi alzheim parkinson деменц альцгейм паркинсон | dementia|alzheimer(?:'s)?|parkinson(?:'s)?|деменци\p{L}*|альцгеймер\p{L}*|паркинсон\p{L}* |
*hepatitis | hepatit гепатит | hepatitis(?: \p{L})?|гепатит\p{L}* | liver|печен\p{L}*
*kidney | kidney pyelonephr почк почеч пиелонефр | kidney (?:stones?|infection|failure|disease)|пиелонефрит\p{L}*|камн\p{L}+ в почк\p{L}+ | kidneys?|почк\p{L}*|почек
*pancreas | pancrea панкреа поджелуд | pancreatitis|панкреатит\p{L}* | pancreas|поджелудочн\p{L}+
*stomach | stomach belly gastrit ulcer appendic живот желуд гастрит язв аппендицит | gastritis|ulcers?|appendicitis|гастрит\p{L}*|язв\p{L}+(?: желудка)?|аппендицит\p{L}* | stomach|belly|tummy|живот\p{L}*|желуд\p{L}+
*bladder | cystit bladder uti цистит | cystitis|uti|(?:bladder|urinary) \p{L}+|цистит\p{L}* | писа\p{L}+ кровью|кров\p{L}+ в моче|pee\p{L}* blood|blood in (?:his|her|the) (?:pee|urine)
*hernia | hernia herniat грыж | hernia|herniated dis[ck]|грыж\p{L}* |
*wrist | wrist tendin tendon carpal запяст кист тендин | tendin?itis|carpal tunnel|тендинит\p{L}*|туннельн\p{L}+ синдром\p{L}* | wrists?|запясть\p{L}*|кист(?:ь|и)
*eyes | eye retin cataract glaucom vision глаз катаракт глауком сетчат зрени окулист офтальмолог | cataracts?|glaucoma|retinopathy|катаракт\p{L}*|глауком\p{L}* | eyes?|vision|глаз\p{L}*|зрени\p{L}+|окулист\p{L}*|офтальмолог\p{L}*
ears | ear hearing eustach tinnit евстах тиннит otit ухо уши отит слух | ear infection|eustachian(?: tube)?|tinnitus|отит\p{L}*|евстахи\p{L}+(?: труб\p{L}+)?|тиннитус\p{L}* | ears?|hearing|ухо|уш(?:и|ей)|слух\p{L}*
teeth | tooth teeth dentist cavit root gum зуб десн стоматолог кариес | cavit(?:y|ies)|кариес\p{L}* | tooth|teeth|dentist|root canal|gums?|зуб\p{L}*|десн\p{L}+|стоматолог\p{L}*
knee | knee колен мениск | torn meniscus|мениск\p{L}* | knees?|колен\p{L}*
arm | arm elbow рук локт гипс cast |  | arms?|elbow|рук(?:а|у|и|е|ой)|лок(?:оть|тя|те)|cast|гипс\p{L}*
leg | leg ankle foot feet toe ног лодыж стоп нога колен гипс |  | legs?|ankles?|foot|feet|toes?|ног(?:а|у|и|е|ой)|лодыжк\p{L}*|стоп(?:а|у|ы)
back | back spine disc спин позвон | sciatica|ишиас\p{L}* | (?:my|his|her|the) back|spine|спин(?:а|у|ы|е|ой)|позвоночник\p{L}*
hip | hip бедр бедер | | hips?|бедр\p{L}+|тазобедр\p{L}+
shoulder | shoulder rotator плеч | rotator cuff | shoulders?|плеч\p{L}+
hand | hand finger thumb палец пальц ладон | | hands?|fingers?|thumb|палец|пальц\p{L}+|ладон\p{L}+
skin | rash eczema psorias сып экзем псориаз кож | eczema|psoriasis|экзем\p{L}*|псориаз\p{L}* | rash|skin|сыпь|кож(?:а|у|и|е)
nerves | neuropath shingles sclerosis невропат нейропат опоясыва склероз | neuropathy|shingles|multiple sclerosis|н(?:е|ей)[вр]\p{L}*опати\p{L}*|опоясывающ\p{L}+ (?:лишай|герпес)|рассеянн\p{L}+ склероз\p{L}* |
burnout | burnout выгоран | burn ?out|выгорани\p{L}* |`.trim().split('\n').map((row) => {
  const [id, starts, ill, any] = row.split(/ \|(?= |$)/u).map((one) => one.trim());
  const lasting = id[0] === '*';
  return { id: lasting ? id.slice(1) : id, starts, ill: ill ? whole(ill) : null, any: whole([ill, any].filter(Boolean).join('|')), lasting };
});
const topicIn = (text: string): Topic | null => TOPICS.find(({ ill }) => ill?.test(text)) ?? TOPICS.find(({ any }) => any.test(text)) ?? null;
/** Said of a part of the body when something is wrong with it. */
const HURT = whole(String.raw`hurts?|hurting|pain\p{L}*|bro(?:ke|ken)|fractur\p{L}*|sprain\p{L}*|twist\p{L}*|swollen|surgery|shot|injur\p{L}*|torn|tore|bleed\p{L}*|blood|infect\p{L}*|size of|inflam\p{L}*|\p{L}+itis|сломал\p{L}*|перелом\p{L}*|бол(?:ит|ят|ел\p{L}*)|вывих\p{L}*|растян\p{L}*|порвал\p{L}*|опух\p{L}*|операци\p{L}*|ушиб\p{L}*|воспал\p{L}*|кров(?:ь|и|ью|ит|оточ\p{L}*|оизл\p{L}*|ав\p{L}*)|\p{L}+ит`);
const BROKE = whole(String.raw`(?:broke|fractured|broken)(?: (?:his|her|my|the|a|their|both))?(?: (?:left|right))? (?:arm|leg|wrist|elbow|ankle|foot|toe|finger|thumb|hand|collarbone|rib|ribs|nose|hip)|(?:arm|leg|wrist|ankle|foot|finger|hand|collarbone|nose|hip) is (?:broke|broken|fractured)|сломал\p{L}* (?:\p{L}+ )?(?:рук\p{L}|ног\p{L}|палец|локоть|нос|ключицу|запястье|ребро|лодыжку)|(?:рук\p{L}|ног\p{L}|палец|локоть|нос|ключицу|запястье|ребро|лодыжку) (?:\p{L}+ )?сломал\p{L}*|перелом\p{L}*(?: \p{L}+)?`);
/** "The covid shot", "during covid", "before the stroke" are no illness of that day. */
const NOT_ILL_AFTER = /^\s*(?:shots?|vaccin\p{L}*|boosters?|tests?(?! (?:came back |was )?positive)|vax|patients?|times|cases?|rules|era|relief|years?|season|insurance|walk|awareness|is (?:over|everywhere|coming|gone|bad out there)|research|кругом|везде|у всех|у многих|закончил\p{L}*|шага\p{L}+|прививк\p{L}*|вакцин\p{L}*|тест\p{L}*)(?!\p{L})/iu;
const NOT_ILL_BEFORE = /(?<!\p{L})(?:during|before|after|since|pre|post|anti|against|because of|in|until|like|about|shot for|test(?:ed)? for|прививк\p{L}+ от|вакцин\p{L}+ от|(?:тест\p{L}*|анализ\p{L}*|скрининг\p{L}*|проверк\p{L}+|профилактик\p{L}+) (?:на|против)?(?: \p{L}+)?|привил\p{L}+ от|до|после|во время|из-за|про|против|о|об|как)\s+(?:the |a |my |his |her )?$/iu;
const WELL_NOW = /(?<!\p{L})(?:negative|отрицательн\p{L}*)(?!\p{L})/iu;
/** What stands before an illness somebody has: "I have", "it's", «у меня», «заболела», «диагноз». */
const HAVE_IT = /(?<!\p{L})(?:(?:have|has|had|having|got|gets?|getting|caught|catch|catching|it's|its|is|was|are|were|i'm|im|been|positive for|diagnosed with|diagnosed as|diagnosis(?: is| was)?|found|developed|another|my|his|her|their|our|chronic|severe|mild|у (?:меня|нас|него|нее|них|\p{L}+)|бол(?:ел[аи]?|ею|еет|еем|еют)|заболел[аи]?|переболел[аи]?|подхватил[аи]?|подцепил[аи]?|поймал[аи]?|словил[аи]?|лечу|лечим|лечил[аи]?|диагноз\p{L}*|диагностировал[аи]?|обнаружил[аи]?|нашли|оказал\p{L}+|это|приступ\p{L}*|мо(?:й|я|е|ю|ей)|сво(?:й|я|ю|ей)|хроническ\p{L}+) (?:\p{L}+ ){0,2}|(?:(?:down|sick|ill|home|bed|hospital|struggling|dealing|living|suffering) with|опять|снова|тоже|(?:слег|леж|сиж|сид|свал|попа|больниц|мучаюсь|живу)\p{L}* (?:\p{L}+ )?с) (?:(?:a|the) )?)$/iu;
const HAVE_THEN = /^,? (?:у (?:меня|нас|него|нее|мужа|мамы|папы|сына|дочки)|(?:\p{L}+ ){0,2}был[аои]?(?!\p{L})|(?:первый|второй|третий|\p{L}+) день|day \d|\d+(?:st|nd|rd|th)? day|again|снова|опять|is back|came back|вернул\p{L}+|подтвердил\p{L}+|замучил\p{L}*|накрыл\p{L}*)(?!\p{L})/iu;
/** Whether these words say somebody has it now or had it, and don't only name it: "the flu season is here", «петь про грипп». */
function hasIt(text: string, at: number, end: number): boolean {
  const [before, after] = [text.slice(0, at), text.slice(end)];
  if (/^[\p{L}-]*$/u.test(before.slice(-1)) && before.slice(-1).trim()) return false;
  if (/(?<!\p{L})с $/iu.test(before) && !/(?:ом|ем|ой|ей|ью)$/iu.test(text.slice(at, end))) return false; // «с гриппа» is «since the flu»
  if (HAVE_IT.test(before) || HAVE_THEN.test(after)) return true;
  // «ветрянка», «бронхит, уже третий», "allergies: nuts": the word alone is the news
  return (/(?:^|[,:;(+&])\s*$/u.test(before) || (/(?<!\p{L})(?:and|и)\s*$/iu.test(before) && (topicIn(low(before)) !== null || /(?<!\p{L})(?:i|me|my|у|мо\p{L}{1,2})(?!\p{L})/iu.test(before)))) && (/^\s*(?:$|[,:;)+&(])/u.test(after) || text.split(/\s+/u).length < 8);
}
/** «у соседа сверху ковид»: not mine. */
const AT_ANOTHER = /(?<!\p{L})у (?!меня(?!\p{L})|нас(?!\p{L}))\p{L}+(?: \p{L}+){0,4}\s*$/iu;
/** What tells that somebody had it, the oldest first. */
function illsOf(k: K, topic: Topic, who: Whom | null, said: RegExp | null = null): Fact[] {
  const ill = said ?? topic.ill;
  const lines = linesOn(topic.starts, k.life).filter(({ kind }) => kind !== 'comment');
  if (ill) return factsOf(k, lines, ill, who).filter(({ piece, i, at, said: word }) => { const { text } = piece.parts[i]; return !NOT_ILL_AFTER.test(text.slice(at + word.length)) && !(who?.me && AT_ANOTHER.test(text.slice(0, at))) && !NOT_ILL_BEFORE.test(text.slice(0, at)) && !WELL_NOW.test(text) && (said !== null || hasIt(text, at, at + word.length)); });
  return factsOf(k, lines, topic.any, who).filter(({ piece, i }) => HURT.test(piece.parts[i].text));
}
/** The same illness told on days close to one another is one. */
function episodes(facts: Fact[], days: number): Fact[][] {
  const out: Fact[][] = [];
  for (const fact of facts) { const last = out.at(-1); if (last && between((last.at(-1) as Fact).entry.day, fact.entry.day) <= days) last.push(fact); else out.push([fact]); }
  return out;
}
/** Words of a question about health, a school or a birth that are nobody's name. */
const NOBODY = /^(?:(?:what|who|where|when|how|why|that|there|here|it|he|she|let)s|\p{L}+n'?t|covid|flu|\p{L}*(?:itis|ology|ologist|ectomy)|\p{L}+(?:ing|ed|ly)|диагноз\p{L}*|больниц\p{L}*|врач\p{L}*|доктор\p{L}*|\p{L}+(?:л|ла|ли|ло|лся|лась|лись|ть|ться|ешь|ет|ют|ут|ого|ому|ый|ой|ий|ая|ые|ие|ую))$/u;
/** Somebody only my lines know, by a name that isn't an everyday word: my friend's boy, a cousin. */
function strangerIn(k: K): Whom | null {
  for (const word of k.words) {
    const bare = word.replace(/'?s$/u, '');
    if (bare.length < 3 || [ME, WE, YOU, THEY, MY, THEIRS].some((its) => its.has(bare)) || !/^\p{L}+$/u.test(bare) || isWord(bare) || isWord(word) || NOBODY.test(bare) || SOMEBODY.test(bare) || ANIMAL.test(bare) || kinOf(bare) !== null || topicIn(word) || MEDICINES.some(([, its]) => its.test(word)) || new RegExp(whole(DOCTOR).source, 'iu').test(word)) continue;
    const stem = bare.replace(/[аяыиеуюй]$/u, '');
    const names = ru.isCyrillic(bare) ? [...new Set([bare, `${stem}а`, `${stem}я`, stem, `${stem}й`])].filter((one) => cases(one).includes(bare)) : [bare];
    const lines = linesWithWords(k.life, [...new Set(names.flatMap(cases))]);
    // "Whats" begins a sentence, and "with Nell" is somebody
    const capital = new RegExp(`(?<=[\\p{Ll}\\p{N},&] )(?:${names.flatMap(cases).map((one) => cap(one.replace(/[^\p{L}]/gu, ''))).join('|')})(?!\\p{L})`, 'u');
    const it = `(?:${names.flatMap(cases).map((one) => one.replace(/[^\p{L}]/gu, '')).join('|')})`;
    const called = whole(String.raw`(?:bab(?:y|ies)|named?|name is|name's|welcome|meet|called|назвал\p{L}*|зовут|имя)[ ,:-]+${it}|${it} (?:is|was|has) (?:here|born|arrived)|${it} родил\p{L}+|родил\p{L}+ ${it}`);
    const newborn = !isWord(bare) && births(k).some(({ text, fact }) => called.test(clean(text)) || new RegExp(`(?<!\\p{L})(?:${names.flatMap(cases).map((one) => cap(one.replace(/[^\p{L}]/gu, ''))).join('|')})(?!\\p{L})`, 'u').test(fact.piece.text));
    // «раз» is written with a capital now and then, and a name mostly is
    const all = lines.slice(-300);
    const forms = names.flatMap(cases).map((one) => one.replace(/[^\p{L}]/gu, ''));
    const never = () => all.length > 1 && !all.some(({ text }) => new RegExp(`(?<!\\p{L})(?:${forms.join('|')})(?!\\p{L})`, 'u').test(clean(text)));
    if (!lines.length || !(newborn || all.filter(({ text }) => capital.test(clean(text))).length * 5 > all.length || never())) continue;
    const name = names.map((one): [string, number] => [one, linesWithWords(k.life, [one]).length]).sort((a, b) => b[1] - a[1])[0][0];
    return { first: cap(name), at: new Set(), said: word, from: 0, to: 0 };
  }
  return null;
}
/** Me, somebody of mine, or an animal, as the question has it; null when it names somebody who can't be told. */
function whomAsked(k: K): Whom | null {
  const others = k.whos.filter((one) => !one.me);
  if (others.length) return others[0];
  const pet = petAsked(k) ?? strangerIn(k);
  if (pet) return pet;
  return /(?<!\p{L})(?:i|i'm|im|i've|me|my|we|я|мне|меня|мной|мой|моя|мое|мои|мою|моей|моего|моих|нас|у нас|мы)(?!\p{L})/u.test(k.q) ? { me: true, at: new Set(), said: 'i', from: 0, to: 0 } : null;
}
const DIAGNOSED = whole(String.raw`diagnos\p{L}*|диагноз\p{L}*|диагностир\p{L}*|(?:test|blood|lab)s? results?|came back positive|(?:he|she|dr \p{L}+|doctor) says (?:its?|it's|i have)|анализ\p{L}* (?:показал\p{L}*|пришл\p{L}*|готов\p{L}*)|обнаружил\p{L}*|нашли`);
const LASTING = () => TOPICS.filter(({ lasting }) => lasting);

/** "When was I diagnosed", "when did Dad get sick", "did I have the flu", «сколько раз я болела ангиной», "who had strep". */
function ofIllness(k: K): FromLines | null {
  const { q, russian } = k;
  if (/(?<!\p{L})(?:shots?|vaccin\p{L}*|boosters?|test|привив\p{L}*|вакцин\p{L}*|тест\p{L}*|will|будет|again|снова|опять|recheck\p{L}*|checked)(?!\p{L})/u.test(q)) return null;
  const topic = topicIn(q);
  const who = whomAsked(k);
  const diagnosed = /(?<!\p{L})(?:diagnos\p{L}+|диагноз\p{L}*|find out|found out|(?:нашли|обнаружили|узнал\p{L}*|поставили))(?!\p{L})/u.test(q);
  const sick = /(?<!\p{L})(?:sick|ill|unwell|illness\p{L}*|болел\p{L}*|болею|болеет|болен|больна|заболел\p{L}*|переболел\p{L}*|болезн\p{L}+)(?!\p{L})/u.test(q);
  const when = asksWhen(q);
  const times = /(?<!\p{L})(?:how many times|how often|сколько раз|как часто)(?!\p{L})/u.test(q);
  const anybody = /^(?:who (?:all )?(?:had|has|got|caught|was|is|broke)|кто (?:\p{L}+ )?(?:бол\p{L}+|заболел\p{L}*|переболел\p{L}*|(?:с)?ломал\p{L}*))(?!\p{L})/u.test(q);
  const whether = /^(?:(?:did|do|have|has|was|am|is|does) |(?:\p{L}+ ){0,3}(?:был[аои]? ли)|у (?:\p{L}+ ){1,2}был[аои]? )|^(?:я|\p{L}+) (?:болел\p{L}*|переболел\p{L}*)|^болел\p{L}* (?:ли )?/u.test(q);
  const broke = /(?<!\p{L})(?:br(?:oke|eak|oken)|fractur\p{L}*|(?:с)?ломал\p{L}*|перелом\p{L}*)(?!\p{L})/u.test(q);
  if (!anybody && !who) return null;
  // who had it: one line for each of them
  if (anybody) {
    if (!topic) return null;
    const facts = inTime(k, illsOf(k, topic, null, broke ? BROKE : null).filter((fact) => broke || topic.ill !== null || HURT.test(fact.piece.parts[fact.i].text)));
    const had = new Set<string>();
    const each = newest(facts).filter((fact) => { const owners = ownersAt(fact.piece, fact.i, fact.at, fact.at + fact.said.length, k.life, null).map((owner) => (owner.me ? 'me' : low(owner.by ? firstOf(owner.by) : owner.word ?? ''))); const fresh = owners.filter((one) => !had.has(one)); fresh.forEach((one) => had.add(one)); return owners.length === 0 || fresh.length > 0; });
    return each.length ? (already(k, each[0]) ? KEEP : told(k, each)) : topic.ill || broke ? onlyWords(k, /(?!)/u) : null;
  }
  if (!(diagnosed || when || times || whether) || (!topic && !diagnosed && !sick && !broke)) return null;
  if (broke) {
    const facts = inTime(k, factsOf(k, linesOn('broke broken fractur сломал перелом', k.life), BROKE, who)).filter(({ piece, i }) => !topic || topic.any.test(piece.parts[i].text));
    if (!facts.length) return k.then ? null : unsaid(k, factsOf(k, linesOn('broke broken fractur сломал перелом', k.life), BROKE, null), who);
    const apart = episodes(facts, 60);
    if (times) return told(k, apart.map(([first]) => first), countSaid(apart, russian));
    return already(k, facts[0]) ? KEEP : told(k, apart.map(([first]) => first));
  }
  if (topic) {
    // "my heart", "the thyroid": what is wrong with it says it, not the word alone
    const facts = inTime(k, illsOf(k, topic, who));
    if (!facts.length) return ofAnother(k, factsOf(k, linesOn(topic.starts, k.life), topic.ill ?? topic.any, null), who) ?? (!topic.ill || k.then || k.reply.kind !== 'answer' ? null : onlyWords(k, topic.ill.test(clean(k.reply.say)) ? /(?!)/u : topic.any));
    const apart = episodes(facts, topic.lasting ? 365 * 9 : 40);
    if (times) {
      // attacks are counted, and not how often the illness is talked about
      if (ATTACK.test(q)) {
        const its = episodes(facts.filter(({ piece, i }) => { const near = piece.parts.slice(Math.max(0, i - 1), i + 2).map(({ text }) => text).join('. '); return ATTACK.test(near) && !/(?<!\p{L})(?:chronic|trigger\p{L}*|after|since|between|хроническ\p{L}+|после|между|триггер\p{L}*)(?!\p{L})/iu.test(near); }), 40);
        return its.length ? told(k, its.map(([first]) => first), countSaid(its, russian)) : null;
      }
      // "I had it last winter too" tells once more of a time that was counted
      const then = episodes(facts.filter(({ piece, i }) => !/(?<!\p{L})(?:ago|last (?:year|winter|summer|spring|fall)|when i|remember|назад|прошл\p{L}+|раньше|когда|был[аои]?|помн\p{L}+|переболел\p{L}*)(?!\p{L})/iu.test(piece.parts[i].text)), 40);
      const its = then.length ? then : apart.slice(0, 1);
      return told(k, its.map(([first]) => first), countSaid(its, russian));
    }
    if (already(k, facts[0]) && (apart.length === 1 || k.reply.kind !== 'answer')) return KEEP;
    return told(k, apart.slice(-3).map(([first]) => first));
  }
  if (diagnosed) {
    const every = LASTING().map((one) => inTime(k, illsOf(k, one, who))[0]).filter((one): one is Fact => one !== undefined).sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1));
    const outright = every.filter(({ piece }) => DIAGNOSED.test(piece.text) || new RegExp(whole(DOCTOR).source, 'iu').test(piece.text));
    const some = outright.length ? outright : every;
    return some.length ? (already(k, some[0]) ? KEEP : told(k, some.slice(0, 3))) : null;
  }
  // "when was I sick": every illness there is, the newest first; an allergy or a bad back is none, and what lasts is no being sick of mine
  const all = TOPICS.filter(({ id, lasting }) => (who?.me ? /^(?:covid|flu|cold|chickenpox|strep|lungs|stomach flu)$/u.test(id) : id !== 'allergy' && (lasting || !/^(?:ears|teeth|knee|arm|leg|back|hip|shoulder|hand|skin|nerves|burnout)$/u.test(id)))).flatMap((one) => (one.ill ? episodes(inTime(k, illsOf(k, one, who)), one.lasting ? 365 * 9 : 40).map(([first]) => first) : []));
  const plain = episodes(inTime(k, factsOf(k, SICK_LINES(k.life), SICK, who)), 20).map(([first]) => first);
  const facts = episodes([...all, ...plain].sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1)), 10).map((group) => group[0]);
  if (!facts.length) return ofAnother(k, factsOf(k, SICK_LINES(k.life), SICK, null), who);
  return told(k, newest(facts).slice(0, 3));
}
/** Being ill with no name of it: "I was so sick", «болею». */
const SICK = whole(String.raw`(?:i'm|im|i am|i was|been|got|is|was|are|feel|feeling|home|super|really|so) (?:super |really |so )?sick(?! (?:of|day|joke|beat))|(?:a|had a|have a|got a) fever|threw up|throwing up|(?:за)?болел[аи]?(?! (?:за|о|об|душ))|заболел[аи]?|болею|болеет|температур\p{L}*(?! (?:на|за|в|воздуха|воды|тела|только|была? [+-]?[012]?\d)(?!\p{L}))(?: 3[789](?:[.,]\d)?)?|тошнит|вырвало|рвало`);
const SICK_LINES = (life: LeadLife): Entry[] => linesOn('sick ill fever throw threw temperat болел болею заболе температ тошн рвал вырвал', life).filter(({ kind }) => kind !== 'comment');
const ATTACK = whole(String.raw`attacks?|flare\p{L}*|episodes?|приступ\p{L}*|обострени\p{L}+`);
const countSaid = (apart: Fact[][], russian: boolean): string => {
  const n = apart.length;
  return russian ? `Здесь есть ${n} ${ru.plural(n, 'такой случай', 'таких случая', 'таких случаев')}.` : n === 1 ? 'Once, by what is written here.' : n === 2 ? 'Twice, by what is written here.' : `${n} times, by what is written here.`;
};

const SICKNESS = (): RegExp => new RegExp([...TOPICS.flatMap(({ ill }) => (ill ? [ill.source] : [])), HURT.source, whole(String.raw`sick|ill|disease|бол(?:ел[аи]?|еет|ею|ен|ьна|езн\p{L}+)|заболел\p{L}*`).source].join('|'), 'iu');
/** "What did Ray have", "what's wrong with my knee", «что у меня со здоровьем», «чем болеет папа». */
function ofTrouble(k: K): FromLines | null {
  const { q } = k;
  const all = /(?<!\p{L})(?:what (?:did|does) (?:\p{L}+ ){1,3}(?:have|die (?:of|from))|what(?:'s| is| was|s)? (?:\p{L}+ )?wrong with|what (?:illness|disease|condition)s?|(?:что|как) (?:у|с|со) (?:\p{L}+ ){1,3}(?:со здоровьем|болит|болело)|(?:что|чего) (?:у|с|со) (?:\p{L}+ ){1,2}с[о]? \p{L}+$|чем (?:\p{L}+ )?(?:болел\p{L}*|болеет|болею|больна|болен)|какая (?:\p{L}+ )?болезнь|какой (?:\p{L}+ )?диагноз|какие (?:\p{L}+ )?(?:болезни|диагнозы|аллергии)|что (?:случилось|было|не так) (?:с|со|у) (?:\p{L}+ )?\p{L}+|от чего (?:у )?|из за чего|почему .*(?:болел\p{L}*|болит|кров\p{L}+)|why (?:did|does|was|is) .*(?:hurt|bleed|blood|sick|limp)|how did (?:\p{L}+ ){1,2}(?:hurt|break|broke|injure))/u.test(q);
  if (!all) return null;
  const who = whomAsked(k);
  if (!who) return null;
  const topic = topicIn(q);
  if (!topic && !/(?<!\p{L})(?:have|die|wrong|illness|disease|condition|здоровь\p{L}+|бол\p{L}+|диагноз\p{L}*|аллергии)(?!\p{L})/u.test(q)) return null;
  const facts = topic
    ? illsOf(k, topic, who).concat(illsOf(k, { ...topic, ill: null }, who)).sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1))
    : LASTING().flatMap((one) => illsOf(k, one, who).slice(-1)).sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1));
  const some = inTime(k, facts);
  const child = /(?<!\p{L})(?:в детстве|маленьк\p{L}+|as a (?:kid|child)|when i was (?:little|a kid|a child|young|small))(?!\p{L})/u;
  if (child.test(q) && !topic) return onlyWords(k, child);
  if (!some.length) return k.then ? null : (topic ? ofAnother(k, factsOf(k, linesOn(topic.starts, k.life), topic.any, null), who) : null) ?? onlyWords(k, topic ? topic.any : SICKNESS());
  if (topic) {
    // why it hurts stands beside it: the message after the first one that tells it, and what it was found to be
    const first = some[0];
    const cause = causeOf(k, first, who, topic);
    // why it was so is not told by a line that only has it
    if (!cause && /(?<!\p{L})(?:why|почему|отчего|от чего|из за чего)(?!\p{L})/u.test(q) && !(topic.ill?.test(first.said) && !topic.ill.test(q) && hasIt(first.piece.parts[first.i].text, first.at, first.at + first.said.length))) return onlyWords(k, CAUSE);
    const its = cause ? [first, cause] : [first];
    return its.every((fact) => already(k, fact)) ? KEEP : told(k, its);
  }
  return some.some((fact) => already(k, fact)) && some.length === 1 ? KEEP : told(k, onceEach(newest(some)).slice(0, 3));
}
const CAUSE = whole(String.raw`because|cause|from|fell|falling|tripped|slipped|stress|потому|из-за|упал\p{L}*|поскользнул\p{L}*|нервы|оказал\p{L}+`);
/** What it came from: a sentence of the same talk that gives a reason, else what the next messages about it say or ask. */
function causeOf(k: K, first: Fact, who: Whom, topic: Topic): Fact | null {
  const { after } = around(first.entry, k.life.found, 0, 3);
  for (const entry of [first.entry, ...after]) for (const piece of piecesOf(entry)) for (const [i, part] of piece.parts.entries()) if (!part.asks && !(entry === first.entry && piece === first.piece && i === first.i) && CAUSE.test(part.text)) return { entry, piece, i, at: 0, said: '' };
  const named_ = illsOf(k, topic, who).find(({ entry }) => entry !== first.entry && Math.abs(between(first.entry.day, entry.day)) < 15);
  if (named_) return named_;
  const next = /почему|чего|why|how/u.test(k.q) ? after.find(({ day }) => day === first.entry.day) : undefined;
  const piece = next && piecesOf(next)[0];
  return next && piece ? { entry: next, piece, i: 0, at: 0, said: '' } : null;
}

const NUMBER = String.raw`(?:\d+(?:[.,]\d)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half a|пол|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать)`;
const SPAN = String.raw`(?:days?|weeks?|months?|years?|дн\p{L}+|недел\p{L}+|месяц\p{L}*|год\p{L}{0,2}|лет)`;
/** What is put into somebody or lasts, and is counted: how the question has it, how its lines begin. */
const COUNTED: [asked: string, starts: string][] = [['implants?|имплант\\p{L}*', 'implant имплант'], ['crowns?|корон(?:ок|ки)', 'crown коронк коронок'], ['fillings?|пломб\\p{L}*', 'filling пломб'], ['stitches|шв(?:ов|ы|а)', 'stitch швов швы шва'], ['screws|pins?|спиц\\p{L}*|винт\\p{L}*', 'screw спиц винт']];
const COURSES: [asked: string, starts: string][] = [['(?:psycho)?therapy|(?:психо)?терапи\\p{L}*', 'therap терапи психотерапи'], ['treatment|лечени\\p{L}+', 'treatment лечени'], ['chemo\\p{L}*|хими\\p{L}+', 'chemo хими'], ['depression|депресси\\p{L}+', 'depress депресс'], ['braces|брекет\\p{L}*', 'brace брекет'], ['rehab|physical therapy|реабилитаци\\p{L}+', 'rehab реабилит']];
/** "How did I get my scar", "how many implants do I have", «сколько лет я ходила на терапию»: told once, in words of its own. */
function ofBody(k: K): FromLines | null {
  const { q, life } = k;
  const who = whomAsked(k);
  if (!who) return null;
  if (/(?<!\p{L})(?:scars?|шрам\p{L}*)(?!\p{L})/u.test(q) && /(?<!\p{L})(?:how|where|why|откуда|как|почему|отчего)(?!\p{L})/u.test(q)) {
    const topic = topicIn(q);
    const got = whole(String.raw`got (?:it|mine|this|that|the scar|my scar)|(?:it's|its|is) from|from when|fell|cut|burn(?:ed|t)|получил[аи]?|остал\p{L}+|упал[аи]?|порезал\p{L}*|обож\p{L}+|распорол\p{L}*`);
    const facts = factsOf(k, linesOn('scar шрам', life), whole('scars?|шрам\\p{L}*'), null, true).filter(({ entry, piece }) => entry.kind !== 'comment' && entry.day <= life.today)
      .map((fact) => ({ ...fact, i: fact.piece.parts.findIndex(({ text, asks }) => !asks && got.test(text)), here: true as const })).filter((fact) => fact.i >= 0 && ownersAt(fact.piece, fact.i, 0, 0, life, who).some((owner) => isThem(k, who, owner)));
    const there = topic ? facts.filter(({ piece }) => topic.any.test(piece.text)) : [];
    const its = there.length ? there : facts;
    return its.length ? told(k, its.slice(0, 1)) : null;
  }
  const counted = /(?<!\p{L})(?:how many|сколько)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:cost|costs|times|во сколько|встал\p{L}*|обошл\p{L}*|стоил\p{L}*|стоит|раз|лет|дней)(?!\p{L})/u.test(q) ? COUNTED.find(([asked]) => whole(asked).test(q)) : undefined;
  if (counted) {
    const [asked, starts] = counted;
    const all = whole(String.raw`${NUMBER} (?:штук\p{L}*|в сумме)|(?:всего|теперь(?: у меня| их)?|total(?: of)?|now have|altogether|in all) ${NUMBER}|${NUMBER} (?:total|in total|now|altogether|всего)`);
    const last = inTime(k, factsOf(k, linesOn(starts, life), whole(asked), who)).flatMap((fact): Fact[] => { const i = fact.piece.parts.findIndex(({ text, asks }) => !asks && all.test(text)); return i >= 0 ? [{ ...fact, i }] : []; }).at(-1);
    return last ? (already(k, last) ? KEEP : told(k, [last])) : null;
  }
  const course = /(?<!\p{L})(?:how (?:long|many (?:years|months|weeks))|сколько (?:лет|месяцев|недель|времени|я \p{L}+|\p{L}+ (?:длил|продолжал)\p{L}*)|как долго)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:ago|until|назад|осталось)(?!\p{L})/u.test(q) ? COURSES.find(([asked]) => whole(asked).test(q)) : undefined;
  if (!course) return null;
  const [asked, starts] = course;
  const long = whole(String.raw`${NUMBER} ${SPAN} (?:of |in |into |on |в |на )?(?:\p{L}+ )?(?:${asked})|(?:${asked}) (?:\p{L}+ )?(?:for |lasted |took |длил\p{L}+ |заняла |уже )(?:\p{L}+ )?${NUMBER} ${SPAN}|(?:\d+-?|двух|трех|четырех|пяти|шести|семи|восьми|девяти|десяти)(?:летн|месячн|недельн)\p{L}+ (?:\p{L}+ )?(?:${asked})`);
  const last = inTime(k, factsOf(k, linesOn(starts, life), long, who)).at(-1);
  return last ? (already(k, last) ? KEEP : told(k, [last])) : null;
}

/** Medicines by what they are for: the names on the boxes, in both languages. */
const MEDICINES: [topics: string, words: RegExp][] = String.raw`
thyroid | levothyroxin\p{L}*|synthroid|euthyrox|эутирокс\p{L}*|(?:л|l)-?тироксин\p{L}*|тироксин\p{L}*|левотироксин\p{L}*
diabetes | metformin|insulin|ozempic|mounjaro|jardiance|glipizide|метформин\p{L}*|инсулин\p{L}*|глюкофаж\p{L}*|оземпик\p{L}*
migraine | sumatriptan|rizatriptan|imitrex|excedrin|topiramate|суматриптан\p{L}*|ризатриптан\p{L}*|амигренин\p{L}*|топирамат\p{L}*
migraine back knee wrist arm leg hip shoulder teeth arthritis flu cold | ibuprofen|advil|motrin|tylenol|acetaminophen|paracetamol|aleve|naproxen|aspirin|oxycodone|percocet|tramadol|ибупрофен\p{L}*|нурофен\p{L}*|парацетамол\p{L}*|анальгин\p{L}*|кетанов\p{L}*|кеторол\p{L}*|нимесил\p{L}*|аспирин\p{L}*|но-?шп\p{L}+|цитрамон\p{L}*|пенталгин\p{L}*
depression anxiety | prozac|fluoxetine|zoloft|sertraline|lexapro|escitalopram|celexa|citalopram|paxil|paroxetine|wellbutrin|bupropion|effexor|venlafaxine|cymbalta|duloxetine|trazodone|mirtazapine|флуоксетин\p{L}*|прозак\p{L}*|сертралин\p{L}*|золофт\p{L}*|эсциталопрам\p{L}*|ципралекс\p{L}*|циталопрам\p{L}*|пароксетин\p{L}*|паксил\p{L}*|бупропион\p{L}*|велбутрин\p{L}*|венлафаксин\p{L}*|велаксин\p{L}*|дулоксетин\p{L}*|симбалт\p{L}+|миртазапин\p{L}*|тразодон\p{L}*|амитриптилин\p{L}*|феварин\p{L}*
anxiety | xanax|alprazolam|ativan|lorazepam|klonopin|clonazepam|buspirone|hydroxyzine|propranolol|феназепам\p{L}*|атаракс\p{L}*|алпразолам\p{L}*|клоназепам\p{L}*|грандаксин\p{L}*
bipolar | lithium|lamotrigine|lamictal|quetiapine|seroquel|abilify|aripiprazole|olanzapine|risperidone|литий|лития|ламотриджин\p{L}*|ламиктал\p{L}*|сероквел\p{L}*|кветиапин\p{L}*|арипипразол\p{L}*|абилифай|оланзапин\p{L}*|рисперидон\p{L}*
adhd | adderall|ritalin|concerta|vyvanse|strattera|риталин\p{L}*|страттер\p{L}+
pressure heart cholesterol stroke | lisinopril|losartan|amlodipine|metoprolol|atorvastatin|lipitor|statins?|plavix|warfarin|eliquis|лизиноприл\p{L}*|лозартан\p{L}*|амлодипин\p{L}*|бисопролол\p{L}*|конкор\p{L}*|аторвастатин\p{L}*|статин\p{L}*|кардиомагнил\p{L}*|клопидогрел\p{L}*|эналаприл\p{L}*
allergy | zyrtec|claritin|allegra|benadryl|cetirizine|loratadine|зиртек\p{L}*|цетрин\p{L}*|лоратадин\p{L}*|кларитин\p{L}*|супрастин\p{L}*|эриус\p{L}*
strep lungs bladder ears | amoxicillin|azithromycin|z-?pack|амоксиклав\p{L}*|амоксициллин\p{L}*|азитромицин\p{L}*|сумамед\p{L}*
stomach pancreas | omeprazole|pantoprazole|омепразол\p{L}*|креон\p{L}*|мезим\p{L}*|панкреатин\p{L}*
lungs allergy | inhaler|albuterol|ингалятор\p{L}*|сальбутамол\p{L}*|беродуал\p{L}*
sleep | melatonin|ambien|zolpidem|мелатонин\p{L}*|донормил\p{L}*`.trim().split('\n').map((row) => { const [topics, words] = row.split(' | '); return [topics, whole(words)]; });
/** What a name on that list begins with, for the index. */
const MEDICINE_STARTS = MEDICINES.map(([, { source }]) => (source.slice(source.indexOf(')(?:') + 4).match(/(?<=^|\|)\p{L}{4,}/gu) ?? []).map((word) => word.slice(0, 7)).join(' ')).join(' ');
/** What isn't called by its name: "pills every day", «капли и диета», "a brace until June". */
const REMEDY = whole(String.raw`pills?|meds|medication|medicine|tablets?|injections?|(?:eye|ear) drops|ointment|brace|physical therapy|chemo|antibiotics?|антибиотик\p{L}*|таблетк\p{L}*|таблеток|лекарств\p{L}*|укол\p{L}*|капельниц\p{L}*|капл(?:и|ями)|маз(?:ь|и|ью)|паст(?:а|у|ой)|бандаж\p{L}*|хими(?:я|ю|и)`);
const DOSE = /(?<![\d.,])\d+(?:[.,]\d+)? ?(?:mg|mcg|ug|ml|units?|мг|мкг|мл|ед)(?!\p{L})|(?<!\p{L})(?:once|twice|three times|\d ?x|(?:one|two|half) (?:pill|tablet)s?|(?:один|два|три|\d) раз\p{L}*) (?:(?:a|per|each|every|в|на) )?(?:day|daily|morning|night|день|утр\p{L}*|ночь)|(?<=\p{L}{6} )\d+(?:[.,]\d+)?(?! ?(?:%|\$|days?|weeks?|months?|years?|дн\p{L}+|лет|год\p{L}*|раз))/iu;
/** Somebody takes it: bought, asked about or explained, it is nobody's. */
const TAKES = whole(String.raw`every (?:day|morning|night)|wear|каждый день|take|taking|takes|took|taken|on|back on|off|started|starting|start|stopped|quit|prescribed|prescribing|gave me|give me|gives? (?:him|her)|put (?:me|him|her)|helps?|helped|helping|works?|worked|working|switched|dose|under|after|пью|пьет|пьем|пил[аи]?|пить|выпил[аи]?|выпью|приня\p{L}+|принима\p{L}+|начал[аи]?|начинаю|бросил[аи]?|перестал[аи]?|прописал\p{L}*|назначил\p{L}*|выписал\p{L}*|помога\p{L}+|помог(?:ла|ло|ли)?|колю|колет|вколол\p{L}*|уколол\p{L}*|сижу на|посадил\p{L}*|под|после|наел\p{L}+|съел\p{L}*|закинул\p{L}*|доз\p{L}*`);
const NOT_TAKEN = whole(String.raw`buy|bought|ordered|order|pharmacy sells|written|costs?|\d+ ?(?:шт|pcs)|купил\p{L}*|купи(?:ть)?|глянь|посмотри|пакет\p{L}*|упаков\p{L}*|packs?|boxes|заказал\p{L}*|написано|действующ\p{L}+|стоит|цен\p{L}+`);
/** "What pills do I take", "how much insulin does Dad take", "what helps my migraines", «чем лечили кошку», «что я пью от давления». */
function ofMedicine(k: K): FromLines | null {
  const { q, life } = k;
  const dose = /(?<!\p{L})(?:dose|dosage|how (?:much|many mg)|доз\p{L}+|сколько (?:мг|миллиграмм|\p{L}+ин\p{L}*))(?!\p{L})/u.test(q);
  const byName = MEDICINES.find(([, words]) => words.test(q));
  const asked = /(?<!\p{L})(?:pills?|meds?|medications?|medicines?|antidepressants?|antibiotics?|dose|dosage|prescri\p{L}+|таблет\p{L}+|лекарств\p{L}*|препарат\p{L}*|антидепрессант\p{L}*|антибиотик\p{L}*|доз\p{L}+)(?!\p{L})/u.test(q) || byName !== undefined;
  const treated = /(?<!\p{L})(?:what helps|what helped|what (?:am i|is \p{L}+|was \p{L}+|did (?:i|they|he|she|the \p{L}+)) (?:\p{L}+ )?(?:taking|take|on for|treated with|treat\p{L}* \p{L}+ with)|how (?:was|did they|did we) .*treat\p{L}*|(?:чем|как) (?:\p{L}+ ){0,2}леч\p{L}+|чем (?:\p{L}+ )?вылечил\p{L}*|что (?:\p{L}+ ){0,3}(?:пью от|пил\p{L}* от|принима\p{L}+|помога\p{L}+|помогл\p{L}+))(?!\p{L})/u.test(q);
  if (!asked && !treated) return null;
  if (/^(?:did|do|have|should|can|could|where|will|пил\p{L}* ли|где|можно|надо|нужно|стоит)(?!\p{L})/u.test(q) || /(?<!\p{L})(?:today|this morning|forget|forgot|refill|сегодня|забыл\p{L}*|купить|buy)(?!\p{L})/u.test(q)) return null;
  const topic = topicIn(q.replace(/антидепресс\p{L}*|antidepress\p{L}*/gu, ''));
  const pet = petAsked(k);
  if (treated && !asked && !topic && !pet) return null;
  const who = whomAsked(k) ?? (/(?<!\p{L})(?:helps?|dose)(?!\p{L})/u.test(q) ? MYSELF : null);
  if (!who) return null;
  const when = /(?<!\p{L})(?:when|since when|how long|когда|с какого|давно|как долго)(?!\p{L})/u.test(q);
  const classes = byName ? [byName] : /antidepress|антидепресс/u.test(q) ? MEDICINES.filter(([topics]) => /^depression/u.test(topics)) : /antibiot|антибиот/u.test(q) ? MEDICINES.filter(([topics]) => /^strep/u.test(topics)) : topic ? MEDICINES.filter(([topics]) => topics.split(' ').includes(topic.id)) : MEDICINES;
  const its = new RegExp(classes.map(([, { source }]) => source).join('|') || '(?!)', 'iu');
  const lines = linesOn(MEDICINE_STARTS, life);
  let facts = factsOf(k, lines, its, who).filter(({ piece, i }) => { const { text } = piece.parts[i]; return (TAKES.test(text.replace(its, ' ')) || DOSE.test(text) || piece.text.split(/\s+/u).length < 5) && !NOT_TAKEN.test(text); });
  // "are you on insulin now?" "yeah, before meals": my answer tells it
  if (who.me) for (const entry of lines) { const [theirs, mine] = piecesOf(entry); if (mine && theirs.by !== null && theirs.parts.some(({ asks, text }) => asks && its.test(text) && /(?<!\p{L})(?:you|u|тебе|ты|тебя)(?!\p{L})/iu.test(text)) && /^(?:yes|yea|yeah|yep|yup|да|ага|угу)(?!\p{L})/iu.test(mine.text)) facts.push({ entry, piece: mine, i: 0, at: 0, said: its.exec(theirs.text)?.[0] ?? '' }); }
  facts = inTime(k, facts).sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1));
  if (dose) {
    const last = facts.filter(({ entry }) => piecesOf(entry).some(({ text }) => DOSE.test(text))).at(-1);
    return last ? (already(k, last) ? KEEP : told(k, [last])) : null;
  }
  if (when) {
    const stop = /(?<!\p{L})(?:stop(?:ped)?|quit|off|бросил\p{L}*|перестал\p{L}*|закончил\p{L}*|слез\p{L}*)(?!\p{L})/u;
    const those = facts.filter(({ piece, i }) => stop.test(low(piece.parts[i].text)) === stop.test(q));
    const one = stop.test(q) ? those.at(-1) : those[0];
    return one ? (already(k, one) ? KEEP : told(k, [one])) : stop.test(q) && !k.then ? onlyWords(k, stop) : null;
  }
  // the newest line for each medicine, the newest medicine first
  const names = new Set<string>();
  // what helps against it is told together with it, or is made for nothing else
  if (treated && topic) facts = facts.filter((fact) => MEDICINES.some(([topics, words]) => topics === topic.id && words.test(fact.said)) || topic.any.test(fact.piece.text) || talkOf(k, fact, 2, 2).some(({ text }) => topic.any.test(text)));
  const each = newest(facts).filter(({ said }) => { const key = low(said).slice(0, 5); return !names.has(key) && names.add(key); });
  const past = k.then !== null || /(?<!\p{L})(?:did|was|were|used|пил\p{L}*|принимал\p{L}*|лечил\p{L}*)(?!\p{L})/u.test(q);
  const some = each.slice(0, past ? 3 : 2);
  if (some.length) return some.length === 1 && already(k, some[0]) ? KEEP : told(k, some);
  const tells = new RegExp([...MEDICINES.map(([, { source }]) => source), REMEDY.source].join('|'), 'iu');
  if (byName || (who.me && !topic)) return k.then ? null : onlyWords(k, byName ? its : tells);
  // no name of it: «капли и диета» said where the illness is told
  const last = inTime(k, factsOf(k, linesOn('pill medic tablet inject drops ointment brace therap chemo antibiot антибиот таблет лекарств укол капельн капл мазь мази паст бандаж хими =meds', life), REMEDY, who))
    .filter((fact) => !NOT_TAKEN.test(fact.piece.parts[fact.i].text) && ((topic ? topic.any.test(fact.piece.text) : TOPICS.some(({ ill }) => ill?.test(fact.piece.text))) || (TAKES.test(fact.piece.parts[fact.i].text) && (!topic || talkOf(k, fact).some(({ text }) => topic.any.test(text)))))).at(-1);
  return last ? (already(k, last) ? KEEP : told(k, [last])) : k.then ? null : onlyWords(k, tells);
}
/** What was said around a line in the same talk. */
const talkOf = (k: K, fact: Fact, before = 3, after = 4): Piece[] => { const near = around(fact.entry, k.life.found, before, after); return [...near.before, fact.entry, ...near.after].flatMap(piecesOf); };

const DOCTOR = String.raw`(?:dr|doctors?|doc|specialist|surgeon|nurse|cardiologist|dentist|neurologist|therapist|dermatologist|pediatrician|vet|врач\p{L}*|доктор\p{L}*|хирург\p{L}*|терапевт\p{L}*|ортопед\p{L}*|педиатр\p{L}*|дантист\p{L}*|психиатр\p{L}*|лор(?:а|у|ом)?|окулист\p{L}*|стоматолог\p{L}*|ветеринар\p{L}*|(?:карди|невр|эндокрин|дермат|гинек|онк|ур|псих|офтальм|гастроэнтер|аллерг)олог(?:а|у|ом|и|ов|ам)?)`;
const DOCTOR_SAID = whole(String.raw`${DOCTOR}\.?(?: \p{L}+)? (?:says?|said|told|thinks?|wants?|gave|put (?:me|him|her)|prescribed|сказал\p{L}*|говорит|велел\p{L}*|прописал\p{L}*|назначил\p{L}*|довол\p{L}+|посоветовал\p{L}*|разрешил\p{L}*|запретил\p{L}*|считает)|(?:сказал\p{L}*|прописал\p{L}*|назначил\p{L}*|велел\p{L}*) ${DOCTOR}`);
const AT_DOCTOR = whole(String.raw`(?:went to|saw|back from|been to|seen|был[аи]? у|(?:с)?ходил[аи]? к|съездил[аи]? к|(?:вернул\p{L}+|приехал[аи]?|приш(?:ла|ли|ел)|иду|еду) от|посетил[аи]?) (?:the |my |a )?(?:\p{L}+ )?${DOCTOR}`);
const DOCTOR_STARTS = '=dr =vet =doc doctor specialis surgeon nurse cardiolog dentist neurolog therapist dermatolog pediatric врач доктор хирург терапевт ортопед педиатр дантист психиатр =лор =лора =лору окулист стоматолог ветеринар кардиолог невролог эндокринолог дерматолог гинеколог онколог уролог психолог офтальмолог гастроэнтеролог аллерголог';
/** "What did the doctor say about my shoulder", «что сказал кардиолог про дедушку». */
function ofDoctor(k: K): FromLines | null {
  const { q, life } = k;
  if (!/^(?:what|whats|что)(?!\p{L})/u.test(q) || !new RegExp(`(?<!\\p{L})${DOCTOR}(?!\\p{L})`, 'u').test(q) || !/(?<!\p{L})(?:say|says|said|tell|told|think|сказал\p{L}*|говорит|говорил\p{L}*|велел\p{L}*|посоветовал\p{L}*|прописал\p{L}*|назначил\p{L}*)(?!\p{L})/u.test(q)) return null;
  const vet = /(?<!\p{L})(?:vet|ветеринар\p{L}*)(?!\p{L})/u.test(q);
  const pet = petAsked(k) ?? (vet ? thePet(k) : null);
  const who = pet ?? whomAsked(k) ?? MYSELF;
  const topic = topicIn(q);
  const about = (fact: Fact): boolean => !topic || topic.any.test(fact.piece.text) || talkOf(k, fact, 4, 2).some(({ text }) => topic.any.test(text));
  const lines = linesOn(DOCTOR_STARTS, life).filter(({ kind }) => kind !== 'comment');
  // "saw dr moss. she says it's the tendon", «была у врача. мигрень, прописали капли»
  const after = factsOf(k, lines, AT_DOCTOR, who).filter(({ piece, i, at, said: word }) => piece.parts.length > i + 1 || piece.parts[i].text.length > at + word.length + 12);
  const said = [...factsOf(k, lines, DOCTOR_SAID, null), ...after].sort((a, b) => (a.entry.day < b.entry.day ? -1 : a.entry.day > b.entry.day ? 1 : 0)).filter((fact) => saidOfThem(k, fact, who) && (vet || !VET.test(fact.said)));
  const last = inTime(k, onceEach(said.filter(about))).at(-1);
  return last ? (already(k, last) ? KEEP : told(k, [last])) : null;
}
/** What a doctor said is of the one named beside it, else of the one the talk is about, else of the one who tells it. */
function saidOfThem(k: K, fact: Fact, who: Whom): boolean {
  const { piece, i, at, said } = fact;
  // in a page of a diary only the sentences beside it are about the same
  const near = piece.parts.length > 4 ? piece.parts.slice(Math.max(0, i - 1), i + 1).map(({ text }) => text).join('. ') : piece.text;
  const tokens = tokensOf(near, k.life, who).filter((one) => one.kind === 'one' && !calls(piece, near, one));
  if (tokens.length) return tokens.some(({ word }) => isThem(k, who, { word, speaker: piece.by }));
  const rest = piece.parts[i].text.slice(at + said.length);
  if (/^[^\p{L}]*(?:(?:that|что|чтобы) )?(?:i|my|я|мне|у меня|мой|моя|мои)(?!\p{L})/iu.test(rest)) return isThem(k, who, piece.by === null ? { me: true, speaker: null } : { by: piece.by, speaker: piece.by });
  if (/(?<!\p{L})(?:he|she|his|her|him|он|она|его|ее|ему|ей|\p{L}{2,}(?:ает|яет|ует|еет|ется|ится))(?!\p{L})/iu.test(rest)) return spokenOf(piece, k.life, who).some((owner) => isThem(k, who, owner));
  return isThem(k, who, piece.by === null ? { me: true, speaker: null } : { by: piece.by, speaker: piece.by });
}

const TO_HOSPITAL = whole(String.raw`(?:at|in|to) st\.? \p{L}+'?s|(?:at|in|to|into) (?:the )?(?:hospital|er|icu|emergency room)|hospitali[sz]ed|ambulance|admitted(?! to (?:me|him|her|college|school))|в (?:больниц\p{L}+|реанимаци\p{L}+|стационар\p{L}*)|на скорой|скор(?:ая|ую) (?:за|у|при)\p{L}+|госпитализ\p{L}+`);
const FROM_HOSPITAL = whole(String.raw`discharged|released from|(?:out of|left|leaving|home from|back from) the hospital|(?:let|sent|sending|letting) (?:me|him|her|them|us) (?:go )?(?:home|out)|(?:is|i'm|im|he's|she's|hes|shes|got|finally|back|coming|came|went) home|(?<!(?:очки|рецепт\p{L}*|таблет\p{L}*|лекарств\p{L}*|антибиот\p{L}*|направлени\p{L}+|справк\p{L}+|мазь|капли) (?:(?:мне|ему|ей|нам) )?)выпис(?:али|ывают|ан|ана|алась|ался)(?! (?:\p{L}+ )?(?:средств\p{L}*|крем\p{L}*|мазь|капли|витамин\p{L}*|гормон\p{L}*|направлени\p{L}+|препарат\p{L}*|очки|рецепт\p{L}*|таблет\p{L}*|лекарств\p{L}*|антибиот\p{L}*|счет|чек|штраф|пропуск|справк\p{L}+))|(?:уже|снова|наконец|опять|теперь) дома|едем? домой|еду домой`);
const STAY_TOLD = whole(String.raw`(?:\d+|a|two|three|four|five|six|seven|ten) (?:days?|nights?|weeks?|months?) in (?:the |a )?(?:hospital|icu)|(?:пролежал\p{L}*|лежал\p{L}*|провел\p{L}*) в больнице (?:\p{L}+ )?(?:\d+ (?:дн\p{L}+|недел\p{L}+)|неделю|две недели|три недели|месяц)|(?:\d+|две|три|четыре|пять) (?:дн\p{L}+|день|недел\p{L}+|сут\p{L}+|месяц\p{L}*) в (?:больниц\p{L}+|реанимаци\p{L}+)`);
const IN_HOSPITAL = whole(String.raw`hospital\p{L}*|discharged|ambulance|icu|больниц\p{L}*|стационар\p{L}*|выписал\p{L}*|реанимаци\p{L}*`);
/** "How many days was Dad in the hospital", «когда маму выписали», "which hospital was Leo in". */
function ofHospital(k: K): FromLines | null {
  const { q, russian, life } = k;
  if (!/(?<!\p{L})(?:hospital|er|icu|discharged|больниц\p{L}*|выписал\p{L}*|реанимаци\p{L}+|скор(?:ой|ая|ую)|госпитал\p{L}*)(?!\p{L})/u.test(q) || /(?<!\p{L})(?:work\p{L}*|job|start|born|работа\p{L}*)(?!\p{L})/u.test(q)) return null;
  const who = whomAsked(k);
  if (!who) return null;
  const long = /(?<!\p{L})(?:how (?:long|many (?:days|weeks|nights))|сколько (?:дней|времени|недель|суток|\p{L}+ (?:лежал|пролежал|был|провел)\p{L}*)|как долго|долго)(?!\p{L})/u.test(q);
  const out = /(?<!\p{L})(?:out of|leave|left|discharged|released|come home|came home|get home|выписал\p{L}*|вышел|вышла|вернул\p{L}*)(?!\p{L})/u.test(q);
  const which = /(?<!\p{L})(?:which|what) hospital|как\p{L}+ (?:\p{L}+ )?больниц|где (?:\p{L}+ ){0,2}лежал/u.test(q);
  const when = asksWhen(q);
  if (!long && !out && !which && !when) return null;
  const lines = linesOn('=st hospital ambulanc admitt emergen discharg releas home =er =icu больниц скорой скорая скорую реанимац стационар госпитал выпис дома домой пролежа', life).filter(({ kind }) => kind !== 'comment');
  if (long) { const said = inTime(k, factsOf(k, lines, STAY_TOLD, who)); if (said.length) return told(k, [said[said.length - 1]]); }
  const topic = topicIn(q);
  const ins = inTime(k, factsOf(k, lines, TO_HOSPITAL, who)).filter((fact) => !(who.me && anotherIn(fact.piece.parts[fact.i].text))).filter((fact) => !topic || topic.any.test(fact.piece.text) || talkOf(k, fact).some(({ text }) => topic.any.test(text)));
  // «еду домой» after a walk is no discharge: the talk has to be about the hospital
  const outs = factsOf(k, lines, FROM_HOSPITAL, who).filter((fact) => !/^(?:едем?|еду) домой$/iu.test(fact.said) || talkOf(k, fact, 2, 2).some(({ text }) => IN_HOSPITAL.test(text)));
  // home from the hospital, and not home from the shop two months later
  const surely = ({ said, entry }: Fact, from: string) => /hospital|discharged|released|выпис/iu.test(said) || between(from, entry.day) < 15;
  const stays = ins.map((from) => ({ from, to: outs.find((to) => to.entry.day >= from.entry.day && to.entry !== from.entry && between(from.entry.day, to.entry.day) < 100 && surely(to, from.entry.day)) })).filter(({ from }, i, all) => i === 0 || between(all[i - 1].from.entry.day, from.entry.day) > 40);
  const known = stays.filter(({ to }) => to !== undefined);
  if (!ins.length && !outs.length && !k.then) return (out ? unsaid(k, factsOf(k, lines, FROM_HOSPITAL, null), who) : null) ?? ofAnother(k, factsOf(k, lines, TO_HOSPITAL, null), who) ?? onlyWords(k, who.me ? IN_HOSPITAL : /(?!)/u);
  if (long) {
    // two stays and no word which one is asked about
    if (known.length !== 1 && !k.then && !topic) return null;
    const last = known.at(-1);
    if (!last?.to) return null;
    const n = between(last.from.entry.day, last.to.entry.day);
    return told(k, [last.from, last.to], n === 0 ? (russian ? 'В тот же день.' : 'The same day.') : `${daysSaid(n, russian)}.`);
  }
  if (out) { const last = [...known.flatMap(({ to }) => (to ? [to] : [])), ...outs].filter(({ said, entry }) => /hospital|discharged|released|выпис/iu.test(said) && (!k.then || k.then(entry.day))).sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1)).at(-1) ?? known.at(-1)?.to; return last ? (already(k, last) ? KEEP : told(k, [last])) : null; }
  const last = stays.at(-1);
  if (!last) return null;
  if (which) {
    const place = new RegExp(whole(String.raw`(?:[Оо]бластн|[Гг]ородск|[Рр]айонн|[Вв]оенн|[Кк]раев|[Рр]еспубликанск|[Цц]ентральн|[Дд]етск|[Ии]нфекционн)\p{L}+(?: \p{L}+)?|(?:\d+-?\p{L}{0,2}|\p{L}{4,}(?:ая|ой|ую)) больниц\p{L}+|St\.? \p{Lu}\p{L}+(?:'s)?|\p{Lu}\p{L}+ (?:Hospital|Medical Center|Clinic|General)`).source, 'u');
    const near = [...new Set([last.from.entry, ...around(last.from.entry, life.found, 1, 5).after])];
    for (const entry of near) for (const piece of piecesOf(entry)) { const i = piece.parts.findIndex(({ text, asks }) => !asks && place.test(text)); if (i >= 0) return told(k, [{ entry, piece, i, at: 0, said: '' }]); }
    return null;
  }
  return already(k, last.from) ? KEEP : told(k, stays.map(({ from }) => from).slice(-3));
}

const SURGERY = whole(String.raw`surger(?:y|ies)|operated|had (?:an|the) operation|stents?|transplant|spayed|neutered|scoped|(?:pulled|removed) (?:my|his|her|a|the) (?:\p{L}+ )?(?:tooth|teeth|tonsils|appendix|gallbladder)|операци\p{L}+|прооперировал\p{L}*|оперировал\p{L}*|оперируют|стент\p{L}*|шунтировани\p{L}+|стерилиз\p{L}+|кастр\p{L}+|(?:вырезал\p{L}*|удалил\p{L}*) (?:\p{L}+ )?(?:зуб\p{L}*|аппендицит|желчн\p{L}+|миндалин\p{L}*|катаракт\p{L}*)`);
/** "When was my shoulder surgery", «когда бабушке делали операцию на глаз», "who did my knee surgery". */
function ofSurgery(k: K): FromLines | null {
  const { q } = k;
  if (!new RegExp(SURGERY.source, 'iu').test(q) || !(asksWhen(q) || /(?<!\p{L})(?:who (?:did|operated)|кто (?:делал|оперировал))(?!\p{L})/u.test(q)) || /(?<!\p{L})(?:next|will|будет)(?!\p{L})/u.test(q)) return null;
  const who = whomAsked(k);
  if (!who) return null;
  const topic = topicIn(q.replace(/операци\p{L}*|surgery/gu, ''));
  const stent = /стент|stent/u.test(q);
  const said = stent ? whole(String.raw`stents?|стент\p{L}*`) : /стерилиз|spay|neuter|кастр/u.test(q) ? whole(String.raw`spayed|neutered|стерилиз\p{L}+|кастр\p{L}+`) : SURGERY;
  const lines = linesOn('surger operat stent transplant spayed neuter scoped операц проопер оперир стент шунт стерилиз кастр вырезал удалил', k.life).filter(({ kind }) => kind !== 'comment');
  // "the stent is in" says no name when the news before it had one
  const facts = inTime(k, stent ? factsOf(k, lines, said, null).filter((fact) => tokensOf(fact.piece.text, k.life, who).some(({ word, kind }) => kind === 'one' && isThem(k, who, { word, speaker: fact.piece.by })) || spokenOf(fact.piece, k.life, who).some((owner) => isThem(k, who, owner))) : factsOf(k, lines, said, who))
    .filter((fact) => !topic || topic.any.test(fact.piece.text) || talkOf(k, fact, 1, 1).some(({ text }) => topic.any.test(text)))
    // "such surgery takes an hour", "saving up for the surgery": mine is told with me in it, or with what was operated on
    .filter(({ entry, piece, i }) => { const { text } = piece.parts[i]; return !who.me || entry.kind === 'calendar' || (!/(?<!\p{L})(?:money|cost\p{L}*|деньг\p{L}+|стоит|стоимост\p{L}+)(?!\p{L})/iu.test(text) && (tokensOf(text, k.life, who).some(({ kind }) => kind === 'me') || topicIn(low(text)) !== null)); });
  if (!facts.length) return ofAnother(k, factsOf(k, lines, said, null), who);
  const apart = episodes(facts, 25);
  if (already(k, (apart.at(-1) as Fact[]).at(-1) as Fact)) return KEEP;
  if (apart.length > 1 && !topic && !stent) return told(k, apart.slice(-3).map((group) => group.at(-1) as Fact));
  return told(k, [(apart.at(-1) as Fact[]).at(-1) as Fact]);
}

/** What is measured, with its number: "my a1c", «давление», "how much did I weigh". */
const MEASURES: [asked: RegExp, starts: string, said: RegExp][] = [
  [/(?<!\p{L})a1c(?!\p{L})/u, 'a1c', whole(String.raw`a1c`)],
  [/(?<!\p{L})(?:blood pressure|давлени\p{L}+)(?!\p{L})/u, 'pressur давлен', whole(String.raw`\d{2,3} ?(?:\/|на|over) ?\d{2,3}`)],
  [/(?<!\p{L})(?:cholesterol|холестерин\p{L}*)(?!\p{L})/u, 'cholester холестер', whole(String.raw`(?:cholesterol|холестерин\p{L}*)\D{0,20}\d+(?:[.,]\d+)?`)],
  [/(?<!\p{L})(?:steps|шаг(?:ов|а|и)?)(?!\p{L})/u, 'step шаг', whole(String.raw`(?:\d[\d ,.]*k?|\p{L}+ (?:тысяч\p{L}*|thousand)) (?:шаг\p{L}*|steps)`)],
  [/(?<!\p{L})(?:(?:did|do|does|was|is) (?:\p{L}+ ){1,2}weigh|my weight|весит|весил|весила|вешу|(?:мой|какой был) вес)(?!\p{L})/u, 'weigh pound kilo вешу весил весит вес кило', whole(String.raw`(?:weigh(?:ed|s|ing)?|вешу|весил[аи]?|весит|вес)\D{0,14}\d{2,3}(?:[.,]\d)?(?: ?(?:lbs?|pounds|kgs?|кг|кило\p{L}*))?`)],
];
function ofMeasure(k: K): FromLines | null {
  const { q, life } = k;
  const measure = MEASURES.find(([asked]) => asked.test(q));
  if (!measure || !/(?<!\p{L})(?:what|whats|how (?:much|many|high)|сколько|какой|какая|какое|каким)(?!\p{L})/u.test(q) || /(?<!\p{L})(?:normal|should|норм\p{L}*|должн\p{L}+)(?!\p{L})/u.test(q) || /(?<!\p{L})(?:when i was|at (?:\d+|age)|в \d+ (?:лет|год\p{L}*))(?!\p{L})/u.test(q)) return null;
  const who = whomAsked(k);
  if (!who) return null;
  const [asked, starts, said] = measure;
  const lines = linesOn(starts, life);
  const facts: Fact[] = factsOf(k, lines, said, null).filter((fact) => fact.entry.kind !== 'calendar' && fact.entry.kind !== 'comment' && /\d|тысяч|thousand/iu.test(fact.piece.text) && saidOfThem(k, { ...fact, piece: { ...fact.piece, text: fact.piece.parts[fact.i].text, parts: [fact.piece.parts[fact.i]] }, i: 0, at: 0, said: '' }, who));
  // "how high was your a1c?" "7.1"
  if (who.me) for (const entry of lines) { const [theirs, mine] = piecesOf(entry); if (mine && theirs.by !== null && theirs.parts.some(({ asks, text }) => asks && /(?<!\p{L})(?:your?|ur|тво\p{L}+|у тебя|ты)(?!\p{L})/iu.test(text) && asked.test(low(text))) && asked.test(low(theirs.text))) {
    // "7.1" "your a1c??" "yes": the number stands before it
    const number = /^\D{0,20}\d/u.test(mine.text) && mine.text.split(/\s+/u).length < 9 && (starts !== 'pressur давлен' || said.test(mine.text)) && !/http/u.test(theirs.text) ? mine : /^(?:yes|yea|yeah|yep|yup|да|ага)[^\p{L}]*$/iu.test(mine.text) ? [...around(entry, life.found, 3, 3).before, ...around(entry, life.found, 3, 3).after].filter(({ day }) => day === entry.day).flatMap(piecesOf).filter((piece) => piece.by === null && /^\D{0,20}\d+(?:[.,]\d+)?\D{0,20}$/u.test(piece.text)).at(-1) : undefined;
    // «как давление?» «да хорошо все»
    if (!number && starts === 'pressur давлен' && theirs.parts.some(({ asks, text }) => asks && asked.test(low(text)) && /(?<!\p{L})(?:how|как\p{L}*)(?!\p{L})/iu.test(text)) && !/(?<!\p{L})(?:know|знаю|мер[ия]\p{L}+|check\p{L}*)(?!\p{L})/iu.test(mine.text)) facts.push({ entry, piece: mine, i: 0, at: 0, said: '' });
    if (number) facts.push({ entry: number.entry, piece: number, i: 0, at: 0, said: entry === number.entry ? '' : 'asked' }, ...(number.entry === entry ? [] : [{ entry, piece: mine, i: 0, at: 0, said: '' }]));
  } }
  const some = inTime(k, facts).sort((a, b) => (a.entry.day < b.entry.day ? -1 : 1));
  if (!some.length) return onlyWords(k, said);
  const last = some[some.length - 1];
  const its = k.then ? onceEach(some).slice(0, 3) : some.length > 1 && some[some.length - 2].said === 'asked' ? some.slice(-2) : [last];
  return its.every((fact) => already(k, fact)) ? KEEP : told(k, its);
}

// ---------- animals ----------

/** Each kind of animal as a question has it. */
const SPECIES = [
  String.raw`cats?|kitty|kittens?|кот|кот[аыуе]|коты|котом|кошк\p{L}*|кошеч\p{L}*|котен\p{L}*|котик\p{L}*`,
  String.raw`dogs?|pupp(?:y|ies)|pup|собак\p{L}*|собач\p{L}*|пес|пса|псу|псом|щен\p{L}*`,
  String.raw`parrot|попуга\p{L}*`, String.raw`hamster|хомяк\p{L}*`, String.raw`rabbit|bunny|кролик\p{L}*`,
].map((words) => whole(words));
const BREED = whole(String.raw`beagle|labrador|retriever|poodle|terrier|(?:german )?shepherd|husky|corgi|pug|bulldog|dachshund|такс[ауы]|овчарк\p{L}+|лабрадор\p{L}*|хаски|корги|мопс\p{L}*|пудел\p{L}*`);
/** An animal of mine by its name, and the oldest line that has it. */
type Pet = { name: string; kind: number; since: Entry };
const CALLED = [
  /(?<!\p{L})(?:his|her|its|the (?:cat|dog|puppy|kitten)'s) name (?:is|will be) (\p{L}{3,})/iu, /(?<!\p{L})(?:named?s?|name (?:him|her)|call (?:him|her)|calling (?:him|her)|we call (?:him|her)) (\p{L}{3,})/iu,
  /(?<!\p{L})(?:cat|kitten|dog|puppy|beagle|parrot|hamster|rabbit) (?:is |named |called )(\p{L}{3,})(?=$|[.,!?])/iu,
  /(?<!\p{L})(?:кот|кота|коту|кошка|кошку|кошке|котенок|котенка|собака|собаку|собаке|пес|пса|щенок|щенка|попугай|хомяк) (?:зовут|по имени|по кличке) (\p{L}{3,})/iu, /(?<!\p{L})(?:[Кк]от[ау]?|[Кк]ошк[аеу]|[Кк]от[её]н[^ ]{2,3}|[Сс]обак[аеу]|[Пп][её]с|[Пп]са|[Щщ]енок|[Щщ]енка|[Пп]опугай|[Хх]омяк),? (\p{Lu}\p{Ll}{2,})/u, /(?<!\p{L})(?:назвал[аи]?|назвали|назовем|зовут) (?:ее |его )?(\p{L}{3,})/iu,
];
const VET = whole(String.raw`vet|vets|ветеринар\p{L}*|ветклиник\p{L}*`);
const NO_PET_NAME = /^(?:the|and|his|her|has|was|are|for|not|now|out|ate|sick|shots?|bill|food|bed|toy|hair|person|people|park|days?|sitter|sitting|walk\p{L}*|down|got|named?|called|with|that|this|what|when|just|like|who|here|there|gone|back|very|really|all|but|you|она|они|оно|его|был\p{L}*|есть|еще|уже|мне|нас|вас|тут|там|как|что|это|или|для|при|так|тоже|очень|больн\p{L}+|наш(?![её]?л)\p{L}*|мой|моя|моего|мою|ест|спит|cone|check|surgery|hips|teeth|appointment|appt|клиник\p{L}*|прием|прививк\p{L}+|укол\p{L}*|вчера|сегодня|завтра|утром|вечером)$/iu;
/** The lines that have one of these words, by the index. */
function linesWithWords(life: LeadLife, forms: string[]): Entry[] {
  const its = whole(forms.map((form) => form.replace(/[^\p{L}-]/gu, '')).join('|'));
  return [false, true].flatMap((chats) => linesWith(life.found, new Set(forms.flatMap((form) => stemsOf(form))), chats)).filter(({ day, kind, text }) => day.length === 10 && day <= life.today && (kind === 'chat' || kind === 'calendar' || OWN.has(kind)) && its.test(clean(text))).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}
const formsOfPet = (name: string): string[] => (ru.isCyrillic(name) ? cases(name) : [name]);
const PET_STARTS = 'kitty kitten puppy beagle retriev poodle terrier husky corgi parrot hamster rabbit ветерин ветклин кошк котен котик собак щен попуга хомяк кролик =cat =cats =dog =pup =vet =кот =кота =коту =пес =пса';
const isWord = (word: string): boolean => ru.ORDINARY.has(word) || ru.COMMON.has(word);
/** "We got a cat", "my dog", «у нас теперь щенок»: an animal of mine, and not one met in the street. */
const OF_MINE = whole(String.raw`(?:my|our|мо(?:й|я|ю|его|ей|ему)|наш(?!л|[её]л)\p{L}*) (?:\p{L}+ )?(?:${SPECIES.map(({ source }) => /\(\?:(.*)\)\(\?!/u.exec(source)?.[1] ?? '').join('|')})|(?:i|we|i've|we've|just) (?:just |finally |officially )?(?:got|have|adopted|rescued|found|named|bought|took|picked|brought)|(?:у|теперь у) (?:меня|нас) (?:теперь |появил\p{L}+ |есть |живет |дома |будет )*(?:\p{L}+ )?(?:${SPECIES.map(({ source }) => /\(\?:(.*)\)\(\?!/u.exec(source)?.[1] ?? '').join('|')})|(?:взял|завел|подобрал|забрал|приютил|купил)[аи]?|нашл[аи]|нашел|назвал[аи]?`);
/** The animals that lived with me: I say the name beside a word for an animal, or it stands beside the vet in my calendar. */
const petsOf = inSteps(function* (life: LeadLife): Generator<void, Pet[]> {
  const its: Pet[] = [];
  const maybe = new Map<string, number[]>();
  const put = (word: string | undefined, kind: number) => {
    const name = word?.toLowerCase();
    if (!name || NO_PET_NAME.test(name) || [ME, WE, YOU, THEY, MY, THEIRS].some((its) => its.has(name)) || kinOf(name) !== null || SOMEBODY.test(name) || ANIMAL.test(name) || BREED.test(name) || namesOf(life).has(name) || (isWord(name) && !/^\p{Lu}/u.test(word as string))) return;
    maybe.set(name, [...(maybe.get(name) ?? []), kind]);
  };
  const lines = linesOn(PET_STARTS, life);
  // many lines about animals are of everybody's: only what I say of mine names mine
  let n = 0;
  for (const entry of lines) {
    if (++n % 10 === 0) yield;
    if (entry.day > life.today || entry.kind === 'comment') continue;
    for (const { text, by } of piecesOf(entry)) {
      if (entry.kind === 'calendar') { if (VET.test(text)) for (const [word] of text.matchAll(/\p{L}{3,}/gu)) if (!VET.test(word)) put(word, 9); continue; }
      if (by !== null || !OF_MINE.test(text)) continue;
      const kind = BREED.test(text) ? 1 : SPECIES.findIndex((said) => said.test(text));
      if (kind < 0) continue;
      const after = around(entry, life.found, 0, 3).after.flatMap(piecesOf).filter((piece) => piece.by === null).map((piece) => piece.text);
      for (const one of [text, ...after]) for (const re of CALLED) { const word = re.exec(one)?.[1]; if (word) { put(word, kind); break; } }
    }
  }
  for (const [name, kinds] of maybe) {
    yield;
    const all = linesWithWords(life, formsOfPet(name));
    if (all.length < 2) continue;
    // a name is mostly said of the animal; «всё» stands beside a cat now and then too
    const some = all.length > 400 ? all.filter((_, n) => n % Math.ceil(all.length / 200) === 0) : all;
    const near = some.filter((entry) => { const { before, after } = around(entry, life.found, 1, 1); return [entry, ...(entry.kind === 'chat' ? [...before, ...after] : [])].some(({ text }) => VET.test(text) || SPECIES.some((said) => said.test(clean(text)))); }).length;
    if (near * 12 < some.length) continue;
    // a friend's cat is told of once, mine again months later
    if (between(all[0].day, all[all.length - 1].day) < 45 && between(all[0].day, life.today) > 60) continue;
    const kind = kinds.find((one) => one < 9) ?? SPECIES.findIndex((said) => all.some(({ text }) => said.test(text)));
    its.push({ name, kind: kind < 0 ? 1 : kind, since: all[0] });
  }
  its.sort((a, b) => (a.since.day < b.since.day ? -1 : 1));
  return its;
});
/** Every form of the names of my animals: «у плюшки» is nobody else. */
const PET_FORMS = new WeakMap<Pet[], Set<string>>();
function petForms(life: LeadLife): Set<string> {
  const all = petsOf(life);
  let its = PET_FORMS.get(all);
  if (!its) PET_FORMS.set(all, (its = new Set(all.flatMap(({ name }) => formsOfPet(name)))));
  return its;
}
const asWhom = (pet: Pet): Whom => ({ first: cap(pet.name), at: new Set(), said: pet.name, from: 0, to: 0, pet: SPECIES[pet.kind] });
/** The animal a question names, or the one of that kind when I had only one. */
function petAsked(k: K): Whom | null {
  if (k.pet !== undefined) return k.pet;
  k.pet = null;
  const kind = SPECIES.findIndex((said) => said.test(k.q));
  const all = petsOf(k.life);
  const byName = all.find(({ name }) => { const forms = formsOfPet(name); return k.words.some((word) => forms.includes(word) || forms.includes(word.replace(/'?s$/u, ''))); });
  const its = kind < 0 ? [] : all.filter((pet) => pet.kind === kind);
  return (k.pet = byName ? asWhom(byName) : its.length === 1 ? asWhom(its[0]) : null);
}
/** "What did the vet say" with one animal here is about it. */
const thePet = (k: K): Whom | null => { const all = petsOf(k.life); return all.length ? asWhom(all[all.length - 1]) : null; };
const GOT = whole(String.raw`(?:got|adopted|rescued|found|brought home|picked up|took (?:in|home)|bought) (?:a|an|the|my|our|him|her|this|us a|me a|two)(?: \p{L}+){0,2}|adoption|humane society|shelter|came with it|(?:взял|завел|подобрал|нашл|забрал|приютил|купил)[аи]? \p{L}+(?: \p{L}+)?|нашел \p{L}+(?: \p{L}+)?|из приюта|(?:у нас теперь|теперь у нас|у меня теперь|теперь у меня) (?:есть |живет )?\p{L}+`);
const GOT_STARTS = 'got adopt rescu found human shelter bought brought took picked взял завел подобра нашл нашел забра приют купил теперь';
/** "When did I get the dog", «откуда у меня кот», "how much was the vet", "what happened to Pickle in 2024". */
function ofPet(k: K): FromLines | null {
  const { q, life, russian } = k;
  const vet = VET.test(q);
  const pet = petAsked(k) ?? (vet && !k.whos.some((one) => !one.me) ? thePet(k) : null);
  // no animal of mine is told of here, and a cat in a shop window is none of mine
  if (!pet) return !vet && SPECIES.some((said) => said.test(q)) && /(?<!\p{L})(?:my|i|у меня|мо(?:й|я|ю|его|ей)|мы|we|our|наш(?!л|[её]л)\p{L}*)(?!\p{L})/u.test(q) && !k.whos.some((one) => !one.me) && /^(?:when|how long|where|what(?:'s| is|s) my|whats my|когда|откуда|где|как зовут|сколько лет|давно)(?!\p{L})/u.test(q) && !petsOf(life).length
    ? factsOf(k, linesOn(PET_STARTS, life), GOT, MYSELF).some((fact) => SPECIES.some((said) => said.test(fact.piece.text)) && (already(k, fact) || (k.reply.kind === 'answer' && k.reply.lines.includes(fact.entry)))) ? null : onlyWords(k, /(?!)/u) : null;
  const its = linesWithWords(life, formsOfPet((pet.first as string).toLowerCase()));
  const got = /(?<!\p{L})(?:(?:did|have) (?:i|we) (?:get|adopt|find|rescue|had|have|bring|buy)|(?:i|we) (?:got|adopted|found|had)|появил\p{L}+|взял\p{L}*|завел\p{L}*|нашл\p{L}*|нашел|подобрал\p{L}*|откуда|жив(?:ет|ем) (?:у|с)|забрал\p{L}*|купил\p{L}*)(?!\p{L})/u.test(q);
  if (got && /(?<!\p{L})(?:when|where|how (?:long|did)|since when|what (?:year|day|date)|когда|откуда|где|давно|сколько|как долго|с какого|в каком году)(?!\p{L})/u.test(q)) {
    // "we have a kitten now" tells it before the name is ever said
    const until = its[0]?.day ?? life.today;
    const facts = factsOf(k, linesOn(GOT_STARTS, life), GOT, null).filter(({ piece, entry }) => (piece.by === null) && entry.kind !== 'comment' && between(entry.day, until) < 40 && between(until, entry.day) < 40
      && (pet.pet as RegExp).test(piece.text) || (piece.by === null && Math.abs(between(entry.day, until)) < 8 && [...around(entry, life.found, 2, 3).before, entry, ...around(entry, life.found, 2, 3).after].flatMap(piecesOf).some(({ text }) => (pet.pet as RegExp).test(text) || BREED.test(text) || namesThem(pet, text))));
    const best = facts.find(({ entry }) => entry.kind !== 'calendar') ?? facts[0];
    if (!best) return null;
    if (/(?<!\p{L})(?:how long|сколько|давно|как долго)(?!\p{L})/u.test(q)) return told(k, [best], `${longSaid(best.entry.day, life.today, russian)}.`);
    return already(k, best) ? KEEP : told(k, [best]);
  }
  if (/(?<!\p{L})(?:what (?:kind|breed|sort|type)|breed|какой (?:породы|масти)|порода|породы)(?!\p{L})/u.test(q)) {
    const kinds = its.concat(around_(k, its[0])).flatMap(piecesOf).map((piece) => ({ piece, i: piece.parts.findIndex(({ text, asks }) => !asks && BREED.test(text)) })).filter(({ i }) => i >= 0);
    const [first] = kinds;
    const fact: Fact | null = first ? { entry: first.piece.entry, piece: first.piece, i: first.i, at: 0, said: '' } : null;
    return fact ? (already(k, fact) ? KEEP : told(k, [fact])) : null;
  }
  if (/(?<!\p{L})(?:how much|cost|price|expensive|сколько (?:стоил\p{L}*|заплатил\p{L}*|отдал\p{L}*|потратил\p{L}*|денег)|почем|дорого)(?!\p{L})/u.test(q) && !/(?<!\p{L})(?:weigh|eat|вес\p{L}*|ест)(?!\p{L})/u.test(q)) return ofCost(k, pet, its);
  if (/(?<!\p{L})(?:what happened (?:to|with)|what (?:was |is )?(?:the matter|wrong) with|what did .* (?:eat|swallow)|что (?:\p{L}+ )?(?:было|случилось|съел\p{L}*)|чем болел\p{L}*|почему .*(?:кров\p{L}+|болел\p{L}*|хромал\p{L}*|рвало)|why (?:was|did|is) .*(?:blood|bleed\p{L}*|sick|limp\p{L}*|vet|surgery))(?!\p{L})/u.test(q)) {
    const lines = [...new Set([...its, ...linesOn('surger throw операц ветерин кров цистит рвот =vet =ate', life)])].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
    const some = inTime(k, factsOf(k, lines, whole(String.raw`surgery|ate (?:a|an|half)|swallowed|throwing up|arthritis|infection|cancer|limping|hobbling|broke|torn|hit by|ran away|put (?:\p{L}+ )?down|passed|кровью|цистит\p{L}*|операци\p{L}+|проглотил\p{L}*|рвало|рвет|перелом\p{L}*|хрома\p{L}+|потерял\p{L}+|сбежал\p{L}*|пропал\p{L}*|отравил\p{L}+|болеет|заболел\p{L}*|клещ\p{L}*`), pet)).filter(({ entry }) => entry.kind !== 'calendar');
    const why = /почему|why|wrong|чем бол/u.test(q) ? some.find(({ piece }) => TOPICS.some(({ ill }) => ill?.test(piece.text))) : undefined;
    // "what was wrong with her leg" isn't told by her hips
    const part = topicIn(q);
    const best = why ?? some[0];
    if (best && part && !part.any.test(best.piece.text) && !part.ill && !talkOf(k, best).some(({ text }) => part.any.test(text))) return null;
    if (!best) return null;
    if (already(k, best)) return KEEP;
    // "she's fine now" is the end of that story
    const end = why ? undefined : endOf(k, best, pet);
    return told(k, end ? [best, end] : [best]);
  }
  return null;
}
const around_ = (k: K, entry: Entry | undefined): Entry[] => { if (!entry) return []; const { before, after } = around(entry, k.life.found, 3, 3); return [...before, ...after]; };
/** The message that tells how it ended, in the next days: "shes fine now". */
function endOf(k: K, from: Fact, pet: Whom): Fact | undefined {
  const at = k.life.found.indexOf(from.entry);
  for (const entry of k.life.found.slice(Math.max(0, at - 400), at + 400)) {
    if (entry.kind !== 'chat' || entry.day < from.entry.day || between(from.entry.day, entry.day) > 3 || entry === from.entry) continue;
    for (const piece of piecesOf(entry)) for (const [i, { text, asks }] of piece.parts.entries()) if (!asks && whole(String.raw`(?:he's|she's|hes|shes|он|она)(?: \p{L}+)? (?:ok|okay|fine|good|home|жив\p{L}*|в порядке)`).test(text) && (namesThem(pet, piece.text) || (piece.by === null && SUM.test(piece.text)))) return { entry, piece, i, at: 0, said: '' };
  }
  return undefined;
}
/** "6 years and a month" since a day. */
function longSaid(from: string, until: string, russian: boolean): string {
  const all = (Number(until.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(until.slice(5, 7)) - Number(from.slice(5, 7)) - (until.slice(8) < from.slice(8) ? 1 : 0);
  const [years, months] = [Math.floor(all / 12), all % 12];
  if (!all) return daysSaid(between(from, until), russian);
  const parts = russian
    ? [years ? `${years} ${ru.plural(years, 'год', 'года', 'лет')}` : '', months ? `${months} ${ru.plural(months, 'месяц', 'месяца', 'месяцев')}` : '']
    : [years ? `${years} year${years === 1 ? '' : 's'}` : '', months ? `${months} month${months === 1 ? '' : 's'}` : ''];
  return parts.filter(Boolean).join(russian ? ' и ' : ' and ');
}
const SUM = /[$€£₽₾]\s?\d[\d,. ]*\d|(?<![\d:.])\d[\d,. ]*(?:k(?!\p{L})| ?(?:dollars?|bucks|grand|euros?|usd|руб\p{L}*|тысяч\p{L}*|тыс|лари|евро|долларов|[$€£₽₾]))|(?<![\d:.])\d{3,6}(?![\d:.]|\s*(?:am|pm|st|street))/iu;
/** What the vet or the surgery cost: a sum told in the line, or in the talks of those days after it. */
function ofCost(k: K, pet: Whom, its: Entry[]): FromLines | null {
  const { life, q } = k;
  const said = /(?<!\p{L})(?:surger\p{L}+|operation|операци\p{L}+)(?!\p{L})/u.test(q) ? String.raw`surgery|operation|операци\p{L}+` : String.raw`vet|vets|surgery|operation|операци\p{L}+|ветеринар\p{L}*|укол\p{L}*|лечени\p{L}+`;
  const care = factsOf(k, [...new Set([...its, ...linesOn('surger операц ветерин укол лечен =vet', life)])], whole(said), pet);
  const sums: Fact[] = [];
  for (const fact of inTime(k, care)) {
    const at = life.found.indexOf(fact.entry);
    const near = [fact.entry, ...life.found.slice(at, at + 400).filter(({ kind, day }) => kind === 'chat' && day >= fact.entry.day && between(fact.entry.day, day) < 4)];
    for (const entry of new Set(near)) for (const piece of piecesOf(entry)) for (const [i, { text, asks }] of piece.parts.entries()) {
      if (asks || !SUM.test(text)) continue;
      const talk = [...around(entry, life.found, 3, 0).before.flatMap(piecesOf), ...piecesOf(entry)].map((one) => one.text).join('\n');
      if (entry === fact.entry || namesThem(pet, talk) || (/how much|сколько|bill|cost/iu.test(talk) && (VET.test(talk) || /(?<!\p{L})(?:he's|hes|she's|shes)(?!\p{L})/iu.test(piece.text)))) sums.push({ entry, piece, i, at: 0, said: '' });
    }
  }
  const last = onceEach(sums).at(-1);
  return last ? (already(k, last) ? KEEP : told(k, [last])) : null;
}

// ---------- how old somebody was, school, and who was there ----------

type Born = { year: number; md: string | null; by: Entry | null };
/** When somebody was born, by what is known of their birthday, the news of their birth, or an age somebody wrote. */
function bornOf(k: K, who: Whom): Born | null {
  const { life, marks } = k;
  // "Nothing here says when that was. Leo was born on Mar 3, 1990.": the day is known already
  const said = k.reply.kind === 'unknown' && /born on|День рождения:/u.test(k.reply.why) ? dayIn(k.reply.why.slice(k.reply.why.search(/born on|День рождения:/u))) : null;
  if (said && !said.startsWith('0000')) return { year: Number(said.slice(0, 4)), md: said.slice(5), by: null };
  if (who.me) { const year = Number(myBirthYear(life)) || 0; return year ? { year, md: life.birthday?.('me') ?? null, by: null } : null; }
  if (who.name && marks.quiet.has(who.name)) return null;
  const next = life.coming?.(life.today, addDays(life.today, 366)).find((one) => one.birthday && one.day && one.born && (who.name ? one.person === who.name : low(one.who ?? '') === low(who.first ?? who.said)));
  if (next?.born && next.day) return { year: next.born, md: next.day.slice(5), by: null };
  if (who.first && !who.name) { const birth = births(k).find(({ text, fact }) => namesThem(who, text) && !(fact.piece.by !== null && namesThem(who, firstOf(fact.piece.by)))); if (birth) return { year: Number(birth.fact.entry.day.slice(0, 4)), md: birth.fact.entry.day.slice(5), by: birth.fact.entry }; }
  const first = who.first ?? (who.name ? firstOf(who.name) : null);
  if (!first || sharesName(k, who)) return null;
  // a chat is «Гришка» and a birthday line «грише 6!»
  const firsts = [...new Set([first, ...(life.coming?.(life.today, addDays(life.today, 366)) ?? []).filter((one) => one.birthday && !one.person && !!one.who && one.who !== 'me' && namesThem(who, one.who)).map((one) => one.who as string)])];
  let best: { entry: Entry; age: number; turned: boolean } | null = null;
  for (const its of firsts) {
    const known = them([its === first ? who.name ?? first : its], true, 'dat');
    for (const entry of linesWithWords(life, ru.isCyrillic(its) ? cases(low(its)) : [low(its)])) {
      const mine = piecesOf(entry).find(({ by }) => by === null)?.text;
      const one = (mine ? ageSaid(mine, known) : null) ?? ageTold(entry, its === first ? who.name ?? first : its);
      if (one && (!best || (one.turned && !best.turned) || one.turned === best.turned)) best = { entry, age: Number(one.age), turned: one.turned };
    }
  }
  if (!best) return null;
  return { year: Number(best.entry.day.slice(0, 4)) - best.age, md: best.turned ? best.entry.day.slice(5) : null, by: best.entry };
}
/** The day a part of a question tells of, with its line: "when Nell was born", «когда сломал руку», "when I moved to Leeds". */
function eventOf(k: K, clause: string, whose: Whom | null): Fact | null {
  const { life, marks, russian } = k;
  const words = clause.split(' ');
  const inside: K = { ...k, q: clause, words, whos: named_(whosIn(words, life, marks)), pet: undefined };
  const other = inside.whos.find((one) => !one.me) ?? null;
  const itself = other ?? (/(?<!\p{L})(?:i|we|я|мы)(?!\p{L})/u.test(clause) ? MYSELF : whose);
  if (/(?<!\p{L})(?:born|had|родил\p{L}*)(?!\p{L})/u.test(clause)) { const its = birthsOf(inside).filter((birth) => other || !whose || parentOf(k, birth).some((owner) => isThem(k, whose, owner))); if (its.length) return (other && !other.name ? its[0] : its[its.length - 1]).fact; }
  if (/(?<!\p{L})(?:broke|ломал\p{L}*|сломал\p{L}*)(?!\p{L})/u.test(clause) && itself) { const topic = topicIn(clause); return factsOf(k, linesOn('broke broken fractur сломал перелом', life), BROKE, itself).find(({ piece, i }) => !topic || topic.any.test(piece.parts[i].text)) ?? null; }
  if (/(?<!\p{L})(?:school|kindergarten|first grade|школ\p{L}+|перв\p{L}+ класс\p{L}*)(?!\p{L})/u.test(clause) && /(?<!\p{L})(?:start\p{L}*|went|пош[ео]л|пошла|начал\p{L}*)(?!\p{L})/u.test(clause) && itself) return schoolStart(k, itself)[0] ?? null;
  const pet = petAsked(inside);
  if (pet && /(?<!\p{L})(?:got|adopted|взял\p{L}*|завел\p{L}*|появил\p{L}+)(?!\p{L})/u.test(clause)) { const said = ofPet({ ...inside, q: russian ? `когда ${clause}` : `when did ${clause.replace(/(?<!\p{L})got(?!\p{L})/u, 'get').replace('adopted', 'adopt')}`, reply: NOTHING }); const line = said?.uses[0]; const piece = line && piecesOf(line)[0]; return piece ? { entry: line, piece, i: 0, at: 0, said: '' } : null; }
  if (/^(?:(?:мы|я|we|i|они|they) )?(?:познакомил\p{L}+|met)(?!\p{L})/u.test(clause)) {
    if (!whose || whose.me) return null;
    return factsOf(k, linesOn('познаком met meet знаком', life), whole(String.raw`познакомил(?:ась|ся|ись)|знакомство|met`), null).find(({ piece, entry }) => piece.by === null && entry.kind !== 'comment' && namesThem(whose, piece.text)) ?? null;
  }
  const near = closest(russian ? `когда ${clause}` : `when ${clause}`, life, marks);
  const line = near?.whole ? near.lines.find((one) => near.same.has(one) && one.day.length === 10) : undefined;
  const piece = line && piecesOf(line).find(({ by }) => by === null || by === itself?.name);
  // a line that asks, hopes or plans is no day it happened
  // and "when I was 30 we had three jobs" tells of a day long before it was written
  if (!line || !piece || line.kind === 'comment' || piece.parts.every(({ asks, text }) => asks || PERHAPS.test(text)) || /(?<!\p{L})(?:when i was|years? ago|remember|back then|used to|когда мне было|когда я был\p{L}?|назад|помн\p{L}+|вспомн\p{L}+|year's|this year|summar\p{L}+|итог\p{L}*|в этом году|за (?:этот )?год)(?!\p{L})/iu.test(piece.text)) return null;
  return { entry: line, piece, i: 0, at: 0, said: '' };
}
const NOTHING: Reply = { kind: 'unknown', why: '', rest: [] };
/** "How old was Nell when I moved", «сколько было сыну, когда он сломал руку», «во сколько лет гриша пошёл в школу», «сколько лет было сестре на свадьбе». */
function ofAge(k: K): FromLines | null {
  const { q, russian, life } = k;
  if (!/(?<!\p{L})(?:how old|what age)(?!\p{L})|(?<!\p{L})сколько (?:\p{L}+ ){0,3}(?:лет|было|исполнилось)(?!\p{L})/u.test(q) || /(?<!\p{L})(?:назад|вместе|женат\p{L}*|together|ago)(?!\p{L})/u.test(q)) return null;
  const clause = /(?<!\p{L})(?:when|когда)(?!\p{L}) (.+)$/u.exec(q)?.[1] ?? /^at what age did (.+)$/u.exec(q)?.[1] ?? /^(?:во|в) сколько лет (.+)$/u.exec(q)?.[1] ?? (/(?<!\p{L})на (?:\p{L}+ )?свадьбе/u.test(q) ? 'свадьба' : /(?<!\p{L})at (?:\p{L}+ )?wedding/u.test(q) ? 'wedding' : /^how old (?:is|s) (?:\p{L}+ ?)+$|^сколько (?:сейчас )?(?:лет )?\p{L}+(?: лет)?$/u.test(q) && k.reply.kind === 'unknown' ? 'now' : null);
  if (!clause || /(?<!\p{L})(?:died|passed|death|умер\p{L}*|\d+)(?!\p{L})/u.test(clause)) return null;
  const before = q.slice(0, q.length - clause.length);
  const [subject] = k.whos.filter((one) => one.at.size === 0 || one.at.has(2) || one.at.has(0) || !russian).filter((one) => /(?:во|в) сколько лет $|what age did $/u.test(before) || before.split(' ').includes(one.said)).slice(0, 1);
  const who = (subject as Whom | undefined) ?? petAsked(k) ?? strangerIn(k);
  if (!who) return null;
  if (clause === 'now') {
    // "how old is the baby": from the day of the news
    const birth = who.first && !who.name ? births(k).find(({ text, fact }) => namesThem(who, text) && !(fact.piece.by !== null && namesThem(who, firstOf(fact.piece.by)))) : undefined;
    // somebody I wrote with before that day is no baby: the news only stands near a line that names them
    if (birth && life.people.some(({ name, first, group }) => !group && first < birth.fact.entry.day && sameName(who.first as string, firstOf(name)))) return null;
    return birth ? told(k, [birth.fact], `${cap(saidOf(who, russian ? 2 : 0, russian))}${russian ? '' : ' is'} ${longSaid(birth.fact.entry.day, life.today, russian)}${russian ? '' : ' old'}.`) : null;
  }
  // "when I was born": the year is known and no line tells it
  if (/^(?:я родил(?:ась|ся)|меня родил[аи]|i was born)$/u.test(clause.trim())) {
    const mine = Number(myBirthYear(life)) || 0;
    const theirs = mine && !who.me ? bornOf(k, who) : null;
    if (!theirs || theirs.year >= mine) return k.reply.kind !== 'answer' ? null : k.reply.from === 'counted' || who.me ? KEEP : NOTHING_SAID(k); // my own year is no answer about them
    const md = life.birthday?.('me') ?? null;
    const n = mine - theirs.year;
    const is = theirs.md && md ? [n - (md < theirs.md ? 1 : 0)] : [n - 1, n];
    const by = theirs.by ? [theirs.by] : [];
    return { reply: { kind: 'answer', say: russian ? `${cap(saidOf(who, 2, true))} было ${is.join(' или ')} ${ru.plural(is[is.length - 1], 'год', 'года', 'лет')}.` : `${cap(saidOf(who, 0, false))} was ${is.join(' or ')}.`, from: 'counted', lines: by, rest: [], sure: true }, uses: by };
  }
  let event: Fact | null;
  if (/^(?:свадьба|wedding|(?:she |he |i )?got married|(?:она |он |я )?(?:вышла замуж|женился|женилась|поженились))$/u.test(clause.trim())) {
    const theirs = factsOf(k, linesOn('wedding свадьб married расписал поженил', life), whole(String.raw`wedding|got married|get(?:ting)? married|свадьб\p{L}+|расписал\p{L}+|поженил\p{L}+`), who).filter(({ piece, entry }) => !/(?<!\p{L})(?:to|plan\p{L}*|will|скоро|купить|платье|dress|gift|подарок|invit\p{L}*|пригла\p{L}+)(?!\p{L})/iu.test(piece.text) && entry.kind !== 'comment');
    event = theirs.find(({ entry }) => entry.kind === 'calendar') ?? theirs[0] ?? null;
  } else event = eventOf(k, clause.replace(/^(?:he|she|they|он|она|они) /u, ''), who);
  const born = event && bornOf(k, who);
  // a day that only such a line can tell: "when I started school" isn't told by a job in one
  if (!event && k.reply.kind === 'answer' && /(?<!\p{L})(?:(?:start\p{L}*|went to|began) (?:to )?(?:school|kindergarten|first grade)|пош[ео]?л[аи]? в (?:школу|перв\p{L}+ класс|1)|(?:с)?ломал\p{L}*|broke)(?!\p{L})/u.test(clause)) return onlyWords(k, /(?!)/u) ?? (k.reply.from === 'counted' ? NOTHING_SAID(k) : null);
  if (!event || !born) return null;
  const { day } = event.entry;
  const gone = who.me || who.pet ? null : hasDied(who, { life } as Parameters<typeof hasDied>[1]);
  if (gone && gone.day < day) return null;
  const n = Number(day.slice(0, 4)) - born.year;
  const ages = born.md ? [n - (day.slice(5) < born.md ? 1 : 0)] : [n - 1, n];
  if (ages[ages.length - 1] < 0 || ages[0] > 110 || (ages[0] < 1 && ages.length > 1)) return null;
  const is = ages.join(russian ? ' или ' : ' or ');
  const last = ages[ages.length - 1];
  const lead = russian ? `${cap(saidOf(who, 2, true))} было ${is} ${ru.plural(last, 'год', 'года', 'лет')}.` : `${cap(saidOf(who, 0, false))} was ${is}.`;
  return ages[0] === 0 ? null : told(k, [event], lead, born.by ? [born.by] : []);
}
const FIRST_CLASS = whole(String.raw`(?:1|перв\p{L}{2})(?:-?\p{L}{1,2})? класс\p{L}*|первоклассни\p{L}*|first day (?:of|at) (?:school|kindergarten|first grade)|start(?:ed|s|ing) (?:school|kindergarten|first grade)|first grader?`);
/** The day somebody went to school for the first time. */
const schoolStart = (k: K, who: Whom): Fact[] => factsOf(k, linesOn('класс перво first school kindergart grade', k.life), FIRST_CLASS, who).filter(({ entry, piece }) => entry.kind !== 'comment' && !/(?<!\p{L})(?:учитель\p{L}*|веду|взяла|teach\p{L}*|remember|помн\p{L}+)(?!\p{L})/iu.test(piece.text));
const MARK = whole(String.raw`получил\p{L}* (?:\p{L}+ )?(?:\d{1,3}(?! ?(?:лет|руб|тыс|дол|раз))|пятерк\p{L}|десят\p{L}+|четверк\p{L}|тройк\p{L}|двойк\p{L})|got (?:an? |my )?(?:[ABCDF][+-]?|\d{2,3}%?)(?= (?:on|in|for)|$)|passed (?:my|his|her|the) \p{L}+`);
/** «Когда сын пошёл в первый класс», "when did Nell start school", «за что сын получил пятёрку». */
function ofSchool(k: K): FromLines | null {
  const { q, life } = k;
  if (!/школ|класс|school|kindergarten|grade|получил|(?<!\p{L})g[oe]t(?!\p{L})/u.test(q)) return null;
  // «когда меня взяли в школу» may be about a job there
  if (/(?<!\p{L})(?:меня взяли|взяли меня|hired|accepted)(?!\p{L})/u.test(q)) return null;
  const who = whomAsked(k);
  if (!who) return null;
  if (/(?<!\p{L})(?:when|когда|в каком году|what year)(?!\p{L})/u.test(q) && /(?<!\p{L})(?:в школу|в (?:1|перв\p{L}+)(?: \p{L})? класс|start(?:ed)? (?:school|kindergarten|first grade))(?!\p{L})/u.test(q)) {
    // «в первый класс, сам застегнул пальто» in my diary is my child's day, unless I was a child then or it says "I"
    const born = who.me ? myBirthYear(life) : null;
    const every = schoolStart(k, who);
    const facts = every.filter(({ entry, piece, i }) => !who.me || (born !== null && Number(entry.day.slice(0, 4)) - Number(born) < 10) || /(?<!\p{L})(?:i|я|меня|мне)(?!\p{L})/iu.test(piece.parts[i].text));
    const its = facts.filter(({ entry }) => between(facts[0].entry.day, entry.day) < 8).sort((a, b) => Number(b.entry.kind !== 'calendar') - Number(a.entry.kind !== 'calendar'));
    if (!its.length && every.length) return NOTHING_SAID(k);
    return its.length ? (already(k, its[0]) ? KEEP : told(k, its.slice(0, 2))) : onlyWords(k, FIRST_CLASS);
  }
  if (!/(?<!\p{L})(?:получил\p{L}*|got|get)(?!\p{L})/u.test(q) || !/(?<!\p{L})(?:за что|за (?:доклад|контрольн\p{L}+|диктант|сочинени\p{L}+|экзамен|тест|проект)|оценк\p{L}*|балл\p{L}*|пятерк\p{L}|десят\p{L}+|четверк\p{L}|двойк\p{L}|\d{1,2}|grade|what did .* get on|an a|test|exam)(?!\p{L})/u.test(q) || /подар|birthday|зарплат/u.test(q)) return null;
  const facts = inTime(k, factsOf(k, linesOn('получил got passed', life), MARK, who));
  if (!facts.length) return null;
  // "what for?" "the report on whales": the reason is the next thing they say
  const its = facts.map((fact): [Fact, Fact | null] => { for (const entry of around(fact.entry, life.found, 0, 4).after) for (const piece of piecesOf(entry)) if (piece.by === fact.piece.by && /^(?:за|for|on|по)(?!\p{L})/iu.test(piece.text)) return [fact, { entry, piece, i: 0, at: 0, said: '' }]; return [fact, null]; });
  const about = k.words.filter((word) => /^(?:доклад|контрольн\p{L}+|диктант|сочинени\p{L}+|экзамен|тест|проект|report|test|exam|essay|project)$/u.test(word)).map((word) => word.slice(0, 5));
  const one = about.length ? its.find((pair) => pair.some((fact) => fact !== null && about.some((word) => low(fact.piece.text).includes(word)))) : its.at(-1);
  if (!one) return null;
  const list = one.filter((fact): fact is Fact => fact !== null);
  return list.every((fact) => already(k, fact)) ? KEEP : told(k, list);
}
const SUPPORT = whole(String.raw`here for you|i got you|want me to come|i can come|i'll come|need anything|whatever you need|take (?:the|all the|your) time|thinking of you|praying for|my condolences|so sorry(?: for| about)?|sorry for your loss|sending (?:you )?(?:love|hugs)|hugs?|держись|держитесь|обнимаю\p{L}*|я рядом|я с тобой|мы с тобой|еду к тебе|соболезн\p{L}+|чем помочь|если что звони|звони в любое|хочешь приеду|очень жаль|сочувствую`);
/** "Who was there for me when Grandma died", «кто был рядом, когда я болела»: what they wrote in those days. */
function ofSupport(k: K): FromLines | null {
  const { q, life } = k;
  const clause = /^(?:who (?:was|were|is) (?:there|here|around) (?:for|with) me|who (?:supported|comforted|helped|stood by) me|кто (?:был|была|были|оставал\p{L}+) (?:рядом|со мной)(?: со мной)?|кто (?:меня )?(?:поддержал\p{L}*|поддерживал\p{L}*|утешал\p{L}*|успокаивал\p{L}*)(?: меня)?) (?:when|after|когда|после) (.+)$/u.exec(q)?.[1];
  if (!clause) return null;
  const whos = named_(whosIn(clause.split(' '), life, k.marks)).filter((one) => !one.me);
  const death = /(?<!\p{L})(?:died|passed|death|умер\p{L}*|не стало|смерт\p{L}+|похорон\p{L}*)(?!\p{L})/u.test(clause);
  const day = death ? (whos[0] ? hasDied(whos[0], { life } as Parameters<typeof hasDied>[1])?.day : undefined) : /(?<!\p{L})(?:broke|ломал\p{L}*|сломал\p{L}*)(?!\p{L})/u.test(clause) ? eventOf(k, clause, MYSELF)?.entry.day : undefined;
  if (!day || day.length !== 10) return null;
  const until = addDays(day, 5);
  const had = new Set<string>();
  const facts = factsOf(k, life.found.filter((entry) => entry.kind === 'chat' && entry.day >= day && entry.day <= until), SUPPORT, null)
    .filter(({ piece }) => piece.by !== null && !whos.some((one) => one.name === piece.by) && !had.has(piece.by) && had.add(piece.by));
  return facts.length ? told(k, facts) : null;
}
/** «Что мы делали на восьмилетие сына», "what did we do on Nell's 5th birthday". */
const NTH = new Map<string, number>(Object.entries({ first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, двухлетие: 2, трехлетие: 3, четырехлетие: 4, пятилетие: 5, шестилетие: 6, семилетие: 7, восьмилетие: 8, девятилетие: 9, десятилетие: 10 }));
function ofBirthday(k: K): FromLines | null {
  const { q, life } = k;
  if (!/^(?:what did (?:we|i) do|what happened|where (?:were|was|did)|что (?:мы |я )?(?:делал\p{L}*|было)|как (?:мы )?(?:отмечали|праздновали|отметили)|где (?:мы )?(?:отмечали|праздновали))(?!\p{L})/u.test(q) || !/birthday|bday|\p{L}+летие|\d+[- ]?лет|день рождения/u.test(q)) return null;
  const n = k.words.map((word) => NTH.get(word.replace(/ю$/u, 'е')) ?? (/^(\d{1,2})(?:st|nd|rd|th|летие|лет)?$/u.test(word) ? parseInt(word, 10) : 0)).find((one) => one > 0);
  const who = k.whos.find((one) => !one.me) ?? (/(?<!\p{L})(?:my|i|мой|мое|моем)(?!\p{L})/u.test(q) ? MYSELF : null);
  const born = who && n ? bornOf(k, who) : null;
  if (!who || !n || !born?.md) return null;
  const day = `${born.year + n}-${born.md}`;
  if (day > life.today) return null;
  const its = life.found.filter((entry) => entry.day >= day && entry.day <= addDays(day, 1) && (entry.kind === 'chat' || entry.kind === 'calendar' || OWN.has(entry.kind)));
  const facts = its.flatMap(piecesOf).filter((piece) => piece.by === null && piece.text.split(/\s+/u).length > 3 && !piece.parts.every(({ asks }) => asks) && (who.me ? /birthday|день рожд|др(?!\p{L})/iu.test(piece.text) : namesThem(who, piece.text) && new RegExp(`(?<!\\d)${n}(?!\\d)`, 'u').test(piece.text)))
    .map((piece): Fact => ({ entry: piece.entry, piece, i: 0, at: 0, said: '' }));
  return facts.length ? (facts.some((fact) => already(k, fact)) ? KEEP : told(k, facts.slice(0, 2))) : null;
}

/** Each rule with the words it reads by itself, by how they begin: any other word of a question has to be in the lines it tells
 * (wholeasked.ts), or "who is allergic to nuts" is told by my own pollen. The illnesses are known to all of them (topicIn). */
const RULES: [rule: (k: K) => FromLines | null, reads: RegExp][] = ([
  [ofBirth, 'born|birth|bab(?:y|i)|newborn|kid|child|weigh|weight|pound|big|tall|heav|deliver|arriv|nam(?:e|ing)?$|twin|рожд|род(?:ил|и|ы|ов|а)|вес|рост|малыш|реб[её]н|появил|назва|назов|двойн|близнец'],
  [ofRole, 'becom|becam|aunt|uncle|grand|pregnant|стал|станов|тет|т[её]т|дяд|баб|дед'],
  [ofComing, 'nam(?:e|ing)?$|call|назва|назов|зов|имя|имен|due|expect|bab(?:y|i)|pregnan|born|birth|arriv|kid|child|рож|род(?:ит|ил|ы|ов)|реб[её]н|малыш|срок|жд[её]?т|беремен'],
  [ofMyBirth, 'born|birth|weather|hour|night|рожд|род(?:ил|и)|погод|час|ноч'],
  [ofAge, 'age$|turn|old|birthday|возраст|испол'],
  [ofBirthday, 'birthday|bday|born|birth|turn|рожд|испол'],
  [ofSchool, 'school|class|grade|kindergarten|start|began|begin|mark|score|школ|класс|сад|пош|уч(?:ит|ил|усь)|получ|десятк|пят[её]р|начал'],
  [ofMedicine, 'start|began|begin|stop|quit|pill|med(?:s$|ic)|tak|took|dos(?:e|ag)|drug|prescri|finish|help|treat|antidep|antibio|drink|name|таблет|лекарств|препарат|доз|леч|вылеч|пь|пи[лт]|принима|пропис|выпис|назнач|законч|помог|антидеп|антибио|назва|нач|брос|перест'],
  [ofDoctor, 'dr$|doc|vet|nurse|say|said|sai$|tell|told|think|thought|advis|recommend|suggest|prescri|врач|доктор|ветеринар|сказал|говор|совет|посовет|велел|пропис|выпис|назнач|дума'],
  [ofHospital, 'hospital|icu|taken|rush|stay|stai|spen|discharg|releas|home|leav|left|out$|which|больниц|леж|пролеж|пров[её]л|выпис|выш|верну|реанимац|скор|госпитал|попал|полож|забра|увез|стационар'],
  [ofSurgery, 'surger|operat|procedur|done|remov|операц|(?:про)?опериров|перен[её]с|дела|сдела|удал'],
  [ofMeasure, 'blood|pressur|sugar|cholest|a1c|weigh|weight|pound|kilo|high|low|level|number|read|check|measur|вес|давлен|кров|сахар|холест|уров|показа|мер'],
  [ofBody, 'implant|crown|filling|stitch|scar|therap|treat|braces|rehab|last|total|put|имплант|корон|пломб|шв|шрам|терап|леч|брекет|длил|ход|постав|сто'],
  [ofPet, 'dog|puppi|puppy|pupp|cat$|kitten|kitti|pet|got|adopt|found|find|breed|kind|age$|vet|cost|pay|paid|bill|charg|run$|surger|operat|кот|кош|соб|пес|п[её]с|щен|питом|взял|завел|заве|появил|наш[её]?л|пород|ветеринар|стоил|плат|отда|случ|операц|(?:про)?опериров|кров|пис'],
  [ofIllness, 'sick|ill|caught|catch|learn|подхват|подцеп|появи|слег|diagnos|find|found|broke|break|broken|fractur|attack|bone|бол|забол|перебол|диагноз|нашл|обнаруж|постав|слома|лома|перелом|приступ'],
  [ofTrouble, 'wrong|matter|die|died|ill|diseas|condition|health|hurt|pain|sick|bleed|blood|pee|бол|здоров|умер|не ?так|случ|кров|пис'],
  [ofSupport, ''], // it reads every word of its question
] as [(k: K) => FromLines | null, string][]).map(([rule, reads]) => [rule, new RegExp(`^(?:${reads})`, 'u')]);
/** What every question of this family has one of, so any other is left at once. */
const OURS = new RegExp(String.raw`вешу|весил|весит|мой вес|scar|шрам|implant|имплант|crown|коронк|коронок|filling|пломб|stitch|шв(?:ов|ы)|therapy|терапи|rehab|брекет|depress|депресс|chemo|born|birth|bab(?:y|ies)|twin|weigh|heavy|aunt|uncle|grand|gramp|due|pregnan|expecting|naming|pounds|how old|what age|wedding|рожд|родил|рожать|родит|вес(?:ил|ит|а)?(?!\p{L}|\p{L}{3})|тет[яией]|дяд|бабушк|дедушк|дедом|ребен|малыш|беремен|назвать|назовут|двойн|близнец|рост|сколько (?:\p{L}+ ){0,3}(?:лет|было|исполнилось)|лети[ея]|(?:when|when .*|who .*|what .*) (?:sick|ill|hurt)|sick|ill(?!\p{L})|diagnos|disease|illness|wrong with|die (?:of|from)|health|бол(?:ел|ею|ее|ит|езн)|диагноз|здоров|pills?|\p{L}*med(?:s|ic)|dose|dosage|taking|treat|helps?|helped|antidep|antibio|таблет|лекарств|препарат|антидеп|антибио|доз|леч|пью|принима|помога|помогл|doctor|doc|dr|dentist|врач|доктор|олог|хирург|терапевт|окулист|hospital|discharged|больниц|выписал|скор(?:ой|ая|ую)|surg|operat|операц|стент|стерил|kidney|a1c|pressure|давлени|steps|шаг|холестерин|cholesterol|vet|ветерин|cat|dog|pupp|kitten|кот|кош|собак|пес|щен|школ|класс|school|kindergarten|grade|получил|there for me|рядом|поддерж|broke|ломал|happened to|случилось с|почему .*кров|why .*(?:hurt|bleed|hear)|cost|how much|сколько (?:стоил|заплат|отдал)|did i get|взял|появил|have`, 'u');
/** A nickname in some chat, but here a word of the question: "how big was", "how long". */
const NO_NAMES = /^(?:big|heavy|long|tall|little|new|old|baby|sick|ill|well|doctor|doc|vet|school|class|home|нам|нас|но|день|дома|врач|доктор)$/u;
const named_ = (whos: Who[]): Who[] => whos.filter((who) => who.name || who.kin || who.me || !(NO_NAMES.test(who.said) || isWord(who.said) || topicIn(who.said) || /^(?:у|по)?мер(?:ла|ли)?$/u.test(who.said)));
export function byKinFacts(question: string, found: Reply, life: LeadLife, marks: Marks): FromLines | null {
  const q = asWords(question).replace(/(?<=(?<!\p{L})(?:my|his|her|their|\p{L}+'s) (?:\p{L}+ )?)does$/u, 'dose'); // the speller knows no "dose"
  const words = q.split(' ');
  if (words.length > 18 || words.length < 2 || !(OURS.test(q) || topicIn(q))) return null;
  if (/(?<!\p{L})(?:pierc\p{L}*|tattoo\p{L}*|прок[ао]л\p{L}*|пирсинг\p{L}*|тату\p{L}*)(?!\p{L})/u.test(q)) return null; // pierced ears are no ear infection
  const k: K = { q, words, russian: ru.isCyrillic(q), whos: named_(whosIn(words, life, marks)), life, marks, reply: found, then: timeAskedOf(question, life.today) };
  // "when did the cat get sick" is told of Pixel by name; "who is allergic to the cat" asks for a cat in the line
  const kinds = !/^(?:who|whom|кто|у кого|кому)(?!\p{L})/u.test(q);
  const isPet = (word: string) => (!!k.pet && kinds && SPECIES.some((said) => said.test(word))) || !!k.pet?.first && formsOfPet(low(k.pet.first)).some((form) => form === word || `${form}s` === word || `${form}'s` === word);
  for (const [rule, reads] of RULES) {
    const said = rule(k);
    const told = said === KEEP ? found : said?.reply;
    // "when did the migraines start" is told by the first line of them; "when did I start the pills for them" only by a line that has a remedy too
    const cure = rule === ofIllness && told?.kind === 'answer' && REMEDY.test(told.lines[0]?.text ?? '');
    const begins = (word: string) => rule === ofIllness && (cure ? /^(?:start|began|begin|нача|пи[тл]|пь|принима)/u : /^(?:start|began|begin|нача)/u).test(word) && (cure || !REMEDY.test(q));
    if (told && stepsBack(question, told, life, marks, (word) => reads.test(word) || topicIn(word) !== null || isPet(word) || begins(word))) continue;
    // the same line, and now it is known to be the right one
    if (said) return said === KEEP ? { reply: found.kind === 'answer' ? { ...found, sure: true } : found, uses: found.kind === 'answer' ? found.lines : [] } : said;
    // "how old was Dad when he broke it": the day it broke is no age
    if (rule === ofAge && /(?<!\p{L})(?:how old|what age|во сколько лет|сколько (?:\p{L}+ ){0,3}(?:лет|было|исполнилось)(?!\p{L}).* когда)(?!\p{L})/u.test(q)) return null;
  }
  return null;
}

/** The illnesses as patterns, which take a while the first time, then the animals (readahead.ts). */
export function* readKin(life: LeadLife): Generator<void, void> {
  for (const { ill, any } of TOPICS) { ill?.test(''); any.test(''); yield; }
  yield* petsOf.ahead(life);
}
