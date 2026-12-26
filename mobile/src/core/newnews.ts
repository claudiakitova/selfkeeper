// A new home or a new job I wrote about myself, in a note or my diary. What I write is newer than what my photos and LinkedIn know:
// after "I left Lumen Studio" the line on Me can't go on saying that I work there, and after "I moved to Hamburg" not that I live in
// Berlin. Only sentences that say it plainly and as done count: never a question, a wish, a plan, or somebody else's move.
//
// Phone only, so there is no Python twin.

import { MONTH_NAMES } from './dates.ts';
import * as ru from './words.ts';

/** A sentence of mine and its day ("2027-01-05", or a month or a year). */
export type Wrote = { day: string; text: string };
/** What I wrote about my work: that I left, or where I started. */
export type JobNews = Wrote & { at: string | null };
export type HomeNews = Wrote & { place: string };

const B = '(?<![\\p{L}\\p{N}])';
const E = '(?![\\p{L}\\p{N}])';
const re = (source: string, flags = 'iu') => new RegExp(source, flags);

/** Not done, not sure, not mine now: "if I left", "I want to quit", "when I moved to Berlin", «хочу уволиться». */
const NOT_SO = re(
  `\\?|${B}(?:if|when|while|since|before|until|after|want\\p{L}*|wish\\p{L}*|might|(?<!(?:on|in|since|last|this|of) )may(?! \\d)|could|would|should|will|going to|gonna|dream\\p{L}*|dreamt|almost|nearly|never|not|\\p{L}+n['’]?t|plan\\p{L}*|hope\\p{L}*|think\\p{L}*|imagin\\p{L}*|years? ago|used to|if only)${E}` +
    `|${B}(?:если|когда|пока|хоч\\p{L}*|хотел\\p{L}*|не|ни|почти|чуть|бы|мечта\\p{L}*|план\\p{L}*|собира\\p{L}*|буд\\p{L}*|думаю|перед|после|с тех пор|лет назад|года? назад|приснил\\p{L}*|снил\\p{L}*)${E}`,
);
const O = '[^\\p{L}\\p{N}]*'; // anything but a letter: \W would take Russian ones
const BEGINS = `^${O}(?:(?:today|yesterday|finally|so|and|well|okay|ok|this week|this month|it['’]?s official|сегодня|вчера|наконец|наконец-то|итак|ну|всё|все|и)[\\s,:]+)*`;
const I_DID = `(?:i(?:['’]ve|\\s+have)?\\s+)?(?:(?:just|finally|officially|also|now)\\s+)*`;
const DID_I = `(?:я\\s+)?(?:(?:сегодня|вчера|наконец|наконец-то|только что|всё-таки|все-таки)\\s+)*`;
/** "I left at 6", "left work early": an evening, not a job. */
const NOT_A_DAY = re(`${B}(?:at\\s+(?:\\d|(?:about |around )?(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight|lunch)${E})|early|late|on foot|for (?:lunch|the day|home)|with everyone|в \\d|рано|поздно|пораньше)`);

const quoted = (words: string) => words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A company as I'd write it: its whole name, or its first word when that is one of its own. */
function called(company: string): string {
  const bare = company.replace(/[«»"“”„']/gu, '').trim();
  const first = bare.split(/\s+/u)[0] ?? '';
  const names = [bare, ...([...first].length >= 4 && !/^(?:the|studio|school|university|company|студия|компания|школа|завод)$/iu.test(first) ? [first] : [])];
  return `[«"“„']?(?:the\\s+)?(?:${names.filter(Boolean).map((name) => quoted(name).replace(/(\p{L}{3,})[аяыиеуюойь]$/u, '$1\\p{L}*')).join('|') || '(?!)'})(?!\\p{L})[»"”']?`;
}

/** After "my job", "my work" only a day or a reason: "Lost my work phone", "Left my work at home", «Потеряла работу над ошибками» are no news of it. */
const ENDS = `(?=${O}$|[.,;:!…]|\\s+(?:today|yesterday|tonight|this|last|for good|because|and|after|finally|сегодня|вчера|на этой|на прошлой|из-за|и)${E})`;
/** Whether a sentence says I have no longer the job I had. */
function leaves(sentence: string, company: string | null): boolean {
  if (NOT_A_DAY.test(sentence)) return false;
  const at = company ? `|${called(company)}` : '';
  return (
    re(`${BEGINS}${I_DID}(?:left|quit|resigned from|lost)\\s+(?:my job(?:\\s+(?:at|in|as|with)\\s.+)?${ENDS}|(?:my (?:work|position)|the (?:job|company|firm))${ENDS}|(?:(?!)${at})(?!\\p{L}))`).test(sentence) ||
    re(`${BEGINS}(?:i(?:['’]ve|\\s+have)?\\s+)(?:(?:just|finally|officially)\\s+)*(?:quit|resigned)(?=${O}$|\\s+(?:today|yesterday|this|last|for good)${E})`).test(sentence) ||
    re(`${BEGINS}(?:i(?:['’](?:ve|m))?\\s+)?(?:(?:was|got|have|been|am|just)\\s+)+(?:laid off|fired|let go|sacked|made redundant)${E}(?!\\s+(?:of|up)${E})(?!\\s+from\\s+(?!(?:my (?:job|work)|work|the (?:job|company|firm|office|studio))${E}${at}))`).test(sentence) ||
    re(`${BEGINS}(?:(?:my|the)\\s+)?last day at\\s+(?:work|my job|the (?:job|office|company)${at})${O}$`).test(sentence) ||
    re(`${BEGINS}${DID_I}(?:уволил(?:ась|ся)|уш(?:ла|[её]л)\\s+(?:с (?:этой |старой )?работы${company ? `|из\\s+${called(company)}` : ''})|потерял[аи]?\\s+работу${ENDS})(?!\\p{L})`).test(sentence) ||
    re(`${BEGINS}(?:меня\\s+(?:сегодня\\s+|вчера\\s+)?)?(?:уволили|сократили)(?:\\s+(?:из|с|сегодня|вчера)${E}|${O}$)`).test(sentence) ||
    re(`${BEGINS}(?:мой\\s+)?последний (?:рабочий )?день (?:на работе|в\\s+${company ? called(company) : '(?!)'})${O}$`).test(sentence)
  );
}

const NAME = `\\p{Lu}[\\p{L}\\p{N}&’'-]*(?:\\s+(?:of|and|de|di|&)?\\s*\\p{Lu}[\\p{L}\\p{N}&’'-]*){0,3}`;
/** "New job for Leo", «Новая работа у Лео», "First day at Lincoln Elementary, Mia cried", "a new role in the play": somebody else's, or no job. */
const NOT_MY_START = new RegExp(`(?:[Nn]ew (?:job|position|role) (?:for|of) (?!me(?!\\p{L}))|[Нн]овая работа (?:у (?!меня|нас)|для (?!меня))|[Rr]ole in (?:the|a) |(?<!\\p{L})(?:Elementary|Kindergarten|Preschool|Nursery|Daycare|Middle School|High School|Primary)(?!\\p{L})|[Ff]irst day at [^,;.!?]+[,;:]\\s+(?:(?:[Mm]y|[Oo]ur) (?:son|daughter|kid|baby)|[Hh]e|[Ss]he|(?!I(?!\\p{L})|I['’])\\p{Lu}\\p{L}+)\\s)`, 'u');
/** "First day at Nordlicht", "I started a new job at Nordlicht", "Joined Nordlicht as a designer", «Новая работа»: where, or "" when it doesn't say. */
function starts(sentence: string): string | null {
  if (NOT_MY_START.test(sentence)) return null;
  const at = new RegExp(`(?:${B}(?:at|[Jj]oined|work(?:ing)? for)\\s+)(${NAME})`, 'u').exec(sentence)?.[1] ?? '';
  if (re(`${BEGINS}(?:my\\s+)?first day at\\s`).test(sentence) && at) return at;
  if (re(`${BEGINS}${I_DID}(?:joined)\\s`).test(sentence) && at && re(`${B}(?:as|job|team|company|designer|engineer|manager|developer|work)${E}`).test(sentence)) return at;
  if (re(`${BEGINS}(?:${I_DID}(?:started|began|got|took|have)\\s+)?(?:my|a|the)?\\s*new (?:job|position|role)${E}`).test(sentence)) return at;
  if (re(`${BEGINS}${I_DID}(?:started|began)\\s+(?:work(?:ing)?|a job|the job)${E}`).test(sentence) && at) return at;
  if (re(`${BEGINS}(?:у меня\\s+)?новая работа${E}|${BEGINS}${DID_I}(?:устроил(?:ась|ся)\\s+(?:на работу|в)|наш(?:ла|[её]л)\\s+(?:новую\\s+)?работу|выш(?:ла|ел)\\s+на\\s+(?:новую\\s+)?работу)${E}`).test(sentence)) return '';
  return null;
}

const MOVED = new RegExp(`${BEGINS}(?:(?:i|we)(?:['’]ve|\\s+have)?\\s+)?(?:(?:just|finally|officially)\\s+)*(?:moved|relocated)\\s+(?:(?:back|over|out|together)\\s+)?(?:to|from\\s+\\S+(?:\\s+\\S+)?\\s+to)\\s+(.+)$`, 'iu');
const LIVES = new RegExp(`${BEGINS}(?:(?:i|we)\\s+(?:now\\s+)?live\\s+in\\s+(.+?)\\s+now|now\\s+(?:i|we)\\s+live\\s+in\\s+(.+)|(?:i|we)\\s+now\\s+live\\s+in\\s+(.+))${O}$`, 'iu');
const MOVED_RU = new RegExp(`${BEGINS}(?:(?:я|мы)\\s+)?(?:(?:сегодня|вчера|наконец|наконец-то|только что)\\s+)*(?:переехал[аи]?|переезд)\\s+(?:обратно\\s+|снова\\s+)?(?:из\\s+\\S+(?:\\s+\\S+)?\\s+)?в(?:о)?\\s+(.+)$`, 'iu');
const NO_TOWN = new Set([...MONTH_NAMES, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);

/** "to Paris for the weekend", "to Berlin on Netflix", "till Friday", «в Гамбург на выходные»: no home. */
const FOR_A_WHILE = re(`${B}(?:for (?:the|an?|one|two|three|four|five|six|\\d+|some|a few|a couple of) (?:\\p{L}+ )?(?:nights?|days?|weeks?|weekends?|months?|summer|winter|spring|fall|autumn|season|holidays?|vacation|conference|festival|wedding|trip)|till|until|on (?:netflix|tv|screen|holiday|vacation|a (?:trip|visit))|in (?:the|a|my) (?:book|game|film|movie|show|series|novel|dream|sims)|на (?:выходн\\p{L}*|недел\\p{L}*|месяц\\p{L}*|лето|зиму|каникул\\p{L}*|пару|несколько|\\d+)|до (?:понедельника|вторника|среды|четверга|пятницы|субботы|воскресенья|конца))${E}`);

/** The town a phrase begins with: the longest beginning, of three words at most, that is a town. */
function townOf(words: string, isTown: (name: string) => boolean): string | null {
  const some = words.split(/[\s,;:()]+/u).filter(Boolean).slice(0, 3).map((word) => word.replace(/[.!…"»”]+$/u, ''));
  for (let n = some.length; n > 0; n--) {
    const name = some.slice(0, n).join(' ');
    if (!/^\p{Lu}/u.test(name) || NO_TOWN.has(name)) continue;
    if (isTown(name)) return name;
    const other = ru.townSpellings(name).find(isTown);
    if (other) return other;
  }
  return null;
}
/** The same after "в" in Russian: «Гамбург», «Москву», «Тбилиси». */
function townRu(words: string, isTown: (name: string) => boolean): string | null {
  const some = words.split(/[\s,;:()]+/u).filter(Boolean).slice(0, 3).map((word) => word.replace(/[.!…"»”]+$/u, ''));
  for (let n = some.length; n > 0; n--) {
    const name = some.slice(0, n).join(' ');
    for (const one of [name, name.replace(/у$/u, 'а'), name.replace(/ю$/u, 'я')]) {
      const town = ru.townSpellings(one).find(isTown);
      if (town) return town;
    }
  }
  return null;
}

const sentencesOf = (text: string) => text.split(/(?<=[.!?…])\s+|\n+|(?<=[\p{L}\p{N}»"”]):\s+/u).map((one) => one.trim()).filter(Boolean);
/** The newest thing I wrote that `read` makes something of. `may`: a word any such line has; a long diary is read for it first. */
function newest<T>(wrote: Wrote[], since: string, may: RegExp, read: (sentence: string) => T | null): (Wrote & { found: T }) | null {
  let best: (Wrote & { found: T }) | null = null;
  for (const { day, text } of wrote) {
    if (day.slice(0, since.length) <= since.slice(0, day.length) || (best && day <= best.day) || !may.test(text)) continue;
    for (const sentence of sentencesOf(text)) {
      if (sentence.length > 200 || !may.test(sentence) || NOT_SO.test(sentence)) continue;
      const found = read(sentence);
      if (found !== null) best = { day, text: sentence, found };
    }
  }
  return best;
}

/** A word of every line `leaves` and `starts` know. */
const OF_WORK = /left|quit|resigned|lost|laid|fired|let go|sacked|redundant|(?:first|last) day|joined|new (?:job|position|role)|started|began|увол|уш(?:ла|[её]л)|потерял|сократили|последний|новая работа|устроил|наш(?:ла|[её]л)|выш(?:ла|ел)/iu;
/** What I wrote about my work after the day the job my data knows began (`since`, "" when it knows none): that I left it (`at` null), or
 * the new one. */
export function jobNews(wrote: Wrote[], company: string | null, since: string): JobNews | null {
  const same = (at: string) => company !== null && re(`^${called(company)}`).test(at);
  const news = newest(wrote, since, OF_WORK, (sentence) => {
    if (leaves(sentence, company)) return '';
    const at = starts(sentence);
    return at === null || same(at) ? null : at;
  });
  return news && { day: news.day, text: news.text, at: news.found || null };
}

const OF_HOME = /moved|relocated|live|переехал|переезд/iu;
/** The town I wrote I moved to, after the month I came to the home my data knows. */
export function homeNews(wrote: Wrote[], since: string, isTown: (name: string) => boolean): HomeNews | null {
  const news = newest(wrote, since, OF_HOME, (sentence) => {
    if (FOR_A_WHILE.test(sentence)) return null;
    const moved = MOVED.exec(sentence) ?? LIVES.exec(sentence);
    if (moved) return townOf(moved[1] ?? moved[2] ?? moved[3], isTown);
    const ruMoved = MOVED_RU.exec(sentence);
    return ruMoved ? townRu(ruMoved[1], isTown) : null;
  });
  return news && { day: news.day, text: news.text, place: news.found };
}
