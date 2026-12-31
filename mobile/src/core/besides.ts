// Lines a question is about that have no word of it (nearest.ts). "How did I meet Hugo?" is told by the first message between us, which says
// "hey, it's Hugo from the climbing wall" and has no "meet"; "what did Priya say when I quit?" by what she wrote that day, where only the
// line about quitting has the word; "what did I eat in Lisbon?" by a line of those days that never says Lisbon. Each is found by who, by
// the day, or by the trip, from what is worked out once for a life.
//
// In English and Russian. Phone-only.

import { linesWith, words as stemsOf, type Entry } from './ask.ts';
import { placeAsked } from './again.ts';
import type { LeadLife } from './lead.ts';
import { firstOf } from './names.ts';
import { toldOf } from './told.ts';
import * as ru from './words.ts';

const word = (list: string): RegExp => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, 'u');

/** How we met, since when, and what came first between us. */
export const HOW_WE_MET = new RegExp(`${word('meet|met|get to know|got to know|first (?:thing|message|text|words?|talk\\p{L}*|chat\\p{L}*)|know(?:n)? each other|(?:how long|since when|when did) .*(?:with|together|dating|seeing)|познаком\\p{L}+|знаком\\p{L}*|перв\\p{L}+ (?:сообщени\\p{L}+|слова?|раз)|впервые|(?:сколько|с каких|как долго|давно) .*вместе|встретил\\p{L}+').source}`, 'u');
const NOT_OF_US = word('last|next|latest|последн\\p{L}+|следующ\\p{L}+|meeting');
/** The last word between us. */
const LAST_WORD = word('last|latest|последн\\p{L}+');
const SAID = word('say|said|says|writ\\p{L}+|wrote|text(?:ed)?|msgs?|messages?|talk(?:ed)?|hear|heard|tell|told|thing|words?|сказал\\p{L}?|писал\\p{L}?|написал\\p{L}?|сообщени\\p{L}+|смс|говорил\\p{L}?|общал\\p{L}+|разговаривал\\p{L}?|слова?');
const LAST_TIME_SPAN = word('last (?:year|month|week|summer|winter|spring|fall|autumn|night|weekend)|(?:в|на) (?:прошл|последн)\\p{L}+ (?:год\\p{L}?|месяц\\p{L}?|недел\\p{L}|врем\\p{L}+)');
export const WHO_IS = /^(?:(?:so|and|a|а|и|ну) )*(?:who(?:'?s| is| was| are)|кто (?:такая|такой|такие|это|эта|этот|у меня)|кто(?= \p{L}+$)|что за человек)(?!\p{L})/u;
/** What somebody is to me, or does: "my sister's friend", «инженер». */
export const IS_SOMEBODY = word("(?:my|his|her|our|моя|мой|мои|его|е[её]|наш\\p{L}?) (?:\\p{L}+ )?(?:friend|sister|brother|mom|mother|dad|father|wife|husband|son|daughter|cousin|aunt|uncle|niece|nephew|boss|manager|neighbor|coworker|colleague|teacher|coach|doctor|dentist|therapist|lawyer|landlord|landlady|roommate|dog|cat|ex|подруг\\p{L}|друг|сестр\\p{L}|брат|мам\\p{L}|пап\\p{L}|жен\\p{L}|муж|сын|дочь|тет\\p{L}|дяд\\p{L}|начальни\\p{L}+|сосед\\p{L}*|коллег\\p{L}|врач|учител\\p{L}+|хозяйк\\p{L}|кошка|кот|собака)|(?:lawyer|doctor|dentist|teacher|engineer|architect|nurse|plumber|therapist|coach|manager|recruiter|landlord|neighbor|coworker|colleague|friend of|юрист\\p{L}?|адвокат\\p{L}?|врач\\p{L}?|инженер\\p{L}?|архитектор\\p{L}?|учител\\p{L}+|психолог\\p{L}?|начальни\\p{L}+|сосед\\p{L}*|коллег\\p{L}|риелтор\\p{L}?|менеджер\\p{L}?)|called|named|зовут|it'?s|this is|это");
/** How old somebody is said to be. */
export const AN_AGE = /(?<!\d)\d{1,2}(?:-| )?(?:лет|год(?:а|ик)?|years? old|yo|yrs?)(?!\p{L})|(?<!\p{L})(?:turn(?:s|ed|ing)?|исполн\p{L}+|стукнул\p{L}?|age[ds]?|aged|birthday[^.\d]{0,20}|рождени\p{L}[^.\d]{0,20}|(?:ей|ему|мне)) \d{1,2}(?!\d)|(?<!\p{L})(?:was born|родил(?:ся|ась))(?!\p{L})/iu;

/** Every line of my chat with somebody, by the word index: the ones with their name, then those that they or I wrote. */
const CHATS = new WeakMap<Entry[], Map<string, Entry[]>>();
export function chatWith(name: string, life: LeadLife): Entry[] {
  let known = CHATS.get(life.found);
  if (!known) CHATS.set(life.found, (known = new Map()));
  let its = known.get(name);
  if (!its) {
    const first = firstOf(name);
    // "Omar Reyes" until I saved him as "Omar": the same first name, and the chat that ends where the other begins
    const names = new Set(life.people.filter((one) => !one.group && (one.name === name || (firstOf(one.name) === first && (one.name.startsWith(`${name} `) || name.startsWith(`${one.name} `))))).map((one) => one.name));
    its = [];
    for (const entry of linesWith(life.found, stemsOf(first).slice(0, 1), true)) { const told = toldOf(entry); if (told && !told.group && (names.has(told.by ?? '') || names.has(told.to ?? ''))) its.push(entry); }
    if (known.size > 20) known.clear();
    known.set(name, its);
  }
  return its;
}
/** The first messages between us when it is asked how we met, the last ones when what was said last: each with how much that says. */
export function endsOf(q: string, name: string, life: LeadLife, who: boolean): [Entry, number][] {
  const met = HOW_WE_MET.test(q) && !NOT_OF_US.test(q);
  const last = !met && LAST_WORD.test(q) && SAID.test(q) && !LAST_TIME_SPAN.test(q);
  if (!met && !last && !who) return [];
  const all = chatWith(name, life);
  if (last) return all.filter((entry) => entry.day <= life.today).slice(-3).reverse().map((entry, i) => [entry, 7 / (i + 1)]);
  return all.slice(0, 3).map((entry, i) => [entry, (met ? 7 : 3) / (i + 1)]);
}

// ---------- the same days ----------

/** The lines of a day and the ones after it, by their order in a life: `found` goes by the day. */
export function linesOfDays(found: Entry[], from: string, until: string): Entry[] {
  let low = 0;
  let high = found.length;
  while (low < high) { const half = (low + high) >> 1; if (found[half].day < from) low = half + 1; else high = half; }
  const out: Entry[] = [];
  for (let i = low; i < found.length && found[i].day <= until && out.length < 400; i++) if (found[i].day.length === 10) out.push(found[i]);
  return out;
}
export const dayAfter = (day: string, n = 1): string => { const then = new Date(`${day}T12:00:00Z`); then.setUTCDate(then.getUTCDate() + n); return then.toISOString().slice(0, 10); };

/** Whether a day was on a trip to a place the question names: a line of those days needn't say where it was. */
export function onTripThere(question: string, life: LeadLife): ((day: string) => boolean) | null {
  const place = placeAsked(question);
  if (!place.known.length || !life.trips?.length) return null;
  const trips = life.trips.filter(({ places, countries, days }) => days < 100 && (places.some(place.is) || countries.some((one) => place.is(one))));
  return trips.length ? (day) => trips.some(({ start, end }) => start <= day && day <= end) : null;
}

const MONTHS_EN = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const A_DATE = /(?<!\p{L})(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec) (\d{1,2})(?:st|nd|rd|th)?(?!\d)|(?<!\d)(\d{1,2}) (январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)(?:я|а)(?!\p{L})/u;
const MY_BIRTHDAY = /(?<!\p{L})(?:my (?:\d+(?:st|nd|rd|th) )?birthday|(?:мой|моем|моего|моему|свой|своем|своего) (?:день |дне |дня |дню )?рождени\p{L}|(?:я|мы|мне|мной) (?:\p{L}+ ){0,3}(?:на |в )?(?:день |дне )?рождени\p{L})(?!\p{L})/u;
/** The day of a year a question names, as "02-14", with no year or with one: a date, or my birthday when my data knows it. */
export function dayOfYear(q: string, life: LeadLife, others: number): { day: string; birthday: boolean } | null {
  const found = A_DATE.exec(q);
  if (found) {
    const month = found[1] ? MONTHS_EN.indexOf(found[1].slice(0, 3)) : ru.OF_MONTHS.findIndex((one) => one.startsWith(found[4]));
    const day = Number(found[2] ?? found[3]);
    if (month >= 0 && day > 0 && day < 32) return { day: `${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, birthday: false };
  }
  const born = !others && MY_BIRTHDAY.test(q) ? life.birthday?.('me') : null;
  return born ? { day: born.slice(-5), birthday: true } : null;
}
