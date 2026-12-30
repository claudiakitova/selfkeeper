// Who does what in a line of mine: "when did I quit smoking" isn't told by "Marcus bought a boat and wants to quit smoking", nor
// "when did Leo propose" by a note in which Omar proposed and Leo was only there. Only my notes, posts and diary are read here, for a
// message says who speaks. When a sentence doesn't show who did it, nothing is said against it.
//
// In English and Russian. Phone-only.

import { kinOf } from './kin.ts';
import * as ru from './words.ts';

const ASKED = /(?<!\p{L})(?:did|have|had) (i|we|my \p{L}+|\p{L}+(?: \p{L}+)?) (?:(?:ever|first|last|finally|actually|really|(?:start|begin|stop)(?= (?:to |\p{L}+ing(?!\p{L})))|have to|try to|to) )*(\p{L}{3,})/iu;
const ASKED_RU = /(?<!\p{L})(я|мы|\p{L}+)(?: (?:впервые|наконец|уже|опять|снова|точно|(?:в )?последний раз))? (\p{L}{2,}(?:л|ла|ли|лся|лась|лись))(?!\p{L})/iu;
const LET_IT = /^(?:happen\p{L}*|get|got|have|say|tell|think|feel|know|call|look|seem|mean|cost|take|был\p{L}*|было|случил\p{L}*|сказал\p{L}*|говорил\p{L}*)$/iu;
/** What comes after a name that does something: "Leo had", "Omar proposed". After "with Leo and moved" nobody of that name moves. */
const DOES = /^(?:had|has|have|was|were|is|are|will|would|did|does|came|went|got|gave|took|made|said|told|left|found|bought|began|wrote|met|became|and|kept|just|also|finally|\p{L}{2,}ed|\p{L}{3,}s)$/iu;
const AFTER = /^(?:with|from|to|for|by|of|about|at|in|on|and|met|saw|introduced|told|asked|called|helped|like|than|с|со|от|к|у|для|про|о|об|и|за|из)$/iu;
const NO_NAME = /^(?:First|Last|Finally|Never|Always|Again|Once|Almost|Already|Later|Maybe|Perhaps|Still|Even|Got|Had|Was|Went|Been|Here|Another|Next|The|This|That|These|Those|There|Then|When|While|After|Before|Until|Since|Because|But|And|Or|So|If|It|What|Where|Who|How|Why|One|Two|Three|Four|Five|My|Our|His|Her|Their|Its|All|Both|Some|Every|No|Not|Now|Today|Yesterday|January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/u;

/** "My sister bought", «сестра купила», "the neighbors sold". */
const A_PERSON = /^(?:sisters?|brothers?|parents?|mom|mother|dad|father|husband|wife|boyfriend|girlfriend|son|daughter|kids?|cousins?|aunt|uncle|niece|nephew|grandma|grandpa|grandmother|grandfather|friends?|boss|manager|neighbou?rs?|coworkers?|colleagues?|roommates?|teacher|coach|landlord|landlady|мама|папа|сестра|брат|муж|жена|сын|дочь|дочка|бабушка|дедушка|дед|т[её]тя|дядя|подруга|друг|друзья|родители|дети|начальник|начальница|соседи?|соседка|коллеги?|учитель|учительница|тренер)$/iu;
const MALE = /л(?:ся)?$/iu;
const FEMALE = /ла(?:сь)?$/iu;

type Who = 'me' | { name: string };
/** Who does it in one sentence, by what stands before the word that says it: null when that isn't shown. */
function doer(words: string[], at: number, russian: boolean): Who | null {
  for (let i = at - 1; i >= Math.max(0, at - 24); i--) {
    const word = words[i].replace(/[^\p{L}'’-]/gu, '');
    const low = word.toLowerCase();
    if (russian ? /^(?:я|мы)$/u.test(low) : /^(?:i|we|i'?m|i'?ve|i'?d|we'?re|we'?ve)$/u.test(low.replace('’', "'"))) return 'me';
    if (russian ? /^(?:он|она|они)$/u.test(low) : /^(?:he|she|they)$/u.test(low)) return { name: '' };
    if (A_PERSON.test(word) && !AFTER.test(words[i - 1] ?? '') && !words.slice(i, at).some((one) => /[,;:]$/u.test(one)) && (i + 1 === at || (!russian && DOES.test((words[i + 1] ?? '').replace(/[^\p{L}'’-]/gu, ''))))) return { name: word };
    if (/^\p{Lu}\p{Ll}+$/u.test(word) && !NO_NAME.test(word) && !AFTER.test(words[i - 1] ?? '') && (i > 0 || !ru.isCyrillic(word))) {
      const then = (words[i + 1] ?? '').replace(/[^\p{L}'’-]/gu, '');
      if (!/[,;:]$/u.test(words[i]) && (i + 1 === at || (!russian && DOES.test(then)))) return { name: word };
    }
  }
  return null;
}

const letters = (word: string): string => word.replace(/[^\p{L}]/gu, '');
/** "How long have I had the boat", «сколько у меня лодка»: since I got it, and never since "Omar bought a boat". */
const HAD_SINCE = /^(?:(?:so|and|but) )?(?:for )?(?:how long|since when|how many (?:years|months|weeks|days)) (?:have|had|'ve) (?:i|we) (?:had|been|owned|kept)(?!\p{L})|^(?:(?:а|и|ну) )?(?:сколько|как давно|как долго|давно ли|с каких пор|когда)(?!\p{L}).*(?<!\p{L})(?:у меня|у нас|я|мы)(?!\p{L})/iu;
const GOT_IT = /^(?:got|adopted|bought|started|began|begun|joined|rented|купил\p{L}*|взял\p{L}*|зав[её]л\p{L}*|начал\p{L}*)$/iu;
/** `knows`: whether a first name is somebody's I write with, for «Дана завела кошку» begins with a capital as any sentence does. */
export function begunByAnother(question: string, text: string, knows: (first: string) => boolean): boolean {
  if (!HAD_SINCE.test(question)) return false;
  if (doneByAnother(ru.isCyrillic(text) ? 'мы завели' : 'did we adopt', text, (_, word) => GOT_IT.test(letters(word)))) return true;
  const [, first, did] = /^\P{L}*(\p{Lu}\p{Ll}+) (\p{L}+)(?!\p{L})(?!.*(?<!\p{L})(?:я|мы|мне|нам|мо[йяеию]|наш[аеиу]?)(?!\p{L}))/su.exec(text) ?? [];
  return !!first && GOT_IT.test(did) && ru.isCyrillic(first) && knows(first);
}

/** How it is with me: "what is my blood pressure", "am I pregnant", «где я работаю». */
const HOW_I_AM = /^(?:(?:so|and|but) )?(?:what(?:'?s| is| was| are| were)? (?:is |was |are |were )?(?:my|our)|(?:am|was|do|have) (?:i|we)|(?:how (?:much|many|tall|heavy)|where) (?:do|am) (?:i|we)|(?:а |и )?(?:как(?:ой|ая|ое|ие|ого) (?:у меня|у нас|мо[йяеи]|наш[аеи]?)|есть ли у меня|(?:где|кем|сколько) (?:я|мы)|я|у меня))(?!\p{L})/u;
const KIN_RU = /^(?:мам|пап|сестр|брат|муж|жен|сын|доч|бабушк|дедушк|т[её]т|дяд|подруг|друг|сосед|начальни|коллег|ребен|реб[её]нк)(?:\p{L}{0,4})$/iu;
/** "My sister is pregnant" and "Omar's blood pressure is 140" say how somebody else is. `part`: what a line says about it. */
export function ofAnother(question: string, part: string, knows: (first: string) => boolean): boolean {
  if (!HOW_I_AM.test(question)) return false;
  const words = part.replace(/['’]s(?!\p{L})/gu, ' is').split(/[^\p{L}'’]+/u).filter(Boolean);
  const isSomebody = (word: string, next: string): boolean => {
    // «мама подарила кошку»: then it is mine
    if (ru.isCyrillic(word)) return (KIN_RU.test(word) || (/^\p{Lu}/u.test(word) && knows(word))) && !/(?<!^(?:был|роди|бросил|заболел|забеременел).*)(?:л|ла|лся|лась)$/iu.test(next);
    return (A_PERSON.test(word) || (/^\p{Lu}\p{Ll}+$/u.test(word) && !NO_NAME.test(word) && knows(word))) && /^(?:is|was|has|had|quit|\p{L}{2,}s)$/u.test(next);
  };
  // told of from the first word: "rent is 1200, Omar pays half" is mine
  const at = words.slice(0, 4).findIndex((word, i) => (i === 0 || (i === 1 && /^(?:my|our|мо[йяеи]м?|наш[аеи]?)$/iu.test(words[0])) || /^у$/iu.test(words[i - 1])) && isSomebody(word, words[i + 1] ?? ''));
  if (at < 0) return false;
  // "my sister is": the "my" before her is no word of me
  const rest = words.filter((_, i) => i !== at && !(i === at - 1 && /^(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3})$/iu.test(words[i])));
  return !rest.some((word) => /^(?:i|i['’]?m|i['’]?ve|me|my|we|us|our|я|мне|меня|мной|мы|нам|нас|мо[йяеи]|мо[её]го|мою|наш(?![её]?л)\p{L}{0,3})$/iu.test(word));
}

/** Whether every sentence of a line that says it was done has somebody else do it. `isIt`: the word for what was done. `text` is a note, a
 * post or a day of my diary. */
export function doneByAnother(question: string, text: string, isIt: (verb: string, word: string) => boolean): boolean {
  const russian = ru.isCyrillic(question);
  const asked = (russian ? ASKED_RU : ASKED).exec(question);
  if (!asked || LET_IT.test(asked[2]) || ru.isCyrillic(text) !== russian) return false;
  const who = asked[1].toLowerCase().split(' ')[0];
  const me = /^(?:i|we|я|мы)$/u.test(who);
  if (!me && (/^(?:my|the|a|he|she|they|it|you|он|она|они|что|кто|когда|где|как)$/u.test(who) || russian)) return false;
  let others = 0;
  for (const sentence of text.split(/(?<=[.!?:;])\s+|\n+/u)) {
    const words = sentence.split(/\s+/u);
    for (const [at, word] of words.entries()) {
      if (!isIt(asked[2], word)) continue;
      // «когда я купила лодку» and «Гриша купил лодку»: of myself I write as I ask
      const said = word.replace(/[^\p{L}]/gu, '');
      const other = russian && who === 'я' && ((MALE.test(asked[2]) && FEMALE.test(said)) || (FEMALE.test(asked[2]) && MALE.test(said)));
      const by = other ? { name: '' } : doer(words, at, russian);
      if (!by) return false;
      // "when did Michael die" and "Dad died": who Dad is stands elsewhere
      if (me ? by === 'me' : by !== 'me' && (!by.name || by.name.toLowerCase().startsWith(who.slice(0, 4)) || kinOf(by.name) !== null)) return false;
      // "Mom sold our car": it was mine too
      if (me && words.slice(at + 1, at + 4).some((one) => /^(?:my|our|me|us|мо[йяеюи]\p{L}*|наш(?![её]?л)\p{L}*|меня|мне|нас|нам)(?!\p{L})/iu.test(one))) return false;
      // "Leo and I moved", "I moved in with Leo": it is said of both
      if (words.some((one) => one.toLowerCase().startsWith(who)) && !me) return false;
      if (me && /(?<!\p{L})(?:i|we|us|я|мы|нас|нам)(?!\p{L})/iu.test(words.slice(Math.max(0, at - 6), at).join(' '))) return false;
      others += 1;
    }
  }
  return others > 0;
}
