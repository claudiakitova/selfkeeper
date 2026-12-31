// Who did what a question asks about, by the sentence that tells of it. "Why did I move to Bergen" was told by Omar's "I moved to Bergen
// because the rent was half", for I had answered "Bergen is lovely"; "where did Omar lose his keys" by my own "I lost my keys at the pool,
// Omar laughed". Every word that was asked for is there, and somebody else did it.
//
// Every place where a line has the deed is read once: who stands before it, and with nobody named it is the one who writes, in a chat as in a
// note. Only where each of them shows somebody else is the line left out. Where a sentence doesn't show who did it, nothing is said against it.
//
// In English and Russian. Phone-only.

import { everyday, MORE_NAMES } from './allnames.ts';
import { doingIn, formOf, isTheirs as isNamed, isThem, sidesOf, type Asks, type Side } from './apart.ts';
import { sameName } from './again.ts';
import type { Entry } from './ask.ts';
import { kinOf } from './kin.ts';
import type { LeadLife } from './lead.ts';
import { firstOf } from './names.ts';
import { kinWord, type Who } from './relatives.ts';
import * as ru from './words.ts';

/** Whom I know, by a first name, and what I am called: «дана» in small letters is somebody, and "Irene moved" in a group is me. */
export type Knows = { one: (first: string) => boolean; me: (first: string) => boolean };
const NOBODY: Knows = { one: () => false, me: () => false };

const low = (word: string): string => word.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'").replace(/[^\p{L}\p{N}']+/gu, '');
/** Whether a word is them: by name, or by the word for family, "my aunt". A child is a son or a daughter. */
function isTheirs(word: string, who: Who): boolean {
  if (isNamed(word, who)) return true;
  const kin = who.kin ? kinWord(word) : null;
  return kin !== null && (kin === who.kin || (kin === 'child' && /^(?:son|daughter)$/u.test(who.kin as string)) || (who.kin === 'child' && /^(?:son|daughter)$/u.test(kin)));
}
const setOf = (words: string): Set<string> => new Set(words.split(/\s+/u));

// ---------- the deed ----------

/** The forms of the English verbs that no rule makes. */
const FORMS = new Map(`go goes went gone going|get gets got gotten getting|have has had having|take takes took taken taking|make makes made making|do does did done doing|come comes came coming|buy buys bought buying|sell sells sold selling|lose loses lost losing|break breaks broke broken breaking|leave leaves left leaving|quit quits quit quitting|see sees saw seen seeing|meet meets met meeting|give gives gave given giving|find finds found finding|write writes wrote written writing|drive drives drove driven driving|fly flies flew flown flying|run runs ran running|swim swims swam swum swimming|win wins won winning|teach teaches taught teaching|learn learns learned learnt learning|sleep sleeps slept sleeping|dream dreams dreamed dreamt dreaming|pay pays paid paying|lend lends lent lending|spend spends spent spending|build builds built building|hurt hurts hurting|cut cuts cutting|sing sings sang sung singing|wear wears wore worn wearing|eat eats ate eaten eating|drink drinks drank drunk drinking|begin begins began begun beginning|choose chooses chose chosen choosing|forget forgets forgot forgotten forgetting|fall falls fell fallen falling|grow grows grew grown growing|hear hears heard hearing|keep keeps kept keeping|send sends sent sending|steal steals stole stolen stealing|throw throws threw thrown throwing|catch catches caught catching|bring brings brought bringing|read reads reading|ride rides rode ridden riding|sit sits sat sitting|stand stands stood standing|wake wakes woke waking|fight fights fought fighting|bite bites bit bitten biting|draw draws drew drawn drawing|feel feels felt feeling|think thinks thought thinking|marry marries married marrying|stop stops stopped stopping|study studies studied studying|cry cries cried crying|move moves moved moving`
  .split('|').flatMap((row) => { const [base, ...forms] = row.split(' '); return [base, ...forms].map((form): [string, string] => [form, base]); }));
const baseOf = (word: string): string => FORMS.get(word) ?? word.replace(/(?:([^aeiouls])\1)?(?:ed|ing|es|s|e)$/u, '$1');
const PAST = /^(?:went|got|had|took|made|did|came|bought|sold|lost|broke|left|quit|saw|met|gave|found|wrote|drove|flew|ran|swam|won|taught|learnt|slept|dreamt|paid|lent|spent|built|hurt|cut|sang|wore|ate|drank|began|chose|forgot|fell|grew|heard|kept|sent|stole|threw|caught|brought|read|rode|sat|stood|woke|fought|bit|drew|felt|thought|\p{L}{2,}ed)$/u;
/** «Вырос», «принес»: done, without the ending. */
const DONE_RU = /(?:рос|нес|вез|мог|умер|мерз|пас|исчез|погиб|привык|лез|пек|жег|полз|стриг|ошибся|шибся)(?:ся)?$/u;
const formIn = (word: string): ReturnType<typeof formOf> => (DONE_RU.test(word) ? 'did' : formOf(word, ''));
/** "Omar brought paint" and "Omar painted": the bare word is a deed only after "to", "did", "I" or a name. */
const NOT_BARE = /(?:ed|ing|s)$/u;
const BEFORE_BARE = /^(?:to|i|you|we|they|did|didn't|do|don't|does|doesn't|can|can't|could|couldn't|will|won't|would|i'll|i'd|you'll|we'll|we'd|let|really|always|still|never|and|me|him|her|us|them)$/u;
/** What is liked and dreamed is said without "I" also in the present. */
const OF_MIND = /^(?:like|love|hate|prefer|enjoy|adore|miss|want|dream|live|work)$/u;
/** What somebody said, knows or was called is looked for by whose words they are, and there other rules look. */
const SAID = setOf('is are was were am been say tell ask call write text mean know happen look seem cost be let answer reply think feel promise сказал сказала сказали говорил говорила говорит писал писала написал написала пишет ответил ответила спросил спросила звонил звонила случилось было был была были значит называл называла называет зовут думает думал думала обещал обещала');
/** What two do together: "we met" is told as well by the other one. */
const TOGETHER = /^(?:meet|marry|fight|argue|date|talk|hug|kiss|break up|split|make up|встре\p{L}+|позна\p{L}+|пожен\p{L}+|поссор\p{L}+|руг\p{L}+|поруг\p{L}+|помир\p{L}+|мирил\p{L}*|разве\p{L}+|расста\p{L}+|обща\p{L}+|дружи\p{L}+|целова\p{L}+|встреча\p{L}+|съеха\p{L}+)$/u;
const TO_WHOM = /^(?:give|get|buy|sell|lend|send|bring|pay|owe|teach|дал\p{L}?|дари\p{L}+|подар\p{L}+|купил\p{L}?|прод\p{L}+|одолж\p{L}+|прин\p{L}+|прив[её]?з\p{L}*|плат\p{L}+|учил\p{L}?|научил\p{L}?|получ\p{L}+|взял\p{L}?)$/u;

type Asked = { by: 'me' | 'we' | Who; /** with whom: "where did Omar and I live" */ and: Who | null; verb: string; /** somebody it was done to */ to: boolean; passive: boolean };
const READ = new WeakMap<Asks, Asked | null>();
/** Who is asked about, and what they did. */
function askedOf(asks: Asks): Asked | null {
  let its = READ.get(asks);
  if (its === undefined) READ.set(asks, (its = readAsked(asks)));
  return its;
}
function readAsked({ q, others }: Asks): Asked | null {
  const russian = ru.isCyrillic(q);
  const both = russian ? null : /(?<!\p{L})(?:did|do|have|had|were|are) (?:(.+?) and (?:i|me)|(?:i|me) and (.+?)) (?:(?:first|ever|both|last) )?(\p{L}+)/u.exec(q);
  if (both) {
    const and = others.find((who) => isTheirs(both[1] ?? both[2], who) || (both[1] ?? both[2]).split(' ').some((word) => isTheirs(word, who))) ?? null;
    return and && !SAID.has(baseOf(both[3])) ? { by: 'we', and, verb: both[3], to: false, passive: false } : null;
  }
  // "which soup did I say was too salty": what was said is asked
  if (!russian && [...q.matchAll(/(?<!\p{L})(?:do|does|did) (?:my |our )?\p{L}+ (?:\p{L}+ )?(\p{L}+)/gu)].some(([all, word]) => SAID.has(baseOf(word)) || SAID.has(baseOf(all.split(' ').at(-2) ?? '')))) return null;
  // "have I ever been", "was I fired": the same as "did I"
  const as = russian || /(?<!\p{L})(?:do|does|did)(?!\p{L})/u.test(q) ? q : q.replace(/(?<!\p{L})(?:have|has|had|was|were|am|is|are)(?= (?:i|we|my|our|\p{L}+) )/u, 'did');
  const doing = doingIn(as, others);
  if (!doing?.doer || doing.verb.length < 2) return null;
  const { verb, doer, to } = doing;
  // "when did aunt Vera call": the word after her is her name
  if (!russian && doer !== 'me' && doer.kin && !everyday(verb)) return null;
  if (SAID.has(russian ? verb : baseOf(verb)) || SAID.has(verb)) return null;
  // «какую роль Вере дали»: it was done to her, and nobody says by whom
  if (russian && doer !== 'me' && !HAPPENS.test(verb) && ((doer.at.size > 0 && !doer.at.has(0)) || /ли(?:сь)?$/u.test(verb))) return null;
  const words = q.split(' ');
  const we = doer === 'me' && !words.some((word) => /^(?:i|я)$/u.test(word));
  const beside = to && to !== 'me' ? to : null;
  return { by: doer === 'me' ? (we ? 'we' : 'me') : doer, and: beside && (russian ? /^(?:с|со)$/u : /^with$/u).test(words[beside.from - 1] ?? '') ? beside : null, verb, to: to !== null, passive: /(?<!\p{L})(?:get|got|was|were|been)(?!\p{L})/u.test(q) };
}

// ---------- who does it ----------

/** `mine`: a word for family in the mouth of the one who writes, "my brother"; without it, "your brother", said to the one who reads. `called`: "aunt Vera". */
type By = { is: 'writer' | 'reader' | 'we' | 'third' | 'name' | 'kin' | 'other'; word?: string; called?: string; mine?: boolean; she?: boolean | null };
const BEFORE = /^(?:with|from|to|for|by|of|about|at|in|on|than|like|near|without|и?с|со|от|к|ко|у|для|про|о|об|за|из|без|при|до|после|before|after|as|than|чем|как)$/u;
const BETWEEN = setOf("finally just also really already even still never ever only almost nearly then so and but or too always usually often sometimes once again now today yesterday tonight recently actually basically suddenly accidentally lately has have had is was were are be been being will would did does do didn't hasn't haven't wasn't gonna going to not got get both all probably apparently maybe ok okay oh yes yeah yep no well hey hi lol omg haha wow this last morning evening night week month year monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december spring summer autumn fall winter that first later earlier here because since when while where why how if though although");
const PERSON = /^(?:sisters?|brothers?|parents?|mom|mum|mother|dad|father|husband|wife|boyfriend|girlfriend|son|daughter|kids?|child|children|cousins?|aunt|uncle|niece|nephew|grandma|grandpa|grandmother|grandfather|friends?|boss|manager|neighbou?rs?|coworkers?|colleagues?|roommates?|flatmates?|teacher|coach|landlord|landlady|guy|man|woman|girl|boy|people|couple|family|мама|мамочка|папа|сестра|сестренка|брат|братик|муж|жена|сын|дочь|дочка|бабушка|дедушка|дед|тетя|дядя|подруга|подружка|друг|друзья|родители|дети|начальник|начальница|сосед|соседи|соседка|коллега|коллеги|учитель|учительница|тренер|хозяин|хозяйка|парень|девушка|мужик|мужчина|женщина|мальчик|девочка|ребенок|племянник|племянница|внук|внучка)$/u;
const NO_NAME = /^(?:First|Last|Finally|Never|Always|Again|Once|Almost|Already|Later|Maybe|Perhaps|Still|Even|Got|Had|Was|Went|Been|Here|Another|Next|The|This|That|These|Those|There|Then|When|While|After|Before|Until|Since|Because|But|And|Or|So|If|It|What|Where|Who|How|Why|One|Two|Three|Four|Five|My|Our|His|Her|Their|Its|All|Both|Some|Every|No|Not|Now|Today|Yesterday|Tomorrow|Tonight|Just|Also|Yes|Yeah|Yep|Ok|Okay|Oh|Hey|Hi|Well|Lol|Omg|Haha|Wow|God|Everyone|Everybody|Nobody|Somebody|Someone|Yay|Damn|Shit|Sorry|Thanks|Good|Honey|Baby|Babe|Dear|Love|January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Facebook|Instagram|\p{Lu}\p{Ll}+ly)$/u;
/** All first names there are lists of: a sentence begins with a capital, whoever it begins with. */
let names: Set<string> | null = null;
const isFirstName = (word: string): boolean => (names ??= new Set(`${ru.NAMES_TEXT}\n${MORE_NAMES}`.toLowerCase().replace(/ё/gu, 'е').split(/[^\p{L}]+/u).filter((one) => one.length > 2 && !everyday(one)))).has(word);

/** A token of a sentence that may be somebody's name standing as the one who does it. */
function isNameAt(tokens: string[], i: number, knows: Knows): boolean {
  const word = tokens[i].replace(/[^\p{L}\p{M}'’-]/gu, '');
  const its = low(word);
  if (its.length < 2 || /['’]s$/u.test(word) || kinOf(its) !== null && !/^\p{Lu}/u.test(word)) return false;
  const capital = /^\p{Lu}\p{Ll}/u.test(word);
  if (!capital) return !everyday(its) && !BETWEEN.has(its) && its.length > 2 && knows.one(its) && (!ru.isCyrillic(its) || isFirstName(its));
  // "Stopped learning Finnish"
  if (NO_NAME.test(word) || (!knows.one(word) && !isFirstName(its) && (FORMS.has(its) || /(?:ed|ing)$/u.test(its)))) return false;
  if (!ru.isCyrillic(its)) return i > 0 ? !everyday(its) || knows.one(word) || isFirstName(its) : isFirstName(its) || knows.one(word) || !everyday(its);
  if (/(?:[уеюыи]|[ое][йм])$/u.test(its) && !isFirstName(its)) return false; // «Дану», «Даной»
  const first = i === 0 || /[.!?…:]$/u.test(tokens[i - 1]);
  return isFirstName(its) || knows.one(word) || (!first && !everyday(its) && !ru.SMALL.has(its));
}
const WRITER = /^(?:i|i'm|i've|i'd|i'll|im|ive|я)$/u;
const WE = /^(?:we|we're|we've|we'd|we'll|мы)$/u;
const READER = /^(?:you|u|you're|you've|you'd|ты|вы)$/u;
const THIRD = /^(?:he|she|they|he's|she's|they're|they've|он|она|они)$/u;
const SHE = /^(?:she|she's|она)$/u;
const TO_ONE = /^(?:me|us|him|her|them|меня|мне|нас|нам|его|ему|ее|ей|их|им)$/u;
const WHOSE = /^(?:my|our|мо[йяеи]|наш[аеи]?)$/u;
const HERS = /^(?:his|her|their|your|its|его|ее|их|тво[йяеи]|ваш[аеи]?|the|a|an|one|some|this|that|another|одна|один|одни|эта|этот|какая-то|какой-то)$/u;

/** Who a word is, when it can be the one who does it. */
function byAt(tokens: string[], i: number, knows: Knows): By | null {
  const word = low(tokens[i] ?? '');
  if (!word) return null;
  if (WRITER.test(word)) return { is: 'writer' };
  if (WE.test(word)) return { is: 'we' };
  if (READER.test(word)) return { is: 'reader' };
  if (THIRD.test(word)) return { is: 'third', she: /^(?:they|они|they're|they've)$/u.test(word) ? null : SHE.test(word) };
  const before = low(tokens[i - 1] ?? '');
  if (BEFORE.test(before)) return null;
  if (PERSON.test(word)) {
    const owner = tokens[i - 1] ?? '';
    if (WHOSE.test(before)) return BEFORE.test(low(tokens[i - 2] ?? '')) ? null : { is: 'kin', word, mine: true };
    if (/^(?:your|ur|тво[йяеи]|ваш[аеи]?)$/u.test(before)) return BEFORE.test(low(tokens[i - 2] ?? '')) ? null : { is: 'kin', word, mine: false };
    if (/['’]s[^\p{L}]*$/u.test(owner) || HERS.test(before)) return BEFORE.test(low(tokens[i - 2] ?? '')) ? null : { is: 'other' };
    return { is: 'kin', word, mine: true };
  }
  if (isNameAt(tokens, i, knows) && PERSON.test(before)) { const its = byAt(tokens, i - 1, knows); return its && { ...its, called: tokens[i].replace(/[^\p{L}\p{M}'’-]/gu, '') }; }
  if (isNameAt(tokens, i, knows)) return knows.me(tokens[i].replace(/[^\p{L}-]/gu, '')) ? { is: 'writer', word: 'me' } : { is: 'name', word: tokens[i].replace(/[^\p{L}\p{M}'’-]/gu, '') };
  return null;
}
/** "Priya and I", «Мы с Даной», "Hugo and Omar": everybody who is named together. */
function withThose(tokens: string[], i: number, one: By, knows: Knows): By[] {
  const all = [one];
  for (let n = i; n >= 2 && /^(?:and|&|и|or|или)$/u.test(tokens[n - 1].toLowerCase()); n -= 2) {
    const more = byAt(tokens, n - 2, knows) ?? (/^(?:me)$/u.test(low(tokens[n - 2])) ? { is: 'writer' } as By : null);
    if (!more) break;
    all.push(more);
  }
  return all;
}
/** After a name that does something: "Leo had", "Omar proposed". "A man with a van came, and the piano is sold" has nobody who sold it. */
const DOES = /^(?:went|got|came|took|made|said|told|left|found|bought|began|wrote|met|became|kept|gave|thinks?|\p{L}{2,}ed|\p{L}{3,}s)$/u;
const IS = /^(?:is|are|was|were|been|being|be|get|gets|got|getting)$/u;
const ENDS_CLAUSE = /[,;:\u2013\u2014(]$/u;

/** Who does it at one place of a sentence; null when the sentence doesn't show it. */
function byIn(tokens: string[], at: number, russian: boolean, asks: boolean, mind: boolean, passive: boolean, knows: Knows): By[] | null {
  const verb = low(tokens[at]);
  const form = russian ? formIn(verb) : null;
  if (form === 'second') return [{ is: 'reader' }];
  // «нашла работу»: a noun that ends as «пишу» does
  if (form === 'first') return /м$/u.test(verb) ? [{ is: 'we' }] : /(?:[тжчшщд]у|ию)$/u.test(verb) && at > 0 && !tokens.slice(Math.max(0, at - 4), at).some((one) => WRITER.test(low(one))) ? null : [{ is: 'writer' }];
  if (form === 'to do' || form === 'do it' || form === 'none') return null;
  // "the piano was sold": by whom isn't said, unless I ask what was done to me
  if (!russian && !passive && IS.test(low(tokens[at - 1] ?? '')) && !/ing$/u.test(verb)) return null;
  let clause = true; // still in the part of the sentence the verb stands in
  let full = false; // something else than small words stood between
  for (let i = at - 1; i >= Math.max(0, at - 14); i--) {
    const raw = tokens[i];
    const word = low(raw);
    if (ENDS_CLAUSE.test(raw) || !word) {
      // "Hugo, lost my keys again": he is only spoken to
      if (clause && !full && byAt(tokens, i, knows)?.is === 'name') { clause = false; continue; }
      if (full && !russian) return null;
      clause = false;
    }
    if (!russian && TO_ONE.test(word) && clause) return null; // "Omar asked me to move"
    const by = byAt(tokens, i, knows);
    if (by) {
      if (russian && by.is !== 'writer' && by.is !== 'we' && by.is !== 'reader' && !agrees(by, tokens[i], verb)) { full = true; continue; }
      // "Priya came home, lost the keys": hers, or mine
      if (!clause && by.is !== 'writer' && by.is !== 'we') return null;
      const next = low(tokens[i + 1]);
      if (!russian && full && /^(?:kin|name|other)$/u.test(by.is) && !BETWEEN.has(next) && !DOES.test(next)) return null;
      return withThose(tokens, i, by, knows);
    }
    if (!BETWEEN.has(word) && !(russian && !maybeSubject(tokens, i, verb))) full = true;
  }
  if (russian) for (let i = at + 1; i <= Math.min(tokens.length - 1, at + 2); i++) {
    if (ENDS_CLAUSE.test(tokens[i - 1]) || /[.!?…]$/u.test(tokens[i - 1])) break;
    const by = byAt(tokens, i, knows);
    if (by && (by.is !== 'name' || isFirstName(low(tokens[i])) || knows.one(low(tokens[i]))) && agrees(by, tokens[i], verb)) return [by];
  }
  if (full || asks) return null;
  // «переехали в Берген» leaves open who was with them
  if (russian) return form !== 'did' || /ло(?:сь)?$/u.test(verb) ? null : [{ is: /ли(?:сь)?$/u.test(verb) ? 'we' : 'writer' }];
  return PAST.test(verb) || (mind && baseOf(verb) === verb) ? [{ is: 'writer' }] : null;
}
/** «Дана потеряла», «брат потерял»: the ending of what was done goes with the one who did it. */
function agrees(by: By, token: string, verb: string): boolean {
  const one = verb.replace(/с[ья]$/u, '');
  if (!/л[аи]?$/u.test(one)) return true;
  if (by.is === 'third') return by.she === null ? /ли$/u.test(one) : by.she ? /ла$/u.test(one) : /л$/u.test(one);
  if (/ли$/u.test(one)) return true;
  const word = low(token);
  if (/^(?:друзья|родители|дети|соседи|коллеги|people)$/u.test(word)) return false;
  if (/^(?:папа|дедушка|дядя|мужчина)$/u.test(word)) return /л$/u.test(one);
  if (/[ая]$/u.test(word)) return by.is === 'name' ? /ла$/u.test(one) || isFirstName(word) : /ла$/u.test(one);
  return /л$/u.test(one) || (by.is === 'name' && !ru.isCyrillic(word)) || /^дочь$/u.test(word);
}
/** A Russian word before the verb that may be the one who does it, for all I know: «Коллега из Осло потеряла». */
function maybeSubject(tokens: string[], i: number, verb: string): boolean {
  const word = low(tokens[i]);
  if (word.length < 3 || BEFORE.test(low(tokens[i - 1] ?? '')) || ru.SMALL.has(word) || /^(?:вчера|сегодня|тогда|всегда|никогда|иногда|сначала|снова|дома|опять|наконец|наконец-то|потом|уже|еще|завтра|когда|зря|сама|сам|только|просто|вот|там|тут|здесь|так|как|раз|вечером|утром|днем|ночью|летом|зимой|осенью|весной|недавно|давно|случайно|быстро|внезапно|вдруг)$/u.test(word)) return false;
  const one = verb.replace(/с[ья]$/u, '');
  return /ла$/u.test(one) ? /[ая]$/u.test(word) : /л$/u.test(one) ? /[бвгджзйклмнпрстфхцчшщья]$/u.test(word) : /ли$/u.test(one) ? /[иыа]$/u.test(word) : /[^уюеой]$/u.test(word);
}

// ---------- whether it is them ----------

type Verdict = 'fits' | 'other' | null;
const begins = (word: string): string => (ru.isCyrillic(word) ? ru.latin(low(word)) : low(word)).slice(0, 3);
/** Whether the one who does it there is the one who is asked about. */
function isAsked(by: By, side: Side, asked: Asked, named: boolean): Verdict {
  const who = asked.by === 'me' || asked.by === 'we' ? null : asked.by;
  const mine = side.by === null;
  // the one who writes, and the one who reads
  if (by.is === 'writer' || by.is === 'reader') {
    const person = (by.is === 'writer') === mine ? null : mine ? side.to ?? undefined : side.by; // null for me, undefined for nobody known
    if (by.word === 'me') return who ? 'other' : 'fits';
    if (by.is === 'reader' && side.to === undefined) return null;
    if (person === undefined) return null;
    if (!who && asked.and) return person !== null && !isThem(person, asked.and) ? 'other' : null;
    if (!who) return person === null ? 'fits' : asked.by === 'we' ? null : 'other';
    // "when did my brother get sick" and Dana's "I got sick": nothing says that Dana is the brother
    return person !== null && (isThem(person, who) || (who.kin && !who.name && isTheirsIn(person, who))) ? 'fits' : 'other';
  }
  if (by.is === 'we') return who ? (!mine && isThem(side.by, who) ? 'fits' : null) : mine ? 'fits' : null;
  // in a chat of the two of us "she" is never the one I write with
  if (by.is === 'third') return !who || isThem(side.by, who) || isThem(side.to, who) ? 'other' : who.kin && by.she !== null && ((by.she && /^(?:dad|son|brother|husband|grandpa|nephew|uncle|grandson)$/u.test(who.kin)) || (!by.she && /^(?:mom|daughter|sister|wife|grandma|niece|aunt|granddaughter)$/u.test(who.kin))) ? 'other' : null;
  if (by.is === 'other') return 'other';
  const word = by.word as string;
  const whos = [who, asked.and].filter((one): one is Who => one !== null);
  if (by.is === 'kin') {
    // "my brother" is mine only when I say it, or somebody of my family does, and "your brother" when it is said to me
    const family = by.mine === false ? !mine : mine || (side.by ?? '').split(' ').some((one) => kinOf(one) !== null || kinWord(one) !== null);
    const { called } = by;
    if (called && whos.some((one) => isTheirs(called, one))) return 'fits';
    if (!whos.length) return asked.by === 'we' ? null : 'other';
    if (whos.some((one) => isTheirs(word, one))) return family ? 'fits' : whos.some((one) => one.kin && one.name && !isThem(side.by, one)) ? null : 'other';
    if (called) return whos.some((one) => one.kin) ? null : 'other';
    // Hugo may be the brother
    return family && whos.some((one) => !one.kin) ? (mine && whos.some((one) => isThem(side.to, one)) ? 'other' : null) : 'other';
  }
  if (!whos.length) return asked.by === 'we' ? null : 'other';
  if (whos.some((one) => isTheirs(word, one) || isThem(word, one) || (one.first ?? one.name) && begins(word) === begins(one.first ?? one.name ?? ''))) return 'fits';
  return named && who?.kin && !who.name ? null : 'other';
}

const ME_THERE = /^(?:me|us|my|mine|our|меня|мне|мной|нас|нам|нами|мо[йяеию]|моего|моей|моих|наш[аеиу]?|нашего|нашей|наших)$/u;
const YOU_THERE = /^(?:you|your|yours|u|ur|тебя|тебе|тобой|тво[йяеию]|твоего|твоей|вас|вам|вами|ваш[аеиу]?|вашего|вашей)$/u;
/** «Мне снился», «Зое нравится»: the one it happens to stands in another case, and with nobody there it is the one who writes. */
const HAPPENS = /^(?:при)?снил\p{L}+$|^снит\p{L}+$|^(?:по)?нрав\p{L}+$|^хоч\p{L}+ся$|^хотел\p{L}+сь$|^каж\p{L}+ся$/u;
const AT_ONES = /^(?:родил(?:ся|ась|ись|ось)|умер\p{L}*|сломал(?:ся|ась|ось|ись)|украли|пропал\p{L}*|потерял(?:ся|ась|ись|ось))$/u;
function happensTo(tokens: string[], at: number, verb: string, side: Side, asked: Asked): Verdict {
  const own = !HAPPENS.test(verb);
  for (let i = Math.max(0, at - 5); i < Math.min(tokens.length, at + 4); i++) {
    const word = low(tokens[i]);
    if (own && !/^у$/u.test(low(tokens[i - 1] ?? '')) && !(WHOSE.test(low(tokens[i - 1] ?? '')) || /^моей$|^моего$/u.test(low(tokens[i - 1] ?? '')))) continue;
    if (/^(?:мне|меня|нам|нас)$/u.test(word)) return isAsked({ is: /^н/u.test(word) ? 'we' : 'writer' }, side, asked, false);
    if (/^(?:тебе|тебя|вам|вас)$/u.test(word)) return isAsked({ is: 'reader' }, side, asked, false);
    if (/^(?:ему|него|ей|нее|им|них)$/u.test(word)) return isAsked({ is: 'third', she: /^(?:ей|нее)$/u.test(word) }, side, asked, false);
    const kin = kinOf(word);
    if (kin && i !== at) return isAsked({ is: 'kin', word, mine: true }, side, asked, false);
    if (i !== at && /^\p{Lu}\p{Ll}/u.test(tokens[i]) && (own || /[еюу]$/u.test(word)) && !everyday(word) && !ru.SMALL.has(word)) return isAsked({ is: 'name', word }, side, asked, false);
  }
  return own ? null : isAsked({ is: 'writer' }, side, asked, false);
}

/** Whether every place of a line that tells of what is asked has somebody else do it. */
export function anotherDid(asks: Asks, entry: Entry): boolean {
  const { knows = NOBODY } = asks;
  const asked = askedOf(asks);
  if (!asked) return false;
  const sides = sidesOf(entry);
  const russian = ru.isCyrillic(asked.verb);
  const base = baseOf(asked.verb);
  const thing = asks.things.find(({ has }) => has(asked.verb));
  const who = asked.by === 'me' || asked.by === 'we' ? null : asked.by;
  const giving = TO_WHOM.test(russian ? asked.verb : base);
  // the word itself, another word for it, or the word in my other language; "got it from Omar" is no "Omar gave it"
  const stem = Math.max(4, asked.verb.replace(/(?:л|ла|ли|ло|[еи]т|[уюая]т)(?:с[ья])?$/u, '').length);
  const its = (word: string, near: boolean): boolean => {
    if (ru.isCyrillic(word) !== russian) return near && !(giving && /^(?:g[eo]t|gave|took|дал|взял|получ)/u.test(word)) && !!thing?.has(word) && (!russian || PAST.test(word));
    if (near && giving) return false;
    if (russian ? word.slice(0, stem) === asked.verb.slice(0, stem) : baseOf(word) === base) return true;
    return near && !!thing?.has(word) && (russian || PAST.test(word) || OF_MIND.test(word));
  };
  for (const near of [false, true]) {
    let others = 0;
    let before = false; // the one asked about was named before
    for (const side of sides) for (const part of side.parts) {
      const quotable = who ? side.parts.join(' ') : '';
      const tokens = part.split(/\s+/u).filter(Boolean);
      for (const [at, token] of tokens.entries()) {
        const word = low(token);
        if (word.length < 2 || !its(word, near) || (ru.isCyrillic(word) && formIn(word) === 'none')) continue;
        const its_ = ru.isCyrillic(word);
        // "the lost keys", "was broken"
        if (!its_ && /^(?:the|a|an|my|his|her|our|your|their|this|that)$/u.test(low(tokens[at - 1] ?? ''))) continue;
        if (!its_ && !PAST.test(word) && !NOT_BARE.test(word) && at > 0 && !BEFORE_BARE.test(low(tokens[at - 1])) && !isNameAt(tokens, at - 1, knows) && !PERSON.test(low(tokens[at - 1])) && !ENDS_CLAUSE.test(tokens[at - 1])) continue;
        let verdict: Verdict;
        if (its_ && (HAPPENS.test(word) || AT_ONES.test(word))) verdict = happensTo(tokens, at, word, side, asked);
        else {
          const asking = /\?/u.test(tokens.slice(at).join(' '));
          const by = byIn(tokens, at, its_, asking, !its_ && OF_MIND.test(baseOf(word)), asked.passive, knows);
          // "Hugo got married on a boat!!", and then "married??"
          if (asking && others && by?.[0].is !== 'name' && by?.[0].is !== 'kin') continue;
          // "Omar said: “I moved to Bergen”", and «Дана Котова переехала» under a post may be said to her
          // and "did you sell it?" doesn't say that it was done
          if (!by || (asking && by[0].is !== 'name' && by[0].is !== 'kin') || (by[0].is !== 'name' && by[0].is !== 'kin' && by[0].is !== 'other' && /["“«]/u.test(quotable)) || (entry.kind === 'comment' && by[0].is === 'name' && at < 5)) return false;
          const all = by.map((one) => isAsked(one, side, asked, before));
          verdict = all.includes('fits') ? 'fits' : all.includes(null) ? null : 'other';
          // «потерял», where I ask what I «потеряла»
          if (verdict === 'fits' && its_ && by.length === 1 && by[0].is === 'writer' && otherSex(asked.verb, word)) verdict = 'other';
          // nobody is named there, and Omar was before: "Omar called. Lost his keys"; and May is a month and a name
          if (verdict === 'other' && by[0].is === 'writer' && who && (before || tokens.slice(0, at).some((one) => isTheirs(one.replace(/[^\p{L}'’-]/gu, ''), who))) && !tokens.slice(0, at).some((one) => WRITER.test(low(one)))) verdict = null;
          const end = tokens.findIndex((one, i) => i >= at && ENDS_CLAUSE.test(one));
          const clause = tokens.slice(at + 1, end < 0 ? tokens.length : end + 1).map(low);
          // "Mom sold our car", "I sold your car": it was mine too
          if (verdict === 'other' && !who && clause.slice(0, 4).some((one) => (side.by === null ? ME_THERE : YOU_THERE).test(one))) verdict = null;
          if (verdict === 'other' && who && (asked.to || TOGETHER.test(its_ ? word : baseOf(word))) && tokens.some((one) => isTheirs(one.replace(/[^\p{L}'’-]/gu, ''), who) || (side.by === null && isThem(side.to, who) && YOU_THERE.test(low(one))))) verdict = null;
          if (verdict === 'other' && !who && side.by !== null && (asked.to || (TOGETHER.test(its_ ? word : baseOf(word)) && by[0].is !== 'name' && by[0].is !== 'kin'))) verdict = null;
        }
        if (verdict !== 'other') return false;
        others += 1;
      }
      if (who) before ||= tokens.some((one) => isTheirs(one.replace(/[^\p{L}'’-]/gu, ''), who));
    }
    if (others) return true;
  }
  return ofAnothers(asks, asked, sides, knows, thing?.has);
}
const isTheirsIn = (text: string, who: Who): boolean => text.split(/[^\p{L}'’-]+/u).some((word) => word !== '' && isTheirs(word, who));

const MINE = /^(?:my|мо[йяеию]|моего|моей|моем|моему|моим|моих|моими)$/u;
const YOURS = /^(?:your|ur|тво[йяеию]|твоего|твоей|твоем|твоему|твоим|твоих)$/u;
const THEIRS = /^(?:his|her|their|его|ее|их)$/u;
/** "Where did Omar go on vacation" and "my vacation starts in Turku": nobody is said to do anything, and what is asked about is somebody else's. */
function ofAnothers({ q, things }: Asks, asked: Asked, sides: Side[], knows: Knows, verb?: (text: string) => boolean): boolean {
  const who = asked.by === 'me' || asked.by === 'we' ? null : asked.by;
  const words = q.split(' ');
  if (asked.to || asked.by === 'we' || (who && words.some((word, i) => (MINE.test(word) || /^our$/u.test(word)) && i !== who.from - 1 && i !== who.from))) return false;
  let others = 0;
  for (const { light, has } of things) {
    if (light || has === verb) continue;
    for (const side of sides) for (const part of side.parts) {
      const tokens = part.split(/\s+/u).filter(Boolean);
      for (const [i, token] of tokens.entries()) {
        if (!has(token)) continue;
        const [before, one] = [low(tokens[i - 1] ?? ''), low(tokens[i - 2] ?? '')];
        const own = [before, one].find((word) => MINE.test(word) || YOURS.test(word) || THEIRS.test(word));
        const name = /^(\p{Lu}\p{Ll}+)['’]s$/u.exec(tokens[i - 1] ?? '')?.[1];
        // "my brother's keys", "Omar took my bike": it is about them after all
        if (/['’]s$/u.test(tokens[i - 1] ?? '') && !name) return false;
        if (own && own === one && kinOf(before) !== null) return false;
        if (who ? tokens.some((word) => isTheirsIn(word, who)) || (side.by === null && isThem(side.to, who) && tokens.some((word) => READER.test(low(word)) || YOU_THERE.test(low(word)))) : tokens.some((word) => (side.by === null ? WRITER.test(low(word)) || WE.test(low(word)) || ME_THERE.test(low(word)) : READER.test(low(word)) || YOU_THERE.test(low(word))))) return false;
        const by: By | null = name ? (knows.me(name) ? { is: 'writer' } : { is: 'name', word: name }) : !own ? null : { is: MINE.test(own) ? 'writer' : YOURS.test(own) ? 'reader' : 'third' };
        if (!by || isAsked(by, side, asked, false) !== 'other') return false;
        others += 1;
      }
    }
  }
  return others > 0;
}
/** «Купила» and «купил» are two people. */
const otherSex = (a: string, b: string): boolean => { const [one, other] = [a, b].map((word) => /л(а?)(?:с[ья])?$/u.exec(word)?.[1]); return one !== undefined && other !== undefined && one !== other; };
/** Whom I know, once for a life. */
const KNOWN = new WeakMap<LeadLife['people'], Map<string, boolean>>();
export function knowing(life: LeadLife): Knows {
  let known = KNOWN.get(life.people);
  if (!known) KNOWN.set(life.people, (known = new Map()));
  const mine = life.me?.name ? firstOf(life.me.name) : '';
  return {
    one: (first) => {
      let is = known.get(first);
      if (is === undefined) known.set(first, (is = life.people.some(({ name, group }) => !group && sameName(firstOf(name), first))));
      return is;
    },
    me: (first) => !!mine && sameName(mine, first),
  };
}
