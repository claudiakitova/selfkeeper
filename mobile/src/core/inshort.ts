// A question of a word or two, asked in full: "job" is "Where do I work?" and "friends" is "Who are my people?". And "Was I in Berlin?"
// about a town or a country where I lived is about living there: a search finds only the first photo from it.
//
// It comes after the question is written out (hasty.ts). Phone-only.

import { placeAsked } from './again.ts';
import type { Entry } from './ask.ts';
import { dayNumber, joined } from './dates.ts';
import type { Reply } from './lead.ts';
import { A_NAMED_PLACE, A_PLACE } from './nearest.ts';
import { inWords, isCyrillic, placeIn, placeRu, plural } from './words.ts';

const cleaned = (question: string) => question.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}'\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();

const IN_FULL: [RegExp, string][] = [
  [/^(?:my )?(?:current |present )?(?:job|work|workplace|employer)$/u, 'Where do I work?'],
  [/^what do i do(?: for (?:a living|work|a job|money))$|^what(?:'s| is) my (?:profession|occupation|line of work)$/u, 'Where do I work?'],
  [/^(?:а )?(?:кем|где) (?:же )?(?:я )?(?:сейчас |теперь )?работаю$|^(?:а )?кто я по профессии$|^какая у меня (?:работа|профессия)$/u, 'Где я работаю?'],
  [/^(?:my )?(?:close |closest )?friends$/u, 'Who are my people?'],
  [/^(?:my )?best friend$/u, 'Who is my best friend?'],
  [/^(?:my )?moods?$/u, 'How do I feel?'],
  [/^(?:the |my )?(?:next |upcoming )?birthdays$/u, 'Whose birthday is next?'],
  [/^(?:my |all )?(?:photos|pictures)$/u, 'How many photos do I have?'],
  [/^wishes$/u, 'my wishes'],
  [/^(?:the )?(?:people|friends|those) (?:that |who |whom )?(?:i|i've|i have) (?:lost touch|fell out of touch|lost contact|stopped talking|stopped writing) ?(?:with|to)?$/u, 'Who have I lost touch with?'],
  [/^(?:люди |те |друзья )?с кем (?:я )?(?:потеряла?|пропала?) (?:связь|контакт)$/u, 'С кем я потеряла связь?'],
  [/^(?:моя )?(?:нынешняя |текущая )?работа$/u, 'Где я работаю?'],
  [/^(?:мои )?(?:близкие )?друзья$/u, 'Кто мои люди?'],
  [/^(?:мо[йя] )?(?:лучш(?:ий друг|ая подруга))$/u, 'Кто мой лучший друг?'],
  [/^(?:мое )?настроение$/u, 'Как я себя чувствую?'],
  [/^(?:ближайшие |следующие )?дни рождения$/u, 'У кого скоро день рождения?'],
  [/^(?:мои |все )?(?:фото|фотографии)$/u, 'Сколько у меня фото?'],
  [/^(?:желания|мечты)$/u, 'мои желания'],
];
/** The question in full, or as it was. */
export const inFull = (question: string): string => IN_FULL.find(([short]) => short.test(cleaned(question)))?.[1] ?? question;

/** What a question about having been somewhere is made of, beside the place: "When was I last in", «Я была в». */
const BEEN = new Set("how often many times when was were did have had has i i've ive ever last lately ago first been be go went gone visit visited in to the my a and so time years life".split(' '));
const BEEN_RU = new Set('а и сколько часто как когда я была был бывала бывал ездила ездил приезжала в во на последний первый раз ли уже хоть нибудь то там'.split(' '));
/** "Was I in Berlin?", "Have I been to Germany?", "berlin": where I lived is asked as "When did I live in Berlin?". `homes` are the towns
 * I lived in, the latest last. */
export function livedThere(question: string, homes: string[], countryOf: (town: string) => string, backSince: (town: string, is: (place: string) => boolean) => boolean = () => false): string {
  const russian = isCyrillic(question);
  const words = cleaned(question).split(' ');
  if (words.length > 9 || !homes.length) return question;
  const asked = placeAsked(question);
  const town = homes.findLast((one) => asked.is(one)) ?? homes.findLast((one) => asked.is(countryOf(one)));
  if (!town) return question;
  // "When was I last in Berlin?" after I went back there on a trip: that trip, and not the years I lived there
  if (/(?<!\p{L})(?:last|latest|последн\p{L}*)(?!\p{L})/iu.test(question) && backSince(town, (place) => asked.is(place))) return question;
  // nothing but the place and "was I in": a month, a person or a dish there is another question
  const place = placeAsked(words.filter((word) => !(russian ? BEEN_RU : BEEN).has(word)).join(' '));
  const left = words.filter((word) => !(russian ? BEEN_RU : BEEN).has(word) && !placeAsked(word).is(town) && !placeAsked(word).is(countryOf(town)));
  if (left.length && !(left.length > 1 && (place.is(town) || place.is(countryOf(town))) && left.every((word) => `${town} ${countryOf(town)}`.toLowerCase().split(/[^\p{L}]+/u).includes(word)))) return question;
  return russian ? `Когда я жила ${placeIn(town) ?? `в ${town}`}?` : `When did I live in ${town}?`;
}

/** "Have I been to Portugal?" is told by the trips there, not by one to Poland that only sounds close. The others go to the rest. */
export function tripsThere(question: string, reply: Reply): Reply {
  if (reply.kind !== 'answer' || reply.from !== 'trips' || reply.lines.length < 1) return reply;
  const asked = placeAsked(question);
  if (!asked.known.length) return reply;
  const there = (entry: Entry) => entry.text.split(/[(),:]|Trip to/u).some((part) => part.trim() && asked.is(part.trim()));
  const all = [...reply.lines, ...reply.rest];
  const right = all.filter((entry) => entry.kind === 'trip' && there(entry));
  if (!right.length || reply.lines.every((entry) => entry.kind !== 'trip' || there(entry))) return reply;
  return { ...reply, lines: right.slice(0, 3), rest: [...right.slice(3), ...all.filter((entry) => !right.includes(entry))] };
}

/** «Мой адрес» is not what somebody else wrote about theirs. */
const MY_ADDRESS = /^(?:(?:какой|а|скажи|what is|what's|whats) )*(?:у меня|мой|наш|my|our) (?:(?:new|current|home|новый|домашний|точный) )*(?:address|phone number|number|адрес|номер телефона|номер|телефон)$/u;
export function notMyAddress(question: string, reply: Reply): Reply | null {
  if (reply.kind !== 'answer' || reply.from !== 'chats' || !MY_ADDRESS.test(cleaned(question)) || (/(?<!\p{L})(?:I (?:wrote|answered)|мои слова|мой ответ|я пис)/iu.test(reply.say) && /\d/u.test(reply.say.replace(/^.*?(?=[“«])/su, '')))) return null; // mine, and with a number in it
  return { kind: 'unknown', why: isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
}

/** "When was our wedding?" is not answered with "Anna's wedding in Potsdam", nor «когда была моя свадьба?» with «свадьба Ани». */
const OUR_WEDDING = /(?<!\p{L})(?:my|our|мо[яей]+|наш[ае]й?|у нас|у меня)(?!\p{L}).*(?:wedding|свадьб)/iu;
const THEIR_WEDDING = /\p{Lu}\p{L}*(?:'s|s') (?:\p{L}+ )?wedding|wedding of (?!me|us)\p{Lu}|[Сс]вадьб\p{L}* (?:у )?\p{Lu}/u;
export function notMyWedding(question: string, reply: Reply): Reply | null {
  if (reply.kind !== 'answer' || !OUR_WEDDING.test(question) || !THEIR_WEDDING.test(reply.say.replace(/[’‘`]/gu, "'")) || /(?<!\p{L})(?:my|our|мо[яей]+|наш[ае]й?) (?:own )?(?:wedding|свадьб)/iu.test(reply.say)) return null;
  return { kind: 'unknown', why: isCyrillic(question) ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: reply.lines };
}

/** "What did I do when I was 14?", «Где я жила в 14 лет?» as the year I turned that old, when I said when I was born. */
const AT_AGE = /^((?:what|where|who|how|did|was) .+?),? (?:when i was|at(?: the)? age(?: of)?|at) (\d{1,2})(?: years? old)?$/iu;
const AT_AGE_RU = /^((?:что|где|куда|кем|с кем|как|чем) .+?),? (?:в (\d{1,2}) (?:лет|года?)|когда мне было (\d{1,2})(?: (?:лет|года?))?)$/iu;
export function atMyAge(question: string, born: string | null, today: string): { asks: string | null; say: string } | null {
  const q = question.trim().replace(/[?.!\s]+$/u, '');
  const russian = isCyrillic(q);
  const asked = (russian ? AT_AGE_RU : AT_AGE).exec(q);
  const age = Number(asked?.[2] ?? asked?.[3] ?? NaN);
  if (!asked || !born || !(age > 0) || (!russian && / at \d+$/iu.test(q) && !/ (?:do|live|work|happen(?:ed)?|happened)[^\d]* at \d+$/iu.test(q))) return null;
  const year = String(Number(born) + age);
  // what is still to come can't be told, and isn't guessed
  if (year > today.slice(0, 4)) return { asks: null, say: russian ? `Это ещё впереди: мне исполнится ${age} в ${year} году.` : `That is still to come: I turn ${age} in ${year}.` };
  return { asks: russian ? `${asked[1]} в ${year} году?` : `${asked[1]} in ${year}?`, say: russian ? `Мне исполнилось ${age} в ${year} году.` : `I turned ${age} in ${year}.` };
}

const DAYS: [RegExp, RegExp][] = [
  [/(?<!\p{L})(?:christmas|xmas|рождеств\p{L}*)(?!\p{L})/iu, /(?<!\p{L})(?:christmas|xmas|рождеств\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:new year(?:['’]?s)?|нов\p{L}+ год\p{L}*)(?!\p{L})/iu, /(?<!\p{L})(?:new year(?:['’]?s)?|нов\p{L}+ год\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})(?:easter|пасх\p{L}*)(?!\p{L})/iu, /(?<!\p{L})(?:easter|пасх\p{L}*)(?!\p{L})/iu],
  [/(?<!\p{L})halloween(?!\p{L})/iu, /(?<!\p{L})halloween(?!\p{L})/iu],
  [/(?<!\p{L})thanksgiving(?!\p{L})/iu, /(?<!\p{L})thanksgiving(?!\p{L})/iu],
];
const NEAR = 4; // days: Christmas at Mom's may be written down on the 24th, or on the 27th
/** "Where did I spend Christmas 2025?": my note of the 24th that names Christmas belongs to the answer about the 25th. `tell` says a line
 * with its date; `may` is false for a line of a time in care. */
export function withHoliday(question: string, reply: Reply, found: Entry[], tell: (entry: Entry) => string, may: (entry: Entry) => boolean): Reply {
  if (reply.kind !== 'answer' || !reply.day || reply.day.length !== 10) return reply;
  const named = DAYS.find(([asks]) => asks.test(question))?.[1];
  if (!named) return reply;
  const at = dayNumber(reply.day);
  // the nearest one: what I wrote that night, and not two days before it
  const line = found.filter((entry) => (entry.kind === 'my note' || entry.kind === 'my line' || entry.kind === 'diary') && entry.day.length === 10 && Math.abs(dayNumber(entry.day) - at) <= NEAR && named.test(entry.text) && may(entry)).sort((a, b) => Math.abs(dayNumber(a.day) - at) - Math.abs(dayNumber(b.day) - at))[0] as Entry | undefined;
  if (!line || reply.say.includes(line.text.slice(0, 40))) return reply;
  // where I was is told by my home as well, when the line has no place in it
  const none = /^(?:No photo|This phone keeps no|Ни одно фото|Моих сообщений)/u.test(reply.say) && (!/^(?:where|где)(?!\p{L})/iu.test(question) || A_PLACE.test(line.text) || A_NAMED_PLACE.test(line.text));
  const said = `${tell(line).replace(/(?<![.!?…”»])$/u, '.')}`;
  return { ...reply, say: none ? said : `${said} ${reply.say}`, lines: reply.lines.filter((entry) => entry !== line) };
}

// ---------- the same in other words ----------

/** What I may have written for what I ask: a note says "broke up", "lost", "fought", and the question "break up", "lose", "fight". */
export const PAST: Record<string, string> = {
  'break up': 'broke up', break: 'broke', fall: 'fell', lose: 'lost', sell: 'sold', sleep: 'slept', swim: 'swam', drive: 'drove', send: 'sent', spend: 'spent', pay: 'paid', fight: 'fought', build: 'built', wear: 'wore',
  win: 'won', grow: 'grew', catch: 'caught', drink: 'drank', sing: 'sang', ride: 'rode', choose: 'chose', teach: 'taught', quit: 'quit', steal: 'stole', freeze: 'froze', give: 'gave', find: 'found', throw: 'threw', draw: 'drew',
};
const DID = new RegExp(`^((?:when|where|why|who|what|how) did )((?:\\S+ and i|i and \\S+|we|i) )(${Object.keys(PAST).join('|')})(?!\\p{L})(.*)$`, 'iu');
const KIN = '(?:husband|wife|boyfriend|girlfriend|partner|son|daughter|brother|sister|mom|mum|mother|dad|father|grandma|grandmother|grandpa|grandfather|uncle|aunt|cousin|nephew|niece|boss|best friend|cat|dog)';
const AS_WHO: Record<string, string> = { мужа: 'муж', парня: 'парень', сына: 'сын', брата: 'брат', отца: 'отец', начальника: 'начальник', кота: 'кот', пса: 'пёс', жену: 'жена', девушку: 'девушка', дочь: 'дочь', дочку: 'дочка', сестру: 'сестра', маму: 'мама', тетю: 'тётя', начальницу: 'начальница', кошку: 'кошка', собаку: 'собака' };

// my own wedding, never somebody else's: "Anna's wedding" is left as it is
const WED = /^(?:(?:when|what day) (?:was|is) )?(?:(?:my|our|the) )?(?:own )?wedding(?: day| date)?$|^when did (?:i|we) (?:marry|wed)(?: \S+)?$|^(?:my|our) marriage$/iu;
const WED_RU = /^(?:когда )?(?:(?:был[аи]?|у (?:меня|нас)(?: был[аи]?)?|моя|наша) )*свадьба(?: (?:моя|наша|был[аи]?|у (?:меня|нас)))*$|^когда (?:я |мы )?(?:поженились|женился|вышла замуж|расписал\p{L}+)(?: (?:я|мы))?$/iu;
const WEDDINGS_RU = ['Когда мы поженились?', 'Когда я вышла замуж?', 'Когда я женился?', 'Когда была наша свадьба?'];

/** Other ways to ask the same, tried when nothing was found. */
export function otherWords(question: string): string[] {
  const q = question.trim().replace(/[?.!\s]+$/u, '').replace(/[’‘`]/gu, "'");
  const low = q.toLowerCase().replace(/ё/gu, 'е');
  const out: string[] = [];
  if (isCyrillic(q)) {
    const put = /^куда (?:я |мы )?(?:положил[аи]?|дел[аи]?|убрал[аи]?|спрятал[аи]?|засунул[аи]?)(?: я)? (.+)$/iu.exec(q);
    if (put) out.push(`Где ${put[1]}?`);
    if (WED_RU.test(low)) out.push(...WEDDINGS_RU.filter((one) => one.toLowerCase() !== `${low}?`), 'When did I get married?');
    const kin = /^(?:а )?(?:как|кого) (?:зовут|звать) (?:мо(?:его|ю)|нашего|нашу) (\p{L}+)$/u.exec(low)?.[1];
    if (kin && AS_WHO[kin]) out.push(`Кто ${/[ая]$|^дочь$/u.test(AS_WHO[kin]) ? 'моя' : 'мой'} ${AS_WHO[kin]}?`);
    if (/(?<!\p{L})поссорил/u.test(low)) out.push(q.replace(/поссорил/iu, 'поругал'));
    if (/(?<!\p{L})поругал/u.test(low)) out.push(q.replace(/поругал/iu, 'поссорил'));
    const many = /^(?:(?:а|и|ну) )?сколько (?:всего )?(стран|городов) (?:(?:я|мы) )?(?:уже )?(?:за (?:всю )?(?:мою |свою )?жизнь|(?:по)?видел[аи]?|объездил[аи]?|объехал[аи]?|повидал[аи]?|посмотрел[аи]?)(?: (?:я|мы))?(?: (?:уже|всего|за (?:всю )?(?:мою |свою )?жизнь))?$/u.exec(low)?.[1];
    if (many) out.push(many === 'стран' ? 'В скольких странах я была?' : 'В скольких городах я была?');
    const days = /^сколько (?:всего )?времени ((?:я|мы) (?:провел|был)\p{L}* (?:в|на) .+)$/iu.exec(q)?.[1];
    if (days) out.push(`Сколько дней ${days}?`);
    if (/^(?:у меня есть|есть ли у меня|какая у меня) аллерги/u.test(low)) out.push('На что у меня аллергия?');
    return out;
  }
  if (WED.test(q) || /^when did (?:i|we) get married$/iu.test(q)) out.push('When did I get married?', 'When did we get married?', ...WEDDINGS_RU);
  const named = new RegExp(`^(?:what is|what's|whats|tell me) my (${KIN})'?s? (?:name|called)$`, 'iu').exec(q) ?? new RegExp(`^what is my (${KIN}) called$`, 'iu').exec(q);
  if (named) out.push(`Who is my ${named[1].toLowerCase()}?`);
  if (/^(?:am i allergic(?: to (?:anything|something|any .+))?|do i have (?:any |an )?allerg(?:y|ies)|(?:what are )?my allergies)$/iu.test(q)) out.push('What am I allergic to?');
  const had = q.replace(/\bhave (?:a|an|the|that|our|my) (?:(?:big|bad|last|first) )?(?:argument|fight|quarrel|row)\b/iu, 'argue');
  if (had !== q) out.push(`${had}?`);
  if (/\b(?:fight|quarrel|fall out) with\b/iu.test(q)) out.push(`${q.replace(/\b(?:fight|quarrel|fall out) with\b/iu, 'argue with')}?`);
  if (/\bargue(?: with)?\b/iu.test(had)) out.push(...['fight', 'quarrel'].map((word) => `${had.replace(/\bargue\b/iu, word)}?`));
  const apart = /^when did (?:i break up with (\S+)|(\S+) and i break up|i and (\S+) break up)$/iu.exec(q);
  if (apart) out.push(`${apart[1] ?? apart[2] ?? apart[3]} and I broke up when?`);
  // "When did the dishwasher break?" and "The dishwasher broke"
  const its = new RegExp(`^((?:when|where|why|how) did )((?:the|my|our) [\\p{L} ]+? )(${Object.keys(PAST).join('|')})(?!\\p{L})(.*)$`, 'iu').exec(q);
  if (its) out.push(`${its[1]}${its[2]}${PAST[its[3].toLowerCase()]}${its[4]}?`);
  for (const [one, other] of [[/\bapartment\b/iu, 'flat'], [/\bflat\b/iu, 'apartment'], [/\blicence\b/iu, 'license'], [/\blicense\b/iu, 'licence'], [/\bpass(?:ed)? my driving (?:test|exam)\b/iu, 'get my driving license'], [/\bget my (?:driving |driver'?s )?licen[cs]e\b/iu, 'pass my driving test']] as const) if (one.test(q)) out.push(`${q.replace(one, other)}?`);
  const put = /^where (?:did|do|have) (?:i|we) (?:last )?(?:put|leave|left|keep|kept|hide|hidden|store) (.+)$/iu.exec(q);
  if (put) out.push(`Where is ${put[1]}?`);
  const paid = /^how much (?:did (?:i|we) (?:pay|spend) (?:for|on)|did) (.+?)(?: cost(?: me| us)?)?$/iu.exec(q);
  if (paid) out.push(`How much was ${paid[1]}?`);
  if (/^(?:(?:what is|what's|whats|what are) )?my (?:most (?:played|listened(?: to)?|streamed)|top)(?: \d+)? (?:songs?|artists?|bands?|singers?|music|tracks?)$/iu.test(q)) out.push('What do I listen to the most?');
  const days = /^how much time (?:did|have) (i|we) (?:spend|spent) (in .+)$/iu.exec(q);
  if (days) out.push(`How many days did ${days[1].toLowerCase() === 'i' ? 'I' : 'we'} spend ${days[2]}?`);
  // "Did I find my wallet?": the day I did says so
  const once = /^did (i|we) (?:ever )?((?:find|buy|sell|get|send|pay|plant|finish|pass|lose|break|book|sign|return|fix|repair|paint|build|win)\b(?!.*\b(?:him|her|them|you)\b).*)$/iu.exec(q);
  if (once) {
    const when = `When did ${once[1].toLowerCase() === 'i' ? 'I' : 'we'} ${once[2]}`;
    const past = DID.exec(when);
    out.push(`${when}?`, ...(past ? [`${past[1]}${past[2]}${PAST[past[3].toLowerCase()]}${past[4]}?`] : []));
  }
  const asked = /^(when|where|how) did (\S+) propose(?: to me)?$/iu.exec(q) ?? /^(when|where|how) did (we|i|me and \S+|\S+ and i) get engaged$/iu.exec(q);
  if (asked) out.push(...(/^(?:we|i|me and|.+ and i$)/iu.test(asked[2]) ? [] : [`${asked[1]} did ${asked[2]} ask me to marry?`]), `${asked[1]} did we get engaged?`, `Who asked me to marry?`);
  const did = DID.exec(q);
  if (did) out.push(`${did[1]}${did[2]}${PAST[did[3].toLowerCase()]}${did[4]}?`);
  return [...new Set(out)].filter((one) => one.toLowerCase() !== question.toLowerCase());
}

/** "How many times have I moved?", «Сколько раз я переезжала?» */
const MOVES = /^(?:(?:and|so) )*how (?:many times|often) (?:have i|did i|have we|did we) (?:ever )?moved?(?: (?:house|home|flat|flats|cities|towns))?$|^(?:а )?сколько раз (?:я |мы )?(?:переезжал[аи]?|переехал[аи]?)(?: я| мы)?$/u;
/** The moves my homes tell: between towns only, and it says so. `homes` are the towns with the month each began, the first first. */
export function movesTold(question: string, homes: { place: string; from: string }[]): string | null {
  if (!homes.length || !MOVES.test(cleaned(question))) return null;
  const moves = homes.slice(1).filter((home, i) => home.place !== homes[i].place);
  if (isCyrillic(question)) {
    if (!moves.length) return `По моим данным, мой дом всё это время ${placeIn(homes[0].place) ?? `в ${homes[0].place}`}. Переездов внутри города в них нет.`;
    return `Из города в город ${moves.length} ${plural(moves.length, 'раз', 'раза', 'раз')}: ${inWords(moves.map(({ place, from }) => `${placeRu(place)}, ${from.slice(0, 4)}`))}. Переезды внутри города сюда не входят.`;
  }
  if (!moves.length) return `My data knows one town where I lived, ${homes[0].place}. A move inside it isn’t counted here.`;
  return `From town to town ${moves.length === 1 ? 'once' : moves.length === 2 ? 'twice' : `${moves.length} times`}: ${joined(moves.map(({ place, from }) => `to ${place} in ${from.slice(0, 4)}`))}. Moves inside a town aren’t counted.`;
}
