// How long something has been: "How long have I had Pixel?" is "Two years and nine months, since March 9, 2024.", "How many
// days since I met Leo?" is "2,111 days, since March 14, 2021." and "When will it be 2,000 days since I met Leo?" is that
// day. In English and Russian.
//
// The first day comes from what the app reads already (again.ts): my notes, diary, posts and calendar, LinkedIn, the homes I
// typed, and trips. What has ended is never counted on: a pet who has died, a home I left, a job I left is told from its
// first day to its last. When only a month is known, the count is in months. What isn't written here gets no answer from this
// file, and the question goes on to the others.
//
// Phone-only.

import { askedOf, jobs, moves, pets, placeAsked, sameName, tellable, tidy, TRIP_STEMS, trips, wrote } from './again.ts';
import { asking, careHidden, linesWith, words, type Entry, type Marks } from './ask.ts';
import { sinceWhat } from './coming.ts';
import { addDays, dayNumber, MONTH_NAMES, thousands } from './dates.ts';
import { neverGot } from './didnot.ts';
import { firstOf } from './names.ts';
import { namesIt } from './jobday.ts';
import { phrase, type LeadLife, type Reply } from './lead.ts';
import { asksEnding, iDid, NOT_DONE } from './mydoing.ts';
import { doingAsked, doneLines } from './oncemore.ts';
import { begunByAnother } from './whodid.ts';
import { saysMet, them } from './whose.ts';
import * as ru from './words.ts';

// ---------- what is asked ----------

type Unit = 'day' | 'week' | 'month' | 'year' | null;
/** `state`: what has gone on till now ("i had pixel"); `since`: something that happened ("i met leo"); `span`: something
 * that is over ("work at studio kran"); `round`: when it will be so many days. */
type Asked = { kind: 'state' | 'since' | 'span'; about: string; unit: Unit; ago?: true; round?: number; /** the day itself is asked */ on?: true; /** it goes on, and the question is about how long it was */ far?: true; /** "between meeting Leo and moving in" */ until?: string };

const UNIT = '(years?|months?|weeks?|days?|nights?)';
const UNIT_RU = '(лет|год(?:а|ов)?|месяц(?:а|ев)?|недел(?:я|и|ь|ю)|дней|дня|день|суток)';
const unitOf = (word: string | undefined): Unit => {
  if (!word) return null;
  if (/^(?:day|night|дн|ден|сут)/u.test(word)) return 'day';
  if (/^(?:week|недел)/u.test(word)) return 'week';
  return /^(?:month|месяц)/u.test(word) ? 'month' : 'year';
};
const number = (text: string) => Number(text.replace(/[ ,.\u00a0]/g, ''));
const SINCE = "(?:since|from the (?:day|time|moment)|after)";

const COUNTS = new Map<string, number>([...'one two three four five six seven eight nine ten eleven twelve'.split(' ').map((word, i): [string, number] => [word, i + 1]), ...'один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать'.split(' ').map((word, i): [string, number] => [word, i + 1])]);
/** The two of us, or me: "Leo and I", "me and leo", "we". */
const US = "(?:(?:me|i) and \\p{L}[\\p{L}'-]*|\\p{L}[\\p{L}'-]* and (?:me|i)|we|i)";
/** "When have I known Leo for 2222 days?", "How many days until Leo and I have six years?", "When did we move in together?" */
function readUs(typed: string): Asked | null {
  const q = typed.replace(/(?<!\p{L})(\p{L}+)(?= (?:years?|months?|weeks?|days?|год|года|лет|месяц\p{L}*|недел\p{L}+|дн\p{L}+|день)(?!\p{L}))/gu, (word) => String(COUNTS.get(word) ?? word));
  let m = new RegExp(`^(?:when|what day|on what day|(?:how long|how many (?:more )?days|how soon) (?:until|till|before)) (?:(?:have|has|had|will|do|did|is) )?(${US}) (?:(?:have|will|had|has|be|get to|going to) )*(known|been|together|been together|been with|had|have|reach|hit|celebrate|make|are|turn|been married|been dating)(?: (each other|\\p{L}[\\p{L}'-]*))?(?: (?:for|since))?(?: (?:exactly|already))? (\\d[\\d,. ]*) ?${UNIT}(?: (?:together|now|of us|with \\p{L}+))?$`, 'u').exec(q);
  if (m) {
    const known = m[2] === 'known';
    if (!known && !/(?<!\p{L})(?:together|married|dating|with|and|we)(?!\p{L})/u.test(q)) return null; // "When have I had 100 days?"
    return { kind: 'state', about: known ? `${m[1]} known ${m[3] ?? ''}`.trim() : `${m[1]} together${m[3] && m[2].endsWith('with') ? ` with ${m[3]}` : ''}`, unit: unitOf(m[5]), round: number(m[4]) };
  }
  m = new RegExp(`^(?:когда|через сколько|сколько (?:осталось|дней)(?: до того,? как)?) (?:у )?(?:нас|мы|нам|я) (?:(?:с|со) (\\p{L}+) )?(?:будет|исполнится|буду|будем)(?: (знать|знаю|знакомы|вместе)(?: (\\p{L}+))??)?(?: уже)? (\\d[\\d,. ]*) ?${UNIT_RU}(?: (вместе|знакомы))?$`, 'u').exec(q);
  if (m) return { kind: 'state', about: /^зна/u.test(m[2] ?? m[6] ?? '') ? `знаю ${m[3] ?? m[1] ?? ''}`.trim() : 'мы вместе', unit: unitOf(m[5]), round: number(m[4]) };
  if (new RegExp(`^when did ${US}(?: (?:first|finally|both))? (?:move in(?: together| with each other| with \\p{L}[\\p{L}'-]*)?|start living together|start to live together)$`, 'u').test(q)) return { kind: 'since', about: 'we moved in together', unit: null, on: true };
  if (/^когда (?:(?:мы|я)(?: со? \p{L}+)? (?:съехал\p{L}+|начал\p{L} жить вместе|стал\p{L} жить вместе)|(?:мы|я) съехал\p{L}+(?: вместе)?(?: со? \p{L}+)?)$/u.test(q)) return { kind: 'since', about: 'мы съехались вместе', unit: null, on: true };
  return null;
}

/** «Сколько книг я прочитала?» counts things, and no time: my lines aren't looked through for it. */
const OF_THINGS = /^сколько (?:книг\p{L}*|фото\p{L}*|снимк\p{L}+|сообщени\p{L}+|раз|шаг\p{L}+|поезд\p{L}+|путешестви\p{L}+|люд\p{L}+|человек|друз\p{L}+|стран\p{L}*|город\p{L}+|фильм\p{L}+|сериал\p{L}+|песен|песни|замет\p{L}+|запис\p{L}+|звонк\p{L}+|пис[её]м|чат\p{L}+|запрос\p{L}+|денег)(?!\p{L})/u;
/** «Сколько у нас с Лео фотографий», «сколько мы с Лео съели пиццы»: how many of what we have, not how long, unless the words are about time. */
const SHARED = /^сколько (?:уже )?(?:(?:у нас|мы) со? \S+|(?:со? )?\S+ (?:у нас|и я)) \S/u;
const IS_TIME = /(?<!\p{L})(?:вместе|знаком\p{L}*|зна(?:ю|ем)|друж\p{L}+|встреча\p{L}+|общаемся|общались|переписываемся|разговариваем|жив[её]м|жили|прожили|в браке|женаты|пар[аыу]|лет|год\p{L}*|месяц\p{L}*|недел\p{L}+|дн\p{L}+|времени|длится|продолжа\p{L}+|ссор\p{L}+|(?:не|раз)\s?(?:вид|обща|говор|разговар)\p{L}+)(?!\p{L})/u;
function read(q: string): Asked | null {
  const ours = readUs(q);
  if (ours) return ours;
  const at = (re: RegExp) => re.exec(q);
  let m = at(new RegExp(`^(?:when|what (?:day|date)|on what (?:day|date)) (?:(?:will|is|was|does|did|do|has|we|i|it|be|been|turn|hit|reach|have|get to) )*(?:exactly )?(\\d[\\d,. ]*) ?${UNIT} (?:since|after|from|of|with|at|in|as) (.+)$`, 'u'))
    ?? at(new RegExp(`^(?:how long|how many ${UNIT.replace('(', '(?:')}) (?:until|till|before|to) (?:(?:i|we|it|it's|will|is|be|hit|reach|have|get to) )*(\\d[\\d,. ]*) ?${UNIT} (?:since|after|from|of|with|at|in|as) (.+)$`, 'u'))
    ?? at(new RegExp(`^(\\d[\\d,. ]*) ?${UNIT} (?:since|after|from) (.+?)(?: is when| when)?$`, 'u'));
  if (m) return { kind: 'since', about: m[3], unit: unitOf(m[2]), round: number(m[1]) };
  m = at(new RegExp(`^(?:когда|какого числа) (?:(?:будет|исполнится|стукнет|пройдет|было|исполнилось|прошло) )?(?:ровно )?(\\d[\\d,. ]*) ?${UNIT_RU}[, ]+(?:(?:будет|исполнится),? )?(?:как|с тех пор,? как|с того дня,? как|с момента|со дня|с|со|после)[, ]+(.+)$`, 'u'));
  if (m) return { kind: 'since', about: m[3], unit: unitOf(m[2]), round: number(m[1]) };
  m = at(new RegExp(`^(?:how long|how many ${UNIT}|how much time) (?:(?:was|were|is|passed|did it take) )?(?:it |there )?(?:between|from) (.+?) (?:and|to|till|until) (.+)$`, 'u'))
    ?? at(new RegExp(`^сколько(?: ${UNIT_RU}| времени)? (?:прошло )?(?:между|от|с) (.+?) (?:и|до) (.+)$`, 'u'));
  if (m) return { kind: 'since', about: m[2], unit: unitOf(m[1]), until: m[3] };
  m = at(new RegExp(`^(?:how long|how many ${UNIT}|how much time) ago (?:did|was|were|have|had) (.+)$`, 'u'));
  if (m) return { kind: 'since', about: m[2], unit: unitOf(m[1]), ago: true };
  m = at(new RegExp(`^(?:it'?s been )?(?:how long|how many ${UNIT}|how much time|${UNIT})(?: (?:has it been|have passed|has passed|is it|it'?s been|it has been|have gone by|passed|went by|now))* ${SINCE} (.+)$`, 'u'));
  if (m) return { kind: 'since', about: m[3], unit: unitOf(m[1] ?? m[2]) };
  m = at(new RegExp(`^(?:for )?(?:how long|how many ${UNIT}|how much time) (?:have|has|'ve|'s) (.+)$`, 'u'));
  if (m) return { kind: 'state', about: m[2], unit: unitOf(m[1]) };
  m = at(new RegExp(`^(?:how long|how many ${UNIT}) ((?:(?:me and \\p{L}+|\\p{L}+ and (?:me|i)|i|we|i'm|am i|are we) )?(?:at|with|in|together|here|live|lived|living|work|worked|working|been)(?!\\p{L}).*)$`, 'u'));
  if (m) return { kind: 'state', about: m[2], unit: unitOf(m[1]) };
  m = at(new RegExp(`^(?:for )?(?:how long|how many ${UNIT}) (?:did|was|were) (?:i|we) (.+)$`, 'u'));
  if (m) return { kind: 'span', about: m[2], unit: unitOf(m[1]) };
  m = at(new RegExp(`^(?:сколько|как)(?: ${UNIT_RU}| времени)? (?:тому )?(?:назад|давно) (?:(?:был|была|было|были) )?(.+)$`, 'u'));
  if (m && /назад/u.test(q)) return { kind: 'since', about: m[2], unit: unitOf(m[1]), ago: true };
  m = at(new RegExp(`^(?:(?:сколько|как долго|как давно)(?: ${UNIT_RU}| времени)?|${UNIT_RU}) (?:уже )?(?:прош(?:ло|ел|ли|ла) )?(?:уже )?(?:с тех пор,? как|с того дня,? как|с момента,?(?: как)?|со дня|с|со|после) (.+)$`, 'u'));
  if (m && !/^(?:мной|нами|лео|ним|ней)(?!\p{L})/u.test(m[3])) return { kind: 'since', about: m[3], unit: unitOf(m[1] ?? m[2]) };
  if (OF_THINGS.test(q) || (SHARED.test(q) && !IS_TIME.test(q))) return null;
  m = at(new RegExp(`^(?:сколько|как долго|как давно)(?: ${UNIT_RU}| времени)? (?:уже )?(.+)$`, 'u'));
  // what stands after «когда» says when it was, and not what is asked
  const itself = m?.[2].split(/,? (?:когда|пока|после того,? как) /u)[0] ?? '';
  if (m && itself !== m[2] && !/(?<!\p{L})(?:жил|прожил|работа|проработа|знаком|вместе|был|пробыл)\p{L}*/u.test(itself)) return null;
  if (m) return { kind: /(?<!\p{L})(?:перееха|съеха|въеха|познакоми|встрети|завел|взял|купил|устрои|поженил)\p{L}*/u.test(m[2]) ? 'since' : /(?<!\p{L})(?:прожил|проработал|жил|работал|пробыл|был|прослужил|учил)\p{L}*/u.test(m[2]) ? 'span' : 'state', about: m[2], unit: unitOf(m[1]) };
  return null;
}

// ---------- which day ----------

/** The day it began, its last one when it is over, and the line that says so. `least`: my data begins there, and it may
 * have begun earlier. `note`: a sentence more. */
type Start = { day: string; until?: string; line?: Entry; least?: true; note?: string; /** a home or a job, which goes on when nothing says it ended */ lasting?: true };

const MOVED_IN = /(?<!\p{L})(?:moved in|move[ds]? in together|living together|съеха\p{L}*|въеха\p{L}*|живем вместе|живём вместе)/iu;
const MARRIED = /(?<!\p{L})(?:got married|married|our wedding|wedding day|поженил\p{L}*|вышла замуж|женил\p{L}*|наша свадьба|расписал\p{L}*)/iu;
const TOGETHER = /(?<!\p{L})(?:got together|started dating|first date|together since|начали встречаться|стали встречаться|первое свидание)/iu;
const MET = /(?<!\p{L})(?:i |we |finally )?(?:met|meet|meeting|познакомил\p{L}*|знакомств\p{L}*|встретил\p{L}*|встреч\p{L}*)(?!\p{L})/iu;

/** My lines that name all of it, my notes before the rest: a note's title says that it began. */
function lines(life: LeadLife, open: (entry: Entry) => boolean): Entry[] {
  return life.found.filter((entry) => (wrote(entry) || entry.kind === 'calendar') && entry.day.length >= 7 && entry.day <= life.today && open(entry));
}
const day1 = (day: string) => (day.length === 7 ? `${day}-01` : day);
const first = (all: Entry[]): Entry | undefined => [...all].sort((a, b) => (day1(a.day) < day1(b.day) ? -1 : 1))[0];

const HERE = /^(?:(?:in|at) )?(?:here|this (?:flat|apartment|house|home|place)|my (?:flat|apartment|house|home|place)|our (?:flat|apartment|house|home|place)|the same (?:flat|apartment|house|place))$|^(?:здесь|тут|в (?:этой|этом|нашей|нашем|моей|моем|своей|своем) (?:квартире|доме))$/u;
/** Nothing of these is counted: they are felt, or somebody else's to say. */
const NOT_COUNTED = /(?<!\p{L})(?:sad|happy|unhappy|depress\p{L}*|lonely|alone|sick|ill|sober|clean|single|pregnant|therapy|treatment|medicat\p{L}*|pills?|pain|angry|tired|stressed|anxious|dead|died|death|gone|passed|broke up|divorc\p{L}*|separat\p{L}*|dumped|left me|unemployed|jobless|груст\p{L}*|болею|болен|больна|болит|трезв\p{L}*|одинок\p{L}*|терапи\p{L}*|лечен\p{L}*|лечусь|умер\p{L}*|смерт\p{L}*|похорон\p{L}*|расста\p{L}*|развел\p{L}*|развод\p{L}*|депресс\p{L}*)(?!\p{L})/u;

/** «Сколько у меня комнат» counts rooms, and «сколько у меня Пиксель» years. */
const HOW_MANY_THINGS = /^(?:а )?сколько (?:у (?:меня|нас) )(?:комнат|детей|друзей|подруг|братьев|сест[её]р|двоюродных|племянников|внуков|машин|кошек|котов|собак|книг|денег|работ|квартир|зубов|окон|этажей|подписчиков|рубашек|платьев)$/u;
export function aboutHowLong(question: string, meant: string, all: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const asked = read(q);
  if (!asked || NOT_COUNTED.test(asked.about) || HOW_MANY_THINGS.test(q)) return null;
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, all.today) as ((entry: Entry) => boolean) | null;
  const names = [...new Set(asking(all.found, meant, all.today).names.flat())];
  const life = askedOf(all, names);
  const open = (entry: Entry) => !hide?.(entry) && tellable(life, entry.text);
  const who = names.length === 1 ? names[0] : names.length ? null : oursWith(asked, life, open);
  if (who !== null && marks.gone.has(who) && asked.kind === 'state') return null; // never counted on
  const namesThem = (text: string) => who !== null && text.split(/[^\p{L}\p{N}]+/u).some((word) => word.length > 1 && sameName(who, word));
  const look = { life, open, who, namesThem, question };
  if (asked.until) return between(asked, asked.until, look, all, hide, russian);
  // a birthday is counted from the last one, and not from a line that names it
  const party = asked.kind === 'since' && A_BIRTHDAY.test(asked.about) && !asked.round;
  const date = party && who !== null && !marks.gone.has(who) ? all.birthday?.(who) : null;
  if (party && !date) return null;
  const start = date ? { day: `${Number(all.today.slice(0, 4)) - (`${all.today.slice(0, 5)}${date}` > all.today ? 1 : 0)}-${date}` } : find({ ...look, asked });
  if (!start || hide?.({ day: start.day, kind: 'my note', text: '' })) return null;
  if (!start.until && asked.kind === 'state' && start.line && life.over?.(start.day, start.line.text)) return null; // it has ended, and nothing says when
  // "How long did I live in Berlin?" while I still do: till now, and it isn't said to be over
  const goesOn = asked.kind === 'span' && !start.until;
  if (goesOn && !start.lasting) return null;
  return told(start, goesOn ? { ...asked, kind: 'state', far: true } : asked, life, russian);
}

const A_BIRTHDAY = /(?<!\p{L})(?:birthdays?|b-?days?|рождени\p{L}+|др)(?!\p{L})/u;
/** "How many days between Lisbon and Japan?": each end is looked for by its own words, and the earlier one comes first. When both are the
 * same line, one of them wasn't understood, and 0 days would be wrong. */
function between(asked: Asked, until: string, look: Omit<Look, 'asked'>, all: LeadLife, hide: ((entry: Entry) => boolean) | null, russian: boolean): Reply | null {
  const cant: Reply = { kind: 'unknown', why: russian ? 'Это я пока не могу посчитать.' : 'I can’t count that yet.', rest: [], sure: true };
  if (NOT_COUNTED.test(until)) return null;
  if (A_BIRTHDAY.test(asked.about) || A_BIRTHDAY.test(until)) return cant;
  const end = (about: string): Start | null => {
    const names = [...new Set(asking(all.found, about, all.today).names.flat())];
    // "between meeting Leo and moving in": the one who is named, for both
    const who = names.length === 1 ? names[0] : names.length ? null : look.who;
    const life = askedOf(all, names.length ? names : look.who ? [look.who] : []);
    const namesThem = (text: string) => who !== null && text.split(/[^\p{L}\p{N}]+/u).some((word) => word.length > 1 && sameName(who, word));
    return find({ ...look, life, open: (entry) => !hide?.(entry) && tellable(life, entry.text), who, namesThem, question: about, asked: { ...asked, about } });
  };
  const ends = [end(asked.about), end(until)];
  if (ends.some((one) => !one || one.day.length < 7 || hide?.({ day: one.day, kind: 'my note', text: '' }))) return null;
  const from = (one: Start) => day1(one.line?.kind === 'trip' ? one.line.day : one.day); // a trip from its first day
  const [start, last] = (ends as Start[]).sort((a, b) => (from(a) < from(b) ? -1 : from(a) > from(b) ? 1 : 0));
  if (start.least || last.least) return null;
  const till = last.line?.kind === 'trip' ? last.line.day : last.day; // and to a trip is to its first day
  if ((start.line && start.line === last.line) || day1(start.day) >= day1(till)) return cant;
  const rough = start.day.length === 7 || till.length === 7; // only a month is known: no count of days
  const long = howLong(start.day, till, rough && (asked.unit === 'day' || asked.unit === 'week') ? 'month' : asked.unit, russian);
  return { kind: 'answer', say: russian ? `${upper(long)}, с ${full(start.day, true, true)} по ${full(till, true)}.` : `${upper(long)}, from ${full(start.day, false)} to ${full(till, false)}.`, from: 'counted', lines: [start.line, last.line].flatMap((entry) => entry ?? []), rest: [], sure: true, day: till };
}

const AGE_WHEN = /^(?:how old was i|how old i was|(?:at )?what age was i|what was my age|how old were we)(?: exactly)?,? (?:when|the (?:day|time|year|month|summer)(?: that| when)?|at the time) (.+)$/u;
const AGE_WHEN_RU = /^(?:сколько (?:(?:лет|мне|нам|было|тогда) )*(?:лет|мне|нам|было)|в каком возрасте),? (?:в (?:тот )?(?:день|год|момент),? )?когда (.+)$/u;
const LITTLE = new Set(words('i we my the a an was were did when had have has am is me us our with to at in on into for from of я мы мой моя мое мне меня нас была был было были у в на с со к и когда'));
/** "How old was I when I met Leo?": the day it happened, found as "How many days since I met Leo?" finds it, and my age in that year. What
 * the search finds may be a line about somebody else ("Met Leo: At Anna's birthday party" for Anna), so without that day nothing is
 * guessed: a line counts only when it has every word I asked with. */
export async function ageWhen(question: string, all: LeadLife, marks: Marks, born: string | null, searched: () => Promise<Reply>): Promise<Reply | null> {
  const q = tidy(question).replace(/,(?= когда)/gu, '');
  const russian = ru.isCyrillic(question);
  const about = (russian ? AGE_WHEN_RU : AGE_WHEN).exec(q)?.[1];
  if (!about || (russian && !/(?<!\p{L})(?:мне|я|мы|нам)(?!\p{L})/u.test(q)) || NOT_COUNTED.test(about) || /^(?:in |в )?(?:19|20)\d\d/u.test(about)) return null;
  const hide = careHidden(marks, question, all.today) as ((entry: Entry) => boolean) | null;
  const names = [...new Set(asking(all.found, about, all.today).names.flat())];
  const life = askedOf(all, names);
  const open = (entry: Entry) => !hide?.(entry) && tellable(life, entry.text);
  const who = names.length === 1 ? names[0] : null;
  const namesThem = (text: string) => who !== null && text.split(/[^\p{L}\p{N}]+/u).some((word) => word.length > 1 && sameName(who, word));
  const nothing = (why = russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: Entry[] = []): Reply => ({ kind: 'unknown', why, rest, sure: true });
  const aged = (day: string, line: Entry | undefined, say: string): Reply => {
    const year = Number(day.slice(0, 4));
    if (!born) return { kind: 'unknown', why: `${russian ? 'Год моего рождения здесь не записан.' : 'I haven’t said what year I was born.'} ${say}`, rest: line ? [line] : [], tell: 'born', sure: true };
    const age = year - Number(born);
    if (age <= 0) return nothing();
    const turned = russian ? `В ${year} году мне исполнилось ${age} ${ru.plural(age, 'год', 'года', 'лет')}.` : `I turned ${age} in ${year}.`;
    return { kind: 'answer', say: `${turned} ${say}`, from: 'counted', lines: line ? [line] : [], rest: [], sure: true, ...(day.length === 10 ? { day } : {}) };
  };
  const start = find({ life, open, who, namesThem, question: about, asked: { kind: 'since', about, unit: null }, whole: true });
  if (start && !start.least && start.day.length >= 4 && !hide?.({ day: start.day, kind: 'my note', text: '' })) {
    const { line } = start;
    return aged(line?.kind === 'trip' ? line.day : start.day, line, line ? phrase(line, russian) : russian ? `Это было ${start.day.length === 10 ? full(start.day, true) : `в ${ru.IN_MONTHS[Number(start.day.slice(5, 7)) - 1]} ${start.day.slice(0, 4)} года`}.` : `It was ${start.day.length === 10 ? 'on' : 'in'} ${full(start.day, false)}.`);
  }
  if (who !== null && MET.test(about)) {
    const first = life.people.find(({ name }) => name === who)?.first ?? '';
    const short = firstOf(who);
    const since = first.length === 10 ? (russian ? ` Первое сообщение: ${full(first, true)}.` : ` Our first message here is from ${full(first, false)}.`) : '';
    return { ...nothing(russian ? `О знакомстве здесь ничего не записано.${since}` : `Nothing here says when I met ${short}.${since}`), settled: true } as Reply;
  }
  // a line of mine with every word of it, and no other
  const stems = [...new Set(words(about))].filter((stem) => !LITTLE.has(stem));
  const reply = await searched();
  if (reply.kind !== 'answer') return reply.kind === 'unknown' ? nothing(undefined, reply.rest) : reply;
  const [line] = reply.lines;
  const text = line ? line.text : reply.say;
  const said = new Set(words(text));
  const names_ = [...text.matchAll(/(?<!\p{L})\p{Lu}\p{L}+/gu)].map(([word]) => word);
  const year = line?.day.slice(0, 4) ?? /(?<!\d)(?:19|20)\d\d(?!\d)/u.exec(reply.say)?.[0];
  const fits = stems.length > 0 && !!year && stems.every((stem) => said.has(stem) || names_.some((word) => sameName(word, stem)));
  return fits ? aged(line?.day ?? (year as string), line, reply.say) : nothing(undefined, [...reply.lines, ...reply.rest]);
}

/** "How long have we been together?" with no name: the one I moved in with, or married. */
function oursWith({ about }: Asked, life: LeadLife, open: (entry: Entry) => boolean): string | null {
  if (!/(?<!\p{L})(?:we|us|мы|нас|нами)(?!\p{L})/u.test(about) || !/(?<!\p{L})(?:together|married|вместе|женаты|в браке)(?!\p{L})/u.test(about)) return null;
  const said = life.found.filter((entry) => wrote(entry) && entry.day <= life.today && (MOVED_IN.test(entry.text) || MARRIED.test(entry.text) || TOGETHER.test(entry.text)) && open(entry) && !life.over?.(entry.day, entry.text));
  const all = new Set(said.flatMap(({ text }) => life.people.filter(({ name, group }) => !group && new RegExp(`(?<!\\p{L})${firstOf(name).replace(/[^\p{L} -]/gu, '')}(?!\\p{L})`, 'u').test(text)).map(({ name }) => name)));
  return all.size === 1 ? [...all][0] : null;
}

const CAPITALS = new WeakMap<Entry, string[]>();
/** The words of a line that begin with a capital letter, read once for each line: every count of days looks for a name in all of mine. */
function capitals(entry: Entry): string[] {
  let its = CAPITALS.get(entry);
  if (!its) CAPITALS.set(entry, (its = entry.text.match(/(?<!\p{L})\p{Lu}\p{L}+/gu) ?? []));
  return its;
}

type Look = { asked: Asked; life: LeadLife; open: (entry: Entry) => boolean; who: string | null; namesThem: (text: string) => boolean; question: string; /** only a line that says it began, or has every word of it */ whole?: true };

function find({ asked, life, open, who, namesThem, question, whole }: Look): Start | null {
  const { about, kind } = asked;
  // whether a line may be told is asked last, and only of the few that say it
  const every = lines(life, () => true);
  const mine = { filter: (says: (entry: Entry) => boolean): Entry[] => every.filter((entry) => says(entry) && open(entry)) };
  // "Omar bought a boat" and "dreamed I bought a boat" are no beginning of mine
  const theirsIs = ({ kind: of, text }: Entry): boolean => of !== 'chat' && (neverGot(text) || begunByAnother(question, text, (first) => life.people.some(({ name, group }) => !group && sameName(firstOf(name), first))));
  const line = (one: Entry | undefined, more: Partial<Start> = {}): Start | null => (one ? { day: one.day, line: one, ...more } : null);
  const moved = moves(life).filter(({ day, lines: all }) => all.every((entry) => open(entry)) && day.length >= 7);
  const newestMove = moved[0] ? { day: moved[0].day, line: moved[0].lines.find(({ day }) => day === moved[0].day) } : null;

  // ---------- who I live with, am with, met
  if (/(?<!\p{L})(?:last |just )?(?:talk\p{L}*|spoke\p{L}*|speak\p{L}*|saw|seen|see|heard|hear|wrote|write|written|text\p{L}*|call\p{L}*|messag\p{L}*|chat\p{L}*|говорил\p{L}*|разговарив\p{L}*|видел\p{L}*|виделись|писал\p{L}*|звонил\p{L}*|общал\p{L}*|slept|sleep|waited|walked)(?!\p{L})/u.test(about)) return null; // the last time has its own answer
  const living = /(?<!\p{L})(?:liv(?:ed?|ing)|share[ds]?|sharing|жив\p{L}*|прожил\p{L}*|жил\p{L}*)(?!\p{L})/u.test(about);
  const withThem = /(?<!\p{L})(?:together|with|вместе|со?)(?!\p{L})/u.test(about) && (who !== null || /(?<!\p{L})(?:together|вместе)(?!\p{L})/u.test(about));
  if (living && withThem) return line(first(mine.filter(({ text }) => MOVED_IN.test(text) && (who === null || namesThem(text)))));
  if (/(?<!\p{L})(?:married|женат\p{L}*|замужем|в браке)(?!\p{L})/u.test(about)) return line(first(mine.filter(({ text }) => MARRIED.test(text) && (who === null || namesThem(text)))));
  if (kind === 'state' && who !== null && (asked.round || (asked.unit !== null && asked.unit !== 'year')) && /(?<!\p{L})(?:known|знаю|знаком\p{L}*)(?!\p{L})/u.test(about)) return line(first(mine.filter(({ text }) => saysMet(text, them([who])))));
  if (kind === 'state' && withThem && !living) {
    const began = first(mine.filter(({ text }) => TOGETHER.test(text) && (who === null || namesThem(text))));
    if (began) return line(began);
    if (who === null) return null;
    const met = first(mine.filter(({ text }) => namesThem(text) && saysMet(text, them([who]))));
    const short = firstOf(who);
    return line(met, { note: ru.isCyrillic(about) ? `Столько прошло со знакомства: когда мы стали вместе, здесь не записано.` : `That is since I met ${short}: when we got together isn't written here.` });
  }

  // ---------- where I live, where I work
  if (living && kind !== 'since') {
    if (HERE.test(about.replace(/^(?:i |we |я |мы )?(?:been )?(?:lived?|living|живу|живем) /u, ''))) return kind === 'state' ? newestMove : null;
    const at = home(question, life);
    if (at || !/(?<!\p{L})(?:у меня|у нас|с нами|со мной|with (?:me|us))(?!\p{L})/u.test(about)) return at;
  }
  // a hard word in a line of mine from those weeks keeps that line back, not the job
  const work = jobs(life).flatMap((job) => { const all = job.lines.filter(open); return all.length ? [{ ...job, lines: all }] : []; });
  const title = /(?<!\p{L})(?:been|was|as|am) (?:an? )?((?:\p{L}+ )?\p{L}+)$/u.exec(`${kind === 'span' ? 'was ' : ''}${about}`)?.[1];
  // "since I quit coffee": my own line with every word of it says so, and no job I left does. I asked for it, so it may be told
  if (kind === 'since' && AT_WORK.test(about) && !working_(about)) {
    const all = [...new Set(words(about))].filter((stem) => !HELPS.has(stem) || AT_WORK.test(stem));
    const said = all.length > 1 ? life.found.filter((entry) => wrote(entry) && entry.day.length >= 7 && entry.day <= life.today).filter(({ text }) => all.every((stem) => words(text.split(': ')[0]).includes(stem)) && iDid(text)) : [];
    if (said.length) return line(said.sort((a, b) => (day1(a.day) < day1(b.day) ? 1 : -1))[0]);
  }
  // "the bookshop" is the job whose first day my own line tells: "Started at the bookshop"
  const itsWords = AT_WORK.test(about) ? [...new Set(words(about))].filter((stem) => !HELPS.has(stem) && !OF_WORK.has(stem)) : [];
  const company = work.find(({ at }) => at !== undefined && namesIt(about, at))
    ?? (itsWords.length > 0 && itsWords.length < 4 ? work.find(({ at, lines: all }) => at !== undefined && itsWords.every((stem) => all.some(({ text }) => words(text.split(/[.!?:]\s/u)[0]).includes(stem)))) : undefined)
    ?? (kind === 'span' && title ? work.find(({ lines: all }) => all.some((entry) => entry.kind === 'LinkedIn' && words(title).length > 0 && words(title).every((stem) => words(entry.text.replace(/ at .+$/u, '')).includes(stem)))) : undefined);
  const working = working_(about);
  if (company?.at) {
    // LinkedIn writes a line for each title: the newest "Left" is the one, and one from the month the newest title began is the older title's
    const again = work.some((one) => one !== company && one.at === company.at);
    const left = life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.text === `Left ${company.at}` && (again ? entry.day.slice(0, 7) > company.day.slice(0, 7) : entry.day >= company.day.slice(0, 7))).pop();
    const its = company.lines.find(({ day }) => day === company.day);
    // "Left Studio Kran" is what a question about it asks to the end of, unless it asks how long ago it began
    if (kind === 'since') return /(?<!\p{L})(?:left|leave|leaving|quit|quitting|resign\p{L}*|ушл\p{L}*|ушел|уволил\p{L}*)(?!\p{L})/u.test(about) ? line(left) : { day: company.day, line: its };
    // another title at the same place goes on from the one before, unless I had left for more than two months
    let began = company;
    for (const before of work.filter((one) => one.at === company.at && one.day < company.day)) {
      const gone = life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.text === `Left ${company.at}` && entry.day >= before.day.slice(0, 7) && entry.day <= began.day.slice(0, 7)).pop();
      if (gone && dayNumber(day1(began.day)) - dayNumber(day1(gone.day)) > 62) break;
      began = before;
    }
    return { day: began.day, line: began.lines.find(({ day }) => day === began.day) ?? its, ...(left ? { until: left.day } : { lasting: true as const }) };
  }
  if (working && kind === 'state' && /(?<!\p{L})(?:this|my|current|same|new|here|there|now|эт\p{L}+|мо\p{L}+|нынешн\p{L}+|нов\p{L}+|здесь|тут|там|сво\p{L}+)(?!\p{L})/u.test(about)) return work[0] ? { day: work[0].day, line: work[0].lines.find(({ day }) => day === work[0].day) } : null;
  if (working && kind === 'state') return null;
  if (working && kind === 'since' && /^(?:(?:i|we|я|мы|started|starting|got|began|my|the|this|a|first|last|new|current|at|мо\p{L}+|перв\p{L}+|нов\p{L}+|последн\p{L}+|начал\p{L}*|на) )*(?:job|work|working|position|role|работ\p{L}*)$/u.test(about)) {
    const one = /(?<!\p{L})(?:first|перв\p{L}*)(?!\p{L})/u.test(about) ? work[work.length - 1] : work[0];
    return one ? { day: one.day, line: one.lines.find(({ day }) => day === one.day) } : null;
  }
  if (kind === 'since' && /(?<!\p{L})(?:mov(?:e|ed|ing)|переезд\p{L}*|перееха\p{L}*|въеха\p{L}*|съеха\p{L}*)(?!\p{L})/u.test(about)) {
    if (who !== null) return line(first(mine.filter(({ text }) => MOVED_IN.test(text) && namesThem(text))));
    // "since I moved to Berlin": a move that doesn't name the town, "Moving day", may be another one
    const town = placeAsked(about);
    if (town.known.length && !town.known.some((name) => newestMove?.line?.text.toLowerCase().includes(name.toLowerCase()))) return home(about, life);
    return newestMove;
  }

  // ---------- trips
  const place = placeAsked(question);
  const only = [...new Set(words(about))].every((stem) => place.stems.has(stem) || TRIP_STEMS.includes(stem));
  if (kind === 'since' && (only || /(?<!\p{L})(?:trip|vacation|holiday|travel\p{L}*|visit\p{L}*|been|was|were|went|go|in|поездк\p{L}*|отпуск\p{L}*|ездил\p{L}*|был\p{L}*|лета\p{L}*|в)(?!\p{L})/u.test(about))) {
    const all = trips(life).filter((trip) => open(trip.entry) && open({ ...trip.entry, day: trip.end }));
    const alone = /^(?:(?:my|our|the|мо\p{L}+|наш(?![её]?л)\p{L}+) )?(?:last|latest|последн\p{L}+|прошл\p{L}+) (?:trip|vacation|holiday|поездк\p{L}*|отпуск\p{L}*)$/u.test(about);
    const there = all.filter((one) => [...one.places, one.country].some((name) => name && place.is(name)));
    const trip = alone ? all[0] : FIRST_TIME.test(about) ? there[there.length - 1] : there[0];
    // time since a trip is counted from its last day
    if (trip) return { day: trip.end, line: trip.entry };
  }

  // ---------- a pet, and anything else that began
  const pet = kind === 'state' && /(?<!\p{L})(?:cat|kitten|dog|puppy|pet|кошк\p{L}*|кот\p{L}{0,2}|собак\p{L}*|пес|щен\p{L}*)(?!\p{L})/u.test(about)
    ? pets(life, /(?<!\p{L})(?:cat|kitten|кошк\p{L}*|кот\p{L}{0,2})(?!\p{L})/u.test(about) ? 'cat' : /(?<!\p{L})pet(?!\p{L})/u.test(about) ? null : 'dog')[0] : null;
  if (pet && pet.lines.every(open) && !theirsIs(pet.lines[0])) return { day: pet.day, line: pet.lines[0] };
  if (who !== null && MET.test(about)) return line(first(mine.filter(({ text }) => saysMet(text, them([who])))));
  if (kind === 'state' && !GOES_ON.test(about)) return null; // "How long have I waited?"
  // "since I last ate sushi": the newest line that says I did, and never "Didn't eat sushi, sold out"
  const again = kind === 'since' ? LAST_DID.exec(about)?.groups : undefined;
  const doing = again ? doingAsked(again.ru ? `когда я последний раз ${again.ru}` : `when did i last ${again.en}`) : null;
  if (doing) return line(doneLines(doing, mine.filter(() => true), life.today)[0]);
  const stems = [...new Set(words(about))].filter((stem) => !HELPS.has(stem) && !(whole && GETS.test(stem)));
  if (!stems.length || stems.length > 4) return null;
  // a pet or a friend typed in Russian is in my notes in English: «у меня Пиксель»
  // the index says which lines have a word; a line without it still may have a name like it, and each name is compared once
  const having = stems.map((stem) => new Set(linesWith(life.found, [stem])));
  const alike = stems.map(() => new Map<string, boolean>());
  const has = (entry: Entry) => {
    const lacks = stems.filter((_, i) => !having[i].has(entry));
    if (lacks.length) {
      const named = capitals(entry);
      const like = (stem: string) => { const known = alike[stems.indexOf(stem)]; return named.some((word) => { let is = known.get(word); if (is === undefined) known.set(word, (is = sameName(word, stem))); return is; }); };
      if (!lacks.every(like)) return false;
      if (lacks.length === stems.length) return true;
    }
    const said = new Set(words(entry.text)); // the index counts the kind of a line, "my note", among its words
    return stems.every((stem) => said.has(stem) || capitals(entry).some((word) => sameName(word, stem)));
  };
  // "since Leo", "between Lisbon and Anna": the day we met, and no line that only has the name in it
  if (kind === 'since' && who !== null && stems.every((stem) => sameName(who, stem))) return line(first(mine.filter(({ text }) => saysMet(text, them([who])))));
  const all_ = mine.filter((entry) => has(entry) && !theirsIs(entry));
  const all = asksEnding(about) ? all_.filter(({ text }) => iDid(text)) : all_;
  const began = all.filter(({ kind: of, text }) => of !== 'calendar' && (sinceWhat(text) !== null || BEGAN.test(text)));
  // "when I got the cello" is no "First whole song on the cello": the line says that I got it, and is about little else
  const got = all_.filter(({ kind: of, text }) => of !== 'calendar' && GOT.test(text) && (text.split(/[:.!]\s/u)[0].match(/\p{L}+/gu) ?? []).filter((word) => !GOT.test(word) && words(word).some((stem) => !HELPS.has(stem)) && !stems.some((stem) => words(word).includes(stem) || sameName(word, stem))).length <= 1);
  const sure = BUYS.test(about) ? got.filter(({ text }) => !RENTED.test(text)) : got;
  if (!sure.length && got.length) return null;
  if (whole) return GETS.test(about) ? line(first(sure)) : null;
  if (began.length || (asked.until && sure.length)) return line(first([...sure, ...began]));
  // "How long since the marathon?" needs no beginning: the last line that names it, or the first one
  if (kind !== 'since') return null;
  // between two things a line stands for one of them only when no other line has its words
  if (asked.until && all.length !== 1) return null;
  const sorted = all.filter(({ text }) => !/^(?:i|we|я|мы) /u.test(about) || !NOT_DONE.test(text)).sort((a, b) => (day1(a.day) < day1(b.day) ? -1 : 1));
  return line(/(?<!\p{L})(?:first|перв\p{L}*)(?!\p{L})/u.test(about) ? sorted[0] : sorted[sorted.length - 1]);
}

const working_ = (about: string) => /(?<!\p{L})(?:work\p{L}*|job|position|role|employ\p{L}*|работ\p{L}*|проработ\p{L}*|должност\p{L}*)(?!\p{L})/u.test(about);
const GOT = /^\W*(?:(?:i|we|today|finally|just|я|мы|сегодня|наконец) )*(?:started|began|adopted|got|bought|rented|brought|joined|took up|signed up|picked up|завел\p{L}*|завёл|взял\p{L}*|купил\p{L}*|начал\p{L}*|пошл\p{L}* на)(?!\p{L})/iu;
/** What I rented I got, but that doesn't say that I bought it, or began to play it. */
const RENTED = /(?<!\p{L})rented(?!\p{L})/iu;
const BUYS = /(?<!\p{L})(?:bought|buy|buying|purchased|own|owned|started|start|began|took up|learning|playing|купил\p{L}*|покупал\p{L}*|начал\p{L}*|играю)(?!\p{L})/u;
const GETS = /(?<!\p{L})(?:got|get|getting|adopted|bought|started|began|joined|took up|signed up|picked up|brought|завел\p{L}*|взял\p{L}*|купил\p{L}*|начал\p{L}*|пошл\p{L}*|появил\p{L}*)(?!\p{L})/u;
const LAST_DID = /^(?:the last time (?:that )?(?:i|we)|(?:i|we) (?:have |had )?last) (?<en>.+)$|^(?:я |мы )?(?:в )?последний раз (?:я |мы )?(?<ru>.+)$/u;
const FIRST_TIME = /(?<!\p{L})(?:first|перв\p{L}*|впервые)(?!\p{L})/u;
/** What goes on: "i had pixel", "i been doing pottery", «у меня Pixel», «я учу испанский». */
const GOES_ON = /(?<!\p{L})(?:had|been|owned|kept|played|studied|learned|learnt|practi[cs]ed|taken|done|used|collected|painted|danced|attended|volunteered|taught|trained|blogged|у меня|у нас|с нами|занима\p{L}*|хожу|учу|учусь|играю|веду|рисую|бегаю|танцую|пою|преподаю|собираю|вожу|пишу)(?!\p{L})/u;
const HELPS = new Set(words('i we me my our had have has been be being was were am is are do doing done did going go gone get got since the a an using used own owned owning keep kept taking take playing play studying learning learn practicing doing started start began begin first last time with here at in on for it у меня нас нам есть уже я мы мой моя мое наш наша начала начал начали занимаюсь занимаемся хожу делаю учу учусь играю веду живет живут как тех пор'));
const AT_WORK = /(?<!\p{L})(?:work\p{L}*|job|left|leave|leaving|quit|quitting|resign\p{L}*|start\p{L}*|join\p{L}*|работ\p{L}*|проработ\p{L}*|ушл\p{L}*|ушел|уволил\p{L}*|устроил\p{L}*|начал\p{L}*)(?!\p{L})/u;
const OF_WORK = new Set(words('work worked working job left leave leaving quit quitting resigned joined join from to my the old работа работала работал проработала проработал ушла ушел уволилась уволился устроилась устроился из с в на'));
const BEGAN = /^\W*(?:(?:i|we|my|our|a|the|today|finally|just|я|мы|мой|моя|наш|наша|сегодня|наконец) )*(?:started|began|adopted|got|bought|brought|joined|opened|new|first|meet|took up|signed up|picked up|завел\p{L}*|взял\p{L}*|купил\p{L}*|начал\p{L}*|перв\p{L}*|пошл\p{L}* на|записал\p{L}*)(?!\p{L})/iu;

/** How long I have lived, or lived, in a town: from the homes I typed, else from where my photos say I lived. */
function home(question: string, life: LeadLife): Start | null {
  const place = placeAsked(question);
  const [typed, ...others] = (life.toldHomes ?? []).filter((one) => one.from && place.is(one.place)).sort((a, b) => (a.from < b.from ? 1 : -1));
  const russian = ru.isCyrillic(question);
  const before = (spans: [from: string, until: string][]) => (spans.length ? { note: russian ? `Раньше тоже: ${spans.map(([from, until]) => `с ${full(from, true, true)} по ${full(until, true)}`).join('; ')}.` : `And before that ${spans.map(([from, until]) => `from ${full(from, false)} to ${full(until, false)}`).join(', and ')}.` } : {});
  if (typed) return { day: typed.from.length === 4 ? `${typed.from}-01` : typed.from, ...before(others.filter(({ until }) => until && until <= typed.from).reverse().map(({ from, until }) => [from, until])), ...(typed.until ? { until: typed.until } : { lasting: true as const }) };
  const months = [...(life.homes ?? [])].sort(([a], [b]) => (a < b ? -1 : 1));
  const at = months.map(([, town], n) => (place.is(town) ? n : -1)).filter((n) => n >= 0);
  if (!at.length) return null;
  let from = at[at.length - 1];
  const until = from;
  while (from > 0 && place.is(months[from - 1][1])) from -= 1;
  // I may have lived there before too
  const earlier: [string, string][] = [];
  for (let n = 0; n < from; n++) {
    if (!place.is(months[n][1]) || (n > 0 && place.is(months[n - 1][1]))) continue;
    let last = n;
    while (place.is(months[last + 1][1])) last++;
    earlier.push([months[n][0], months[last][0]]);
  }
  return { day: months[from][0], ...before(earlier), ...(from === 0 ? { least: true as const } : {}), ...(until < months.length - 1 ? { until: months[until][0] } : { lasting: true as const }) };
}

// ---------- telling it ----------

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const SMALL_RU = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать'];
const upper = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

/** Whole months between two days, and the days over. A month alone counts from its first day. */
function apart(from: string, to: string): { months: number; days: number } {
  const [a, b] = [day1(from), day1(to)];
  let months = (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
  if (from.length === 10 && Number(b.slice(8)) < Number(a.slice(8))) months -= 1;
  return { months, days: dayNumber(b) - dayNumber(a) };
}

const SMALL_OF = ['', 'одного', 'двух', 'трёх', 'четырёх', 'пяти', 'шести', 'семи', 'восьми', 'девяти', 'десяти', 'одиннадцати'];
/** "two years and nine months", "11 years", "five weeks", "12 days"; in Russian «два года и девять месяцев», and with `of`
 * «двух лет и девяти месяцев», as after «не меньше». */
export function howLong(from: string, to: string, unit: Unit, russian: boolean, of = false): string {
  const { months, days } = apart(from, to);
  const said = (n: number, one: string, few: string, many: string, en: string, digits = false) => {
    if (russian && of) return `${digits || n > 11 ? ru.thousandsRu(n) : n === 1 && one === 'неделя' ? 'одной' : SMALL_OF[n] || String(n)} ${ru.plural(n, few, many, many)}`;
    if (russian) return `${digits || n > 11 ? ru.thousandsRu(n) : n === 1 && one === 'неделя' ? 'одна' : n === 2 && one === 'неделя' ? 'две' : SMALL_RU[n] || String(n)} ${ru.plural(n, one, few, many)}`;
    return `${digits || n > 11 ? thousands(n) : SMALL[n]} ${en}${n === 1 ? '' : 's'}`;
  };
  if (unit === 'day' || (unit === null && months === 0 && days < 14)) return said(days, 'день', 'дня', 'дней', 'day', unit === 'day');
  if (unit === 'week' || (unit === null && months === 0)) return said(Math.floor(days / 7), 'неделя', 'недели', 'недель', 'week', unit === 'week');
  if (unit === 'month') return said(months, 'месяц', 'месяца', 'месяцев', 'month', true);
  const [years, rest] = [Math.floor(months / 12), months % 12];
  const big = years > 11;
  const parts = [...(years ? [said(years, 'год', 'года', 'лет', 'year', big)] : []), ...(rest || !years ? [said(rest, 'месяц', 'месяца', 'месяцев', 'month', big)] : [])];
  return parts.join(russian ? ' и ' : ' and ');
}

/** "March 9, 2024", "June 2024"; «9 марта 2024», «июнь 2024» with its case by `ru_`. */
export function full(day: string, russian: boolean, of = false): string {
  if (day.length === 4) return day;
  const month = Number(day.slice(5, 7)) - 1;
  if (day.length === 10) return russian ? `${Number(day.slice(8))} ${ru.OF_MONTHS[month]} ${day.slice(0, 4)}` : `${MONTH_NAMES[month]} ${Number(day.slice(8))}, ${day.slice(0, 4)}`;
  return russian ? `${of ? ru.OF_MONTHS[month] : ru.MONTHS[month]} ${day.slice(0, 4)}` : `${MONTH_NAMES[month]} ${day.slice(0, 4)}`;
}

/** The day so many days, weeks, months or years after one. */
export function later(from: string, n: number, unit: Unit): string {
  if (unit === 'day' || unit === 'week' || unit === null) return addDays(from, n * (unit === 'week' ? 7 : 1));
  const months = Number(from.slice(0, 4)) * 12 + Number(from.slice(5, 7)) - 1 + n * (unit === 'year' ? 12 : 1);
  const [year, month] = [Math.floor(months / 12), (months % 12) + 1];
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(Number(from.slice(8)), last)).padStart(2, '0')}`;
}

function told(start: Start, asked: Asked, life: LeadLife, russian: boolean): Reply | null {
  const { day, line, note } = start;
  if (day.length === 4 || start.until?.length === 4) {
    // a job known only by its year: the years, and no count of months
    const [from, to] = [day.slice(0, 4), start.until?.slice(0, 4)];
    const say = to && asked.kind !== 'since' ? (russian ? `С ${from} по ${to} год, месяцы здесь не записаны.` : `From ${from} to ${to}. The months aren't here.`) : russian ? `В ${from} году, месяц здесь не записан.` : `In ${from}. The month isn't here.`;
    return { kind: 'answer', say, from: line?.kind === 'LinkedIn' ? (line.list ? 'data' : 'work') : 'counted', lines: line ? [line] : [], rest: [], sure: true };
  }
  const more = note ? ` ${note}` : '';
  const base = { kind: 'answer' as const, from: line ? (line.kind === 'LinkedIn' ? (line.list ? 'data' as const : 'work' as const) : line.kind === 'trip' ? 'trips' as const : line.kind === 'calendar' ? 'calendar' as const : 'counted' as const) : 'counted' as const, lines: line ? [line] : [], rest: [], sure: true as const };
  const opens = day.length === 10 ? { day } : { see: day };
  if (asked.round) {
    if (day.length !== 10 || asked.round < 1 || asked.round > 50000) return null;
    const on = later(day, asked.round, asked.unit);
    if (on.length !== 10 || on > '2150') return null;
    const off = dayNumber(on) - dayNumber(life.today);
    const n = russian ? `${ru.thousandsRu(asked.round)} ${asked.unit === 'year' ? ru.plural(asked.round, 'год', 'года', 'лет') : asked.unit === 'month' ? ru.plural(asked.round, 'месяц', 'месяца', 'месяцев') : asked.unit === 'week' ? ru.plural(asked.round, 'неделя', 'недели', 'недель') : ru.plural(asked.round, 'день', 'дня', 'дней')}` : `${thousands(asked.round)} ${asked.unit ?? 'day'}${asked.round === 1 ? '' : 's'}`;
    const far = Math.abs(off) > 365 ? howLong(off > 0 ? life.today : on, off > 0 ? on : life.today, null, russian) : russian ? `${ru.thousandsRu(Math.abs(off))} ${ru.plural(Math.abs(off), 'день', 'дня', 'дней')}` : `${thousands(Math.abs(off))} day${Math.abs(off) === 1 ? '' : 's'}`;
    const say = russian
      ? `${off === 0 ? `Это сегодня, ${full(on, true)}` : off > 0 ? `Это будет ${full(on, true)}, через ${far}` : `Это было ${full(on, true)}, ${far} назад`}: ${n} с ${full(day, true)}.`
      : `${off === 0 ? `It is today, ${full(on, false)}` : off > 0 ? `It will be ${full(on, false)}, in ${far}` : `It was ${full(on, false)}, ${far} ago`}: ${n} since ${full(day, false)}.`;
    return { ...base, say: `${say}${more}`, ...opens, ...(off > 0 ? { plan: on } : {}) };
  }
  if (start.until && asked.kind !== 'since') {
    const until = start.until;
    // LinkedIn's months are whole: from December 2020 to May 2024 is three years and six months
    const end = until.length === 7 ? later(`${until}-01`, 1, 'month') : addDays(until, 1);
    const long = howLong(day.length === 7 ? `${day}-01` : day, end, asked.unit, russian);
    const say = russian ? `${upper(long)}, с ${full(day, true, true)} по ${until.length === 7 ? `${ru.MONTHS[Number(until.slice(5, 7)) - 1]} ${until.slice(0, 4)}` : full(until, true)}.` : `${upper(long)}, from ${full(day, false)} to ${full(until, false)}.`;
    return { ...base, say: `${say}${more}`, ...opens };
  }
  if (day.length === 7 && (asked.unit === 'day' || asked.unit === 'week')) return told(start, { ...asked, unit: 'month' }, life, russian);
  const long = howLong(day, life.today, asked.unit, russian);
  if (asked.on) return { ...base, say: russian ? `${day.length === 10 ? full(day, true) : upper(`в ${ru.IN_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)} года`)}, ${long} назад.${more}` : `${day.length === 10 ? 'On' : 'In'} ${full(day, false)}, ${long} ago.${more}`, ...opens };
  if (asked.ago) return { ...base, say: russian ? `${upper(long)} назад, ${day.length === 10 ? full(day, true) : `в ${ru.IN_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)} года`}.${more}` : `${upper(long)} ago, ${day.length === 10 ? 'on' : 'in'} ${full(day, false)}.${more}`, ...opens };
  const far = asked.far ? (russian ? 'Пока ' : ' so far') : '';
  if (start.least) return { ...base, say: russian ? `${upper(`${far}не меньше`)} ${howLong(day, life.today, asked.unit, true, true)}. Мои данные начинаются с ${full(day, true, true)}.` : `At least ${long}${far}: my data begins in ${full(day, false)}.`, ...opens };
  return { ...base, say: `${russian ? upper(`${far}${long}`) : `${upper(long)}${far}`}, ${russian ? `с ${full(day, true, true)}` : `since ${full(day, false)}`}.${more}`, ...opens };
}
