// What is ahead, in any order and any words: "anything on friday", «а 6 февраля что», «что стоит на январь» are "What do I have on ...?".
// "When does Mami get here?", «когда мама к нам собирается» are answered by the day in my calendar and by what they wrote last about coming,
// and never by an old line. A flight asked for ("when do i fly to san antonio") is the next one written down, and not the trips I took there.
//
// In English and Russian. Phone-only.

import { careHidden, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { addDays, count, dayNumber, MONTH_NAMES } from './dates.ts';
import { daysSaid } from './dayssaid.ts';
import { longDate } from './day.ts';
import { ahead } from './future.ts';
import { toldIn } from './kinlines.ts';
import { clip, phrase, type LeadLife, type Reply } from './lead.ts';
import { namesThem, saidOf, whosIn, type Who } from './relatives.ts';
import { sameName } from './again.ts';
import { lostBy } from './over.ts';
import { onlyToThem, whenTheyMove } from './newestword.ts';
import { plainly, type Over } from './whowhat.ts';
import * as ru from './words.ts';

type Found = { ask: string; over?: Over } | { reply: Reply; over?: Over } | null;
const low = (text: string) => text.toLowerCase().replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'");
const cap = (text: string) => text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());

// ---------- what is written down for a day, a week or a month ----------

const MONTHS_EN = MONTH_NAMES.map((name) => name.toLowerCase());
const MONTH_EN = `(?:${MONTHS_EN.map((name) => (name.length > 4 ? `${name}|${name.slice(0, 3)}` : name)).join('|')}|sept)`;
const DATE_EN = new RegExp(`(?<!\\p{L})(?:(?:on|for|in|at|by|this|over|during) )*(?:(?<month>${MONTH_EN}) (?<day>\\d{1,2})(?:st|nd|rd|th)?|(?<day2>\\d{1,2})(?:st|nd|rd|th)? (?:of )?(?<month2>${MONTH_EN})|the (?<nth>\\d{1,2})(?:st|nd|rd|th)|(?<span>(?:(?:this|next|coming) )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend|week|month)|tomorrow|tonight|the day after tomorrow|(?:the )?(?:next|coming) (?:few |couple of |\\d{1,2} )?(?:days|weeks))|(?<only>${MONTH_EN}))(?!\\p{L}|\\d)`, 'u');
const DATE_RU = new RegExp(`(?<!\\p{L})(?:(?:на|в|во|по) )?(?:(?<day>\\d{1,2})(?: ?го| ?е)? (?<month>${ru.OF_MONTHS.join('|')})|(?<nth>\\d{1,2})(?: ?го| ?е)? числ\\p{L}+|(?<nth2>\\d{1,2}) ?го|(?<span>(?:эт\\p{L}+ |следующ\\p{L}+ )?(?:понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье|выходны\\p{L}+|недел\\p{L}+)|завтра|послезавтра|ближайш\\p{L}+ (?:\\p{L}+ )?(?:дн\\p{L}+|недел\\p{L}+|месяц\\p{L}*|время))|(?<only>${[...ru.IN_MONTHS, ...ru.MONTHS].map(low).join('|')}))(?: месяц\\p{L}*)?(?!\\p{L}|\\d)`, 'u');
/** Everything else a question about plans is made of. */
const PLAIN_EN = new Set("what whats what's anything something any do does i i'm im am we we're are have got is there my our me us plans plan planned planning on happening happen going goin up for the a calendar in scheduled schedule agenda free busy work working have to time already doing d got lined".split(' '));
const PLAIN_RU = new Set('что че какие какой есть ли у меня нас мне я мы план планы дела дело дел стоит запланировано записано намечено назначено намечается в календаре календарь на по будет там расписание занята занят свободна свободен свободны заняты работаю работа работать делаю делаем делать буду будем'.split(' '));
const ASKS_PLAN = /(?<!\p{L})(?:what|whats|what's|anything|something|any|free|busy|plans?|scheduled?|work|working|что|какие|есть|планы?|дела|дел|календар\p{L}+|запланировано|свобод\p{L}+|занят\p{L}*|расписание|работаю)(?!\p{L})/u;

/** The holidays that have one day of the year, as a question names them. */
const HOLIDAYS: [RegExp, string][] = [
  [/new year'?s? eve|nye|канун нового года|31 декабря/u, '12-31'], [/new year'?s?(?: day)?|нов(?:ый|ого) год(?:а)?|1 января/u, '01-01'], [/christmas eve|xmas eve/u, '12-24'], [/christmas(?: day)?|xmas/u, '12-25'],
  [/valentine'?s?(?: day)?|14 февраля/u, '02-14'], [/halloween/u, '10-31'], [/рождеств\p{L}+/u, '01-07'], [/8 марта/u, '03-08'],
];
/** The one day still to come that a question names: "new years day", "the 12th", «7 января». Null for any other time. */
export function dayAhead(q: string, today: string): string | null {
  const holiday = HOLIDAYS.find(([is]) => new RegExp(`(?<!\\p{L})(?:${is.source})(?!\\p{L})`, 'u').test(q))?.[1];
  if (holiday) return `${today.slice(5) <= holiday ? today.slice(0, 4) : Number(today.slice(0, 4)) + 1}-${holiday}`;
  const [one, ...more] = daysSaid(q, today);
  return one && !more.length && one.day >= today ? one.day : null;
}
function planOf(q_: string, today: string, russian: boolean): string | null {
  // a holiday by its date, or it's told by what I did on it in other years
  const [is, day] = HOLIDAYS.find(([one]) => new RegExp(`(?<!\\p{L})(?:${one.source})(?!\\p{L})`, 'u').test(q_)) ?? [];
  const dated = day && (russian ? `${Number(day.slice(3))} ${ru.OF_MONTHS[Number(day.slice(0, 2)) - 1]}` : `${MONTHS_EN[Number(day.slice(0, 2)) - 1]} ${Number(day.slice(3))}`);
  const q = is && dated ? q_.replace(is, dated) : q_;
  const found = (russian ? DATE_RU : DATE_EN).exec(q);
  const at = found?.groups;
  if (!found || !at || !ASKS_PLAN.test(q)) return null;
  const rest = `${q.slice(0, found.index)} ${q.slice(found.index + found[0].length)}`.split(' ').filter(Boolean);
  if (rest.length > 9 || rest.some((word) => !(russian ? PLAIN_RU : PLAIN_EN).has(word))) return null;
  // only «в январе» or "the 12th" says no more than a date: it is asked about when "what" or "plans" stands by it
  const nth = Number(at.nth ?? at.nth2) || 0;
  if (nth > 31) return null;
  if (nth) {
    let day = `${today.slice(0, 8)}${String(nth).padStart(2, '0')}`;
    for (let i = 0; i < 3 && (day < today || !(new Date(`${day}T12:00:00Z`).getUTCDate() === nth)); i++) { const [y, m] = [Number(day.slice(0, 4)), Number(day.slice(5, 7))]; day = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-${String(nth).padStart(2, '0')}`; }
    return russian ? `Что у меня ${ru.dayLabel(day).replace(/ \d{4}.*$/u, '')}?` : `What do I have on ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${nth}?`;
  }
  if (russian) {
    if (at.day) return `Что у меня ${at.day} ${at.month}?`;
    if (at.only) { const i = Math.max(ru.IN_MONTHS.map(low).indexOf(at.only), ru.MONTHS.map(low).indexOf(at.only)); return `Что у меня в ${ru.IN_MONTHS[i]}?`; }
    return /^ближайш/u.test(at.span) ? 'Что у меня в ближайшие дни?' : /недел/u.test(at.span) ? `Что у меня на ${/следующ/u.test(at.span) ? 'следующей' : 'этой'} неделе?` : /выходн/u.test(at.span) ? 'Что у меня в выходные?' : `Что у меня ${/завтра/u.test(at.span) ? at.span : `в ${at.span}`}?`;
  }
  const month = at.month ?? at.month2;
  const full = (short: string) => cap(MONTHS_EN.find((name) => name.startsWith(short.slice(0, 3))) as string);
  if (month) return `What do I have on ${full(month)} ${at.day ?? at.day2}?`;
  if (at.only) return `What do I have in ${full(at.only)}?`;
  return /day$/u.test(at.span) && !/^the/u.test(at.span) ? `What do I have on ${at.span.replace(/\p{L}+day/u, cap)}?` : `What do I have ${/^(?:the )?(?:next|coming) .*(?:days|weeks)$/u.test(at.span) ? `in the ${at.span.replace(/^the /u, '')}` : /^(?:week|weekend|month)$/u.test(at.span) ? `this ${at.span}` : at.span}?`;
}

// ---------- when somebody comes ----------

const COMES_EN = /^(?:when (?:do|does|is|are|will|'s)|when's|what (?:day|time) (?:do|does|is|are|will)|how (?:many days|long|soon) (?:until|till|til|before)|days (?:until|till)) (?<who>.+?) (?:(?:actually|finally|gonna|going to) )*(?:gets? here|getting here|get in|gets in|coming|comes?|come|visits?|visiting|arrives?|arriving|lands?|landing|fly(?:ing)? in|flies in|be here|here)(?: (?:here|over|to (?:visit|see (?:me|us)|stay|us|me|town|chicago|\p{L}+)|back|home|next|again|for .+))*$/u;
const LEAVES_EN = /^(?:when (?:do|does|is|are|will|'s)|when's) (?<who>.+?) (?:leaves?|leaving|go(?:es|ing)? (?:back|home)|fl(?:y|ies|ying) (?:back|home|out))$/u;
const STAYS_EN = /^how long (?:is|are|will|does|do) (?<who>.+?) (?:be )?(?:stay(?:ing|s)?|here|visit(?:ing)?|in town)(?: (?:for|here|with (?:me|us)))*$/u;
const SEE_EN = /^(?:when (?:do|will|am|are) (?:i|we)|how (?:many days|long|soon) (?:until|till|til|before) (?:i|we)) (?:(?:next|get to|going to|gonna|finally|again) )*(?:see|seeing|meet|meeting)(?: up with| with)? (?<who>.+?)(?: (?:next|again))*$/u;
const COMES_RU = /(?<!\p{L})(?:приед(?:ет|ут)|приезжа(?:ет|ют)|приехать|прилет(?:ит|ят|еть)|прилета(?:ет|ют)|прибыва(?:ет|ют)|приход(?:ит|ят)|прид(?:ет|ут)|на выходны\p{L}+|в гости|к (?:нам|мне))(?!\p{L})/u;
const SEE_RU = /(?<!\p{L})(?:увижу(?:сь)?|увидим(?:ся)?|встречусь|встречаемся|встретимся)(?!\p{L})/u;
const LEAVES_RU = /(?<!\p{L})(?:уезжа(?:ет|ют)|уед(?:ет|ут)|улет(?:ит|ят)|улета(?:ет|ют))(?!\p{L})/u;
const WHEN_RU = /(?<!\p{L})(?:когда|скоро|какого числа|через сколько|сколько дней до)(?!\p{L})/u;
const GONE_BY = /(?<!\p{L})(?:приезжал\p{L}*|прилетал\p{L}*|приехал\p{L}*|прилетел\p{L}*|был\p{L}*|последн\p{L}+|прошл\p{L}+|did|was|were|last)(?!\p{L})/u;

const VISIT = /(?<!\p{L})(?:visit\p{L}*|lands?|landing|arriv\p{L}*|flies|flight|fly\p{L}*|coming|comes|here|stay\p{L}*|in town|picks? up|приез\p{L}+|прилет\p{L}*|приед\p{L}+|у нас|в гост\p{L}+|встреч\p{L}+|вокзал|аэропорт)(?!\p{L})/iu;
const HOME = /(?<!\p{L})(?:home|back|leaves|out|обратно|домой|уезжа\p{L}+|улета\p{L}+)(?!\p{L})/iu;
/** What they write before they come: "I bought my ticket. I arrive January 15", «в мае приеду». */
const I_COME = /(?<!\p{L})(?:i(?:'ll| will|'m going to|m gonna|'m gonna)? (?:arrive|land|get in|get there|be there|come|visit)(?!\p{L})(?! (?:from|home))|i(?:'m| am) (?:coming|arriving|landing|visiting)|my (?:flight|ticket|train)|(?:bought|booked|got) (?:my|the|a) (?:tickets?|flight)|приеду|прилечу|приедем|прилетим|прилетаю|приезжаю|купил\p{L}* билет\p{L}*|взял\p{L}* билет\p{L}*|буду у (?:вас|тебя))(?!\p{L})/iu;
const THEY_COME = /(?<!\p{L})(?:is coming|coming to (?:visit|see)|lands|arrives|visits|will (?:visit|come)|приедет|приезжает|прилетает|прилетит|собирается к нам)(?!\p{L})/iu;
const NOT_COMING = /(?<!\p{L})(?:can't|cannot|cant|won't|wont|not|never|if|cancel\p{L}*|не|если бы|отмен\p{L}+)(?!\p{L})/iu;

const NOT_A_VISIT = /(?<!\p{L})(?:birthday|bday|b-day|hbd|anniversary|wedding|др|день рожд\p{L}+|днюха|годовщин\p{L}+|юбилей|свадьб\p{L}+)(?!\p{L})/iu;

const dayLong = (day: string, russian: boolean) => (russian ? ru.dayLabel(day) : longDate(day));
const inDays = (day: string, today: string, russian: boolean) => { const n = dayNumber(day) - dayNumber(today); return n === 0 ? (russian ? 'сегодня' : 'today') : n === 1 ? (russian ? 'завтра' : 'tomorrow') : russian ? `через ${ru.thousandsRu(n)} ${ru.plural(n, 'день', 'дня', 'дней')}` : `in ${count(n, 'day')}`; };
export const dated = (line: Entry, today: string, russian: boolean) => (russian ? `${dayLong(line.day, true)}, ${inDays(line.day, today, true)}: «${clip(line.text, 24)}».` : `On ${dayLong(line.day, false)}, ${inDays(line.day, today, false)}: “${clip(line.text, 24)}”.`);
const fromOf = (line: Entry): 'calendar' | 'mine' | 'chats' => (line.kind === 'calendar' ? 'calendar' : line.kind === 'chat' ? 'chats' : 'mine');
const told = (say: string, lines: Entry[]): Reply => ({ kind: 'answer', sure: true, from: fromOf(lines[0]), say, lines: lines.slice(1), rest: [], ...(lines[0].day.length === 10 && lines[0].kind !== 'chat' ? { plan: lines[0].day } : {}) } as Reply);

function visit(q: string, words: string[], life: LeadLife, marks: Marks, question: string, russian: boolean): Reply | null {
  let who: Who | undefined;
  let leaves = false;
  let how = false;
  if (russian) {
    if (!WHEN_RU.test(q) && !/^сколько .*(?:пробудет|пробудут|погостит)/u.test(q)) return null;
    if (GONE_BY.test(q) || words.length > 9) return null;
    leaves = LEAVES_RU.test(q);
    how = /(?:пробуд|погост)/u.test(q);
    const see = SEE_RU.test(q);
    if (!COMES_RU.test(q) && !leaves && !see && !how) return null;
    const whos = whosIn(words, life, marks).filter(({ me }) => !me);
    if (whos.length !== 1) return null;
    [who] = whos;
  } else {
    const found = COMES_EN.exec(q) ?? SEE_EN.exec(q) ?? LEAVES_EN.exec(q) ?? STAYS_EN.exec(q);
    if (!found?.groups || /(?<!\p{L})(?:last|did)(?!\p{L})/u.test(q)) return null;
    leaves = LEAVES_EN.test(q) && !COMES_EN.test(q);
    how = STAYS_EN.test(q);
    const whos = whosIn(found.groups.who.split(' '), life, marks).filter(({ me }) => !me);
    if (whos.length !== 1 || found.groups.who.split(' ').length > 3) return null;
    [who] = whos;
  }
  if (!who || (who.of && !who.first) || (who.name && (marks.gone.has(who.name) || marks.quiet.has(who.name) || lostBy(life.mine, who.name) !== null || life.parted?.(who.name)))) return null;
  const { today } = life;
  const hide = careHidden(marks, question, today);
  // my flight to them is the day we see each other, and not the day they come
  const sees = russian ? SEE_RU.test(q) : SEE_EN.test(q);
  const lines = ahead(life).filter((line) => line.day.length === 10 && namesThem(who, line.text) && !NOT_A_VISIT.test(line.text) && !hide?.(line) && (sees || !onlyToThem(line.text, who)));
  const comes = lines.filter(({ text }) => VISIT.test(text) && !HOME.test(text));
  const goes = lines.filter(({ text }) => HOME.test(text) || LEAVES_RU.test(low(text)));
  // what they or I wrote in the last months
  const since = addDays(today, -120);
  const wrote = life.found.filter((entry) => {
    if (entry.kind !== 'chat' || entry.day.length !== 10 || entry.day < since || entry.day > today || hide?.(entry)) return false;
    const line = toldIn(entry.text);
    if (!line || line.group) return false;
    const theirs = !!who.name && line.by === who.name && I_COME.test(line.words) && !NOT_COMING.test(line.words);
    return theirs || (!!line.mine && line.by !== who.name && THEY_COME.test(line.mine) && namesThem(who, line.mine) && !NOT_COMING.test(line.mine));
  }).sort((a, b) => (a.day < b.day ? 1 : -1));
  const [came, went] = [comes[0] ?? lines.find((line) => !goes.includes(line)), goes.find(({ day }) => !comes[0] || day >= comes[0].day)];
  if (how && came && went && came !== went) { const n = dayNumber(went.day) - dayNumber(came.day); return told(russian ? `${n} ${ru.plural(n, 'день', 'дня', 'дней')}: ${ru.date(came.day)} «${clip(came.text, 24)}», ${ru.date(went.day)} «${clip(went.text, 24)}».` : `${cap(count(n, 'day'))}: ${longDate(came.day)}, “${clip(came.text, 24)}”, to ${longDate(went.day)}, “${clip(went.text, 24)}”.`, [came, went, ...wrote.slice(0, 1)]); }
  if (leaves && went) return told(dated(went, today, russian), [went, ...(came ? [came] : [])]);
  if (!leaves && !how && came) return told(`${dated(came, today, russian)}${wrote[0] ? ` ${phrase(wrote[0], russian)}` : ''}`, [came, ...(went ? [went] : [])]);
  if (wrote.length && !leaves) return told(`${russian ? 'Дня здесь пока нет.' : 'No day for it is written down here.'} ${phrase(wrote[0], russian)}`, wrote.slice(0, 3));
  if (!/(?<!\p{L})(?:visit\p{L}*|get|gets|getting|here|arrive\p{L}*|land\p{L}*|leav\p{L}+|приед\p{L}+|приез\p{L}+|прилет\p{L}*|уезж\p{L}+|уед\p{L}+|улет\p{L}*|собира\p{L}+)(?!\p{L})/u.test(q)) return null;
  const name = saidOf(who, 0, russian);
  return { kind: 'unknown', sure: true, settled: true, rest: [], plan: addDays(today, 1), why: russian ? `Такой даты впереди здесь нет: ${name}.` : `Nothing ahead here says when ${name} ${leaves ? 'leaves' : /^(?:when|what day|what time) (?:do|will|am|are) (?:i|we)/u.test(q) ? 'and I see each other' : 'comes'}.` } as Reply;
}

// ---------- a flight ----------

const FLY_EN = /^(?:when (?:do|will|am|are) (?:i|we) (?:(?:next|gonna|going to) )*(?:fly|flying|fly out)|when(?:'s| is| are) (?:my|our) (?:next )?(?:flights?|plane)|what (?:day|time) (?:do|is|does) (?:i|we|my|our) (?:fly|flight|plane))(?: (?<to>.+))?$/u;
const FLY_RU = /^(?:когда|во сколько|какого числа) (?:(?:я|мы|у меня|у нас|мой|моя|наш|следующий|ближайший) )*(?:лечу|летим|вылетаю|вылетаем|улетаю|улетаем|вылет|рейс|самолет|полет)(?: (?<to>.+))?$/u;
const IS_FLIGHT = /(?<!\p{L})(?:flight|flights|fly|flies|flying|plane|рейс|вылет\p{L}*|вылета\p{L}+|самолет|летим|лечу|полет)(?!\p{L})/iu;
/** The towns of the busiest airports, as people type them, with the letters a calendar has for them: "flight ORD-SAT". */
const AIRPORTS = new Map(`new york:JFK LGA EWR NYC;nyc:JFK LGA EWR;newark:EWR;los angeles:LAX;la:LAX;chicago:ORD MDW;dallas:DFW DAL;denver:DEN;atlanta:ATL;san francisco:SFO;sf:SFO;seattle:SEA;las vegas:LAS;vegas:LAS;orlando:MCO;miami:MIA FLL;fort lauderdale:FLL;charlotte:CLT;phoenix:PHX;houston:IAH HOU;boston:BOS;minneapolis:MSP;detroit:DTW;philadelphia:PHL;baltimore:BWI;washington:DCA IAD BWI;dc:DCA IAD BWI;san diego:SAN;tampa:TPA;portland:PDX PWM;san antonio:SAT;austin:AUS;nashville:BNA;new orleans:MSY;kansas city:MCI;st louis:STL;salt lake city:SLC;milwaukee:MKE;madison:MSN;cleveland:CLE;pittsburgh:PIT;cincinnati:CVG;columbus:CMH;indianapolis:IND;raleigh:RDU;sacramento:SMF;san jose:SJC;oakland:OAK;honolulu:HNL;hawaii:HNL OGG KOA LIH;anchorage:ANC;albuquerque:ABQ;el paso:ELP;tucson:TUS;toronto:YYZ YTZ;montreal:YUL;vancouver:YVR;calgary:YYC;mexico city:MEX CDMX;mexico:MEX CUN GDL;cancun:CUN;london:LHR LGW STN LTN LCY;paris:CDG ORY;amsterdam:AMS;frankfurt:FRA;berlin:BER;munich:MUC;madrid:MAD;barcelona:BCN;lisbon:LIS;rome:FCO CIA;milan:MXP LIN BGY;vienna:VIE;zurich:ZRH;geneva:GVA;brussels:BRU;copenhagen:CPH;stockholm:ARN;oslo:OSL;helsinki:HEL;dublin:DUB;edinburgh:EDI;manchester:MAN;athens:ATH;istanbul:IST SAW;prague:PRG;budapest:BUD;warsaw:WAW;krakow:KRK;tbilisi:TBS;yerevan:EVN;moscow:SVO DME VKO;dubai:DXB;tel aviv:TLV;doha:DOH;delhi:DEL;mumbai:BOM;bangkok:BKK DMK;singapore:SIN;hong kong:HKG;tokyo:HND NRT;osaka:KIX ITM;seoul:ICN GMP;sydney:SYD;melbourne:MEL;auckland:AKL;beijing:PEK PKX;shanghai:PVG SHA;bogota:BOG;lima:LIM;sao paulo:GRU;rio de janeiro:GIG;buenos aires:EZE AEP;стамбул:IST SAW;москву:SVO DME VKO;тбилиси:TBS;ереван:EVN;берлин:BER;париж:CDG ORY;лондон:LHR LGW STN;рим:FCO CIA;прагу:PRG;вену:VIE;дубай:DXB;новосибирск:OVB;питер:LED;санкт петербург:LED;сочи:AER`.split(';').map((one) => { const [town, codes] = one.split(':'); return [town, codes.split(' ')] as const; }));
const BACK = /(?<!\p{L})(?:back|home|return|returning|обратно|домой|назад)(?!\p{L})/iu;
function flight(q: string, life: LeadLife, marks: Marks, question: string, russian: boolean): Reply | null {
  const found = (russian ? FLY_RU : FLY_EN).exec(q);
  if (!found) return null;
  const to = (found.groups?.to ?? '').replace(/^(?:to|for|out to|в|во|на|к) /u, '').trim();
  const back = BACK.test(to);
  const hide = careHidden(marks, question, life.today);
  const all = ahead(life).filter((line) => line.day.length === 10 && !hide?.(line));
  // "mami flies home" is her flight, and not mine; "flight to mami" is mine
  const any = all.filter(({ text }) => IS_FLIGHT.test(text) || /обратно из|back from/iu.test(text));
  const flights = any.filter(({ text }) => !whosIn(low(text).split(/[^\p{L}']+/u).filter(Boolean), life, marks).some((who) => !who.me && !IS_FLIGHT.test(who.said) && !onlyToThem(text, who)));
  if (!flights.length) return any.length ? told(russian ? 'Моего перелёта в планах впереди нет.' : 'No flight of mine is written down ahead.', any.slice(0, 3)) : null;
  if (back) {
    const line = flights.find(({ text }) => BACK.test(text)) ?? flights[1];
    if (!line) return told(russian ? `Обратного перелёта в планах впереди нет. Ближайший: ${dated(flights[0], life.today, true)}` : `No flight home is written down here. The next flight: ${dated(flights[0], life.today, false).replace(/^On /u, '')}`, [flights[0]]);
    return told(dated(line, life.today, russian), [line, ...flights.filter((one) => one !== line && dayNumber(line.day) - dayNumber(one.day) < 60 && one.day <= line.day).slice(-1)]);
  }
  if (to && !/^(?:next|again|soon|снова|опять)$/u.test(to)) {
    const its = stemsOf(to);
    const codes = AIRPORTS.get(to.replace(/ (?:city|airport)$/u, '')) ?? [];
    const line = flights.find(({ text }) => { const said = new Set(stemsOf(text)); return (its.length > 0 && its.every((stem) => said.has(stem))) || codes.some((code) => new RegExp(`(?<=\\p{Lu}{3}\\s?[-–—>/→]+\\s?|to |в |^)${code}(?!\\p{L})`, 'u').test(text)); });
    if (line) return told(dated(line, life.today, russian), [line]);
    return told(russian ? `В планах впереди нет строки с такими словами: ${to}. Ближайший перелёт: ${dated(flights[0], life.today, true)}` : `None of my plans ahead names ${to.replace(/(?<!\p{L})\p{L}/gu, (letter) => letter.toUpperCase())}. The next flight here: ${dated(flights[0], life.today, false).replace(/^On /u, '')}`, flights.slice(0, 3));
  }
  return told(dated(flights[0], life.today, russian), flights.slice(0, 3));
}
/** "when do i go back to work", «когда мне на работу»: the next line ahead that has the word. */
const TO_WORK = /^(?:when (?:do|will|am|are) (?:i|we) (?:(?:next|gonna|going to|go|going|back|have|to|be|start) )*(?:work|working|at work|to work)(?: (?:next|again))?|когда (?:(?:мне|я|опять|снова|следующ\p{L}+|выхожу|иду|у меня) )*(?:на работу|работаю|смена|рабочий день))$/u;
const WORK = /(?<!\p{L})(?:work|shift|работа|работаю|смена|на работу|на смену)(?!\p{L})/iu;
function work(q: string, life: LeadLife, marks: Marks, question: string, russian: boolean): Reply | null {
  if (!TO_WORK.test(q)) return null;
  const hide = careHidden(marks, question, life.today);
  const line = ahead(life).find((one) => one.day.length === 10 && one.kind === 'calendar' && WORK.test(one.text) && !hide?.(one));
  return line ? told(dated(line, life.today, russian), [line]) : null;
}

// ---------- how many days to a birthday ----------

const TO_BIRTHDAY = /^(?:(?:сколько|через сколько)(?: (?:еще|осталось|дней|дня))* (?:до )?(?:др|дня рождения|день рождения|днюхи) (?<ru>.+)|how (?:many days|long|soon)(?: (?:is it|are left|left))? (?:until|till|til|to|before|is) (?<en>.+?)(?:'s|s)? (?:birthday|bday|b day))$/u;
function toBirthday(q: string, life: LeadLife, marks: Marks, russian: boolean): Reply | null {
  const found = TO_BIRTHDAY.exec(q)?.groups;
  const words = (found?.ru ?? (found?.en ? `${found.en}` : '')).split(' ').filter(Boolean);
  if (!words.length || words.length > 3) return null;
  const [who, ...more] = whosIn(words, life, marks);
  if (!who || who.me || more.length) return null;
  const nth = Number(/(?<!\d)(\d{1,3})(?:st|nd|rd|th|[- ]?(?:летия|летие|го))/u.exec(q)?.[1]) || null;
  const next = life.coming?.(life.today, addDays(life.today, 366)).find((one) => one.birthday && one.day && (who.name ? one.person === who.name : !!one.who && !!who.first && sameName(one.who, who.first))) ?? life.coming?.(life.today, addDays(life.today, 366)).find((one) => one.birthday && one.day && !one.person && !!one.who && namesThem(who, one.who));
  if (!next?.day || (nth && next.born && Number(next.day.slice(0, 4)) - next.born !== nth)) return null; // "grandpa's 90th" was years ago
  const left = dayNumber(next.day) - dayNumber(life.today);
  const said = russian ? saidOf(who, 1, true) : saidOf(who, 0, false);
  if (!left) return { kind: 'answer', sure: true, from: 'data', say: russian ? `День рождения ${said} сегодня.` : `${cap(said)}’s birthday is today.`, lines: [], rest: [] };
  const n = `${ru.thousandsRu(left)} ${ru.plural(left, 'день', 'дня', 'дней')}`;
  return { kind: 'answer', sure: true, from: 'data', say: russian ? `До дня рождения ${said} ${n}: ${ru.dayLabel(next.day)}.` : `${cap(count(left, 'day'))} until ${said}’s birthday, ${longDate(next.day)}.`, lines: [], rest: [], plan: next.day } as Reply;
}

/** A question about what is ahead: said the way the rest of Ask knows, or answered here. Null for anything else. */
export function aheadAsked(question: string, life: LeadLife, marks: Marks): Found {
  const russian = ru.isCyrillic(question);
  const q = plainly(question);
  const words = q.split(' ');
  if (words.length > 12) return null;
  const ask = planOf(q, life.today, russian);
  if (ask) return low(ask) === `${q}?` ? null : { ask, over: 'all' };
  // the newest word on it comes before the first line that has the words (newestword.ts)
  const moves = whenTheyMove(question, life, marks);
  if (moves) return { reply: moves, over: 'all' };
  const reply = toBirthday(q, life, marks, russian) ?? visit(q, words, life, marks, question, russian);
  if (reply) return { reply };
  const mine = flight(q, life, marks, question, russian) ?? work(q, life, marks, question, russian);
  return mine ? { reply: mine, over: mine.kind === 'answer' ? 'all' : 'weak' } : null;
}
