// What is over, by my own words, so that it never comes up by itself as if it weren't: someone who has died, or a pet
// ("Grandpa's funeral" in my calendar, "Rex died", «дедушка умер»), and what someone and I ended ("We broke up",
// "Divorced", "Leo moved out"). Without it Today would say "Grandpa turns 94", People "Write to Mom" and My 2027 "12 years
// since I got married" to someone who wrote the rest down and marked nothing. It only ever leaves something out. Nothing of it
// is said, kept or shown: a line can be read wrong, and where it isn't clear whom it means, more is left out, not less. "She
// is gone. I held her hand." names nobody: then it is whoever went silent around that day.
//
// The lines are my notes, calendar, posts, diary and Keep, what I wrote in my chats, never what others wrote there, and what
// I wrote on the app's own pages: a dread ("Mom's funeral"), a wish, something on my list, the line about a day (mine.ts).
//
// This is the one place that knows what I lost. `withDied` puts a silent mark on everyone it means, which everything that
// brings people up asks for (same.ts: maybeGone); `over` answers about a name or a date; `diedLately` says whether there was a
// death in the last three months. My lines are read once for a life, and my words on the app's pages only when one of
// them changed.
//
// Phone-only.

import { addDays } from './dates.ts';
import { kinOf, relationOf } from './kin.ts';
import type { Life, Note, Person } from './life.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { alsoCalled } from './people.ts';
import type { FileLife } from './readers.ts';
import { myMessages } from './said.ts';
import { maybeGoneKey } from './same.ts';
import { casefold } from './text.ts';
import { goneWhen } from './thisday.ts';
import { wordOf } from './names.ts';
import { CASES, deathIn, DROPS, formsOf, them, type Them } from './whose.ts';
import * as ru from './words.ts';

/** `fear`: I wrote it down as something I dread, which hasn't happened by itself. */
type Line = { day: string; text: string; chat: boolean; fear?: boolean };
/** A line about a death, read once and asked about everyone. `hint`: words that
 * tell of a death only when they went silent then ("Christmas without Mom"). `nobody`: it may be of someone it doesn't name. */
type Death = Line & { died: ((who: Them) => boolean) | null; farewell: Names; hint: Names; nobody: boolean };
type Names = ((forms: Set<string>) => boolean) | null;
/** A line about a parting. `names`: every name in it. `from`: whom it says I parted from, `maybe` who may be meant, each as a first
 * name and the word after it. `nobody`: it names no one ("We broke up"). `out`: somebody moved out, which ends something only
 * when we lived together. */
type Named = [first: string, last: string | null];
type Parting = Line & { names: string[]; from: Named[]; maybe: Named[]; nobody: boolean; out: boolean };
/** What some of my lines say: the deaths, by each word of such a line too, and the partings. */
type Said = { deaths: Death[]; byWord: Map<string, Death[]>; begin: Map<string, string[]>; parted: Parting[] };
export type Over = {
  /** Whether a line of mine says that they died. `names` are all they go by, and `alive` the last day they surely were: with
   * a message of theirs long after that line, it was about somebody else. */
  died: (names: string[], alive?: string) => boolean;
  /** Whether what a line of mine from that day tells of ("Met Leo", "Got married") has ended since. */
  ended: (day: string, text: string) => boolean;
};

const fold = (word: string) => casefold(word).replace(/ё/gu, 'е');
const wordsOf = (text: string) => text.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? [];

// ---------- someone who died ----------

/** What a line about a death or a parting has in it, in small letters: all my lines are searched for these at once, since a
 * phone reads twenty thousand of them one by one too slowly while the app opens. `IN_CHATS` for what I wrote in my chats. */
const IN_CHATS = `died|passed away|funeral|умер|сконча|погиб|похорон|не стало
|broke|break|split|divorc|separat|left me|dumped me|moved out|расст|разош|расход|развод|развож|развел|развёл|бросил|ушел от|ушёл от|ушла от|съехал`
  .replace(/\n/g, '').split('|');
const IN_MINE = [...IN_CHATS, ...`passed|memorial|burial|buried|death|lost|peace|rip|r.i.p|memory|goodbye|good bye|farewell|to sleep|put down|rainbow
|no longer|heaven|let |смерт|поминк|больше нет|прощай|памят|царств|усыпи|s over|re over|is over|are over|over between|called off
|gone|dead|ashes|the wake|eulogy|obituar|cremat|heartbeat|breathing|without |cancel|clearing|clear out|miscarr|stillb|dumped|ended |left|leaving|get over|got over|getting over|move on|moving on|прах|девять дней|9 дней|сорок дней|40 дней|без него|без нее|без неё|без |выкидыш|забыть|сердце`.replace(/\n/g, '').split('|')];
/** The places in a list of texts where one of the signs is. */
function signed(texts: string[], signs: string[]): Set<number> {
  const low = texts.map((text) => text.toLowerCase());
  const all = low.join('\n');
  const ends: number[] = [];
  let end = 0;
  for (const text of low) ends.push((end += text.length + 1));
  const out = new Set<number>();
  for (const sign of signs) {
    let line = 0;
    for (let at = all.indexOf(sign); at >= 0; at = all.indexOf(sign, ends[line])) {
      let high = ends.length - 1; // the first text that ends after this place
      while (line < high) {
        const middle = (line + high) >> 1;
        if (ends[middle] > at) high = middle;
        else line = middle + 1;
      }
      out.add(line);
    }
  }
  return out;
}

/** The look before a line is read in its pieces; in my chats only what can't be said of a game or a phone lightly. */
const A_DEATH = /died|gone|dead|ashes|the wake|eulogy|obituar|cremat|heartbeat|breathing|without |miscarr|stillb|passed|funeral|memorial|burial|buried|death|lost|peace|\brip\b|in (?:loving )?memory|goodbye|good bye|farewell|to sleep|put down|rainbow|no longer with us|heaven|let \S+ go|умер|сконча|погиб|похорон|смерт|поминк|не стало|больше нет|прощай|память|памяти|царств|усыпи|прах|(?:девять|9|сорок|40) дней|без |выкидыш|сердцебиени/iu;
const IN_CHAT = /died|passed away|funeral|умер|сконча|погиб|похорон|не стало/iu;
/** Words of leaving someone for good, with "@" where their name was. */
const FAREWELL = new RegExp(
  [
    '(?:good ?bye|farewell|rest in peace|rest easy|r\\.?i\\.?p\\.?)[,!.]? (?:to )?(?:(?:my|our|dear|sweet|beloved|old|little) )*@(?! at the )', '@[,!.]? (?:rest in peace|rest easy|r\\.?i\\.?p)(?!\\p{L})',
    'in (?:loving )?memory of (?:(?:my|our|dear|beloved) )*@', '(?:put|putting) @ (?:to sleep|down)', '(?:let|letting) @ go(?=[.,!]|$)', '@ (?:has |just |is )*(?:crossed|over) the rainbow bridge',
    '@ (?:is|was) (?:no longer with us|in heaven|put (?:to sleep|down))', '@ (?:has )?passed(?: on)?(?=[.,!]|$| (?:last|this|on|in|yesterday|today))',
    "@(?:'s| is| has)? (?:just |now |finally |really )*(?:gone(?=[.,!;:]|$| now| forever| too soon)|dead(?!\\p{L}))", "@'?s? (?:ashes|eulogy|obituary|cremation|wake|grave|headstone|coffin)(?!\\p{L})", '(?:ashes|eulogy|obituary) (?:of|for) (?:my )?@', 'прах @',
    'прощай,? @', '(?:светлая|вечная) память,? @', '(?<!\\p{L})памяти @', 'царств\\p{L}+ небесн\\p{L}+,? @', '@ больше нет(?=[.,!]|$)', 'больше нет @', '(?:усыпил[аи]?|усыпить) @', '@ (?:пришлось )?усыпи',
  ].join('|'),
  'iu',
);
/** Words that are said of a journey too, or of a move: "Christmas without Mom", "Clearing out Dad's flat", "Cancel Mom's phone". */
const HINT = new RegExp(
  [
    "(?:christmas|birthday|new year(?:'s)?(?: eve)?|thanksgiving|easter|life|first \\p{L}+) without (?:my )?@", "(?:(?:clear|clearing|cleared|empty|emptying|sort|sorting) (?:out |through )?(?:my )?@'?s?|@'?s?) (?:\\p{L}+ )?(?:flat|apartment|house|home|room|things|clothes|closet|papers) (?:to |is |are )?(?:clear|empt|sort|pack)|(?:clear|clearing|cleared|empty|emptying|sort|sorting) (?:out |through )?(?:my )?@'?s? (?:\\p{L}+ )?(?:flat|apartment|house|home|room|things|clothes|closet|papers)",
    "cancel(?:ing|led)? (?:my )?@'?s? (?:\\p{L}+ )?(?:phone|account|number|pension)", '(?:miss|missing) (?:my )?@ (?:so much|every day|forever)', '@ back(?=[.,!]|$)', '(?:see|hug|talk to|hear) (?:my )?@ (?:one more time|once more|again)',
    '(?:праздник|рождеств\\p{L}*|день рождения|новый год|перв\\p{L}+ \\p{L}+|жизнь) без @',
  ].join('|'),
  'iu',
);
/** What each of them has besides the name. */
const A_FAREWELL = /gone|dead|ashes|eulogy|obituar|cremat|wake|grave|headstone|coffin|прах|good ?bye|farewell|rest in peace|rest easy|r\.?i\.?p|memory of|to sleep|down|let(?:ting)? \S+ go|rainbow bridge|no longer with us|in heaven|passed|прощай|памят|царств|больше нет|усыпи/iu;
const A_HINT = /without|clear|empt|sort|cancel|miss| back| again| more|без /iu;
function farewellIn(text: string, words: RegExp, first: RegExp): Names {
  if (!first.test(text)) return null;
  const parts = text.split(/([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*)/u); // the words are at the odd places
  const low = parts.map((part, i) => (i % 2 ? fold(part) : ''));
  return (forms) => words.test(parts.map((part, i) => (i % 2 && forms.has(low[i]) ? '@' : part)).join(''));
}

/** A death with nobody named, as people write it: "She is gone. I held her hand.", "The funeral is on Tuesday", «Её больше нет». */
const NOBODY = new RegExp(
  `(?<!\\p{L})(?:${[
    "(?:he|she|they)(?:'s| is| are| has| have| was)? (?:just |now |finally |really |already |been |peacefully )*(?:gone(?=[.,!;:]|$| now| forever| from us| too soon)|dead|died|passed(?: away| on)?(?=[.,!;:]|$| (?:away|last|this|on|in|at|yesterday|today|peacefully))|no longer with us|at peace|in heaven)",
    '(?:lost|buried|(?:said|say|saying) goodbye to|goodbye to) (?:him|her|them)(?=[.,!;:]|$| (?:today|yesterday|last|this|on|at)(?!\\p{L}))', '(?:(?:his|her|their|the) )?(?:funeral|burial|cremation|eulogy|obituary)', '(?:his|her|their|the) (?:wake(?![ -]up)|ashes|grave|headstone|coffin|last breath)',
    'time of death', "(?:stopped|no longer) breathing", "(?:his|her) heart (?:has )?stopped", "(?:christmas|birthday|new year(?:'s)?(?: eve)?|thanksgiving|easter|life|first \\p{L}+) without (?:him|her|them)",
    '(?:его|ее) (?:больше|уже) нет', '(?:его|ее) не стало', 'не стало (?:его|ее)', '(?:он|она) (?:\\p{L}+ )?(?:умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|ушла? из жизни)', 'похорон(?:ы|ах|или|ила?|ить)', 'поминк\\p{L}+', '(?:девять|9|сорок|40) дней(?! назад)', 'прах',
    '(?:праздник|рождество|день рождения|новый год|перв\\p{L}+ \\p{L}+|жизнь) без (?:него|нее)',
  ].join('|')})(?!\\p{L})`,
  'iu',
);
/** A child who wasn't born. Nobody in my chats is meant, and it is a death all the same. */
const A_CHILD = /(?<!\p{L})(?:(?:lost|losing) (?:the|our|my|a) (?:baby|pregnancy)|miscarr\p{L}*|stillb\p{L}+|no heartbeat|выкидыш\p{L}*|нет сердцебиения|потерял[аи]? (?:ребенка|малыша))(?!\p{L})/iu;
/** Made up, dreamed or on a screen. */
const NOT_REAL = /(?<!\p{L})(?:dream\p{L}*|nightmares?|films?|movies?|book|novel|episode|season|series|character|game|приснил\p{L}*|снил\p{L}*|сон|фильм\p{L}*|сериал\p{L}*|книг\p{L}*|серия|игр[аеы])(?!\p{L})/iu;

// ---------- what someone and I ended ----------

const PART = "(?:(?:broke|break|breaking|broken|split|splitting) up|break-?up|split (?:from|with)|separated|separating|separation|divorc\\p{L}*|left me|dumped me|(?:we're|we are|it's|it is) over|over between us|called off (?:the|our) (?:wedding|engagement)|no longer together|расста(?:лись|лся|лась|ться|юсь|[её]мся|вани\\p{L}*)|разошлись|расходимся|развод\\p{L}*|развожусь|разв[её]л(?:ись|ся|ась)|бросил[аи]? меня|уш(?:[её]л|ла) от меня)(?!\\p{L})";
const PARTED = new RegExp(`(?<!\\p{L})${PART}`, 'iu');
const MINE = /(?<!\p{L})(?:i|i'm|i've|we|we're|we've|me|my|us|our|я|мы|меня|мне|нас|нам|мой|мо[её]го|моем|наш\p{L}*)(?!\p{L})/iu;
/** Whether a line tells of a parting, anyone's: "Tom left me", "Anna got divorced". */
export const ofParting = (text: string): boolean => PARTED.test(text.replace(/[’‘]/gu, "'"));
/** "Divorced", "Broke up with Tom", «Расстались»: the line itself begins with it. */
const BARE = new RegExp(`^\\W*(?:(?:officially|finally|just|the|a|today|and|so|got|getting|снова|наконец|все|всё) )*${PART}`, 'iu');
/** Somebody else's: "her divorce", "Anna's breakup", "my parents are getting divorced". */
const THEIRS = new RegExp(`(?<!\\p{L})(?:(?:his|her|their|your|его|е[её]|их|твой|твоего|\\p{L}+['’]s) (?:\\p{L}+ )?|(?:my|our|мо[йяи]|наши?) (?!(?:husband|wife|boyfriend|girlfriend|partner|ex|муж|жена|парень|девушка|${PART}))\\p{L}+ (?:\\p{L}+ ){0,3})${PART}`, 'iu');
/** "Broke up the old shelf". */
const A_THING = /(?<!\p{L})(?:broke|break|breaking|split|splitting) up (?:the|a|an|some|those|these)(?!\p{L})/iu;
/** In a chat only in so many words. */
const TOLD = /(?<!\p{L})(?:(?:we|i|he|she)(?:'ve|'re|'m|'s| have| has| are| just| finally| officially| both| had| got)* (?:broke|broken|split|breaking) up|and i (?:just |finally |have |are )*(?:broke|broken|split|breaking) up|i'?m (?:getting )?divorced|(?:i'm|we're|i am|we are) getting a divorce|we(?:'re| are) (?:getting )?(?:divorced|divorcing|separated)|(?:my|our) (?:divorce|break-?up|separation)|left me(?! (?:a|an|the|some|with|on|in|at|to|alone)(?!\p{L}))|dumped me|мы (?:\p{L}+ )?(?:расстались|развелись|разводимся|разошлись|расходимся)|я (?:\p{L}+ )?(?:развожусь|разв[её]л\p{L}+|рассталась|расстался)|(?:мой|наш) развод|бросил[аи]? меня|уш(?:[её]л|ла) от меня)(?!\p{L})/iu;

/** A line of someone and me: how we met, moved in, married. */
const OF_LOVE = /(?<!\p{L})(?:met|married|engaged|engagement|together|moved in|wedding|(?:first|1st) (?:date|kiss)|our|we|anniversary|познакомил\p{L}*|встретил\p{L}*|замуж|женил\p{L}*|поженил\p{L}*|расписал\p{L}*|свадьб\p{L}*|съехал\p{L}*|годовщин\p{L}*|вместе|мы|наш\p{L}*)(?!\p{L})/iu;
/** The one it is with. */
const WITH = /(?:[Mm]oved in with|[Mm]arried|[Ee]ngaged to|[Tt]ogether with|(?:date|kiss|wedding|anniversary) with|[Сс]ъехал\p{L}* с|замуж за|[Жж]енил\p{L}* на|[Пп]омолвлен\p{L}* с|[Сс]вадьб\p{L}* с) (\p{Lu}\p{L}+)/u;
const NOT_NAMES = /^(?:i|january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|christmas|new|year|easter)$/iu;

/** Everyone a line of mine names: with a name, or a family word as "Grandpa". */
export const whoIn = (text: string): string[] => [...namesIn(text), ...wordsOf(text).flatMap((word) => kinOf(word) ?? [])];
/** The same for the name a line begins with: "Rex learned to swim". */
const allIn = (text: string): string[] => [...new Set(whoIn(`… ${text.replace(/[.!?:\n]+/gu, ',')}`))];

/** The names in a line: words with a capital letter that don't begin a sentence, or that "and I" follows. */
function namesIn(text: string): string[] {
  const out: string[] = [];
  for (const found of text.matchAll(/(?<!\p{L})(\p{Lu}\p{L}+)(\s+(?:and|&)\s+I(?!\p{L}))?/gu)) {
    const begins = /(?:^|[.!?:]\s+|\n)["“«(]?$/u.test(text.slice(0, found.index));
    if ((!begins || found[2]) && !NOT_NAMES.test(found[1]) && !kinOf(found[1])) out.push(fold(found[1]));
  }
  return out;
}
const russian = new Map<string, string>(); // a name in Russian letters: the same few are compared again and again
function inRussian(name: string): string {
  let out = russian.get(name);
  if (out === undefined) russian.set(name, (out = ru.isCyrillic(name) ? name : fold(ru.cyrillic(name))));
  return out;
}
/** Whether two names are the same, in either alphabet and in any case of Russian: "Tom" and «Томом». */
const alike = (a: string, b: string): boolean => {
  if (a === b) return true;
  if (!ru.isCyrillic(a) && !ru.isCyrillic(b)) return false;
  const [x, y] = [inRussian(a), inRussian(b)];
  return Math.min(x.length, y.length) > 2 && (x.startsWith(y.slice(0, Math.max(3, y.length - 1))) || y.startsWith(x.slice(0, Math.max(3, x.length - 1))));
};
const share = (a: string[], b: string[]) => a.some((one) => b.some((other) => alike(one, other)));

// whom I parted from, by where the name stands: "Leo and I broke up", "Broke up with Leo Hart", «Мы с Лёшей расстались»
const NAME = "(\\p{L}[\\p{L}-]+)(?: (\\p{Lu}[\\p{L}-]+))?";
const BETWEEN = "(?:'(?:ve|re|s|d)|[ ,]+|have|has|had|are|were|is|was|just|finally|officially|both|now|really|decided to|наконец|вчера|сегодня|окончательно|уже)*";
const PART_ANY = new RegExp(`(?<!\\p{L})${PART}`, 'giu');
const AND_I = new RegExp(`(?:(?<!\\p{L})(\\p{Lu}[\\p{L}-]+) )?(?<!\\p{L})(\\p{L}[\\p{L}-]+) (?:and|&) (?:I|i|me)(?!\\p{L})${BETWEEN}$`, 'u');
const I_AND = new RegExp(`(?<!\\p{L})(?:(?:[Mm]e|I|i) and|(?:[Мм]ы|[Яя]) (?:со?|и)) ${NAME}${BETWEEN}$`, 'u');
const RIGHT_BEFORE = new RegExp(`(?<!\\p{L})${NAME}${BETWEEN}$`, 'u');
const WITH_AFTER = new RegExp(`^(?: up| off| things)?,? (?:with|from|between me and|со?|от) ${NAME}`, 'u');
const BY_THEM = /^(?:left me|dumped me|бросил|уш)/iu; // what the one named before it did
/** Other ways to say it, with the name right after. */
const SAID_SO = /(?<!\p{L})(?:[Dd]ivorc(?:ed|ing)|[Dd]umped|(?:[Bb]roke|[Bb]reaking) (?:it|things) off with|[Ee]nd(?:ed|ing) (?:it|things) with|[Cc]alled (?:it|things) off with|(?:[Oo]ver|[Ff]inished|[Dd]one|[Tt]hrough) with|[Ll]eaving|(?:[Gg]et|[Gg]etting|[Gg]ot|[Bb]e|[Bb]eing) over|(?:[Mm]ove|[Mm]oving|[Mm]oved) on from|[Зз]абыть) (\p{Lu}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))?(?!['’]s)(?=[.,!;:]|$| (?:for good|today|yesterday|last|this|is|was|has))/gu;
const LEFT = /(?<!\p{L})(\p{Lu}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))? (?:has |had |is |just |finally )*(?:left(?=[.,!;:]|$| for good)|leaving me|leaves me|walked out|is gone(?=[.,!;:]|$))|(?<!\p{L})[Ll]eft (\p{Lu}[\p{L}-]+)(?=[.,!;:]|$| for good)/gu;
const MOVED_OUT = /(?<!\p{L})(?:(\p{Lu}[\p{L}-]+)(?: (\p{Lu}[\p{L}-]+))?|[Mm]y (?:husband|wife|boyfriend|girlfriend|partner|fianc[eé]e?)|[Мм]о[йя] (?:муж|жена|парень|девушка)|[Hh]e|[Ss]he|[Оо]на?)(?:'s| has| had| is| just| finally| наконец| вчера| сегодня)* (?:moved out|moving out|съехала?(?!\p{L})(?! с))/gu;
const A_PRONOUN = /^(?:he|she|they|we|you|it|him|her|his|their|my|our|the|this|that|and|then|when|so|no|today|yesterday|он|она|они|мы|ты|вы|его|ее|их|мой|моя|моего|моей|наш|наша|это|вчера|сегодня|потом|когда|нет)$/iu;
const AND_US = /(?:and|&|и) $/u;

function partingIn(line: Line, ours: string[]): Parting | null {
  const from: Named[] = [];
  const maybe: Named[] = [];
  let [out, named] = [false, false];
  const put = (to: Named[], first: string | undefined, last?: string) => {
    if (!first || NOT_NAMES.test(first) || A_PRONOUN.test(fold(first))) return;
    to.push([fold(first), last ? fold(last) : null]);
    if (to === from && /^\p{Lu}/u.test(first)) named = true;
  };
  for (const text of ours) for (const found of text.matchAll(PART_ANY)) {
    const before = text.slice(0, found.index);
    const after = WITH_AFTER.exec(text.slice(found.index + found[0].length)) ?? (/(?:from|with)$/iu.test(found[0]) ? new RegExp(`^ ${NAME}`, 'u').exec(text.slice(found.index + found[0].length)) : null);
    const and = AND_I.exec(before);
    const me = I_AND.exec(before);
    if (after) put(from, after[1], after[2]);
    if (and) {
      if (and[1]) put(from, and[1], and[2]);
      put(from, and[2]);
    }
    if (me) put(from, me[1], me[2]);
    const by = BY_THEM.test(found[0]) ? RIGHT_BEFORE.exec(before) : null;
    if (by) put(from, by[1], by[2]);
  }
  if (!line.chat) {
    for (const [, first, last] of line.text.matchAll(SAID_SO)) put(from, first, last);
    for (const [, first, last, whom] of line.text.matchAll(LEFT)) put(maybe, first ?? whom, last);
    for (const found of line.text.matchAll(MOVED_OUT)) {
      if (AND_US.test(line.text.slice(0, found.index))) continue; // "Mom and Dad moved out"
      out = true;
      put(from, found[1], found[2]);
    }
  }
  if (!ours.length && !from.length && !maybe.length && !out) return null;
  const names = namesIn(ours.join(' '));
  for (const one of names) if (!from.some((named) => named.includes(one))) maybe.push([one, null]);
  return { ...line, names: ours.length ? names : from.map(([first]) => first), from, maybe, nobody: !named && (ours.length > 0 || out), out: out && !ours.length };
}

/** The last day of a time known by its month or year, and its first. */
const endOf = (day: string) => (day.length === 10 ? day : day.length === 7 ? `${day}-28` : `${day.slice(0, 4)}-12-31`);
const startOf = (day: string) => (day.length === 10 ? day : day.length === 7 ? `${day}-01` : `${day.slice(0, 4)}-01-01`);
const SOON = 30; // days: a last message can come in after the line, from their phone or as mine to them

// ---------- reading my lines ----------

type One = { death: Death | null; parting: Parting | null };
function readOne(one: Line): One {
  const { chat, fear } = one;
  const line = { ...one, text: one.text.replace(/[’‘]/gu, "'") };
  const { text } = line;
  let death: Death | null = null;
  // "Mom's death", on the page for what I dread, is a fear; "Mom's funeral" isn't
  if ((chat ? IN_CHAT.test(text) : A_DEATH.test(text) || A_HINT.test(text)) && !(fear && /(?<!\p{L})(?:death|dying|dies?|смерт\p{L}*|умр[её]т)(?!\p{L})/iu.test(text))) {
    const low = text.replace(/ё/gu, 'е');
    const nobody = !chat && !NOT_REAL.test(text) && NOBODY.test(low);
    death = { ...line, died: deathIn(text), farewell: chat ? null : farewellIn(text, FAREWELL, A_FAREWELL), hint: chat ? null : farewellIn(text, HINT, A_HINT), nobody };
    if (!death.died && !death.farewell && !death.hint && !nobody && !A_CHILD.test(low)) death = null;
  }
  if (chat && !TOLD.test(text)) return { death, parting: null };
  const ours = chat ? [text] : text.split(/(?<=[.!?;])\s+|\n+/u).filter((part) => PARTED.test(part) && !THEIRS.test(part) && !A_THING.test(part) && (MINE.test(part) || BARE.test(part)));
  return { death, parting: partingIn(line, ours) };
}

function together(ones: Iterable<One>): Said {
  const out: Said = { deaths: [], byWord: new Map(), begin: new Map(), parted: [] };
  for (const { death, parting } of ones) {
    if (parting) out.parted.push(parting);
    if (!death) continue;
    out.deaths.push(death);
    for (const word of new Set(wordsOf(death.text).map(fold))) {
      const list = out.byWord.get(word);
      if (list) list.push(death);
      else out.byWord.set(word, [death]);
    }
  }
  // the Russian words of those lines by how they begin: a name has other endings there, or stands in the other alphabet
  for (const word of out.byWord.keys()) {
    if (!ru.isCyrillic(word)) continue;
    const list = out.begin.get(word.slice(0, 2));
    if (list) list.push(word);
    else out.begin.set(word.slice(0, 2), [word]);
  }
  return out;
}

/** The lines of a whole life: only those with one of the signs in them are read. */
function readLines(lines: Line[], chats: Line[]): Said {
  const found = (all: Line[], signs: string[]) => (all.length ? [...signed(all.map(({ text }) => text), signs)].map((at) => all[at]) : []);
  return together([...found(lines, IN_MINE), ...found(chats, IN_CHATS)].map(readOne));
}

/** The words of those lines that may be this name. */
function like({ byWord, begin }: Said, name: string): string[] {
  const low = fold(name);
  const same = byWord.has(low) ? [low] : [];
  if (!begin.size) return same;
  const there = inRussian(low);
  const stems = [there.slice(0, Math.max(2, there.length - 1)), DROPS.get(there)].filter((stem) => stem !== undefined);
  for (const stem of stems) for (const word of begin.get(stem.slice(0, 2)) ?? []) if (word !== low && word.startsWith(stem) && word.length <= there.length + 2) same.push(word);
  return same;
}

/** Every line that says they died, by any of these names, and those that only may (`hint`). */
function deathsOf(said: Said, names: string[]): { sure: Death[]; hints: Death[] } | null {
  if (!said.byWord.size) return null;
  const words = names.map(wordOf);
  if (!words.some((word) => kinOf(word) !== null) && !names.some((name) => wordsOf(name).some((word) => like(said, word).length))) return null;
  const who = them(names);
  // as my lines write it: without a capital letter, or in the other alphabet with an ending of its own («Игоря» for Igor)
  for (const form of words.filter((word) => kinOf(word) === null && !ru.isCyrillic(word)).flatMap((word) => like(said, word))) for (const one of CASES) who[one].add(form);
  const forms = new Set(formsOf(who));
  for (const form of forms) who.small.add(form);
  const about = [...new Set([...forms].flatMap((form) => said.byWord.get(form) ?? []))];
  const sure = about.filter((line) => line.died?.(who) || line.farewell?.(forms));
  return { sure, hints: about.filter((line) => !sure.includes(line) && line.hint?.(forms)) };
}

/** Whether a line about a death is about somebody it doesn't name. */
const ofNobody = (said: Said, death: Death): boolean => death.nobody && !hasName(said, death);
const named = new WeakMap<Death, boolean>();
/** Whether it names who died. */
function hasName(said: Said, death: Death): boolean {
  let is = named.get(death);
  if (is === undefined) named.set(death, (is = allIn(death.text).some((name) => !A_PRONOUN.test(name) && deathsOf(said, [name])?.sure.includes(death) === true)));
  return is;
}

// ---------- my words on the app's pages ----------

const A_DAY = /^\d{4}(?:-\d\d(?:-\d\d)?)?$/;
/** What I wrote down on the app's own pages, each with the day I wrote it. What has no day of its own is left out. */
function pageLines(mine: Mine): Line[] {
  const out: Line[] = [];
  const add = (day: string | undefined, text: string, fear = false) => {
    if (day && A_DAY.test(day) && text.trim()) out.push({ day, text, chat: false, ...(fear ? { fear } : {}) });
  };
  for (const key of Object.keys(mine)) {
    const page = /^(dread|wish|chore|story|day|chapter):(.+?)(?::(text|line|step|name))?$/su.exec(key);
    if (!page) continue;
    const [, kind, id, part] = page;
    if (kind === 'day') add(id, mine[key]);
    else if (!part) continue;
    else if (kind === 'chapter') add(`${id.slice(0, 4)}-12-31`, mine[key]);
    else add((part === 'line' && mine[`${kind}:${id}:day`]) || mine[`${kind}:${id}:on`], mine[key], kind === 'dread' && part === 'text');
  }
  return out;
}

// ---------- all of it ----------

/** Lines of two people: when we got together, and with whom. */
type Loves = { all: { day: string; title: string; names: string[] }[]; partners: string[] };
const TOGETHER = /(?<!\p{L})(?:together|moved in|living with|married|engaged|engagement|wedding|anniversary|замуж|женил\p{L}*|поженил\p{L}*|расписал\p{L}*|свадьб\p{L}*|съехал\p{L}* с|годовщин\p{L}*|вместе)(?!\p{L})/iu;
const LIVED = /(?<!\p{L})(?:moved in|living (?:with|together)|married|съехал\p{L}*|замуж|женил\p{L}*|живем вместе)(?!\p{L})/iu;

/** `words`: what I wrote on the app's pages, and `ones` each line of it as it was read; `sad`, the lines that tell of a loss. */
type Had = { said: object | null; own: Said; loves: Loves; over: Over; words: string; ones: Map<string, One>; sad: string; typed: Said; both: Over; marks: { of: string; out: Mine } | null };
const had = new WeakMap<Life, Had>();
const NOTHING: Said = { deaths: [], byWord: new Map(), begin: new Map(), parted: [] };

/** My lines, read once for a life. `files` has my messages. */
function readLife(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null): Had {
  const known = had.get(life);
  if (known && (!files || known.said === files.replies)) return known;
  const notes: Note[] = [...life.years.flatMap((year) => year.yearNotes), ...[...life.months.values()].flatMap((month) => month.notes)];
  const lines: Line[] = notes.map(({ date, title, note }) => ({ day: date, text: note ? `${title}. ${note}` : title, chat: false }));
  for (const month of life.months.values()) {
    for (const [day, text] of [...month.calendar, ...month.diary, ...month.kept]) lines.push({ day, text, chat: false });
    for (const [day, , text] of month.posts) lines.push({ day, text, chat: false });
  }
  const own = readLines(lines, files ? myMessages(files).map(([day, , , text]) => ({ day, text, chat: true })) : []);
  const loves: Loves = { all: [], partners: [] };
  for (const { date, title } of notes) {
    if (!OF_LOVE.test(title)) continue;
    loves.all.push({ day: date, title, names: namesIn(title) });
    const [, name] = WITH.exec(title) ?? [];
    if (name && !kinOf(name)) loves.partners.push(fold(name));
  }
  const over = overOf([own], loves);
  const now: Had = { said: files?.replies ?? null, own, loves, over, words: '', ones: new Map(), sad: '', typed: NOTHING, both: over, marks: null };
  had.set(life, now);
  return now;
}

/** The same with what I wrote on the app's pages: a line is read again only when it changed, and all is put together again only
 * when one that tells of a loss did. `mine` changes with every letter I type anywhere. */
function readBoth(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null, mine: Mine): Had {
  const now = readLife(life, files);
  const lines = pageLines(mine);
  const keys = lines.map(({ day, text, fear }) => `${day}${fear ? '!' : ' '}${text}`);
  const words = keys.join('\n');
  if (words === now.words) return now;
  now.words = words;
  now.ones = new Map(lines.map((line, i) => [keys[i], now.ones.get(keys[i]) ?? readOne(line)]));
  const sad = [...now.ones].filter(([, { death, parting }]) => death || parting);
  const of = sad.map(([key]) => key).join('\n');
  if (of !== now.sad) {
    now.sad = of;
    now.typed = together(sad.map(([, one]) => one));
    now.both = sad.length ? overOf([now.own, now.typed], now.loves) : now.over;
  }
  return now;
}

/** Whether somebody moved out of a home we had together: a note says that we moved in, with them or with nobody named. */
const livedTogether = (end: Parting, { all }: Loves): boolean =>
  all.some(({ day, title, names }) => day <= end.day && LIVED.test(title) && (!names.length || !end.from.length || share(names, end.from.map(([first]) => first))));

function overOf(said: Said[], loves: Loves): Over {
  const parted = said.flatMap((one) => one.parted).filter((end) => (end.out ? livedTogether(end, loves) : end.from.length > 0 || end.names.length > 0 || PARTED.test(end.text)));
  const answers = new Map<string, boolean>();
  return {
    died(names, alive = '') {
      const key = `${names.join('\n')}\n${alive}`;
      let is = answers.get(key);
      if (is === undefined) {
        is = said.some((one) => deathsOf(one, names)?.sure.some((line) => addDays(endOf(line.day), SOON) >= endOf(alive || '0001-01-01')));
        answers.set(key, is);
      }
      return is;
    },
    ended(day, text) {
      if (!parted.length) return false;
      const names = namesIn(text);
      const love = OF_LOVE.test(text) && !wordsOf(text).some((word) => kinOf(word));
      return parted.some((end) => {
        if (end.day < day) return false;
        const same = share(names, end.names) || (!end.chat && share(names, end.from.map(([first]) => first)));
        // someone it names stays when the end was with another one; who isn't named may be anybody
        if (names.length && !same && (end.names.length || !love || (end.chat && !share(names, loves.partners)))) return false;
        if (!names.length && !love) return false;
        return !loves.all.some((later) => later.day > end.day && (names.length ? share(names, later.names) : false));
      });
    },
  };
}

/** What my lines say is over; worked out once for a life. `files` has my messages; with `mine` it knows what I wrote on the
 * app's pages too, as when "Mom's funeral" stands only among what I dreaded. */
export const over = (life: Life, files: Pick<FileLife, 'replies' | 'said'> | null = null, mine: Mine | null = null): Over => (mine ? readBoth(life, files, mine).both : readLife(life, files).over);

// ---------- who isn't brought up any more ----------

const PARTNER = /^(?:(?:my|our|мо[йяюе]\p{L}*|the) )?(?:(?:dear|beloved|lovely|любим\p{L}+) )?(?:husband|hubby|wife|boyfriend|bf|girlfriend|gf|partner|fianc[eé]e?|муж|жена|парень|девушка|партн[её]р|жених|невеста)(?!\p{L}|['’-])(?! of)/iu;
const LATE = /^(?:(?:my|our|мо[йяюе]\p{L}*) )?(?:late (?!night|shift)\p{L}|покойн)|(?<!\p{L})(?:died|passed away|умер(?:ла)?|не стало)(?!\p{L})/iu;
const WHOSE = /(?<!\p{L})(?:whose|чей|чья|у котор\p{L}+)(?!\p{L})/iu;

const FAMILY_BEFORE = 365; // days: a last message this long before "She is gone" may be hers
const OTHERS_BEFORE = 90;
const AFTER = 14; // days: mine to their phone, or theirs that came late
const APART_BEFORE = 180;
const APART_AFTER = 60; // days: what is still written after a parting
const A_YEAR = 365;
const SEEN = 10; // days before my chats end: a silence shorter than this is none, with family
const SEEN_OTHERS = 60; // and with a friend, whom I may write to once a month

/** Whether someone went silent around a day while my chats with others went on. `end` is the last day of all of them. */
const silentAround = ({ last }: Person, day: string, before: number, after: number, end: string, seen = SEEN_OTHERS): boolean =>
  last >= addDays(startOf(day), -before) && last <= addDays(endOf(day), after) && last <= addDays(end, -seen);
/** Whether nobody can tell yet: my chats end around that day, and theirs with them. */
const maySilent = ({ last }: Person, day: string, end: string): boolean => last > addDays(end, -SEEN) && last <= addDays(endOf(day), 2) && endOf(day) >= addDays(end, -SEEN) && startOf(day) <= addDays(end, SOON);

const SHE = new Set(['Mom', 'Grandma', 'Sister']);
const HE = new Set(['Dad', 'Grandpa', 'Brother']);
/** Whether a line that says only "she" or only "he" can't be about this one of my family. */
function another(line: string, kin: string | null | undefined): boolean {
  if (!kin) return false;
  const [she, he] = [/(?<!\p{L})(?:she|her|она|е[её]|не[её])(?!\p{L})/iu.test(line), /(?<!\p{L})(?:he|his|him|он|его|него)(?!\p{L})/iu.test(line)];
  return she !== he && (she ? HE : SHE).has(kin);
}

/** Whether we still write, more than a year after a day: then what was over is something else by now, and they come up like others. */
function writeStill(life: Life, person: Person, day: string, end: string): boolean {
  if (person.last < addDays(end, -3 * SOON)) return false;
  const from = addDays(endOf(day), A_YEAR).slice(0, 7);
  let months = 0;
  for (const [month, { talk }] of life.months) if (month >= from && talk.some(([name]) => name === person.name)) months += 1;
  return months >= 6;
}

/** What my lines say of someone in my chats: 'died'; or 'over', when we parted or they may be the one a line doesn't name. */
function lostOf(life: Life, person: Person, mine: Mine, { own, typed, loves, both }: Had, end: string, known: (day: string) => boolean): 'died' | 'over' | null {
  const { name, last } = person;
  const words = said(mine, mineKey.personIs(name)) ?? '';
  const kin = relationOf(words)?.kin ?? kinOf(wordOf(name));
  const names = [name, ...alsoCalled(mine, name), ...(kin ? [kin] : [])];
  if ((LATE.test(words) && !WHOSE.test(words)) || both.died(names, last)) return 'died';
  let found: 'over' | null = null;

  const called = [name, ...alsoCalled(mine, name)].map((one) => wordsOf(one).map(fold)).filter((one) => one.length);
  const is = ([first, second]: Named) => called.some(([one, ...rest]) => alike(first, one) && (!second || !rest.length || rest.some((word) => alike(second, word))));
  const partner = PARTNER.test(words) || called.some(([one]) => loves.partners.some((other) => alike(one, other)));
  for (const line of [...own.parted, ...typed.parted]) {
    if (found || person.first > addDays(endOf(line.day), SOON)) continue; // whom I met after it
    const around = silentAround(person, line.day, APART_BEFORE, APART_AFTER, end);
    const isNamed = line.from.some(is);
    // "Leo moved out" ends something only when it was our home: a son or a neighbor moves out too
    const sure = isNamed ? !line.out || around || livedTogether(line, loves) || partner : line.nobody && partner && (!line.out || livedTogether(line, loves));
    if (sure ? !again(line, called, loves) && !writeStill(life, person, line.day, end) : around && (line.maybe.some(is) || (line.nobody && !line.out && !kin))) found = 'over';
  }

  const [before, seen] = kin ? [FAMILY_BEFORE, SEEN] : [OTHERS_BEFORE, SEEN_OTHERS];
  for (const lines of [own, typed]) {
    if (deathsOf(lines, names)?.hints.some(({ day }) => silentAround(person, day, before, AFTER, end, seen))) return 'died';
    for (const death of lines.deaths) {
      if (!death.nobody || another(death.text, kin)) continue;
      const silent = silentAround(person, death.day, before, AFTER, end, seen);
      // of my family whoever went silent then, and also when nobody can tell yet; of the others only while no line says who it was
      if (!silent && !(kin && maySilent(person, death.day, end))) continue;
      if (!ofNobody(lines, death) || (!(kin && silent) && known(death.day))) continue;
      if (kin) return 'died';
      found = 'over';
    }
  }
  return found;
}

/** Tells whether a mark or a line says who died in the year before a day: then "Christmas without him" is about that one. */
function whoDied(life: Life, mine: Mine, all: Said[]): (day: string) => boolean {
  const days: string[] = [];
  for (const key in mine) {
    const name = /^person:(.*):gone$/su.exec(key)?.[1];
    if (name && said(mine, key)) days.push(goneWhen(mine[key]) ?? life.people.find((person) => person.name === name)?.last ?? '');
  }
  for (const lines of all) for (const one of lines.deaths) if ((one.died || one.farewell) && hasName(lines, one)) days.push(one.day);
  return (day) => days.some((one) => one !== '' && startOf(one) <= addDays(endOf(day), SOON) && endOf(one) >= addDays(startOf(day), -A_YEAR));
}
/** Together again, by a later note with their name: "Moved in with Tom", "Tom and I are back together". */
const again = (line: Line, called: string[][], { all }: Loves): boolean => all.some(({ day, title, names }) => day > line.day && TOGETHER.test(title) && share(names, called.map(([first]) => first)));

/** My words with a silent mark (same.ts: maybeGone) on everyone in my chats whom my lines say I lost: they died, by any name they
 * go by, or we parted, or they went silent around the day of a line that names nobody ("She is gone. I held her hand."). So they are
 * kept out of what comes up by itself. Nothing of it is kept, and it is gone when the line is. The same object when there is no one. */
export function withDied(mine: Mine, life: Life, files: Pick<FileLife, 'replies' | 'said'> | null = null): Mine {
  const now = readBoth(life, files, mine);
  let of = now.sad;
  for (const key in mine) if (key.startsWith('person:') && /:(?:is|names|may-come-up|gone)$/u.test(key)) of += `\n${key} ${mine[key]}`;
  if (now.marks?.of !== of) {
    const out: Mine = {};
    if (now.own.deaths.length || now.own.parted.length || now.typed.deaths.length || now.typed.parted.length || / (?:late|died|passed)|покойн|умер|не стало/iu.test(of)) {
      const end = life.people.reduce((day, { last, group }) => (!group && last > day ? last : day), '');
      const known = whoDied(life, mine, [now.own, now.typed]);
      for (const person of life.people) {
        if (person.group || said(mine, mineKey.personMayComeUp(person.name))) continue;
        const lost = lostOf(life, person, mine, now, end, known);
        if (lost) out[maybeGoneKey(person.name)] = lost;
      }
    }
    now.marks = { of, out };
  }
  const { out } = now.marks;
  return Object.keys(out).length ? { ...mine, ...out } : mine;
}

/** What withDied marked them with: 'died', by a line of mine, or 'over', when we parted or it isn't sure; null for neither. */
export const lostBy = (mine: Mine, name: string): 'died' | 'over' | null => {
  const words = said(mine, maybeGoneKey(name));
  return words === 'died' || words === 'over' ? words : null;
};

// ---------- was there a death lately ----------

const LATELY = 92; // days

/**
 * Whether a mark or a line of mine tells of a death in the last three months: someone I marked, with when it was in my words or,
 * without it, when our last message is as near; "Grandpa's funeral" in my calendar, "She is gone" in a note, "Mom's funeral"
 * among what I dreaded, «умер дедушка» in what I wrote to someone. A pet counts, and a child who wasn't born. One too many
 * only makes the app quieter for a while.
 */
export function diedLately({ life, files, mine, today }: { life: Life | null; files: Pick<FileLife, 'replies' | 'said'>; mine: Mine; today: string }): boolean {
  const from = addDays(today, -LATELY);
  const near = (day: string) => endOf(day) >= from && startOf(day) <= addDays(today, SOON);
  for (const key in mine) {
    const name = /^person:(.*):gone$/su.exec(key)?.[1];
    if (!name || !said(mine, key)) continue;
    const day = goneWhen(mine[key]);
    if (day ? near(day) : (life?.people.find((person) => person.name === name)?.last ?? '') >= from) return true;
  }
  const { own, typed } = life ? readBoth(life, files, mine) : { own: NOTHING, typed: together(pageLines(mine).map(readOne)) };
  const mineToo = (word: string) => !!kinOf(word) || !!life?.people.some(({ name, group }) => !group && alike(fold(wordsOf(name)[0] ?? ''), fold(word)));
  return [own, typed].some((lines) => lines.deaths.some((death) => {
    if (!near(death.day)) return false;
    if (death.nobody || A_CHILD.test(death.text.replace(/ё/gu, 'е'))) return true;
    if (!death.chat) return hasName(lines, death);
    // in a chat, where phones and singers die too, only of family or someone I write with
    return wordsOf(death.text).filter(mineToo).some((word) => deathsOf(lines, [kinOf(word) ?? word])?.sure.includes(death));
  }));
}
