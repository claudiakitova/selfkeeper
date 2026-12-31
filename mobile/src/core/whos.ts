// Questions that ask for a person: who I live with, who my family is, who was with me in Lisbon, who calls me sweetheart, who my cat is, when I
// last wrote to somebody. The search answered them with whatever line had one of the words: "Who do I live with?" with a wish to live by the
// sea, "List my friends" with a to-do about a shelf. Here they are answered with a person, or with the plain word that my data doesn't say.
//
// Nobody who died, whom I keep out or whom I parted from is named. In English and Russian. Phone-only.

import { placeAsked, quote, sameName, tellable } from './again.ts';
import { words as wordsIn, type Entry, type Marks } from './ask.ts';
import { MONTH_NAMES, when } from './dates.ts';
import { closeOne, kinOf } from './kin.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { lostBy } from './over.ts';
import { whoIs } from './people.ts';
import { mentions } from './person.ts';
import { isPetOf } from './pets.ts';
import { placeQuestion } from './placetimes.ts';
import { plainAsked, START } from './plan.ts';
import { toolsOf, type Tools } from './self.ts';
import { upper } from './theday.ts';
import { theirDay } from './theirday.ts';
import { whoByMyWords } from './whois.ts';
import * as ru from './words.ts';

export type Finds = {
  /** the one in my chats that these words name */
  who: (words: string) => string | null;
  /** the places of my life in these words */
  places: (words: string) => string[];
  hide: ((entry: Entry) => boolean) | null;
};
type With = Finds & { life: LeadLife; russian: boolean; tools: Tools };

const re = (pattern: string) => new RegExp(pattern, 'u');
const answered = (say: string, from: 'mine' | 'counted' | 'chats' | 'data', lines: Entry[] = []): Reply => ({ kind: 'answer', say, from, lines: lines.slice(0, 3), rest: lines.slice(3, 8), sure: true });
const unknown = (why: string, lines: Entry[] = []): Reply => ({ kind: 'unknown', why, rest: lines.slice(0, 5), sure: true, settled: true });
const newestFirst = (a: Entry, b: Entry) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0);
const NOW = '(?: (?:now|right now|today|these days|currently|at the moment))?';

/** My own lines that may be told, up to today, of those that have what is looked for: a long life has tens of thousands. */
const ownLines = ({ life, hide }: With, has: (text: string) => boolean): Entry[] => life.found.filter((entry) => OWN.has(entry.kind) && entry.day.length >= 7 && entry.day <= life.today && !entry.plan && has(entry.text) && !hide?.(entry) && tellable(life, entry.text));

// ---------- other words for what is answered already ----------

const SAME: [RegExp, string][] = [
  [re(`${START}(?:(?:list|show(?: me)?|name|tell me about)(?: all)?(?: of)? |list of )?(?:all )?my (?:close |closest |best )?friends$`), 'Who are my closest friends?'],
  [re(`${START}(?:who are|who're|whos|who's|who is) (?:all )?my friends$`), 'Who are my closest friends?'],
  [re(`${START}(?:who (?:has |have |just )?(?:ghosted me|disappeared(?: from my life)?|vanished(?: from my life)?|dropped out of my life|left my life|stopped (?:talking|writing|texting|speaking|replying)(?: to me)?))$`), 'Who did I lose touch with?'],
  [re(`${START}who (?:have i not|haven't i|havent i|did i not|didn't i) (?:spoken?|talk(?:ed)?|written?|text(?:ed)?|messaged?|seen|heard)(?: to| with| from)? (?:(?:in|for) )?(?:ages|forever|years|(?:a|such a) (?:very |really )?long time|a long while|a while|so long|the longest(?: time)?|longest)$`), 'Who did I lose touch with?'],
  [re(`${START}who (?:do i no longer|don't i|do i not) (?:talk|speak|write|text)(?: to| with)?(?: any ?more)?$`), 'Who did I lose touch with?'],
  [re(`${START}(?:(?:tell me )?(?:the )?story (?:of|about) )?how (?:i|we) (?:first )?met (?!up )(.+)$`), 'How did I meet $1?'],
  [re(`${START}(?:when|what (?:day|year|date)) (?:was|is) (.+?) born(?: (?:in|on))?$`), 'How old is $1?'],
  [re(`${START}(?:the |my )?(?:last|latest|newest|most recent) (?:msg|message|text|words?|thing) (?:from|by|i got from) (.+)$`), 'What did $1 write last?'],
  [re(`${START}who (?:was|were) my (?:best|closest) friends? (?:in|during|back in) ((?:19|20)\\d\\d)$`), 'Who did I write with most in $1?'],
  [re(`${START}(?:кто был\\p{L}* мо\\p{L}+ лучш\\p{L}+ (?:друг|друзья|друзьями|другом|подруг\\p{L}+)|кто мой лучший друг|с кем я больше всего дружил\\p{L}*) в ((?:19|20)\\d\\d)(?: году)?$`), 'С кем я больше всего переписывалась в $1 году?'],
  // "What are Anna and I doing on Saturday?" is about the one to come
  [re(`${START}what (?:are|will) (?:me and .+?|.+? and (?:i|me)) (?:doing|do|up to) ((?:on |this |next )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|tomorrow|tonight))$`), 'What am I doing $1?'],
  [re(`${START}(?:а )?(?:список (?:моих )?друзей|(?:покажи |назови )?(?:всех )?мои(?:х)? друз(?:ья|ей)|кто мои друзья)$`), 'Кто мои близкие друзья?'],
  [re(`${START}(?:с кем я (?:давно|сто лет|целую вечность) не (?:общал\\p{L}*|говорил\\p{L}*|переписывал\\p{L}*|виделась|виделся)|кто (?:пропал|исчез)(?: из моей жизни)?|кто перестал (?:мне )?(?:писать|отвечать))$`), 'С кем я перестала общаться?'],
];
/** The question the app answers already, in the words it knows; null when this is none of them. */
export function sameWho(question: string): string | null {
  const said = plainAsked(question);
  for (const [asked, same] of SAME) {
    const found = asked.exec(said);
    if (!found) continue;
    // "how old is" can't be asked of me or of a thing: the one who answers says so
    if (/^(?:i|we|me|я)$/u.test(found[1] ?? '')) return null;
    return same.replace('$1', found[1] ?? '');
  }
  return null;
}

// ---------- what isn't about me ----------

const OF_MYSELF = re(`${START}(?:am|was|did|do|have|had|has|will|are|were) (?:i|we)(?!\\p{L})(?!.*(?:said|say|tell|told|write|wrote|written|talk|spoke|ask|text|hear|heard|promise))|${START}(?:when|where|how|why|what|who|how (?:many times|often|long)) (?:did|was|am|have|had) i(?!\\p{L})(?!.*(?:said|say|tell|told|write|wrote|written|talk|spoke|ask|text|hear|heard|promise))`);
const OF_MYSELF_RU = re(`${START}(?:(?:когда|где|как|почему|разве) )?(?:я|мы|у меня|мне)(?!\\p{L})(?!.*(?:говорил|сказал|писал|обещал|спраш|рассказ|слыш))|${START}\\p{L}+(?:ла|л|на|ен|ю|у) ли я(?!\\p{L})(?!.*(?:говорил|сказал|писал|обещал))`);
/** Somebody's words in an answer: "On Jan 14, 2019 Florence wrote: “We got married in Rome”". */
const THEY_WROTE = /(?:^|[.] )(?:On [^:“]*?(?<!(?<!\p{L})I) wrote(?: to me)?(?: on [^:“]*)?|(?!I )[^:“.]{2,40} wrote to me on [^:“]*): “([\s\S]+)”\.?$/u;
const THEY_WROTE_RU = /^\d{1,2} \p{L}+ \d{4}(?: года)?, (?!мои слова)[^:«]+: «([\s\S]+)»\.?$/u;
/** Whether an answer about me is somebody else's line about themselves: "Am I married?" and Florence's "We got married in Rome". A line with
 * "you" in it is to me, and one without either stays: "Congratulations on the wedding!" */
export function ofThemselves(question: string, reply: Reply): boolean {
  if (reply.kind !== 'answer' || reply.from !== 'chats') return false;
  const russian = ru.isCyrillic(question);
  const asked = plainAsked(question);
  if (!(russian ? OF_MYSELF_RU : OF_MYSELF).test(asked)) return false;
  const whole = (THEY_WROTE.exec(reply.say) ?? THEY_WROTE_RU.exec(reply.say))?.[1];
  const [words, mine] = whole?.split(/” I answered: “|»[.,;]? (?:Мой ответ|мой ответ)[^«]*«/u) ?? [];
  if (mine && /\?\s*$/u.test(words)) return false; // "Still drawing?", and what I answered is of me
  if (!words || /(?<!\p{L})(?:you|your|yours|u|ur|ты|тебе|тебя|тобой|твой|твоя|твое|твоё|твои|вы|вам|вас|ваш\p{L}*)(?!\p{L})/iu.test(words)) return false;
  const we = / we(?!\p{L})|(?<!\p{L})мы(?!\p{L})/u.test(asked); // "Did we win?" may be answered by their "we won"
  return (we ? /(?<!\p{L})(?:I|I['’]\p{L}+|my|я|мой|моя|мое|моё|мои|меня|мне)(?!\p{L})/iu : /(?<!\p{L})(?:I|I['’]\p{L}+|my|we|we['’]\p{L}+|our|я|мой|моя|мое|моё|мои|меня|мне|мы|наш(?!л|[её]л)\p{L}*|нас|нам)(?!\p{L})/iu).test(words);
}

const TRAVEL = /(?<!\p{L})(?:flights?|fly(?:ing)?|train|bus|ferry|drive|trip|hotel|airbnb|hostel|visit\p{L}*|weekend|vacation|holidays?|airport|arriv\p{L}*|depart\p{L}*|check-?in|tour|land(?:ing)? in|рейс\p{L}*|полет\p{L}*|полёт\p{L}*|поезд\p{L}*|самол\p{L}*|отел\p{L}*|гостиниц\p{L}*|билет\p{L}*|экскурс\p{L}*|отпуск\p{L}*)(?!\p{L})/iu;
const HAVE_SOMEBODY = re(`${START}(?:(?:do|did) (?:i|we) (?:still )?have|have (?:i|we) got) (?:(?:a|an|any|some|two|three) )?(?:\\p{L}+ )?(?:kids?|child|children|sons?|daughters?|husband|wife|brothers?|sisters?|siblings?|twins?|dogs?|cats?|pets?|grandkids|grandchildren|nephews?|nieces?|cousins?)$|${START}(?:(?:есть ли )?у (?:меня|нас) (?:есть )?)(?:дети|ребенок|сын|дочь|муж|жена|брат|сестра|собака|кошка|кот|внуки)$`);
/** "Have I been to Paris?" and "Paris team standup" in the calendar: a word for work, no trip. "Flight to Paris", "Dinner in Paris" and "Paris" are. */
export function onlyItsName(question: string, reply: Reply): boolean {
  if (reply.kind !== 'answer' || reply.from !== 'calendar') return false;
  const event = /(?:my calendar says: |в мо[её]м календаре: «?)([\s\S]+?)[».]*$/u.exec(reply.say)?.[1];
  if (!event) return false;
  // "Do I have kids?" and "Birthday party of the twins (kids of a client)"
  if (HAVE_SOMEBODY.test(plainAsked(question))) return !/(?<!\p{L})(?:my|our|мо\p{L}{1,3}|наш(?!л|[её]л)\p{L}*)(?!\p{L})/iu.test(event);
  const place = placeQuestion(question)?.place;
  if (!place || TRAVEL.test(event)) return false;
  const names = [place, ...placeAsked(place).known].map((name) => name.toLowerCase().split(' ')[0].slice(0, 4).replace(/[^\p{L}]/gu, '.'));
  return !new RegExp(`(?<!\\p{L})(?:in|to|в|во|на) (?:the )?(?:${names.join('|')})`, 'iu').test(event) && event.trim().split(/\s+/u).length > place.split(' ').length;
}

// ---------- who I live with ----------

const LIVE_WITH = re(`${START}(?:who (?:do|did) i (?:actually |really )?live with|who (?:lives|is living|'s living) (?:here )?with me|who's living with me|who do i share (?:my|the|a|an) (?:home|house|apartment|place|flat) with|am i living with (?:someone|anyone|somebody|anybody)|do i live with (?:someone|anyone|somebody|anybody))${NOW}$`);
const LIVE_ALONE = re(`${START}(?:do i live|am i living) (?:alone|by myself|on my own)${NOW}$`);
const LIVE_THEM = re(`${START}(?:do|are) (?:i and (.+?)|(.+?) and (?:i|me)|me and (.+?)|we) (?:still )?(?:live|living) together${NOW}$|${START}(?:do i|am i) (?:still )?(?:live|living) with (.+?)${NOW}$`);
const LIVE_WITH_RU = re(`${START}(?:с кем я (?:сейчас )?живу|кто (?:сейчас )?(?:живет со мной|со мной живет))(?: сейчас)?$`);
const LIVE_ALONE_RU = re(`${START}(?:я (?:сейчас )?живу (?:одна|один)|(?:одна|один) ли я живу)(?: сейчас)?$`);
const LIVE_THEM_RU = re(`${START}(?:мы с (.+?) (?:сейчас )?(?:живем вместе|вместе живем)|я (?:сейчас )?живу с (.+?))(?: сейчас)?$`);

const N = "(\\p{Lu}[\\p{L}'’-]*(?: \\p{Lu}[\\p{L}'’-]*)?)";
const SMALL_WORDS = '(?:(?:just|finally|officially|also|now|today) )*';
/** My line that says I live with somebody: the day I moved in is told as a day, the rest as my line. */
const MOVED_IN = [
  new RegExp(`(?:^|[.!:;] ?|(?<!\\p{L})(?:[Ii]|[Ww]e) (?:have |'ve )?)${SMALL_WORDS}[Mm]oved in (?:together )?with ${N}`, 'u'),
  new RegExp(`(?<![\\p{L}'’])${N} and I ${SMALL_WORDS}moved in together`, 'u'),
  new RegExp(`(?:^|[.!:;] ?)${N} ${SMALL_WORDS}moved in(?: with me)?(?=[.!,:;]|$)`, 'u'),
];
const LIVING = [
  new RegExp(`(?<!\\p{L})[Ii](?:'m| am)? ${SMALL_WORDS}(?:live|living) (?:together )?with ${N}`, 'u'),
  new RegExp(`(?<![\\p{L}'’])${N} and I ${SMALL_WORDS}live together`, 'u'),
  /(?<!\p{L})[Сс]ъехал(?:ась|ся|ись) с(?:о)? (\p{Lu}[\p{L}-]+)/u,
  /(?<!\p{L})[Мм]ы с(?:о)? (\p{Lu}[\p{L}-]+) (?:(?:наконец|теперь|уже) )?(?:съехались|жив[её]м вместе|стали жить вместе)/u,
  /(?<!\p{L})(?:[Яя] )?(?:теперь )?[Жж]иву с(?:о)? (\p{Lu}[\p{L}-]+)/u,
  /(?:^|[.!:;] ?)(\p{Lu}[\p{L}-]+) переехал[аи]? ко мне/u,
];
const NOT_SO = /(?<!\p{L})(?:if|wish|want\p{L}*|would|could|never|not|\p{L}+n['’]t|before|until|when|dream\p{L}*|imagin\p{L}*|almost|ago|since|anniversary|years?|если|бы|хочу|хотела?|не|когда|мечта\p{L}*|назад|годовщин\p{L}*)(?!\p{L})/iu;
/** My line that says it is over. */
const MOVED_OUT = /(?<!\p{L})(?:mov(?:ed|ing) out|got my own (?:place|apartment|flat|home)|(?:living|live|lives) alone|on my own again|broke up|split up|broken up|we(?:'ve| have)? separated|divorced?|разъехал\p{L}*|расстал\p{L}*|разошл\p{L}*|развел\p{L}*|жив[ую] одн[аи]н?|съехал[аи]?(?:сь|ся)? от)(?!\p{L})/iu;

type Home = { name: string; entry: Entry; moved: boolean };
type Moved = { entry: Entry; typed: string; moved: boolean };
/** My lines that say with whom I live, and those that say it is over, looked for once in a life: "Who is Leo?" asks this too. */
function livingLines(found: Entry[]): { with: Moved[]; over: Entry[] } {
  let lines = LIVING_LINES.get(found);
  if (lines) return lines;
  lines = { with: [], over: [] };
  for (const entry of found) {
    if (!OWN.has(entry.kind) || entry.plan) continue;
    if (MOVED_OUT.test(entry.text)) lines.over.push(entry);
    const low = entry.text.toLowerCase();
    if (!['moved in', 'i live', 'living with', 'live together', 'съех', 'жив', 'переехал'].some((word) => low.includes(word))) continue;
    for (const [patterns, moved] of [[MOVED_IN, true], [LIVING, false]] as const) {
      for (const pattern of patterns) {
        const said = pattern.exec(entry.text.replace(/[’‘]/gu, "'"));
        if (said && !NOT_SO.test(entry.text.slice(0, said.index + said[0].length))) lines.with.push({ entry, typed: said[1], moved });
      }
    }
  }
  lines.with.sort((a, b) => newestFirst(a.entry, b.entry));
  LIVING_LINES.set(found, lines);
  return lines;
}
const LIVING_LINES = new WeakMap<Entry[], { with: Moved[]; over: Entry[] }>();
/** Whom I live with by my newest line that says so, when no later one ends it. */
function homeWith({ life, who, tools, hide }: With): Home | null {
  const lines = livingLines(life.found);
  for (const { entry, typed, moved } of lines.with) {
    if (entry.day.length < 7 || entry.day > life.today || hide?.(entry) || !tellable(life, entry.text)) continue;
    const name = who(typed);
    if (!name || !tools.fine(name) || lostBy(life.mine, name) !== null || life.parted?.(name)) continue;
    const ended = lines.over.some((one) => one.day > entry.day && one.day <= life.today && !(/(?<!\p{L})(?:he|she|they|\p{Lu}\p{L}+) (?:just |finally )?(?:moved out|broke up|split up)/u.test(one.text) && !mentions([one], { name, group: false }, life.mine).length));
    return ended ? null : { name, entry, moved };
  }
  return null;
}
function homeSaid({ name, entry, moved }: Home, { tools, russian }: With, short = false): string {
  if (russian) return `${phrase(entry, true).replace(/(?<![.!?…”])$/u, '.')}${short ? '' : ' О том, что это изменилось, здесь ничего нет.'}`;
  const said = moved ? `I moved in with ${tools.calls(name)} ${entry.day.length === 10 ? 'on' : 'in'} ${when(entry.day)}.` : phrase(entry).replace(/(?<![.!?…”»])$/u, '.');
  return short ? said : `${said} Nothing here says that has changed.`;
}
function livingWith(said: string, has: With): Reply | null {
  const { russian, who, tools } = has;
  const them = (russian ? LIVE_THEM_RU : LIVE_THEM).exec(said);
  const named = them?.slice(1).find(Boolean);
  if (them && named && !who(named)) return null; // a cat, or somebody who isn't in my chats: the search looks for it
  const alone = (russian ? LIVE_ALONE_RU : LIVE_ALONE).test(said);
  if (!them && !alone && !(russian ? LIVE_WITH_RU : LIVE_WITH).test(said)) return null;
  const home = homeWith(has);
  if (them && named) {
    const name = who(named)!;
    if (!tools.fine(name)) return null;
    if (home?.name === name) return answered(homeSaid(home, has), 'mine', [home.entry]);
    return unknown(russian ? 'Здесь не сказано, что мы живём вместе.' : `Nothing here says that I live with ${tools.calls(name)}.`);
  }
  if (home) return answered(homeSaid(home, has), 'mine', [home.entry]);
  if (alone) return unknown(russian ? 'Здесь не сказано, с кем я живу.' : 'Nothing here says whether I live alone.');
  return unknown(russian ? 'Здесь не сказано, с кем я живу.' : 'Nothing here says who I live with.');
}

// ---------- my family ----------

const FAMILY = re(`${START}(?:(?:who(?:'s| is| are|s)?|tell me (?:more )?about|what about|list|show(?: me)?|name|how(?:'s| is| are|s)?|what do i know about) )?(?:(?:in|all) )*my (?:whole |close |closest |immediate |entire )?(?:family(?: members)?|relatives|loved ones)(?: (?:doing|like))?$|${START}who(?:'s| is| are) in my family$`);
const FAMILY_RU = re(`${START}(?:(?:кто(?: это)?|расскажи(?: мне)?(?: про| о)?|покажи|как(?: там| дела у)?|что я знаю (?:про|о)) )?(?:вся )?мо(?:я|ю|ей|и) (?:семь(?:я|ю|е|и)|родн(?:я|ые|ых|ю))$|${START}(?:кто (?:у меня |есть )*в (?:моей )?семье|кто моя семья)$`);
const CLOSE_FAMILY = /^(?:husband|wife|fianc[eé]|partner|son|daughter|cousin|nephew|niece|aunt|uncle|mom|dad|mother|father|grandma|grandpa|grandmother|grandfather|sister|brother)$/iu;
function roleOf(name: string, { life, hide }: With): string | null {
  const mine = whoIs(life.mine, name);
  if (mine) return closeOne(mine)?.role ?? kinOf(mine.replace(/^(?:my|our|мой|моя|мои) /iu, '').split(/[ ,.]/u)[0]) ?? null;
  return kinOf(name) ?? whoByMyWords(life, name, OWN, false, false, hide)?.role ?? null;
}
function myFamily(said: string, has: With): Reply | null {
  const { life, russian, tools } = has;
  if (!(russian ? FAMILY_RU : FAMILY).test(said)) return null;
  const family = life.people.filter(({ name, group }) => !group && tools.fine(name) && lostBy(life.mine, name) === null)
    .map((one) => ({ ...one, role: roleOf(one.name, has) })).filter(({ role }) => role !== null && CLOSE_FAMILY.test(role))
    .sort((a, b) => b.messages - a.messages);
  // what I last wrote about all of them
  const lines = ownLines(has, (text) => /(?<!\p{L})(?:(?:my|the|whole|our) family|вс[яеюй] семь\p{L}+|мо\p{L}+ семь\p{L}+)(?!\p{L})/iu.test(text)).sort(newestFirst);
  if (!family.length) return lines.length ? answered(phrase(lines[0], russian), 'mine', lines.slice(1)) : unknown(russian ? 'Здесь не сказано, кто моя семья.' : 'Nothing here says who my family is.');
  const calls = (name: string, role: string) => (russian ? tools.calls(name) : kinOf(name) ? tools.calls(name) : `my ${role.toLowerCase()} ${tools.calls(name)}`);
  const each = family.slice(0, 5).map(({ name, role, messages }, i) => `${calls(name, role!)}${messages ? ` (${russian ? ru.thousandsRu(messages) : messages.toLocaleString('en-US')}${i ? '' : russian ? ` ${ru.plural(messages, 'сообщение', 'сообщения', 'сообщений')}` : ` message${messages === 1 ? '' : 's'}`})` : ''}`);
  const more = family.length - each.length;
  const list = russian ? ru.inWords(more > 0 ? [...each, `ещё ${more}`] : each) : listed(more > 0 ? [...each, `${more} more`] : each);
  return answered(russian ? `Моя семья в переписке: ${list}.` : `From my family, I write with ${list}.`, 'counted', lines);
}
const listed = (all: string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);

// ---------- love ----------

const IN_LOVE = re(`${START}(?:am i (?:still |currently )?(?:single|taken|in a (?:serious )?relationship|dating(?: (?:anyone|someone|anybody|somebody))?|seeing (?:anyone|someone|anybody|somebody))|do i have an? (?:boyfriend|girlfriend|partner|bf|gf|significant other|lover|better half)|who am i (?:dating|seeing|with|in a relationship with)|who(?:'s| is|s) my (?:partner|significant other|better half|other half|love|lover|boyfriend|girlfriend|bf|gf))${NOW}$`);
const IN_LOVE_RU = re(`${START}(?:(?:я )?(?:сейчас )?(?:в отношениях|встречаюсь с кем нибудь|встречаюсь с кем то)(?: ли я)?|(?:есть ли )?у меня (?:есть )?(?:парень|девушка|партнер|партнерша)|с кем я (?:встречаюсь|в отношениях)|кто мой парень|кто моя девушка)$`);
/** What my home says when nothing says it plainly. For after the search found nothing. */
export function maybeLove(question: string, life: LeadLife, marks: Marks, finds: Finds): Reply | null {
  const russian = ru.isCyrillic(question);
  if (!(russian ? IN_LOVE_RU : IN_LOVE).test(plainAsked(question))) return null;
  const has: With = { ...finds, life, russian, tools: toolsOf(life, marks, russian) };
  const home = homeWith(has);
  const role = home ? roleOf(home.name, has) : null;
  if (!home || (role !== null && !/^(?:husband|wife|fianc[eé]|partner|boyfriend|girlfriend)$/iu.test(role))) return null;
  return { ...answered(`${russian ? 'Прямо этого здесь не сказано.' : "I haven't said so here."} ${homeSaid(home, has, true)}`, 'mine', [home.entry]), tell: `person:${home.name}` } as Reply;
}

// ---------- who says what to me ----------

const WHO_CALLS = re(`${START}who (?:always |usually |sometimes |often )?(?:calls|called) me (?!back|first|most|yesterday|today|last|at |on |in |every|when|this|tonight|now)(.+?)$`);
const WHO_SAYS = re(`${START}who (?:always |usually |sometimes |often |still )?(?:says|said|writes|wrote|texts|texted|tells|told|wishes|wished|sends|sent)(?: to)? me (?!that |about |the |a |an |something|anything|to |not |first|most|last|every|when|in |on |this|today|yesterday|if |how |what |why |where |who )(.+?)$|${START}who (?:always |usually |sometimes |often |still )?(?:says|said|writes|wrote|texts) (?!that |about |the |something|anything|to me$|to |what|it$|this|so$)(.+?) to me$`);
const WHO_CALLS_RU = re(`${START}кто (?:(?:всегда|обычно|часто|иногда) )?(?:называет|зовет|называл|звал) меня (.+?)$|${START}кто меня (?:(?:всегда|обычно|часто|иногда) )?(?:называет|зовет|называл|звал) (.+?)$`);
const WHO_SAYS_RU = re(`${START}кто (?:(?:всегда|обычно|часто|иногда) )?(?:мне )?(?:(?:всегда|обычно|часто|иногда) )?(?:пишет|говорит|писал|говорил|желает|желал)(?: мне)? (?!что |про |о |об |чаще|больше|первым|первой|сегодня|вчера)(.+?)$`);
const OFTENEST = / (?:the )?(?:most(?: often)?|all the time|every (?:day|morning|night|evening)|a lot|always)$| (?:чаще всего|больше всех|каждый день|каждое утро|постоянно)$/u;
const flat = (text: string) => ` ${text.toLowerCase().replace(/[’‘]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}']+/gu, ' ').trim()} `;
function whoSays(said: string, { life, russian, tools, hide }: With): Reply | null {
  const found = (russian ? WHO_CALLS_RU.exec(said) ?? WHO_SAYS_RU.exec(said) : WHO_CALLS.exec(said) ?? WHO_SAYS.exec(said))?.slice(1).find(Boolean);
  const words = found?.replace(OFTENEST, '').trim();
  if (!words || words.split(' ').length > 5) return null;
  const [asked, start] = [flat(words), words.split(' ')[0]];
  const by = new Map<string, { n: number; last: string; pair: { day: string; said: string } }>();
  for (const pair of life.theirs ?? life.pairs) {
    if (!pair.said.toLowerCase().replace(/ё/gu, 'е').includes(start) || !flat(pair.said).includes(asked)) continue;
    const day = theirDay(pair.day, pair.wrote).day;
    if (hide?.({ day, kind: 'chat', text: pair.said })) continue;
    const had = by.get(pair.person);
    if (!had) by.set(pair.person, { n: 1, last: day, pair: { day, said: pair.said } });
    else { had.n++; if (day >= had.last) { had.last = day; had.pair = { day, said: pair.said }; } }
  }
  const all = [...by].sort((a, b) => b[1].n - a[1].n);
  if (!all.length || !tools.fine(all[0][0])) return null; // whoever says it most isn't brought up: the search has its own care for that
  const fine = all.filter(([name]) => tools.fine(name)).slice(0, 3);
  const [[name, top], ...others] = fine;
  const lines = fine.map(([person, { pair }]): Entry => ({ day: pair.day, kind: 'chat', text: `${person}: “${pair.said}”` }));
  const [n, last] = [top.n, when(top.last)];
  if (russian) return answered(`${upper(tools.calls(name))}: ${ru.thousandsRu(n)} ${ru.plural(n, 'сообщение', 'сообщения', 'сообщений')} с этими словами, последнее ${ru.date(last)}.${others.length ? ` Потом ${ru.inWords(others.map(([one, { n: times }]) => `${tools.calls(one)} (${times})`))}.` : ''}`, 'counted', lines);
  return answered(`${tools.calls(name)}, in ${n.toLocaleString('en-US')} message${n === 1 ? '' : 's'} here${n === 1 ? `, on ${last}` : `, the last on ${last}`}.${others.length ? ` Then ${listed(others.map(([one, { n: times }]) => `${tools.calls(one)} (${times})`))}.` : ''}`, 'counted', lines);
}

// ---------- who was there ----------

const WHO_WAS = re(`${START}who (?:else )?(?:all )?(?:was|were|came|went|joined|showed up|has been)(?: all)?(?: (?:there|along|over|here))?(?: (?:with|by) (?:me|us))? (?:(?:at|in|on|to|for|during) )?(.+?)(?: with (?:me|us))?$`);
const WENT_WITH = re(`${START}who(?:m)? did (?:i|we) (?:go|travel|fly|drive|visit|celebrate|spend|see|do|have)(?: (?:away|out))?(?: with)?(?: (?:to|in|on|at|for))? (.+?)(?: with)?$|${START}(?:with whom|who) (?:was i|were we) with (?:(?:on|at|in|for|during) )?(.+?)$`);
const WHO_WAS_RU = re(`${START}кто (?:еще )?(?:там )?(?:был|была|были|пришел|пришла|приш[ел]и|ездил|ездила|приходил|приезжал)(?: (?:там|еще))?(?: со мной| с нами| у меня)? (?:на|в|во|у) (.+?)(?: со мной| с нами)?$`);
const WENT_WITH_RU = re(`${START}с кем (?:я|мы) (?:(?:ездил|летал|был|отмечал|праздновал|встречал|провел|ходил|путешествовал|гулял)(?:а|и)?|ездили|были) (?:(?:на|в|во|по) )?(.+?)$`);
/** Words that say who was there without a name. */
const COMPANY = /(?<!\p{L})(?:(?:whole|my|the|our|leo's|his|her|their) family|everyone|everybody|(?:my|our|old|some|all|the|good) friends|with friends|(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|a dozen|twenty|thirty) (?:people|of us|guests|friends|kids)|all of us|both of us|cousins|colleagues|co-?workers|my parents|вся семья|всей семь[её]й|все (?:пришли|были|наши)|с друзьями|друзья|гост(?:и|ей)|родители|\p{L}+ человек)(?!\p{L})/iu;
const OCCASION = /(?<!\p{L})(?:party|birthday|wedding|dinner|concert|funeral|christmas|new year's?(?: eve)?|thanksgiving|easter|holidays?|picnic|show|meeting|trip|vacation|canoe|boat|hike|\d+(?:th|st|nd|rd)|день рождения|свадьб\p{L}+|юбиле\p{L}+|рождеств\p{L}+|нов\p{L}+ год\p{L}*|концерт\p{L}*|праздник\p{L}*|вечеринк\p{L}+|ужин\p{L}*)(?!\p{L})/iu;
const NO_EVENT = /^(?:(?:my|the|a|an) )?(?:first|last|best|most|right|wrong|there|here|it|this|that|mean|nice|kind|rude|president|born|sick|ill|named|called|invited)(?!\p{L})/u;
/** A story told to somebody isn't of the day: "Told Leo about the canoe". Nor is one that somebody wasn't in: "without Anna and me". */
const TOLD = /(?<!\p{L})(?:told|tell|tells|telling|asked|heard|without|wrote to|texted|рассказ\p{L}+|спросил\p{L}*|без)(?!\p{L})/iu;
/** The days of a holiday, in the year asked or in the last one that is over: Christmas is told with the evening before it. */
function holiday(what: string, today: string): [string, string] | null {
  const asked = /(?<!\d)((?:19|20)\d\d)(?!\d)/u.exec(what)?.[1];
  const [from, until, over] = /christmas|рождеств/u.test(what) ? ['12-24', '12-26', 0] : /new year|нов\p{L}+ год/u.test(what) ? ['12-31', '01-01', 1] : [null, null, 0];
  if (!from || !until) return null;
  const now = Number(today.slice(0, 4));
  const year = asked ? Number(asked) : `${now}-${from}` <= today ? now : now - 1;
  return [`${year}-${from}`, `${year + (over as number)}-${until}`];
}
function whoWasThere(said: string, question: string, has: With): Reply | null {
  const { life, russian, tools, places, who } = has;
  const found = russian ? WHO_WAS_RU.exec(said) ?? WENT_WITH_RU.exec(said) : WHO_WAS.exec(said) ?? WENT_WITH.exec(said);
  const what = found?.slice(1).find(Boolean)?.replace(/^(?:on|at|in|to|the|for) /u, '');
  if (!what || NO_EVENT.test(what)) return null;
  const lines = (may: (text: string) => boolean, day: (day: string) => boolean = () => true) => ownLines({ ...has, life: { ...life, found: life.found.filter((entry) => entry.kind !== 'my words' && day(entry.day)) } }, (text) => may(text) && !TOLD.test(text));
  const firsts = new Map(life.people.filter(({ name, group }) => !group && tools.fine(name)).map(({ name }) => [name.split(/\s+/u)[0].toLowerCase(), name]));
  // "grandpas 90th" is Grandpa's
  const plainly = what.split(' ').map((word) => { const one = word.replace(/'?s$/u, ''); return one !== word && one.length > 1 && (firsts.has(one) || kinOf(one)) ? one : word; }).join(' ');
  const asked = new Set(wordsIn(plainly).filter((stem) => stem.length > 1));
  /** Whom a line names: "with Grandpa", "Anna and I", and not whom the question named. */
  const named = (text: string) => [...text.matchAll(/\p{Lu}[\p{L}-]+/gu)].map(([word]) => (firsts.get(word.toLowerCase()) ?? (kinOf(word) ? who(word) : null))).filter((name): name is string => name !== null && tools.fine(name) && lostBy(life.mine, name) === null && !wordsIn(name.split(/\s+/u)[0]).every((stem) => asked.has(stem)));
  const beside = (text: string) => /(?<!\p{L})(?:with|and i|me and|both|с|мы с)(?!\p{L})/iu.test(text);
  const tell = (lines: Entry[]) => answered(phrase(lines[0], russian), 'mine', lines.slice(1));
  const says = (entry: Entry) => COMPANY.test(entry.text) || named(entry.text).length > 0;
  // a holiday: what I wrote on its days
  const days = holiday(what, life.today);
  if (days) {
    const then = lines(() => true, (day) => day.length === 10 && days[0] <= day && day <= days[1]);
    if (then.some(says)) return tell(then.filter(says));
    return unknown(russian ? 'Здесь не сказано, с кем.' : `Nothing here says who I spent ${/christmas/u.test(what) ? 'Christmas' : "New Year's"} with.`, then);
  }
  // a place I traveled to: a line of mine from those days that has us together
  const there = places(question);
  const trips = there.length ? (life.trips ?? []).filter((trip) => trip.places.some((place) => there.includes(place)) || trip.countries.some((country) => there.includes(country))).sort((a, b) => (a.start < b.start ? 1 : -1)) : [];
  if (trips.length) {
    const year = /(?<!\d)((?:19|20)\d\d)(?!\d)/u.exec(what)?.[1];
    for (const trip of trips.filter((one) => !year || one.start.startsWith(year) || one.end.startsWith(year))) {
      const then = lines((text) => (named(text).length > 0 && beside(text)) || COMPANY.test(text), (day) => day.length === 10 && trip.start <= day && day <= trip.end);
      if (then.length) return tell(then);
      // what I wrote to somebody in those days, or put into my calendar: «мы в батуми, с леваном и тимой», "Peter with Olya"
      const near = life.found.flatMap((entry) => {
        if (entry.day.length !== 10 || entry.day < trip.start || entry.day > trip.end || (entry.kind !== 'chat' && entry.kind !== 'calendar') || has.hide?.(entry)) return [];
        const mine = entry.kind === 'calendar' ? entry.text : (/^Me to [^“”]*?: “(.*)”$/su.exec(entry.text) ?? /” Me: “(.*)”$/su.exec(entry.text))?.[1] ?? '';
        if (!mine || TOLD.test(mine)) return [];
        const to = /^(?:Me to )?([^“”:]+?)(?: in [^“”:]+)?: “/u.exec(entry.text)?.[1] ?? '';
        const whom = (mine.match(/\p{L}{3,}/gu) ?? []).some((word) => { const one = kinOf(word); return one !== null ? kinOf(to) !== one : [...firsts].some(([first, name]) => name !== to && (sameName(first, word) || isPetOf(first, word)) && tools.fine(name) && lostBy(life.mine, name) === null); });
        return whom && (beside(mine) || places(mine).some((place) => there.includes(place))) ? [{ entry, sure: beside(mine) }] : [];
      });
      const best = near.find(({ sure }) => sure) ?? near[0];
      if (best) return answered(phrase(best.entry, russian), best.entry.kind === 'calendar' ? 'data' : 'chats', near.filter((one) => one !== best).slice(0, 3).map(({ entry }) => entry));
    }
    const calendar = life.found.filter(({ kind, text }) => kind === 'trip' && there.some((place) => text.includes(place))).slice(0, 3);
    return unknown(russian ? `Здесь не сказано, кто был со мной ${ru.placeIn(there[0]) ?? `в ${ru.placeRu(there[0])}`}.` : `Nothing here says who was with me in ${there[0]}.`, calendar);
  }
  // something that happened: a line of mine about it that says who was there
  const number = /(?<!\d)(\d{1,3})(?:th|st|nd|rd)?(?!\d)/u.exec(what)?.[1];
  // "Grandpa turned 90" is his 90th birthday
  const words = plainly.split(' ').filter((word) => !number || !/^(?:birthday|b-?day|party|jubilee|юбиле\p{L}+|день|дне|рождения)$/u.test(word)).join(' ');
  const stems = [...new Set(wordsIn(words))].filter((stem) => stem.length > 1 && !/^\d+(?:th|st|nd|rd)?$/u.test(stem));
  // "who did I go to the sea with" is told by a line that has somebody with me, and not by one that only has a name and the sea in it
  const alone = (russian ? WENT_WITH_RU : WENT_WITH).test(said) ? (text: string) => !beside(text) && !/(?<!\p{L})(?:we|us|our|мы|нас|нам|нами|наш(?!л|[её]л)\p{L}*|together|вместе|вдво[её]м|втро[её]м)(?!\p{L})/iu.test(text) : () => false;
  // my wedding isn't Anna's
  const mineOnly = /^(?:my|мо\p{L}+) (?:\p{L}+ |\d+\p{L}* )?(birthday|b-?day|party|wedding|день рождения|свадьб)/u.test(what) ? /(?<!\p{L})(?:my|our|мо\p{L}{1,3}|наш(?!л|[её]л)\p{L}*) (?:\p{L}+ |\d+\p{L}* )?(?:birthday|b-?day|party|wedding|д(?:ень|ня|не) рождения|свадьб)/iu : null;
  const starts = stems.map((stem) => stem.slice(0, 3).toLowerCase());
  const about = lines((text) => { const low = text.toLowerCase(); return starts.length > 0 && starts.every((one) => low.includes(one)); }).filter((entry) => {
    const all = new Set(wordsIn(entry.text));
    return stems.every((stem) => all.has(stem)) && (!number || new RegExp(`(?<!\\d)${number}(?!\\d)`, 'u').test(entry.text)) && says(entry) && !alone(entry.text) && !/^happy birthday/iu.test(entry.text) && (!mineOnly || mineOnly.test(entry.text));
  }).sort(newestFirst);
  if (about.length && (number || !/(?<!\p{L})(?:birthday|b-?day|рождения)(?!\p{L})/u.test(what))) return tell(about);
  if (/(?<!\p{L})(?:birthday|b-?day|рождения)(?!\p{L})/u.test(what)) return null; // the birthdays have their own answer
  return OCCASION.test(what) ? unknown(russian ? 'Здесь не сказано, кто там был.' : 'Nothing here says who was there.') : null;
}

// ---------- somebody's knee, name, cat, and my last words to them ----------

const HOW_IS = re(`${START}(?:how(?:'s| is| are| was|s)? |is |any news (?:about|on) )?(\\p{L}[\\p{L} -]{1,30}?)'?s (\\p{L}[\\p{L} -]{1,30}?)(?: (?:doing|now|today|these days|going|lately|feeling|better(?: now)?|healed|any better|ok|okay|fine|all right|alright))*$`);
const NOT_A_STATE = /(?<!\p{L})(?:birthday|name|day|number|phone|address|email|age|wedding|family|house|home|chat|words?|messages?|photos?|pictures?|favou?rite|present|gift|husband|wife|boyfriend|girlfriend|partner|mom|mother|dad|father|sister|brother|son|daughter|kids?|children|friends?|parents|party|plans?|story|death|funeral|doing|feeling|going|coming|like)(?!\p{L})/u;
const HOW_IS_RU = re(`${START}(?:как(?: там)?|что с) (?!там )(\\p{L}{3,}) (?:у )?(\\p{L}+)$`);
/** "How is Grandpa's knee?": the newest word about it, his or mine, and not the first one from years ago. */
function howIsTheir(said: string, has: With): Reply | null {
  const { life, russian, who, tools, hide } = has;
  const found = (russian ? HOW_IS_RU : HOW_IS).exec(said);
  if (!found) return null;
  const [whose, what] = russian ? [found[2], found[1]] : [found[1], found[2]];
  const name = who(whose.replace(/^my /u, ''));
  if (!name || !tools.fine(name) || lostBy(life.mine, name) !== null || (!russian && NOT_A_STATE.test(what)) || /^(?:дела|жизнь|день)$/u.test(what)) return null;
  const stems = wordsIn(what);
  if (!stems.length) return null;
  const has_ = (text: string) => { const all = new Set(wordsIn(text)); return stems.every((stem) => all.has(stem)); };
  const starts = stems.map((stem) => stem.slice(0, 3).toLowerCase());
  const maybe = (text: string) => { const low = text.toLowerCase(); return starts.every((one) => low.includes(one)); };
  // "I'm back" is no word of a back: theirs says "my back" or "the back hurts", mine says "Grandpa's back" or "his back"
  const it = what.split(' ')[0].replace(/[^\p{L}]/gu, '.');
  const saysIt = russian ? /./u : re(`(?<!\\p{L})(?:my|the|this) (?:\\p{L}+ )?${it}|(?<!\\p{L})${it}(?:'s)? (?:is|are|was|feels?|hurts?|aches?|still|better|again)(?!\\p{L})`);
  const ofThem = russian ? /./u : re(`(?:'s|s'|(?<!\\p{L})(?:his|her|their)) (?:\\p{L}+ )?${it}`);
  const plain = (text: string) => text.toLowerCase().replace(/’/gu, "'");
  let newest: Entry | null = null;
  for (const pair of life.theirs ?? life.pairs) {
    if (pair.person !== name || !maybe(pair.said) || !saysIt.test(plain(pair.said)) || !has_(pair.said) || /\?[\s\p{P}\p{S}]*$/u.test(pair.said)) continue;
    const { day } = theirDay(pair.day, pair.wrote);
    const entry: Entry = { day, kind: 'chat', text: `${name}: “${pair.said}”` };
    if (!hide?.(entry) && tellable(life, pair.said) && (!newest || day >= newest.day)) newest = entry;
  }
  const mine = mentions(ownLines(has, (text) => maybe(text) && ofThem.test(plain(text)) && has_(text)), { name, group: false }, life.mine).sort(newestFirst)[0];
  if (mine && (!newest || mine.day > newest.day)) return answered(phrase(mine, russian), 'mine', newest ? [newest] : []);
  if (!newest) return null;
  const words = /“([\s\S]*)”$/u.exec(newest.text)![1];
  return answered(russian ? `${ru.date(when(newest.day))}, ${tools.calls(name)}: ${quote(words, true)}` : `On ${when(newest.day)} ${tools.calls(name)} wrote: ${quote(words, false)}`, 'chats', mine ? [mine] : []);
}

const THEIR_NAME = re(`${START}(?:what(?:'s| is|s) |tell me )?(?:my )?(\\p{L}+?)'?s (?:real |full |first |actual )?name$`);
/** "What's my mom's name?" when she is "Mom" in my chats and nothing says more. */
function nameOf(said: string, has: With): Reply | null {
  const { life, russian, tools, hide } = has;
  const word = russian ? null : THEIR_NAME.exec(said)?.[1];
  const kin = word ? kinOf(word) : null;
  if (!kin || !word) return null;
  const called = life.people.filter(({ name, group }) => !group && !kinOf(name) && tools.fine(name) && (kinOf(whoIs(life.mine, name)?.replace(/^(?:my|our) /iu, '').split(/[ ,.]/u)[0] ?? '') === kin || kinOf(whoByMyWords(life, name, OWN, false, false, hide)?.role ?? '') === kin));
  if (called.length) return called.length === 1 ? answered(`My ${word}'s name is ${called[0].name}.`, 'mine') : null;
  const only = life.people.find(({ name, group }) => !group && kinOf(name) === kin && tools.fine(name));
  return only ? unknown(`Nothing here says it. In my chats it's “${only.name}”.`) : null;
}

const PETS = 'cat|dog|kitten|puppy|kitty|rabbit|bunny|hamster|parrot|guinea pig|turtle|tortoise|horse|ferret|rat|bird|snake|lizard|budgie|canary|goldfish';
const PETS_RU = 'кот|кота|кошка|кошку|котенок|котенка|собака|собаку|пес|пса|щенок|щенка|кролик|кролика|хомяк|хомяка|попугай|попугая';
const WHO_IS = re(`${START}(?:who(?:'s| is| was|s)|what(?:'s| is|s)|кто так(?:ой|ая)|кто это) (\\p{L}[\\p{L}-]+)(?: to me)?$`);
/** "Who is Pixel?" when a line of mine says it's my cat. */
function whichPet(said: string, has: With): Reply | null {
  const { life, russian, who } = has;
  const name = WHO_IS.exec(said)?.[1];
  if (!name || who(name)) return null;
  const at = `(?<!\\p{L})${name}(?!\\p{L})`;
  const patterns = [`(?:adopted|got|bought|brought home|picked up|have|met) ${at},? (?:the|our|my|a) (?:\\p{L}+ )?(${PETS})`, `(?<!\\p{L})(?:my|our) (?:\\p{L}+ )?(${PETS}),? (?:named |called |is called )?${at}`,
    `(?:adopted|got|have|bought|brought home) (?:a|an|our|my) (?:\\p{L}+ )?(${PETS})(?:,| named| called|:)? ${at}`, `${at}(?:,| is| was)? (?:my|our) (?:\\p{L}+ )?(${PETS})`, `(?<!\\p{L})(${PETS_RU}),? (?:по имени |зовут )?${at}`, `${at}(?:,| -|:)? (?:мой|моя|наш|наша) (${PETS_RU})`].map((one) => new RegExp(one, 'iu'));
  for (const entry of ownLines(has, (text) => text.toLowerCase().replace(/ё/gu, 'е').includes(name)).sort((a, b) => -newestFirst(a, b))) {
    const text = entry.text.replace(/ё/gu, 'е');
    const pet = patterns.map((one) => one.exec(text)?.[1]).find(Boolean);
    if (!pet) continue;
    if (life.over?.(entry.day, entry.text)) return null; // died since: told with the care the search has
    const written = new RegExp(at, 'iu').exec(text)![0];
    return answered(russian ? phrase(entry, true) : `${written} is my ${pet.toLowerCase()}. ${phrase(entry)}`, 'mine', []);
  }
  return null;
}

const LAST_TO = re(`${START}(?:when (?:did i last|was the last time i) (?:write|wrote|text|texted|message|messaged|reply|replied|answer|answered|send (?:a )?(?:message|text)|sent (?:a )?(?:message|text))(?: (?:to|back to|with))? |(?:my )?last (?:message|text) (?:i (?:sent|wrote) )?to )(.+?)$`);
const LAST_TO_RU = re(`${START}когда я (?:в )?последний раз (?:писал\\p{L}*|отвечал\\p{L}*|написал\\p{L}*) (.+?)$|${START}мое последнее сообщение (?:для )?(.+?)$`);
/** "When did I last write to Daniel?": my own last words to them, and not the last of the chat, which may be theirs. */
function lastToThem(said: string, has: With): Reply | null {
  const { life, russian, who, tools, hide } = has;
  const whom = (russian ? LAST_TO_RU : LAST_TO).exec(said)?.slice(1).find(Boolean);
  const name = whom ? who(whom) : null;
  // "to Leo that I miss him" and "to Anna about the book" ask for a certain word of mine
  if (!name || !tools.fine(name) || life.cut?.(name) || whom!.split(' ').some((word) => !/^(?:my|to|мо\p{L}{1,3})$/u.test(word) && !sameName(name, word) && !(kinOf(word) && kinOf(word) === kinOf(name)))) return null;
  let last: { day: string; said: string } | null = null;
  for (const pair of life.toThem?.() ?? []) if (pair.person === name && pair.said.trim() && (!last || pair.day >= last.day)) last = pair;
  const them = life.people.find((one) => one.name === name && !one.group);
  if (!last || !them || hide?.({ day: last.day, kind: 'chat', text: last.said })) return null;
  const words = tellable(life, last.said) ? last.said : null;
  const [calls, mine, theirs] = [tools.calls(name), when(last.day), them.last > last.day ? when(them.last) : null];
  if (russian) return answered(`${ru.date(mine)}${words ? `: ${quote(words, true)}` : '.'}${theirs ? ` Последнее сообщение в этой переписке: ${ru.date(theirs)}.` : ''}`, 'chats');
  return answered(`I last wrote to ${name} on ${mine}${words ? `: ${quote(words, false)}` : '.'}${theirs ? ` The last message from ${calls} is from ${theirs}.` : ''}`, 'chats');
}

/** The answer to a question about who, or null when it asks something else. */
export function aboutWho(question: string, life: LeadLife, marks: Marks, finds: Finds): Reply | null {
  const said = plainAsked(question);
  if (said.length > 120) return null;
  const russian = ru.isCyrillic(question);
  const has: With = { ...finds, life, russian, tools: toolsOf(life, marks, russian) };
  return livingWith(said, has) ?? myFamily(said, has) ?? whoSays(said, has) ?? whoWasThere(said, question, has) ?? lastToThem(said, has) ?? nameOf(said, has) ?? howIsTheir(said, has) ?? whichPet(said, has);
}

/** How we met and that we moved in together, before how much we wrote: "I met Leo on Mar 14, 2021, and we moved in together on Apr 1, 2022." */
export function howWeBegan(question: string, reply: Reply, name: string, life: LeadLife, marks: Marks, finds: Finds, met: { day: string } | null): Reply {
  if (reply.kind !== 'answer' || reply.from !== 'counted' || ru.isCyrillic(question)) return reply;
  if (kinOf(name.split(' ')[0]) !== null) met = null; // "Hugo met Dad" is no day on which I met him
  const has: With = { ...finds, life, russian: false, tools: toolsOf(life, marks, false) };
  const home = homeWith(has);
  const ours = home?.name === name && home.moved ? home : null;
  if (!met && !ours) return reply;
  const calls = has.tools.calls(name);
  const on = (day: string) => `${day.length === 10 ? 'on' : 'in'} ${day.length === 7 ? `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}` : when(day)}`;
  const begin = met && ours ? `I met ${calls} ${on(met.day)}, and we moved in together ${on(ours.entry.day)}.` : met ? `I met ${calls} ${on(met.day)}.` : `I moved in with ${calls} ${on(ours!.entry.day)}.`;
  const wrote = reply.say.replace(new RegExp(`^${calls.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')} and I have written`, 'u'), 'We have written');
  return { ...reply, say: `${begin} ${wrote}` };
}
