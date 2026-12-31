// How two people greet each other and say goodbye: "how do I say hi to Mom", «как Вера желает мне спокойной ночи», and the name that stands
// beside a greeting ("What do I call Mom", between.ts). No line tells it, the messages show it, so it is counted.
//
// People greet in playful, misspelled and private ways that no list has. So there are two ways to know a greeting: the words everybody
// uses, and what this one person writes on day after day, once a day, as the first message of it. What closes the day the same way is a
// goodbye. Letters written twice, emoji and marks make no other greeting.
//
// In English and Russian. Phone-only.

import { NEXT, type Entry } from './ask.ts';
import { kinOf } from './kin.ts';
import { answeredAt, wroteAt } from './minutes.ts';
import { isPetOf } from './pets.ts';
import { toldOf } from './told.ts';
import * as ru from './words.ts';

// ---------- the question ----------

export type Kind = 'hi' | 'bye' | 'night';
export type GreetAsked = { who: string; mine: boolean; kind: Kind; morning: boolean; /** asked of the past */ past: boolean; /** "usually", "in my messages": of many times, and not of one goodbye */ habit: boolean };

export const HABIT_EN = /(?<!\p{L})(?:usual(?:l?y)?|normal(?:l?y)?|always|typical(?:ly)?|general(?:ly)?|mostly|most(?: (?:often|of the time))?|often|commonly|tend to|like to|use(?:d)? to|every (?:day|night|morning|evening|time)|each (?:day|night|morning|time)|(?:in|over|by|via|on) (?:(?:my|our|the|his|her|their) )?(?:texts?|messages?|chats?|dms?|texting|messaging)|when (?:i|we|he|she|they) (?:text|write|message|chat)(?: (?:to )?(?:me|each other))?)(?!\p{L})/gu;
export const ALSO_EN = /(?<!\p{L})(?:ever|first|really|actually|exactly|these days|nowadays|now|in the (?:mornings?|evenings?)|at night|before bed)(?!\p{L})/gu;
const TALK = "(?:(?:my|our|the|his|her|their|a|an|all|every|each|new|up|off) )*(?:messages?|texts?|chats?|conversations?|convos?|dms?|talks?|letters?|days?)";
export const HI_EN = 'hi|hey|hello|helo|hiya|yo|howdy|good (?:morning|afternoon|evening|day)|morning|gm|hola';
export const BYE_EN = 'good ?bye|bye(?: bye)?|farewell|see (?:you|ya)|cya|later';
export const NIGHT_EN = 'good ?night|goodnite|night(?: night)?|gn|sweet dreams';
/** What is done, and how it stands when it is done to somebody (`to`) and to me. */
const ACTS_EN: [Kind, string][] = [
  ['hi', `greet|(?:say|send|write|text) (?:${HI_EN}) to|(?:start|begin|open|initiate) ${TALK} (?:to|with)`],
  ['night', `(?:say|send|write|text) (?:a )?(?:${NIGHT_EN}) to`],
  ['bye', `(?:say|send|write|text) (?:a )?(?:${BYE_EN}) to|sign off(?: ${TALK})? (?:to|with)|(?:end|finish|close|wrap up) ${TALK} (?:to|with)`],
];
const GIVE_EN: [Kind, string][] = [['hi', `(?:text|write|wish|tell|send|say) (?<who>.+?) (?:a )?(?:${HI_EN})`], ['night', `(?:text|write|wish|tell|send) (?<who>.+?) (?:a )?(?:${NIGHT_EN})`], ['bye', `(?:text|write|tell|send) (?<who>.+?) (?:a )?(?:${BYE_EN})`]];
const NOUN_EN: [Kind, string][] = [['hi', 'greetings?|hellos?|openers?|opening(?: (?:line|words?|message))?|way (?:to greet|of greeting|to say (?:hi|hello)(?: to)?)'], ['night', 'good ?nights?|way (?:to say|of saying) good ?night(?: to)?'], ['bye', 'good ?byes?|sign ?offs?|way (?:to say|of saying) (?:good ?)?bye(?: to)?']];
const HOW_EN = '(?:how|what|whats|in what way|which way|what way|with what words?|what words?|which words?)';
const one = (source: string): RegExp => new RegExp(`^${source}$`, 'u');
type Pattern = [Kind, boolean, RegExp];
const PATTERNS_EN: Pattern[] = [
  ...ACTS_EN.flatMap(([kind, act]): Pattern[] => [
    [kind, true, one(`${HOW_EN} (?:do|did|would|'d)? ?i (?:say (?:when i|to) )?(?:${act}) (?<who>.+?)(?: with)?`)],
    [kind, false, one(`${HOW_EN} (?:do|does|did|would|'s|'d) (?<who>.+?) (?:say (?:when (?:he|she|they)|to) )?(?:${act.replace(/greet\|/u, 'greets?|')}) me(?: with)?`)],
    [kind, true, one(`what (?:do|did) i say to (?<who>.+?) (?:when i|to) (?:${act}) (?:her|him|them)`)],
  ]),
  ...GIVE_EN.flatMap(([kind, act]): Pattern[] => [
    [kind, true, one(`${HOW_EN} (?:do|did) i ${act}`)],
    [kind, false, one(`${HOW_EN} (?:do|does|did) (?<who>.+?) ${act.replace('(?<who>.+?)', 'me')}`)],
  ]),
  ...NOUN_EN.flatMap(([kind, noun]): Pattern[] => [
    [kind, true, one(`what(?:'?s| is| are| was| were) my (?:most )?(?:common |favorite |own )?(?:${noun}) (?:(?:to|for|with) )?(?<who>.+?)`)],
    [kind, false, one(`what(?:'?s| is| are| was| were) (?<who>.+?)(?:'s|s) (?:most )?(?:common |favorite |own )?(?:${noun}) (?:(?:to|for|with) )?me`)],
  ]),
  // "how do my messages to Theo start", "how do Theo's messages to me end"
  ['hi', true, one('how (?:do|does|did) my (?:messages?|texts?|chats?) (?:to|with) (?<who>.+?) (?:start|begin|open)')],
  ['hi', false, one("how (?:do|does|did) (?<who>.+?)(?:'s|s) (?:messages?|texts?|chats?)(?: (?:to|with) me)? (?:start|begin|open)")],
  ['bye', true, one('how (?:do|does|did) my (?:messages?|texts?|chats?) (?:to|with) (?<who>.+?) (?:end|finish|close)')],
  ['bye', false, one("how (?:do|does|did) (?<who>.+?)(?:'s|s) (?:messages?|texts?|chats?)(?: (?:to|with) me)? (?:end|finish|close)")],
  // "how does Theo say good night", "how does Theo start his messages", with nobody named they go to
  ['hi', false, one(`${HOW_EN} (?:do|does|did) (?<who>.+?) say (?:${HI_EN})`)],
  ['night', false, one(`${HOW_EN} (?:do|does|did) (?<who>.+?) say (?:${NIGHT_EN})`)],
  ['bye', false, one(`${HOW_EN} (?:do|does|did) (?<who>.+?) say (?:${BYE_EN})`)],
  ['hi', false, one(`${HOW_EN} (?:do|does|did) (?<who>.+?) (?:start|begin|open) ${TALK}(?: with)?`)],
  ['bye', false, one(`${HOW_EN} (?:do|does|did) (?<who>.+?) (?:sign off|(?:end|finish|close) ${TALK})(?: with)?`)],
];

export const HABIT_RU = /(?<!\p{L})(?:обычно|всегда|часто|чаще(?: всего)?|как правило|постоянно|каждый (?:день|вечер|раз)|каждое утро|в (?:(?:моих|наших|своих|его|ее) )?(?:сообщениях|переписке|чате|чатах|смс|телеграме|ватсапе)|когда (?:пишу|пишет))(?!\p{L})/gu;
export const ALSO_RU = /(?<!\p{L})(?:вообще|именно|сейчас|теперь|раньше|по утрам|утром|по вечерам|вечером|перед сном|я сама|я сам|же|то|это)(?!\p{L})/gu;
const TALK_RU = '(?:(?:мои|свои|наши|все|новые|каждый|каждое|каждую|наш|нашу|свой|новый|новую) )*(?:сообщени[ея]|переписк[уи]|чаты?|разговоры?|бесед[уы]|письм[оа]|смс|день|общение)';
export const HI_RU = 'привет(?:ик)?|здравствуй(?:те)?|добр(?:ое|ого) утр[оа]|добр(?:ый|ого) (?:день|дня|вечер|вечера)';
/** Of many times only: «поздороваться» asks for advice, and «попрощалась» of one goodbye. `me` and `them`: who does it. */
const ACTS_RU: [Kind, /** I do */ string, /** they do */ string][] = [
  ['hi', `здороваюсь|приветствую|(?:говорю|пишу) (?:${HI_RU})|желаю доброго утра|(?:начинаю|открываю) ${TALK_RU}`, `здоровается|здороваются|приветствует|приветствуют|(?:говорит|пишет) (?:${HI_RU})|желает доброго утра|(?:начинает|открывает) ${TALK_RU}`],
  ['night', '(?:желаю|говорю|пишу) (?:спокойной|доброй|сладких|хорошей) (?:ночи|снов)|прощаюсь на ночь', '(?:желает|говорит|пишет) (?:спокойной|доброй|сладких|хорошей) (?:ночи|снов)|прощается на ночь'],
  ['bye', `прощаюсь|(?:говорю|пишу) (?:пока|до свидания|до встречи)|(?:заканчиваю|завершаю) ${TALK_RU}`, `прощается|прощаются|(?:говорит|пишет) (?:пока|до свидания|до встречи)|(?:заканчивает|завершает) ${TALK_RU}`],
];
const PAST_RU: [Kind, string][] = [['hi', `здоровал(?:ась|ся|ись)|приветствовал[аи]?|(?:говорил|писал)[аи]? (?:${HI_RU})|начинал[аи]? ${TALK_RU}`], ['night', '(?:желал|говорил|писал)[аи]? (?:спокойной|доброй|сладких) (?:ночи|снов)'], ['bye', `прощал(?:ась|ся|ись)|(?:говорил|писал)[аи]? (?:пока|до свидания)|заканчивал[аи]? ${TALK_RU}`]];
const HOW_RU = /^(?:как(?:ими словами| именно)?|чем|с чего|что я (?:говорю|пишу) когда|что (?=.*когда )) /u;
const BETWEEN_RU = new RegExp(`(?<!\\p{L})(?<does>(?:желал|говорил|писал|начинал|заканчивал)[аи]?|жела(?:ю|ет)|говор(?:ю|ит)|пиш(?:у|ет)|(?:начина|открыва|заканчива|заверша)(?:ю|ет)) (?<who>\\p{L}+(?: \\p{L}+){0,2}?) (?<what>(?:спокойной|доброй|сладких|хорошей) (?:ночи|снов)|${HI_RU}|пока|до свидания|до встречи|${TALK_RU})(?!\\p{L})`, 'u');
const TO_ME_RU = /(?<!\p{L})(?:со мной|ко мне|меня|мне)(?!\p{L})/u;
const the = (source: string): RegExp => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'u');
const [DO_RU, THEY_RU, DID_RU] = [ACTS_RU.map(([kind, i]) => [kind, the(i)] as const), ACTS_RU.map(([kind, , they]) => [kind, the(they)] as const), PAST_RU.map(([kind, did]) => [kind, the(did)] as const)];

export const tidied = (text: string): string => text.replace(/\s+/gu, ' ').trim();
/** Who greets whom in a question, or null when it asks for something else: `who` is what is left of it, held to somebody I write with. */
export function greetAsked(typed: string, russian: boolean): GreetAsked | null {
  if (!russian) {
    if (!/^(?:how|what|in what|which|with what)/u.test(typed)) return null;
    const q = tidied(typed.replace(HABIT_EN, ' ').replace(ALSO_EN, ' ')).replace(/ (?:and|or) (?:hi|hello|bye)(?= )/u, '');
    for (const [kind, mine, is] of PATTERNS_EN) {
      const who = is.exec(q)?.groups?.who;
      if (!who || /^(?:i|we|you|it)$/u.test(who)) continue;
      return { who, mine, kind, morning: /(?<!\p{L})(?:morning|gm)(?!\p{L})/u.test(q), past: /(?<!\p{L})did(?!\p{L})|used? to/u.test(typed), habit: q !== tidied(typed.replace(ALSO_EN, ' ')) };
    }
    return null;
  }
  const q = tidied(typed.replace(HABIT_RU, ' ').replace(ALSO_RU, ' '));
  const how = HOW_RU.exec(q)?.[0];
  if (!how) return null;
  // «желаю маме спокойной ночи», «начинаю с Верой переписку»: the one it is said to stands in between
  let rest = q.slice(how.length).replace(BETWEEN_RU, '$<does> $<what> $<who>');
  const toMe = TO_ME_RU.test(rest);
  const first = /(?<!\p{L})я(?!\p{L})/u.test(rest) || /что я/u.test(how);
  const now = (toMe ? THEY_RU : DO_RU).find(([, is]) => is.test(rest));
  const [kind, is] = now ?? (toMe || first ? DID_RU.find(([, did]) => did.test(rest)) : undefined) ?? [];
  if (!kind || !is) return null;
  const morning = /утр/u.test(is.exec(rest)?.[0] ?? '');
  rest = tidied(rest.replace(is, ' ').replace(TO_ME_RU, ' ').replace(/(?<!\p{L})(?:я|и|с|со|к|ко|для|от|когда|в)(?!\p{L})/gu, ' '));
  return rest ? { who: rest, mine: !toMe, kind, morning, past: !now, habit: q !== tidied(typed.replace(ALSO_RU, ' ')) } : null;
}

// ---------- the words everybody uses ----------

/** Small letters, and every letter once: "Heeeyyy" is "hey". */
function bare(word: string): string {
  let is = BARE.get(word);
  if (is === undefined) {
    if (BARE.size > 50000) BARE.clear();
    BARE.set(word, (is = word.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'").replace(/(\p{L})\1+/gu, '$1')));
  }
  return is;
}
const BARE = new Map<string, string>(); // a long chat says the same few thousand words
type Core = { kind: Kind; /** means something else in a sentence: "morning run", «пока не знаю» */ alone?: true; learned?: true };
const CORES = new Map<string, Core>();
const put = (kind: Kind, list: string, alone?: true) => { for (const one of list.split('|')) CORES.set(one.split(' ').map(bare).join(' '), { kind, ...(alone ? { alone } : {}) }); };
put('hi', "hi|hey|heya|hiya|hello|hullo|hallo|howdy|what's up|whats up|wassup|good morning|goodmorning|good mornin|good afternoon|good evening|good day|top of the morning|rise and shine|wakey wakey|hola|buenos dias|buenos días|buen dia|buen día|buenas tardes|buenas|bonjour|guten morgen|guten tag|bom dia|namaste|shalom|aloha|привет|приветик|приветики|приветы|приветули|приветствую|прив|здравствуй|здравствуйте|здрасте|здрасьте|здарова|дарова|хай|хелло|хеллоу|салют|добрый день|добрый вечер|доброе утро|доброе утречко|доброго утра|доброго дня|доброго вечера|доброго времени суток|утро доброе|утречко доброе|с добрым утром");
put('hi', 'morning|mornin|evening|afternoon|yo|sup|gm|greetings|доброе|утречко|ку|хей|здоров|здорова', true);
put('night', 'good night|goodnight|good nite|goodnite|gn|night night|nighty night|sweet dreams|sleep well|sleep tight|buenas noches|dulces sueños|bonne nuit|gute nacht|спокойной ночи|спокойной ночки|доброй ночи|сладких снов|приятных снов|добрых снов|хороших снов|споки|споки ноки|спок ночи|спокойночи');
put('night', 'night|nite|nighty|ночи|спокойной|спок|снов', true);
put('bye', 'bye|bye bye|goodbye|good bye|byee|cya|see you soon|see you later|see you tomorrow|see you tonight|talk soon|talk later|talk to you soon|talk to you later|talk tomorrow|ttyl|farewell|so long|adios|adiós|hasta luego|hasta mañana|hasta pronto|пока пока|покеда|до свидания|до встречи|до завтра|до связи|до скорого|до вечера|всего доброго|всего хорошего|хорошего дня|хорошего вечера|удачного дня|береги себя');
put('bye', 'later|laters|see ya|see you|see u|take care|ciao|chao|пока|чао|целую|обнимаю|счастливо|бывай', true);
/** «привет» after a comma is no name. */
export const greets = (word: string): boolean => CORES.has(bare(word));
const LONGEST = 4; // words
const MY = /^(?:my|мой|моя|мое|мои)$/u;
const NIGHTLY = ['night', 'nite', 'dreams', 'ночи', 'ночь', 'ночки', 'снов'];

/** Said in place of a name: "night, kiddo", «привет, солнышко». */
export const DEARS = 'baby|babe|babes|bae|honey|hon|hun|sweetie|sweetheart|sweet ?pea|love|lover|darling|dear|dearest|sunshine|kiddo|kid|bestie|boo|queen|princess|angel|bro|dude|buddy|bud|pal|champ|chef|boss|sis|stranger|gorgeous|handsome|pumpkin|peanut|old man|(?:little|big|baby|my) (?:brother|sister|bro|sis)|my (?:love|dear|girl|boy|darling|angel|sunshine|friend|sweet)|mij[ao]|mi (?:amor|vida|reina|rey|ni[nñ][ao]|cielo|coraz[oó]n|sol|bella|linda)|cari[nñ]o|coraz[oó]n|nen[ae]|gordit[ao]|flac[ao]|солнышко|солнце|солнц|зайка|зая|зай|зайчик|зайчонок|милая|милый|любимая|любимый|дорогая|дорогой|родная|родной|родненькая|родненький|котик|кот[её]нок|киса|малыш|малышка|детка|деточка|доченька|дочка|доча|дочь|сынок|сынуля|внученька|внучка|внучок|красавица|красотка|красавчик|умница|дружище|друг|подруга|подружка|сестр[её]нка|сестричка|братишка|братик|братан|брат|бро|старик|чувак|рыбка|птичка|лапочка|ласточка|принцесса|крошка|(?:солнце|солнышко|радость|девочка|любовь) мо[её]|(?:радость|девочка|любовь) моя|моя (?:хорошая|девочка|дорогая|милая|любовь|радость|родная|красавица|умница)|мой (?:хороший|мальчик|дорогой|милый|родной)';
export const DEAR = new RegExp(`^(?:${DEARS})$`, 'iu');
const DEAR_BARE = new RegExp(DEAR.source.replace(/(\p{L})\1+/gu, '$1'), 'iu');
export const NO_NAME = new Set('ага угу конечно хорошо спасибо пожалуйста ладно ясно понятно круто класс супер отлично взаимно тоже давай можно надо нет да ок окей норм ура please thanks thank sure okay yeah yes nice cool great there all again guys everyone everybody you to from too and back me ladies girls boys friends fam team mom dad mama grandma всем вам тебя тебе еще ещё ребята девочки мальчики друзья народ коллеги еще раз как что это снова мама папа бабушка дорогие'.split(' '));
/** An answer or a word of every other message: none of them greets, however often it opens a day, and none is a name beside a greeting. */
const ANSWERS = new Set("yes yeah yep yea ye ya yup no nope nah ok okay oki okey k sure thanks thank thx ty please pls sorry lol lmao wow omg oh ah aw ugh hm hmm so and but the a an i im i'm it its it's is are was you u we he she they what why who when where how do did does can could just my not if in on at да нет не неа ага угу ок окей оки хорошо ладно спасибо пожалуйста понял поняла понятно ясно ого ой ох эх ах ну и а но я ты мы он она они это что че как где кто когда почему у меня мне тебе так вот там тут уже еще все можно давай прости извини блин боже класс круто супер норм нормально отлично очень good nice great best".split(' ').map(bare));
const LAUGH = /^(?:a*(?:ha)+h?|(?:he)+|lo+l|а*(?:ха)+х?|(?:хе)+|(?:хи)+|ах[ах]*)$/u;

// ---------- the messages ----------

/** A part of a message up to a mark, an emoji or a comma. */
type Piece = { words: string[]; typed: string[]; comma: boolean; asks: boolean };
type Message = { entry: Entry; day: string; pieces: Piece[]; first: boolean; last: boolean };
/** A letter, a digit, an apostrophe. Read by its number: a pattern over every message of a long chat takes a phone seconds. */
const inWord = (c: number): boolean => (c > 96 && c < 123) || (c > 64 && c < 91) || (c > 47 && c < 58) || c === 39 || c === 96 || c === 0x2018 || c === 0x2019 || (c > 0xbf && c < 0x2000 && c !== 0xd7 && c !== 0xf7) || (c > 0x3040 && c < 0xd800);
function piecesOf(text: string): Piece[] {
  const out: Piece[] = [];
  let its: Piece | null = null;
  for (let i = 0; i < text.length; ) {
    const c = text.charCodeAt(i);
    if (inWord(c)) {
      let end = i + 1;
      while (end < text.length && inWord(text.charCodeAt(end))) end += 1;
      const word = text.slice(i, end);
      if (!its) out.push((its = { typed: [], words: [], comma: false, asks: false }));
      its.typed.push(word);
      its.words.push(bare(word));
      i = end;
      continue;
    }
    // a space and a hyphen part words, and anything else ends the piece
    if (c !== 32 && c !== 45 && c !== 160) {
      if (its) its.comma = c === 44;
      its = null;
      if (c === 63 && out.length) out[out.length - 1].asks = true;
    }
    i += 1;
  }
  return out;
}
/** Only the beginning and the end of a long message can greet. */
const ends = (text: string): string => (text.length > 160 ? `${text.slice(0, 80).replace(/\S*$/u, '')}. ${text.slice(-60).replace(/^\S*/u, '')}` : text);
const EARLY = 240; // minutes: what is written at two at night belongs to the evening before

/** What one of us wrote to the other, message by message, with those that open and close a day. A file without hours keeps answers and what
 * stood alone in two lists, each in its order, so a day has two beginnings. */
function messagesOf(entries: Entry[], mine: boolean): Message[] {
  const out: Message[] = [];
  const days = new Map<string, { first: Message; last: Message; from: number; until: number }>();
  for (const entry of entries) {
    const told = toldOf(entry);
    if (!told || told.group || entry.day.length !== 10) continue;
    const text = mine ? told.mine : told.words;
    if (!text || /^https?:/iu.test(text)) continue;
    const reply = told.by !== null && told.mine !== '';
    const at = mine && reply ? answeredAt(entry) : wroteAt(entry);
    const day = mine || entry.wrote === undefined ? entry.day : entry.wrote;
    const parts = text.split(NEXT);
    parts.forEach((part, i) => {
      const message: Message = { entry, day: day ?? '', pieces: piecesOf(ends(part)), first: false, last: false };
      if (!message.pieces.length) return;
      out.push(message);
      if (!day) return;
      const key = at === null ? `${day} ${reply}` : `${at < EARLY ? 'before ' : ''}${day}`;
      const minute = (at ?? out.length) + i / 1000;
      const had = days.get(key);
      if (!had) days.set(key, { first: message, last: message, from: minute, until: minute });
      else {
        if (minute < had.from) Object.assign(had, { first: message, from: minute });
        if (minute >= had.until) Object.assign(had, { last: message, until: minute });
      }
    });
  }
  for (const { first, last } of days.values()) { first.first = true; last.last = true; }
  return out;
}

// ---------- the greetings of one person ----------

type Seen = { n: number; first: number; last: number; days: number; day: number; /** the first day of it */ since: number; /** nothing or a comma comes after it */ ends: number };
/** Greets again and again and says nothing else: on days enough, about once on each, most often at the beginning (or the end) of it, and on
 * one of twelve days we write, from the first time to the last. "At the pool" opens a day too, but on one of a hundred. */
const [DAYS, SHARE] = [6, 0.08];
const [DAYS_OF_PLAIN, SHARE_OF_PLAIN] = [20, 0.3]; // of everyday words
function learned(messages: Message[], isName: (words: string[]) => boolean): Map<string, Core> {
  const out = new Map<string, Core>();
  const some = new Map<string, Seen>();
  // two and three words are counted only behind a first word that is there often enough: a long chat has fifty thousand others
  const opens = new Map<string, number>();
  for (const { pieces: [{ words: [word] }] } of messages) opens.set(word, (opens.get(word) ?? 0) + 1);
  let [day, before] = [0, '']; // the days we wrote, by their number
  for (const { pieces: [piece], day: on, first, last } of messages) {
    if (on !== before) { day += 1; before = on; }
    if (piece.asks) continue;
    const most = (opens.get(piece.words[0]) ?? 0) < DAYS ? 0 : Math.min(3, piece.words.length);
    for (let n = 1, key = ''; n <= most; n++) {
      key = n === 1 ? piece.words[0] : `${key} ${piece.words[n - 1]}`;
      let its = some.get(key);
      if (!its) some.set(key, (its = { n: 0, first: 0, last: 0, days: 0, day: 0, since: day, ends: 0 }));
      its.n += 1;
      if (first) its.first += 1;
      if (last) its.last += 1;
      if (its.day !== day) { its.days += 1; its.day = day; }
      if (n === piece.words.length) its.ends += 1;
    }
  }
  const base = { first: messages.filter(({ first }) => first).length / messages.length, last: messages.filter(({ last }) => last).length / messages.length };
  const daily = [...some].filter(([, its]) => !(its.days < DAYS || its.n > 1.3 * its.days || its.ends < 3 || its.ends < 0.05 * its.n)).map(([key, its]) => ({ key, its, words: key.split(' ') }));
  for (const { key, its, words } of daily.sort((a, b) => a.words.length - b.words.length)) {
    if (CORES.has(key) || ANSWERS.has(words[0]) || LAUGH.test(words[0]) || /^\d/u.test(key) || (words.length === 1 && words[0].length < 3)) continue;
    // "hoppity hop mama", where "hoppity hop" is one already
    if (words.some((_, i) => i > 0 && (out.has(words.slice(0, i).join(' ')) || CORES.has(words.slice(0, i).join(' '))))) continue;
    const share = its.days / (its.day - its.since + 1);
    if (share < SHARE || ((its.days < DAYS_OF_PLAIN || share < SHARE_OF_PLAIN) && words.every((word) => isPlain(word)))) continue;
    if (isName(words)) continue;
    const often = (['first', 'last'] as const).map((side) => (base[side] > 0.5 ? 0 : (its[side] / its.n - base[side]) / (1 - base[side])));
    if (Math.max(...often) < 0.5) continue;
    out.set(key, { kind: often[0] >= often[1] ? 'hi' : words.some((word) => NIGHTLY.some((one) => word === bare(one) || (word.length > 3 && near(word, bare(one))))) ? 'night' : 'bye', learned: true });
  }
  return out;
}
const isPlain = (word: string): boolean => ru.isReal(word) || ru.looksLikePast(word);

/** One letter more, less, other, or two of them changed about. */
export function near(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return a === b;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

export type Hit = { entry: Entry; kind: Kind; core: string; learned: boolean; /** as it was typed, in small letters */ said: string; /** the name beside it */ call: string | null; calledAs: string | null };
export type Voice = { hits: Hit[]; /** the names that stand beside a greeting, the most used first */ calls: { call: string; as: string; n: number }[]; /** the greetings no list has */ own: string[] };

const VOICES = new WeakMap<Entry[], Map<string, Voice>>();
/** How one of two people greets the other, once for each of them. `to`: the first name of the one who is greeted. */
export function voiceOf(found: Entry[], names: string[], mine: boolean, to: string, lines: () => Entry[]): Voice {
  let had = VOICES.get(found);
  if (!had) VOICES.set(found, (had = new Map()));
  const key = `${mine} ${names.join('|')}`;
  let its = had.get(key);
  if (!its) had.set(key, (its = voiceIn(messagesOf(lines(), mine), to.toLowerCase())));
  return its;
}
function voiceIn(messages: Message[], to: string): Voice {
  if (!messages.length) return { hits: [], calls: [], own: [] };
  const name = bare(to);
  const isMe = new Map<string, boolean>();
  const isName = (word: string): boolean => { let is = isMe.get(word); if (is === undefined) isMe.set(word, (is = name.length > 1 && (word === name || ru.sameName(name, word) || isPetOf(to, word)))); return is; };
  const isDear = (word: string, as: string): boolean => DEAR_BARE.test(word) || kinOf(as.toLowerCase()) !== null || isName(word) || hailed.has(word);
  /** What stands before a greeting is a name: "Bee, good morning". */
  const hailed = new Set<string>();
  const before = new Map<string, Set<string>>();
  for (const { day, pieces: [piece, next] } of messages) {
    const [word, ...after] = piece.words;
    if ((after.length ? CORES.get(after.join(' ')) : piece.comma && next ? CORES.get(next.words.join(' ')) : undefined)?.kind !== 'hi' || ANSWERS.has(word) || CORES.has(word) || NO_NAME.has(word)) continue;
    const days = before.get(word) ?? new Set();
    before.set(word, days.add(day));
    if (days.size > 2) hailed.add(word);
  }
  const dear = (words: string[], as: string[]): boolean => {
    if (!words.length || words.length > 3) return false;
    if (words.length === 1) return isDear(words[0], as[0]);
    if (DEAR_BARE.test(words.join(' '))) return true;
    if (words.some((word) => ANSWERS.has(word) && word !== 'my')) return false;
    return MY.test(words[0]) || MY.test(words[words.length - 1]) || (words.length === 2 && words.some((word, i) => isDear(word, as[i])) && words.every((word) => !NO_NAME.has(word)));
  };
  const own = learned(messages, (words) => dear(words, words));
  const cores = (key: string): Core | undefined => own.get(key) ?? CORES.get(key);
  // a slip of the finger in a longer word of a greeting is the same greeting
  const often = new Map<string, number>();
  for (const { pieces: [{ words: [word] }] } of messages) often.set(word, (often.get(word) ?? 0) + 1);
  const known = new Map<string, string[]>(); // by the first letter
  const begins = new Set<string>();
  for (const one of [...CORES.keys(), ...own.keys()]) one.split(' ').forEach((word, i) => { if (!i) begins.add(word); if (word.length > 4 && !cores(one)?.alone) { const had = known.get(word[0]); if (!had) known.set(word[0], [word]); else if (!had.includes(word)) had.push(word); } });
  const right = new Map<string, string>();
  const righted = (word: string): string => {
    if (word.length < 5) return word;
    let is = right.get(word);
    if (is === undefined) right.set(word, (is = known.get(word[0])?.find((one) => near(word, one) && (word === one || (!isPlain(word) && 10 * (often.get(word) ?? 0) <= Math.max(10, often.get(one) ?? 0)))) ?? word));
    return is;
  };
  const coreAt = (words: string[], from: number): { core: string; n: number; is: Core } | null => {
    if (from >= words.length || !begins.has(righted(words[from]))) return null;
    for (let n = Math.min(LONGEST, words.length - from); n > 0; n--) {
      const core = words.slice(from, from + n).map(righted).join(' ');
      const is = cores(core);
      if (is) return { core, n, is };
    }
    return null;
  };
  type Raw = Hit & { rest: string[]; restAs: string[]; /** a greeting only when a name comes after it */ maybe: boolean };
  const raw: Raw[] = [];
  for (const { entry, pieces } of messages) {
    // a greeting opens a message, alone or after a name: "Mom, hi". A goodbye stands at the beginning or at the end
    const places: [piece: number, from: number, closing: boolean][] = [[0, 0, false]];
    if (pieces[0].words.length > 1 && dear(pieces[0].words.slice(0, 1), pieces[0].typed)) places.push([0, 1, false]);
    else if (pieces.length > 1 && pieces[0].comma && dear(pieces[0].words, pieces[0].typed)) places.push([1, 0, false]);
    for (let i = Math.max(0, pieces.length - 3); i < pieces.length; i++) { places.push([i, 0, true]); if (/^(?:ok|oki|well|alright|so|love|ну|ладно|все|давай|ок|хорошо)$/u.test(pieces[i].words[0])) places.push([i, 1, true]); }
    const had = new Set<string>();
    for (const [i, from, closing] of places) {
      const piece = pieces[i];
      const at = coreAt(piece.words, from);
      if (!at || (closing && at.is.kind === 'hi') || had.has(at.core)) continue;
      const until = from + at.n;
      let [rest, restAs] = [piece.words.slice(until), piece.typed.slice(until)];
      if (!rest.length && piece.comma && pieces[i + 1] && pieces[i + 1].words.length < 4) [rest, restAs] = [pieces[i + 1].words, pieces[i + 1].typed];
      if (at.is.alone && piece.asks) continue;
      had.add(at.core);
      const before = from === 1 && !closing ? pieces[0] : i === 1 && !closing ? pieces[0] : null;
      if (before && !rest.length) [rest, restAs] = from === 1 ? [before.words.slice(0, 1), before.typed.slice(0, 1)] : [before.words, before.typed];
      const said = piece.typed.slice(from, until).join(' ').toLowerCase();
      raw.push({ entry, kind: at.is.kind, core: at.core, learned: !!at.is.learned, said, call: null, calledAs: null, rest, restAs, maybe: !!at.is.alone && from + at.n < piece.words.length });
    }
  }
  // a name of our own beside a greeting: the same word there on several days, and no word of every other message
  const beside = new Map<string, Set<string>>();
  for (const { rest, entry, maybe } of raw) if (maybe ? rest.length === 1 && !isPlain(rest[0]) : rest.length > 0 && rest.length < 3) { const all = rest.join(' '); const days = beside.get(all) ?? new Set(); days.add(entry.day); beside.set(all, days); }
  const isCall = (words: string[], as: string[]): boolean => {
    if (!words.length || words.length > 3) return false;
    const all = words.join(' ');
    if (dear(words, as)) return true;
    const days = beside.get(all)?.size ?? 0;
    return !words.some((word) => ANSWERS.has(word) || NO_NAME.has(word) || LAUGH.test(word) || /\d/u.test(word) || word.length < 2) && cores(all) === undefined && days >= (words.some((word) => isPlain(word)) ? DAYS : 3);
  };
  const hits: Hit[] = [];
  for (const { rest, restAs, maybe, ...hit } of raw) {
    // "Morning Bee Slept so well": messages in a row may stand here as one, and the next begins with a capital letter
    let n = Math.min(3, rest.length);
    while (n > 0 && !((n === rest.length || /^\p{Lu}/u.test(restAs[n])) && isCall(rest.slice(0, n), restAs.slice(0, n)))) n -= 1;
    if (n) hits.push({ ...hit, call: rest.slice(0, n).join(' '), calledAs: restAs.slice(0, n).join(' ').toLowerCase() });
    else if (!maybe) hits.push(hit);
  }
  const counted = new Map<string, { n: number; as: string[] }>();
  for (const { call, calledAs } of hits) if (call) { const had = counted.get(call); if (had) { had.n += 1; had.as.push(calledAs as string); } else counted.set(call, { n: 1, as: [calledAs as string] }); }
  return { hits, own: [...own.keys()], calls: [...counted].map(([call, { n, as }]) => ({ call, n, as: usual(as) })).sort((a, b) => b.n - a.n) };
}

/** The way it is written most, and of two the shorter one. */
export function usual(ways: string[]): string {
  const times = new Map<string, number>();
  for (const way of ways) times.set(way, (times.get(way) ?? 0) + 1);
  return [...times].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1))[0][0];
}

/** The same greeting counted, the most used first; with the name beside it when one name stands there half of the time. */
export type Way = { said: string; n: number; entries: Entry[] };
export function waysOf(hits: Hit[]): Way[] {
  const by = new Map<string, Hit[]>();
  const put = (key: string, hit: Hit) => { const had = by.get(key); if (had) had.push(hit); else by.set(key, [hit]); };
  for (const hit of hits) put(hit.core.replace(/ /gu, ''), hit);
  const out: (Way & { learned: boolean })[] = [];
  const add = (some: Hit[], called: boolean) => { if (some.length) out.push({ said: usual(some.map(({ said }) => said)) + (called ? `, ${usual(some.map(({ calledAs }) => calledAs ?? ''))}` : ''), n: some.length, entries: some.map(({ entry }) => entry), learned: some[0].learned }); };
  for (const its of by.values()) {
    const calls = its.flatMap(({ call }) => (call ? [call] : []));
    const most = calls.length > 1 ? usual(calls) : null;
    const called = its.filter(({ call }) => call !== null && call === most);
    if (called.length > 1 && 2 * called.length >= its.length) { add(called, true); add(its.filter(({ call }) => call !== most), false); } else add(its, false);
  }
  out.sort((a, b) => b.n - a.n);
  // what opens a day only now and then says little beside a greeting of every day
  return out.filter(({ n, learned: own }, i) => i === 0 || (n > 1 && n >= (own ? 0.05 : 0.02) * out[0].n));
}
