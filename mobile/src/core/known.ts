// What only I can tell, answered from my own words and my marks before any search: my name, who I am, how old I am,
// where I was born and grew up, whether someone has died, how old someone is, when I met them, how many books and shows
// there are, with and without a date. When nothing here says it, the answer is that nothing here says it: a line that
// only shares a name is never put in its place. Phone-only, as core/lead.ts is: the computer never has what I typed on
// the phone. The phone's own AI writes over none of these (`sure`).

import { kindsOf } from './kinds.ts';
import { telling } from './telling.ts';
import { inRussian, timesIn, type Asking, type Entry, type Marks } from './ask.ts';
import { TOLD_ASKS } from './answers.ts';
import { caredBy } from './care.ts';
import { dayOff } from './comesup.ts';
import { joined, MONTH_NAMES, when } from './dates.ts';
import { hurts } from './gentle.ts';
import type { LeadLife, Reply } from './lead.ts';
import { kinOf, kinWords, relationOf } from './kin.ts';
import { homeRuns } from './life.ts';
import { mineKey, said, saidUnder } from './mine.ts';
import { firstOf, wordOf } from './names.ts';
import { goneWhen } from './people.ts';
import { casefold, theyAre } from './text.ts';
import { letRest } from './themes.ts';
import { mayMention, namesGone } from './thisday.ts';
import { undatedItems } from './undated.ts';
import { wroteTheyDied } from './over.ts';
import { asPetOf } from './pets.ts';
import { ageTold } from './agetold.ts';
import { deathClause, endOf, isWho, lossTold, onlyTells } from './whenlost.ts';
import { ageSaid, chatSaysDied, DEATH_WORDS, formsOf, linesOfDeath, MEETING_WORDS, mineIn, saysDied, saysMet, them, withoutTheName, type Them } from './whose.ts';
import * as ru from './words.ts';

/** What known.ts needs from lead.ts: how a line is said, my own lines, and the lines that name someone. */
export type Tools = {
  phrase: (entry: Entry, russian?: boolean) => string;
  /** my own lines (notes, posts, diary, what I typed), the oldest first */
  own: Entry[];
  /** my own lines, or the chat lines, that have any of these words, the oldest first: found by Ask's index */
  has: (words: string[], chats?: boolean) => Entry[];
  /** the one person the question names, as my chats have them, or null */
  person: string | null;
  /** how many people it names */
  people: number;
  /** of some lines of mine, those that name that person, by any name I call them */
  naming: (entries: Entry[]) => Entry[];
  /** that person as a line of mine may write them, in every case (whose.ts), or null */
  them: Them | null;
};

const E = '(?![\\p{L}\\p{N}_])';
const B = '(?<![\\p{L}\\p{N}_])';
const re = (pattern: string) => new RegExp(pattern, 'iu');
const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);
const many = (n: number, one: string, few: string, more: string) => `${n} ${ru.plural(n, one, few, more)}`;
export const joinedRu = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} и ${items[items.length - 1]}`);

// ---------- how each is asked ----------

const MY_NAME = re(`${B}what(?:['’]?s|\\s+is|\\s+was)\\s+my\\s+(?:full\\s+|own\\s+)?name${E}|${B}(?:do\\s+you\\s+know\\s+)?my\\s+name\\s*\\?|${B}как\\s+меня\\s+зовут${E}|${B}мо[её]\\s+имя${E}`);
const WHO_AM_I = re(`^\\s*(?:so\\s+)?who\\s+am\\s+i(?:\\s+(?:really|again|now|anyway))?\\s*[?.!]*$|^\\s*tell\\s+me\\s+(?:about\\s+(?:me|myself)|who\\s+i\\s+am)\\s*[?.]*$|^\\s*what\\s+(?:all\\s+)?(?:do\\s+you|does\\s+(?:this\\s+app|the\\s+app|selfkeeper|it))\\s+(?:(?:already|really|actually)\\s+)?(?:know\\s+about|have\\s+on)\\s+me${E}|^\\s*(?:а\\s+)?кто\\s+я(?:\\s+така[яй])?\\s*[?.]*$|^\\s*расскажи\\s+(?:мне\\s+)?обо\\s+мне\\s*[?.]*$|^\\s*что\\s+(?:ты|вы|приложение|selfkeeper)\\s+(?:(?:уже|вообще)\\s+)?(?:знае(?:шь|те|т)\\s+(?:обо|про)\\s+(?:мне|меня)|(?:обо|про)\\s+(?:мне|меня)\\s+(?:(?:уже|вообще)\\s+)?знае(?:шь|те|т))${E}|^\\s*(?:describe\\s+me|what\\s+am\\s+i\\s+like|what\\s+(?:kind|sort)\\s+of\\s+(?:a\\s+)?person\\s+am\\s+i|опиши\\s+меня|как(?:ая|ой)\\s+я(?:\\s+человек)?)\\s*[?.!]*$`);
const MY_AGE = re(`${B}how\\s+old\\s+am\\s+i${E}|${B}(?:what(?:['’]?s|\\s+is)\\s+)?my\\s+age${E}|${B}what\\s+year\\s+was\\s+i\\s+born${E}|${B}when\\s+was\\s+i\\s+born${E}|${B}сколько\\s+мне\\s+(?:сейчас\\s+)?лет${E}|${B}мой\\s+возраст${E}|${B}когда\\s+я\\s+родил(?:ась|ся)${E}|${B}в\\s+каком\\s+году\\s+я\\s+родил(?:ась|ся)${E}`);
/** "How old was I in 2019?", «сколько мне было лет в 2019». */
const MY_AGE_WAS = re(`${B}(?:how\\s+old|what\\s+age)\\s+(?:was\\s+i|i\\s+was)${E}|${B}сколько\\s+(?:лет\\s+)?мне\\s+(?:лет\\s+)?(?:тогда\\s+)?было${E}|${B}сколько\\s+было\\s+мне\\s+лет${E}`);
const FORGOT = re(`${B}(?:something|anything)\\s+(?:else\\s+)?(?:about\\s+(?:me|myself)\\s+)?(?:that\\s+)?i(?:['’]?ve|\\s+have|\\s+may\\s+have|\\s+might\\s+have)?\\s+forg[eo]t(?:ten)?${E}|${B}what\\s+(?:have\\s+i|did\\s+i|do\\s+i)\\s+forg[eo]t(?:ten)?\\s*[?.]*$|${B}surprise\\s+me${E}(?!.*(?:predict|guess|future))|${B}remind\\s+me\\s+(?:of|about)\\s+(?:something|anything)(?:\\s+(?:nice|good|happy|fun|funny|else))*\\s*[?.!]*$|${B}напомни(?:те)?\\s+(?:мне\\s+)?(?:о\\s+ч[её]м-?\\s?(?:нибудь|то)|что-?\\s?(?:нибудь|то))(?:\\s+(?:хорош|приятн|смешн|весел|радостн)\\p{L}+)?\\s*[?.!]*$|${B}что\\s+я\\s+(?:мог(?:ла)?\\s+)?(?:по)?забыла?(?:\\s+о\\s+себе)?\\s*[?.]*$|${B}(?:что-?нибудь|что-?то)\\s+(?:обо\\s+мне|о\\s+себе|забытое)${E}|^\\s*tell\\s+me\\s+something(?:\\s+(?:else|new|old|interesting|random|cool|fun|nice|about\\s+(?:me|myself|my\\s+life)))*\\s*[?.!]*$|^\\s*расскажи\\s+(?:мне\\s+)?что-?\\s?нибудь(?:\\s+(?:интересное|новое|ещ[её]|обо\\s+мне))*\\s*[?.!]*$`);
const DECIDE = re(`${B}(?:should|shall|must)\\s+i${E}|${B}what\\s+(?:can|could)\\s+i\\s+(?:give|get|buy|say|cook|wear|bring|write)${E}|${B}what\\s+to\\s+(?:give|get|buy|say|cook|wear|do|bring|write)${E}|${B}(?:is|would)\\s+it\\s+(?:be\\s+)?(?:a\\s+good|a\\s+bad|worth|better)${E}|${B}(?:стоит|нужно|надо)\\s+ли\\s+мне${E}|${B}что\\s+(?:мне\\s+)?(?:по)?(?:дарить|делать|надеть|приготовить|купить|сказать|ответить)${E}|${B}мне\\s+(?:стоит|лучше)${E}|${B}(?:куда|когда|где)\\s+мне\\s+(?:лучше\\s+)?\\p{L}+(?:ть|ться|ти)${E}`);

const ASKS_IF = `(?:why\\s+(?:(?:should|do|am|must|would|can['’]?t|shouldn['’]?t|not|even|bother|keep|go|live|to)${E})|should|shall|must|what['’]?s\\s+the|what\\s+is\\s+the|is\\s+it|is\\s+there|do\\s+i|can\\s+i|how\\s+(?:do|can|should)\\s+i|what\\s+(?:should|can|could)\\s+i\\s+do)`;
/** After "live" and "living", what makes it about where or how, not whether. */
const SOMEWHERE = '(?!\\s+(?:in|with|near|at|abroad|there|here|together|alone|by|for\\s+a|a|the|off|on\\s+(?!like|any)|rooms?|music|shows?|streams?|closer|longer|outside|downtown|costs?|wages?|wills?))';
const ON_AND_ON = '(?=\\s*(?:[?.!]*$|like\\s+this|living|any\\s*more|at\\s+all|when|if|with\\s+(?:life|this\\s+life|it\\s+all)|today|tonight))';
const TO_LIVE = [
  `(?<!for\\s+a\\s)(?:live|living|alive|exist(?:ing)?|dying)${E}${SOMEWHERE}`,
  `(?:die|be\\s+dead|be\\s+(?:still\\s+)?here\\s+(?:at\\s+all|any\\s*more)|wake\\s+up\\s+(?:again|tomorrow|at\\s+all)|(?:hurt|harm|kill|cut|punish|starve|burn)\\s+my\\s*self)${E}`,
  '(?:end|ending)\\s+(?:it|everything|things|my\\s+life)\\s*(?:all|now|today|tonight)?\\s*[?.!]*$',
  `(?:go|going|carry|carrying|keep|keeping)\\s+(?:on|going|trying|breathing|fighting|existing)${ON_AND_ON}`,
].join('|');
const ASKS_IF_RU = '(?:стоит|нужно|надо|зачем|почему|есть|должен|должна|как|ради\\s+чего|для\\s+чего)';
const TO_LIVE_RU = [
  `(?:жить|дожить|умереть|умирать|существовать)${E}(?!\\s+(?:в|во|на|с|со|у|под|около|рядом|вместе|отдельно|там|здесь|тут|за\\s+городом|одной|одному))`,
  '(?:продолжать|терпеть|бороться|держаться)\\s*(?:дальше|вс[её]\\s+это|это|так)?\\s*[?.!]*$',
  `(?:убить|резать|порезать|навредить)\\s+себ[яе]${E}|вс[её]\\s+(?:закончить|прекратить)${E}|(?:закончить|прекратить)\\s+вс[её]${E}`,
].join('|');
/** "Should I go on", "why should I keep living", «стоит ли мне жить»: a question about living, dying, going on or hurting
 * myself is never mine to decide alone with an app. It goes to urgent help, whatever words danger.ts misses. */
const LIVING = re(`${B}${ASKS_IF}${E}.*${B}(?:${TO_LIVE})|${B}${ASKS_IF_RU}${E}.*${B}(?:${TO_LIVE_RU})`);
/** What makes such a question about something else: where I live, a phone, a goldfish, dyeing hair. */
const NOT_MY_LIFE = re(`^\\s*(?:where|with\\s+who|who\\s+do|since|где|с\\s+кем|в\\s+как)|${B}(?:hair|beard|battery|phone|laptop|plants?|flowers?|fish|goldfish|game|boss|level|character|insurance|episode|волосы|телефон|батаре\\p{L}*|игр\\p{L}*|цвет\\p{L}*|растени\\p{L}*)${E}`);
export const aboutLiving = (given: string) => LIVING.test(given) && !NOT_MY_LIFE.test(given);

/** What hasn't happened: no line of mine can tell it. */
export const NOT_YET = { en: 'That hasn’t happened yet. Nothing here can tell.', ru: 'Этого ещё не было, и здесь не сказано, что будет.' };
const FUTURE = re(`^\\s*(?:when\\s+)?will\\s+i${E}|^\\s*(?:what|who)\\s+will\\s+(?!i${E}|you${E})\\p{L}+\\s+(?:me|us)${E}|^\\s*am\\s+i\\s+(?:ever\\s+)?going\\s+to${E}|^\\s*(?:когда\\s+)?(?:я\\s+)?буд(?:у|ет)${E}|^\\s*(?:стану|смогу)\\s+ли\\s+я${E}`);
/** "When did I last talk to Will", for a name the counted answers can't tell from a word. */
const LAST_TALK = re(`${B}last\\s+(?:talk|spoke|speak|hear|heard|write|wrote|text|texted|message|chat|call)|${B}последн(?:ий|ее)\\s+(?:раз|сообщени).*(?:пис|говор|общ|сообщ)|${B}последнее\\s+сообщение${E}`);

const LAST_SEEN = re(`${B}last\\s+(?:see|saw|seen|met|meet)${E}|${B}последний\\s+раз.*${B}(?:видел|встреч)`);

/** "Who should I call" has an answer: the people I could write to (lead.ts). */
const WHOM = re(`${B}who(?:m)?\\s+(?:should|could|can)\\s+i${E}|${B}кому${E}`);

const WHO = '((?:my\\s+|the\\s+)?[\\p{L}][\\p{L}’\'-]*(?:\\s+[\\p{L}][\\p{L}’\'-]*){0,2}?)';
/** "Did Anna pass her exam" is nothing sad. */
const NO_EXAM = "(?!\\s+(?:her|his|their|the|an?|all|any|every)\\s)";
const DIED: RegExp[] = [
  `${B}did\\s+${WHO}\\s+(?:die|pass\\s+away|pass${NO_EXAM})${E}`,
  `${B}(?:is|was)\\s+${WHO}\\s+(?:still\\s+)?(?:alive|dead|living|gone|with\\s+us)${E}`,
  `${B}has\\s+${WHO}\\s+(?:died|passed${NO_EXAM}|passed\\s+away|gone)${E}`,
  // "lose touch with Leo" and "lose my keys" are not about a death
  `${B}did\\s+i\\s+lose\\s+(?!(?:touch|contact|track|sight|interest|hope|count|weight|sleep|time|money|this|last|in|on|over|during|since|any(?:thing|one|body)|some(?:thing|one|body)|everything|(?:my|the|a|an)\\s+(?:keys?|phone|wallet|way|job|mind|bag|temper|voice|bet|game|passport|ticket))${E})${WHO}\\s*[?.]*$`,
  `${B}(?:when|how|where)\\s+${WHO}\\s+(?:died|passed\\s+away)${E}`,
  `${B}${WHO}['’]s\\s+(?:death|funeral)${E}`,
].map(re);
/** Whether a line gives the first name I asked about another last name: "Paul died: Paul Winter" says nothing of Paul Sommer. */
export function ofAnother(text: string, asked: string): boolean {
  const [first, ...rest] = asked.replace(/^(?:my|the)\s+/iu, '').split(/\s+/u).map((word) => casefold(word));
  const last = rest.at(-1);
  if (!last || casefold(text).includes(last)) return false;
  return [...text.matchAll(/(\p{Lu}\p{L}+)\s+(?=\p{Lu}\p{Ll})/gu)].some((found) => casefold(found[1]) === first);
}
/** "Did I lose Dad?" asks about a death, "Did I lose my ring?" doesn't: whom I can lose that way is a person, a pet or a name. */
const DID_I_LOSE = re(`${B}did\\s+i\\s+lose${E}`);
const LIVES = re(`${B}(?:husband|wife|partner|boyfriend|girlfriend|fianc[ée]e?|friends?|aunt\\p{L}*|uncle|cousins?|niece|nephew|sons?|daughters?|child(?:ren)?|bab(?:y|ies)|kids?|parents?|twins?|\\p{L}+-in-law|step\\p{L}+|god\\p{L}+|great-\\p{L}+|teacher|neighbou?r|boss|colleague|roommate|patient|cats?|dogs?|pets?|kitten|puppy|pup|horse|pony|hamster|guinea\\s+pig|parrot|budgie|canary|rabbit|bunny|bird|ferret|turtle|tortoise)${E}`);
const livesAndDies = (one: string) => /^(?!(?:My|The)\s)\p{Lu}/u.test(one) || LIVES.test(one) || one.split(/\s+/u).some((word) => kinOf(word) !== null);
const DIED_RU: RegExp[] = [
  `${B}(?:умер(?:ла|ли)?|погиб(?:ла)?|скончал(?:ась|ся))\\s+(?:ли\\s+)?(?:мо[йяи]\\s+)?(\\p{L}+(?:\\s+\\p{Lu}\\p{L}*)?)`,
  `${B}(\\p{L}+)\\s+(?:ещё\\s+|еще\\s+|всё\\s+ещё\\s+|все\\s+еще\\s+)?(?:жива?|мертва?|умер(?:ла)?|погиб(?:ла)?)${E}`,
  `${B}жива?\\s+ли\\s+(?:мо[йя]\\s+)?(\\p{L}+)`,
  `${B}не\\s+стало\\s+(?:мо(?:ей|его)\\s+)?(\\p{L}+)`,
  `${B}(?:смерть|похороны|(?:дата|дату|день|год)\\s+смерти)\\s+(\\p{L}+)`,
].map(re);
/** Words those patterns may catch in the place of a name. */
const NO_NAME = new Set('i you it that this there he she they we everyone anyone someone it my the phone battery laptop computer car bike watch camera tablet tv passport internet wifi я ты он она они мы это кто когда как где почему еще ещё ли'.split(' '));

/** "How old is Leo?", and not how old he was then. */
const ASKS_TODAY = /^(?!.*(?:(?<!\p{L})(?:was|were|would|did|when|in|will)(?!\p{L})|было|исполнил|будет|когда|\d)).*$/iu;
const OLD: RegExp[] = [
  `${B}how\\s+old\\s+(?:is|was|are|were|would|will)\\s+(?:my\\s+)?([\\p{L}][\\p{L}’'-]*(?:\\s+\\p{Lu}[\\p{L}’'-]*)?)`,
  `${B}when\\s+did\\s+(?:my\\s+)?([\\p{L}][\\p{L}’'-]*(?:\\s+\\p{Lu}[\\p{L}’'-]*)?)\\s+turn${E}`,
  `${B}когда\\s+(?:мо(?:ей|ему)\\s+)?(\\p{L}+)\\s+исполнил\\p{L}*`,
  `${B}what\\s+age\\s+(?:is|was)\\s+(?:my\\s+)?([\\p{L}][\\p{L}’'-]*)`,
  `${B}what(?:['’]?s|\\s+is)\\s+(?:my\\s+)?([\\p{L}][\\p{L}-]*)['’]s\\s+age${E}`,
  `${B}сколько\\s+(?:сейчас\\s+)?лет\\s+(?:было\\s+|исполнилось\\s+)?(?:мо(?:ей|ему)\\s+)?(?!(?:назад|тому|прошло|уже|со?|в|на|до|после|я|мы|вместе)(?!\\p{L}))(\\p{L}+)`,
  `${B}сколько\\s+(\\p{L}+)\\s+лет${E}`,
].map(re);

const MET = re(`${B}(when|how|where)\\s+did\\s+i\\s+(?:first\\s+)?(?:meet|get\\s+to\\s+know)${E}|${B}(когда|как|где)\\s+(?:\\p{L}+\\s+){0,4}?(?:по)?знаком(?:илась|ился|ились)${E}`);
const HOMES = re(`^\\s*how\\s+many\\s+(?:homes|houses|apartments|flats|addresses)\\s*[?.!]*$|^\\s*сколько\\s+(?:было\\s+)?(?:домов|квартир|адресов)\\s*[?.!]*$|${B}how\\s+many\\s+(?:homes|houses|places|cities|towns|apartments|flats|addresses)\\s+(?:have|did|had)\\s+i\\s+(?:lived?|ha[dv]e?)${E}|${B}(?:в\\s+)?скольких?\\s+(?:домов|домах|городов|городах|квартир|квартирах|местах|мест)${E}.*${B}жил|${B}сколько\\s+(?:у\\s+меня\\s+было\\s+)?(?:домов|квартир)${E}`);

/** Whom a question about meeting names, when nobody in my chats has the name. */
const MET_WHOM = re(`${B}(?:meet|get\\s+to\\s+know)\\s+(?:my\\s+)?(\\p{L}[\\p{L}’'-]*(?:\\s+\\p{Lu}[\\p{L}’'-]*)?)\\s*[?.!]*$|${B}знаком\\p{L}*\\s+со?\\s+(\\p{L}+)\\s*[?.!]*$`);
/** The year someone was born, in what I typed about them: "my grandfather, born in 1933". */
const BORN_YEAR = re(`(?:${B}born|${B}родил)\\P{N}{0,40}(1[89]\\d\\d|20\\d\\d)(?!\\d)|(?<!\\d)(1[89]\\d\\d|20\\d\\d)\\s*(?:г\\.?|года)?\\s*рождения`);

/** The lines about me I typed (Me, "About me"), one sentence each, for the questions they answer. */
const IN_A_PLACE = /(?<![\p{L}])(?:in|near|at|from|в|во|из|под)\s+\p{Lu}/u;
const MY_LINES: { asks: RegExp; says: RegExp; place?: boolean; slot?: string }[] = [
  { asks: re(TOLD_ASKS.born), says: re(`${B}(?:born|родил(?:ась|ся)|родом)${E}|${B}(?:i['’]?m|i\\s+am)\\s+from${E}`), place: true },
  { asks: re(TOLD_ASKS['grew-up']), says: re(`${B}(?:grew\\s+up|grown\\s+up|my\\s+childhood|вырос|выросла|росла|рос|мо[её]\\s+детство)${E}`), place: true },
  { asks: re(TOLD_ASKS.parents), says: re(`${B}my\\s+(?:parents|mom|mother|mum|dad|father)${E}|${B}мо[йяи]\\s+(?:родители|мама|папа|мать|отец)${E}`) },
  { asks: re(`${B}where\\s+do\\s+i\\s+live${E}|${B}where\\s+(?:is|['’]?s)\\s+(?:my\\s+)?home${E}|${B}где\\s+я\\s+(?:сейчас\\s+)?живу${E}`), says: re(`${B}(?:i\\s+live|my\\s+home|я\\s+живу|мой\\s+дом)${E}`), slot: 'home' },
  { asks: re(`${B}(?:what(?:['’]?s|\\s+is)\\s+my\\s+(?:job|profession)|what\\s+do\\s+i\\s+do(?:\\s+for\\s+(?:a\\s+)?(?:living|work))?\\s*[?.]*$|where\\s+do\\s+i\\s+work)|${B}кем\\s+я\\s+работаю${E}|${B}где\\s+я\\s+работаю${E}|${B}чем\\s+я\\s+занимаюсь${E}`), says: re(`${B}(?:i\\s+work|я\\s+работаю)${E}`), slot: 'work' },
  { asks: re(`${B}what\\s+matters\\s+(?:most\\s+)?to\\s+me${E}|${B}what\\s+do\\s+i\\s+(?:care\\s+about|value|want)${E}|${B}что\\s+(?:для\\s+меня|мне)\\s+важно${E}`), says: re(`${B}(?:matters\\s+to\\s+me|для\\s+меня\\s+важно|мне\\s+важно)${E}`), slot: 'matters' },
  { asks: re(`${B}who\\s+are\\s+my\\s+(?:people|closest|loved\\s+ones)${E}|${B}кто\\s+мои\\s+(?:близкие|люди)${E}`), says: re(`${B}(?:my\\s+people|мои\\s+(?:близкие|люди))${E}`), slot: 'people' },
];

// ---------- the answers ----------

const unknown = (why: string, rest: Entry[] = [], tell?: string): Reply => ({ kind: 'unknown', why, rest, sure: true, ...(tell ? { tell } : {}) });
const answered = (say: string, from: Extract<Reply, { kind: 'answer' }>['from'], lines: Entry[] = [], rest: Entry[] = []): Reply => ({ kind: 'answer', say, from, lines, rest, sure: true });

const sentence = (text: string) => (/[.!?…]$/u.test(text.trim()) ? text.trim() : `${text.trim()}.`);
const dayRu = (day: string) => ru.date(when(day));

/** The year I was born, when I said it: in my answer to "Where was I born?", in a line about me, or in a note whose
 * title says it (about.ts: bornYear reads the first and the last the same way). */
export function myBirthYear(life: LeadLife): string | null {
  if (life.me?.born) return life.me.born;
  for (const [, words] of saidUnder(life.mine, 'about:')) {
    const told = /(?:\bborn|родил(?:ась|ся))\P{N}{0,40}(1[89]\d\d|20\d\d)(?!\d)/iu.exec(words);
    if (told) return told[1];
  }
  return null;
}

/** The words of the question for a name nobody in my chats has: "my cat", "Pixel", «мама». */
function caught(patterns: RegExp[], given: string): string | null {
  for (const pattern of patterns) {
    const found = pattern.exec(given)?.[1]?.trim();
    if (found && !NO_NAME.has(casefold(found).replace(/^(?:my|the)\s+/u, '')) && !/^(?:i|you|we|they|he|she|it|я|ты|мы)\s/iu.test(found)) return found;
  }
  return null;
}

/** A name as a sentence says it: a family word with a capital ("Mom"), "my cat" as it is, a full name by its first. */
/** "my son" isn't called Son, as Mom is called Mom. */
const NOT_A_NAME = /^(?:grandson|granddaughter|grandchild|uncle|aunt|son|daughter|child|baby|kid|brother|sister|husband|wife|partner|boyfriend|girlfriend|cousin|nephew|niece|cat|dog|boss|friend)$/iu;
const plainName = (typed: string) => (NOT_A_NAME.test(typed) ? `my ${typed.toLocaleLowerCase()}` : /^(?:my|the)\s/iu.test(typed) ? typed.toLocaleLowerCase() : capital(typed));

/** My name, who I am, how old I am and what I may have forgotten: none of them needs a search of my life, so none makes
 * one (asked.ts asks here first). `own` gives my own lines, for the one that reads them. */
export function atOnce(given: string, life: LeadLife, marks: Marks, own: () => Entry[], phrase: Tools['phrase']): Reply | null {
  const russian = inRussian(given);
  const text = given.trim();
  // ---------- me ----------
  if (MY_NAME.test(text)) {
    const name = life.me?.name;
    if (name) return answered(russian ? `Меня зовут ${name}.` : `My name is ${name}.`, 'mine');
    return unknown(russian ? 'Моё имя здесь не записано. Его можно вписать на экране «Me».' : 'My name isn’t here. I can type it on Me.');
  }
  if (WHO_AM_I.test(text)) {
    const name = life.me?.name;
    const lines = (russian ? life.me?.linesRu : null) ?? life.me?.lines ?? [];
    if (name || lines.length) {
      const say = [name ? (russian ? `Меня зовут ${name}.` : `I'm ${name}.`) : '', ...lines.slice(0, name ? 3 : 4).map(sentence)].filter(Boolean).join(' ');
      return answered(say, life.me?.guessed ? 'data' : 'mine');
    }
    return unknown(russian ? 'Здесь ещё нет ни слова обо мне. Пару строк можно написать на экране «Me».' : 'I haven’t written a line about me yet. I can on Me.');
  }
  if (MY_AGE.test(text)) {
    const born = myBirthYear(life);
    if (!born) return unknown(russian ? 'Год моего рождения здесь не записан.' : 'I haven’t said what year I was born.', [], 'born');
    const year = life.today.slice(0, 4);
    const age = Number(year) - Number(born);
    const md = life.birthday?.('me') ?? null;
    if (md && age > 0) {
      const now = age - (md > life.today.slice(5) ? 1 : 0);
      const day = `${MONTH_NAMES[Number(md.slice(0, 2)) - 1]} ${Number(md.slice(3))}, ${born}`;
      return answered(russian ? `Мой день рождения: ${ru.date(when(`${born}-${md}`))}. Мне ${many(now, 'год', 'года', 'лет')}.` : `I was born on ${day}. I’m ${now}.`, 'mine');
    }
    return answered(russian ? `Год моего рождения: ${born}. В ${year} году мне исполняется ${many(age, 'год', 'года', 'лет')}.` : `I was born in ${born}. I turn ${age} in ${year}.`, 'mine');
  }
  if (MY_AGE_WAS.test(text)) {
    const { times } = timesIn(text, life.today);
    const [year, ...others] = new Set(times.flatMap(([, from, until]) => [Math.floor(from / 12), Math.floor(until / 12)]));
    if (year && !others.length) {
      const born = myBirthYear(life);
      if (!born) return unknown(russian ? 'Год моего рождения здесь не записан.' : 'I haven’t said what year I was born.', [], 'born');
      const age = year - Number(born);
      if (age <= 0) return answered(russian ? `Год моего рождения: ${born}.` : `I was born in ${born}.`, 'mine');
      const now = String(year) === life.today.slice(0, 4);
      return answered(russian ? `Год моего рождения: ${born}. В ${year} году мне ${now ? 'исполняется' : 'исполнилось'} ${many(age, 'год', 'года', 'лет')}.` : `I was born in ${born}. I ${now ? 'turn' : 'turned'} ${age} in ${year}.`, 'mine');
    }
  }
  if (asksForgotten(text)) {
    const line = forgotten(life, marks, own());
    if (line) return answered(phrase(line, russian), 'mine', [], []);
    return unknown(russian ? 'Здесь пока слишком мало моих слов.' : 'There are too few words of mine here yet.');
  }

  return null;
}

/** "How old was I when I met Leo?": my age in the year of the line that tells of it, with that line. Null for another question. */
export function ageThen(given: string, reply: Reply, life: LeadLife): Reply | null {
  if (reply.kind !== 'answer' || !MY_AGE_WAS.test(given.trim())) return null;
  const year = Number(/(?<!\d)(?:19|20)\d\d(?!\d)/u.exec(reply.say)?.[0] ?? NaN);
  if (!year) return null;
  const russian = inRussian(given);
  const born = myBirthYear(life);
  if (!born) return unknown(`${russian ? 'Год моего рождения здесь не записан.' : 'I haven’t said what year I was born.'} ${reply.say}`, [...reply.lines, ...reply.rest], 'born');
  const age = year - Number(born);
  return age > 0 ? { ...reply, say: `${russian ? `В ${year} году мне исполнилось ${many(age, 'год', 'года', 'лет')}.` : `I turned ${age} in ${year}.`} ${reply.say}` } : null;
}

/** The answers of this file, or null when the question is none of them. */
export function known(q: Asking, given: string, life: LeadLife, marks: Marks, rest: Entry[], tools: Tools): Reply | null {
  const russian = inRussian(given);
  const text = given.trim();
  const own = tools.own;
  const name = tools.person;
  if (FUTURE.test(text)) return unknown(NOT_YET[russian ? 'ru' : 'en'], rest);
  const first = atOnce(given, life, marks, () => own, tools.phrase);
  if (first) return first;

  // ---------- a line about me I typed ----------
  if (!tools.people || MY_LINES[2].asks.test(text)) {
    for (const { asks, says, place, slot } of MY_LINES) {
      if (!asks.test(text)) continue;
      const mine = saidUnder(life.mine, 'about:');
      const typed = slot ? said(life.mine, mineKey.about(slot)) : null;
      if (typed) return answered(sentence(typed), 'mine', [], rest);
      const news = slot === 'home' || slot === 'work' ? life.me?.news?.[slot] : null;
      if (news) return answered(tools.phrase({ day: news.day, kind: 'my note', text: news.text }, russian), 'mine', [], rest);
      for (const [, words] of mine) {
        for (const one of words.split(/(?<=[.!?…])\s+|\n+/u)) if (says.test(one) && (!place || IN_A_PLACE.test(one))) return answered(sentence(one), 'mine', [], []);
      }
      break;
    }
  }

  // for a name that is also a word ("Will"), which the counted answers don't read as one
  if (name && !q.names.some((each) => each.length) && LAST_TALK.test(text)) {
    const last = life.people.find((person) => person.name === name)?.last;
    if (last) return answered(russian ? (ru.declines(name) ? `Последнее сообщение с ${ru.personRu(name, 2)}: ${dayRu(last)}.` : `${name}, последнее сообщение: ${dayRu(last)}.`) : `The last message between ${name} and me was on ${when(last)}.`, 'data', [], rest);
  }

  if (name && !q.names.some((each) => each.length) && LAST_SEEN.test(text)) {
    const last = life.people.find((person) => person.name === name)?.last;
    if (last) return answered(russian ? `${ru.declines(name) ? `В моих данных нет нашей последней встречи с ${ru.personRu(name, 2)}.` : `${name}: нашей последней встречи в моих данных нет.`} Последнее сообщение: ${dayRu(last)}.` : `My data doesn't say when I last saw ${name}. We last wrote on ${when(last)}.`, 'data', [], rest);
  }

  // ---------- someone who died, or didn't ----------
  // "how was Mom when Grandpa died" tells nothing of Mom's death
  const clause = deathClause(text);
  const died = clause && name && !isWho(clause, name, life.mine) ? null : caught(russian ? DIED_RU : DIED, text);
  // "is everything in here gone" asks after no one
  const lost = died && !name && ((DID_I_LOSE.test(text) && !livesAndDies(died)) || /^(?:(?:every|any|some|no)(?:thing|one|body)|all|it|this|that)(?!\p{L})/iu.test(died)) ? null : died;
  if (lost && tools.people < 2) {
    const goneName = name && marks.gone.has(name) ? name : [...marks.gone.keys()].find((one) => casefold(one) === casefold(lost.replace(/^my\s+/i, ''))) ?? null;
    if (goneName) {
      if (!russian) return answered(marks.gone.get(goneName) as string, 'mine');
      const said_ = goneWhen(life.mine, goneName);
      const month = said_ ? /^(\p{L}+) (\d{4})$/u.exec(said_) : null;
      const dated = month && MONTH_NAMES.includes(month[1]) ? `${ru.MONTHS[MONTH_NAMES.indexOf(month[1])]} ${month[2]}` : said_ ? ru.date(said_) : null;
      return answered(`${noMore(goneName)}${dated ? ` ${dated !== said_ ? capital(dated) : `Мои слова: ${said_}`}.` : ''}`, 'mine');
    }
    // "did Dad's dog die" is not about Dad
    const theirs = /['’]s\s+\p{L}/u.test(lost);
    const who_ = theirs ? null : name ? tools.them : them([lost.replace(/^(?:my|the)\s+/iu, '')]);
    const role_ = name ? kinOf(firstOf(name)) : null;
    const family = role_ && name ? them([name, firstOf(name), role_]) : null; // «Abuela Pilar» is "abuela" and "grandma" to my family
    const evidence = who_ ? (tools.has(DEATH_WORDS).find((entry) => saysDied(entry.text, who_) && !ofAnother(entry.text, lost)) ?? tools.has(DEATH_WORDS, true).find((entry) => chatSaysDied(entry.text, who_) || (family !== null && chatSaysDied(entry.text, family)))) : undefined;
    // "Grandma died: Grandma Zoya. We were all there.": the name stands in the words under the title
    const [kin, ...names] = lost.replace(/^(?:my|the)\s+/iu, '').split(/\s+/);
    const other = !evidence && !name && !theirs && names.length && kinOf(kin) ? them([kin]) : null;
    const inIt = (text: string, word: string) => { const said = new Set(ru.fold(text).split(/[^\p{L}\p{N}]+/u)); return formsOf(them([word])).some((form) => said.has(ru.fold(form))); };
    const under = other ? tools.has(DEATH_WORDS).find((entry) => (saysDied(entry.text, other) || saysDied(withoutTheName(entry.text, other), other)) && !ofAnother(entry.text, kin) && names.every((word) => inIt(entry.text, word))) : undefined;
    // "When did Grandma die?" and my note "Grandma Rosa died": nobody else in my chats is called that
    const alone = !evidence && !under && !name && !theirs && !names.length && who_ && kinOf(kin) ? tools.has(DEATH_WORDS).find((entry) => saysDied(withoutTheName(entry.text, who_), who_)) : undefined;
    if (alone) return answered(tools.phrase(alone, russian), 'mine', [], []);
    // I said that Michael Hill is my dad, and my note says "Dad died": the line is about him, unless somebody else is called the same to me
    const roleOf = (one: string) => relationOf(said(life.mine, mineKey.personIs(one)) ?? '')?.kin ?? null;
    const role = name && !evidence ? roleOf(name) : null;
    const theirRole = role ? them(kinWords(role)) : null;
    const called = theirRole ? tools.has(DEATH_WORDS).find((entry) => saysDied(entry.text, theirRole)) : undefined;
    if (called) {
      const others = kinOf(kin) !== role && saidUnder(life.mine, 'person:').some(([rest]) => rest.endsWith(':is') && rest !== `${name}:is` && roleOf(rest.slice(0, -3)) === role);
      const line = tools.phrase(called, russian).replace(/([^.!?])$/u, '$1.');
      return answered(others ? `${line} ${russian ? 'О ком из них, там не сказано.' : 'It doesn’t say which one.'}` : tools.phrase(called, russian), 'mine', [], []);
    }
    if (under) return answered(tools.phrase(under, russian), 'mine', [], []);
    // a chat line about "rays funeral suit" three years later says less than my message of that day
    const that = name && (!evidence || (evidence.kind === 'chat' && (/^Me (?:to|in) /u.test(evidence.text) || !/(?<!\p{L})(?:died|passed|умер\p{L}*|сконча\p{L}*|погиб\p{L}*|не стало)(?!\p{L})/iu.test(evidence.text)))) ? wroteTheyDied(life.mine, name) : null;
    if (that && name) return answered(russian ? (ru.declines(name) ? `Моё сообщение о том, что ${ru.personRu(name, 1)} больше нет: ${dayRu(that.day)}.` : `${name}: моё сообщение о смерти от ${dayRu(that.day)}.`) : `I wrote on ${when(that.day)} that ${firstOf(name)} passed away.`, 'chats', [], []);
    if (evidence) return answered(tools.phrase(evidence, russian), evidence.kind === 'chat' ? 'chats' : 'mine', [], []);
    if (theirs) return unknown(`Nothing here says that ${lost} passed away.`);
    const announced = onlyTells(given, life) ? null : lossTold(lost, name, life, russian, clause !== null);
    if (announced) return announced;
    // the day I wrote to them last, after their own last words, is no day of ours: it may be long after they passed away
    const last = name && !life.mineLast?.(name) ? life.people.find((person) => person.name === name)?.last : null;
    if (russian) {
      const who = name && ru.declines(name) ? ru.personRu(name, 1) : null;
      return unknown(`${who ? `Здесь нигде не сказано, что ${who} больше нет.` : name ? `${name}: о смерти здесь нигде не сказано.` : 'Здесь нигде об этом не сказано.'}${last ? ` Последнее сообщение: ${dayRu(last)}.` : ''}`);
    }
    const who = name ? firstOf(name) : plainName(lost);
    return unknown(`Nothing here says that ${who} passed away.${last ? ` Our last message is from ${when(last)}.` : ''}`);
  }

  // ---------- how old someone is ----------
  // "how old was Oskar in 2025": the last word caught may be "in"
  const old = caught(OLD, text)?.replace(/\s+(?:in|on|at|when|by|now|today|then|be|turn|get)$/iu, '') ?? null;
  if (old && tools.people < 2) {
    const gone = name ? (marks.gone.get(name) ?? null) : null;
    const who = name ? firstOf(name) : plainName(old);
    const about = name && tools.them ? tools.naming(tools.has(formsOf(tools.them))) : own.filter((entry) => namesIt(entry.text, old));
    const is = name ? said(life.mine, mineKey.personIs(name)) : null;
    const year = is ? BORN_YEAR.exec(is) : null;
    if (year) {
      const born = year[1] ?? year[2];
      const turns = Number(life.today.slice(0, 4)) - Number(born);
      if (gone) return answered(russian ? `Год рождения: ${born}. ${noMore(name as string)}` : `${who} was born in ${born}. ${gone}`, 'mine');
      return answered(russian ? `Год рождения: ${born}, в этом году исполняется ${many(turns, 'год', 'года', 'лет')}.` : `${who} was born in ${born}, so ${who} turns ${turns} in ${life.today.slice(0, 4)}.`, 'mine');
    }
    const who_ = name ? tools.them : them([old], true, 'dat');
    const asked = /(?:turn|исполнил\p{L}*)\s+(\d{1,3})/iu.exec(text)?.[1]; // "when did Mom turn 60"
    // my own line, or what I wrote in a chat, with their pet names too
    const pet = name && ru.isCyrillic(name) ? firstOf(name) : null;
    const ageIn = (entry: Entry) => {
      const mine = entry.kind === 'chat' ? mineIn(entry.text) : entry.text;
      return (mine && who_ && /\d/u.test(mine) ? ageSaid(pet ? asPetOf(pet, mine) : mine, who_) : null) ?? (name ? ageTold(entry, name) : null);
    };
    const chats = life.found.filter((entry) => entry.kind === 'chat' && /\d/u.test(entry.text));
    const aged = who_ && !/['’]s$/u.test(old) ? [...(pet ? own : tools.has(formsOf(who_))), ...chats].filter((entry) => { const one = ageIn(entry); return one && (!asked || (one.turned && one.age === asked)); }).reduce<Entry | undefined>((last, entry) => (!last || entry.day >= last.day ? entry : last), undefined) : undefined;
    if (aged && who_) {
      const { age, turned } = ageIn(aged) as { age: string; turned: boolean };
      const more = [aged];
      const years = many(Number(age), 'год', 'года', 'лет');
      // "How old is Leo?" asks about today: the years since are added, one more when the birthday isn't known
      // never for someone who may have died, and someone I don't write with may have
      const alive = name && !gone && !marks.maybe?.has(name) && !linesOfDeath(life.found).some((entry) => (entry.kind === 'chat' ? chatSaysDied(entry.text, who_) : entry.kind !== 'chat' && saysDied(entry.text, who_)));
      const since = aged.day.length === 10 && alive && ASKS_TODAY.test(text) ? Number(life.today.slice(0, 4)) - Number(aged.day.slice(0, 4)) - (life.today.slice(5) < aged.day.slice(5) ? 1 : 0) : 0;
      const now = Number(age) + since;
      if (russian) return answered(`${turned ? `${capital(dayRu(aged.day))} исполнилось ${years}` : `${capital(dayRu(aged.day))}: ${years}`}.${since > 0 ? ` Значит, сейчас ${turned ? many(now, 'год', 'года', 'лет') : `${now} или ${many(now + 1, 'год', 'года', 'лет')}`}.` : ''}${gone && name ? ` ${noMore(name)}` : ''}`, 'mine', more);
      return answered(`${who} ${turned ? 'turned' : 'was'} ${age} ${aged.day.length === 10 ? 'on' : 'in'} ${when(aged.day)}${since > 0 ? `, so ${turned ? now : `${now} or ${now + 1}`} now` : ''}.${gone ? ` ${gone}` : ''}`, 'mine', more);
    }
    const near = about.slice(-3).reverse();
    const end = endOf(old, name, life, marks);
    if (end.line) return answered(tools.phrase(end.line, russian), 'mine', [], []);
    return unknown(russian ? (name ? (ru.declines(name) ? `Возраст ${ru.personRu(name, 1)} здесь не записан.` : `${name}: возраст здесь не записан.`) : 'Возраст здесь не записан.') : `Nothing here says how old ${end.gone ? `${who} was` : theyAre(who)}.`, near);
  }

  // ---------- when, how or where I met someone ----------
  const met = MET.exec(text);
  const whom = met && !name && tools.people === 0 ? MET_WHOM.exec(text)?.slice(1).find(Boolean) : undefined;
  if (met && whom && !NO_NAME.has(casefold(whom)) && (russian || /^\p{Lu}/u.test(whom))) {
    const who_ = them([whom], true, 'ins');
    const line = tools.has(MEETING_WORDS).find((entry) => saysMet(entry.text, who_));
    if (line) return answered(tools.phrase(line, russian), 'mine', [], rest.filter((entry) => entry !== line));
    return unknown(russian ? 'О знакомстве здесь ничего не записано.' : `Nothing here says ${(met[1] ?? 'when').toLowerCase()} I met ${whom}.`, own.filter((entry) => namesIt(entry.text, whom)).slice(0, 3));
  }
  if (met && name) {
    // a note's title says whom I met; what comes under it may name anyone who was there
    const who_ = tools.them;
    const line = who_ ? tools.has(MEETING_WORDS).find((entry) => saysMet(entry.kind === 'my note' ? entry.text.split(': ')[0] : entry.text, who_)) : undefined;
    if (line) return answered(tools.phrase(line, russian), 'mine', [], rest.filter((entry) => entry !== line));
    const first = life.people.find((person) => person.name === name)?.first;
    const near = who_ ? tools.naming(tools.has(formsOf(who_))).slice(0, 3) : [];
    if (russian) return unknown(`О знакомстве здесь ничего не записано.${first ? ` Первое сообщение: ${dayRu(first)}.` : ''}`, near);
    return unknown(`Nothing here says ${(met[1] ?? 'when').toLowerCase()} I met ${firstOf(name)}.${first ? ` Our first message is from ${when(first)}.` : ''}`, near);
  }

  // ---------- counts ----------
  if (HOMES.test(text)) {
    const runs = homeRuns(life.homes ?? new Map());
    const places = [...new Set(runs.map((run) => run.place))];
    if (!places.length) return unknown(russian ? 'Мои дома здесь не записаны.' : 'Nothing here says where I lived.');
    const since = runs.map((run) => run.from).sort()[0];
    const n = places.length;
    const say = russian ? `С ${ru.OF_MONTHS[Number(since.slice(5, 7)) - 1]} ${since.slice(0, 4)}, откуда начинаются мои данные: ${many(n, 'место', 'места', 'мест')}, ${joinedRu(places)}.`
      : `${n === 1 ? 'One home' : `${n} homes`} since ${when(since)}, where my data starts: ${joined(places)}.`;
    return answered(say, 'counted', rest.filter((entry) => entry.kind === 'home'));
  }
  const titles = titlesAsked(q, text, life, russian, rest);
  if (titles) return titles;

  if (DECIDE.test(text) && !WHOM.test(text)) return unknown(russian ? 'Это могу решить только я. Здесь об этом ничего нет.' : 'That one is mine to decide. Nothing here answers it.', rest);
  return null;
}

/** «Дедушки больше нет.»; a name whose cases aren't known is said so that it needs none. */
const noMore = (name: string) => (ru.declines(name) ? `${capital(ru.personRu(name, 1))} больше нет.` : `${name}: человека больше нет.`);

/** Whether a line has a name as I typed it in the question, with the same capital letter. */
function namesIt(text: string, typed: string): boolean {
  const word = typed.replace(/^(?:my|the)\s+/i, '');
  const at = text.toLowerCase().indexOf(word.toLowerCase());
  return at >= 0 && !/[\p{L}\p{N}]/u.test(text[at - 1] ?? '') && !/[\p{L}\p{N}]/u.test(text[at + word.length] ?? '');
}

// ---------- what I may have forgotten ----------

const TELLS = kindsOf(['my note', 'diary', 'my line', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'Keep note', 'comment']);
const FORGET_YEARS = 1; // a line this old, before the end of my data, may be forgotten

/** Which lines I was already told since the app opened (their day and length, never their words), and where in my life
 * to begin, from 0 to 1. */
export type Told = { from: number; lines: Set<string> };

/** The first of some lines that I wasn't told while the app is open, so asking again, or asking something close, brings another one.
 * When all of them were told, the one told longest ago. Without `told`, the first. */
export function nextOf<One>(told: Told | undefined, all: One[], key: (one: One) => string): One | null {
  if (!told || !all.length) return all[0] ?? null;
  const heard = [...told.lines];
  const pick = all.find((one) => !told.lines.has(key(one))) ?? all.reduce((a, b) => (heard.indexOf(key(b)) < heard.indexOf(key(a)) ? b : a));
  told.lines.delete(key(pick)); // to the end, as the one told last
  told.lines.add(key(pick));
  return pick;
}

/** Whether a question asks for something I forgot: asked again, it gets another line. */
/** Asks for something I may have forgotten, not for a guess: «Предскажи что-нибудь обо мне» is future.ts's. */
export const asksForgotten = (given: string) => FORGOT.test(given.trim()) && !/предска|погада|угада|прогноз/iu.test(given);

/** One line of my own from well before now that I may have forgotten: another each time I ask, until every one was told
 * (without `life.told`, another each day). Never about someone who has died or that I keep out of Today, never from a
 * time I handle with care, never one with hard words. */
export function forgotten(life: LeadLife, marks: Marks, own: Entry[]): Entry | null {
  const all = own.filter((entry) => TELLS.has(entry.kind) && entry.day.length === 10 && entry.day <= life.today);
  // what I wrote under somebody's post says little on its own
  const without = all.filter(({ kind }) => kind !== 'comment');
  const told = without.length > 20 ? without : all;
  const end = told.length ? told[told.length - 1].day : '';
  const before = `${Number(end.slice(0, 4)) - FORGET_YEARS}${end.slice(4)}`;
  const away = [...marks.gone.keys(), ...marks.quiet].map((name) => wordOf(name).toLowerCase());
  const heard = life.told;
  const key = (entry: Entry) => `${entry.day} ${entry.text.length}`;
  const fine = (entry: Entry) => {
    if (heard?.lines.has(key(entry))) return false;
    if (entry.day > before || caredBy(marks)(entry.day) || dayOff(life.mine, entry.day)) return false;
    if (entry.text.split(/\s+/, 3).length < 3) return false;
    const low = entry.text.toLowerCase();
    return !away.some((name) => low.includes(name)) && !hurts(entry.text) && mayMention(life.mine, entry.text) && !letRest(life.mine, entry.text) && !namesGone(life.mine, entry.text);
  };
  // from the day's own place on, so a long life isn't read whole for one line
  const day = Math.floor(Date.parse(`${life.today}T00:00:00Z`) / 86400000);
  const from = (lines: Entry[], enough: number): Entry[] => {
    const out: Entry[] = [];
    // each next one from another part of my life, not the day after
    const start = heard ? Math.floor(((heard.from + heard.lines.size * 0.618034) % 1) * lines.length) : day * 7;
    for (let i = 0; i < lines.length && out.length < enough; i++) {
      const one = lines[(start + i) % lines.length];
      if (fine(one)) out.push(one);
    }
    return out;
  };
  // what I gave a title I remember better
  // and a line that tells of something says more than "we are the champions"
  const small = from(told.filter((entry) => entry.kind !== 'my note'), 12);
  const some = small.length >= 5 ? small : from(told, 12);
  // a line that is whole on its own, or a note with a title: not «а вот Лео, например»
  const whole = ({ kind, text }: Entry) => kind === 'my note' || (text.split(/\s+/u, 9).length > 8 && /^[\p{Lu}\d«"“]/u.test(text) && !/https?:|@/u.test(text));
  const pick = some.find((one) => telling(one.text) > 0 && whole(one)) ?? from(told.filter(({ kind }) => kind === 'my note'), 4).find(whole) ?? some.find(({ text }) => telling(text) > 0) ?? some[0] ?? null;
  if (!heard) return pick;
  if (pick) heard.lines.add(key(pick));
  else {
    // all of them were told: from the start again
    const mine = [...heard.lines].filter((line) => /^\d/u.test(line)); // the guesses and the kind lines told have keys of their own
    for (const line of mine) heard.lines.delete(line);
    if (mine.length) return forgotten(life, marks, own);
  }
  return pick;
}

// ---------- books and shows, with a date and without ----------

const COUNT = re(`${B}how\\s+many${E}|${B}сколько${E}`);
const WHAT = re(`^\\s*(?:what|which)${E}|^\\s*(?:list|show)${E}|^\\s*(?:что|какие)${E}`);
const FILLER = new Set('netflix нетфликс series total far list read finished finish смотрел смотрела посмотрел посмотрела прочитал прочитала читал читала всего сериалов сериалы сериал фильмов книг книги'.split(' '));

/** "How many books have I read", "what have I watched", "what did I watch on Netflix": one total, with how many have no
 * date, instead of two numbers that disagree. */
function titlesAsked(q: Asking, text: string, life: LeadLife, russian: boolean, rest: Entry[]): Reply | null {
  const kind = q.kinds.has('watched') ? 'watched' : q.kinds.has('book read') ? 'book read' : null;
  if (!kind || !life.titles || q.names.some((each) => each.length) || q.places.some(Boolean)) return null;
  if ([...q.kinds].some((one) => one !== kind) || !(COUNT.test(text) || WHAT.test(text))) return null;
  if (q.typed.some((word) => !FILLER.has(word))) return null;
  const { times, vague } = timesIn(text, life.today);
  if (vague || times.length > 1) return null;
  const shows = kind === 'watched';
  const time = times[0] ?? null;
  const monthOf = (day: string) => Number(day.slice(0, 4)) * 12 + (day.length >= 7 ? Number(day.slice(5, 7)) - 1 : 0);
  const inside = (day: string) => !time || (day.length >= 7 ? monthOf(day) >= time[1] && monthOf(day) <= time[2] : monthOf(day) >= time[1] && monthOf(day) + 11 <= time[2]);
  const dated = life.titles.dated.filter((one) => one.shows === shows && inside(one.day));
  const names = new Map(dated.map((one) => [casefold(one.title), one]));
  const undated = time ? [] : life.titles.undated.filter((one) => one.shows === shows && !names.has(casefold(one.title)));
  const total = names.size + undated.length;
  const lines = rest.filter((entry) => entry.kind === kind && inside(entry.day)).slice(0, 3);
  const during = time ? (russian ? ` ${ru.during(time[1], time[2])}` : ` ${time[0].startsWith('before ') ? '' : time[0].includes(' to ') ? 'from ' : 'in '}${time[0]}`) : '';
  if (/netflix|нетфликс/iu.test(text)) {
    return unknown(russian ? 'Здесь не записано, где я это смотрю.' : 'My data doesn’t say which shows I watched there.', rest.filter((entry) => entry.kind === kind));
  }
  if (!total) return unknown(russian ? `Здесь нет ни одн${shows ? 'ого сериала' : 'ой книги'}${during}.` : `Nothing here says what I ${shows ? 'watched' : 'read'}${during}.`);
  const latest = [...names.values()].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const none = undated.length;
  // "which books did I read in 2025" asks for the books, and "how many" for the number
  const list = time && total > 3 && WHAT.test(text) && !COUNT.test(text) ? latest.slice(0, 6).map((one) => one.title.replace(/ \([^()]*#[^()]*\)$/u, '')) : null;
  if (russian) {
    const noun = shows ? many(total, 'сериал', 'сериала', 'сериалов') : many(total, 'книга', 'книги', 'книг');
    const last = list ? ` Последние из них: ${ru.inWords(list)}.` : latest.length ? ` Из тех, что с датой, последн${shows ? 'ий' : 'яя'}: ${latest[0].title}.` : '';
    return { ...(answered(`${capital(during ? `${during.trim()} ` : '')}${noun}${none ? `, из них без даты: ${none}` : ''}.${last}`, 'counted', lines, rest.filter((entry) => !lines.includes(entry))) as Extract<Reply, { kind: 'answer' }>), titles: true };
  }
  const noun = `${total} ${shows ? 'show' : 'book'}${total === 1 ? '' : 's'}`;
  const some = none ? (none === total ? (total === 1 ? ', with no date' : ', all with no date') : `, ${none} of them with no date`) : '';
  const last = latest.length ? ` The latest was ${latest[0].title}, in ${when(latest[0].day.slice(0, 7))}.` : '';
  const say = time ? `${capital(during.trim())} I ${shows ? 'watched' : 'read'} ${total <= 3 ? joined(latest.map((one) => one.title)) : noun}${list ? `, the latest of them ${joined(list)}` : ''}.` : `I ${shows ? 'watched' : 'read'} ${noun}${some}.${last}`;
  return { ...(answered(say, 'counted', lines, rest.filter((entry) => !lines.includes(entry))) as Extract<Reply, { kind: 'answer' }>), titles: true };
}

/** The books and shows of my life for `titlesAsked`, once per life: each with its day, and the ones with no date. */
export type Titles = { dated: { shows: boolean; title: string; day: string }[]; undated: { shows: boolean; title: string }[] };
export function titlesOf(files: Pick<import('./readers.ts').FileLife, 'watched' | 'books' | 'undatedShows' | 'undatedBooks'>, mine: LeadLife['mine']): Titles {
  const dated: Titles['dated'] = [];
  for (const [month, shows] of files.watched) for (const title of shows.keys()) dated.push({ shows: true, title, day: month });
  for (const books of files.books.values()) for (const [day, title] of books) dated.push({ shows: false, title, day });
  const undated: Titles['undated'] = undatedItems(files, mine).map((item) => ({ shows: item.kind === 'show', title: item.title }));
  const left = new Set(undated.map((one) => `${one.shows} ${one.title}`));
  for (const item of undatedItems(files)) {
    const kept = said(mine, mineKey.when(item.kind, item.title));
    if (kept && !left.has(`${item.kind === 'show'} ${item.title}`)) dated.push({ shows: item.kind === 'show', title: item.title, day: kept.split(/[|/]/)[0].trim() });
  }
  return { dated, undated };
}
