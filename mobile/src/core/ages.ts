// How old someone is, was or will be: "How old is Grandpa?", "How old will Mom be in 2027?", "When will Dad turn 70?", in
// English and Russian. It is counted from the year they were born, which a contact of mine has, or a line of mine like
// "Grandpa turned 90" tells, together with the day of their birthday (coming.ts). When neither does, the question goes on to
// the lines about them (known.ts). Nothing is counted on for someone who has died. Phone-only.

import { placeAsked, sameName, tellable, tidy, trips, wrote, type TripTold } from './again.ts';
import { careHidden, type Entry, type Marks } from './ask.ts';
import type { Sure } from './coming.ts';
import { addDays, joined, MONTH_NAMES, monthTitle, when } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { formsOf, saysBorn, saysDied, them } from './whose.ts';
import { casefold, theyAre } from './text.ts';
import * as ru from './words.ts';

const re = (pattern: string) => new RegExp(`^(?:(?:so|and|but|well|а|и|ну)\\s+)*${pattern}$`, 'iu');
const WHEN = '(?:\\s+(?:now|today|next|by|in|this)(?:\\s+(?:year|now|(?:19|20)\\d\\d|(?:on\\s+)?(?:his|her|their|the)?\\s*(?:next\\s+)?birthday))?)?';
const ASKED = [
  re(`how\\s+old\\s+(?<time>is|was|will|would|does)\\s+(?:my\\s+)?(?<who>\\p{L}[\\p{L}’' -]*?)(?:\\s+(?:be|turn|get))?(?:\\s+on\\s+(?:his|her|their|the)\\s+(?:next\\s+)?birthday)?${WHEN}`),
  re(`when\\s+(?<time>will|does|did|is)\\s+(?:my\\s+)?(?<who>\\p{L}[\\p{L}’' -]*?)\\s+(?:going\\s+to\\s+)?(?:turn|be|turning|get)\\s+(?<n>\\d{1,3})`),
  re(`(?<time>will|is|does)\\s+(?:my\\s+)?(?<who>\\p{L}[\\p{L}’' -]*?)\\s+(?:going\\s+to\\s+)?(?:turn|be|turning)\\s+(?<n>\\d{1,3})${WHEN}`),
  re('сколько\\s+(?:сейчас\\s+)?лет\\s+(?:(?<time>будет|исполнится|исполняется|было|исполнилось|сейчас)\\s+)?(?:мо(?:ей|ему)\\s+)?(?<who>\\p{L}[\\p{L} -]*?)(?:\\s+(?:сейчас|(?:в\\s+)?(?:19|20)\\d\\d(?:\\s+году)?|в\\s+(?:этом|следующем|прошлом)\\s+году))*'),
  re('когда\\s+(?:мо(?:ей|ему)\\s+)?(?<who>\\p{L}[\\p{L} -]*?)\\s+(?<time>исполнится|будет|исполнилось|исполняется)\\s+(?<n>\\d{1,3})(?:\\s+(?:год|года|лет))?'),
];
/** Nobody's name: me, or a thing. */
const NOBODY = /^(?:i|you|he|she|it|we|they|this|that|the|a|an|я|ты|он|она|оно|мы|вы|они|мне|тебе|ему|ей|им|вам|нам)(?![\p{L}])/iu;

/** The answer from the year they were born, or null. `named` finds the person of my chats a question names. */
export function theirAge(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const said = question.trim().replace(/[\s?!.…]+$/u, '').replace(/’/gu, "'").replace(/,(?= когда)/giu, '');
  const asked = ASKED.map((pattern) => pattern.exec(said)?.groups).find(Boolean);
  if (!asked || NOBODY.test(asked.who) || !life.coming) return null;
  const name = named();
  if (name && (marks.gone.has(name) || marks.quiet.has(name))) return null;
  const next = life.coming(life.today, addDays(life.today, 366))
    .find((one): one is Sure & { born: number; day: string } => one.birthday && !!one.born && !!one.day && (name ? one.person === name : casefold(one.who ?? '') === casefold(asked.who)));
  if (!next) return null;
  const { born, day } = next;
  const who = name ? firstOf(name) : (next.who ?? asked.who);
  const now = Number(life.today.slice(0, 4));
  const russian = ru.isCyrillic(question);
  const past = /^(?:was|did|было|исполнилось)$/iu.test(asked.time ?? '');
  const year = asked.n ? born + Number(asked.n) : Number(/(?:19|20)\d\d/u.exec(said)?.[0]) || (/next\s+year|следующем/iu.test(said) ? now + 1 : /last\s+year|прошлом/iu.test(said) ? now - 1 : null);
  if (past && year === null) {
    // "when I met Leo", "when we went home": the day they turned 90 is no answer to those
    if (!/ (?:when|while|before|after)(?= )|когда /u.test(said)) return null;
    return { kind: 'unknown', why: russian ? 'Это я пока не могу посчитать.' : 'I can’t count that yet.', rest: [], sure: true };
  }
  const answered = (say: string): Reply => ({ kind: 'answer', say: russian ? say : `${say}${next.why ? ` ${next.why}` : ''}`, from: 'data', lines: [], rest: [], sure: true, apart: true });
  const turns = Number(day.slice(0, 4)) - born; // on the next birthday
  const on = (of: number) => (russian ? `${Number(day.slice(8, 10))} ${ru.OF_MONTHS[Number(day.slice(5, 7)) - 1]}${of === now ? '' : ` ${of}`}` : `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}${of === now ? '' : `, ${of}`}`);
  const many = (n: number) => `${n} ${ru.plural(n, 'год', 'года', 'лет')}`;
  const shown = ru.personRu(who).replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  if (year !== null) {
    const age = year - born;
    if (age < 0 || age > 110) return null;
    const over = `${year}${day.slice(4)}` < life.today;
    return answered(russian ? `${shown}: ${on(year)} ${over ? 'исполнилось' : 'исполнится'} ${many(age)}.` : `${who} ${over ? 'turned' : 'turns'} ${age} on ${on(year)}.`);
  }
  if (day === life.today) return answered(russian ? `${shown}: сегодня исполняется ${many(turns)}.` : `${who} turns ${turns} today.`);
  const later = russian ? `${on(Number(day.slice(0, 4)))} исполнится ${many(turns)}` : `turns ${turns} on ${on(Number(day.slice(0, 4)))}`;
  if (/^(?:will|would|does|будет|исполнится)$/iu.test(asked.time ?? '')) return answered(russian ? `${shown}: ${later}.` : `${who} ${later}.`);
  return answered(russian ? `${shown}: сейчас ${many(turns - 1)}, ${later}.` : `${who} is ${turns - 1}, and ${later}.`);
}

const BIRTH_WORDS = /(?<!\p{L})(?:born|родил(?:ся|ась))(?!\p{L})/iu;
/** Told later, or of a day that isn't the line's own: "born in 1998", "two years since Mia was born", "three weeks ago". */
const NOT_THAT_DAY = /(?<!\p{L})(?:born|родил(?:ся|ась))(?!\p{L})[^.!?\n]{0,40}(?:(?<!\d)(?:19|20)\d\d(?!\d)|(?<!\p{L})(?:ago|yesterday|last (?:week|month|year|spring|summer|fall|autumn|winter)|on (?:the )?(?:\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*|in (?:january|february|march|april|may|june|july|august|september|october|november|december)|назад|вчера|прошл\p{L}+ \p{L}+|\d{1,2} (?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)\p{L}+)(?!\p{L}))|(?<!\p{L})(?:since|when|before|after|until|if|remember\p{L}*|years?|anniversary|с тех пор|когда|после|до того|лет|года?)(?!\p{L})[^.!?\n]{0,30}(?<!\p{L})(?:born|родил(?:ся|ась))(?!\p{L})/iu;
/** That they didn't live, as the note about the birth may say it. */
const NOT_LIVING = /(?<!\p{L})(?:did(?:n['’]t| not) (?:live|make it|survive|breathe|wake)|born (?:still|asleep|sleeping|dead)|stillb\p{L}+|lived (?:for )?(?:only |just )?(?:an?|one|two|three|\d+|a few) (?:hours?|minutes?|days?|weeks?)|no heartbeat|died|passed away|не выжил[аи]?|м[её]ртв\p{L}*|мертворожд\p{L}*|умер(?:ла)?|прожил[аи]?)(?!\p{L})/iu;
const A_CHILD = '(?:son|daughter|baby|child|boy|girl|kid|twins?|сын\\p{L}*|доч\\p{L}*|реб[её]н\\p{L}*|малыш\\p{L}*|мальчик\\p{L}*|девочк\\p{L}*)';
const OURS = `(?:my|our|мо\\p{L}+|наш(?![её]?л)\\p{L}*) (?:\\p{L}+ )?${A_CHILD}(?!\\p{L})`;
/** "Our son died", "We buried our son today": nothing is counted on then, whichever of them it was. */
const CHILD_DIED = new RegExp(`${OURS}[^.!?\\n]{0,24}(?<!\\p{L})(?:died|dead|passed away|gone|did(?:n['’]t| not) (?:live|make it|survive)|умер(?:ла)?|погиб(?:ла)?|не выжил[аи]?)(?!\\p{L})|(?<!\\p{L})(?:lost|buried|goodbye to|funeral (?:of|for)|умер(?:ла)?|похоронили|потеряли|не стало|похороны) ${OURS}`, 'iu');
/** "Pixel, our cat, passed away" */
const BESIDE = /,\s*(?:my|our|мо\p{L}+|наш(?![её]?л)\p{L}*)\s[^,.!?\n]{1,30},/giu;
/** Whether a line of mine, from that day on, says that they died. */
export function died(life: LeadLife, name: string, from: string): boolean {
  const who = them([name]);
  return life.found.some(({ kind, day, text }) => (wrote({ kind } as Entry) || kind === 'calendar') && day >= from && (CHILD_DIED.test(text) || saysDied(text.replace(BESIDE, ''), who)));
}

/** The line of mine that says they were born, dated that day: "Oskar was born", also when I ask about «Оскару». */
function birthLine(life: LeadLife, name: string): Entry | undefined {
  return bornSaid(life, name).find((entry) => !NOT_THAT_DAY.test(entry.text) && !NOT_LIVING.test(entry.text) && !life.over?.(entry.day, entry.text) && !died(life, name, entry.day));
}
/** Every line that says they were born, whatever came of it. */
function bornSaid(life: LeadLife, name: string): Entry[] {
  const who = them([name], true, 'dat');
  const says = (text: string) => saysBorn(text, who) || [...text.matchAll(/(?<!\p{L})\p{Lu}\p{L}+/gu)].some(([word]) => sameName(word, name) && saysBorn(text, them([word])));
  return life.found.filter((entry) => wrote(entry) && entry.day.length === 10 && entry.day <= life.today && BIRTH_WORDS.test(entry.text) && says(entry.text) && tellable(life, entry.text));
}

/** The same from a line of mine that says when they were born. */
export function ageFromBirth(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const said = question.trim().replace(/[\s?!.…]+$/u, '').replace(/’/gu, "'").replace(/ (?:right now|exactly)$/iu, '');
  const asked = ASKED.map((pattern) => pattern.exec(said)?.groups).find(Boolean);
  if (!asked || NOBODY.test(asked.who) || /'s(?: |$)/u.test(asked.who)) return null;
  const name = named();
  if (name && (marks.gone.has(name) || marks.quiet.has(name))) return null;
  const russian = ru.isCyrillic(question);
  const line = birthLine(life, name ?? asked.who);
  // born, and nothing to count from it: never how old they would be, nor what else that year has
  if (!line && !bornSaid(life, name ?? asked.who).length) return null;
  const now = Number(life.today.slice(0, 4));
  const who = name ? firstOf(name) : asked.who.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  if (!line) return { kind: 'unknown', why: russian ? 'Возраст здесь не записан.' : `Nothing here says how old ${theyAre(who)}.`, rest: [], sure: true, settled: true };
  const born = Number(line.day.slice(0, 4));
  const years = (n: number) => `${n} ${ru.plural(n, 'год', 'года', 'лет')}`;
  const day = russian ? ru.date(when(line.day)) : when(line.day);
  const tell = (text: string): Reply => ({ kind: 'answer', say: text, from: 'mine', lines: [line], rest: [], sure: true });
  const year = asked.n ? born + Number(asked.n) : Number(/(?:19|20)\d\d/u.exec(said)?.[0]) || (/next\s+year|следующем/iu.test(said) ? now + 1 : /last\s+year|прошлом/iu.test(said) ? now - 1 : null);
  if (year !== null) {
    const age = year - born;
    if (age < 0 || age > 110) return null;
    if (!age) return tell(russian ? `Дата рождения: ${day}.` : `${who} was born on ${day}.`);
    const over = `${year}${line.day.slice(4)}` <= life.today;
    return tell(russian ? `В ${year} году ${over ? 'исполнилось' : 'исполнится'} ${years(age)}. Дата рождения: ${day}.` : `${who} was born on ${day}, and ${over ? 'turned' : 'turns'} ${age} in ${year}.`);
  }
  if (/^(?:was|did|было|исполнилось)$/iu.test(asked.time ?? '')) return null;
  const months = (now - born) * 12 + Number(life.today.slice(5, 7)) - Number(line.day.slice(5, 7)) - (life.today.slice(8) < line.day.slice(8) ? 1 : 0);
  if (months < 1) return tell(russian ? `Дата рождения: ${day}.` : `${who} was born on ${day}.`);
  const old = months >= 24 ? (russian ? years(Math.floor(months / 12)) : `${Math.floor(months / 12)}`) : russian ? `${months} ${ru.plural(months, 'месяц', 'месяца', 'месяцев')}` : `${months} month${months === 1 ? '' : 's'} old`;
  return tell(russian ? `Сейчас ${old}. Дата рождения: ${day}.` : `${who} was born on ${day}, and is ${old} now.`);
}

const GO = '(?:went|were|was|traveled|travelled|flew|visited|drove|took (?:him|her|them)|go|got|came)';
const AT_TRIP = [
  /^how old (?:was|were) (?:my )?(?<who>\p{L}[\p{L}' -]*?) (?:when|the (?:first |last )?time|as) (?:we|i|they|he|she|\p{L}+(?: and i)?) (?:all |both |first |last )*GO (?:(?:together|on (?:a|our|the|my) (?:trip|vacation|holiday)) )?(?:to |in |at )?(?<where>.+?)(?: together)?$/u,
  /^how old (?:was|were) (?:my )?(?<who>\p{L}[\p{L}' -]*?) (?:on|during|at the time of) (?:our|my|the|that|his|her|their) (?:first |last )?(?:trip|vacation|holiday|journey) (?:to|in) (?<where>.+?)$/u,
].map((one) => new RegExp(one.source.replace('GO', GO), 'u'));
const AT_TRIP_RU = [
  /^сколько лет (?:было|исполнилось) (?:мо(?:ей|ему) )?(?<who>\p{L}[\p{L} -]*?),? когда (?:(?:мы|я|он|она|они)(?: (?:с|со) \p{L}+)? )?(?:(?:вместе|первый раз|в первый раз) )?(?:ездил[аи]?|летал[аи]?|был[аи]?|поехал[аи]?|съездил[аи]?|путешествовал[аи]?) (?:(?:с|со) \p{L}+ )?(?:в|во|на|по) (?<where>.+?)$/u,
  /^сколько лет было (?:мо(?:ей|ему) )?(?<who>\p{L}[\p{L} -]*?) (?:в|во время) (?:(?:нашей|моей|той) )?(?:первой |последней )?поездк[еи] (?:в|во|на) (?<where>.+?)$/u,
];

/** "How old was Grandpa when we went to Kraków?": on each of my trips there, or on those my own lines say they were on. The search
 * gave the day they turned 90. Without the year they were born, or with no trip there, that is said. */
export function ageOnTrip(question: string, life: LeadLife, marks: Marks, named: () => string | null): Reply | null {
  const q = tidy(question).replace(/,(?= когда)/gu, '');
  const russian = ru.isCyrillic(question);
  const asked = (russian ? AT_TRIP_RU : AT_TRIP).map((one) => one.exec(q)?.groups).find(Boolean);
  if (!asked || NOBODY.test(asked.who) || !life.coming) return null;
  const place = placeAsked(question);
  const hide = careHidden(marks, question, life.today);
  const there = trips(life).filter((trip) => !hide?.(trip.entry) && (trip.places.some(place.is) || place.is(trip.country)));
  // "when I met Leo", "when we went home": no trip is asked for
  if (!there.length && !place.known.length) return null;
  const name = named();
  const none = (why: string): Reply => ({ kind: 'unknown', why, rest: [], sure: true });
  const who = name ? firstOf(name) : asked.who.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  const shown = ru.personRu(who).replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
  const apart_ = !!name && (marks.gone.has(name) || marks.quiet.has(name));
  const birth = apart_ ? undefined : birthLine(life, name ?? asked.who)?.day;
  const next = apart_ ? undefined : life.coming(life.today, addDays(life.today, 366))
    .find((one): one is Sure & { born: number; day: string } => one.birthday && !!one.born && !!one.day && (name ? one.person === name : casefold(one.who ?? '') === casefold(asked.who)))
    ?? (birth ? { born: Number(birth.slice(0, 4)), day: birth, why: '' } : undefined);
  if (!next) return none(russian ? `${shown}: год рождения здесь не записан, поэтому возраст не посчитать.` : `The year ${who} was born isn’t here, so I can’t count that yet.`);
  if (!there.length) return none(russian ? 'Такой поездки здесь нет, поэтому возраст не посчитать.' : 'That trip isn’t here, so I can’t count that.');
  // of several trips there, the ones my own lines from those days name them on
  const forms = new Set(formsOf(them([name ?? asked.who])).map(casefold));
  const withThem = ({ start, end }: TripTold) => life.found.some((entry) => entry.day >= start && entry.day <= addDays(end, 1) && (wrote(entry) || entry.kind === 'trip') && tellable(life, entry.text) && (entry.text.match(/\p{L}+/gu) ?? []).some((word) => forms.has(casefold(word))));
  const both = there.length > 1 ? there.filter(withThem) : there;
  const those = (both.length ? both : there).slice(0, 3).reverse(); // the oldest first
  const age = (day: string) => Number(day.slice(0, 4)) - next.born - (day.slice(4) < next.day.slice(4) ? 1 : 0);
  if (those.every(({ start }) => age(start) < 0)) return none(russian ? `Это было раньше: дата рождения ${birth ? ru.date(when(birth)) : next.born}.` : `${who} was born later, ${birth ? `on ${when(birth)}` : `in ${next.born}`}.`);
  if (those.some(({ start }) => age(start) < 0)) return null;
  const at = ({ start, places }: TripTold) => (russian ? `${age(start)} ${ru.plural(age(start), 'год', 'года', 'лет')} (${places.slice(0, 2).map(ru.placeRu).join(', ')}, ${ru.MONTHS[Number(start.slice(5, 7)) - 1]} ${start.slice(0, 4)})` : `${age(start)} in ${monthTitle(start.slice(0, 7))}`);
  return { kind: 'answer', say: russian ? `${shown}: ${ru.inWords(those.map(at))}.` : `${who} was ${joined(those.map(at))}.${next.why ? ` ${next.why}` : ''}`, from: 'data', lines: those.map(({ entry }) => entry).reverse(), rest: [], sure: true, apart: true };
}
