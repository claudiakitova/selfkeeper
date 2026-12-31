// The first thing Ask says: one short answer in plain words, the way a person who knows me would say it, with at most
// three lines it rests on and the rest folded. The best kind of evidence leads: my own words from that time, then a
// person's words to me, then a counted fact. A count of messages and a mood row never lead. When nothing Ask found is
// close enough to be the answer, it says "I don't know yet" and, for what only I can tell (where I was born, where I
// grew up, my parents, who someone is to me), offers to keep my answer where the question card keeps it, so it answers
// next time. A feeling or one tired word ("sad", "so tired", a name alone) is held, not counted: one kind line and two
// plain choices.
//
// Phone-only: it reads what I typed on the phone (core/mine.ts: who someone is to me, notes to myself, my marks) and
// the screen's own choices, so ask.py has no twin of it. The rules that are about my data alone (where I was born,
// the last time I saw someone, my best month and the rest) are answers.ts shapes, with their twins in answers.py.

import { apartFromCare, askedThen, asking, CARE_LEFT_OUT, careHidden, inRussian, linesWith, monthNumber, stem, textOf, timesIn, words, type Answer, type Asking, type Entry, type Marks, type Time } from './ask.ts';
import { myPeopleList } from './about.ts';
import type { Loss } from './farewell.ts';
import { kindsOf } from './kinds.ts';
import type { Wrote } from './newnews.ts';
import { danger, helpWords, hurtBy, urgent } from './danger.ts';
import { caredBy, daysOf, touchesCare, type Dated } from './care.ts';
import { addDays, joined, when } from './dates.ts';
import type { DayView } from './day.ts';
import { telLink } from './call.ts';
import type { Life, Person } from './life.ts';
import { notesForMe } from './ahead-me.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { moodSaid, moodsOf } from './moods.ts';
import { firstOf, wordOf } from './names.ts';
import { lineRu } from './linesru.ts';
import { calledNames, nobody, numberFor, phoneOf, keepTheirWords, theirWords, warmth, type Phones } from './people.ts';
import { theirDay, type TheirDay } from './theirday.ts';
import { letGo } from './letgo.ts';
import type { Sure } from './coming.ts';
import type { Countries } from './countries.ts';
import type { ToCome } from './future.ts';
import type { KeptKind } from './me.ts';
import { aboutTheApp, lastSaved, asksForHelpNow, whatTheyHad } from './theapp.ts';
import type { Ahead, Ends, Guess } from './ahead.ts';
import { readSaid, type Moment } from './said.ts';
import { lostBy } from './over.ts';
import { maybeGone } from './same.ts';
import type { Pair } from './twin.ts';
import { justTime } from './justtime.ts';
import { kinOf, kinWords } from './kin.ts';
import { whoByMyWords } from './whois.ts';
import { aboutLiving, atOnce, known, nextOf, NOT_YET, type Titles, type Told } from './known.ts';
import { isEveryday, namedPlainly } from './meant.ts';
import { bornOn, mentions, ourChat, shortName } from './person.ts';
import { inSentence, themeOf, themesIn } from './themes.ts';
import { askedOfMe, canSay, formsOf, them } from './whose.ts';
import type { LookedBack } from './lookback.ts';
import type { MyPages } from './mypages.ts';
import type { Forecast } from './yearahead.ts';
import type { ToldHome } from './places.ts';
import type { Held, Surprise } from './surprise.ts';
import type { Well } from './well.ts';
import * as ru from './words.ts';

/** What the lead needs besides the answer: the lines of my life (with my own words among them), what I typed, today,
 * the people I wrote with, and my replies with the messages they answered. */
export type LeadLife = {
  found: Entry[];
  mine: Mine;
  today: string;
  people: { name: string; group: boolean; first: string; last: string; messages: number; /** how many of them are mine */ mine?: number }[];
  /** whether my copy of the chat with someone ended while we still wrote (today.ts: cutOff) */
  cut?: (name: string) => boolean;
  /** how far my chats go with each person, and whose go on where I have no copy of them (newer.ts: chatEnds) */
  ends?: Ends;
  /** from which day on my chats with someone are here (newer.ts: chatStarts) */
  chatsFrom?: (name: string) => string;
  /** the months of my life, for who my people are (about.ts: myPeopleList) */
  months?: Life['months'];
  homes?: Life['homes'];
  /** month to how many messages I wrote in it (mymessages.ts) */
  sent?: ReadonlyMap<string, number>;
  /** month → what the videos I watched on YouTube were called */
  videos?: ReadonlyMap<string, readonly string[]>;
  /** my trips with the days in each town (placetimes.ts) */
  trips?: Life['trips'];
  /** the country of a town of mine (inshort.ts) */
  countryOf?: (town: string) => string;
  /** my name, the year I was born and the lines about me as Me shows them (`linesRu`: as a Russian question hears them); mine first; `guessed` when what is said of them isn't all typed by me */
  me?: { name: string | null; born: string | null; lines: string[]; linesRu?: string[]; guessed: boolean; /** a new home and a new job I wrote about, newer than what my data knows */ news?: { home: Wrote | null; work: (Wrote & { at: string | null }) | null } };
  /** my books and shows, with a date and without (known.ts: titlesOf) */
  titles?: Titles;
  pairs: Pair[];
  /** the same with what they wrote and I never answered, for a question about someone's words (said.ts: wroteToMe) */
  theirs?: Pair[];
  /** what I wrote to each of them, worked out when a question asks for it (said.ts: wroteToThem) */
  toThem?: () => Pair[];
  /** everything this phone keeps of one chat, by the name in my chats, the latest first (said.ts: chatWith) */
  talks?: (name: string) => Moment[];
  /** my digital self's guesses about the year ahead, worked out when a question asks for them (future.ts) */
  guessed?: () => Ahead;
  /** the same about one month still to come: "2027-02" */
  guessedAt?: (month: string) => Guess[];
  /** the dates between two days still to come that my data already knows (coming.ts), without my plans, which are lines */
  coming?: (from: string, until: string) => Sure[];
  /** whether our last words were a quarrel, and who may come up after a long silence (lastwords.ts): for whom to see and write to */
  parted?: (name: string) => boolean;
  /** whether the last words between us are mine, from a later day than theirs (lastwords.ts) */
  mineLast?: (name: string) => boolean;
  /** a child of mine who still goes to school (young.ts): never offered as the one to call when I can't go on */
  young?: (name: string) => boolean;
  /** a child of mine of any age (young.ts): "Dad" in their messages is nobody's but theirs */
  child?: (name: string) => boolean;
  silent?: () => Person[];
  /** what the questions to offer about the year that comes are made from (future.ts: futureQuestions) */
  toCome?: () => ToCome;
  /** what I was already told when I asked for something I forgot (known.ts: forgotten) */
  told?: Told;
  /** the day the guesses start from, when it isn't today (ahead.ts: guessingDay) */
  guessFrom?: string;
  /** the months that stand out from the ones before them, of these months or of all (surprise.ts) */
  surprised?: (from?: string, until?: string) => Surprise[];
  /** what it would have said about the last month and the last year that are over (lookback.ts) */
  back?: () => LookedBack | null;
  /** one month held against the year before it */
  heldUp?: (month: string) => Held;
  /** an Android phone, for the words about its backup (theapp.ts) */
  android?: boolean;
  /** when I last saved what I typed as a file on this phone, null when I never did, and whether anything is new since (typed.ts) */
  saved?: () => { on: string | null; fresh: boolean };
  /** everything Selfkeeper has read, a line for each kind (me.ts: keptKinds) */
  kept?: () => KeptKind[];
  /** the towns I was in on a day of a trip, as the trip's page has them (trip.ts), for how long I was in one of them (intown.ts) */
  townsOn?: (day: string) => string[];
  /** one day as its page shows it, and every day that has something (day.ts), for a question about a day (theday.ts) */
  dayOf?: (day: string) => DayView;
  days?: () => string[];
  /** what my good and my hard months are set beside (well.ts), worked out when a question asks for it */
  well?: () => Well | null;
  /** a birthday my data knows, as "06-03": of a person, or mine ("me") */
  birthday?: (who: string) => string | null;
  /** the made-up life */
  sample?: boolean;
  /** the homes I typed, for the last time I moved (again.ts) */
  toldHomes?: ToldHome[];
  /** whether what a line of mine told of that day has ended since, or was about someone, or a pet, who has died since (coming.ts: isOver) */
  over?: (day: string, text: string) => boolean;
  /** what `over` reads of all my lines first, with stops (readahead.ts) */
  readOver?: () => Generator<void, void>;
  /** whether a line of mine says that whoever has this birthday died; `alive` is a day they were still here, `on` the day of it ("05-14") */
  died?: (who: string, alive: string, on?: string) => boolean;
  /** the deaths my lines tell of in other words than "died" (farewell.ts) */
  losses?: () => Loss[];
  /** the countries I lived in and went to, counted as My life so far does (countries.ts) */
  /** a question with my data's own name for a place, instead of the one I gave it on my list (been.ts) */
  placed?: (question: string) => string;
  countries?: () => Countries;
  /** my pages about what is ahead of me (mypages.ts) */
  pages?: MyPages;
  /** the numbers in my contacts, for someone whose number I didn't type (help) */
  phones?: Phones;
};

/** Where the answer comes from, said in a small line under it. */
export type From = 'note' | 'diary' | 'post' | 'mine' | 'chats' | 'counted' | 'trips' | 'calendar' | 'contacts' | 'work' | 'photos' | 'data' | 'moods' | 'guess' | 'others' | 'app';

/** The pages an answer can open. */
export type Page = 'ahead' | 'kept' | 'more' | 'settings' | 'hard' | 'well' | 'story' | 'dread' | 'wishes' | 'waiting' | 'move' | 'wanted' | 'told' | 'comesup' | 'silence' | 'wrote' | 'out' | 'letters' | 'someone';

/** A line someone wrote me, with who and when: the day they wrote, or the day I answered, marked so (theirday.ts). */
export type Quote = TheirDay & { who: string; said: string };

export type Reply =
  /** the phone's AI wrote the answer: shown as it is, with its numbered lines */
  | { kind: 'written' }
  /** one short answer, where it's from, at most three lines it used, and the rest. `full` is the whole counted
   * sentence when the answer is a part of it. `tell` is a question I can answer right here (the question card's id).
   * `sure`: from my own words and marks, so the phone's AI doesn't write over it; `titles`: it counts the books and
   * shows with no date too, so no card about them follows. `fair`: how often
   * such a guess was right before; `open`: the page that says more: my dates to come, what is kept, Add to my
   * digital self, Settings; `day`: the day it told, to open its page; `plan`: a day to come, to write a plan down. `offer`: questions to try follow it; `urgent`: the way to a person comes first (theapp.ts). */
  | { kind: 'answer'; /** whose page has what it says (letgo.ts) */ person?: string; say: string; from: From; lines: Entry[]; rest: Entry[]; full?: string; tell?: string; sure?: true; /** a rule for this very question chose the line (gifts.ts): it isn't held against the words of the question again (holds.ts) */ ruled?: true; /** a rule that knows more than how close two texts are found it (families.ts), so the small model isn't asked (smallcheck.ts) */ byRule?: true; titles?: true; /** its line is from another time than the question names, and it says so */ otherTime?: true; fair?: string; open?: Page; /** of a page that has several of a kind, which one: a story I named */ openId?: string; day?: string; plan?: string; /** what the plan's note is called */ planned?: string; /** the phone's own AI put it into words */ worded?: true; /** the phone's AI chose this line among the nearest (choose.ts) */ chosen?: true; offer?: true; urgent?: true; /** its first sentence is large, the rest is text */ apart?: true; /** a month or a year of mine to open: "2026-05", "2026" */ see?: string; /** what my past says about the year, line by line (yearahead.ts) */ forecast?: Forecast }
  /** nothing close enough: "I don't know yet", why, and what came close. `tell`: as above. `plan`: a day or a month with
   * nothing written down for it yet, to start a note with; `noteOn`: a day that is over with nothing from it, for what I
   * remember. `more`: there is too little of my past here, and more can be added. */
  | { kind: 'unknown'; why: string; rest: Entry[]; /** the answer that was taken back (choose.ts), and its line: I'm asked whether it is one (saidyes.ts) */ maybe?: { answer: Reply; line: Entry }; tell?: string; sure?: true; /** nothing says it, whatever words it is asked in (whos.ts) */ settled?: true; /** an everyday thing I told (noanswer.ts): no way to help under it */ everyday?: true; /** nothing here is from the time asked, and it says so */ otherTime?: true; plan?: string; /** the first words of a note that would answer it next time */ begin?: string; noteOn?: string; more?: true; /** whose birthday isn't here: a name, or "me" */ birthdayOf?: string }
  /** words that may mean someone is in danger (danger.ts): how to reach a person now, and nothing beside it. `call` are
   * people I can call, a number I typed before one from my contacts; `near` are people I could write to when no one has one */
  | { kind: 'help'; call: { name: string; number: string }[]; near: string[]; /** someone hurts me: nobody of mine is named, and the lines are for that */ hurt?: true; /** it can't wait: the emergency numbers come first */ now?: true }
  /** a feeling or a name alone: one kind line (theirs, or a note of mine), and the people I could write to */
  | { kind: 'held'; /** good news (mynews.ts): without the way to urgent help */ glad?: true; quote: Quote | null; note: string | null; writeTo: string[]; open?: boolean; /** only the name of someone who left me was typed (asked.ts) */ who?: string; /** who waits for a word from me after a long silence (ahead-people.ts) */ silent?: { name: string; title: string; detail: string }; /** hard news I told: one kind sentence, and nothing brought up beside it */ say?: string; /** what my own past says to it, above the kind line (dark.ts) */ past?: string; /** the way to a person now stays near */ urgent?: true; /** whose page has what is left of them to look at (seethem.ts) */ person?: string; /** hard news as I typed it, for a note of mine: Ask keeps nothing by itself */ write?: string };

/** An answer of at most this many words is said whole; a longer counted sentence is said by its most fitting part. */
export const SHORT = 25;
/** Words a whole year or season may take. */
const WHOLE = 45;

// ---------- the kinds of evidence ----------

export const OWN = kindsOf(['my line', 'my answer', 'my words', 'my note', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment']);
/** Lines that are a count, never the answer by themselves. */
const NEVER_LEAD = new Set(['person', 'mood', 'messages', 'searches', 'music', 'watched', 'time', 'sleep', 'steps', 'location history', 'period', 'AI chat']);

export function fromOf({ kind, list, fixed }: Pick<Entry, 'kind' | 'list' | 'fixed'>): From {
  if (fixed) return 'mine';
  if (kind === 'my note' || kind === 'Keep note') return 'note';
  if (kind === 'diary') return 'diary';
  if (kind === 'my line' || kind === 'my answer' || kind === 'my words') return 'mine';
  if (OWN.has(kind)) return 'post';
  if (kind === 'chat') return 'chats';
  if (kind === 'trip') return 'trips';
  if (kind === 'calendar') return 'calendar';
  if (kind === 'contact') return 'contacts';
  if (kind === 'LinkedIn') return list ? 'data' : 'work';
  if (kind === 'photos') return 'photos';
  return 'data';
}

/** The small line under an answer, in the question's language. */
export function fromWords(from: From, russian: boolean): string {
  const en: Record<From, string> = {
    note: 'from my note', diary: 'from my diary', post: 'from my post', mine: 'from my own words', chats: 'from my chats',
    counted: 'counted from my data', trips: 'from my trips', calendar: 'from my calendar', contacts: 'from my contacts', work: 'from LinkedIn', photos: 'from my photos',
    data: 'from my data', moods: 'from my moods and what I wrote', guess: 'a guess from my own past', others: 'from my answer and a study of other people', app: 'about Selfkeeper',
  };
  const rus: Record<From, string> = {
    note: 'из моей заметки', diary: 'из моего дневника', post: 'из моего поста', mine: 'мои собственные слова', chats: 'из моих переписок',
    counted: 'посчитано по моим данным', trips: 'из моих поездок', calendar: 'из моего календаря', contacts: 'из моих контактов', work: 'из LinkedIn', photos: 'из моих фото',
    data: 'из моих данных', moods: 'из моих настроений и записей', guess: 'догадка по моему прошлому', others: 'из моего ответа и опроса других людей', app: 'о Selfkeeper',
  };
  return (russian ? rus : en)[from];
}

// ---------- the words of a line, in either language ----------

/** Words that mean the same in English and Russian, so what I typed in one is found by a question in the other ("когда
 * я гулял с папой" and "when did I walk with dad"). Each group is stemmed as the search stems. */
const SAME_MEANING: string[][] = [
  ['dad', 'father', 'папа', 'папы', 'папой', 'папе', 'папу', 'отец', 'отца', 'отцом'],
  ['mom', 'mum', 'mother', 'мама', 'мамы', 'мамой', 'маме', 'маму', 'мать', 'матери'],
  ['grandpa', 'grandfather', 'дедушка', 'дедушки', 'дедушкой', 'деда', 'дед'],
  ['grandma', 'grandmother', 'бабушка', 'бабушки', 'бабушкой', 'бабуля'],
  ['sister', 'сестра', 'сестры', 'сестрой'],
  ['brother', 'брат', 'брата', 'братом'],
  ['walk', 'walked', 'walking', 'гулял', 'гуляла', 'гуляли', 'гулять', 'погуляли', 'прогулка', 'прогулке', 'прогулку'],
  ['born', 'родился', 'родилась', 'рождения'],
  ['school', 'школа', 'школы', 'школе', 'школу'],
  ['work', 'job', 'работа', 'работы', 'работе', 'работу'],
  ['cat', 'кошка', 'кот', 'кошку', 'кота'],
  ['promoted', 'promotion', 'повысили', 'повышение', 'повышения'],
  ['quit', 'leave', 'left', 'resigned', 'уволилась', 'уволился', 'ушла', 'ушел'],
  ['river', 'embankment', 'набережная', 'набережной', 'река', 'реки', 'реке'],
];
export const MEANING = new Map<string, Set<string>>();
for (const group of SAME_MEANING) {
  const stems = new Set(group.map((word) => stem(word)));
  for (const one of stems) MEANING.set(one, stems);
}

/** The stems a question's own word may be found as: itself, its other spellings, and the same word in the other language. */
function lookFor(q: Asking): Set<string>[] {
  return q.own.map((word, n) => {
    const out = new Set([word, ...(q.alts[n] ?? [])]);
    for (const one of [...out]) for (const same of MEANING.get(one) ?? []) out.add(same);
    return out;
  });
}

const OWN_LINES = new WeakMap<Entry[], { all: Entry[]; some: Entry[] }>();

/** My own lines, the oldest first, kept once per list of lines. */
function ownAll(found: Entry[]): Entry[] {
  let kept = OWN_LINES.get(found);
  if (!kept) {
    const all = found.filter((entry) => OWN.has(entry.kind));
    OWN_LINES.set(found, (kept = { all, some: all.filter((entry) => entry.kind !== 'my words') }));
  }
  return kept.all;
}
/** The same without what I typed about people and about myself, which happened on no day. */
const ownOf = (found: Entry[]): Entry[] => (ownAll(found), (OWN_LINES.get(found) as { some: Entry[] }).some);

/** Words too common to make a line the answer by themselves ("what did I do on this day" is not about any day). */
const VAGUE = new Set('day days thing things time times life stuff happen today week month year do did день дни жизнь время'.split(' ').map((word) => stem(word)));

/** "Which places did I visit?", "number of trips": what is counted, and no reason to quote "the name of that place with the green door". */
const COUNTED_THINGS = new Set('place places number место места мест количество'.split(' ').map((word) => stem(word)));

/** How many of the question's own words a line has, and whether one of them is more than a name, a place or a common word. */
function hits(q: Asking, look: Set<string>[], said: Set<string>): { n: number; more: boolean } {
  let n = 0;
  let more = false;
  look.forEach((each, i) => {
    if ([...each].some((word) => said.has(word))) {
      n++;
      if (!q.names[i]?.length && !q.places[i] && !VAGUE.has(q.own[i]) && !COUNTED_THINGS.has(q.own[i])) more = true;
    }
  });
  return { n, more };
}

/** Whether the lines behind a counted sentence have none of the question's own words that are more than a name: the
 * sentence answers something next to what I asked ("когда я гулял с папой" counted as my steps). */
function offTopic(q: Asking, look: Set<string>[], backing: Entry[]): boolean {
  // a home says where I live, and a trip which country, without those words in them
  const also = (entry: Entry) => (entry.kind === 'home' ? ' live lived living home move moved city town жить жил жила живу дом город' : entry.kind === 'trip' ? ' country countries страна страны стран' : entry.kind.endsWith(' post') ? ' post posts posted пост посты постов' : '');
  return !backing.some((entry) => hits(q, look, new Set(words(entry.text + also(entry)))).more);
}

/** A line of my own that has every word the question asks about, one of them more than a name: "когда я гулял с папой"
 * and my line about today "Гуляли с папой по набережной". The newest of the best. */
function ownAnswer(q: Asking, found: Entry[], can: (entry: Entry) => boolean): Entry | null {
  if (!q.own.length) return null;
  const kept = q.own.map((word, i) => !FORM.has(word) || Boolean(q.names[i]?.length));
  const look = lookFor(q).filter((_, i) => kept[i]);
  const asked: Asking = { ...q, own: q.own.filter((_, i) => kept[i]), names: q.names.filter((_, i) => kept[i]), places: q.places.filter((_, i) => kept[i]) };
  let best: Entry | null = null;
  if (!look.length) return null;
  // every one of its words is in the line, so only the lines with the rarest of them are read
  const some = look.map((each) => linesWith(found, each)).reduce((a, b) => (b.length < a.length ? b : a));
  for (const entry of some) {
    if (!OWN.has(entry.kind) || (best && entry.day < best.day)) continue;
    const { n, more } = hits(asked, look, new Set(words(entry.text)));
    if (n === look.length && more && (!best || entry.day >= best.day) && can(entry)) best = entry;
  }
  return best;
}

/** Kinds whose day is only where they start, or no day of theirs at all. */
const NO_DAY = new Set(['home', 'LinkedIn', 'contact', 'person', 'messages', 'my words', 'my answer']);
/** Whose birthdays are in a month: "Grandpa turned 90" tells one without the word "birthday" in it. */
const BIRTHDAYS_TOLD = /^(?:The (?:next )?birthdays? (?:in|is|are)|No birthday comes up|(?:Ближайшие\s)?(?:Дни|День|дни|день) рождения)(?!\p{L})/u;
/** What is said in front of a line from another time than the question names, or '': "Nothing here from 2024 says so. On
 * Mar 28, 2020 I wrote: ..." A trip counts until its last day. */
function notThen(entry: Entry, then: ReturnType<typeof askedThen>, russian: boolean): string {
  if (!then || NO_DAY.has(entry.kind) || then.has(entry)) return '';
  const days = entry.kind === 'trip' && entry.day.length === 10 ? Number(/, (\d+) days\b/u.exec(entry.text)?.[1] ?? 1) : 1;
  if (days > 1 && then.has({ ...entry, day: addDays(entry.day, days - 1) })) return '';
  return russian ? `${overRu(then.label)} здесь об этом ничего нет. ` : `Nothing here from ${season(then.label)} says so. `;
}
const SEASONS = new Map([['January, February and December', 'winter'], ['March, April and May', 'spring'], ['June, July and August', 'summer'], ['September, October and November', 'fall'],
  ['январь, февраль и декабрь', 'зиму'], ['март, апрель и май', 'весну'], ['июнь, июль и август', 'лето'], ['сентябрь, октябрь и ноябрь', 'осень']]);
/** The months of a season are called by its name. */
const season = (time: string) => SEASONS.get(time) ?? time;
/** «За 2024 год», «До 2010 года». */
const overRu = (time: string) => (time.startsWith('до ') ? `Д${time.slice(1)}` : `За ${season(time)}`);
/** Whether the question is about a time that is still to come, or asks for nothing but a time I have nothing from: then no line from another time answers it. */
function noThen(entry: Entry, then: ReturnType<typeof askedThen>, q: Asking, given: string, life: LeadLife, russian: boolean): string | null {
  const dated = !NO_DAY.has(entry.kind);
  if (!then || (dated && !notThen(entry, then, russian))) return null;
  const { times, vague } = timesIn(given, life.today);
  if (vague || !times.length) return null;
  if (times.every(([, from]) => from > monthNumber(life.today))) return NOT_YET[russian ? 'ru' : 'en'];
  // "where was I in 2010": a home counts from its first month on
  if (q.own.length || (!dated && !times.every(([, , until]) => until < monthNumber(entry.day)))) return null;
  if (!life.found.length || life.found.some(then.has)) return null;
  return russian ? `${overRu(then.label)} здесь ничего нет.` : `Nothing here is from ${then.label}.`;
}

/** Words of a question for what it wants to know, which a line of mine needn't have: "what is my cat's name". */
const FORM = new Set('own owned visit visited есть ездил ездила летал get got go went have take took make made come came мою моего моей моих моему моим name called call kind sort type age old exactly really actually remember know think имя зовут звали называется назывался называлась помню'.split(' ').map((word) => stem(word)));

/** Alone they say nothing of what is asked: "the last thing I did" isn't "The Design of Everyday Things", nor "what do I take on trips" "Take a pottery class". */
const NO_THING = new Set(['thing', ...'take took taken taking'.split(' ').map((word) => stem(word))]);

/**
 * Whether a line is close enough to be the answer. Every name and place the question has must be in the line, and most of
 * its other words of its own (all of two, two of three): a line that shares only a name or only one word with the
 * question is near, not an answer ("Moved in with Leo" is not when I married Leo). A question with only names and
 * places, or none of its own words (a time, a kind), needs a line with those, or of the kind or time it asks for.
 */
function closeEnough(q: Asking, entry: Entry, look: Set<string>[]): boolean {
  // "what did I read in May" is not answered by a book of February
  if (q.months.size && !q.months.has(Number(entry.day.slice(5, 7)))) return false;
  // "how did I feel there" is not answered by any diary line
  const titled = q.kinds.has('watched') || q.kinds.has('book read');
  if (!q.own.length) return (q.timed && !titled) || (q.kinds.has(entry.kind) && (!q.kinds.has('mood') || entry.kind === 'mood'));
  const line = new Set(words(entry.text));
  let others = 0;
  let had = 0;
  for (let i = 0; i < look.length; i++) {
    const hit = [...look[i]].some((word) => line.has(word));
    if (q.names[i]?.length || q.places[i]) {
      if (!hit) return false;
    } else if (!VAGUE.has(q.own[i]) && !FORM.has(q.own[i])) {
      others++;
      if (hit) had++;
    }
  }
  if (!others) {
    // "is Leo angry with me": the kind of line it asks for (a mood), not any line about Leo;
    // with a place named too ("did I go to Porto with Priya"), a line that has both answers
    if (!q.places.some(Boolean) && q.names.some((each) => each.length) && q.kinds.size && (q.kinds.has('mood') || !q.kinds.has(entry.kind))) return false;
    return q.names.some((each) => each.length) || q.places.some(Boolean) || look.some((each, i) => !NO_THING.has(q.own[i]) && [...each].some((word) => line.has(word)));
  }
  return had >= Math.ceil((others * 2) / 3);
}

/** "Why did I leave my job?", «почему я уволилась»: the last one LinkedIn says I left. */
const LEFT_JOB = /\b(?:leave|left|leaving|quit|quitting)\s+(?:my|the|that)\s+(?:(?:last|old|previous)\s+)?job\b|(?<!\p{L})(?:уволил(?:ся|ась)|уш(?:[её]л|ла)\s+с\s+(?:(?:последней|прошлой|старой)\s+)?работы)(?!\p{L})/iu;

/** "Why did I quit Corner Books": it asks about leaving. */
const LEAVING = /\b(?:leave|left|leaving|quit|quitting|resign(?:ed)?)\b|(?<!\p{L})(?:уволил(?:ся|ась)|уш(?:[её]л|ла))(?!\p{L})/iu;
/** What a line of mine about leaving a job says. */
const REASON = /\b(?:quit|quitting|resign(?:ed|ing)?|leaving|left|last (?:day|week|month) (?:at|in|of)|laid off|fired|notice|because|so that)\b|(?<!\p{L})(?:уволил\p{L}*|увольня\p{L}*|уш(?:[её]л|ла)|последн\p{L}+ (?:день|недел\p{L}+)|потому что)(?!\p{L})/iu;

/** Words that only hold one time against another: "did I sleep better in 2024 or 2025" is not about the line "felt better". */
const COMPARED = new Set(`better worse best worst good bad happy sad change changed changing differ different difference лучше хуже изменился изменилась изменилось
изменились поменялся поменялась поменялось поменяла поменял сменила сменил отличается отличаются разница`.split(/\s+/).map((word) => stem(word)));
const TWO_TIMES = /\b(?:than|chang(?:e|ed|es|ing)|differ\p{L}*)\b|(?<![\p{L}])(?:чем|измени|поменя|сменил|отлич|разниц)/iu;
const onlyCompared = (q: Asking, given: string, today: string) =>
  q.own.length > 0 && q.own.every((word, i) => COMPARED.has(word) && !q.names[i]?.length && !q.places[i]) && (TWO_TIMES.test(given) || timesIn(given, today).times.length > 1);

/** Words for writing and saying, which a question about someone's words has. */
const SAYING = new Set('his her their our he she they say said tell told write wrote written message words last сказал сказала говорил говорила писал писала написал написала'.split(' ').map((word) => stem(word)));

/** "What was that restaurant called": a line answers it only when it has a name in it that isn't a person of mine. */
const ASKS_NAME = /(?<![\p{L}])(?:called|name|зовут|звали|называ[а-яё]+|название|имя)(?![\p{L}])/iu;
function namesSomething(text: string, life: LeadLife): boolean {
  const people = new Set(life.people.flatMap((person) => person.name.split(' ')));
  return [...text.matchAll(/(?<=[^.!?:\s]\s+)\p{Lu}[\p{L}’'-]+/gu)].some((found) => !people.has(found[0].replace(/['’]s$/u, '')) && !isEveryday(found[0].toLowerCase()));
}

/** The only one of some names, or null. */
const alone_ = (names: string[]) => (new Set(names).size === 1 ? names[0] : null);

/** What I do as a rule: "What do I do on weekends?" is not answered by what somebody wrote one day. */
const HABIT = /\b(?:on|at|over|during)\s+(?:the\s+|my\s+)?(?:weekends|weekdays|evenings|mornings|nights|(?:mon|tues|wednes|thurs|fri|satur|sun)days)\b|\bdo\s+(?:i|we)\b.*\bevery\s+(?:day|week|weekend|month|morning|evening|night|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|(?<![\p{L}])по\s+(?:выходным|будням|вечерам|утрам|ночам|понедельникам|вторникам|средам|четвергам|пятницам|субботам|воскресеньям)(?![\p{L}])/iu;

/** The things a question only wants counted, or a name for: a line that says something about them is no answer. */
const COUNTS = /(?<![\p{L}])(?:how\s+(?:many|much|often|long|far|tall)|сколько|как\s+(?:часто|долго|далеко))(?![\p{L}])/iu;

// ---------- saying a line ----------

export const CHAT = /^(.+?): “(.*)” Me: “(.*)”$/u;
const PERSON = /^(.*): first message (.+?), last message (.+?), ([\d,]+) messages$/u;
export const TRIP_COUNTS = /, \d+ days, [\d,]+ photos(?=:|$)/u;

/** A text cut to about `most` words, with "…" when cut. */
export function clip(text: string, most = 18): string {
  // what stands between the words stays: a wider space is where one message ends and the next begins (ask.ts: NEXT)
  const parts = text.trim().split(/(\s+)/);
  return parts.length < most * 2 ? text.trim() : `${parts.slice(0, most * 2 - 1).join('')}…`;
}

/** A day as `phrase` says it. */
export const dateOf = (day: string, russian: boolean) => (russian ? ru.date(when(day)) : when(day));
export const quoted = (text: string, russian: boolean) => (russian ? `«${text.replace(/[.]+$/u, '')}»` : `“${text}”`);

/** My answer to a question of the app as a sentence: "Where was I born? Brno" is "I was born in Brno." */
function answerSaid(text: string, russian: boolean): string {
  const place = /^Where (?:was I (born)|did I (grow up))\? ([^,.!?]{2,40})[.]?$/u.exec(text);
  if (!place || russian) return clip(text);
  return /^(?:in|at|near|on)\s/iu.test(place[3]) || /(?<![\p{L}])I(?![\p{L}])/u.test(place[3]) ? clip(text) : `I ${place[1] ? 'was born' : 'grew up'} in ${place[3]}.`;
}

/** Where one line of mine that is the whole answer stands: its day, else its month or year. The answer may have cut it short, and there it can
 * be read and changed. */
const itsPage = (entry: Entry): { day?: string; see?: string } => (!OWN.has(entry.kind) || !/^\d{4}/u.test(entry.day) || entry.kind === 'my words' || entry.kind === 'my answer' ? {} : entry.day.length === 10 ? { day: entry.day } : { see: entry.day.slice(0, 7) });

/** One line as a sentence of mine: "On May 27, 2024 I wrote: ...", "On Feb 24, 2021 Mom wrote: ...". */
export function phrase(entry: Entry, russian = false): string {
  const day = dateOf(entry.day, russian);
  const on = entry.day.length === 10 ? 'On' : 'In';
  if (entry.kind === 'my words') return russian ? lineRu(entry) : entry.text;
  if (entry.kind === 'my answer') return answerSaid(entry.text, russian);
  if (OWN.has(entry.kind)) return russian ? `${day}, мои слова: ${quoted(clip(entry.text), true)}` : `${on} ${day} I wrote: ${clip(entry.text)}`;
  if (entry.kind === 'chat') {
    const chat = CHAT.exec(entry.text);
    if (chat && entry.wrote !== undefined) {
      // they wrote the day before I answered, or their day isn't known: then only my answer has a day
      const [theirs, mine] = [clip(chat[2], 10), clip(chat[3], 10)];
      const wrote = entry.wrote && dateOf(entry.wrote, russian);
      if (russian) return `${wrote ? `${wrote}, ` : ''}${chat[1]}: ${quoted(theirs, true)}, мой ответ ${day}: ${quoted(mine, true)}`;
      return `${wrote ? `On ${wrote} ` : ''}${chat[1]} wrote: ${quoted(theirs, false)} I answered on ${day}: ${quoted(mine, false)}`;
    }
    if (chat) {
      return russian
        ? `${day}, ${chat[1]}: ${quoted(clip(chat[2], 10), true)}, мой ответ: ${quoted(clip(chat[3], 10), true)}`
        : `${on} ${day} ${chat[1]} wrote: ${quoted(clip(chat[2], 10), false)} I answered: ${quoted(clip(chat[3], 10), false)}`;
    }
    const alone = readSaid(entry.text);
    if (alone) {
      const words_ = quoted(clip(alone.words), russian);
      if (russian) return `${day}, ${alone.by ?? 'мои слова'}${alone.to ? ` (${alone.to})` : alone.group ? ` (${alone.group})` : ''}: ${words_}`;
      return `${on} ${day} ${alone.by ?? 'I'} wrote${alone.to ? ` to ${alone.to}` : alone.group ? ` in ${alone.group}` : ''}: ${words_}`;
    }
  }
  if (entry.kind === 'watched' && !russian) return `${on} ${day} I watched ${entry.text.replace(/^Watched /, '')}.`;
  if (entry.kind === 'book read' && !russian) return `${on} ${day} I read ${entry.text}.`;
  if (entry.kind === 'trip') return russian ? lineRu({ ...entry, text: entry.text.replace(TRIP_COUNTS, '') }) : entry.text.replace(TRIP_COUNTS, '');
  if (entry.kind === 'calendar' && entry.fixed) return russian ? `${day}, с моих слов: ${entry.text}` : `${on} ${day}, by my own word: ${entry.text}`;
  if (entry.kind === 'calendar') return russian ? `${day}, в моём календаре: ${entry.text}` : `${on} ${day}, my calendar says: ${entry.text}`;
  if (entry.kind === 'contact') return russian ? `${day}, в моих контактах. ${lineRu(entry)}` : `${on} ${day}, my contacts say: ${entry.text}`;
  if (entry.kind === 'LinkedIn' && entry.list) return russian ? `${day}, из моего списка работ. ${lineRu(entry)}` : `${on} ${day}, my list of jobs says: ${entry.text}`;
  if (entry.kind === 'LinkedIn') return russian ? `${day}, LinkedIn. ${lineRu(entry)}` : `${on} ${day}, LinkedIn says: ${entry.text}`;
  return `${day}: ${clip(russian ? lineRu(entry) : textOf(entry))}`;
}

/** A line as the screen shows it, in plain words: a mood row says the month plainly ("Mostly very good, 14 days
 * marked", never the mood app's "rad"), and a person's row says the count, not a database record. */
export function plain(entry: Entry, russian = false): Entry {
  if (entry.kind === 'mood') {
    const moods = moodsOf(entry);
    if (moods) {
      const words_ = moodSaid(moods, russian);
      return { ...entry, text: `${words_[0].toUpperCase()}${words_.slice(1)}, ${russian ? `отмечено дней: ${moods.days}` : `${moods.days} day${moods.days === 1 ? '' : 's'} marked`}` };
    }
  }
  if (entry.kind === 'person') {
    const said = PERSON.exec(entry.text);
    if (said) {
      const span = (text: string) => text.replace(/^(\w{3}) \d{1,2}, (\d{4})$/u, '$1 $2');
      return { ...entry, text: russian ? `${said[1]}: ${said[4].replace(/,/g, ' ')} сообщ., ${ru.date(span(said[2]))}${span(said[2]) === span(said[3]) ? '' : ` – ${ru.date(span(said[3]))}`}` : `${said[1]}: ${said[4]} message${said[4] === '1' ? '' : 's'}, ${span(said[2])}${span(said[2]) === span(said[3]) ? '' : ` to ${span(said[3])}`}` };
    }
  }
  return entry;
}

/** The sentences of a text; what is quoted in it stays in one piece: “Long day. Drew for an hour”. */
function sentences(text: string): string[] {
  const out = [''];
  for (const part of text.match(/[^.!?]+[.!?]*\s*/gu) ?? [text]) {
    const last = out[out.length - 1];
    if (last && /[.!?]\s+$/u.test(last) && (last.match(/[“«]/gu) ?? []).length === (last.match(/[”»]/gu) ?? []).length) out.push(part);
    else out[out.length - 1] = last + part;
  }
  return out.map((one) => one.trim()).filter(Boolean);
}

/** A long counted sentence said by its most fitting part: "when was I happiest" by "My best months were ...". */
export function shortened(text: string, q: Asking, russian: boolean): string {
  // what it leaves out is said before the short sentence too
  const apart = CARE_LEFT_OUT[russian ? 'ru' : 'en'];
  if (text.startsWith(apart)) return apartFromCare(shortened(text[apart.length].toUpperCase() + text.slice(apart.length + 1), q, russian), russian);
  if (text.split(/\s+/).length <= SHORT) return text;
  const parts = sentences(text);
  if (parts.length < 2) return text;
  if (/^(?:That is .+ before|Это .+)\.$/u.test(parts[parts.length - 1])) return `${parts[0]} ${parts[parts.length - 1]}`; // how it changed
  if (!/happ|sad|best|worst|lowest|hardest|счастл|грус|лучш|худш|тяжел/iu.test(q.question)) return parts[0];
  const low = q.side === 'sad' || /worst|lowest|hardest|saddest|худш|тяжел|грус/iu.test(q.question);
  const best = russian ? (low ? /низк|тяжел/iu : /лучш/iu) : low ? /lowest|worst|least/iu : /best|most/iu;
  return parts.find((part, n) => n > 0 && best.test(part) && part.split(/\s+/).length <= SHORT) ?? parts[0];
}

// ---------- a feeling, a name alone, and who I could write to ----------

const STILL = new Set(
  `i i'm im i’m am feel feeling felt so very really just a bit little kind of today now right this morning tonight
мне я очень так сегодня сейчас как-то чувствую себя немного совсем что-то`.split(/\s+/),
);
const FEELINGS = new Set(
  `sad tired lonely alone exhausted down low anxious scared afraid lost bad awful empty overwhelmed stressed upset unhappy
depressed sleepy worn out drained hurt miserable blue sick grieving
грустно грустный грустная устала устал одиноко одна один тоскливо тоска плохо тревожно страшно тяжело пусто грусть хреново
печально больно`.split(/\s+/),
);

/** "... and I don't know why", "for no reason", «и я не знаю почему», «без причины» at the end of what I feel: it asks nothing. */
const NO_WHY =
  /[\s,.!…-]+(?:(?:and|but|и|но|а)\s+)?(?:(?:i\s+)?(?:(?:honestly|really|just)\s+)?(?:do\s+not|don['’]?t|dont|can['’]?t)\s+(?:even\s+|really\s+)?(?:know|say|tell|understand|explain)\s+why|idk(?:\s+why)?|(?:i\s+)?(?:have\s+|['’]?ve\s+got\s+)?(?:absolutely\s+)?no\s+idea\s+why|(?:i['’]?m\s+)?not\s+(?:even\s+)?sure\s+why|(?:for|with)\s+no\s+(?:(?:real|good|particular|obvious)\s+)?reason(?:\s+at\s+all)?|without\s+(?:a|any)\s+reason|(?:я\s+)?(?:(?:сама?|даже|и)\s+)*не\s+(?:знаю|понимаю|пойму),?\s+(?:почему|отчего|с\s+чего)|непонятно,?\s+(?:почему|отчего)|без\s+(?:всякой\s+|видимой\s+)?причины|без\s+повода|просто\s+так|ни\s+с\s+того\s+ни\s+с\s+сего)[\s.!…]*$/iu;
const withoutWhy = (given: string): string => given.replace(NO_WHY, '');

/** Whether a question is a feeling, not a question: every word is a feeling or a small word around one ("so tired",
 * "мне грустно", "I feel lonely", "I'm sad and I don't know why"). */
export function isFeeling(given: string): boolean {
  const said = withoutWhy(given).toLocaleLowerCase().replace(/ё/gu, 'е').match(/[\p{L}'’-]+/gu) ?? [];
  const left = said.filter((word) => !STILL.has(word));
  return left.length > 0 && left.length <= 3 && left.every((word) => FEELINGS.has(word));
}

const PUNCT = /[.!…,;:()"“”«»\s]+/gu;
const WHEN_IT_WAS = "(?: (?:today|yesterday|tonight|now|again|recently|(?:last|this) (?:night|morning|evening|week|month|year|summer|winter|spring|fall)|(?:a|an|one|two|three|\\d+|a few) (?:days?|weeks?|months?|years?) ago|on \\w+day|(?:in|since) (?:january|february|march|april|may|june|july|august|september|october|november|december)|(?:at|after) \\S+ (?:weeks?|months?)|and .{2,80}|because .{2,80}|when .{2,80}))*";
const WHEN_IT_WAS_RU = '(?: (?:сегодня|вчера|только что|недавно|опять|снова|ночью|утром|вечером|(?:год|месяц|неделю|два дня|три дня|\\d+ \\S+) назад|на (?:прошлой|этой) неделе|в (?:прошлом|этом) (?:году|месяце)|(?:в|с) (?:январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)(?:е|я|а)|на \\S+ (?:месяце|неделе)|и .{2,80}|потому что .{2,80}|а .{2,80}))*';
const THING = '(?:my|our|his|her|phone|battery|laptop|computer|car|wifi|internet|plant|plants|flowers?|mic|ipad|tablet|show|game|it|this|that|nobody|who|what|and|or|just|has|is|was) ';
const SOMEONE = `(?:(?:my|our|his|her) )?(?!${THING})[\\p{L}'-]+(?: (?!${THING})[\\p{L}'-]+)?`;
const RELATIVE_RU = "(?:мой |моя |наш |наша |наше |мои )?(?!(?:телефон|ноутбук|компьютер|батарея|батарейка|машина|интернет|цветок|цветы|кто|что|никто) )[\\p{L}-]+";
const LATELY_RU = '(?:(?:сегодня|вчера|недавно|только что|опять|снова|на днях|ночью|утром|внезапно|сейчас|сильно|совсем|просто|уже|постоянно|все время|всегда|часто|очень|каждый день) )*';
/** Who does it to me, in one word: never a word that asks. */
const HE_RU = '(?:(?:мой|моя|мои|наш|наша|все) )?(?!(?:кто|что|когда|почему|зачем|как|где|сколько|кот|кошка|собака|пес|никто|если) )[\\p{L}-]+';
const HE_EN = '(?:(?:my|our|his|her|the|all) )?(?!(?:who|what|when|why|how|where|did|does|do|is|was|if|nobody|cat|dog|car|phone|computer|laptop) )[\\p{L}-]+(?: (?!(?:who|what|when|why|how|did|does|do|if) )[\\p{L}-]+)?';
/** What I tell of how it is now, in more than one word: "I can't stop crying", "everything is awful", «плачу весь день». */
const FEELS_NOW = [
  "i(?:'m| am|m)? (?:(?:just|so|sitting|here|and|still|really|literally) )*(?:crying|sobbing|falling apart|breaking down|heartbroken|broken hearted|burn(?:t|ed) out|devastated|grieving|panicking|having (?:a|another|such a) (?:(?:really|very|bad|small|huge) )*(?:panic attack|breakdown|bad (?:day|time|night|week)|hard (?:day|time|night|week)|rough (?:day|time|night|week)))(?: (?:all (?:day|night|morning)|right now|every (?:day|night)|so much))?",
  "(?:just )?(?:crying|sobbing) (?:all (?:day|night)|right now|again|every (?:day|night))", "i (?:just )?(?:can'?t|cannot|couldn'?t) stop (?:crying|worrying|shaking)", "i cried (?:all (?:day|night)|today|again)",
  "i (?:feel|felt|am feeling) (?:(?:so|really|very|just|like|totally) )*(?:terrible|awful|horrible|crying|shit|crap|shitty|heartbroken|guilty|ashamed|betrayed|rejected|devastated|down|depressed|anxious)", "i(?:'ve| have|'m| am)?(?: got| in| having)? (?:(?:a|an|really|bad|severe|such|so much) )*(?:depression|anxiety|panic attacks?)", "(?:a )?panic attack",
  "(?:everything|it all|life|my life|all)(?:'s| is| feels| has gone| went| is going| goes)?(?: (?:so|all|just|really|too))* (?:bad|awful|terrible|horrible|wrong|falling apart|a mess|ruined|shit|too much|hard right now)", "(?:today (?:was|is) )?(?:such )?(?:a |the )?(?:bad|awful|terrible|horrible|hard|tough|rough|worst|shitty|crappy) (?:day|week|night|month)(?: (?:ever|today|of my life))?",
  "today (?:was|is|has been) (?:(?:so|really|just|such|too) )*(?:bad|awful|terrible|horrible|hard|the worst|much|a (?:bad|hard|terrible|horrible) day)", "сегодня (?:было |был |все |всё )*(?:ужасно|плохо|тяжело|хреново|кошмар)", "i (?:really )?(?:don'?t|do not) know (?:what to do|what i(?:'m| am) doing|what i should do|how to cope|how to go on)(?: (?:anymore|now|with my life|next))?", "my heart is broken", "(?:he|she) broke my heart",
  "(?:я )?(?:(?:просто|сижу и|весь день|целый день|всю ночь|опять|снова|постоянно|все время|сижу|уже) )*(?:плачу|реву|рыдаю)(?: (?:весь день|целый день|всю ночь|каждый день|каждую ночь|опять|снова|и .{2,80}|уже .{2,30}))?", "(?:я )?(?:опять |снова |просто )?в (?:депрессии|отчаянии|истерике|панике|полном отчаянии)", "(?:у меня|меня накрыла|опять|снова|накрыла)? ?(?:(?:опять|снова|сейчас|сильная|жуткая) )*(?:депрессия|паническая атака|панические атаки|истерика|нервный срыв|паника)",
  "(?:у меня |в жизни )?(?:все|всё) (?:(?:очень|совсем|так|просто|опять|снова|реально|как то) )*(?:плохо|ужасно|хреново|рушится|разваливается|достало|надоело|пропало|валится из рук|бесит|тяжело|сложно|идет не так|идёт не так|против меня)", "(?:я )?(?:уже |просто |реально )*не знаю (?:что|как) (?:мне )?(?:делать|быть|поступить|справиться|справляться)(?: (?:дальше|теперь))?",
  "(?:я )?не могу (?:успокоиться|перестать плакать|прийти в себя)", "(?:(?:сегодня|это|у меня|был|была|какой то|самый|такой) )*(?:ужасн|плох|тяж[её]л|худш|паршив|отвратительн|кошмарн)\\p{L}+ (?:день|неделя|ночь|вечер|месяц|период)", "(?:мне |у меня )?(?:разбили сердце|разбито сердце|сердце разбито)",
  // the same in the other language: what was known in one of them only
  "(?:(?:i|i'm|im|am|had|have|having|got|a|another|just|bad|yet) )*panic attacks?(?: (?:again|today|tonight|last night|yesterday|at (?:work|home|school|night)|right now))*", "(?:(?:у меня|меня|опять|снова|сейчас|сегодня|вчера|ночью|была|были|случилась|накрыла|очередная|сильная|жуткая|на работе) )*(?:паничк(?:а|и|у)|паническ\\p{L}+ атак\\p{L}*)(?: (?:опять|снова|сейчас|сегодня|на работе|ночью|накрыла|была))*",
  `(?:у меня |меня )?${LATELY_RU}(?:(?:сильная|жуткая|постоянная|накрыла|мучает) )*(?:тревога|тревожность)(?: (?:опять|снова|сейчас|накрыла|постоянно))*`, `(?:я )?${LATELY_RU}(?:выгорела?|перегорела?|раздавлена?|опустошена?|сломлена?|без сил|на нервах|на пределе|на грани|в стрессе|измотана?|вымотана?|(?:разваливаюсь|рассыпаюсь) на (?:части|куски))`,
  `(?:я )?${LATELY_RU}(?:проплакала?|прорыдала?)(?: (?:всю ночь|весь день|весь вечер|полночи|все утро))?`, "(?:я )?(?:(?:сегодня|вчера|опять|снова|весь день|всю ночь|весь вечер|полночи) )+(?:плакала?|рыдала?|ревела?)(?: (?:весь день|всю ночь|опять|снова))?", "(?:он|она|муж|жена|парень|девушка) (?:мне )?разбила? (?:мне )?(?:мо[её] )?сердце", "(?:мо[её] )?сердце (?:разбито|болит)",
  "(?:мне|(?:я )?чувствую себя) (?:(?:так|очень|ужасно|просто|безумно|сегодня|сейчас|невыносимо|страшно) )*(?:плохо|ужасно|отвратительно|паршиво|хреново|стыдно|обидно|виноват\\p{L}+|преданн?\\p{L}+|отвергнут\\p{L}+|униженн?\\p{L}+|использованн?\\p{L}+|разбит\\p{L}+)(?: за .{2,40})?", "(?:я )?(?:совсем |уже |просто |вообще )*ничего не чувствую(?: (?:совсем|больше|внутри))?", "(?:я )?(?:совсем |просто )?(?:потерялась|потерялся|запуталась|запутался) в (?:жизни|себе)",
  "(?:вся |моя |эта )*жизнь (?:(?:совсем|просто|так|очень|такая|это) )*(?:тяж[её]лая|сложная|жестокая|несправедливая|разваливается|рушится|кончена|сломана)(?: штука)?", "(?:(?:сегодня|это|был|была|самый|самая) )*(?:худш|ужасн|плох)\\p{L}+ (?:день|неделя|ночь|год|месяц) (?:в (?:моей )?жизни|моей жизни)", "(?:абсолютно )?никому нет (?:до меня )?дела(?: до меня)?",
  "(?:я )?(?:до сих пор|все еще|всё ещё|вс[её] равно) (?:его|е[её]) люблю", "(?:так )?жаль что (?:его|е[её]|их|тебя) (?:больше |сейчас )?(?:нет|не было) (?:рядом|со мной|с нами|здесь)", "(?:i|we) (?:just )?(?:had to |have to )?put (?:my|our|the) (?:(?:old|sweet|poor) )*(?:dog|cat|puppy|kitten|horse|rabbit|pet) (?:to sleep|down)(?: (?:today|yesterday|last \\w+))?", `(?:мне |нам |мы |я )?${LATELY_RU}(?:пришлось )?усып(?:ить|или|ила|ил) (?:(?:мо|наш)\\p{L}+ )?(?:собаку|кошку|кота|пса|щенка|питомца)`,
  "(?:i|we) (?:just |have |recently )*lost (?:my|our) (?:best|closest|only|dearest) friend(?: (?:today|yesterday|recently|last \\w+))?", `${HE_EN} friend (?:just |has )*(?:betrayed|dumped|abandoned|ghosted) me`,
  "(?:my )?(?:mom|mum|mother|dad|father|grandma|grandmother|grandpa|grandfather|husband|wife) (?:(?:doesn't|doesnt|does not|didn't|no longer) (?:(?:even|always) )?(?:remember|remembers|recognize|recognizes|know|knows)|(?:has )?(?:forgot|forgotten|forgets)) (?:me|my name|who i am)(?: anymore| any more| today| again| now)?",
  "(?:(?:моя|мой) )?(?:мама|папа|мать|отец|бабушка|дедушка|муж|жена) (?:(?:сегодня|уже|больше|опять|иногда|совсем|вчера) )*(?:(?:меня )?не (?:узнает|узнала|узнал|узна[её]т|помнит|вспомнила|вспомнил)|забыла?|забывает)(?: меня| мое имя| мо[её] имя| как меня зовут| кто я)?(?: такая| такой)?(?: больше)?",
  // afraid for the life of someone close
  `(?:я )?(?:мне )?(?:(?:очень|так|ужасно|безумно|сильно|постоянно|вс[её] время|каждый день|иногда|опять) )*(?:боюсь|страшно|переживаю|волнуюсь) (?:того )?что (?:(?:скоро|однажды|вдруг|сегодня|ночью) )*(?:${RELATIVE_RU}|он|она|они) (?:(?:скоро|однажды|вдруг|тоже|может|могут) )*(?:умр[её]т|умрут|умереть|уйд[её]т|уйдут|не выживет|не поправится|не проснется|не справится)(?: (?:скоро|раньше меня|без меня|один|одна))?`,
  `(?:я )?(?:(?:очень|так|ужасно|сильно|постоянно|вс[её] время) )*(?:боюсь|переживаю|волнуюсь|беспокоюсь) за (?:${RELATIVE_RU}|него|не[её]|них)`,
  `(?:i'm|i am|im|i feel) (?:(?:so|really|very|always|just|constantly) )*(?:scared|afraid|terrified|worried) (?:that )?(?:of losing|to lose|i'll lose|i will lose|i might lose) ${SOMEONE}`, "(?:я )?(?:(?:очень|так|ужасно|безумно|сильно|постоянно) )*(?:боюсь|страшно) (?:его|е[её]|потерять (?:его|е[её]|(?:(?:мо|сво)\\p{L}+ )?\\p{L}+))(?: потерять)?",
].map((one) => new RegExp(`^(?:${one})$`, 'u'));
/** What I tell that has just happened: "my mom died", "he left me", «меня уволили», «мы расстались». */
const HARD_NEWS = [
  `${SOMEONE} (?:just |has |have |had |suddenly )*(?:died|passed away|is dead|is gone|is dying|has cancer|had a stroke|had a heart attack|is in (?:the )?(?:hospital|icu|a coma)|is (?:very|really|seriously|terminally) (?:sick|ill))${WHEN_IT_WAS}`, `(?:we |i )(?:just )?(?:lost|buried) (?:my|our|the|him|her)(?: (?:mom|mum|mother|dad|father|baby|son|daughter|grandma|grandpa|grandmother|grandfather|brother|sister|husband|wife|friend|dog|cat|best friend|child))?${WHEN_IT_WAS}`,
  `(?:he|she|${SOMEONE}) (?:just |has )*(?:(?:left|dumped|abandoned|cheated on|walked out on|betrayed) me|broke up with me|wants (?:a )?divorce|wants to break up|filed for divorce|doesn'?t love me(?: anymore)?)${WHEN_IT_WAS}`, `i (?:just |was |got |have been |'ve been )*(?:dumped|cheated on|fired|laid off|let go|made redundant|evicted|diagnosed(?: with .{2,40})?)${WHEN_IT_WAS}`,
  `we(?:'re| are)? (?:just |both )*(?:broke up|split up|breaking up|getting (?:a )?divorced?|divorcing|separated|separating|had (?:a|another) (?:(?:big|huge|bad|terrible) )*(?:fight|argument)|fought)${WHEN_IT_WAS}`, `i (?:just )?(?:lost my (?:job|home|house)|lost everything|had a miscarriage|miscarried|have cancer|failed(?: (?:my|the|an|all my))? exams?)${WHEN_IT_WAS}`,
  `i (?:just |had |got into |'ve had )*(?:(?:a|another) (?:(?:big|huge|bad|terrible|stupid) )*(?:fight|argument)|fought|argued|fell out) with .{2,40}`,
  `(?:у меня |вчера |сегодня |недавно )*${RELATIVE_RU} (?:(?:вчера|сегодня|недавно|внезапно) )*(?:умер|умерла|умерли|скончал(?:ся|ась)|погиб|погибла|умирает|в больнице|в реанимации|в коме|тяжело болеет)${WHEN_IT_WAS_RU}`, `(?:у меня |вчера |сегодня |недавно )*(?:умер|умерла|скончал(?:ся|ась)|погиб|погибла) ${RELATIVE_RU}${WHEN_IT_WAS_RU}`, `(?:у меня )?[\\p{L}-]+ (?:больше|уже) нет`, `(?:вчера |сегодня )?(?:не стало [\\p{L}-]+|[\\p{L}-]+ не стало)${WHEN_IT_WAS_RU}`,
  `у (?:меня|[\\p{L}-]+) (?:нашли |обнаружили )?(?:рак|инсульт|инфаркт|выкидыш|горе|опухоль)${WHEN_IT_WAS_RU}`, `(?:он|она|муж|жена|парень|девушка|[\\p{L}-]+) (?:меня |от меня |мне )(?:бросил|бросила|уш[её]л|ушла|изменил|изменила|изменяет|предал|предала|разлюбил|разлюбила|больше не любит|не любит)${WHEN_IT_WAS_RU}`, `(?:он|она|муж|жена|парень|девушка|[\\p{L}-]+) (?:бросил|бросила|предал|предала|разлюбил|разлюбила|изменил|изменила|уш[её]л|ушла) (?:меня|мне|от меня|к другой|к другому|из семьи)${WHEN_IT_WAS_RU}`, `(?:муж|жена) (?:уш[её]л|ушла|хочет развода|подал на развод|подала на развод)${WHEN_IT_WAS_RU}`,
  `меня (?:только что |вчера |сегодня )?(?:бросил[аи]?|предал[аи]?|уволили|сократили|выгнали(?: с работы| из дома)?|кинул[аи]?|обманул[аи]?)${WHEN_IT_WAS_RU}`, `мы (?:с [\\p{L}-]+ )?(?:только что |вчера |сегодня |опять |снова |сильно )*(?:расстались|разошлись|разводимся|развелись|поссорились|поругались|расста[её]мся)(?: с .{2,30})?${WHEN_IT_WAS_RU}`,
  `(?:я )?(?:только что |вчера |сегодня |опять |снова |сильно )*(?:рассталась|расстался|развелась|развожусь|разв[её]лся|поссорилась|поссорился|поругалась|поругался|разругалась|разругался) с .{2,40}`, `(?:я )?(?:опять |снова |вчера |сегодня )*с [\\p{L}-]+ (?:опять |снова |сильно )*(?:рассталась|расстался|поссорилась|поссорился|поругалась|поругался|разругалась|разругался)`, `я (?:только что |вчера |сегодня )?(?:потеряла|потерял) (?:работу|маму|папу|реб[её]нка|сына|дочь|мужа|жену|брата|сестру|подругу|друга|вс[её]|бабушку|дедушку|собаку|кошку|кота)${WHEN_IT_WAS_RU}`,
  // the same in the other language: what was known in one of them only
  `(?:я |мы )?${LATELY_RU}(?:потеряла|потерял|потеряли) ${LATELY_RU}(?:(?:сво|мо|наш)\\p{L}* )?(?:маму|папу|реб[её]нка|малыша|малышку|сына|дочь|дочку|мужа|жену|брата|сестру|(?:лучш\\p{L}+ |близк\\p{L}+ )?(?:подругу|друга|человека)|бабушку|дедушку|собаку|кошку|кота|вс[её]|работу|дом|беременность)${WHEN_IT_WAS_RU}`, `(?:i|we) (?:just |have |recently )*lost (?:my|our|the) (?:pregnancy|twins?|little (?:one|boy|girl)|puppy|kitten|home|house|jobs?)${WHEN_IT_WAS}`,
  `у (?:меня|нас|[\\p{L}-]+) ${LATELY_RU}(?:был|была|случился|случилась|произош[её]л|нашли|обнаружили|подозревают) ${LATELY_RU}(?:выкидыш|замершая беременность|инфаркт|инсульт|рак|опухоль)${WHEN_IT_WAS_RU}`, `(?:я )?(?:пережила|перенесла) выкидыш${WHEN_IT_WAS_RU}`, `(?:my |our |the )?(?:wife|baby|son|daughter|sister) (?:was stillborn|had a (?:miscarriage|stillbirth))${WHEN_IT_WAS}`, `(?:мой |наш |мо[яей] )?(?:реб[её]нок|малыш|сын|дочь|дочка) родил(?:ся|ась) м[её]ртв\\p{L}+`, `they found (?:a |an )?(?:tumou?r|cancer)(?: in .{2,30})?${WHEN_IT_WAS}`,
  `(?:мы |я )?${LATELY_RU}(?:похоронили|похоронила|похоронил) (?:(?:мо|наш)\\p{L}+ )?(?:маму|папу|отца|сына|дочь|мужа|жену|брата|сестру|друга|подругу|бабушку|дедушку|собаку|кошку|кота|его|е[её])${WHEN_IT_WAS_RU}`, `(?:we|i) (?:just )?(?:buried|lost) (?:mom|mum|dad|grandma|grandpa|granny|grandmother|grandfather)${WHEN_IT_WAS}`, `${RELATIVE_RU} (?:очень |сильно |тяжело |серь[её]зно |неизлечимо )+(?:болен|больна|болеет|заболел|заболела)${WHEN_IT_WAS_RU}`, `[\\p{L}-]+ ${LATELY_RU}(?:поставили диагноз|диагностировали) .{2,40}`,
  `(?:я )?${LATELY_RU}(?:лиши(?:лась|лся) (?:работы|дома|жилья)|остал(?:ась|ся) без (?:работы|дома|жилья|денег)|попал[аи]? под сокращение)${WHEN_IT_WAS_RU}`, `меня ${LATELY_RU}(?:выселили|выселяют|увольняют|сокращают|отчислили|ограбили|обокрали|(?:обманули|развели) мошенники)${WHEN_IT_WAS_RU}`, `i (?:just |was |got |have been |'ve been |been )*(?:expelled|robbed|mugged|scammed)${WHEN_IT_WAS}`, `(?:я )?${LATELY_RU}(?:провалила?|завалила?|не сдала?) (?:(?:свой|все|этот|последний) )?(?:экзамен(?:ы)?|зач[её]т|сессию)(?: по .{2,30})?${WHEN_IT_WAS_RU}`,
  `от меня ${LATELY_RU}(?:уш[её]л|ушла) (?:муж|жена|парень|девушка)${WHEN_IT_WAS_RU}`, `(?:он|она|муж|жена|парень|девушка) ${LATELY_RU}(?:мне )?${LATELY_RU}(?:изменял[аи]?|изменяет)(?: мне)?${WHEN_IT_WAS_RU}`, `(?:мой |моя )?(?:он|она|муж|жена|парень|девушка) ${LATELY_RU}(?:хочет|требует|просит|решила?) (?:развод|развода|развестись|разойтись|расстаться|уйти от меня)${WHEN_IT_WAS_RU}`, `(?:(?:вчера|сегодня|недавно|только что|опять|снова) )+(?:расстались|разошлись|поссорились|поругались)`,
  `(?:он|она|муж|парень|девушка|[\\p{L}-]+) ${LATELY_RU}(?:расстал(?:ся|ась)|порвала?|разорвала? отношения) со мной${WHEN_IT_WAS_RU}`, `(?:he|she|${SOMEONE}) (?:just |has )*left me for (?:someone else|somebody else|another (?:woman|man|girl|guy)|him|her|my .{2,20})${WHEN_IT_WAS}`, `(?:he|she|${SOMEONE}) (?:wants to (?:leave me|get (?:a )?divorced?)|is leaving me|asked for a divorce)${WHEN_IT_WAS}`, `i (?:just |have )*(?:broke up|split up|separated) with .{2,40}`,
  `(?:i )?(?:(?:still|really|just|so) )*miss my (?:ex|ex[- ]\\p{L}+|old (?:life|friends|self)|former life)(?: so much| a lot)?`, `(?:я )?(?:(?:очень|так|ужасно|все еще|всё ещё|до сих пор|сильно) )*скучаю по (?:(?:мо|сво)\\p{L}+ )?(?:бывш\\p{L}+(?: (?:мужу|жене|парню|девушке))?|(?:прежней|старой|прошлой) жизни|старым друзьям|себе прежн\\p{L}+)(?: очень| сильно)?`,
  // shouted at, laughed at, bullied
  `${HE_EN} (?:(?:always|keeps|is|was|just|constantly|often|never stops) )*(?:yells?|yelled|yelling|screams?|screamed|screaming|shouts?|shouted|shouting|laughs?|laughed|laughing) at me${WHEN_IT_WAS}(?: (?:all the time|every day|at (?:work|school|home)|in class))*`, `(?!my (?:\\S+ )?(?:cat|dog|kitten|puppy|parrot|hamster|horse|plants?|hair|skin|phone|computer|printer|car) )${HE_EN} (?:(?:always|keeps|is|constantly|often|all|just) )*(?:humiliates?|humiliated|insults?|insulted|bull(?:y|ies|ied)|picks? on|makes? fun of|mocks?|hates?|ghosted|blocked) me${WHEN_IT_WAS}(?: (?:all the time|every day|at (?:work|school|home)|in class))*`,
  `(?=(?:.* )?на меня(?: |$))(?:на меня |${HE_RU} )(?:на меня )?${LATELY_RU}(?:на меня )?(?:на меня |${HE_RU} )?(?:на )?${LATELY_RU}(?:кричит|кричат|кричала?|кричали|ор[её]т|орут|орала?|наорала?|наорали|накричала?|накричали)(?: на меня)?(?: (?:постоянно|все время|каждый день|дома|на работе|при всех|опять|снова|сегодня|вчера))*`,
  `i(?:'m| am| was| get| got| have been|'ve been|m)? (?:(?:being|getting|always|constantly|often) )*(?:bullied|harassed|picked on|teased|mocked|laughed at|made fun of|humiliated)(?: (?:at|in|by) [\\p{L}' ]{2,30})?${WHEN_IT_WAS}`, "(?:меня|надо мной|(?:все|они|дети|коллеги|одноклассники|одноклассницы|ребята) (?:меня|надо мной)) (?:(?:все|опять|снова|постоянно|каждый день|в школе|на работе|в классе|дома|в универе|дети|коллеги|одноклассники) )*(?:травят|травили|буллят|гнобят|дразнят|обижают|унижают|унижали|издеваются|издевались|смеются|смеялись|ненавидят)(?: (?:в школе|на работе|в классе|дома|в универе|дети|коллеги|одноклассники|каждый день|постоянно|все|опять|снова))*",
  `${HE_RU} меня ${LATELY_RU}(?:ненавидит|унижает|унизила?|оскорбляет|оскорбила?|травит|гнобит|игнорирует|заблокировала?|предала?|обманывает)${WHEN_IT_WAS_RU}`, `(?:лучшая подруга|лучший друг) ${LATELY_RU}(?:меня )?(?:предала?|бросила?|кинула?)(?: меня)?${WHEN_IT_WAS_RU}`, `(?:он|она|парень|девушка) ${LATELY_RU}(?:пропала?|исчез(?:ла)?) и (?:больше )?не (?:отвечает|пишет|звонит)`, "(?:he|she|my \\p{L}+) (?:(?:just|still) )*(?:won'?t|doesn'?t|isn'?t|never|stopped) (?:answer(?:s|ing)?|repl(?:y|ies|ying)|respond(?:s|ing)?)(?: to)? (?:me|my (?:texts|messages|calls))(?: any ?more)?",
  // a child, a baby that does not come, a fire, debts, prison
  `(?:i|we) (?:just )?had an abortion${WHEN_IT_WAS}`, `(?:я )?${LATELY_RU}сделала аборт${WHEN_IT_WAS_RU}`, "(?:i|we) (?:can'?t|cannot|can not) (?:get pregnant|conceive|have (?:kids|children|a baby))", "(?:я |мы )?(?:никак )?не (?:могу|можем|получается) (?:забеременеть|зачать|родить|иметь детей)", "(?:i'm|i am|im|we are|we're) infertile", "у (?:меня|нас) бесплодие", "(?:i'm|i am|im) pregnant and .{0,20}(?:scared|alone|afraid|terrified)", "(?:я )?беременна и .{0,15}(?:страшно|одна|боюсь)",
  `${SOMEONE} (?:just |has |have )*(?:killed (?:himself|herself|themselves)|took (?:his|her|their) (?:own )?life|committed suicide|died by suicide)${WHEN_IT_WAS}`, `${SOMEONE} (?:just )?(?:is in (?:jail|prison)|went to (?:jail|prison)|(?:got|was) arrested)${WHEN_IT_WAS}`, `(?:мо\\p{L}+ )?(?:брата|сестру|мужа|жену|сына|дочь|папу|отца|маму|друга|подругу|парня) ${LATELY_RU}(?:посадили|арестовали|задержали)${WHEN_IT_WAS_RU}`, "(?:мой |моя )?(?:брат|сестра|муж|жена|сын|дочь|папа|отец|мама|друг|подруга|парень) (?:сидит )?в тюрьме",
  "i(?:'m| am|m| have| started| have started)? (?:relapsed|(?:drinking|using|gambling) again)", "(?:я )?(?:опять |снова )?(?:сорвалась|сорвался|запила|запил)", "(?:я )?(?:опять|снова) (?:пью|начала? пить|употребляю)", `(?:our|my) (?:house|home|apartment|flat) (?:just )?(?:burned|burnt) down${WHEN_IT_WAS}`, `(?:i|we) lost (?:our|my|the) (?:home|house|apartment|flat|everything) in (?:a|the) (?:fire|flood)${WHEN_IT_WAS}`, `(?:у (?:нас|меня) ${LATELY_RU}сгорел[аи]? (?:дом|квартира|дача)|(?:наш |мой |наша |моя )?(?:дом|квартира|дача) ${LATELY_RU}сгорела?)${WHEN_IT_WAS_RU}`,
  "(?:i'm|i am|im|we're|we are) (?:in debt|bankrupt|drowning in debt)", "(?:i|we) (?:have|'ve got) no money left", "(?:я |мы )?(?:вся |весь |все )?в долгах(?: по уши)?", "у (?:меня|нас) (?:совсем |больше )?не осталось денег", "i(?:'m| am|m) (?:so )?jealous of (?:everyone|everybody)", "я (?:всем|всем вокруг) завидую",
  "(?:my|our) (?:son|daughter|kids?|child|children|mom|mum|mother|dad|father|parents|sister|brother|family|wife|husband|friends?|grandson|granddaughter|ex) (?:(?:just|still|really) )*(?:doesn't|doesnt|does not|don't|dont|do not|won't|wont|will not|refuses? to|never wants? to|stopped)(?: even| ever)?(?: want(?: to)?)?(?: ever)? (?:see|seeing|speak to|speaking to|talk to|talking to|visit|visiting|know|call|calling|answer|answering|need) me(?: anymore| any more| now| again| at all)?",
  `(?:i|we) (?:just )?had a stillbirth${WHEN_IT_WAS}`, `(?:(?:the )?doctors? (?:said|says?|found|heard) |they (?:said|found|heard) )?(?:there (?:is|was|'s) )?no heartbeat(?: anymore)?${WHEN_IT_WAS}`, `(?:my )?(?:husband|wife|boyfriend|girlfriend|partner) (?:has )?(?:cheated|been cheating|was cheating|is cheating)(?: on me)?${WHEN_IT_WAS}`,
  `(?:my )?(?:mom|mum|mother|dad|father|grandma|grandpa|sister|brother|husband|wife|son|daughter|best friend) (?:has|had|was diagnosed with|got) (?:a |an )?(?:brain )?(?:tumou?r|cancer|stroke|heart attack|leukemia|dementia|alzheimer's|car crash|car accident)${WHEN_IT_WAS}`, `(?:my )?(?:mom|mum|mother|dad|father|grandma|grandpa|sister|brother|husband|wife|son|daughter|best friend) (?:was in|had|got into) (?:a|an) (?:\\S+ )?(?:crash|accident)${WHEN_IT_WAS}`,
  `(?:врачи? (?:сказали?|говор\\p{L}+) )?(?:что )?(?:у (?:ребенка|ребёнка|малыша|него|нее|неё) )?(?:сердце (?:больше )?не бь[её]тся|сердцебиения (?:больше )?нет|нет сердцебиения)${WHEN_IT_WAS_RU}`, `(?:мо[йя] )?(?:мама|папа|сестра|брат|муж|жена|сын|дочь|дочка|бабушка|дедушка|подруга|друг) (?:(?:вчера|сегодня|недавно) )?попала? в (?:\\S+ )?(?:аварию|дтп|больницу|реанимацию)${WHEN_IT_WAS_RU}`,
].map((one) => new RegExp(`^(?:(?:so|well|and|omg|oh god|ну|вот|и|боже) )*(?:${one})$`, 'u'));
const toldAs = (given: string) => (/\?\s*$/.test(given) ? '' : given.toLocaleLowerCase().replace(/[’‘]/gu, "'").replace(PUNCT, ' ').trim());

/** Whether I tell how bad it is now, or something hard that has happened. A question ends with "?" or starts like one. */
export const feelsNow = (given: string): boolean => FEELS_NOW.some((one) => one.test(toldAs(given)) || one.test(toldAs(withoutWhy(given))));
export const hardNews = (given: string): boolean => HARD_NEWS.some((one) => one.test(toldAs(given)));

/** What hard news gets when nothing of mine tells of it: one sentence, my own note for such a day, and who I could write
 * to, behind a button and without the one it is about. No old line and no photo: they may be of the very same person. */
export function heavyDay(given: string, life: LeadLife, marks: Marks, but: string | null = null): Extract<Reply, { kind: 'held' }> {
  const notes = notesForMe(life.mine);
  return { kind: 'held', quote: null, note: notes.length ? notes[notes.length - 1][1] : null, writeTo: writeTo(life, marks, 4).filter((name) => name !== but).slice(0, 3), say: helpWords(inRussian(given)).alone };
}

/** The person a question is only the name of ("grandpa", "дедушка", "Anna Berg"), or null. */
export function nameAlone(q: Asking, given: string): string | null {
  if (!q.own.length || q.kinds.size || q.timed || (given.match(/[\p{L}]+/gu) ?? []).length > 3) return null;
  const named = new Set(q.names.flat());
  if (named.size !== 1 || !q.names.every((each) => each.length)) return null;
  return [...named][0];
}

const WRITE_TO = /(?<![\p{L}])(?:who\s+(?:should|could|can)\s+i\s+(?:call|write|text|talk|reach)|кому\s+(?:(?:мне|я|можно|могу|мог(?:ла)?|бы)\s+)*(?:позвонить|написать)|с\s+кем\s+(?:(?:мне|я|можно|могу|бы)\s+)*поговорить)|^\s*(?:i\s+(?:really\s+|just\s+)?(?:need|want)\s+(?:to\s+talk\s+to\s+(?:someone|somebody|anyone)|someone\s+to\s+talk\s+to)|(?:мне\s+(?:нужно|надо)|я\s+хочу|хочу|хочется)\s+(?:с\s+кем-?\s?(?:то|нибудь)\s+)?поговорить(?:\s+с\s+кем-?\s?(?:то|нибудь))?)[\s.!]*$/iu;

/** Whether a question asks who to write to ("who should I call"). */
export const asksWhoToWrite = (given: string) => WRITE_TO.test(given);
/** Only to write: whoever wants to talk to someone now isn't sent to somebody I haven't written to for years. */
const ONLY_WRITE = /(?<![\p{L}])(?:i\s+(?:write|text)|написать)(?![\p{L}])/iu;

/** Up to three people I could write to: my people first, in the order Me shows them, then the ones I wrote with latest, then
 * most. Never a group, an address or a number nobody has a name for (people.ts: nobody), someone I said has died
 * or a line of mine says so (over.ts), someone I keep out of Today, or whoever never wants to hear from me again
 * (lastwords.ts): this is the app bringing them up. */
export function writeTo(life: Pick<LeadLife, 'people' | 'mine' | 'parted' | 'young' | 'months' | 'today'>, marks: Marks, limit = 3): string[] {
  const mine = life.months ? myPeopleList({ months: life.months, people: life.people as Life['people'] }, life.mine, life.today).map(({ name }) => name) : [];
  const first = (name: string) => (mine.includes(name) ? mine.indexOf(name) : mine.length);
  const close = (name: string) => (said(life.mine, mineKey.personClose(name)) ? 0 : 1);
  const all = life.people
    .filter((person) => !person.group && !nobody(life.mine, person.name) && !marks.gone.has(person.name) && !marks.quiet.has(person.name) && !maybeGone(life.mine, person.name))
    .sort((a, b) => first(a.name) - first(b.name) || close(a.name) - close(b.name) || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0) || b.messages - a.messages);
  const out: string[] = [];
  for (const { name } of all) {
    if (out.length >= limit) break;
    if (!life.parted?.(name) && !life.young?.(name)) out.push(name);
  }
  return out;
}

/** Who I can reach now: up to three people I can call (never someone who has died or that I keep out of Today), and when
 * there are none, two people I could write to. Nobody when someone `hurt`s me: it may be one of them. My people come first,
 * in the order Me and the hard day show them (about.ts: myPeopleList), then the others, the latest I wrote with first.
 * Whoever I typed a number for comes before a number from my contacts, and those are offered for my people only: a landlord
 * is in my contacts too. `who` wrote what I'm worried about: they come before everyone, with either number. After a quarrel
 * that ended it (lastwords.ts) only somebody I chose myself stays: one of my people, or a number I typed. */
export function help(life: Pick<LeadLife, 'people' | 'mine' | 'months' | 'today' | 'phones' | 'parted' | 'young'>, marks: Marks, hurt = false, who: string | null = null): Extract<Reply, { kind: 'help' }> {
  if (hurt) return { kind: 'help', call: [], near: [], hurt };
  const chosen = (name: string) => name === who || !!said(life.mine, mineKey.personClose(name)) || !!telLink(phoneOf(life.mine, name));
  const mine = myPeopleList({ months: life.months ?? new Map(), people: life.people as Life['people'] }, life.mine, life.today)
    .filter((person) => (chosen(person.name) || !life.parted?.(person.name)) && (person.name === who || !life.young?.(person.name)) && !person.gone && !marks.gone.has(person.name) && !marks.quiet.has(person.name) && !maybeGone(life.mine, person.name))
    .map((person) => person.name);
  const names = [...new Set([...mine, ...writeTo(life, marks, Infinity)])];
  const typed = names.filter((name) => telLink(phoneOf(life.mine, name)));
  const first = names.filter((name) => name === who);
  const call = [...new Set([...first, ...typed, ...mine])].flatMap((name) => {
    const number = numberFor(life.mine, name, life.phones);
    return number ? [{ name, number }] : [];
  });
  return { kind: 'help', call: call.slice(0, 3), near: call.length ? [] : [...new Set([...first, ...names])].slice(0, 2) };
}

/** The help for what I typed: who `help` names, and whether the emergency numbers come first. */
export const helpWith = (given: string, life: LeadLife, marks: Marks): Extract<Reply, { kind: 'help' }> => ({ ...help(life, marks, hurtBy(given)), ...(urgent(given) ? { now: true as const } : {}) });

/** Their words to me, the newest first: the warm ones (people.ts: theirWords), and when there are few, their latest others
 * too. `out` leaves out what is from a time in care. */
export function wordsFrom(all: Pair[], name: string, limit = 3, out_: Hide = null): Quote[] {
  const pairs = out_ ? all.filter((pair) => pair.person === name && !out_(pair)) : all;
  const warm = [...(out_ ? theirWords(pairs, { name, group: false }) : keepTheirWords(all, { name, group: false }))].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const out: Quote[] = warm.slice(0, limit).map((one) => ({ who: name, ...one }));
  if (out.length >= limit) return out;
  const seen = new Set(out.map((one) => one.said.toLowerCase()));
  for (let i = pairs.length - 1; i >= 0 && out.length < limit; i--) {
    const pair = pairs[i];
    if (pair.person !== name || !pair.said.trim() || seen.has(pair.said.trim().toLowerCase())) continue;
    seen.add(pair.said.trim().toLowerCase());
    out.push({ who: name, said: pair.said.trim(), ...theirDay(pair.day, pair.wrote) });
  }
  return out.sort((x, y) => (x.day < y.day ? 1 : x.day > y.day ? -1 : 0));
}

/** Says of a talk or a line that it is from a time I handle with care, which the question doesn't name (ask.ts:
 * careHidden). Null when no time is. */
type Hide = ((one: Dated) => boolean) | null;

/** Without a message from someone, or of mine to them. A Russian name (words.ts: declines) stands before the sentence. */
const noneFrom = (name: string) => (ru.declines(name) ? `У меня нет сообщений от ${ru.personRu(name, 1)}.` : `${name}: сообщений мне здесь нет.`);
const noneTo = (name: string) => (ru.declines(name) ? `На этом телефоне нет моих сообщений для ${ru.personRu(name, 1)}.` : `${name}: моих сообщений на этом телефоне нет.`);
/** What is quoted is from another time than the one asked for: that comes first. A time that is still to come has its own answer. */
function notFromThen(name: string, times: Time[], russian: boolean, mine: boolean, today: string): string {
  const over = times.filter(([, from]) => from <= monthNumber(today));
  if (!over.length) return '';
  if (!russian) return `This phone keeps no words of ${mine ? `mine to ${firstOf(name)}` : `${firstOf(name)}’s`} from ${joined(over.map(([label]) => label))}. `;
  const then = ru.inWords(over.map(([, from, until]) => ru.forTime(from, until)));
  if (mine) return `Моих слов ${then} здесь нет (${name}). `;
  return ru.declines(name) ? `Слов от ${ru.personRu(name, 1)} ${then} здесь нет. ` : `${name}: ${then} слов здесь нет. `;
}
/** What a question about someone gets when all it would quote is from a time I handle with care: that it is, no word of it. */
function inCareSaid(name: string, russian: boolean, which: 'all' | 'then' | 'about'): string {
  if (russian) return `${ru.declines(name) ? `Сообщения от ${ru.personRu(name, 1)}` : `${name}: сообщения`}${{ all: '', then: ' за это время', about: ' об этом' }[which]} относятся ко времени, к которому я отношусь бережно. Они в «Моей истории».`;
  return `What ${firstOf(name)} wrote to me${{ all: '', then: ' then', about: ' about that' }[which]} is from a time I handle with care. It is in My story.`;
}

const KIND_WORDS = new WeakMap<Pair[], Quote[]>();

/** The kindest things people wrote me, the warmest and newest first, read once per list of replies. */
export function kindWords(pairs: Pair[]): Quote[] {
  let kept = KIND_WORDS.get(pairs);
  if (!kept) {
    const best = new Map<string, Quote & { score: number }>();
    for (const pair of pairs) {
      const text = pair.said.trim();
      if (!text || text.length > 240) continue;
      const score = warmth(text);
      if (score < 2) continue;
      const key = `${pair.person}\n${text.toLowerCase()}`;
      const had = best.get(key);
      const at = theirDay(pair.day, pair.wrote);
      if (!had || at.day > had.day) best.set(key, { who: pair.person, said: text, ...at, score });
    }
    kept = [...best.values()].sort((a, b) => b.score - a.score || (a.day < b.day ? 1 : -1)).map(({ score: _, ...quote }) => quote);
    KIND_WORDS.set(pairs, kept);
  }
  return kept;
}

const LINES = 24;
/** A line without its capitals and marks: "Miss you too!" and "miss you too" are the same words. */
const bareWords = (text: string) => (ru.fold(text).match(/[\p{L}\p{N}]+/gu) ?? []).join(' ');
const lineKey = ({ day, said: words }: { day: string; said: string }) => `kind ${day} ${words.length}`;

/** Kind lines in the order they take turns: the kindest of each person first, then the next of each, the same words only once. */
function inTurns(kind: Quote[]): Quote[] {
  const heard = new Set<string>();
  const by = new Map<string, Quote[]>();
  for (const one of kind) {
    const same = bareWords(one.said);
    if (heard.has(same)) continue;
    heard.add(same);
    const had = by.get(one.who);
    if (had) had.push(one);
    else by.set(one.who, [one]);
  }
  const out: Quote[] = [];
  const most = Math.max(0, ...[...by.values()].map((all) => all.length));
  for (let i = 0; i < most && out.length < LINES; i++) for (const all of by.values()) if (all[i]) out.push(all[i]);
  return out.slice(0, LINES);
}

/** The kind lines a hard moment may get, from another place each time the app opens (each day without `life.told`). Never from someone
 * who has died or that I keep out of Today, never from a time I handle with care: nothing comes by surprise. */
function kindLines(life: LeadLife, marks: Marks): Quote[] {
  const allowed = kindWords(life.pairs).filter((one) => !marks.gone.has(one.who) && !marks.quiet.has(one.who) && !maybeGone(life.mine, one.who) && !touchesCare(caredBy(marks), one));
  // what asks me something ("How are you, sweetheart?") waits for its turn after the others, and what is a little warm isn't needed when there is enough
  const asks = ({ said: words }: Quote) => /\?\s*$/u.test(words);
  const all = allowed.filter((one) => !asks(one));
  const warmest = inTurns(all.filter((one) => warmth(one.said) > 2));
  const lines = warmest.length > 4 ? warmest : inTurns(all);
  const day = Math.floor(Date.parse(`${life.today}T00:00:00Z`) / 86400000) || 0;
  const start = life.told ? Math.floor(life.told.from * lines.length) : day % (lines.length || 1);
  return [...lines.slice(start), ...lines.slice(0, start), ...(lines.length > 4 ? [] : inTurns(allowed.filter(asks)))];
}

/** One kind line of each of these people, each in other words, and others when I ask again (dark.ts: "Do I have friends?"). */
export function oneOfEach(life: LeadLife, names: string[], fine: (one: Quote) => boolean): Quote[] {
  const kind = kindWords(life.theirs ?? life.pairs).filter(fine);
  const heard = new Set<string>();
  return names.flatMap((name) => {
    const one = nextOf(life.told, kind.filter(({ who, said: words }) => who === name && !heard.has(bareWords(words))), lineKey);
    if (!one) return [];
    heard.add(bareWords(one.said));
    return [one];
  });
}

/** What a hard moment gets: my own note for it or a kind line, and the people I could write to. */
export const comfort = (life: LeadLife, marks: Marks): Extract<Reply, { kind: 'held' }> => ({ kind: 'held', ...holding(life, marks), writeTo: writeTo(life, marks) });

/** Something to hold on a hard day: a note I wrote myself for a day like this, the newest first, else a kind line someone wrote me.
 * Asked again it is the next one, my notes before the lines, until each was shown. */
export function holding(life: LeadLife, marks: Marks): { quote: Quote | null; note: string | null } {
  const notes = notesForMe(life.mine).map(([day, words]) => ({ day, said: words, note: true as const })).reverse();
  const next = nextOf<Quote | (typeof notes)[number]>(life.told, [...notes, ...kindLines(life, marks)], lineKey);
  if (!next) return { quote: null, note: null };
  return 'note' in next ? { quote: null, note: next.said } : { quote: next, note: null };
}

// ---------- a person ----------

const WHO_IS = /^\s*(?:who\s*(?:is|was|['’]s|s)\b|whos\b|tell\s+me\s+about\b|what\s+(?:is|was|does)\s+.+\s+(?:to\s+me|mean\s+to\s+me)\b)|^\s*расскажи(?:те)?\s+(?:мне\s+)?(?:про|об?)\s|^\s*кто\s+(?:так(?:ой|ая|ие)\s+|для\s+меня\s+|мне\s+)?/iu;
const WROTE = /\bwhat\s+(?:did|does|has)\s+.+\s+(?:write|written|say|said|tell|told|ask|asked|text|texted|mention|mentioned)\b|\b(?:words|messages)\s+from\b|(?<![\p{L}])что\s+(?:мне\s+)?(?:(?!(?:я|мы)(?![\p{L}]))[\p{L}-]+\s+){0,2}(?:мне\s+)?(?:писал|писала|написал|написала|говорил|говорила|сказал|сказала|пишет)/iu;

const I_WROTE = /\bwhat\s+(?:did|have)\s+I\s+(?:last\s+)?(?:write|written|say|said|tell|told|text|texted|send|sent|ask|asked|answer|answered|reply|replied)\b|(?<![\p{L}])что\s+я\s+(?:\p{L}+\s+){0,2}?(?:писал|написал|говорил|сказал|ответил|отвечал|спросил|спрашивал)а?(?![\p{L}])/iu;

/** "What did Leo and I talk about", "what do I write about with Mom", «о чём мы говорили». */
const TALKED_ABOUT =
  /\bwhat\s+(?:did|do|have|had|were|are)\b.*\b(?:talk(?:ed|ing)?|chat(?:ted|ting)?|text(?:ed|ing)?|writ(?:e|ing|ten)|speak(?:ing)?|spoken|discuss(?:ed|ing)?)\b(?:\s+with\b.*)?\s+about\b|\bwhat\s+(?:did|do|have|had|were|are)\b.*\bdiscuss(?:ed|ing)?\b|(?<![\p{L}])о\s+ч[её]м\s.*(?<![\p{L}])(?:говор|общ[аи]|перепис|пис[аы]|пиш|болта|разговар)/iu;

const SAID_VERB = 'write|wrote|written|say|said|tell|told|text|texted|send|sent|ask|asked';
/** "What was the last thing Grandpa wrote to me?", "my first message to Leo", «последнее сообщение от мамы». */
const END = new RegExp(
  `\\b(?:(first)|last|latest|most\\s+recent|final)\\s+(?:(?:ever|text|chat)\\s+)?(?:things?|words?|messages?|texts?|lines?)\\b|\\b(?:(first)|last)\\s+(?:${SAID_VERB})\\b|\\b(?:${SAID_VERB})(?:\\s+to)?(?:\\s+\\p{L}+)?\\s+(?:(first)|last)\\s*[?.!]*$`,
  'iu',
);
const END_RU = /(?<![\p{L}])(?:(перв(?:ое|ые|ым|ыми|ый(?=\s+раз))|сначала)|последн(?:ее|ие|им|ими|ий(?=\s+раз)))(?![\p{L}])(?!\s+врем)/iu;
const SAID_RU = /(?<![\p{L}])(?:сообщени|слов|фраз|(?:на)?писал|сказал|говорил|прислал|ответил)/iu;
/** Not when, how many or who: the counted answers have the day and the numbers. */
const NOT_WORDS = /\b(?:when|how|who|whom|where|why|between|which\s+(?:day|month|year)|what\s+(?:day|time|year|month))\b|(?<![\p{L}])(?:когда|сколько|кто|кого|где|почему|зачем|между|как(?:ого|ой)\s+(?:дня|числа|день|год))(?![\p{L}])/iu;
const BY_ME = new RegExp(`\\bI\\s+(?:(?:ever|last|first)\\s+)?(?:${SAID_VERB})\\b|\\bdid\\s+I\\b|\\bmy\\s+(?:very\\s+)?(?:first|last|latest|most\\s+recent|final)\\b(?!.*\\bfrom\\b)|(?<![\\p{L}])(?:я|мо[её]|мои)(?![\\p{L}])`, 'iu');
type End = { last: boolean; mine: boolean };
export function endAsked(given: string): End | null {
  if (NOT_WORDS.test(given)) return null;
  const end = END.exec(given) ?? (SAID_RU.test(given) ? END_RU.exec(given) : null);
  return end ? { last: !(end[1] ?? end[2] ?? end[3]), mine: BY_ME.test(given) } : null;
}

/** Both of us: "what did Leo and I write about the move". */
const TOGETHER = /\b(?:we|and\s+i|me\s+and|i\s+and)\b|(?<![\p{L}])мы(?![\p{L}])/iu;

/** The one person a question is about, and whether it asks who they are, what they wrote me, what I wrote to them, or what we
 * talked about. `topic` says that it names what they wrote about, which "what did Anna write about" doesn't. */
export function personAsked(name: string | null, given: string, topic = false): { name: string; asks: 'who' | 'wrote' | 'mine' | 'both'; side?: 'them' | 'me' } | null {
  if (!name) return null;
  const side = TOGETHER.test(given) ? null : I_WROTE.test(given) ? 'me' : WROTE.test(given) ? 'them' : null;
  if (TALKED_ABOUT.test(given) && !(topic && side)) return { name, asks: 'both', ...(side ? { side } : {}) };
  if (I_WROTE.test(given)) return { name, asks: 'mine' };
  if (WROTE.test(given)) return { name, asks: 'wrote' };
  // «кто мне звонил, пока ...» asks who did it, and not who somebody is
  if (WHO_IS.test(given) && !/\b(?:best|bestie|лучш)/iu.test(given) && !/^\s*кто\s+(?:мне\s+|меня\s+|нам\s+|со мной\s+)\p{L}{2,}(?:л|ла|ли|лся|лась|лись)\s/iu.test(given)) return { name, asks: 'who' };
  return null;
}

export const asLine = (quote: Quote, russian: boolean): Entry => ({
  day: quote.day,
  ...(quote.replied ? { replied: quote.replied } : {}),
  kind: 'their words',
  text: `${quote.who}: “${quote.said}”${quote.answered ? (russian ? ' (в этот день мой ответ)' : ' (I answered on this day)') : ''}`,
});

/** Of some lines of mine, those that name this person: by their name, by another name I call them, or by the family word
 * they are to me in either language (person.ts: mentions; plain lookups, no pattern made per line). */
export function naming(life: LeadLife, name: string, lines: Entry[]): Entry[] {
  const person = { name, group: false };
  const kin = kinOf(name);
  const also = [...calledNames(life.mine, person, life.people as Person[]), ...(kin ? kinWords(kin) : [])];
  return mentions(lines, { ...person, short: shortName(person, life.people as Person[]), also });
}

/** What each word of a topic may be found as. */
const topicsOf = (topic: string[], q: Asking, look: Set<string>[]) => topic.map((word) => (q.own.includes(word) ? look[q.own.indexOf(word)] : new Set([word, ...(MEANING.get(word) ?? [])])));

const A_JOB = stem('job');
const SAYS_JOB = /(?<![\p{L}])(?:jobs?|work|working|worked|office|boss|интервью|собеседовани[а-яё]*|работ[а-яё]*)(?![\p{L}])/iu;
const STARTS = new WeakMap<Set<string>[], RegExp[]>();
/** Whether some words have everything a question asks about. "Sunday works" is not about a job. Twenty thousand messages are read for
 * one question, so only those with the first letters of each word are split into words. */
/** What is said without the addresses of pages in it: a link has words nobody said. */
const unlinked = (text: string): string => (text.includes('://') ? text.replace(/\S+:\/\/\S+/gu, ' ').trim() : text);
const isAbout = (given: string, about: Set<string>[]) => {
  if (!about.length) return true;
  const text = unlinked(given);
  let starts = STARTS.get(about);
  if (!starts) STARTS.set(about, (starts = about.map((each) => new RegExp([...each].map((word) => word.slice(0, 3).replace(/[^\p{L}\p{N}]/gu, '.')).join('|'), 'u'))));
  const plainText = ru.fold(text);
  if (!about.every((each, i) => (each.has(A_JOB) ? SAYS_JOB.test(text) : starts[i].test(plainText)))) return false;
  const said = words(text);
  return about.every((each) => each.has(A_JOB) || said.some((word) => each.has(word)));
};

/** "What did I write to Paul (about the ladder, in March)": my own words to them, the newest first. */
function myWordsTo(life: LeadLife, name: string, russian: boolean, others: Entry[], about: Set<string>[], hide: Hide, times: Time[]): Reply {
  const to = (life.toThem?.() ?? []).filter((one) => one.person === name && !!one.said.trim());
  const rest = others.filter((entry) => !(entry.kind === 'chat' && entry.text.startsWith(`Me to ${name}: `)));
  const first = firstOf(name);
  if (!to.length) return { kind: 'unknown', why: russian ? noneTo(name) : `I have no messages to ${name} on this phone.`, rest };
  const on = times.length ? to.filter(({ day }) => times.some(([, from, until]) => from <= monthNumber(day) && monthNumber(day) <= until)) : to;
  const some = (on.length ? on : to).filter((one) => isAbout(one.said, about));
  const shown = hide ? some.filter((one) => !hide(one)) : some;
  if (!shown.length) {
    if (some.length) return { kind: 'unknown', why: russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : `What I wrote to ${first} about that is from a time I handle with care. It is in My story.`, rest };
    return { kind: 'unknown', why: russian ? 'В моих сообщениях этого нет.' : `Nothing I wrote to ${first} says that.`, rest };
  }
  const [last, ...more] = shown.slice(-4).reverse();
  const say = `${on.length ? '' : notFromThen(name, times, russian, true, life.today)}${russian ? `${dateOf(last.day, true)}, мои слова (${name}): ${quoted(last.said, true)}` : `I wrote to ${name} on ${when(last.day)}: “${last.said}”`}`;
  return { kind: 'answer', say, from: 'chats', lines: more.map((one): Entry => ({ day: one.day, kind: 'chat', text: `Me to ${name}: “${one.said}”` })), rest };
}

/** "What did I write about Leo", "what did I say about my job": my own lines that have it, the newest first, then what I wrote to others
 * about it. Null when there are none. */
function myWordsAbout(life: LeadLife, topic: Set<string>[], who: string | null, russian: boolean, others: Entry[], hide: Hide, times: Time[]): Reply | null {
  const then = (day: string) => !times.length || times.some(([, from, until]) => from <= monthNumber(day) && monthNumber(day) <= until);
  const forms = who && !isEveryday(who.split(' ')[0].toLowerCase()) ? new Set(formsOf(namesOf(life, who)).flatMap((each) => words(each))) : null;
  const some = ownOf(life.found).filter((entry) => then(entry.day) && !hide?.(entry));
  const own = (who ? naming(life, who, some) : some.filter((entry) => isAbout(entry.text, topic))).reverse();
  const sent = (life.toThem?.() ?? []).filter((one) => one.person !== who && !!one.said.trim() && then(one.day) && !hide?.(one) && (who ? !!forms && words(one.said).some((word) => forms.has(word)) : isAbout(one.said, topic)));
  const told = sent.reverse().map((one): Entry => ({ day: one.day, kind: 'chat', text: `Me to ${one.person}: “${one.said}”` }));
  const [first, ...more] = [...own.slice(0, 4), ...told.slice(0, 4)];
  if (!first) return null;
  const say = own.length ? phrase(first, russian) : russian ? `${dateOf(sent[0].day, true)}, мои слова (${sent[0].person}): ${quoted(sent[0].said, true)}` : `I wrote to ${sent[0].person} on ${when(sent[0].day)}: “${sent[0].said}”`;
  return { kind: 'answer', say, from: own.length ? fromOf(first) : 'chats', lines: more.slice(0, 3), rest: others.filter((entry) => entry !== first && !more.slice(0, 3).includes(entry)) };
}

/** The last or the first words this phone keeps from someone, or of mine to them: the ones asked about, and no others that say more. Null when
 * there are none, and a day in care is said to be that. When several are from that day, nothing here knows which came last. */
function oneEnd(life: LeadLife, name: string, { last, mine }: End, topic: Set<string>[], times: Time[], russian: boolean, others: Entry[], hide: Hide): Reply | null {
  const on = (pair: Pair) => (mine ? pair.day : theirDay(pair.day, pair.wrote).day);
  const some = (mine ? (life.toThem?.() ?? []) : (life.theirs ?? life.pairs)).filter((pair) => pair.person === name && !!pair.said.trim() && isAbout(pair.said, topic)
    && (!times.length || times.some(([, from, until]) => from <= monthNumber(on(pair)) && monthNumber(on(pair)) <= until)));
  if (!some.length) return null;
  const day = some.reduce((had, pair) => ((last ? on(pair) > had : on(pair) < had) ? on(pair) : had), on(some[0]));
  const that = some.filter((pair) => on(pair) === day);
  const rest = others.filter((entry) => !(entry.kind === 'chat' && (entry.text.startsWith(`${name}: `) || entry.text.startsWith(`Me to ${name}: `))));
  if (hide && that.some((pair) => hide(pair))) return { kind: 'unknown', why: mine ? (russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'That is from a time I handle with care. It is in My story.') : inCareSaid(name, russian, 'all'), rest };
  const [one, ...more] = (last ? [...that].reverse() : that).map((pair) => pair.said.trim());
  const several = more.length > 0;
  // this phone keeps the latest messages: the first it has may not be the first there was
  const began = !last && !topic.length && !times.length ? life.people.find((person) => person.name === name)?.first : undefined;
  const before = began && began.length === 10 && began < day ? began : null;
  const which = russian ? `${last ? 'последн' : 'перв'}${several ? (last ? 'ие' : 'ые') : last ? 'ее' : 'ое'}` : last ? 'last' : 'first';
  const what = russian
    ? `${which} ${mine ? `${several ? 'мои сообщения' : 'моё сообщение'} (${name})` : `${several ? 'сообщения' : 'сообщение'}${ru.declines(name) ? ` от ${ru.personRu(name, 1)}` : ''}`}${topic.length ? ' об этом' : ''}${times.length ? ' за то время' : ''}`
    : `${times.length ? 'Of that time, the' : 'The'} ${which} ${several ? 'messages' : 'message'} ${mine ? `I wrote to ${name}` : `from ${name}`}${topic.length ? ' about that' : ''} here ${several ? 'are' : 'is'} from ${when(day)}`;
  const say = russian
    ? `${mine || ru.declines(name) ? `${dateOf(day, true)}, ${what}` : `${name}, ${what}, ${dateOf(day, true)}`}${several ? '. Одно из них' : ''}: ${quoted(one, true)}${before ? ` Переписка началась раньше, ${dateOf(before, true)}.` : ''}`
    : `${what}${several ? '. One of them' : ''}: “${one}”${before ? ` We first wrote on ${when(before)}.` : ''}`;
  return { kind: 'answer', say, from: 'chats', lines: more.slice(0, 3).map((text): Entry => (mine ? { day, kind: 'chat', text: `Me to ${name}: “${text}”` } : asLine({ who: name, said: text, day }, russian))), rest };
}

const TELLING = 2; // a line with fewer words of its own ("Sure!") says nothing about a talk

const COMES_UP = 5; // messages with a thing in them, or it isn't told
/** What we both write about, as far as it can be counted: things people do, by their words (themes.ts). Null when there is little of it. */
function comesUp(lines: { said: string; day: string }[], name: string): string | null {
  const newest = lines.length > 3000 ? [...lines].sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 3000) : lines;
  const counts = new Map<string, number>();
  for (const { said } of newest) for (const id of themesIn(said)) counts.set(id, (counts.get(id) ?? 0) + 1);
  const top = [...counts].filter(([, n]) => n >= COMES_UP).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!top.length) return null;
  const each = top.map(([id, n], i) => `${inSentence(themeOf(id)!)} (${i ? n.toLocaleString('en-US') : `${n.toLocaleString('en-US')} messages`})`);
  return `${top.length > 1 ? 'Things' : 'Something'} ${firstOf(name)} and I write about${newest.length < lines.length ? ', by our last 3,000 messages' : ''}: ${joined(each)}.`;
}

/** "What did Leo and I talk about in 2022?": the lines of ours that say the most, theirs and mine, from different days. They
 * are quotes and not a summary: nothing here knows what a talk was about. */
function talkedAbout(life: LeadLife, name: string, russian: boolean, others: Entry[], topic: Set<string>[], hide: Hide, times: Time[], side?: 'them' | 'me'): Reply {
  const rest = others.filter((entry) => !(entry.kind === 'chat' && (entry.text.startsWith(`${name}: `) || entry.text.startsWith(`Me to ${name}: `))));
  const then = (day: string) => !times.length || times.some(([, from, until]) => from <= monthNumber(day) && monthNumber(day) <= until);
  type Line = { day: string; mine: boolean; said: string; says: number };
  const lines: Line[] = [];
  let left = false; // some of it is from a time in care
  let some = false; // we wrote then, about this or something else
  const add = (pair: Pair, mine: boolean) => {
    const text = pair.said.trim();
    const day = mine ? pair.day : theirDay(pair.day, pair.wrote).day;
    if (pair.person !== name || !text || !then(day)) return;
    const own = unlinked(text);
    if (!own && (topic.length || side)) return;
    if (topic.length) {
      some = true;
      if (!isAbout(own, topic)) return;
    }
    if (hide?.(pair)) left = true;
    else lines.push({ day, mine, said: text, says: Math.min(new Set(words(own)).size, 12) });
  };
  if (side !== 'me') for (const pair of life.theirs ?? life.pairs) add(pair, false);
  if (side !== 'them') for (const pair of life.toThem?.() ?? []) add(pair, true);
  if (!lines.length) {
    if (left) return { kind: 'unknown', why: russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'That is from a time I handle with care. It is in My story.', rest };
    if (some) return { kind: 'unknown', why: russian ? `В нашей переписке этого нет (${name}).` : `Nothing ${firstOf(name)} and I wrote says that.`, rest };
    if (side && !times.length) return { kind: 'unknown', why: russian ? (side === 'me' ? noneTo(name) : noneFrom(name)) : side === 'me' ? `I have no messages to ${name} on this phone.` : `I have no messages from ${name} on this phone.`, rest };
    return { kind: 'unknown', why: russian ? `Наших слов ${times.length ? 'за это время ' : ''}на этом телефоне нет (${name}).` : `This phone has nothing ${firstOf(name)} and I wrote${times.length ? ' then' : ''}.`, rest };
  }
  const telling = lines.filter((one) => one.says >= TELLING && one.said.length <= 240);
  const order = (telling.length ? telling : lines).sort((a, b) => b.says - a.says || (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const chosen: Line[] = [];
  for (const one of order) {
    if (chosen.length === 4) break;
    if (!chosen.some((had) => had.day === one.day || had.said.toLowerCase() === one.said.toLowerCase())) chosen.push(one);
  }
  const [top, ...more] = chosen;
  const up = russian || topic.length || side ? null : comesUp(lines, name);
  const last = russian
    ? `${dateOf(top.day, true)}, ${top.mine ? `мои слова (${name})` : name}: ${quoted(top.said, true)}`
    : top.mine ? `I wrote to ${name} on ${when(top.day)}: “${top.said}”` : `${name} wrote to me on ${when(top.day)}: “${top.said}”`;
  const asEntry = (one: Line): Entry => (one.mine ? { day: one.day, kind: 'chat', text: `Me to ${name}: “${one.said}”` } : asLine({ who: name, said: one.said, day: one.day }, russian));
  const say = up ? `${up} ${last}` : last;
  return { kind: 'answer', say, from: 'chats', lines: more.sort((a, b) => (a.day < b.day ? 1 : -1)).map(asEntry), rest, ...(up ? { sure: true as const } : {}) };
}

function personReply(life: LeadLife, marks: Marks, name: string, asks: 'who' | 'wrote', russian: boolean, others: Entry[], about: Set<string>[], hide: Hide, times: Time[]): Reply {
  const from = (some: Pair[]) => some.some((pair) => pair.person === name && !!pair.said.trim() && !!hide?.(pair)); // some of it is left out
  const all = life.theirs ?? life.pairs;
  let theirs = wordsFrom(all, name, 4, hide);
  // a first name that is a month or an everyday word ("May was warm") is not her: only her whole name is
  const word = name.split(' ')[0].toLowerCase();
  const own = ownAll(life.found);
  const theirs_ = linesWith(life.found, formsOf(namesOf(life, name)).flatMap((each) => words(each))).filter((entry) => OWN.has(entry.kind));
  const lines = (name.includes(' ') && isEveryday(word) ? own.filter((entry) => entry.text.includes(name)) : naming(life, name, theirs_)).filter((entry) => !hide?.(entry)).slice(-2).reverse();
  const warm = theirs.filter((quote) => warmth(quote.said) >= 2);
  const used = [...warm.map((quote) => asLine(quote, russian)), ...lines];
  const rest = others.filter((entry) => !(entry.kind === 'chat' && entry.text.startsWith(`${name}: `)));
  const said_ = (quote: Quote) =>
    quote.answered
      ? russian ? `${quote.who}: ${quoted(quote.said, true)}, мой ответ ${dateOf(quote.day, true)}` : `${quote.who} wrote to me: “${quote.said}” I answered on ${when(quote.day)}.`
    : russian ? `${quote.who}, ${dateOf(quote.day, true)}: ${quoted(quote.said, true)}` : `${quote.who} wrote to me on ${when(quote.day)}: “${quote.said}”`;
  if (asks === 'wrote') {
    // "what did Leo write in July 2025": from then, when there is something from then
    const then = times.length ? all.filter((pair) => pair.person === name && daysOf(pair).some((day) => times.some(([, first, last]) => first <= monthNumber(day) && monthNumber(day) <= last))) : [];
    if (then.length) {
      theirs = wordsFrom(then, name, 4, hide);
      if (!theirs.length && from(then)) return { kind: 'unknown', why: inCareSaid(name, russian, 'then'), rest };
    }
    if (about.length && (theirs.length || from(all))) {
      // "what did Leo say about the wedding": only their words that have it
      const some = (then.length ? then : all).filter((pair) => pair.person === name && isAbout(pair.said, about));
      theirs = wordsFrom(some, name, 4, hide);
      if (!theirs.length && from(some)) return { kind: 'unknown', why: inCareSaid(name, russian, 'about'), rest };
      if (!theirs.length) return { kind: 'unknown', why: russian ? (ru.declines(name) ? `В сообщениях от ${ru.personRu(name, 1)} этого нет.` : `${name}: в сообщениях этого нет.`) : `Nothing ${firstOf(name)} wrote to me says that.`, rest };
    }
    if (!theirs.length && from(all)) return { kind: 'unknown', why: inCareSaid(name, russian, 'all'), rest };
    if (!theirs.length) return { kind: 'unknown', why: russian ? noneFrom(name) : `I have no messages from ${name} on this phone.`, rest };
    return { kind: 'answer', say: `${then.length ? '' : notFromThen(name, times, russian, false, life.today)}${said_(theirs[0])}`, from: 'chats', lines: theirs.slice(1, 4).map((quote) => asLine(quote, russian)), rest };
  }
  const gone = marks.gone.get(name) ?? null;
  const is = said(life.mine, mineKey.personIs(name));
  const them = life.people.find((one) => one.name === name && !one.group);
  const chat = (who?: string) => (them ? ourChat(them, life.months, { russian, gone: !!gone, who, mine: life.mine }) : '');
  const day = gone ? null : life.birthday?.(name);
  const short = shortName({ name, group: false }, life.people as Person[]);
  const born = day ? bornOn(short, day, russian) : '';
  if (is) {
    const plainIs = /^(?:my|a|an|the|our|мой|моя|моё|мои|наш|наша)\s/iu.test(is);
    const say = russian
      ? `${name}: ${is.replace(/[.]+$/u, '')}.`
      : plainIs ? `${name} ${gone ? 'was' : 'is'} ${is.replace(/[.]+$/u, '')}.` : `${name}, in my words: “${is.replace(/[.]+$/u, '')}.”`;
    const more = [gone, chat(), born].filter(Boolean).join(' ');
    return { kind: 'answer', say: more ? `${say} ${more}` : say, from: 'mine', lines: used.slice(0, 3), rest, apart: true, sure: true };
  }
  const tell = `person:${name}`;
  // I never said it on their page, but a line of mine does: "my husband Leo", "Leo and I got married"
  const told = whoByMyWords(life, name, OWN, russian, !!gone, hide);
  if (told) {
    const more = [...told.lines, ...used.filter((entry) => !told.lines.some(({ day: on, text }) => on === entry.day && text === entry.text))];
    return { kind: 'answer', say: [told.say, gone, chat(), born].filter(Boolean).join(' '), from: fromOf(told.lines[0]), lines: more.slice(0, 3), rest: [...more.slice(3), ...rest.filter((entry) => !more.includes(entry))], tell, apart: true, sure: true };
  }
  // nobody said who they are yet: our chat in a sentence, with their kind words and my lines about them under it
  const summed = chat(/^\p{L}\.?$/u.test(short) ? name : short); // "A and I" is nobody
  if (summed && used.length) {
    // how we met or what we did, in my words, says more than one more kind word
    const best = [...lines, ...warm.map((quote) => asLine(quote, russian))];
    const shown = best.slice(0, 3);
    return { kind: 'answer', say: born ? `${summed} ${born}` : summed, from: 'counted', lines: shown, rest: [...best.slice(3), ...rest.filter((entry) => !best.some(({ day: on, text }) => on === entry.day && text === entry.text))], tell, apart: true, sure: true };
  }
  // near lines are about them: how much we wrote, not other people's counts
  const near = [...new Set([...life.found.filter((entry) => entry.kind === 'person' && entry.text.startsWith(`${name}: `)), ...rest.filter((entry) => entry.text.includes(name))])];
  if (warm.length) return { kind: 'answer', say: said_(warm[0]), from: 'chats', lines: used.slice(1, 4), rest, tell };
  if (lines.length) return { kind: 'answer', say: phrase(lines[0], russian), ...itsPage(lines[0]), from: fromOf(lines[0]), lines: lines.slice(1), rest, tell };
  const left = from(all);
  if (left && theirs.length) return { kind: 'answer', say: said_(theirs[0]), from: 'chats', lines: theirs.slice(1, 4).map((quote) => asLine(quote, russian)), rest, tell }; // from another time
  // nobody's words about them, but we did write: that is what my data knows of them
  if (summed && !left) return { kind: 'answer', say: born ? `${summed} ${born}` : summed, from: 'counted', lines: [], rest: near.filter(({ kind }) => kind !== 'person'), tell, apart: true, sure: true };
  const why = russian ? `Пока не записано, кто ${name} для меня.` : `I haven't said who ${name} is to me yet.`;
  return { kind: 'unknown', why: left ? `${why} ${inCareSaid(name, russian, 'all')}` : why, rest: near, tell };
}

/** Whether a counted sentence says a line's own words (a note it quotes, my reply on this day), so the line is where
 * it comes from. */
function quotes(sentence: string, entry: Entry): boolean {
  const chat = entry.kind === 'chat' ? CHAT.exec(entry.text) : null;
  const text = chat ? chat[3] : entry.text;
  const start = text.split(/\s+/).slice(0, 3).join(' ').toLowerCase();
  return (OWN.has(entry.kind) || entry.kind === 'chat') && start.length > 2 && sentence.toLowerCase().includes(start);
}

// ---------- the answer ----------

/** What is answered with no search at all, or null: words that need a person now, my name, who I am, my age,
 * something I may have forgotten, a question about Selfkeeper itself, and a feeling, which is held. */
export function leadAtOnce(given: string, life: LeadLife, marks: Marks): Reply | null {
  if (danger(given) || aboutLiving(given) || asksForHelpNow(given)) return helpWith(given, life, marks);
  const told = letGo(given, life.people, life.mine) ?? atOnce(given, life, marks, () => ownOf(life.found), phrase) ?? (life.saved ? lastSaved(given, life.saved) : null) ?? aboutTheApp(given, life.android, life.today) ?? (life.kept ? whatTheyHad(given, life.kept) : null);
  if (told) return told;
  if (feelsNow(given)) return heavyDay(given, life, marks);
  return isFeeling(given) ? { kind: 'held', ...holding(life, marks), writeTo: writeTo(life, marks) } : null;
}

/** The person's names as a line may write them (whose.ts), a family word only when one person in my chats has it. */
function namesOf(life: LeadLife, name: string) {
  const person = { name, group: false };
  const kin = kinOf(name);
  const alone = !kin || !life.people.some((one) => !one.group && one.name !== name && kinOf(one.name) === kin);
  return them([name, ...calledNames(life.mine, person, life.people as Person[])], alone);
}

const FIRSTS = new WeakMap<LeadLife['people'], Set<string>>();
/** The first names of the people I wrote with, in small letters, once per life. */
function firstsOf(people: LeadLife['people']): Set<string> {
  let kept = FIRSTS.get(people);
  if (!kept) {
    kept = new Set(people.filter((person) => !person.group).map((person) => wordOf(person.name).toLowerCase()));
    FIRSTS.set(people, kept);
  }
  return kept;
}

/** Whether a line can answer what a question asks of me (whose.ts): a cat I have, not one I want; a place I was in, not
 * a friend's job there. Every line can, when the question asks nothing of the kind. */
function fits(q: Asking, look: Set<string>[], given: string, life: LeadLife): (entry: Entry) => boolean {
  const asked = askedOfMe(given);
  if (!asked) return () => true;
  const wanted = look.filter((_, i) => !FORM.has(q.own[i]) && !VAGUE.has(q.own[i]));
  const at = (clause: string) => {
    for (const found of clause.matchAll(/[\p{L}\p{N}]+/gu)) if (wanted.some((each) => each.has(stem(found[0].toLowerCase())))) return found.index;
    return -1;
  };
  if (!wanted.length && (asked === 'have' || asked === 'been')) return () => true;
  const firsts = firstsOf(life.people);
  return (entry) => canSay(asked, entry, at, firsts);
}

/**
 * What Ask says first for a question, from the answer it found (ask.ts: answer) and my life. In this order:
 * 0. words that may mean someone is in danger: how to reach a person now, before anything else;
 * 1. a feeling, a tired word or a name alone is held: one kind line and two plain choices;
 * 2. "who should I call": the people I could write to;
 * 3. a question about one person: who they are to me in my words, or their words to me;
 * 4. a counted sentence that says my data doesn't know: "I don't know yet", with a field when only I can tell;
 * 5. a line of my own that has every word I asked about beats a counted sentence ("когда я гулял с папой");
 * 6. a counted sentence, said short;
 * 7. "why": my own words from around then, before what a service recorded;
 * 8. the closest line that isn't a count, when it's close enough; else "I don't know yet".
 */
export function lead(a: Answer, given: string, life: LeadLife, marks: Marks): Reply {
  if (danger(given) || aboutLiving(given)) return helpWith(given, life, marks);
  if (a.kind === 'written') return { kind: 'written' };
  const russian = inRussian(given);
  const q = asking(life.found, given, life.today);
  const all: Entry[] = a.kind === 'nothing' ? [] : [...new Set([...a.top, ...a.records])];
  const show = (entries: Entry[]) => entries.map((entry) => plain(entry, russian));
  const hide = careHidden(marks, given, life.today);

  const look = lookFor(q);
  const named = new Set(q.names.flat());
  const plainly = named.size ? null : namedPlainly(given, life.people);
  const one = named.size === 1 ? [...named][0] : plainly;
  const told = known(q, given, life, marks, all, {
    phrase,
    own: ownOf(life.found),
    has: (some, chats) => linesWith(life.found, some.flatMap((word) => words(word)), chats).filter((entry) => (chats ? entry.kind !== 'chat' || !hide?.(entry) : OWN.has(entry.kind) && entry.kind !== 'my words')),
    person: one,
    people: plainly ? 1 : named.size,
    naming: (entries) => (one ? naming(life, one, entries) : []),
    them: one ? namesOf(life, one) : null,
  });
  if (told) return told.kind === 'answer' ? { ...told, lines: show(told.lines), rest: show(told.rest) } : told.kind === 'unknown' ? { ...told, rest: show(told.rest) } : told;

  if (isFeeling(given)) return { kind: 'held', ...holding(life, marks), writeTo: writeTo(life, marks) };
  const alone = nameAlone(q, given) ?? (plainly && [plainly, firstOf(plainly), wordOf(plainly)].includes(given.trim().replace(/[?.!]+$/u, '')) ? plainly : null);
  // the name of someone who left me, typed alone, is no wish to read their kind words: asked.ts asks who they are instead
  if (alone && lostBy(life.mine, alone) === 'over') return { kind: 'held', quote: null, note: null, writeTo: writeTo(life, marks), who: alone };
  if (alone) {
    const theirs = life.theirs ?? life.pairs;
    // the newest of their kind words, and the next one when I type the name again
    const quote = nextOf(life.told, wordsFrom(theirs, alone, LINES, hide).filter((one) => warmth(one.said) > 1), lineKey) ?? wordsFrom(theirs, alone, 1, hide)[0];
    if (!quote && hide && wordsFrom(theirs, alone, 1).length) return { kind: 'unknown', why: inCareSaid(alone, russian, 'all'), rest: show(all.filter((entry) => entry.kind === 'person')) };
    return { kind: 'held', quote: quote ?? null, note: null, person: alone, writeTo: marks.gone.has(alone) || maybeGone(life.mine, alone) || life.parted?.(alone) ? writeTo(life, marks) : [alone, ...writeTo(life, marks).filter((name) => name !== alone)].slice(0, 3) };
  }
  if (asksWhoToWrite(given)) {
    const silent = ONLY_WRITE.test(given) ? (life.pages?.silent() ?? null) : null;
    return { kind: 'held', quote: null, note: null, writeTo: writeTo(life, marks), open: true, ...(silent?.params?.name ? { silent: { name: silent.params.name, title: silent.title, detail: silent.detail } } : {}) };
  }

  // "what did Mom say about Leo": hers are the words, and he is what they are about
  const speaks = one ?? (q.about.length ? alone_(q.names.filter((_, i) => !q.about.includes(q.own[i])).flat()) : null);
  const topic = q.about.filter((word) => !VAGUE.has(word) && !SAYING.has(word) && !(speaks && q.own.some((own, i) => own === word && q.names[i].includes(speaks))));
  // "what did I write about Leo": he is what it is about, and the words are mine, to whoever they were
  const end = speaks && !TOGETHER.test(given) ? endAsked(given) : null;
  if (end && speaks) {
    const kept = oneEnd(life, speaks, end, topicsOf(topic, q, look), timesIn(given, life.today).times, russian, all, hide);
    if (kept) return kept.kind === 'answer' ? { ...kept, lines: show(kept.lines), rest: show(kept.rest) } : kept.kind === 'unknown' ? { ...kept, rest: show(kept.rest) } : kept;
  }
  const aboutOne = speaks !== null && q.about.length > 0 && !TOGETHER.test(given) && q.names.some((each) => each.includes(speaks)) && q.names.every((each, i) => !each.includes(speaks) || q.about.includes(q.own[i]));
  if (I_WROTE.test(given) && (aboutOne || (!named.size && !plainly && topic.length))) {
    const { times } = timesIn(given, life.today);
    const mine = myWordsAbout(life, topicsOf(topic, q, look), aboutOne ? speaks : null, russian, all, hide, times);
    if (mine?.kind === 'answer') return { ...mine, lines: show(mine.lines), rest: show(mine.rest) };
  }
  const asks = personAsked(speaks, given, topic.length > 0);
  const person = aboutOne && asks?.asks !== 'who' ? null : asks; // "what did people say about Leo" isn't about Leo's words
  if (person) {
    const theirName = new Set((plainly ?? '').split(' ').map((word) => stem(word.toLowerCase()))); // "Will" is not something Will said
    // "my job" too, which the search takes for a kind of line and not for a word
    const topics = topicsOf(topic, q, look);
    const about = [...look.filter((_, i) => !q.names[i]?.length && !theirName.has(q.own[i]) && !VAGUE.has(q.own[i]) && !SAYING.has(q.own[i]) && !topic.includes(q.own[i])), ...topics];
    const { times } = timesIn(given, life.today);
    const reply = person.asks === 'both' ? talkedAbout(life, person.name, russian, all, topics, hide, times, person.side) : person.asks === 'mine' ? myWordsTo(life, person.name, russian, all, about, hide, times) : personReply(life, marks, person.name, person.asks, russian, all, about, hide, times);
    return reply.kind === 'answer' || reply.kind === 'unknown' ? { ...reply, rest: show(reply.rest), ...(reply.kind === 'answer' ? { lines: show(reply.lines) } : {}) } : reply;
  }

  const nameless = (entry: Entry) => ASKS_NAME.test(given) && !namesSomething(entry.text, life);
  const can = fits(q, look, given, life);
  const compared = onlyCompared(q, given, life.today);
  const then = askedThen(given, life.today);
  const before = (entry: Entry) => notThen(entry, then, russian);
  const other = (entry: Entry) => (before(entry) ? { otherTime: true as const } : {});
  const found = compared ? null : ((then && ownAnswer(q, life.found, (entry) => !before(entry) && can(entry))) || ownAnswer(q, life.found, can));
  // a line of mine can't count: "how many bikes do I have" is not "Bought a bike"
  const own = found && !nameless(found) && !(COUNTS.test(given) && !/\d/u.test(found.text)) && !noThen(found, then, q, given, life, russian) ? found : null;
  if (a.kind === 'nothing') {
    if (own) return { kind: 'answer', say: `${before(own)}${phrase(own, russian)}`, ...other(own), ...itsPage(own), from: fromOf(own), lines: [], rest: [] };
    return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [] };
  }
  if (a.summary && a.alone) return { kind: 'unknown', why: a.summary, rest: [], ...(a.about ? { tell: a.about } : {}), ...(a.birthdayOf ? { birthdayOf: a.birthdayOf } : {}) };

  const backing = a.summary ? a.top.slice(0, a.backed ?? a.top.length) : [];
  if (own && (!a.summary || (!a.whole && !BIRTHDAYS_TOLD.test(a.summary) && offTopic(q, look, backing)))) {
    const rest = all.filter((entry) => entry !== own);
    return { kind: 'answer', say: `${before(own)}${phrase(own, russian)}`, ...other(own), ...itsPage(own), from: fromOf(own), lines: [], rest: show(rest), ...(a.summary ? { full: a.summary } : {}) };
  }
  if (a.summary) {
    // each time its sentence, and a time told as a whole with where I went and who I wrote with
    const say = timesIn(given, life.today).times.length > 1 || (a.whole && a.summary.split(/\s+/u).length <= WHOLE) ? a.summary : shortened(a.summary, q, russian);
    const first = backing[0];
    const from: From = first && quotes(a.summary, first) ? fromOf(first) : 'counted';
    const lines = backing.slice(0, 3);
    return { kind: 'answer', say, from, lines: show(lines), rest: show(all.filter((entry) => !lines.includes(entry))), ...(say !== a.summary ? { full: a.summary } : {}), ...(a.time ? { see: a.time } : {}) };
  }
  const nothing = (): Reply => ({ kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: show(all.filter((entry) => entry.kind !== 'messages')) }); // a month's count of messages is near nothing
  if (COUNTS.test(given) || HABIT.test(given)) return nothing(); // a line of mine can't count
  if (q.why) {
    // the reason is in my own words from around then, once some line says that it happened at all: nothing here says why
    // I broke up with Leo when nothing says that I did
    // "why did I change jobs" is about the job LinkedIn says I started, not a line with the word "change"
    const leftOne = LEFT_JOB.test(given) ? life.found.filter((entry) => entry.kind === 'LinkedIn' && entry.text.startsWith('Left ')).sort((a, b) => (a.day < b.day ? 1 : -1))[0] : undefined;
    const step = leftOne ?? a.top.find((entry) => (compared ? q.kinds.has(entry.kind) : closeEnough(q, entry, look)));
    const month = (entry: Entry) => Number(entry.day.slice(0, 4)) * 12 + Number(entry.day.slice(5, 7));
    const around = step ? a.top.filter((entry) => OWN.has(entry.kind) && (entry === step || Math.abs(month(entry) - month(step)) <= 1)) : [];
    const until = step?.text.startsWith('Left ') ? `${step.day.slice(0, 7)}-99` : (step?.day ?? ''); // LinkedIn says only in which month I left
    const mine = (step && !OWN.has(step.kind) ? around.find((entry) => entry.day < until) : undefined) ?? around[0]; // a reason is from before
    if (!mine) return nothing();
    // a line that is only from around then is no reason: it has to tell of leaving, or of the thing asked about
    const quitting = !!step && !OWN.has(step.kind) && LEAVING.test(given);
    if (quitting && !step!.text.startsWith('Left ')) { // the last line of leaving there, if there is one
      return nothing();
    }
    if (quitting && mine !== step && !REASON.test(mine.text)) return nothing();
    if (mine) {
      const lines = a.top.filter((entry) => entry !== mine && !NEVER_LEAD.has(entry.kind)).slice(0, 2);
      return { kind: 'answer', say: phrase(mine, russian), ...itsPage(mine), from: fromOf(mine), lines: show(lines), rest: show(all.filter((entry) => entry !== mine && !lines.includes(entry))) };
    }
  }
  // "when did I watch Pachinko" is not answered by the day I read the book
  const titles = q.kinds.has('watched') !== q.kinds.has('book read') ? (q.kinds.has('watched') ? 'watched' : 'book read') : null;
  const leads = (entries: Entry[]) => (compared ? [] : entries.filter((entry) => (!NEVER_LEAD.has(entry.kind) || entry.kind === titles) && closeEnough(q, entry, look)));
  const near = leads([...a.top, ...(titles ? all.filter((entry) => entry.kind === titles) : [])]);
  // the first lines of a month may all be ones that never lead, or that don't fit: then the others found with them are looked through
  const first = near.filter(can);
  const able = first.length || !(q.timed && !q.own.length && justTime(given)) ? first : leads(all).filter(can);
  const ofThen = able.filter((entry) => !before(entry));
  const close = ofThen.length ? ofThen : able; // a line from the time asked goes before a closer one from another
  // only lines about something else have its words: the phone's AI doesn't answer from them either
  if (near.length && !close.length) return { ...nothing(), sure: true } as Reply;
  const top = close.find((entry) => entry.kind === titles) ?? close.find((entry) => !titles || (entry.kind !== 'watched' && entry.kind !== 'book read'));
  if (!top || nameless(top)) {
    return nothing();
  }
  const none = noThen(top, then, q, given, life, russian);
  if (none) return { ...nothing(), why: none, sure: true, otherTime: true } as Reply;
  const lines = a.top.filter((entry) => entry !== top).slice(0, 2);
  return { kind: 'answer', say: `${before(top)}${phrase(top, russian)}`, ...other(top), ...itsPage(top), from: fromOf(top), lines: show(lines), rest: show(all.filter((entry) => entry !== top && !lines.includes(entry))) };
}
