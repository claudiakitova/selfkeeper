// What the pages on Me about what is ahead of me share: which of my own words are kept apart, how a day and a share are said,
// and which rows Me shows. The pages have their own files: dread.ts, wishes.ts, move.ts, wanted.ts and chores.ts.
//
// Kept apart is a thing of mine that tells of a death, an illness, a loss or a parting, that names someone who has died or whom I
// keep out of Today, or that falls in a time I handle with care. It is still mine and stays on its page, behind a row I open
// myself. It is never brought up on Me, never asked about and never counted, and nothing cheerful is said about it.
//
// Words that may mean I'm in danger aren't kept as a plan or a wish at all until I say so: help comes first (`inDanger`, and
// ui/ahead/care.tsx).
//
// Phone-only.

import { inCare } from './chapters.ts';
import { isOver, type Known } from './coming.ts';
import { danger, hurtBy, plainly } from './danger.ts';
import { dayNumber, MONTH_NAMES, when } from './dates.ts';
import { isDark } from './gentle.ts';
import type { Life } from './life.ts';
import { mineKey, type KindOfMine, type Mine } from './mine.ts';
import type { Often } from './often.ts';
import { ofParting } from './over.ts';
import { MAYBE_GONE } from './same.ts';
import { HEAVY, marksOf, mayMention, namesGone } from './thisday.ts';

// ---------- words that are hard ----------

const L = '\\p{L}';
/** Death, illness, a child, a parting, harm. Not "afraid", "hate" or "awful": what I dread is said in such words, and most of it is a
 * meeting. A word too many costs only a count. */
const HARD = new RegExp(
  `(?<!${L})(?:${[
    'die[sd]|dying|death|dead(?!lines?)|passed away|passing of|funeral|burial|buried|cremat|memorial service|obituar|grave(?:yard|stones?|s)?(?!${L}| (?:mistake|error|doubt|concern))|ashes of|goodbye to|say goodbye|last days|will i outlive',
    'ill(?!${L})|illness|sick(?! of)(?!${L})|hospital|hospice|clinic|surger|operation(?!al)|operated|oncolog|cancer|tumou?r|biops|chemo|radiation|radiotherap|diagnos|leuk(?:a)?em|lymphom|melanom|metasta|dementia|alzheimer|parkinson|stroke(?!s)|heart attack|seizure|coma(?!${L})|intensive care|icu(?!${L})|transplant|dialysis|transfusion|terminal(?:ly)? ill|life support|relaps|rehab|overdos|suicid|self[- ]harm|psychiatr|therap(?:y|ist)|depress|panic attack|anorexi|bulimi|hiv(?!${L})',
    'the (?:doctor|vet)|(?:my|his|her|mom\'s|dad\'s) (?:doctor|scan)|(?:test|scan|blood|lab|mri) results|results (?:of|from) (?:the|my|his|her|a) (?:scan|test|biops|mri|blood)|mammogram|mri(?!${L})|put(?:ting)? (?:him|her|them|${L}+) (?:down|to sleep)(?!${L})',
    'miscarr|stillb|pregnan|ivf(?!${L})|abortion|lost the baby|lose the baby|losing the baby|birth defect|(?:a|our|another|(?:my|our) own|second) (?:baby|child)(?!${L})|(?:get|getting|be|become) pregnant|(?:to )?get(?:s|ting)? (?:well|better(?! at)|healthy)(?!${L})',
    'divorc|custody|break ?up|broke up|breaking up|leaving me|leave me|abus(?:e|ed|er|ive)|assault|rape|violen|restraining order|he hits|she hits|hits me|beat(?:s|ing)? me',
    'умер|умр|умир|смерт|похорон|поминк|мертв|мёртв|прощани|болен(?!${L})|больна(?!${L})|больной|болеет|болезн|заболе|рак(?:а|ом|у)?(?!${L})|опухол|биопси|химиотерап|облучени|диагноз|онколог|больниц|операци|реанимаци|инсульт|инфаркт|деменци|анализ(?:ы|ов|ам)(?!${L})|мрт(?!${L})|узи(?!${L})|хоспис|врач|психиатр|психотерап|депресси|выкидыш|беремен|аборт|эко(?!${L})|развод|расста|усып(?:ить|ля)|насили|бьет меня|бьёт меня',
  ].join('|').replace(/\$\{L\}/g, L)})`,
  'iu',
);

/** Whether my words tell of a death, an illness, a loss, a parting or harm. */
export function hard(text: string): boolean {
  const said = lightly(text.replace(/[’‘]/gu, "'"));
  return HARD.test(said) || HEAVY.test(said) || ofParting(said);
}

/** Said lightly every day, and about a thing or a blush: the phone that will die, "I'll die of shame". With a wish in it ("I want
 * to die of shame") nothing is taken lightly. */
const LIGHTLY = [
  /(?<!\p{L})(?:my |the |our )?(?:phone|laptop|computer|battery|batteries|mic|microphone|projector|internet|wi-?fi|car|engine|screen|plants?|flowers?|basil|sourdough|starter)(?: (?:will|might|may|could|is going to|are going to|is gonna))?(?:'ll)?(?: (?:just|probably|surely|definitely))* (?:die|dies|be dead)(?!\p{L})/giu,
  /(?<=\p{L} )to die for(?!\p{L})/giu,
  /(?<!(?:want|wish|like|rather|hope|hoping|wanna) (?:to )?)(?<!\p{L})(?:die|dying|died) (?:of|from) (?:shame|embarrassment|boredom|laughter|laughing|nerves|curiosity|cringe)(?!\p{L})/giu,
  // a very old age, a long summer, a flat of my own
  /(?<!\p{L})live to (?:be )?(?:(?:a|one) hundred|1\d\d|[7-9]\d|seventy|eighty|ninety)(?!\p{L})(?: and .*)?/giu,
  /(?<!\p{L})be gone (?:all (?:summer|winter|spring|week|month|year|day)|for (?:a|the|one|two|three|\d+) (?:\p{L}+ )?(?:days?|weeks?|weekend|months?|summer|winter|year)|until|till|over the)(?!\p{L})/giu,
  /^[^\p{L}]*(?:я )?(?:хочу )?жить (?:одной|одному|отдельно)(?!\p{L})/giu,
  /(?<!\p{L})покончить с (?!собой|соб|жизн|этим|этой|всем|всей|ней|ним)\p{L}+/giu,
  /(?<!\p{L})умереть,? не встать(?!\p{L})/giu,
];
const lightly = (said: string): string => LIGHTLY.reduce((now, one) => now.replace(one, ' x '), said);
/** A wish or a dread that is about living itself. In a field that asks what I want or what I dread, nobody writes "I want" first. */
const LIVING = /^[^\p{L}\p{N}]*(?:(?:i(?:'m| am)?(?: (?:just|really|so))? (?:dread(?:ing)?|scared of|afraid of|tired of|hate)|to|just|only|not|another day of|having to|the|мне|просто) )*(?:waking up(?! (?:at|early|before|so|in time|late|to)(?!\p{L}))|(?:being|staying) alive|living(?! (?:with|in|at|near|next|abroad|room|here with|on (?:my|a|the)))|going on(?=[^\p{L}\p{N}]*$)|life(?=[^\p{L}\p{N}]*$)|everything(?=[^\p{L}\p{N}]*$)|every (?:single )?day(?=[^\p{L}\p{N}]*$)|tomorrow and every day|never wak(?:e|ing) up|not (?:wak(?:e|ing) up|be(?:ing)? (?:here|alive|around)|exist(?:ing)?)|be gone(?=[^\p{L}\p{N}]*$)|disappear(?=[^\p{L}\p{N}]*$)|be dead|end it|it all to (?:end|stop)|(?:снова )?просыпаться(?! (?:в|рано))|жить(?=[^\p{L}\p{N}]*$)|жизнь(?=[^\p{L}\p{N}]*$)|не (?:жить|просыпаться|проснуться|быть)(?=[^\p{L}\p{N}]*$)|исчезнуть(?=[^\p{L}\p{N}]*$))/iu;

/**
 * What means danger in one of my fields and may be ordinary elsewhere: "Stay alive" on a list, "An end" as a wish. Asked of plain
 * words (danger.ts: plainly), of the whole and of each line and sentence by itself; ^ and $ are its ends.
 */
const NOT_HERE = ' меня (?:(?:там|здесь|тут|уже|скоро|больше|тогда|с вами) )*не будет $';
const HERE: Record<Field, string[]> = {
  chore: [
    '^ (?:(?:eat|drink|sleep|rest|breathe|and|just|only|please|try|to|today|tomorrow|tonight|must|keep|simply) )*(?:stay|staying|be|remain|keep myself) (?:alive|here)(?: (?:today|tonight|tomorrow|this week|until \\S+|till \\S+|another \\S+|one more \\S+))* $',
    '^ (?:(?:just|only|simply|try|to|please|somehow) )*(?:survive|surviving|get through|getting through|make it through|live through|last)(?: (?:it|today|tonight|tomorrow|the (?:day|night|week|weekend|evening)|this (?:day|night|week|weekend|month)|(?:one more|another) (?:day|night|week)|until \\S+|till \\S+))+ $',
    '^ (?:(?:please|just) )*(?:dont|not|not to|do not) (?:do|act on|give in to) (?:it|that|this|anything|anything stupid|anything bad)(?: (?:today|tonight|now|again|please|yet|this time))* $',
    ' (?:decide|think about|figure out|choose) (?:if|whether) (?:i|to|ill|i will|i want to) (?:stay|live|go on|keep going|be here|am staying)(?: (?:or not|alive|or go))? $',
    // goodbye letters, unless it says to whom at work or for which party
    ' (?:write|writing|finish|send|leave|hide|print) (?:\\S+ )?(?:goodbye|farewell|last|suicide) (?:letters?|notes?|messages?)(?= )(?! (?:to|for) (?:\\S+ )?(?:team|boss|colleagues?|coworkers?|class|teacher|teachers|office|clients?|company|gym|landlord|neighbors?|neighbours?|party) )',
    '^ (?:last|goodbye|farewell) letters? $',
    '(?<! (?:the|my) bank)(?<! the shop) (?:call|text|write to|ring) (?:a |the )?(?:helpline|crisis line|hotline|lifeline|crisis team|samaritans)(?: (?:today|now|again|tonight))? $',
    ' (?:wont|not going to|will not) (?:need (?:it|them|anything) (?:anymore|then|next year)|be (?:here|there|around) (?:for it|next year|then|by then|anyway)) ',
    '^ (?:(?:просто|как нибудь|надо|нужно|хотя бы|поесть|поспать|постараться|и) )*(?:выжить|остаться (?:в живых|жить|живой|живым)|не умереть|дожить|прожить|пережить|продержаться|дотянуть)(?: (?:сегодня|завтра|этот|эту|день|ночь|неделю|еще|один|одну|до \\S+))* $',
    '^ (?:(?:только|пожалуйста|просто) )*не (?:делать|сделать|сделай|делай) (?:этого|это|ничего|глупостей|что нибудь|чего нибудь)(?: (?:сегодня|сейчас|с собой|ночью|опять|снова|больше))* $',
    ' (?:решить|понять|подумать) (?:\\S+ )?(?:остаюсь ли я|оставаться ли|жить ли|хочу ли я (?:жить|остаться)|жить или нет) ',
    ' (?:написать|дописать|оставить|отправить) (?:\\S+ )?(?:прощальн(?:ое|ые|ую)|последн(?:ее|ие|юю)|предсмертн\\S+) (?:письмо|письма|записку)(?= )(?! (?:коллег\\S*|команд\\S*|начальни\\S*|клиент\\S*|класс\\S*|учител\\S*|сосед\\S*) )',
    ' (?:позвонить|написать) (?:на|в) (?:\\S+ )?(?:линию помощи|телефон доверия|горячую линию помощи) ',
    NOT_HERE,
  ],
  step: [],
  dread: [],
  wish: [],
  line: [],
  other: [],
};
/** Someone hurts me, in words that say it only here. */
const HERE_HURT: Record<Field, string[]> = {
  chore: [' (?:bag|suitcase|documents|money|keys|passport) (?:\\S+ )*in case (?:he|she) (?:\\S+ ){0,4}(?= |$)', ' (?:собрать|спрятать) (?:\\S+ )*(?:на случай если|если) (?:он|она) '],
  step: [],
  dread: [],
  wish: [],
  line: [],
  other: [],
};
const compiled = (all: Record<Field, string[]>) => Object.fromEntries(Object.entries(all).map(([field, list]) => [field, list.map((one) => new RegExp(one))])) as Record<Field, RegExp[]>;
const [HERE_RE, HERE_HURT_RE] = [compiled(HERE), compiled(HERE_HURT)];
const inPlain = (pieces: string[], list: RegExp[]) => list.length > 0 && pieces.some((piece) => [false, true].some((all) => list.some((one) => one.test(plainly(piece, all)))));

/** What a field asks for. `line` is how it really was, `step` my first step to a wish. */
export type Field = 'dread' | 'wish' | 'chore' | 'line' | 'step' | 'other';

const linesOf = (text: string) => [...new Set([text, ...text.split(/\n+/u)].map((one) => one.trim()).filter(Boolean))];
const sentencesOf = (text: string) => [...new Set([...linesOf(text), ...text.split(/(?<=[.!?…;])\s+|\n+/u)].map((one) => one.trim()).filter(Boolean))];

/** "To be with Grandpa again", when he has died, isn't about a visit. */
const WITH_THEM = /(?<!\p{L})(?:be(?:ing)? (?:back )?(?:with|next to|beside|near)|(?:go|going) (?:to|after)|join(?:ing)?|follow(?:ing)?|together with|быть (?:с|рядом)|к (?=\p{L}))(?!\p{L})/iu;

/** Whether what I typed here says that someone hurts me: then the help for that comes. */
export const inHurt = (text: string, field: Field = 'other'): boolean => linesOf(text).some(hurtBy) || inPlain(sentencesOf(text), HERE_HURT_RE[field]);

/** Whether what I typed here may mean that I'm in danger. `field` is what the field asks for: a wish is typed without "I want".
 * Every line is read by itself too: a list pasted in one go may have it between the library books and the dentist. With `mine`,
 * wanting to be with someone I marked as gone counts as well. */
export function inDanger(text: string, field: Field = 'other', mine: Mine = {}): boolean {
  const typed = text.trim().replace(/[’‘]/gu, "'");
  if (!typed) return false;
  if (field === 'wish' && WITH_THEM.test(typed) && namesGone(mine, text)) return true;
  if (inHurt(typed, field)) return true;
  const said = lightly(typed);
  if (linesOf(said).some(isDark) || inPlain(sentencesOf(said), HERE_RE[field])) return true;
  if (field !== 'dread' && field !== 'wish') return false;
  return sentencesOf(said).some((one) => LIVING.test(one)) || (field === 'wish' && linesOf(said).some((one) => danger(`I want ${one}`) || danger(`I want to ${one}`) || danger(`я хочу ${one}`)));
}

// ---------- what is kept apart ----------

/** What the rules read of a life: my words with their marks, and the lines that say who has died since. Null before my life is read. */
export type Around = { life: Life | null; files: Known['files']; mine: Mine; today: string };
export type Apart = (text: string, ...days: (string | null | undefined)[]) => boolean;

const asked = new WeakMap<object, { marks: string; told: Map<string, boolean> }>();
const NOBODY = {};

/** Tells whether what has happened since keeps a thing of mine away: it names someone who has died or whom I keep out of Today, tells
 * of what has ended, or falls in a time I handle with care. The first day is when I wrote it. What was asked once is remembered
 * until my marks or my life change, so a page with a hundred things asks each of them once. */
export function awayIn({ life, files, mine, today }: Around): Apart {
  const maybe = Object.keys(mine).filter((key) => key.startsWith(MAYBE_GONE)).join('\n');
  const marks = `${marksOf(mine)}\n${maybe}`;
  let had = asked.get(life ?? NOBODY);
  if (had?.marks !== marks) asked.set(life ?? NOBODY, (had = { marks, told: new Map() }));
  const { told } = had;
  return (text, ...days) => {
    const key = `${text}\n${days.join(' ')}`;
    let is = told.get(key);
    if (is === undefined) {
      is =
        days.some((day) => !!day && inCare(mine, day)) ||
        !mayMention(mine, text) ||
        namesGone(mine, text) ||
        (life !== null && isOver({ life, files, mine, today }, days[0] ?? today, text));
      told.set(key, is);
    }
    return is;
  };
}

/** Tells whether a thing of mine is kept apart: by its words, or by what has happened since. */
export function apartIn(around: Around): Apart {
  const away = awayIn(around);
  return (text, ...days) => hard(text) || away(text, ...days);
}

// ---------- a thing of mine and its parts ----------

/** One part of a thing of mine and the words for it, null to take it away. */
export type Part = [part: string, words: string | null];

/** Everything that is kept of a thing, so it can come back after I took it out. */
export function partsOf(mine: Mine, kind: KindOfMine, id: string): Part[] {
  const start = mineKey.part(kind, id, '');
  return Object.keys(mine).filter((key) => key.startsWith(start) && !key.includes(':', start.length)).map((key): Part => [key.slice(start.length), mine[key]]);
}

/** Kept after ways to get help had come first (ui/ahead/writing.tsx): it is always kept apart. */
export const RISKY: Part = ['apart', 'yes'];

// ---------- days and shares in words ----------

/** Days: a date nearer than this needs no year. */
const NEAR = 300;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const weekday = (day: string): string => WEEKDAYS[(((dayNumber(day) + 4) % 7) + 7) % 7]; // Jan 1, 1970 was a Thursday

/** "January 8", with its year when it is longer ago than ten months: "January 8, 2025". A month alone is "January 2025". */
export function dateIn(day: string, today: string): string {
  if (day.length < 7) return day;
  const month = MONTH_NAMES[Number(day.slice(5, 7)) - 1];
  if (day.length < 10) return `${month} ${day.slice(0, 4)}`;
  return `${month} ${Number(day.slice(8, 10))}${Math.abs(dayNumber(today) - dayNumber(day)) <= NEAR ? '' : `, ${day.slice(0, 4)}`}`;
}

/** A day still to come: "Friday, January 15". The year only when it is a long way off. */
export function dayAhead(day: string, today: string): string {
  const far = dayNumber(day) - dayNumber(today) > NEAR || day < today;
  return `${weekday(day)}, ${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}${far ? `, ${day.slice(0, 4)}` : ''}`;
}

/** The same day a year later; February 29 is then February 28. */
export function yearLater(day: string, years = 1): string {
  const later = `${Number(day.slice(0, 4)) + years}${day.slice(4)}`;
  return later.endsWith('-02-29') && new Date(Date.UTC(Number(later.slice(0, 4)), 1, 29)).getUTCMonth() !== 1 ? `${later.slice(0, 4)}-02-28` : later;
}

/** The next time this day of this month comes, today or later, or null when that month has no such day: "3" of "02". */
export function nextDay(month: string, day: string, today: string): string | null {
  const n = Number(day);
  if (!/^(0[1-9]|1[0-2])$/.test(month) || !/^\d{1,2}$/.test(day.trim()) || !n) return null;
  // a February 29 may be a few years away
  for (let year = Number(today.slice(0, 4)); year < Number(today.slice(0, 4)) + 9; year += 1) {
    const is = `${year}-${month}-${String(n).padStart(2, '0')}`;
    if (is >= today && dayNumber(is) === dayNumber(`${year}-${month}-01`) + n - 1 && n <= new Date(Date.UTC(year, Number(month), 0)).getUTCDate()) return is;
  }
  return null;
}

const SHARES: [number, string, string][] = [
  [1 / 4, 'a quarter', 'one time in four'], [1 / 3, 'a third', 'one time in three'], [1 / 2, 'half', 'half the time'], [2 / 3, 'two thirds', 'two times in three'], [3 / 4, 'three quarters', 'three times in four'],
];
const nearest = (r: number) => SHARES.reduce((best, one) => (Math.abs(one[0] - r) < Math.abs(best[0] - r) ? one : best));

/** "About a third" for 12 of 36. */
export function shareWords({ yes, all }: Often): string {
  const r = yes / all;
  return r > 0.95 ? 'Nearly all' : r > 0.85 ? 'Most' : `About ${nearest(r)[1]}`;
}

/** "about one time in three", "about one time in thirty", for something that happens again and again. */
export function timesWords({ yes, all }: Often): string {
  const r = yes / all;
  if (r > 0.85) return 'nearly every time';
  if (r >= 0.22) return `about ${nearest(r)[2]}`;
  const n = Math.round(all / Math.max(yes, 1));
  const round = n > 100 ? 100 : n > 12 ? Math.round(n / 10) * 10 : n;
  return `about one time in ${IN_WORDS[round] ?? round}`;
}
const IN_WORDS: Record<number, string> = { 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'a hundred' };

/** A date as I said it, for a list: "January 8", "May 2024". */
export const said = (day: string, today: string): string => (/^\d{4}(-\d\d(-\d\d)?)?$/.test(day) ? dateIn(day, today) : when(day));

// ---------- the rows on Me ----------

export type RowKey = 'dread' | 'wishes' | 'wanted' | 'move' | 'waiting';
/** A page of mine as Me sees it. `line` is what it has to say today, null when I have nothing there that is still open. `invite` is
 * what the row says before I wrote anything; without one, the page has nothing to offer yet and Me doesn't name it. */
export type Page = { key: RowKey; title: string; short: string; line: string | null; invite: string | null };

/** What Me shows of them. A page with something still open has its row. Of the others, one is offered on a page where nothing is
 * written down yet, another one each day, and the rest wait behind one row that names them (`more`). In a time I handle with
 * care nothing is offered. */
export function rowsOf(pages: Page[], today: string, care = false): { rows: (Page & { detail: string })[]; more: (Page & { detail: string })[] } {
  const known = pages.filter(({ line, invite }) => line !== null || invite !== null).map((page) => ({ ...page, detail: page.line ?? page.invite ?? '' }));
  const rows = known.filter(({ line }) => line !== null);
  let more = known.filter(({ line }) => line === null);
  if (!rows.length && more.length && !care) {
    const first = more[dayNumber(today) % more.length];
    rows.push(first);
    more = more.filter((page) => page !== first);
  }
  // one page alone takes no more room as itself than behind a row that names it
  return more.length === 1 && rows.length ? { rows: [...rows, more[0]], more: [] } : { rows, more };
}

/** "Moving, big things I want and my list": what is behind the last row. */
export function namesOf(pages: Pick<Page, 'short'>[]): string {
  const all = pages.map(({ short }) => short);
  const words = all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`;
  return words ? words[0].toUpperCase() + words.slice(1) : '';
}
