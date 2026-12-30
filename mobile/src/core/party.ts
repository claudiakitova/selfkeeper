// Somebody's birthday, as it was: "How was Mom's birthday last year?", "What did I do for Grandpa's birthday?", "What did I
// write to Anna for her last birthday?", "Who came to my birthday?", and "How will Grandpa's birthday go?", which is told by
// the last one something is written about. A year nothing is written about says so, and then the last year that has something.
// In English and Russian.
//
// Whose birthday it is and on which day come from what Ask knows already (answers.ts: birthdayOf). When nothing here is about
// it, the question goes on to the other answers, which tell the day itself (theday.ts).
//
// Phone-only.

import { askedAgain, askedOf, onDay, quote, tellable, tidy } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { greeted, maybeBirthday } from './birthdays.ts';
import { saidDates } from './coming.ts';
import { addDays, dayNumber } from './dates.ts';
import { kinOf, kinWords } from './kin.ts';
import type { LeadLife, Reply } from './lead.ts';
import type { Person } from './life.ts';
import { firstOf, wordOf } from './names.ts';
import { calledNames } from './people.ts';
import { mentions } from './person.ts';
import type { Pair } from './twin.ts';
import * as ru from './words.ts';

const BIRTHDAY = /\b(?:birthdays?|bdays?|b-days?)\b|(?<!\p{L})д(?:ень|ня|ню|нем|не) рожд\p{L}*|(?<!\p{L})др(?!\p{L})|(?<!\p{L})именин\p{L}*/u;
const START = '^(?:(?:and|so|but) )?';
const re = (text: string) => new RegExp(`${START}(?:${text})`, 'u');
/** What I gave, what I wrote, and how it was: asked by me about what I did, not when it is or what to give next time. */
const GAVE = re("what (?:present |gift )?(?:did (?:i|we) (?:give|get|buy|bring|send|make)|(?:present|gift) did)\\b|which (?:present|gift)|что (?:я |мы )?(?:подарил|дарил|купил)\\p{L}*|какой подарок (?:я|мы)");
const A_GIFT = /\b(?:gifts?|presents?|gave|giving|bought|wrapped|wrapping)\b|(?<!\p{L})(?:подар\p{L}*|дарю|дарил\p{L}*|купил\p{L}*)/iu;
const WROTE = re("(?:what|how) did (?:i|we) (?:write|say|text|send|message|wish|tell|congratulate)\\b|did (?:i|we) (?:(?:even|ever|really) )?(?:write|text|message|congratulate|wish|forget|remember|miss|say)\\b|что (?:я |мы )?(?:написа|писа|сказа|пожела)\\p{L}*|как (?:я |мы )?поздрав\\p{L}*|(?:я |мы )?(?:поздрав|написа)\\p{L}* (?:ли )?(?:я )?|(?:я )?забыл\\p{L}* (?:ли )?");
/** "What should I write to Grandpa for his birthday?": my own last greeting is the best start. */
const TO_WRITE = re("(?:what|how) (?:do|should|can|could|shall) (?:i|we) (?:write|say|text|wish|congratulate)\\b|что (?:мне )?(?:написать|пожелать|сказать)|как (?:мне )?поздравить");
/** "What did I do on Mom's birthday?", or on my own, asks for the day itself (theday.ts), and "for her birthday" for what
 * was about it. */
const THE_DAY = /\b(?:do|happened)\b.* on (?:my (?:(?:own|last|\d+(?:st|nd|rd|th)) )*|(?:\p{L}+ )?\p{L}+(?:'s|s) (?:last )?)(?:birthday|b-?day)/u;
const YES_NO = re("did (?:i|we)\\b|(?:я |мы )?(?:поздрав|написа)\\p{L}* |(?:я )?забыл");
const FORGOT = /\b(?:forget|miss)\b|забыл/u;
const WENT = re("how (?:was|were|did)\\b|what (?:was|happened)\\b|what did (?:i|we) (?:do|plan|organi[sz]e|arrange|celebrate|have planned)\\b|how did (?:i|we) (?:celebrate|spend|mark)\\b|did (?:i|we) (?:celebrate|do|have|make|bake)\\b|(?:как|что) (?:мы |я )?(?:был|прош[её]?л|прошел|отмеча|отмет|праздновал|отпраздн|делал|сделал|случил|провел|провёл)\\p{L}*");
/** Who was there, which my calendar and a wish don't say. */
const WHO_CAME = re("who (?:all )?(?:came|comes|was|were|attended|showed up|turned up|joined|celebrated|has been|had been|(?:will|would|is going to|is) (?:come|coming|be|join|attend))\\b|who(?:m)? (?:did|have|were) (?:i|we) (?:celebrate|celebrated|celebrating|spend|spent|with|have over)\\b|(?:а )?(?:с кем (?:я |мы )?(?:праздн|отмеч|отмет|отпраздн|провел|провёл|был)\\p{L}*|кто (?:(?:у меня|ко мне|к нам|там|еще|ещё|приш[её]л|приходил\\p{L}*) )*(?:был|приш|приход|прид|приех|приезж|собрал|праздн|отмеч|будет)\\p{L}*)");
const WILL_BE = /\b(?:will|would|is going to|coming)\b|(?<!\p{L})(?:будет|прид[её]т|придут|приедет|приедут)(?!\p{L})/u;
/** A name says who came when it stands in company, and not when a contact is called like a word of the line. */
const BESIDE_ME = /(?<!\p{L})(?:and|with|came|brought|gave|sang|cooked|baked|called|here|и|со?|приш\p{L}+|прин[её]с\p{L}*|подарил\p{L}*|был[аи]?)(?!\p{L})/iu;
/** What a line of mine about it says of who was there. */
const THERE = /\b(?:came|family|friends|every(?:one|body)|guests?|generations|people|of us|together|joined|visited|with|(?:we|us) (?:both|all|two|three|four|five|six))\b|(?<!\p{L})(?:приш\p{L}+|приех\p{L}+|собрал\p{L}+|семь\p{L}{1,2}|друз\p{L}+|гост\p{L}+|вместе|вс[её]й|втро[её]м|вчетвером|вдво[её]м)(?!\p{L})/iu;
const PARTY = /\b(?:turned|party|cake|candles?|celebrat\w*|jubilee|\d{1,3}(?:st|nd|rd|th))\b|(?<!\p{L})(?:исполнил\p{L}*|юбилей\p{L}*|торт\p{L}*|празднова\p{L}*|отмеча\p{L}*|свечи)/iu;

/** My own lines with a day of their own (again.ts), and my calendar. */
const TOLD = new Map([['diary', 4], ['Facebook post', 4], ['Instagram post', 4], ['X post', 4], ['Instagram story', 3], ['my line', 3], ['my note', 2], ['Keep note', 2], ['calendar', 0]]);
const telling = ({ kind, text }: Entry) => (TOLD.get(kind) ?? (/ post$/u.test(kind) ? 4 : 0)) + Math.min(text.split(/\s+/).length, 14) / 14;

type Year = { year: string; day: string; lines: Entry[]; sent: Pair[] };

/** How somebody is called in my lines, as `mentions` asks for it. */
function calledAs(name: string, life: LeadLife) {
  const person = life.people.find((one) => one.name === name);
  const kin = name === 'me' ? null : kinOf(wordOf(name));
  const known = { name, group: false };
  return { ...known, also: [...calledNames(life.mine, person ?? known, life.people as unknown as readonly Person[]), ...(kin ? kinWords(kin) : [])] };
}
/** A present in one sentence: given, ordered or baked for the day, and not what somebody else gave. */
const FOR_THE_DAY = /\b(?:ordered|bought|got|made|baked|knitted|cake)\b|(?<!\p{L})(?:заказал|купил|испекл?|связал|торт)\p{L}*/iu;
const NOT_MINE = /\b(?:gave|got|bought|sent) (?:me|us)\b|(?<!\p{L})(?:мне|нам) (?:\p{L}+ )?(?:подар|вручил)|(?:подарил|вручил)\p{L}* (?:мне|нам)(?!\p{L})|(?<!\p{L})(?:мама|папа|бабушка|муж|он|она|они) (?:\p{L}+ )?(?:подарил|купил)\p{L}*|\b(?:he|she|they|mom|dad|grandma|grandpa) (?:gave|bought|got)\b/iu;
/** "Looked for a present for Mom" says what it was no more than a wish does. */
const ONLY_LOOKED = /\b(?:look(?:ed|ing) for|search(?:ed|ing) for|for (?:a|the) (?:gift|present)|think(?:ing)? (?:of|about))\b|(?<!\p{L})(?:искал|ищу|выбира|думаю|придум)\p{L}*/iu;
function presentIn(entry: Entry, who: ReturnType<typeof calledAs>): string | null {
  const parts = entry.text.split(/(?<=[.!?…;])\s+|\n+/u);
  return parts.find((part) => {
    if (NOT_MINE.test(part)) return false;
    const day = BIRTHDAY.test(part.toLowerCase());
    return ((A_GIFT.test(part) && (day || mentions([{ day: entry.day, kind: 'my note', text: part } as Entry], who).length > 0)) || (day && FOR_THE_DAY.test(part)));
  }) ?? null;
}

/** Each year something is written about it, or to them on that day, the newest first. */
function yearsOf(name: string, date: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null): Year[] {
  const out = new Map<string, Year>();
  const of = (day: string): Year | null => {
    // a party on Saturday is still that birthday; one on December 30 can be told in January
    for (const year of [0, -1, 1].map((n) => String(Number(day.slice(0, 4)) + n))) {
      const on = `${year}-${date}`;
      if (Math.abs(dayNumber(day) - dayNumber(on)) > 10 || on > life.today) continue;
      if (!out.has(year)) out.set(year, { year, day: on, lines: [], sent: [] });
      return out.get(year) ?? null;
    }
    return null;
  };
  const near = life.found.filter((entry) => (TOLD.has(entry.kind) || / post$/u.test(entry.kind)) && entry.day.length === 10 && entry.day <= life.today && of(entry.day) !== null && !hide?.(entry) && tellable(life, entry.text));
  const naming = name === 'me' ? new Set<Entry>() : new Set(mentions(near.map((entry) => (entry.kind === 'calendar' ? { ...entry, kind: 'my note' } : entry)), calledAs(name, life)).map((entry) => near.find((one) => one.day === entry.day && one.text === entry.text) ?? entry));
  for (const entry of near) {
    const year = of(entry.day);
    if (!year) continue;
    const off = Math.abs(dayNumber(entry.day) - dayNumber(year.day));
    const festive = maybeBirthday(entry.text) || PARTY.test(entry.text) || (naming.has(entry) && A_GIFT.test(entry.text));
    if (name === 'me' ? off === 0 && entry.kind !== 'calendar' : naming.has(entry) ? off <= 1 || festive : off === 0 && festive) year.lines.push(entry);
  }
  if (name !== 'me') {
    for (const pair of life.toThem?.() ?? []) {
      if (pair.person !== name || pair.day.length !== 10 || pair.day > life.today || hide?.({ day: pair.day, kind: 'chat', text: pair.said })) continue;
      const year = of(pair.day);
      const off = year ? dayNumber(pair.day) - dayNumber(year.day) : 99;
      if (year && (off === 0 || (Math.abs(off) <= 5 && greeted(pair.said)))) year.sent.push(pair);
    }
  }
  return [...out.values()].filter(({ lines, sent }) => lines.length || sent.length).sort((a, b) => (a.year < b.year ? 1 : -1));
}

const lineOf = (pair: Pair, to: string): Entry => ({ day: pair.day, kind: 'chat', text: `Me to ${to}: “${pair.said}”` });

export function aboutBirthday(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const q = tidy(question);
  if (!BIRTHDAY.test(q)) return null;
  const next = askedAgain(question)?.next ?? false;
  const kind = WHO_CAME.test(q) ? 'who' : next ? 'next' : GAVE.test(q) ? 'gave' : WROTE.test(q) ? 'wrote' : TO_WRITE.test(q) ? 'to write' : WENT.test(q) && !THE_DAY.test(q) ? 'went' : null;
  if (!kind) return null;
  const russian = ru.isCyrillic(question);
  const name = named() ?? (/\bmy (?:own |last |next |\d+(?:st|nd|rd|th) )*(?:birthday|b-?day)|(?<!\p{L})(?:мой|моего|моем|свой|своем) (?:\p{L}+ )?(?:день|дня|дне|др)|(?<!\p{L})(?:ко мне|у меня) на (?:день рождени|др(?!\p{L}))/u.test(q) ? 'me' : null);
  if (!name) return null;
  const date = life.birthday?.(name) ?? null;
  const short = name === 'me' ? '' : firstOf(name);
  const whose = name === 'me' ? 'My' : `${short}'s`;
  if (!date) {
    if (name === 'me') return kind !== 'who' ? null : { kind: 'unknown', why: russian ? 'Моего дня рождения нет в моих данных.' : "My own birthday isn't in my data.", rest: [], sure: true, birthdayOf: 'me' };
    return { kind: 'unknown', why: russian ? ru.noBirthday(short) : `${whose} birthday isn't in my data.`, rest: [], sure: true };
  }
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const { times } = timesIn(question, life.today);
  if (times.length > 1) return null;
  const year = times[0] ? times[0][0].match(/\b(?:19|20)\d\d\b/u)?.[0] ?? null : null;
  if (times.length && !year) return null; // "What did I do in May for ..." has its month's own answer
  const gone = marks.gone.has(name);
  const thisYear = `${life.today.slice(0, 4)}-${date}`;
  const last = thisYear <= life.today ? thisYear : `${Number(life.today.slice(0, 4)) - 1}-${date}`;
  const lastAsked = /\b(?:last|latest|previous)\b(?! year)|(?<!\p{L})(?:прошл|последн)\p{L}* (?!год)/u.test(q);
  const all = yearsOf(name, date, askedOf(life, [name]), hide);
  const best = ({ lines }: Year) => [...lines].sort((a, b) => telling(b) - telling(a) || (a.day < b.day ? -1 : 1));
  const ofIt = all.filter(({ lines }) => lines.some((entry) => entry.kind !== 'calendar'));
  const sentOf = ({ sent }: Year) => sent.find(({ said }) => greeted(said)) ?? sent[0];
  const on = (day: string) => { const said = onDay(day, russian); return `${said.slice(0, 1).toUpperCase()}${said.slice(1)}`; };
  const wrote = (entry: Entry, lead = on(entry.day)) => (russian ? `${lead}, мои слова: ${quote(entry.text, true, 25)}` : `${lead} I wrote: ${quote(entry.text, false, 25)}`);
  const sentTo = (pair: Pair, lead = on(pair.day)) => (russian ? `${lead}, моё сообщение (${ru.personRu(short)}): ${quote(pair.said, true, 25)}` : `${lead} I wrote to ${short}: ${quote(pair.said, false, 25)}`);
  const unlessSaid = (lines: Entry[], said: Entry | undefined) => lines.filter((entry) => entry !== said).slice(0, 3);
  const about = russian ? (name === 'me' ? 'моём дне рождения' : ru.declines(short) ? `дне рождения ${ru.personRu(short, 1)}` : `дне рождения (${short})`) : `${name === 'me' ? 'my' : whose} birthday`;

  if (kind === 'next') {
    if (gone) return null;
    const [coming] = (life.coming?.(life.today, addDays(life.today, 366)) ?? []).filter((one) => one.kind === 'birthday' && (name === 'me' ? one.who === 'me' : one.person === name));
    if (!coming?.day) return null;
    const when_ = saidDates([coming], russian, { most: 1, next: true, more: false });
    const [had] = ofIt;
    const said = had && best(had).find((entry) => entry.kind !== 'calendar');
    const greeting = !said ? all.map(sentOf).find((pair) => pair && greeted(pair.said)) : undefined;
    const before = said
      ? wrote(said, had.day === last ? (russian ? `В прошлый раз, ${onDay(said.day, true)}` : `Last time, ${onDay(said.day, false)},`) : undefined)
      : greeting ? sentTo(greeting) : russian ? 'О прошлых днях рождения здесь ничего не написано.' : 'Nothing is written here about the ones before.';
    return { kind: 'answer', say: `${when_} ${before}`, from: said || greeting ? 'mine' : 'data', lines: said ? unlessSaid(best(had), said) : [], rest: [], sure: true, apart: true, plan: coming.day, ...(said ? { day: said.day } : greeting ? { day: greeting.day } : {}) };
  }

  const asked = year ? `${year}-${date}` : last;
  if (year && asked > life.today) return null;

  if (kind === 'who') {
    const others = life.people.filter((one) => !one.group && one.name !== name && !marks.gone.has(one.name)).map((one) => wordOf(one.name));
    const names = (text: string) => { const said = new Set(text.match(/[\p{L}'-]+/gu) ?? []); return others.some((one) => said.has(one) || said.has(`${one}'s`)); };
    const some = WILL_BE.test(q) ? [] : ofIt.filter((one) => !year || one.year === year);
    // who came has to stand in the words that are quoted, and not somewhere further on in a long note
    const shown = (text: string) => text.split(/\s+/u).slice(0, 25).join(' ');
    // "Vera's birthday", written on mine
    const another = (text: string) => name === 'me' && /(?<!\p{L})\p{Lu}\p{L}+['’]s (?:birthday|b-?day)(?!\p{L})/u.test(text) && !/(?<!\p{L})(?:i|my|me|we|our)(?!\p{L})/iu.test(text);
    const says = some.flatMap(best).filter((entry) => entry.kind !== 'calendar' && !greeted(entry.text) && !another(entry.text) && (THERE.test(shown(entry.text)) || (names(shown(entry.text)) && BESIDE_ME.test(shown(entry.text)))));
    const inYear = year ? (russian ? ` в ${year} году` : ` in ${year}`) : '';
    if (!says[0]) return { kind: 'unknown', why: russian ? `Кто ${WILL_BE.test(q) ? 'будет' : 'был'} на ${about}${inYear}, здесь не сказано.` : `Nothing here says who ${WILL_BE.test(q) ? 'will come' : 'came'} to ${about}${inYear}.`, rest: some.flatMap(best).slice(0, 3), sure: true };
    return { kind: 'answer', say: wrote(says[0]), from: says[0].kind === 'diary' ? 'diary' : says[0].kind.endsWith('note') ? 'note' : 'mine', lines: unlessSaid(says, says[0]), rest: [], sure: true, day: says[0].day };
  }

  if (kind === 'to write') {
    const had = all.map((one) => ({ pair: one.sent.find(({ said }) => greeted(said)), post: best(one).find((entry) => greeted(entry.text)) })).find((one) => one.pair ?? one.post);
    if (!had || gone) return null;
    const day = (had.pair ?? had.post)?.day as string;
    const lead = russian ? `В прошлый раз, ${onDay(day, true)}` : `Last time, ${onDay(day, false)},`;
    return { kind: 'answer', say: had.pair ? sentTo(had.pair, lead) : wrote(had.post as Entry, lead), from: had.pair ? 'chats' : 'mine', lines: [], rest: [], sure: true, day };
  }

  if (kind === 'gave') {
    const gifts = all.filter((one) => !year || one.year === year).flatMap((one) => [...one.lines.filter(({ text }) => A_GIFT.test(text)), ...one.sent.filter(({ said }) => A_GIFT.test(said)).map((pair) => lineOf(pair, short))]);
    // of a long day only the sentence that has the present is told, and a day with somebody else's present is no answer
    const who = calledAs(name, life);
    const given = name === 'me' ? [] : all.filter((one) => !year || one.year === year).flatMap(({ lines }) => lines).flatMap((entry) => { const part = presentIn(entry, who); return part ? [{ entry, part }] : []; })
      .sort((a, b) => Number(ONLY_LOOKED.test(a.part)) - Number(ONLY_LOOKED.test(b.part)));
    if (given[0]) return { kind: 'answer', say: wrote({ ...given[0].entry, text: given[0].part }), from: 'mine', lines: given.slice(0, 4).map(({ entry }) => entry), rest: [], sure: true, day: given[0].entry.day };
    if (name !== 'me') for (let i = gifts.length - 1; i >= 0; i--) if (gifts[i].kind !== 'chat' && gifts[i].text.length > 160) gifts.splice(i, 1);
    if (gifts[0]) return { kind: 'answer', say: gifts[0].kind === 'chat' ? `${on(gifts[0].day)}: ${gifts[0].text}` : wrote(gifts[0]), from: gifts[0].kind === 'chat' ? 'chats' : 'mine', lines: gifts.slice(1, 4), rest: [], sure: true, day: gifts[0].day };
    if (name === 'me') return null;
    const inYear = year ? (russian ? ` в ${year} году` : ` in ${year}`) : '';
    return { kind: 'unknown', why: russian ? `О подарке на день рождения (${ru.personRu(short)})${inYear} здесь ничего не написано.` : `Nothing here says what I gave ${short} for a birthday${inYear}.`, rest: [], sure: true };
  }

  if (kind === 'wrote') {
    if (name === 'me') return null;
    const that = all.find(({ day }) => day === asked);
    const pair = that && sentOf(that);
    // a post on their wall is written to them too
    const post = that && best(that).find((entry) => greeted(entry.text));
    const yes = YES_NO.test(q) ? (FORGOT.test(q) ? (russian ? 'Нет. ' : 'No. ') : russian ? 'Да. ' : 'Yes. ') : '';
    if (pair && (greeted(pair.said) || !post)) return { kind: 'answer', say: `${yes && greeted(pair.said) ? yes : ''}${sentTo(pair)}`, from: 'chats', lines: that.sent.filter((one) => one !== pair).slice(0, 3).map((one) => lineOf(one, short)), rest: [], sure: true, day: pair.day };
    if (post) return { kind: 'answer', say: `${yes}${wrote(post)}`, from: 'mine', lines: [], rest: [], sure: true, day: post.day };
    const none = russian ? `Моих сообщений (${ru.personRu(short)}) за ${ru.date(whenOf(asked))} здесь нет.` : `Nothing I wrote to ${short} ${onDay(asked, false)} is here.`;
    // the last year that has a greeting
    const older = all.filter(({ day }) => day !== asked).map((one) => ({ pair: one.sent.find(({ said }) => greeted(said)), post: best(one).find((entry) => greeted(entry.text)) })).find((one) => one.pair ?? one.post);
    const then = older?.pair ? sentTo(older.pair) : older?.post ? wrote(older.post) : '';
    if (!then) return { kind: 'unknown', why: none, rest: [], sure: true };
    return { kind: 'answer', say: `${none} ${then}`, from: older?.pair ? 'chats' : 'mine', lines: [], rest: [], sure: true, otherTime: true, day: (older?.pair ?? older?.post)?.day };
  }

  const that = year || lastAsked ? ofIt.find(({ day }) => day === asked) : ofIt[0];
  if (that) {
    const [said] = best(that);
    const others = unlessSaid(best(that), said);
    return { kind: 'answer', say: wrote(said), from: said.kind === 'diary' ? 'diary' : said.kind.endsWith('note') ? 'note' : 'mine', lines: others, rest: [], sure: true, day: said.day };
  }
  if (!ofIt.length && !(year && all.some(({ day, sent }) => day === asked && sent.length))) return null;
  if (!year && !lastAsked) return null;
  // nothing is written about that one: what I wrote to them that day, then the last one with something
  const sent = all.find(({ day }) => day === asked);
  const pair = sent && sentOf(sent);
  const none = russian ? `О ${about} в ${asked.slice(0, 4)} году здесь ничего не написано.` : `Nothing here is written about ${about} in ${asked.slice(0, 4)}.`;
  const [had] = ofIt;
  const said = had && best(had)[0];
  const then = pair ? sentTo(pair) : said ? wrote(said) : '';
  return { kind: 'answer', say: `${none} ${then}`, from: pair ? 'chats' : 'mine', lines: pair && said ? [said] : had ? unlessSaid(best(had), said) : [], rest: [], sure: true, otherTime: true, day: pair?.day ?? said?.day };
}
const whenOf = (day: string) => onDay(day, false).replace(/^on /u, '');
