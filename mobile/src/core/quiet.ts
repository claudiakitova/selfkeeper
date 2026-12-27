// "A big theme that went quiet": something that filled my searches, posts and notes for two years, and then stopped. The
// last thing I wrote about it, "Pick it up again" with a day, and "Let it rest", which never brings it up again.
//
// Counted on the first of every month. Big: among the 15 biggest themes of the last 24 calendar months, in at
// least EIGHT of them and in both years. Quiet: not among the 15 biggest of the last three; the one that is shown wasn't there
// at all, in my messages either. Big again: among the 15 biggest of the half year around the same date a year later (months
// 10 to 15). Each quiet spell counts once, and only when that later time is over. What sleeps every winter (a garden, skis)
// isn't quiet: the same three months were empty a year before too.
//
// Messages don't make a theme big (each chat's copy begins at its own time) but they can say it isn't quiet. And a copy that ends in
// June doesn't make a theme quiet in July: every source that told of it has to reach that far. Nor does another language: the
// words of the themes are English and Russian, and knitting can go on in German (elsewhere).
//
// A theme can go quiet because of something hard. So nothing is said when it stopped in or near a time I handle with care, in a month
// of low moods, near a death, a parting or an injury in my own lines, or the end of a chat with someone who has died or whom I
// keep out of Today, or when my last lines about it name one of them. The person isn't told that something was held back.
//
// Phone-only.

import { hard } from './ahead-me.ts';
import { inCare } from './chapters.ts';
import { isOver, type Known } from './coming.ts';
import { addDays, dayNumber, MONTH_NAMES, monthTitle, when } from './dates.ts';
import type { Life, Note } from './life.ts';
import { mineKey, said, saidUnder, thingsOf, type Mine } from './mine.ts';
import { forAnyone } from './onscreen.ts';
import { often, type Often } from './often.ts';
import { ofParting } from './over.ts';
import { shortName } from './person.ts';
import type { FileLife } from './readers.ts';
import { hardMonth } from './surprise.ts';
import { inSentence, themeOf, themesIn, type Theme } from './themes.ts';
import { HEAVY, mayMention, namesGone, speaksToday } from './thisday.ts';
import { addMonths, dateLabel, STALE } from './today.ts';
import { tongueOf } from './tongues.ts';

const BIGGEST = 15;
const OVER = 24; // months a theme is big in
const EIGHT = 8; // of them it came up in, at least: twice in two years isn't a theme
const LAST = 3; // months it is quiet in
const MOST_A_MONTH = 8; // lines: one wild month doesn't make a theme big
const HALF_YEAR = 6;

const ord = (month: string): number => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const monthOf = (n: number): string => `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;

/** A line of mine about a theme. `to`: whom I wrote it to, by the name People has, or ''. `kind`: 'message', 'search' or what it is. */
export type ThemeLine = { day: string; kind: 'message' | 'search' | 'post' | 'note' | 'diary' | 'comment' | 'AI chat' | 'plan'; to: string; text: string };
type Came = {
  /** month → lines that make it big */
  size: Map<number, number>;
  /** the source → its months */
  from: Map<string, Set<number>>;
  /** everything of mine about it, messages too, as it was found */
  lines: ThemeLine[];
};
/** What a life says of every theme: the slow part, worked out once (gather). */
export type Themes = {
  came: Map<string, Came>;
  reach: Map<string, string>;
  first: number;
  /** month → my searches in other languages than the list of themes has, and all whose language can be told */
  other: Map<number, [other: number, all: number]>;
};

/** The last day each source is known to reach: a copy with my chats up to November has my posts up to November too, even when
 * I wrote none since May. */
function reaches(files: Pick<FileLife, 'gave' | 'held'>, today: string): Map<string, string> {
  const out = new Map<string, string>();
  const see = (what: string, day: string) => {
    const at = day > today ? today : day;
    if (at > (out.get(what) ?? '')) out.set(what, at);
  };
  const ahead = new Set(['calendar events', 'notes of my own']); // these have days still to come
  for (const has of files.gave.values()) {
    const last = [...has].reduce((day, [what, [, end]]) => (!ahead.has(what) && end > day ? end : day), '');
    for (const what of has.keys()) if (last) see(what, last);
  }
  for (const [what, { last }] of files.held) if (!ahead.has(what)) see(what, last);
  return out;
}

const OWN = 'my own'; // notes written here: they reach today
/** Notes these pages wrote themselves: a plan to pick the cello up isn't the cello. */
const byUs = ({ id }: Pick<Note, 'id'>) => id.startsWith('theme:') || id.startsWith('shifted:');
const dated = (day: string) => /^\d{4}-\d\d/.test(day);
const inOrder = (lines: ThemeLine[]) => lines.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));

/** Puts a line under each theme it is about. `source`: what makes a theme big, or null for what only says it isn't quiet. */
function put(themes: Themes, source: string | null, line: ThemeLine): readonly string[] {
  const month = ord(line.day);
  if (source && month < themes.first) themes.first = month;
  const ids = themesIn(line.text);
  for (const id of ids) {
    let one = themes.came.get(id);
    if (!one) themes.came.set(id, (one = { size: new Map(), from: new Map(), lines: [] }));
    one.lines.push(line);
    if (!source) continue;
    one.size.set(month, (one.size.get(month) ?? 0) + 1);
    const months = one.from.get(source);
    if (months) months.add(month);
    else one.from.set(source, new Set([month]));
  }
  return ids;
}

/** Reads everything of mine in my copies for its themes, a step at a time. */
export function* gather(files: FileLife, today: string): Generator<void, Themes> {
  const themes: Themes = { came: new Map(), reach: reaches(files, today), first: Infinity, other: new Map() };
  const add = (source: string | null, day: string, kind: ThemeLine['kind'], text: string, to = '') => {
    if (dated(day) && day <= today && text) put(themes, source, { day, kind, to, text });
  };
  let n = 0;
  for (const [month, queries] of files.searches) {
    let [other, told] = [0, 0];
    for (const query of queries.keys()) {
      if (++n % EVERY === 0) yield;
      add('searches', month, 'search', query);
      const found = tongueOf(query);
      if (!found) continue;
      told += 1;
      if ('tongue' in found && found.tongue !== 'en' && found.tongue !== 'ru') other += 1;
    }
    if (dated(month)) themes.other.set(ord(month), [other, told]);
  }
  for (const [source, day, kind, text, to] of otherLines(files)) {
    if (++n % EVERY === 0) yield;
    add(source, day, kind, text, to);
  }
  for (const { lines } of themes.came.values()) {
    inOrder(lines);
    yield;
  }
  return themes;
}
const EVERY = 200; // lines read in one step

/** Everything but my searches. Without a source a line can only say that a theme isn't quiet. */
function* otherLines(files: FileLife): Generator<[source: string | null, day: string, kind: ThemeLine['kind'], text: string, to?: string]> {
  // which of two diaries, or of two AIs, a line is from isn't kept with it
  const only = (what: string, others: string[]) => (others.some((other) => files.read.has(other)) ? null : what);
  const [chats_, diary] = [only('AI chats', ['chats with Claude', 'chats with Gemini']), only('mood diary days', ['Journal entries', 'Day One entries', 'Journey entries'])];
  for (const chats of files.asked.values()) for (const [day, title] of chats) yield [chats_, day, 'AI chat', title];
  for (const posts of files.posts.values()) for (const [day, where, text] of posts) yield [`${where} posts`, day, 'post', text];
  for (const some of files.notes.values()) for (const [day, title, note] of some) yield [OWN, day, 'note', note ? `${title}. ${note}` : title];
  for (const lines of files.diary.values()) for (const [day, text] of lines) yield [diary, day, 'diary', text];
  for (const lines of files.kept.values()) for (const [day, text] of lines) yield ['Keep notes', day, 'note', text];
  for (const lines of files.stories.values()) for (const [day, text] of lines) yield ['Instagram stories', day, 'post', text];
  for (const lines of files.comments.values()) for (const [day, where, text] of lines) yield [`${where} comments`, day, 'comment', text];
  for (const lines of files.calendar.values()) for (const [day, title] of lines) yield [null, day, 'plan', title];
  for (const lines of files.did.values()) for (const [day, , what] of lines) yield [null, day, 'plan', what];
  for (const [month, spent] of files.hours) for (const what of spent.keys()) yield [null, month, 'plan', what];
  for (const [day, person, , reply] of files.replies) yield [null, day, 'message', reply, person];
  // others' lines go by empty, so that they count as read
  for (const [day, chat, by, text] of files.said) yield [null, day, 'message', by ? '' : text, chat];
}

/** The same with what I wrote here: my notes and my lines about a day. `from` stays as it is, so it can be used again. */
export function withMine(from: Themes, notes: readonly Note[], mine: Mine, today: string): Themes {
  const own: Themes = { ...from, came: new Map() };
  for (const note of notes) {
    if (dated(note.date) && note.date <= today && !byUs(note) && !note.removed) put(own, OWN, { day: note.date, kind: 'note', to: '', text: note.note ? `${note.title}. ${note.note}` : note.title });
  }
  for (const [key, words] of Object.entries(mine)) if (key.startsWith('day:') && dated(key.slice(4))) put(own, null, { day: key.slice(4, 14), kind: 'note', to: '', text: words });
  const came = new Map(from.came);
  for (const [id, more] of own.came) {
    const had = from.came.get(id);
    if (!had) { came.set(id, { ...more, lines: inOrder(more.lines) }); continue; }
    const size = new Map(had.size);
    for (const [month, k] of more.size) size.set(month, (size.get(month) ?? 0) + k);
    const sources = new Map(had.from);
    for (const [source, months] of more.from) sources.set(source, new Set([...(sources.get(source) ?? []), ...months]));
    came.set(id, { size, from: sources, lines: inOrder([...had.lines, ...more.lines]) });
  }
  return { ...own, came };
}

// ---------- big, quiet, big again ----------

type Sizes = { of: (id: string, from: number, until: number) => number; months: (id: string, from: number, until: number) => number; among: (id: string, from: number, until: number) => boolean };
/** Sizes over any run of months (both ends counted), and whether a theme is among the biggest of it. */
function sizes({ came }: Themes): Sizes {
  const of = (id: string, from: number, until: number) => {
    const size = came.get(id)!.size;
    let sum = 0;
    for (let month = from; month <= until; month++) sum += Math.min(MOST_A_MONTH, size.get(month) ?? 0);
    return sum;
  };
  const months = (id: string, from: number, until: number) => [...came.get(id)!.size.keys()].filter((month) => month >= from && month <= until).length;
  const all = new Map<string, number[]>();
  const among = (id: string, from: number, until: number) => {
    const key = `${from}-${until}`;
    let sorted = all.get(key);
    if (!sorted) all.set(key, (sorted = [...came.keys()].map((one) => of(one, from, until)).sort((a, b) => b - a)));
    const mine = of(id, from, until);
    return mine > 0 && mine >= (sorted[BIGGEST - 1] ?? 0);
  };
  return { of, months, among };
}

/** The last whole month a theme's own sources reach: those that told of it in the two years before `at`. */
function knownUntil({ came, reach }: Themes, id: string, at: number, today: string): number {
  let until = ord(today) - 1;
  for (const [source, months] of came.get(id)!.from) {
    if (source === OWN || ![...months].some((month) => month >= at - OVER && month < at)) continue;
    const day = reach.get(source) ?? monthOf(Math.max(...months));
    const whole = Number(day.slice(8, 10) || '1') >= 25 ? ord(day) : ord(day) - 1;
    if (whole < until) until = whole;
  }
  return until;
}

const isBig = (all: Sizes, id: string, at: number) =>
  all.among(id, at - OVER, at - 1) && all.months(id, at - OVER, at - 1) >= EIGHT && all.months(id, at - OVER, at - OVER / 2 - 1) > 0 && all.months(id, at - OVER / 2, at - 1) > 0;
const IN_OTHER = 0.25;
const MORE = 0.15;
/** Whether I search more in another language than I did: then a theme may go on there, under a word the list doesn't have. */
function elsewhere({ other }: Themes, at: number): boolean {
  const share = (from: number, until: number) => {
    let [some, all] = [0, 0];
    for (let month = from; month <= until; month++) { some += other.get(month)?.[0] ?? 0; all += other.get(month)?.[1] ?? 0; }
    return all ? some / all : 0;
  };
  const now = share(at - HALF_YEAR, at - 1);
  return now >= IN_OTHER && now - share(at - OVER, at - HALF_YEAR - 1) >= MORE;
}
/** Empty in the same months a year before: it sleeps every year. */
const sleeps = (all: Sizes, id: string, at: number) => !all.among(id, at - 12 - LAST, at - 12 - 1);

/** How often a big theme that went quiet was big again a year later, in my own past. Null while there are too few. */
export function cameBack(themes: Themes, mine: Mine, today: string): Often | null {
  const all = sizes(themes);
  let [quiet, again] = [0, 0];
  for (const id of themes.came.keys()) {
    let last = -Infinity; // the last first of a month it was quiet on
    for (let at = themes.first + OVER; at <= ord(today); at++) {
      if (all.among(id, at - LAST, at - 1) || sleeps(all, id, at)) continue;
      const fresh = at - last > HALF_YEAR;
      last = at;
      const later = at + 14; // months 10 to 15 after it, the last of them
      if (!fresh || !isBig(all, id, at) || (!themeOf(id)?.everywhere && elsewhere(themes, at)) || knownUntil(themes, id, at, today) < later || inCare(mine, monthOf(at - LAST))) continue;
      quiet += 1;
      if (all.among(id, at + 9, later)) again += 1;
    }
  }
  return often(again, quiet);
}

// ---------- why it stopped ----------

/** Things that stop a hand, a leg or a life. A cello that stopped with a broken wrist isn't brought up. In a chat, where such
 * words come up about anyone and anything ("split up the bill", "my phone died"), only in so many words. */
const LIMB = 'arms?|wrists?|hands?|fingers?|thumb|legs?|ankles?|foot|knees?|shoulders?|collarbone|hip|ribs?|back|elbow';
const FAMILY = 'dad|mom|mum|father|mother|grandpa|grandma|brother|sister|husband|wife|son|daughter|best friend';
const FAMILY_RU = 'папа|мама|отец|мать|дедушка|бабушка|дед|брат|сестра|муж|жена|сын|дочь|друг|подруга';
const SAID = [
  `funeral|passed away|my (?:${FAMILY}) (?:has |just )?died|miscarr\\p{L}*|(?:broke|broken|fractured|sprained|tore|dislocated|injured|hurt) my (?:left |right )?(?:${LIMB})|my (?:broken|injured|sprained|fractured) (?:${LIMB})|in a cast`,
  '(?:i am|i\'m|he is|she is|he\'s|she\'s|was) in (?:the )?hospital|(?:my|after) (?:the )?surgery|we (?:just |finally )?(?:broke|split) up|(?:we\'re|we are|i\'m|i am) getting (?:a )?divorced?|left me for',
  `похорон\\p{L}*|(?:${FAMILY_RU}) умер(?:ла)?|(?:я|мы|он|она) (?:\\p{L}+ )?в больнице|после операции|мне сделали операцию|(?:сломал|вывихнул|повредил)[аи]? (?:себе |правую |левую )?(?:руку|ногу|палец|запястье|ключицу|ребро|плечо|колено|лодыжку|спину)|в гипсе|мы (?:расстались|развелись|разводимся)`,
].join('|');
const WROTE = `${SAID}|${[
  `(?:${FAMILY}) died|in (?:the )?hospital|surgery|operation on my|chemo\\p{L}*|diagnos\\p{L}*|concussion|physio\\p{L}*|can't (?:play|run|walk) anymore|had to (?:sell|stop|quit|give up)`,
  // as people write it down when they can't say it: "She is gone. I held her hand.", "It has a name now. MS."
  `(?:(?:s?he|${FAMILY}) is|s?he's) gone|held (?:her|his) hand|heartbeat|has a name now|(?:the|his|her) wake|eulog\\p{L}*|(?:the|his|her) ashes|without (?:him|her|${FAMILY})|goodbye letters?`,
  "moved out|lost my job|laid off|let me go|last day at(?! the)|(?:they|he|she) closed the (?:studio|office|shop|company|place)",
  'умер(?:ла|ли)?|(?:в|из) больниц\\p{L}*|операци(?:я|ю|и)|химиотерап\\p{L}*|диагноз\\p{L}*|перелом\\p{L}*|травм\\p{L}*|пришлось (?:продать|бросить)',
  'девять дней|сорок дней|кладбищ\\p{L}*|не стало|съехал[аи]?|уволили|потерял[аи]? работу|без (?:мамы|папы|него|не[её])',
].join('|')}`;
const [SAID_RE, WROTE_RE] = [SAID, WROTE].map((words) => new RegExp(`(?<!\\p{L})(?:${words})(?!\\p{L})`, 'iu'));
const straight = (text: string) => text.replace(/[’‘]/gu, "'");
/** In my chats and searches, only what can't mean anything else. */
const hardSaid = (text: string) => SAID_RE.test(straight(text));
/** In what I wrote down myself. */
const isHard = (text: string) => WROTE_RE.test(straight(text)) || HEAVY.test(text) || ofParting(text);

/** `now`: the day it is for me, when my life is read from another one (the made-up life ended a while ago). My answers have that day. */
type At = Known & { themes: Themes; now?: string };
/** Whether a theme stopped at a hard time, or was someone's I don't bring up: then nothing is said of it. */
function stoppedHard({ life, files, mine, themes }: At, id: string, last: string): boolean {
  const [from, until] = [addMonths(`${last.slice(0, 7)}-01`, -1), addMonths(`${last.slice(0, 7)}-28`, LAST)];
  // of my moods only the month it stopped in: in five months nearly everyone has a low one
  if (hardMonth(life, files, mine, last.slice(0, 7))) return true;
  for (let month = ord(from); month <= ord(until); month++) if (inCare(mine, monthOf(month))) return true;
  if (life.people.some((person) => person.last >= from && person.last <= until && !speaksToday(mine, person.name))) return true;
  const near = (day: string) => day >= from && day <= until;
  for (const [day, , , reply] of files.replies) if (near(day) && hardSaid(reply)) return true;
  for (const [day, , by, text] of files.said) if (!by && near(day) && hardSaid(text)) return true;
  for (let month = ord(from); month <= ord(until); month++) {
    const key = monthOf(month);
    const view = life.months.get(key);
    const mineThen = [...(view?.notes ?? []).map(({ title, note }) => `${title}. ${note}`), ...[...(view?.diary ?? []), ...(view?.kept ?? []), ...(view?.calendar ?? [])].map(([, text]) => text), ...(view?.posts ?? []).map(([, , text]) => text)];
    if (mineThen.some(isHard) || [...(files.searches.get(key)?.keys() ?? [])].some(hardSaid)) return true;
  }
  // what I wrote down on the pages about what is ahead of me, and beside a day: "Mom's funeral" among my dreads is a line of mine too
  for (const kind of ['dread', 'wish', 'chore', 'toself'] as const) for (const { parts } of thingsOf(mine, kind)) if ([parts.on, parts.day].some((day) => !!day && near(day)) && [parts.text, parts.line].some((text) => !!text && (isHard(text) || hard(text)))) return true;
  if (saidUnder(mine, 'day:').some(([day, text]) => near(day) && isHard(text))) return true;
  // "duets with Dad": the last year of it names someone who has died or whom I keep out, or was with them, or tells itself why it stopped
  const year = addMonths(`${last.slice(0, 7)}-01`, -12);
  return themes.came.get(id)!.lines.some(({ day, to, text }) => day >= year && (namesGone(mine, text) || !mayMention(mine, text) || (to !== '' && !speaksToday(mine, to)) || isHard(text)));
}

// ---------- the one to show ----------

export type Bar = { key: string; title: string; n: number };
export type QuietTheme = {
  theme: Theme;
  /** the last month I had anything of it */
  since: string;
  bars: Bar[];
  /** the last thing I wrote about it that can be shown */
  last: ThemeLine | null;
  /** the day my copies of it end, when that isn't this month */
  until: string | null;
  size: number;
};

/** The days or months a theme came up in each half year up to now, five of them. Searches know only their month. */
function halves({ came }: Themes, id: string, at: number): Bar[] {
  const months = new Set([...came.get(id)!.size.keys(), ...came.get(id)!.lines.map(({ day }) => ord(day))]);
  const half = Math.floor((at - 1) / HALF_YEAR);
  return Array.from({ length: 5 }, (_, i) => half - 4 + i).map((one) => {
    const year = Math.floor((one * HALF_YEAR) / 12);
    return { key: String(one), title: `${one % 2 ? 'Late' : 'Early'} ${year}`, n: Array.from({ length: HALF_YEAR }, (_, i) => one * HALF_YEAR + i).filter((month) => months.has(month)).length };
  });
}

const TRIED = 25;
/** The latest line of mine that may be shown, in words before a search. */
function lastLine(at: At, id: string, since: string): ThemeLine | null {
  const { mine } = at;
  const from = addMonths(`${since}-01`, -OVER);
  const lines = at.themes.came.get(id)!.lines.filter(({ day, kind }) => day >= from && kind !== 'plan');
  const may = ({ day, to, text, kind }: ThemeLine) => text.length <= 300 && !inCare(mine, day) && (!to || speaksToday(mine, to)) && forAnyone(mine, text) && (kind === 'search' || !isOver(at, day, text));
  const wrote = lines.filter(({ kind }) => kind !== 'search' && kind !== 'AI chat').slice(-TRIED).reverse().find(may);
  // what I searched for later than half a year after my last words says more of when it stopped
  return wrote ?? lines.filter(({ kind }) => kind === 'search').slice(-TRIED).reverse().find(may) ?? null;
}

/** The big themes that are quiet now, the biggest first, without those I let rest. The slow part is `gather`. */
export function quietNow(at: At): QuietTheme[] {
  const { themes, mine, today } = at;
  if (themes.first === Infinity) return [];
  const all = sizes(themes);
  const out: QuietTheme[] = [];
  for (const [id, { lines }] of themes.came) {
    const theme = themeOf(id);
    if (!theme) continue;
    const now = Math.min(ord(today), knownUntil(themes, id, ord(today), today) + 1);
    if (now < ord(addMonths(today, -STALE)) || now - OVER < themes.first || !isBig(all, id, now) || sleeps(all, id, now) || (!theme.everywhere && elsewhere(themes, now))) continue;
    const latest = lines[lines.length - 1].day;
    if (ord(latest) >= now - LAST) continue; // not once, in my messages either
    const since = latest.slice(0, 7);
    if (marked(mine, id, since, at.now ?? today) === 'over' || stoppedHard(at, id, latest)) continue;
    out.push({ theme, since, bars: halves(themes, id, now), last: lastLine(at, id, since), until: now < ord(today) ? monthOf(now - 1) : null, size: all.of(id, now - OVER, now - 1) });
  }
  return out.sort((a, b) => b.size - a.size || (a.theme.id < b.theme.id ? -1 : 1));
}

// ---------- what I said about it ----------

const doneKey = (id: string) => mineKey.part('theme', id, 'done');
const againKey = (id: string) => mineKey.part('theme', id, 'again');
const A_DAY = /^\d{4}-\d\d-\d\d$/;

/** `open`: I haven't said anything. `again`: on that day. `done`: said today. `over`: it doesn't come up. */
function marked(mine: Mine, id: string, since: string, today: string): 'open' | 'again' | 'done' | 'over' {
  const done = said(mine, doneKey(id));
  if (done) return done === today ? 'done' : 'over';
  const again = said(mine, againKey(id));
  if (!again || !A_DAY.test(again) || again.slice(0, 7) <= since) return 'open'; // it came back since, and went quiet anew
  return again >= today ? 'again' : 'over';
}

export type Marked = { state: 'open' | 'again' | 'done'; day: string | null };
export function markOf(mine: Mine, { theme, since }: Pick<QuietTheme, 'theme' | 'since'>, today: string): Marked {
  const state = marked(mine, theme.id, since, today);
  return { state: state === 'over' ? 'done' : state, day: state === 'again' ? said(mine, againKey(theme.id)) : null };
}

/** The one for My story: one I'm picking up again, or else the biggest. One at a time, and none on the day I let one rest: I was told it won't come up, and the next one can wait. */
export function oneQuiet(all: readonly QuietTheme[], mine: Mine, today: string): QuietTheme | null {
  const said_ = all.find((one) => markOf(mine, one, today).state !== 'open');
  if (said_) return markOf(mine, said_, today).state === 'done' ? null : said_;
  return all[0] ?? null;
}

/** What "Pick it up again" on a day writes: my mark, and a plan of mine that Today and My 2027 show like any other. */
export function pickUp(theme: Theme, day: string): { marks: [key: string, words: string][]; note: Note } {
  return { marks: [[againKey(theme.id), day]], note: { id: `theme:${theme.id}:${day}`, date: day, title: `${theme.name} again`, note: '' } };
}
export const planId = (id: string, day: string): string => `theme:${id}:${day}`;
export const doneWith = (id: string, today: string): [key: string, words: string] => [doneKey(id), today];
/** The marks to empty for "Undo" and "Bring it back". */
export const unmark = (id: string): [key: string, words: string][] => [[doneKey(id), ''], [againKey(id), '']];

/** The themes I let rest, the latest first, to bring back. */
export function doneThemes(mine: Mine): Theme[] {
  return thingsOf(mine, 'theme')
    .flatMap(({ id, parts }) => (parts.done && themeOf(id) ? [{ theme: themeOf(id)!, day: parts.done }] : []))
    .sort((a, b) => (a.day < b.day ? 1 : -1))
    .map(({ theme }) => theme);
}

/** Tomorrow, a Sunday and the Saturday of next week: three days to choose from, never the same one twice. "Next Saturday" is the same day here and on my list (chores.ts). */
export function daysToPick(today: string): [title: string, day: string][] {
  const weekday = (day: string) => (((dayNumber(day) + 4) % 7) + 7) % 7; // Sunday is 0
  const next = (from: string, wanted: number) => { let day = from; while (weekday(day) !== wanted) day = addDays(day, 1); return day; };
  const sunday = next(addDays(today, 2), 0);
  const days: [string, string][] = [['Tomorrow', addDays(today, 1)], [sunday > addDays(today, 7) ? 'Next Sunday' : 'Sunday', sunday], ['Next Saturday', next(addDays(today, 7), 6)]];
  return days.sort(([, a], [, b]) => (a < b ? -1 : 1));
}

// ---------- in words ----------

/** "May", also in January: with its year only when there was a May since. */
const month = (at: string, today: string) => (ord(today) - ord(at) < 12 ? MONTH_NAMES[Number(at.slice(5, 7)) - 1] : monthTitle(at));
/** "The cello has been quiet since May" */
export const quietTitle = ({ theme, since }: Pick<QuietTheme, 'theme' | 'since'>, today: string): string => `${theme.name} ${theme.many ? 'have' : 'has'} been quiet since ${month(since, today)}`;
export const BIG_LINE = 'One of my big themes of the last two years';
/** "Again on Sunday, January 10" */
export const againLine = (day: string): string => `Again on ${dateLabel(day)}`;
/** The button, and what it says afterward: right for a cello, and for running after an illness. */
export const LET_IT_REST = 'Let it rest';
export const RESTING = 'I’m letting it rest';
/** Where a theme's own page has its id: the page of those I let rest. */
export const REST = 'rest';

/** What stands over the last thing I wrote: "The last time I wrote about it, May 9, 2026, to Leo". */
export function lastOver({ day, kind, to }: ThemeLine, people: Life['people'], today: string): string {
  const on = day.length === 10 ? (day.slice(0, 4) === today.slice(0, 4) ? `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}` : when(day)) : month(day, today);
  if (kind === 'search') return `One of my last searches, in ${on}`;
  const person = people.find((one) => one.name === to);
  const whom = !to ? '' : person?.group || to.endsWith(' (group)') ? `, in ${to.replace(/ \(group\)$/u, '')}` : `, to ${person ? shortName(person, people) : to}`;
  return `The last time I wrote about it, ${on}${whom}`;
}

/** "12 big themes of mine went quiet before. 7 were big again a year later." */
export const cameBackWords = ({ yes, all }: Often): string => `${all} big themes of mine went quiet before. ${yes === 0 ? 'None was' : yes === 1 ? 'One was' : `${yes} were`} big again a year later.`;
export { inSentence };
