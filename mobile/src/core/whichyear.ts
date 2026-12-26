// "How did I sleep in November?", "Where was I in May?", «Куда я ездила летом?»: a month or a season with no year is the last one,
// as it is for whoever asks. The search looks in every year, and the closest line was often from another one: the trip of May 2023
// for "Where was I in May?", though there was one in May 2026.
//
// Only when the whole question is of the kind that has an answer for one month: where I was, how I slept, what I read, whom I wrote
// with. "When was I in Lisbon in summer?" asks for the year itself, "What did I do in Lisbon in August?" names something that has a
// year of its own, and "How do I usually sleep in winter?" is about all of them.
//
// In English and Russian. Phone-only.

import { words } from './ask.ts';
import { careWithin } from './chapters.ts';
import { MONTH_NAMES } from './dates.ts';
import type { LeadLife } from './lead.ts';
import * as ru from './words.ts';

const E = '(?![\\p{L}\\p{N}_])';
const B = '(?<![\\p{L}\\p{N}_])';
const YEAR = '(?!,?\\s+(?:of\\s+|in\\s+)?(?:19|20)?\\d\\d)(?!\\s+(?:of|\\d))';
const THEN = new RegExp(`${B}(in|during|over|for|from|throughout)\\s+(?:the\\s+|my\\s+)?(${MONTH_NAMES.join('|')}|spring|summer|fall|autumn|winter)${E}${YEAR}`, 'giu');
const HOW_WAS = new RegExp(`^(\\s*(?:so\\s+|and\\s+)?how\\s+(?:was|did)\\s+(?:the\\s+|my\\s+)?)(spring|summer|fall|autumn|winter)(?=(?:\\s+(?:go|been))?[\\s?.!]*$)`, 'iu');
const HOW_WAS_MONTH = new RegExp(`^\\s*(?:(?:so|and|а|и|ну)\\s+)*(?:how\\s+(?:was|did)\\s+(?:my\\s+)?(${MONTH_NAMES.join('|')})(?:\\s+(?:go|been))?|как\\s+прош[её]л\\s+(?:мой\\s+)?(январь|февраль|март|апрель|май|июнь|июль|август|сентябрь|октябрь|ноябрь|декабрь))[\\s?.!]*$`, 'iu');
const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'ма', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const YEAR_RU = '(?!\\s+(?:\\d|прошл|это|того|позапрошл))';
const THEN_RU = new RegExp(`${B}((?:в(?:о)?|за|весь|всю)\\s+)?(январ[ьея]|феврал[ьея]|март[еа]?|апрел[ьея]|ма[ейя]|июн[ьея]|июл[ьея]|август[еа]?|сентябр[ьея]|октябр[ьея]|ноябр[ьея]|декабр[ьея]|весной|летом|осенью|зимой|(?<=(?:за|всю|весь)\\s+)(?:весну|лето|осень|зиму))${E}${YEAR_RU}`, 'giu');

/** "From April to June", «с апреля по июнь»: the year of the last of these months is what the search reads. */
const RANGE = new RegExp(`${B}(?:from|between)\\s+(${MONTH_NAMES.join('|')})\\s+(?:to|till|until|through|and)\\s+(${MONTH_NAMES.join('|')})${E}${YEAR}`, 'iu');
const RANGE_RU = new RegExp(`${B}(?:с|со)\\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\\s+(?:по|до)\\s+(январ[ья]|феврал[ья]|марта?|апрел[ья]|ма[йя]|июн[ья]|июл[ья]|августа?|сентябр[ья]|октябр[ья]|ноябр[ья]|декабр[ья])${E}${YEAR_RU}`, 'iu');

/** Not one time that is over: a habit, a choice among years, something still to come, or a time measured from it. */
const OTHER = new RegExp(`${B}(?:when|usual(?:ly)?|normally|always|never|ever|every|each|often|which\\s+year|what\\s+year|years?|most|least|more|less|than|best|worst|better|first|last|next|this|since|until|till|before|after|between|do\\s+(?:i|we|you|they)|does|am|is|are|will|shall|should|would|could|can|gonna|going\\s+to|coming|birthdays?|if|why|how\\s+(?:was|were|did)\\s+(?:my\\s+|the\\s+)?(?:work|job))${E}|['’]ll${E}`, 'iu');
const OTHER_RU = new RegExp(`${B}(?:когда|обычно|всегда|никогда|как правило|кажд\\p{L}+|часто|чаще|год\\p{L}*|лет|больше|меньше|чем|лучш\\p{L}+|худш\\p{L}+|перв\\p{L}+|последн\\p{L}+|следующ\\p{L}+|прошл(?:ый|ого|ом|ым|ая|ой|ую|ое)|эт(?:от|ом|им|ой|о|ого)|до|после|перед|между|буд\\p{L}+|если|почему|зачем|рождения)\\s`, 'iu');
const PAST = new RegExp(`${B}(?:did|was|were|had|have\\s+i|slept|took|went|wrote|read)${E}`, 'iu');
const PAST_RU = /(?<!\p{L})\p{L}{2,}(?:л|ла|ло|ли|лась|лся|лось|лись|шёл|шел)(?!\p{L})/iu;
/** "My mood in October" needs no verb. */
const MY_OWN = /^\s*(?:my|our)\s+(?:mood|sleep|steps|searches|photos?|music|messages|trips?|posts?)(?!\p{L})/iu;
const MY_OWN_RU = /^\s*(?:мо[ейяиё]|наш[аеи]?)\s+(?:настроени\p{L}+|сон|шаги|запросы|поиски|фото\p{L}*|музыка|сообщения|поездк\p{L}+|посты)(?!\p{L})/iu;

/** All that such a question may be about besides somebody I know. */
const PLAIN = new Set(words(`sleep slept sleeping night mood moods feel feeling felt steps step walk walked walking search searched searches google googled look looked up read reading book books watch watched show shows movie movies film films
  listen listened listening hear heard music songs artist artists photo photos picture pictures take took taken message messages text texted texting write wrote written writing say said tell told anywhere somewhere talk talked talking chat chatted post posted posts trip trips travel traveled go went gone going visit visited place places
  city cities country countries people person anyone someone work worked working job live lived living spend spent time home been day days hours average per many much long well
  спала спал спали сон сплю ночь ночью настроение настроении чувствовала чувствовал себя шаг шагов шаги прошла прошел прошёл ходила ходил искала искал искали гуглила гуглил запросы запрос поиски читала читал прочитала прочитал книга книги книг книгу
  смотрела смотрел посмотрела посмотрел фильм фильмы сериал сериалы слушала слушал музыка музыку песни исполнители фото фотографий фотографии фотографировала сделала сделал снимала снимал сообщение сообщений сообщения сказала сказал говорит куда-нибудь писала писал писали написала написал переписывалась переписывался переписывались
  говорила говорил говорили общалась общался общались разговаривали пост посты постила поездка поездки поездок ездила ездил ездили съездила съездил летала летал была был были бывала город города городе страна страны стране место места люди людей работала работал работа жила жил дом дома
  сколько кем кто кому кого чем какой какая какое какие день дней дня часов время делали делала делал`));

const at = (n: number) => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
/** Whether anything here is from these months. The lines stand by their day, so only the newest ones are looked at. */
function holds(found: LeadLife['found'], first: number, last: number): boolean {
  const [from, until] = [at(first), `${at(last)}~`];
  for (let i = found.length - 1; i >= 0 && found[i].day >= from; i--) if (found[i].day <= until && found[i].day.length >= 7) return true;
  return false;
}

/** The year of the last one that has begun: the one going on only when there is something from it here already. With `had`, the last
 * one before that which has anything at all here. */
function yearOf(first: number, length: number, life: LeadLife, had: boolean): number | null {
  const now = Number(life.today.slice(0, 4)) * 12 + Number(life.today.slice(5, 7)) - 1;
  let begun = Math.floor(now / 12) * 12 + first;
  if (begun > now) begun -= 12;
  if (begun + length > now && !holds(life.found, begun, now)) begun -= 12;
  if (had) {
    let newest = '';
    for (const { day } of life.found) if (day.length >= 7 && day < at(begun) && day > newest && (Number(day.slice(5, 7)) + 11 - first) % 12 < length) newest = day;
    if (!newest) return null;
    begun = Number(newest.slice(0, 4)) * 12 + first - (Number(newest.slice(5, 7)) - 1 < first ? 12 : 0);
  }
  if (careWithin(life.mine, at(begun), at(begun + length - 1))) return null; // to say its year would be to ask for it: that stays mine to do
  return Math.floor((begun + length - 1) / 12); // "winter 2026" is the one that ended in it
}
const SEASONS: [RegExp, number][] = [[/^(?:spring|весн)/iu, 2], [/^(?:summer|лет)/iu, 5], [/^(?:fall|autumn|осен)/iu, 8], [/^(?:winter|зим)/iu, 11]];
/** "May" and «мае» as 4. */
function numberOf(said: string): number {
  const low = said.toLowerCase();
  return ru.isCyrillic(low) ? MONTHS_RU.findIndex((one, i) => low.startsWith(one) && (i !== 4 || low.length === 3)) : MONTH_NAMES.findIndex((name) => name.toLowerCase() === low);
}
const lastOf = (said: string, life: LeadLife, had: boolean): number | null => {
  const season = SEASONS.find(([is]) => is.test(said))?.[1];
  if (season !== undefined) return yearOf(season, 3, life, had);
  const month = numberOf(said);
  return month < 0 ? null : yearOf(month, 1, life, had);
};

/** "Where was I in May?" as "Where was I in May 2026?". `named` are the words of the question that name somebody in my chats. With
 * `had` it is the last May that has something here, for when there is nothing from the one that is meant. */
export function withYear(question: string, life: LeadLife, named: (question: string) => { place: boolean; names: Set<string> }, had = false): string {
  if (question.length > 120) return question;
  const russian = ru.isCyrillic(question);
  const month = HOW_WAS_MONTH.exec(question);
  const april = month?.[1]?.toLowerCase();
  if (month && !(april && life.people.some(({ name }) => name.toLowerCase().split(' ')[0] === april))) { // "How was June?" can be about June
    const [said, n] = [month[1] ?? month[2], numberOf(month[1] ?? month[2])];
    const year = yearOf(n, 1, life, had);
    return year === null ? question : russian ? `Что я делала в ${ru.IN_MONTHS[n]} ${year}?` : `What did I do in ${said} ${year}?`;
  }
  const put = (whole: string, year: number | null) => (year === null ? question : question.replace(whole, `${whole} ${year}`));
  if (!russian) {
    const how = HOW_WAS.exec(question);
    if (how) return put(`${how[1]}${how[2]}`, lastOf(how[2], life, had));
  }
  const range = (russian ? RANGE_RU : RANGE).exec(question);
  const all = range ? [range] : [...question.matchAll(russian ? THEN_RU : THEN)];
  if (all.length !== 1 || (russian && !range && !all[0][1] && !/^(?:весной|летом|осенью|зимой)$/iu.test(all[0][2]))) return question;
  const [whole, from, said] = all[0];
  const rest = question.replace(whole, ' ').replace(/\s+/gu, ' ');
  if (/\d/u.test(rest) || (russian ? OTHER_RU : OTHER).test(`${rest} `) || !(russian ? PAST_RU.test(rest) || MY_OWN_RU.test(rest) : PAST.test(rest) || MY_OWN.test(rest))) return question;
  const own = words(rest).filter((word) => !PLAIN.has(word));
  if (own.length > 3) return question;
  if (own.length) {
    const { place, names } = named(rest);
    if (place || !own.every((word) => names.has(word))) return question;
  }
  if (range) return put(whole, yearOf(numberOf(from), ((numberOf(said) - numberOf(from) + 12) % 12) + 1, life, had));
  return put(whole, lastOf(said, life, had));
}
