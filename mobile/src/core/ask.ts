// Ask: a question about your life, answered from what Selfkeeper read, with the records it used. A port of
// toolkit/selfkeeper/ask.py (records, search, the instructions for a model and the sentence check), so the phone finds the
// same records as the computer for the same question. tests/ask.test.ts checks it against the toolkit on Irene's made-up
// life (fixture demo-ask.json, made by scripts/make_fixtures.py).
//
// The phone has two sources fewer than the computer: who is in your photos (the computer's faces add-on) and photos
// dated only by a year in their file name (the phone's photo library dates every photo). Its own notes, written in the
// app, are records of the kind "my note", like the lines of my_events.csv. My chats are there too, as records of the kind
// "chat": each reply of mine with the message before it, and the messages that got no reply or began the talk (said.ts).

import { CONTACT } from './birthdays.ts';
import { danger, helpText } from './danger.ts';
import { careOfDay, caredBy, daysOf, type Dated } from './care.ts';
import { span, thousands, when, whole } from './dates.ts';
import { direct } from './direct.ts';
import { fixedKey } from './fixes.ts';
import { kindsIn } from './kinds.ts';
import { homeRuns, mostCommon, sleepLine, stepsLine, type Life, type Note } from './life.ts';
import { asTimed } from './minutes.ts';
import { itself, firstOf, SERVICE } from './names.ts';
import type { Counter, FileLife } from './readers.ts';
import { saidLine } from './said.ts';
import { noSearch } from './secret.ts';
import { casefold, squash } from './text.ts';
import { summarize, type Summary } from './answers.ts';
import { addUp, moodSaid, moodsOf } from './moods.ts';
import * as ru from './words.ts';

/** One dated line of a life: "Mar 14, 2021 · my note · Met Leo: At Anna's birthday party." */
export type Entry = {
  day: string;
  kind: string;
  text: string;
  /** a month of my mood diary: its days with their moods (moods.ts) */
  moods?: [day: string, mood: string][];
  /** a chat: the day they wrote when I answered on another day, or null when it isn't known (theirday.ts) */
  wrote?: string | null;
  /** a job that didn't come from LinkedIn */
  list?: true;
  /** their words: the day I answered when it was another one */
  replied?: string;
  /** a line of my files as I put it right: my word, not the file's (fixes.ts) */
  fixed?: true;
  /** a book: who wrote it */
  by?: string;
  /** a note that is a plan: for a day to come, for today, or for this month (planned.ts: toCome) */
  plan?: true;
  /** an event of my calendar: its hour, "19:30", and the other days of a repeating one (events.ts) */
  time?: string;
  days?: string[];
  /** a home with no end: its line says "since", though the rules read the last month there is anything from (textOf) */
  still?: true;
  /** something of mine that is of no day ("I design signs"), dated today only to stand somewhere (mywords.ts) */
  timeless?: true;
};

export const NO_ANSWER = "The records don't say.";

/** What a model is told, word for word as ask.py tells it. */
export const SYSTEM =
  "You answer a question about a person's life using only the numbered records below.\n" +
  '- Use nothing that is not in the records.\n' +
  '- End every sentence with the numbers of the records it relies on, in square brackets, like [3] or [2][5].\n' +
  '- Copy dates and numbers exactly as the records give them. Do not calculate, count or estimate.\n' +
  '- Records of the kind "my note" are the person\'s own account. They win when records disagree. ' +
  'LinkedIn is a sales version and loses to everything else. Records of the kinds "mood" and "diary" say how ' +
  'the person felt; "messages" give how many messages they exchanged with each person that month; "chat" ' +
  'gives what someone wrote to the person, then what the person answered ("Me").\n' +
  `- If the records do not answer the question, reply with exactly: ${NO_ANSWER}\n` +
  '- Address the person as "you". Be brief: one to four sentences. Answer in the language of the question.';

/** The person's own account comes first when records are otherwise equal. "my line", "my answer" and "my words" are
 * what I typed on the phone (core/mywords.ts: ownRecords): phone-only, so the computer never has them and its order of
 * the other kinds is the same. The title of an AI chat says as little of a time as a search does, so both come after what I wrote,
 * whom I wrote with and where I was. */
export const KINDS = kindsIn(['my note', 'my line', 'my answer', 'my words', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'trip', 'home', 'calendar', 'contact',
  'LinkedIn', 'book read', 'Keep note', 'workout', 'reminder', 'call', 'chat', 'person', 'messages', 'photos', 'location history', 'period', 'mood', 'time',
  'AI chat', 'searches', 'music', 'watched', 'sleep', 'steps']);

const kindIndex = (kind: string) => (KINDS.includes(kind) ? KINDS.indexOf(kind) : KINDS.length);

// ---------- records ----------

/** Between two messages somebody sent one right after the other, which a reply or a message keeps as one (readers.ts: BURST). For the eye and
 * for a rule that looks for words it is a space, a little wider than the others, so nothing else has to change; a rule that has to know where
 * one message ends finds it: text.split(NEXT). A new line there broke the rules that read a line as one (a few answers were lost). */
export const NEXT = '\u2002';
/** What was written in a row, as a line has it. */
const inRow = (text: string) => (text.includes('\n') ? text.split('\n').map(squash).filter(Boolean).join(NEXT) : squash(text));

/** "Leo Hart (39), Grandpa (18)": the most first, as many as asked for. */
function top(counter: Counter | undefined, limit: number): string {
  return mostCommon(counter, limit)
    .map(([name, n]) => `${name} (${thousands(n)})`)
    .join(', ');
}

/** Time spent listening, as a monthly music line says it (ask.py: listened): "40 min", or "12 h" from an hour on. */
const listened = (minutes: number) => (minutes < 60 ? `${whole(minutes)} min` : `${whole(minutes / 60)} h`);

/**
 * Everything Selfkeeper found, as dated one-line records, oldest first (ask.py: records). `files` is what the
 * downloads say, `life` gives the trips and the photos by month, and `notes` are the ones written in the app. With
 * `chats`, my chats too: each reply of mine with the message before it, and what is in no reply.
 */
export function records(files: FileLife, life: Pick<Life, 'trips' | 'months'> & Partial<Pick<Life, 'homes' | 'homeLeft'>>, notes: Note[] = [], chats = true): Entry[] {
  const out: Entry[] = [];
  const add = (day: string, kind: string, text: string, wrote?: string | null) => {
    const line = squash(text);
    if (day && line) out.push(wrote === undefined ? { day, kind, text: line } : { day, kind, text: line, wrote });
    if (files.fixed.size && fixedKey(files, kind, day, line)) out[out.length - 1].fixed = true;
  };

  for (const note of notes) add(note.date, 'my note', note.note ? `${note.title}: ${note.note}` : note.title);
  for (const items of files.notes.values()) for (const [day, title, note] of items) add(day, 'my note', note ? `${title}: ${note}` : title);
  for (const items of files.posts.values()) for (const [day, where, text] of items) add(day, `${where} post`, text);
  for (const items of files.work.values()) for (const [day, text] of items) { add(day, 'LinkedIn', text); if (!files.read.has('LinkedIn positions')) out[out.length - 1].list = true; }
  for (const items of files.calendar.values()) {
    for (const [day, title, time, days] of items) {
      const at = out.length;
      add(day, 'calendar', title);
      if (out.length === at) continue;
      if (time) out[at].time = time;
      if (days) out[at].days = days.split(' ');
    }
  }
  for (const [person, day] of files.born) add(day, 'contact', person + CONTACT);
  for (const items of files.did.values()) for (const [day, kind, what] of items) add(day, kind, kind === 'reminder' ? `Done: ${what}` : what);
  for (const items of files.kept.values()) for (const [day, text] of items) add(day, 'Keep note', text);
  for (const items of files.books.values()) {
    for (const [day, title, author] of items) {
      add(day, 'book read', author ? `${title} by ${author}` : title);
      if (author && day) out[out.length - 1].by = squash(author);
    }
  }
  for (const items of files.diary.values()) for (const [day, text] of items) add(day, 'diary', text);
  for (const items of files.stories.values()) for (const [day, caption] of items) if (caption) add(day, 'Instagram story', caption);
  for (const items of files.comments.values()) for (const [day, where, text] of items) add(day, 'comment', `${where}: ${text}`);
  for (const items of files.other.values()) for (const [day, from, text] of items) add(day, `from ${from}`, text);
  for (const days of files.periods.values()) for (const day of days) add(day, 'period', 'Period started');
  for (const items of files.asked.values()) for (const [day, title] of items) add(day, 'AI chat', title);
  // the hour of a message stands beside its line and not in it: only a question about it says it (whattime.ts)
  const chat = (row: object, day: string, text: string, wrote?: string | null) => { if (day) out.push(asTimed(row, wrote === undefined ? { day, kind: 'chat', text } : { day, kind: 'chat', text, wrote })); };
  if (chats) for (const row of files.replies) { const [day, person, said, reply, wrote] = row; chat(row, day, `${squash(person)}: “${inRow(said)}” Me: “${inRow(reply)}”`, wrote); }
  if (chats) for (const row of files.said) chat(row, row[0], saidLine([row[0], squash(row[1]), squash(row[2]), inRow(row[3])]));
  for (const [month, queries] of files.searches) {
    // the most common ones only: a question that says I looked for something goes through all of them (searched.ts)
    const named = mostCommon(queries, 24).filter(([query]) => !noSearch(query)).slice(0, 12);
    if (named.length) add(month, 'searches', `Searched for ${named.map(([query]) => query).join('; ')}`);
  }
  for (const [month, activities] of files.hours) {
    const spent = mostCommon(activities, 6).filter(([, hours]) => hours >= 0.5);
    add(month, 'time', `Time spent: ${spent.map(([name, hours]) => `${name} (${whole(hours)} h)`).join(', ')}`);
  }
  for (const [month, days] of files.moods) {
    if (!days.length) continue;
    const text = `Mood ${moodSaid(addUp(days.map(([, mood]) => mood)))} (${days.length} day${days.length === 1 ? '' : 's'})`;
    if (month) out.push({ day: month, kind: 'mood', text: squash(text), moods: days });
  }
  for (const [month, nights] of files.sleep) if (nights.size) add(month, 'sleep', `Slept ${sleepLine(nights)}`);
  for (const [month, days] of files.steps) if (days.size) add(month, 'steps', stepsLine(days));
  for (const [person, card] of files.people) {
    add(card.first, 'person', `${person}: first message ${when(card.first)}, last message ${when(card.last)}, ${thousands(card.messages)} messages`);
  }
  for (const [month, people] of files.talk) add(month, 'messages', `Messages with ${top(people, 6)}`);
  const runs = homeRuns(life.homes ?? new Map());
  for (const run of runs) {
    const at = out.length;
    add(run.from, 'home', `Home in ${run.place}, ${when(run.from)} to ${when(run.until)}`);
    if (run === runs[runs.length - 1] && out.length > at && !life.homeLeft && stillHome(files, run)) out[at].still = true;
  }
  for (const trip of life.trips) {
    add(
      trip.start,
      'trip',
      `Trip to ${trip.places.slice(0, 6).join(', ')}` +
        (trip.countries.length ? ` (${trip.countries.slice(0, 3).join(', ')})` : '') +
        `, ${span(trip.start, trip.end)}, ${trip.days} days, ${thousands(trip.photos)} photos` +
        (trip.note ? `: ${trip.note}` : ''),
    );
  }
  for (const [month, view] of life.months) {
    if (!view.photos) continue;
    const places = view.places.slice(0, 5).map(([name, n]) => `${name} (${thousands(n)})`);
    add(month, 'photos', `${thousands(view.photos)} photo${view.photos === 1 ? '' : 's'}${places.length ? `, taken in ${places.join(', ')}` : ''}`);
  }
  for (const [month, places] of files.visits) add(month, 'location history', `Visited ${top(places, 8)}`);
  for (const [month, artists] of files.music) {
    add(month, 'music', `Listened most to ${mostCommon(artists, 4).map(([name, minutes]) => `${name} (${listened(minutes)})`).join(', ')}`);
  }
  for (const [month, shows] of files.watched) add(month, 'watched', `Watched ${mostCommon(shows, 5).map(([name]) => name).join(', ')}`);

  // by day, then by kind; a stable sort keeps the order they were found in otherwise. Only the days are sorted, a few thousand, and not
  // every line of a long life against the others
  const days = new Map<string, Entry[]>();
  for (const entry of out) { const its = days.get(entry.day); if (its) its.push(entry); else days.set(entry.day, [entry]); }
  const sorted: Entry[] = [];
  for (const day of [...days.keys()].sort()) {
    const its = days.get(day) as Entry[];
    const { kind } = its[0];
    if (its.some((entry) => entry.kind !== kind)) its.sort((a, b) => kindIndex(a.kind) - kindIndex(b.kind));
    for (const entry of its) sorted.push(entry);
  }
  return sorted;
}

/** Whether my last home is mine to this day: I gave it no end, or my data saw me there within a year (about.ts says so too). A guess from
 * photos that stop years ago says nothing of now. */
function stillHome(files: Pick<FileLife, 'toldHomes'>, { place, until }: { place: string; until: string }): boolean {
  const now = todayHere();
  return files.toldHomes.some(([town, , end]) => !end && casefold(town) === casefold(place)) || until >= `${Number(now.slice(0, 4)) - 1}${now.slice(4, 7)}`;
}

/** "Mar 14, 2021 · my note · Met Leo: At Anna's birthday party." */
export function line(entry: Entry): string {
  return `${when(entry.day)} · ${entry.kind} · ${textOf(entry)}`;
}

/** A line's words as they are shown: a message written the day before my answer says its own day ("Mom, Jul 2, 2025:
 * “Good night” Me: “Good night!”"; ask.py: text_of), and a home I still live in has no end. `date` says a day in the screen's language. */
export function textOf(entry: Entry, date: (day: string) => string = when): string {
  if (entry.still) return entry.text.replace(/, (\w{3} \d{4}) to \w{3} \d{4}$/u, ', since $1');
  const cut = entry.wrote ? entry.text.search(/: [“«]/u) : -1;
  return cut < 0 ? entry.text : `${entry.text.slice(0, cut)}, ${date(entry.wrote as string)}${entry.text.slice(cut)}`;
}

// ---------- search ----------

/** Python's [^\W_]+: letters and numbers in any language. */
const WORD = /[\p{L}\p{N}]+/gu;
export const STOP = new Set(
  `a an the and or but of in on at to for with by from as is are was were be been am do did does have has had i me my
mine you your we our us it its this that these those what when where who whom whose which how why about any ever there then than
so not no yes if into over out up down all some more most much many can could would should will shall doing now currently
nowadays
я мне меня мой моя моё мои ты вы он она оно мы они что когда где кто как почему зачем и или но в во на с со по о об к ко у за из
от до для это этот эта эти был была было были ли же не да бы то куда себя какой какая какое какие каком какую каких какого
сейчас теперь год году года годы годах годом лет делала делал делали делать делаю сделала сделал
каким какими каков какова каково каковы про`.split(/\s+/),
);
/** Irregular English verbs, read as their base form. A Map, so a word like "constructor" is only a word. */
const SAME = new Map(
  Object.entries({
    met: 'meet', went: 'go', gone: 'go', bought: 'buy', began: 'begin', got: 'get', left: 'leave', saw: 'see', seen: 'see',
    took: 'take', wrote: 'write', read: 'read', ate: 'eat', ran: 'run', flew: 'fly', made: 'make',
    status: 'statuses', // with its end cut it would be a "statue"
  }),
);
const MONTHS = new Map<string, number>();
[
  'january jan январь января январе', 'february feb февраль февраля феврале', 'march mar март марта марте',
  'april apr апрель апреля апреле', 'may май мая мае', 'june jun июнь июня июне', 'july jul июль июля июле',
  'august aug август августа августе', 'september sep sept сентябрь сентября сентябре', 'october oct октябрь октября октябре',
  'november nov ноябрь ноября ноябре', 'december dec декабрь декабря декабре',
].forEach((names, i) => names.split(' ').forEach((name) => MONTHS.set(name, i + 1)));

const isAscii = (word: string) => /^[\x00-\x7f]*$/.test(word);

/** Everyday short forms, read as the words they stand for, in a question and in the records alike (ask.py: SHORT_FORMS).
 * The family words are read as one another, so "mum" finds the person "Mom" and "grandfather" in a record is found by
 * "grandpa". */
const SHORT_FORMS: Record<string, string> = {
  bday: 'birthday', 'b-day': 'birthday',
  pics: 'photos', pix: 'photos',
  fav: 'favorite', fave: 'favorite',
  msg: 'message', msgs: 'messages',
  convo: 'conversation', convos: 'conversations',
  mum: 'mom', mama: 'mom',
  papa: 'dad',
  moms: "mom's", mums: "mom's", dads: "dad's", grandmas: "grandma's", grandpas: "grandpa's",
  granddad: 'grandpa', grandfather: 'grandpa',
  granny: 'grandma', grandmother: 'grandma',
  bf: 'boyfriend', gf: 'girlfriend',
  xmas: 'christmas',
  nye: "new year's eve",
  др: 'день рождения', днюха: 'день рождения',
  ppl: 'people', wat: 'what', rn: 'now', wheres: 'where is', whats: 'what is', lol: '',
};
const SHORT_FORM = new RegExp(
  `(?<![\\p{L}\\p{N}_])(${Object.keys(SHORT_FORMS)
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')})(?![\\p{L}\\p{N}_])`,
  'gu',
);
const ONE_WORD = new Map(Object.entries(SHORT_FORMS).filter(([short, long]) => !long.includes(' ') && !short.includes('-')));

/** "my cats name", "annas birthday": what someone has, typed with no apostrophe (ask.py: NO_APOSTROPHE). */
const NO_APOSTROPHE = /(?<![\p{L}\p{N}_'’])(?!(?:his|this|its|whos|yours|ours|hers|theirs|has|was)\s)(\p{L}{2,})s\s+(birthday|bday|b-day|name|age)(?![\p{L}\p{N}_])/gu;

/** A casefolded question with its short forms written out: "my bday pics" → "my birthday photos" (ask.py: in_full). */
function inFull(lowered: string): string {
  return lowered.replace(NO_APOSTROPHE, "$1's $2").replace(SHORT_FORM, (word) => SHORT_FORMS[word]);
}

/** A rough base form, so "moved", "moves" and "moving" find "move", and the case forms of a Russian word share one
 * ("озеру" and "озером" find "озеро": words.ts stemRu). `given` is casefolded. */
export function stem(given: string): string {
  let word = SAME.get(given) ?? given;
  if (!isAscii(word)) {
    if (ru.isCyrillic(word)) return ru.stemRu(word);
    const letters = [...word]; // Python counts letters, not UTF-16 units
    return letters.length > 5 ? letters.slice(0, 5).join('') : word;
  }
  if (word.length > 4) {
    const ending = ['ing', 'ed', 'es'].find((end) => word.endsWith(end) && word.length - end.length >= 3);
    if (ending) word = word.slice(0, -ending.length);
    else if (word.endsWith('s') && !word.endsWith('ss')) word = word.slice(0, -1);
  }
  if (word.length > 3 && word.endsWith('e')) word = word.slice(0, -1);
  return word;
}

/** Everyday words that say which kind of record a question is about (ask.py: HINTS). */
const HINTS = new Map<string, string[]>();
for (const [group, kinds] of [
  [
    'vacation vacations holiday holidays trip trips travel traveled travelled traveling travelling go ' +
      'went gone going visit visited visiting abroad fly flew flight flights отпуск путешествие путешествия ' +
      'путешествовала путешествовал путешествовать поездка поездок ездила ездил ездили съездила съездил съездили летала ' +
      'летал посетила посетил побывала побывал отдыхала отдыхал',
    ['trip'],
  ],
  [
    'who кто кем кому кого talk talked talking chat chatted text texted message messages messaged wrote ' +
      'write friend friends общалась общался переписывалась переписывался переписка писала писал написала ' +
      'написал сообщение сообщений болтала болтал разговаривала разговаривал друзья подруга',
    ['person', 'messages'],
  ],
  ['listen listened listening music song songs band bands слушала слушал музыка песня песни', ['music']],
  [
    'watch watched watching show shows series film films movie movies смотрела смотрел посмотрела ' +
      'посмотрел фильм сериал кино',
    ['watched'],
  ],
  ['read book books читала читал прочитала прочитал книга книжка', ['book read']],
  [
    'sleep slept sleeping asleep insomnia tired woke awake спала спал сплю сон высыпалась высыпался ' +
      'выспалась бессонница',
    ['sleep'],
  ],
  ['walk walked walking steps step active activity exercise ходила ходил хожу шаги шаг шагов прохожу проходила проходил гуляла гулял', ['steps']],
  ['period periods месячные месячных цикл', ['period']],
  [
    'mood moods feel felt feeling feelings happy happier happiest happiness unhappy sad sadder saddest ' +
      'sadness depressed anxious anxiety stressed stress lonely angry upset calm настроение чувствовала ' +
      'чувствовал чувство счастлива счастлив счастье счастливая счастливый грустно грусть грустная грустный ' +
      'тревожно тревога стресс одиноко устала устал радость спокойно',
    ['mood', 'diary'],
  ],
  ['work worked working job jobs hours busy работала работал работать работа', ['LinkedIn', 'time']],
  ['уволился уволилась уволиться уволили', ['LinkedIn']],
  ['photo photos picture pictures фото фотография фотографии фотка снимок снимки', ['photos']],
  ['note notes заметка заметок записала записал', ['my note', 'Keep note']],
  ['diary journal дневник дневнике дневника', ['diary']],
  ['search searched google googled искала искал гуглила гуглил', ['searches']],
] as [string, string[]][]) {
  for (const word of group.split(' ')) HINTS.set(stem(word), kinds);
}
/** Such a word that my own lines say too: «Уволили из "Лазури"» answers «Когда меня уволили?» better than a list of jobs. */
const SAID_TOO = new Set([stem('уволили')]);
const isHint = (stemmed: string) => HINTS.has(stemmed) && !SAID_TOO.has(stemmed);
// Left out on purpose, though they often say how someone felt: "down", "low", "well", "fine", "okay" and "doing" are too
// common in other senses ("wrote down", "did the trip go well", "okay, when did I...", "what was I doing in 2021"),
// "rested" becomes "rest" ("the rest of the year"), and "cycle" becomes "cycl", which "cycling" shares.

// Python's \b: a word is letters, numbers and _ in any language
const B = '(?<![\\p{L}\\p{N}_])';
const E = '(?![\\p{L}\\p{N}_])';
const W = '[\\p{L}\\p{N}_]';

/** A few phrases say a kind better than their words, or say none (ask.py: HINT_PHRASES): "where was I" is about trips,
 * "wrote down" about notes, and neither "show me" nor "what was going on" is about films or trips. They are read first
 * and taken out of the question. "What happened", "what's new" and "what have I been up to" ask for nothing in
 * particular: they are taken out too, and such a question is answered with the latest records (latest). */
const HINT_PHRASES: [RegExp, string[]][] = [
  [
    new RegExp(
      `${B}where\\s+(?:was|were)\\s+i${E}|${B}was\\s+i\\s+in${E}(?!\\s+(?:the\\s+|early\\s+|late\\s+)?(?:(?:19|20)[0-9]{2}|january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter)${E})|${B}been\\s+to${E}`,
      'gu',
    ),
    ['trip'],
  ],
  [new RegExp(`${B}(?:wrote|write|written|jotted)\\s+down${E}`, 'gu'), ['my note', 'Keep note']],
  [new RegExp(`${B}favou?rite\\s+(?:band|singer|musician|artist)s?${E}|(?<!${W})любим${W}*\\s+(?:групп${W}*|исполнител${W}*|певец|певиц${W}*|музыкант${W}*)`, 'gu'), ['music']],
  [new RegExp(`${B}(?:show|tell|give)\\s+me${E}|${B}going\\s+on${E}`, 'gu'), []],
  [
    new RegExp(
      `${B}what\\s*(?:['’]?s|\\s+is)\\s+new${E}|${B}anything\\s+new${E}|${B}what\\s+happened${E}|${B}up\\s+to${E}|(?<!${W})что\\s+нового(?!${W})`,
      'gu',
    ),
    [],
  ],
  [
    new RegExp(`(?<!${W})где\\s+(?:же\\s+)?(?:я\\s+)?был[аи]?(?:\\s+я)?(?!${W})|(?<!${W})был[аи]?\\s+(?:ли\\s+)?(?:я\\s+)?в(?!${W})(?!\\s+(?:19|20)[0-9]{2}(?![0-9]))`, 'gu'),
    ['trip'],
  ],
  [new RegExp(`(?<!${W})что\\s+(?:случилось|произошло)(?!${W})|(?<!${W})чем\\s+я\\s+занимал(?:ась|ся)(?!${W})`, 'gu'), []],
];
/** "How many times" and "how often" count (ask.py: HOW_MANY_TIMES): the word "times" isn't searched, or it would find
 * the time tracker's months. "Right now" is "now". */
const HOW_MANY_TIMES = new RegExp(`${B}how\\s+(?:many\\s+times|often)${E}`, 'gu');
const HOW_MANY_TIMES_RU = new RegExp(`(?<!${W})(?:сколько\\s+раз|как\\s+часто)(?!${W})`, 'gu');
const RIGHT_NOW = new RegExp(`${B}right\\s+now${E}`, 'gu');
/** "What was 2019 like", "what did it look like": "like" only asks how something was, so it isn't searched, or it would
 * find any line with the word in it (ask.py: WHAT_LIKE). "What does Leo like" keeps it. */
const WHAT_LIKE = new RegExp(
  `${B}(what(?:['’]?s|\\s+(?:is|was|were|are))${E}(?:(?!${B}like${E}).)*?|` +
    `what\\s+(?:did|does|do|will|would)${E}(?:(?!${B}like${E}).)*?(?=\\s+(?:look|be)\\s+like${E}))` +
    `(?:\\s+(?:look|looked|looking|be|been))?\\s+like${E}`,
  'gu',
);
const HINT_ALONE = 1.0; // a record of a hinted kind with none of the question's words: as much as a record that only has its date
const HINT_LIFT = 2.0; // a record of a hinted kind that has the question's words counts twice
const ECHO = 0.5; // a record whose whole text is one of the question's words counts half

const MONTH_WORDS = new Set([...MONTHS.keys()].map(stem));

/** Words that choose or count among the records ("my last trip", "who did I text the most") rather than say what to
 * look for: searched, "last" would find every "last message". Only inside quotation marks are they searched as words. */
const SELECTORS = new Set(
  `last latest newest first most least longest shortest many much total average top best worst year years год compare compared comparison сколько
больше меньше всего чаще реже первый первая первое первую впервые последний последняя последнее последнюю самый самая самое самую
самые длинная долгая короткая лучший худший сравни сравнить сравнение`
    .split(/\s+/)
    .map(stem),
);

/** Feeling words with a side (ask.py: SAD, HAPPY): "when was I sad" is answered by the months with the lowest average mood
 * and by the diary lines that say "sad", not by the earliest diary line. */
const SAD = new Set(
  `unhappy sad sadder saddest sadness depressed anxious anxiety stressed stress lonely angry upset грустно грусть грустная
грустный тревожно тревога стресс одиноко устала устал`
    .split(/\s+/)
    .map(stem),
);
const HAPPY = new Set('happy happier happiest happiness calm счастлива счастлив счастье счастливая счастливый радость спокойно'.split(' ').map(stem));

/** The person's own words, and the monthly digests of what they searched, heard and watched: when both have the
 * question's words, the person's own come first ("when did I get my cat": the note, then the searches about cats). */
const MINE = kindsIn(['my note', 'my line', 'my answer', 'my words', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'Keep note']);
const DIGESTS = ['searches', 'music', 'watched'];

/** A word as found in a record → its stem: a life of 45,000 records says the same words again and again. */
const STEMS = new Map<string, string>();

/** Whether a letter of a text is a part of a word, by its number: 1 it is, 2 it isn't, 0 not asked yet. */
const IN_A_WORD = new Uint8Array(0x10000);
const ONE_LETTER = /[\p{L}\p{N}]/u;
/** text.match(WORD), letter by letter: a long question reads tens of thousands of lines, and the pattern costs a phone more than all that is done
 * with the words. A text with letters of two halves (𝐀, an emoji) is read by the pattern. */
function wordsAsTyped(text: string): readonly string[] {
  const out: string[] = [];
  let start = -1;
  for (let n = 0; n < text.length; n++) {
    const letter = text.charCodeAt(n);
    let is = IN_A_WORD[letter];
    if (is === 0) {
      if (letter >= 0xd800 && letter <= 0xdfff) return text.match(WORD) ?? [];
      is = IN_A_WORD[letter] = ONE_LETTER.test(text[n]) ? 1 : 2;
    }
    if (is === 1) { if (start < 0) start = n; } else if (start >= 0) { out.push(text.slice(start, n)); start = -1; }
  }
  if (start >= 0) out.push(text.slice(start));
  return out;
}

/** The words of a text as the search counts them: casefolded, stemmed, without stop words and numbers. */
export function words(text: string): string[] {
  const out: string[] = [];
  const all = wordsAsTyped(text);
  for (let n = 0; n < all.length; n++) {
    const found = all[n];
    let stemmed = STEMS.get(found);
    if (stemmed === undefined) {
      const word = casefold(found);
      stemmed = STOP.has(word) || /^\p{Nd}+$/u.test(word) ? '' : stem(ONE_WORD.get(word) ?? word);
      if (STEMS.size > 200000) STEMS.clear();
      STEMS.set(found, stemmed);
    }
    if (stemmed) out.push(stemmed);
  }
  return out;
}

/** The same, kept for the lines a question reads: its rules read the same few hundred of them again and again. Nobody changes the list they get. */
export function wordsOnce(text: string): readonly string[] {
  let its = ONCE.get(text);
  if (!its) { if (ONCE.size > 12000) ONCE.clear(); ONCE.set(text, (its = words(text))); }
  return its;
}
const ONCE = new Map<string, readonly string[]>();

/** The kinds of record a question's everyday words point to, and the question without the phrases that said so
 * (ask.py: hints). `text` is casefolded. */
function hints(text: string): { kinds: Set<string>; rest: string } {
  const kinds = new Set<string>();
  text = text.replace(WHAT_LIKE, '$1').replace(HOW_MANY_TIMES, ' how many ').replace(HOW_MANY_TIMES_RU, ' сколько ').replace(RIGHT_NOW, ' now ');
  for (const [pattern, said] of HINT_PHRASES) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) {
      for (const kind of said) kinds.add(kind);
      text = text.replace(pattern, ' ');
    }
  }
  for (const word of text.match(WORD) ?? []) for (const kind of HINTS.get(stem(word)) ?? []) kinds.add(kind);
  return { kinds, rest: text };
}

/** Seasons by the month they start in: winter is December to February, spring March to May, summer June to August,
 * fall September to November. */
const SEASONS: Record<string, number> = { winter: 12, spring: 3, summer: 6, fall: 9, autumn: 9 };
const SEASONS_RU: Record<string, number> = { зим: 12, весн: 3, лет: 6, осен: 9 };
const SEASON_WORDS_RU: Record<string, number> = { зимой: 12, весной: 3, летом: 6, осенью: 9 };
const NUMBERS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  один: 1, одну: 1, два: 2, две: 2, пару: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10,
};
const SEASONS_SAID = 'winter|spring|summer|fall|autumn';
const SEASON = `(${SEASONS_SAID})`;
const COUNT = '([0-9]{1,2}|(?:a\\s+)?couple(?:\\s+of)?|an?|one|two|three|four|five|six|seven|eight|nine|ten)';
const COUNT_RU = '([0-9]{1,2}|один|одну|два|две|пару|три|четыре|пять|шесть|семь|восемь|девять|десять)';
const HOLIDAYS_SAID = "christmas\\s+eve|christmas|new\\s+year['’]?s\\s+eve|new\\s+year(?:['’]?s)?(?:\\s+day)?|easter|halloween|thanksgiving";
const HOLIDAY = `(${HOLIDAYS_SAID})`;
const HOLIDAY_RU = `(рождеств${W}*|нов(?:ый|ым|ого)\\s+год${W}*)`;
const MONTHS_SAID = 'january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec';
const MONTHS_SAID_RU = '(?:январ|феврал|апрел|июн|июл|сентябр|октябр|ноябр|декабр)(?:ь|я|е|ю|ем|ём)|ма(?:й|я|е|ю|ем)|(?:март|август)(?:а|е|у|ом)?';
const OF_MONTHS_RU = '(?:январ|феврал|апрел|ма|июн|июл|сентябр|октябр|ноябр|декабр)я|(?:март|август)а';
const YEAR = '((?:19|20)[0-9]{2})';
/** A day, and not "the last night of the trip" (ask.py: LAST_NIGHT). */
const LAST_NIGHT = `(?<!the )(?<!our )(?<!my )last\\s+night(?!\\s+(?:of|before)${E})`;
const YEAR_RU = `${YEAR}(?:\\s+(?:годом|года|году|год|г\\.?))?`;
const ON_DAY = '\\s+(?:the\\s+)?[0-9]{1,2}(?:st|nd|rd|th)?';
/** Where a stretch of time starts or ends: "April 2024", "April" or "2024". A day is read as its month (ask.py: TURN). */
const TURN = `(?:(${MONTHS_SAID})(?:${ON_DAY})?(?:,?\\s+(?:of\\s+)?${YEAR})?|${YEAR})`;
const TURN_RU = `(?:(?:[0-9]{1,2}\\s+)?(${MONTHS_SAID_RU})(?:\\s+${YEAR_RU})?|${YEAR_RU})`;
/** Each pattern with the kind of time it names (ask.py: EVERYDAY_DATES). They are read in this order and taken out of
 * the question, so a longer phrase ("the summer before last") goes before a shorter one inside it ("in the summer"). */
const EVERYDAY_DATES: [string, RegExp][] = (
  [
    // from 2019 to 2021, April-June 2025
    ['stretch', `${B}(?:(from|between)\\s+)?${TURN}(?:\\s*[-–—]\\s*|\\s+(to|till|until|through|and)\\s+)(?:${TURN}|(now|today|(?:the\\s+)?present))${E}`],
    // с апреля по июнь 2025
    ['stretch', `${B}(?:(с|со|от|между)\\s+)?${TURN_RU}(?:\\s*[-–—]\\s*|\\s+(по|до|и)\\s+)(?:${TURN_RU}|(сейчас|сегодня))(?:\\s+(?:годы|годах|годов|годами|гг\\.?))?${E}`],
    ['since month', `${B}since\\s+(?:(?:early|late|mid)\\s+)?(${MONTHS_SAID})(?:${ON_DAY})?(?:,?\\s+(?:of\\s+)?${YEAR})?${E}`], // since May 2023
    ['since month', `${B}с\\s+(?:(?:начала|середины|конца)\\s+)?(${OF_MONTHS_RU})(?:\\s+${YEAR_RU})?${E}(?!\\s+(?:по|до)\\s)`], // с мая 2023 года
    ['since last', `${B}since\\s+(?:the\\s+)?last\\s+(year|month|week|${SEASONS_SAID}|${MONTHS_SAID})${E}`], // since last summer
    ['since last', `${B}с\\s+прошл(?:ого|ой)\\s+(год(?=а)|месяц(?=а)|недел(?=и)|зим(?=ы)|весн(?=ы)|лет(?=а)|осен(?=и)|${OF_MONTHS_RU})${W}?${E}`], // с прошлого лета
    ['after', `${B}after\\s+${YEAR}${E}`], // after 2022: from 2023 on
    ['after', `${B}после\\s+${YEAR_RU}${E}`],
    ['year before', `${B}(?:in\\s+)?(?:the\\s+)?year\\s+before\\s+${YEAR}${E}`], // the year before 2023
    ['before', `${B}(?:before|until|till|prior\\s+to)\\s+(?:(${MONTHS_SAID}),?\\s+(?:of\\s+)?)?${YEAR}${E}`], // before 2023: up to 2022
    ['before', `${B}до\\s+(?:(${OF_MONTHS_RU})\\s+)?${YEAR_RU}${E}`], // до мая 2023 года
    ['decade', `${B}(?:in\\s+)?(?:the\\s+)?((?:19|20)[0-9]0)['’]?s${E}`], // in the 2010s
    ['decade', `${B}(?:в\\s+)?((?:19|20)[0-9]0)-?(?:е|х|ые|ых)(?:\\s+год(?:ы|ах|ов))?${E}`], // в 2010-х
    ['holiday year', `${B}${HOLIDAY}\\s+(?:of\\s+)?((?:19|20)[0-9]{2})${E}`], // Christmas 2023
    ['last holiday', `${B}(last|this)\\s+${HOLIDAY}${E}`], // last Christmas
    ['any holiday', `${B}${HOLIDAY}${E}`], // at Christmas: any year's
    ['last holiday', `(?<!${W})(?:в\\s+|на\\s+)?(прошл${W}*|эт${W}*)\\s+${HOLIDAY_RU}(?!${W})`], // в прошлое Рождество
    ['any holiday', `(?<!${W})(?:на|под|в)\\s+${HOLIDAY_RU}(?!${W})`], // на Новый год
    ['seasons ago', `${B}${COUNT}\\s+(winter|spring|summer|fall|autumn)s?\\s+ago${E}`], // two summers ago
    ['season before last', `${B}(?:in\\s+)?(?:the\\s+)?${SEASON}\\s+before\\s+last${E}`], // the summer before last
    ['before last', `${B}(?:in\\s+)?(?:the\\s+)?(year|month)\\s+before\\s+last${E}`], // the year before last
    ['past', `${B}(?:the\\s+)?(?:last|past)\\s+${COUNT}\\s+(years?|months?)${E}`], // in the last 3 years
    ['past', `${B}(?:the\\s+)?past\\s+()(year|month)${E}`], // over the past year
    ['since', `${B}since\\s+((?:19|20)[0-9]{2})${E}`], // since 2023
    ['recently', `${B}(?:recently|lately)${E}`],
    ['week', `${B}(last|this)\\s+week${E}`], // last week, this week
    ['day', `${B}(yesterday|today|${LAST_NIGHT})${E}`],
    ['season year', `${B}(?:in\\s+)?(?:the\\s+)?${SEASON}\\s+(?:of\\s+)?((?:19|20)[0-9]{2})${E}`], // in the summer of 2023
    ['season year', `${B}(?:in\\s+)?(?:the\\s+)?${SEASON}\\s+(?:of\\s+)?['’]?([0-9]{2})${E}`], // summer 22, summer '22
    ['season year', `${B}(?:in\\s+(?:the\\s+)?|the\\s+)${SEASON}\\s+in\\s+${YEAR}${E}`], // in summer in 2023
    ['last season', `${B}(?:in\\s+)?(last|this)\\s+${SEASON}${E}`], // last summer, this winter
    ['last year', `${B}(?:in\\s+)?(last|this)\\s+(year|month)${E}`], // last year, this month
    ['ago', `${B}${COUNT}\\s+(years?|months?)\\s+ago${E}`], // 3 years ago, a couple of years ago
    ['season before last', `(?<!${W})позапрошл${W}*\\s+(зим|весн|лет|осен)${W}*`], // позапрошлым летом
    ['before last', `(?<!${W})(?:в\\s+)?позапрошл${W}*\\s+(год|месяц)${W}*`], // в позапрошлом году
    ['since', `(?<!${W})с\\s+((?:19|20)[0-9]{2})(?:\\s+(?:года|г\\.?))?(?!${W})(?!\\s+(?:по|до)\\s)`], // с 2023 года
    ['recently', `(?<!${W})(?:недавно|в\\s+последнее\\s+время)(?!${W})`],
    ['week', `(?<!${W})(?:на\\s+)?(прошл${W}*|эт${W}*)\\s+недел${W}*`], // на прошлой неделе
    ['day', `(?<!${W})(вчера|сегодня|(?:прошлой|этой)\\s+ночью)(?!${W})`],
    ['last season', `(?<!${W})(прошл${W}*|эт${W}*)\\s+(зим|весн|лет|осен)${W}*(?!${W})(?!\\s+(?:19|20)\\d\\d)`], // прошлым летом, этой зимой; «прошло лето 2025» is that year's
    ['last year', `(?<!${W})(?:в\\s+)?(прошл${W}*|эт${W}*)\\s+(год|месяц)${W}*`], // в прошлом году, в этом месяце
    ['ago', `(?<!${W})(?:${COUNT_RU}\\s+)?(год|года|лет|месяц|месяца|месяцев)\\s+назад(?!${W})`], // 3 года назад, год назад
    ['season year', `(?<!${W})(зим|весн|лет|осен)${W}*\\s+((?:19|20)?[0-9]{2})(?:\\s+(?:года|г\\.?))?(?!${W})`], // весной 2024, летом 22
    ['any year', `${B}(?:in\\s+(?:the\\s+)?)${SEASON}${E}|(?<!${W})(летом|зимой|весной|осенью)(?!${W})`], // in summer, летом
  ] as [string, string][]
).map(([kind, pattern]) => [kind, new RegExp(pattern, 'gu')]);

/** Two times held against each other are no stretch: "how did my sleep change from 2024 to 2025" (ask.py: AGAINST). */
const AGAINST = new RegExp(`${B}(?:chang(?:e|ed|es|ing)|compar${W}*|differ${W}*|versus|vs)${E}|${B}(?:измен|помен|сравн|отлич|разниц|против)`, 'u');
const MONTH_STEMS_RU = ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];

/** The number of a month in any of its forms: "sept" is 9, "апрелем" is 4 (ask.py: month_named). */
const monthNamed = (word: string) => MONTHS.get(word) ?? MONTH_STEMS_RU.findIndex((start) => word.startsWith(start)) + 1;

const NAMED = `(${MONTHS_SAID}|${SEASONS_SAID}|${HOLIDAYS_SAID})`;
const NAMED_RU = `(${MONTHS_SAID_RU}|зим(?:а|ы|е|у|ой)|весн(?:а|ы|е|у|ой)|лет(?:о|а|у|ом|е)|осен(?:ь|и|ью))`;
const YEAR_BACK = `(?:(last|this)\\s+year|(?:the\\s+)?year\\s+(before)\\s+last|${COUNT}\\s+years?\\s+ago)`;
const YEAR_BACK_RU = `(?:(?:в\\s+)?(прошл|позапрошл|эт)${W}*\\s+год[ау]|(?:${COUNT_RU}\\s+)?(?:год|года|лет)\\s+назад)`;
const NAMED_THEN_BACK = new RegExp(
  `${B}((?:in|the|of|on|at|around|during|over|for|since|until|till|before|after|from|to|and|or|between|early|late|mid|was|my)\\s+)?` +
    `${NAMED}(${ON_DAY})?,?\\s+(?:(?:of|in)\\s+)?${YEAR_BACK}${E}`, 'gu');
const BACK_THEN_NAMED = new RegExp(
  `${B}(?:in\\s+)?${YEAR_BACK},?\\s+((?:in|on|at|around|during|over|for|since|from|between)\\s+(?:(?:the|early|late|mid)\\s+)*)${NAMED}(${ON_DAY})?${E}`, 'gu');
const NAMED_THEN_BACK_RU = new RegExp(`${B}${NAMED_RU}\\s+${YEAR_BACK_RU}${E}`, 'gu');
const BACK_THEN_NAMED_RU = new RegExp(`${B}${YEAR_BACK_RU},?\\s+((?:(?:в|во|на|с|до|после|начале|середине|конце)\\s+)*)${NAMED_RU}${E}`, 'gu');

/** A casefolded question with the year written out beside a month, a season or a holiday, `year` being this one: "in april
 * last year" becomes "in april 2025", "last year in summer" becomes "in summer 2025" (ask.py: years_written). */
function yearsWritten(lowered: string, year: number): string {
  const back = (which?: string, before?: string, count?: string) =>
    which ? year - ({ last: 1, прошл: 1, позапрошл: 2 }[which] ?? 0) : year - (before ? 2 : howMany(count ?? ''));
  return lowered
    .replace(NAMED_THEN_BACK, (whole: string, opener, name, day, which, before, count) =>
      (name === 'may' || name === 'fall') && !opener ? whole : `${opener ?? ''}${name}${day ?? ''} ${back(which, before, count)}`) // "did I fall last year": the verb
    .replace(BACK_THEN_NAMED, (_: string, which, before, count, opener, name, day) => `${opener}${name}${day ?? ''} ${back(which, before, count)}`)
    .replace(NAMED_THEN_BACK_RU, (_: string, name, which, count) => `${name} ${back(which, undefined, count)}`)
    .replace(BACK_THEN_NAMED_RU, (_: string, which, count, opener, name) => `${opener}${name} ${back(which, undefined, count)}`);
}

/** Western Easter Sunday of a year, as [month, day] (the Gregorian computus, as in the "anonymous" algorithm of 1876). */
function easter(year: number): [number, number] {
  const [a, b, c] = [year % 19, Math.floor(year / 100), year % 100];
  const [d, e] = [Math.floor(b / 4), b % 4];
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const [i, k] = [Math.floor(c / 4), c % 4];
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 19 * l) / 433);
  const month = Math.floor((h + l - 7 * m + 90) / 25);
  return [month, (h + l - 7 * m + 33 * month + 19) % 32];
}

/** The day a holiday falls on in a year, as "YYYY-MM-DD" (ask.py: holiday). Thanksgiving is the American one, the fourth
 * Thursday of November; in Russian, Рождество is the Orthodox Christmas on January 7, and Новый год is January 1. */
function holiday(given: string, year: number): string {
  const name = squash(given);
  const day = (month: number, date: number) => `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
  if (name.startsWith('christmas eve')) return day(12, 24);
  if (name.startsWith('christmas')) return day(12, 25);
  if (name.startsWith('new year') && name.endsWith('eve')) return day(12, 31);
  if (name.startsWith('new year') || name.startsWith('нов')) return day(1, 1);
  if (name === 'easter') return day(...easter(year));
  if (name === 'halloween') return day(10, 31);
  if (name === 'thanksgiving') {
    const weekday = (new Date(Date.UTC(year, 10, 1)).getUTCDay() + 6) % 7; // Monday is 0, as in Python
    return day(11, 1 + (((3 - weekday) % 7) + 7) % 7 + 21);
  }
  return day(1, 7); // рождество
}

/** A count as a question says it: "3", "two", "a couple of", "два". Nothing said is one ("the past year"). */
function howMany(given: string): number {
  const said = squash(given);
  if (!said) return 1;
  if (/^[0-9]+$/.test(said)) return Number(said);
  return said.includes('couple') ? 2 : NUMBERS[said];
}

/** "2026-12-13": today on this phone. */
function todayHere(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * The times a question names in everyday words, relative to `today` ("YYYY-MM-DD", the phone's date when left out), as
 * spans of months ["2026-06", "2026-08"], plus the months of a season named without a year ("in summer"), and the
 * question without them (ask.py: everyday_dates). "Last summer" is the latest summer that has ended, "two summers ago"
 * the one before it; "this summer" is the one going on, or the latest one this year. "In the last 3 years", "since 2023"
 * and "recently" (the last 3 months) run up to this month; "last week", "yesterday" and "today" are the month they fall in.
 * "From April to June 2025" is one span, and "from April to June" the months between of no year in particular.
 */
function everydayDates(lowered: string, today?: string): { spans: [string, string][]; months: Set<number>; rest: string } {
  const day = (today ?? todayHere()).slice(0, 10);
  const now = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
  lowered = yearsWritten(lowered, Math.floor(now / 12));
  const spans: [number, number][] = [];
  const months = new Set<number>();
  const season = (start: number, last: boolean): [number, number] => {
    let begun = Math.floor(now / 12) * 12 + start - 1; // this year's
    if (begun > now) begun -= 12; // it hasn't started yet this year: the one before
    if (last && begun + 2 >= now) begun -= 12; // still going on: "last" means the one before
    return [begun, begun + 2];
  };
  const monthOf = (daysBack: number) => {
    const then = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)) - daysBack));
    return then.getUTCFullYear() * 12 + then.getUTCMonth();
  };
  /** From a month up to now: the latest one that has begun when no year is named. */
  const since = (month: number, year?: string): [number, number] => {
    const begun = (year ? Number(year) : Math.floor(now / 12)) * 12 + month - 1;
    return [Math.min(year || begun <= now ? begun : begun - 12, now), now];
  };
  /** From one month and year to another. A month or a year left out: from January, to December, and "November to February
   * 2025" starts the year before. */
  const stretch = (month: number | null, year: string | undefined, until: number | null, end: string | undefined): [number, number] => {
    if (year && end && Number(year) * 12 + (month ?? 1) > Number(end) * 12 + (until ?? 12)) return stretch(until, end, month, year); // "from 2021 to 2019"
    const [first, last] = [month ?? 1, until ?? 12];
    const length = (last - first + 12) % 12;
    if (!end) return [Number(year) * 12 + first - 1, Number(year) * 12 + first - 1 + length];
    const close = Number(end) * 12 + last - 1;
    return [year ? Number(year) * 12 + first - 1 : close - length, close];
  };
  const found = (kind: string, groups: (string | undefined)[], whole: string): string => {
    const [one, two] = groups as string[];
    const final = groups[groups.length - 1] as string;
    const last = groups.length > 0 && ((one ?? '').startsWith('last') || (one ?? '').startsWith('прошл'));
    const monthOfDay = (on: string) => Number(on.slice(0, 4)) * 12 + Number(on.slice(5, 7)) - 1;
    if (kind === 'stretch') {
      const [opener, from, fromYear, fromAlone, joinedBy, to, toYear, toAlone, upToNow] = groups;
      const listed = (joinedBy === 'and' || joinedBy === 'и') && opener !== 'between' && opener !== 'между';
      if (joinedBy && (listed || AGAINST.test(lowered))) return whole; // "April and June": two times, each on its own
      const [month, until] = [from ? monthNamed(from) : null, to ? monthNamed(to) : null];
      const [year, end] = [fromYear ?? fromAlone, toYear ?? toAlone];
      if (upToNow) spans.push(since(month ?? 1, year));
      else if (year || end) spans.push(stretch(month, year, until, end));
      else for (let step = 0; step <= ((until as number) - (month as number) + 12) % 12; step++) months.add((((month as number) - 1 + step) % 12) + 1);
    } else if (kind === 'since month') {
      spans.push(since(monthNamed(one), two));
    } else if (kind === 'since last') {
      const start = SEASONS[one] ?? SEASONS_RU[one];
      if (start) spans.push([season(start, true)[0], now]);
      else if (one === 'year' || one === 'год') spans.push([Math.floor(now / 12) * 12 - 12, now]);
      else if (one === 'month' || one === 'месяц') spans.push([now - 1, now]);
      else spans.push(one === 'week' || one === 'недел' ? [monthOf(7), now] : since(monthNamed(one)));
    } else if (kind === 'after') {
      if (Number(one) >= Math.floor(now / 12)) return whole;
      spans.push([Number(one) * 12 + 12, now]);
    } else if (kind === 'year before') {
      spans.push([Number(one) * 12 - 12, Number(one) * 12 - 1]);
    } else if (kind === 'before') {
      const end = Number(two) * 12 + (one ? monthNamed(one) : 1) - 2;
      if (end > now) return whole;
      spans.push([ru.BEGINNING, end]);
    } else if (kind === 'decade') {
      spans.push([Number(one) * 12, Number(one) * 12 + 119]);
    } else if (kind === 'holiday year') {
      const on = monthOfDay(holiday(one, Number(two)));
      spans.push([on, on]);
    } else if (kind === 'last holiday') {
      let on = holiday(two, Number(day.slice(0, 4)));
      if (last && on >= day) on = holiday(two, Number(day.slice(0, 4)) - 1); // "last" is the latest one before today
      spans.push([monthOfDay(on), monthOfDay(on)]);
    } else if (kind === 'any holiday') {
      if (one === 'easter') return whole; // its month changes from year to year: no time, only the word
      months.add(Number(holiday(one, 2001).slice(5, 7)));
    } else if (kind === 'season year') {
      const start = SEASONS[one] ?? SEASONS_RU[one];
      let year = two.length === 4 ? Number(two) : 2000 + Number(two);
      if (year > Math.floor(now / 12)) year -= 100; // summer 99 is 1999
      const first = year * 12 + start - 1 - (start === 12 ? 12 : 0); // the winter of 2023 is Dec 2022 to Feb 2023
      spans.push([first, first + 2]);
    } else if (kind === 'last season') {
      let [first, end] = season(SEASONS[two] ?? SEASONS_RU[two], last);
      const both = last && new RegExp(`(?<!${W})(?:this\\s+(?:past\\s+)?|эт${W}*\\s+)${two}`, 'u').test(lowered);
      if (both && season(SEASONS[two] ?? SEASONS_RU[two], false)[0] === first) [first, end] = [first - 12, end - 12]; // "this summer or last summer"
      spans.push([first, end]);
    } else if (kind === 'seasons ago' || kind === 'season before last') {
      const back = kind === 'seasons ago' ? howMany(one) : 2; // one summer ago is last summer
      const [first, end] = season(SEASONS[final] ?? SEASONS_RU[final], true);
      spans.push([first - 12 * (back - 1), end - 12 * (back - 1)]);
    } else if (kind === 'last year' || kind === 'before last') {
      const back = kind === 'before last' ? 2 : last ? 1 : 0;
      if (final === 'year' || final === 'год') {
        const year = Math.floor(now / 12) - back;
        spans.push([year * 12, year * 12 + 11]);
      } else spans.push([now - back, now - back]);
    } else if (kind === 'ago') {
      const count = howMany(one ?? '');
      if (count === 1 && (two.startsWith('year') || two.startsWith('год'))) {
        spans.push([now - 12, now - 12]); // "a year ago" is this month a year ago
      } else if (two.startsWith('year') || two.startsWith('год') || two.startsWith('лет')) {
        const year = Math.floor(now / 12) - count;
        spans.push([year * 12, year * 12 + 11]);
      } else spans.push([now - count, now - count]);
    } else if (kind === 'past') {
      spans.push([now - howMany(one) * (two.startsWith('year') ? 12 : 1) + 1, now]);
    } else if (kind === 'since') {
      spans.push([Math.min(Number(one) * 12, now), now]);
    } else if (kind === 'recently') {
      spans.push([now - 2, now]);
    } else if (kind === 'week') {
      const month = monthOf(last ? 7 : 0);
      spans.push([month, month]);
    } else if (kind === 'day') {
      const month = monthOf(one === 'today' || one === 'сегодня' ? 0 : 1);
      spans.push([month, month]);
    } else {
      const start = one ? SEASONS[one] : SEASON_WORDS_RU[two];
      for (let step = 0; step < 3; step++) months.add(((start - 1 + step) % 12) + 1);
    }
    return ' ';
  };
  for (const [kind, pattern] of EVERYDAY_DATES) {
    lowered = lowered.replace(pattern, (...match) => found(kind, match.slice(1, -2), match[0]));
  }
  const asText = (n: number) => `${String(Math.floor(n / 12)).padStart(4, '0')}-${String((n % 12) + 1).padStart(2, '0')}`;
  return { spans: spans.map(([first, last]) => [asText(first), asText(last)]), months, rest: lowered };
}

/** The kinds of everyday time that name a season or a holiday as of today (ask.py: CYCLIC): when nothing is from then,
 * the same season or holiday a year or more earlier can be shown instead (instead). */
const CYCLIC = new Set(['last season', 'seasons ago', 'season before last', 'last holiday']);

/** The season or holiday a question names as of today ("last summer", "last Christmas", "прошлым летом"), as
 * ["season", the month it starts in] or ["holiday", its name as the question says it]; null when it names none (ask.py:
 * cyclic). */
export function cyclic(question: string): ['season', number] | ['holiday', string] | null {
  let lowered = inFull(casefold(question));
  for (const [kind, pattern] of EVERYDAY_DATES) {
    pattern.lastIndex = 0;
    const match = pattern.exec(lowered);
    pattern.lastIndex = 0;
    if (!match) continue;
    if (CYCLIC.has(kind)) {
      const groups = match.slice(1);
      if (kind === 'last holiday') return ['holiday', squash(groups[1] as string)];
      const word = groups[groups.length - 1] as string;
      return ['season', SEASONS[word] ?? SEASONS_RU[word]];
    }
    lowered = lowered.replace(pattern, ' ');
  }
  return null;
}

const NAMED_DAY = new RegExp(`${B}(yesterday|today|${LAST_NIGHT})${E}|(?<!${W})(вчера|сегодня|(?:прошлой|этой)\\s+ночью)(?!${W})`, 'u');

/** The day a question names as "yesterday", "last night" or "today" ("вчера", "прошлой ночью", "сегодня"), as "YYYY-MM-DD"; null
 * otherwise (ask.py: named_day). */
export function namedDay(question: string, today?: string): string | null {
  const match = NAMED_DAY.exec(casefold(question));
  if (!match) return null;
  const day = (today ?? todayHere()).slice(0, 10);
  const back = (match[1] ?? match[2]) === 'today' || (match[1] ?? match[2]) === 'сегодня' ? 0 : 1;
  const then = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)) - back));
  return `${String(then.getUTCFullYear()).padStart(4, '0')}-${String(then.getUTCMonth() + 1).padStart(2, '0')}-${String(then.getUTCDate()).padStart(2, '0')}`;
}

/** "May" is a month only where a month stands: "in May", "May 2025", "May 5", "April and May", "how was May". Elsewhere it
 * is the verb or someone's name: "what may I ask", "who is May" (ask.py: MAY). */
const AND_MONTH = '(?:\\s*[,&/]\\s*|\\s+(?:and|or|than|to|with|vs\\.?|versus)\\s+)(?:in\\s+)?';
const MAY = new RegExp(
  `${B}(?:in|of|last|this|next|since|until|till|before|after|during|each|every|early|late|mid|my)\\s+may${E}` +
    `|(?<!what )${B}may,?\\s+(?:of\\s+)?(?:19|20)[0-9]{2}${E}|${B}may\\s+(?:19|20)[0-9]{2}\\s+(?:was|were|looked|felt)${E}` +
    `|${B}may\\s+[0-9]{1,2}(?:st|nd|rd|th)?${E}|${B}[0-9]{1,2}(?:st|nd|rd|th)?\\s+may${E}` +
    `|${B}(?:${MONTHS_SAID})(?:\\s+(?:19|20)[0-9]{2})?${AND_MONTH}may${E}|${B}may${AND_MONTH}(?:${MONTHS_SAID})${E}` +
    `|${B}how\\s+was\\s+may${E}|${B}what\\s+was\\s+may\\s+like${E}`, 'u');
const MONTH_AND_YEAR = new RegExp(`${B}(${MONTHS_SAID}|${MONTHS_SAID_RU})(?:${ON_DAY})?,?\\s+(?:of\\s+)?${YEAR}${E}`, 'gu');

/** The years, months and spans of months a question names: "in 2021", "in March", "в марте 2021", "last summer" (as of
 * `today`). */
export function datesIn(question: string, today?: string): Dates {
  if (!today) return datesOf(question, today); // of the phone's own day, which passes
  // a dozen rules ask it of one question
  const key = `${today} ${question}`;
  let its = DATES.get(key);
  if (!its) { if (DATES.size > 200) DATES.clear(); DATES.set(key, (its = datesOf(question, today))); }
  return { years: new Set(its.years), months: new Set(its.months), spans: its.spans.map(([start, end]) => [start, end]) };
}
type Dates = { years: Set<string>; months: Set<number>; spans: [string, string][] };
const DATES = new Map<string, Dates>();
function datesOf(question: string, today?: string): Dates {
  const { spans, months, rest: lowered } = everydayDates(inFull(casefold(question)), today);
  const years = new Set(lowered.match(/(?<![\p{L}\p{N}_])(?:19|20)\p{Nd}{2}(?![\p{L}\p{N}_])/gu) ?? []);
  for (const word of lowered.match(WORD) ?? []) if (MONTHS.has(word) && word !== 'may') months.add(MONTHS.get(word) as number);
  if (MAY.test(lowered)) months.add(5);
  if (years.size > 1 && months.size > 1) {
    // "December 2025 and January 2026": each month in its own year
    const named = new Set([...lowered.matchAll(MONTH_AND_YEAR)].map((one) => `${one[2]}-${String(monthNamed(one[1])).padStart(2, '0')}`));
    if (new Set([...named].map((one) => one.slice(5))).size === months.size && new Set([...named].map((one) => one.slice(0, 4))).size === years.size) {
      return { years: new Set(), months: new Set(), spans: [...spans, ...[...named].sort().map((one) => [one, one] as [string, string])] };
    }
  }
  return { years, months, spans };
}

/** A question that asks why (ask.py: WHY). It's answered by what the person wrote around the time it happened. */
export const WHY = /(?<![\p{L}\p{N}_])(?:why|how come|what made me|reasons?|почему|зачем|отчего|причин[\p{L}\p{N}_]*)(?![\p{L}\p{N}_])/iu;
export const WHY_NOTE = 'This question asks why: give only the reasons the records state.';
/** The person's own words and feelings: where the reasons for a change are written down. The title of an AI chat isn't one of them: the AI
 * called it so, after what I asked it, and it gives no reason of mine. */
const OWN = kindsIn(['my note', 'my line', 'my answer', 'my words', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment',
  'Keep note', 'mood', 'searches']);
/** Kinds that tell of a step in a life, not a month's digest (ask.py: EVENTS). */
const EVENTS = kindsIn(['my note', 'my line', 'my answer', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'comment', 'Keep note', 'trip', 'home',
  'calendar', 'LinkedIn']);

export const monthNumber = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;

type Scored = { score: number; kind: number; day: string; n: number; entry: Entry };

const order = (a: Scored, b: Scored) =>
  a.score - b.score || a.kind - b.kind || (a.day < b.day ? -1 : a.day > b.day ? 1 : 0) || a.n - b.n;

/**
 * For a "why" question (ask.py: around): what the person wrote from the month before to the month after the best match
 * (notes, diary, posts, searches, moods), even with none of the question's words. Each ranks under the match it's
 * around, the nearest month first.
 */
function around(found: Entry[], scored: Scored[], anchors = 1, each = 8, events: Set<string> = new Set()): Scored[] {
  const best = new Map<Entry, Scored>(scored.map((item) => [item.entry, item]));
  let count = scored.length;
  const dated = scored.filter((item) => item.entry.day.length >= 7);
  // the newest of steps that fit as well as each other: "why did I leave my job" is about the last one
  const pointed = dated.filter((item) => events.has(item.entry.kind) && EVENTS.includes(item.entry.kind))
    .sort((a, b) => a.score - b.score || monthNumber(b.entry.day) - monthNumber(a.entry.day));
  const byDay = (a: Entry, b: Entry) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);
  const months = (pointed.length ? pointed : dated).slice(0, anchors).map((anchor) => monthNumber(anchor.entry.day));
  for (const anchor of (pointed.length ? pointed : dated).slice(0, anchors)) {
    const month = monthNumber(anchor.entry.day);
    const far = (entry: Entry) => Math.abs(monthNumber(entry.day) - month);
    const near = found.filter((entry) => OWN.includes(entry.kind) && entry.day.length >= 7 && far(entry) <= 1);
    if (pointed.length) {
      // my own words first, the nearest first, right under the step they explain
      const mine = (entry: Entry) => (MINE.includes(entry.kind) ? 0 : 1);
      near.sort((a, b) => mine(a) - mine(b) || OWN.indexOf(a.kind) - OWN.indexOf(b.kind) || far(a) - far(b) || byDay(a, b));
    } else near.sort((a, b) => far(a) - far(b) || OWN.indexOf(a.kind) - OWN.indexOf(b.kind) || byDay(a, b));
    near.slice(0, each).forEach((entry, k) => {
      const score = pointed.length ? anchor.score : (anchor.score * 0.5) / (1 + far(entry));
      const old = best.get(entry);
      if (!old || score < old.score || (pointed.length && score === old.score && anchor.kind < old.kind)) {
        const kind = pointed.length ? anchor.kind + 1e-3 * (k + 1) : kindIndex(entry.kind);
        best.set(entry, { score, kind, day: entry.day, n: old ? old.n : count, entry });
        if (!old) count += 1;
      }
    });
  }
  // A count of a month never leads a why, nor the title an AI gave a chat; nor, when the question points to a step, a
  // line far from it: a 2021 post with the word "change" doesn't explain a job change in 2024. Behind everything else,
  // even after the chat lines are put among them (rank sorts by score again).
  const last = (entry: Entry) => {
    const far = pointed.length > 0 && (entry.day.length < 7 || months.every((month) => Math.abs(monthNumber(entry.day) - month) > 1));
    return (COUNTS.includes(entry.kind) || entry.kind === 'AI chat' ? 2 : 0) + (far ? 1 : 0);
  };
  return [...best.values()].map((item) => (last(item.entry) ? { ...item, score: item.score + BEHIND * last(item.entry) } : item)).sort(order);
}

/** Kinds of record that count a month (photos, messages, music, steps, sleep): never the reason for anything. */
const COUNTS = ['photos', 'messages', 'music', 'steps', 'sleep', 'location history'];
const BEHIND = 1000; // added to the score of a line that must come after the rest of a why

type Prepared = {
  lengths: number[];
  counts: Map<string, number>[];
  inHowMany: Map<string, number>;
  /** each word with the places of the records that have it, for finding them without reading them all (linesWith) */
  where: Map<string, number[]>;
  average: number;
  people: Map<string, Set<string>>;
  /** person → messages both ways */
  messages: Map<string, number>;
  /** the words by their length in letters, as letters: made the first time a typo is looked for (byLength) */
  byLength?: Map<number, string[][]>;
  /** the words of people's names with their keys: made the first time a question looks for a name (peopleIn) */
  keys?: NameWord[];
  /** a word of a question → the places in `keys` of the same name in the other alphabet (inOther) */
  others?: Map<string, number[]>;
  /** whom each reading of a question names here (peopleIn) */
  named?: WeakMap<Reading, { names: Set<string>[]; alts: Set<string>[] }>;
};

/** The words of every record, counted once for a list of records: a question runs the search several times, and a long
 * life has tens of thousands of records. */
const prepared = new WeakMap<Entry[], Prepared>();

/** The words of one record, counted once for the record: when I type a line about myself, the thousands of others
 * aren't read again. */
const COUNTED = new WeakMap<Entry, { n: Map<string, number>; length: number }>();
function countWords(entry: Entry): { n: Map<string, number>; length: number } {
  let kept = COUNTED.get(entry);
  if (!kept) {
    const said = words(`${entry.kind} ${entry.text}`);
    const n = new Map<string, number>();
    for (const word of said) n.set(word, (n.get(word) ?? 0) + 1);
    COUNTED.set(entry, (kept = { n, length: said.length }));
  }
  return kept;
}

/** The words of some of the lines, counted ahead of a question (readahead.ts). */
export function countAhead(lines: Entry[]): void {
  for (const entry of lines) countWords(entry);
}

function prepare(found: Entry[]): Prepared {
  let ready = prepared.get(found);
  if (!ready) {
    const each = found.map(countWords);
    const counts = each.map((one) => one.n);
    const inHowMany = new Map<string, number>();
    const where = new Map<string, number[]>();
    counts.forEach((n, i) => {
      for (const word of n.keys()) {
        inHowMany.set(word, (inHowMany.get(word) ?? 0) + 1);
        const had = where.get(word);
        if (had) had.push(i);
        else where.set(word, [i]);
      }
    });
    const average = each.length ? each.reduce((sum, one) => sum + one.length, 0) / each.length : 1;
    prepared.set(found, (ready = { lengths: each.map((one) => one.length), counts, inHowMany, where, average, people: personNames(found), messages: messagesOf(found) }));
  }
  return ready;
}

const CHAT_SHARE = 3; // chat lines take up to a third of the records found
const CHAT_CLOSE = 0.5; // a chat line counts when it has this share of the question's words, rare words counting more
const CHAT_WEIGHT = 0.5; // among the closest, a chat line has to match twice as well as a note

/** The records apart from the chat lines, and the chat lines, kept for a list of records: each is searched on its own. */
const split = new WeakMap<Entry[], { rest: Entry[]; chats: Entry[] }>();

function parts(found: Entry[]): { rest: Entry[]; chats: Entry[] } {
  let ready = split.get(found);
  if (!ready) {
    split.set(found, (ready = { rest: found.filter((entry) => entry.kind !== 'chat'), chats: found.filter((entry) => entry.kind === 'chat') }));
  }
  return ready;
}

/** `all` is `found` with lines among them that are no chats (mywords.ts: withOwn): its chat lines are the same list, so
 * their index is not built again. */
export function sameChats(found: Entry[], all: Entry[]): void {
  split.set(all, { rest: all.filter((entry) => entry.kind !== 'chat'), chats: parts(found).chats });
}

/** The records without the chat lines (ask.py: no_chats). */
export function noChats(found: Entry[]): Entry[] {
  return parts(found).rest;
}

/** Every word the lines have, as `words` gives them (closest.ts). */
export const wordsIn = (found: Entry[], chats = false): Iterable<string> => prepare(parts(found)[chats ? 'chats' : 'rest']).inHowMany.keys();
/** Those of `some` that the lines have, in the order wordsIn gives them: by the first line that has each, and by its place in that line. */
export function inWordOrder(found: Entry[], chats: boolean, some: Iterable<string>): string[] {
  const { where, counts } = prepare(parts(found)[chats ? 'chats' : 'rest']);
  const at: [line: number, word: string][] = [];
  for (const word of some) { const lines = where.get(word); if (lines) at.push([lines[0], word]); }
  const place = (line: number, word: string): number => [...counts[line].keys()].indexOf(word);
  return at.sort((a, b) => a[0] - b[0] || place(a[0], a[1]) - place(b[0], b[1])).map((one) => one[1]);
}
/** How many records have this word, without going through them. */
export const howManyWith = (found: Entry[], stem: string): number => [parts(found).chats, parts(found).rest].reduce((all, lines) => all + (prepare(lines).inHowMany.get(stem) ?? 0), 0);
/** The records that have any of these words (in their base form), in their own order, the chat lines or the others:
 * found by the index, so a life of tens of thousands of lines isn't read again for each question. */
export function linesWith(found: Entry[], stems: Iterable<string>, chats = false): Entry[] {
  const lines = parts(found)[chats ? 'chats' : 'rest'];
  const { where } = prepare(lines);
  const at = new Set<number>();
  for (const word of stems) for (const n of where.get(word) ?? []) at.add(n);
  return [...at].sort((a, b) => a - b).map((n) => lines[n]);
}

/** The first and last month a record's day covers, counted as in monthNumber: a year covers twelve (ask.py: months_of). */
function monthsOf(day: string): readonly [number, number] {
  let its = MONTHS_OF.get(day);
  if (!its) {
    const first = day.length >= 7 ? monthNumber(day) : Number(day.slice(0, 4)) * 12;
    if (MONTHS_OF.size > 20000) MONTHS_OF.clear();
    MONTHS_OF.set(day, (its = [first, day.length >= 7 ? first : first + 11]));
  }
  return its;
}
/** A question with a time in it asks this of every line, and a life has a few thousand days. */
const MONTHS_OF = new Map<string, readonly [number, number]>();

/** Whether a record's day falls in a time a question names: in one of its spans (as month numbers), or in its years and
 * its months (ask.py: on_time). */
function onTime(day: string, years: Set<string>, months: Set<number>, spans: [number, number][]): boolean {
  const its = monthsOf(day);
  for (let n = 0; n < spans.length; n++) if (its[0] <= spans[n][1] && its[1] >= spans[n][0]) return true;
  if (!years.size && !months.size) return false;
  const inYear = years.has(day.slice(0, 4));
  const inMonth = day.length >= 7 && months.has(Number(day.slice(5, 7)));
  return (!years.size || inYear) && (!months.size || inMonth);
}

/** onTime for a line: a chat counts on the day they wrote too, when I answered on another (ask.py: record_on_time). */
const lineOnTime = (entry: Entry, years: Set<string>, months: Set<number>, spans: [number, number][]) =>
  onTime(entry.day, years, months, spans) || (!!entry.wrote && onTime(entry.wrote, years, months, spans));

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "A", "A and B", "A, B and C". */
const inWords = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** A time a question names: how a person would say it, and its first and last month, counted as in monthNumber. */
export type Time = [label: string, first: number, last: number];

/**
 * Each time a question names, and whether it also names a month or a season of no year in particular ("in March", "in
 * summer"), which is no one time (ask.py: times_in). "How does this year compare with last year?" names two: ["2026",
 * ...] and ["2025", ...].
 */
export function timesIn(question: string, today?: string): { times: Time[]; vague: boolean } {
  const { years, months, spans } = datesIn(question, today);
  const month = (n: number) => `${MONTH_NAMES[n % 12]} ${Math.floor(n / 12)}`;
  const times: Time[] = [];
  for (const [first, last] of spans.map(([start, end]) => [monthNumber(start), monthNumber(end)])) {
    const [from, until] = [Math.floor(first / 12), Math.floor(last / 12)];
    let label: string;
    if (first === ru.BEGINNING) label = `before ${(last + 1) % 12 ? month(last + 1) : (last + 1) / 12}`;
    else if (first % 12 === 0 && last % 12 === 11) label = from === until ? String(from) : `${from} to ${until}`; // whole years
    else if (first === last) label = month(first);
    else if (from === until) label = `${MONTH_NAMES[first % 12]} to ${month(last)}`;
    else label = `${month(first)} to ${month(last)}`;
    times.push([label, first, last]);
  }
  const sortedMonths = [...months].sort((a, b) => a - b);
  if (years.size && months.size) {
    for (const year of [...years].sort()) {
      for (const n of sortedMonths) times.push([`${MONTH_NAMES[n - 1]} ${year}`, Number(year) * 12 + n - 1, Number(year) * 12 + n - 1]);
    }
  } else if (years.size) {
    for (const year of [...years].sort()) times.push([year, Number(year) * 12, Number(year) * 12 + 11]);
  }
  return { times, vague: months.size > 0 && !years.size };
}

const ASKS_IN_RUSSIAN = /^[^\p{L}\p{N}_]*(?:(?:а|и|ну|о|об|с|в|у|от|к)\s+)?(?:кто|кого|кому|кем|ком|что|чего|чему|чем|чём|где|куда|откуда|когда|как|как(?:ой|ая|ое|ие|ого|ом|ую|их|ими?)|сколько|почему|зачем|чей|чья|чьё|чье|чьи)(?![\p{L}\p{N}_])/iu;

/** Whether a question is asked in Russian: it has more Cyrillic letters than Latin ones, or begins with a Russian question word («что за Lumen»; ask.py: in_russian). */
export function inRussian(question: string): boolean {
  if (ASKS_IN_RUSSIAN.test(question)) return true;
  let cyrillic = 0;
  let latin = 0;
  for (const letter of question) {
    if (ru.CYRILLIC.test(letter)) cyrillic++;
    else if (/^[a-z]$/i.test(letter)) latin++;
  }
  return cyrillic > latin;
}

/** Words that end like a past tense and aren't one, so they don't say whether a man or a woman asks: "дела", "стол". */
const NOT_PAST = new Set(
  `дела села сила скала школа пчела стрела игла метла акула мила кола лола гала юла стол пол вол зал бал мол тыл пыл ил сериал
журнал канал финал вокзал футбол баскетбол волейбол идеал материал павел михаил даниил нил непал сенегал
стамбул сеул кабул барнаул измаил тагил урал байкал ямал каракол упсала ангола гватемала кампала самуил рафаил
гавриил абдул расул камал джамал билал равил рамил камил наил камила людмила анжела памела наила ангел сигнал
терминал портал квартал скандал карнавал интервал оригинал персонал капитал генерал адмирал ритуал филиал мемориал
минерал подвал перевал причал бокал пенал стул отгул караул мул крокодил отдел раздел предел пепел котел козел орел
узел выстрел прицел символ протокол глагол гандбол бейсбол гол укол чехол посол рассол престол парацетамол валидол
корвалол ментол могила кобыла чернила правила перила смола зола шкала кабала похвала сначала`.split(/\s+/),
);

/** What was or changed by itself, not who asks: "с кем была переписка", "как изменился мой сон". With "я" it is about me:
 * "как я изменилась" (ask.py: BY_ITSELF). */
const BY_ITSELF = /^(?:был|была|(?:изменил|поменял|улучшил|ухудшил)(?:ся|ась))$/u;

/** "f" when a Russian question's past tense is a woman's ("общалась", "ездила"), "m" when it is a man's ("общался",
 * "ездил"), null when it shows neither, or both (ask.py: gender). */
export function gender(question: string): 'f' | 'm' | null {
  const said = new Set<'f' | 'm'>();
  const asked = (question.match(WORD) ?? []).map(ru.fold);
  for (const word of asked) {
    if (NOT_PAST.has(word) || (word.endsWith('а') && NOT_PAST.has(word.slice(0, -1))) || (!asked.includes('я') && BY_ITSELF.test(word))) continue;
    if (/^[а-я]+[аеиоуыя]л(?:а|ась)$/u.test(word)) said.add('f');
    else if (/^[а-я]+[аеиоуыя]л(?:ся)?$/u.test(word) && !asked.includes('кто')) said.add('m'); // "кто мне писал": the verb is theirs
  }
  return said.size === 1 ? [...said][0] : null;
}

/** What peopleIn found: the people each of a question's own words names, and what each word stands for. */
type Matched = { names: Set<string>[]; alts: Set<string>[] };

/**
 * The time a question names, in the words a person would say it, or null (ask.py: asked_time): "June to August 2026"
 * for "last summer" (as of `today`), "2025", "March 2021", "December 2026", "2024 to 2026".
 */
export function askedTime(question: string, today?: string): string | null {
  const { times, vague } = timesIn(question, today);
  const russian = inRussian(question);
  const day = times.length === 1 ? namedDay(question, today) : null;
  if (day) {
    // "yesterday" is a day, not its month
    return russian
      ? `${Number(day.slice(8, 10))} ${ru.OF_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`
      : `${MONTH_NAMES[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8, 10))}, ${day.slice(0, 4)}`;
  }
  const said = times.map(([label, first, last]) => (russian ? ru.timeLabel(first, last) : label));
  if (vague) {
    const months = [...datesIn(question, today).months].sort((a, b) => a - b);
    said.push(russian ? ru.inWords(months.map((n) => ru.MONTHS[n - 1])) : inWords(months.map((n) => MONTH_NAMES[n - 1])));
  }
  if (!said.length) return null;
  return russian ? ru.inWords(said) : inWords(said);
}

/** The last month any record covers, chat lines aside, as a month number; null with no records (ask.py: data_end). */
export function dataEnd(found: Entry[], today?: string): number | null {
  const day = (today ?? todayHere()).slice(0, 10);
  let end: number | null = null;
  for (const entry of parts(found).rest) if (!afterToday(entry.day, day)) end = Math.max(end ?? -Infinity, monthsOf(entry.day)[1]);
  return end;
}

/** True when a record is dated after today: a plan, not where my data ends (ask.py: after_today). "2030" is after
 * "2026-12-13"; "2026-12" is not. */
export function afterToday(day: string, today: string): boolean {
  return day > today.slice(0, day.length);
}

/**
 * Where the records end ("August 2025"), when every time the question names comes after that (ask.py: data_ends): "what
 * have I been up to recently" in December 2026, when the last record is from August 2025. Null otherwise.
 */
export function dataEnds(found: Entry[], question: string, today?: string): string | null {
  const { times, vague } = timesIn(question, today);
  const end = dataEnd(found, today);
  if (!times.length || vague || end === null) return null;
  if (!times.every(([, first]) => first > end)) return null;
  return inRussian(question) ? ru.monthLabel(end) : `${MONTH_NAMES[end % 12]} ${Math.floor(end / 12)}`;
}

/**
 * The time the question names (askedTime), when none of `chosen` falls in it: they are only the closest in time
 * (ask.py: outside). Null when the question names no time, or some record is from then. The screen can say "Nothing
 * from June to August 2026. The closest in time:" above them.
 */
export function outsideTime(chosen: Entry[], question: string, today?: string): string | null {
  const then = chosen.length ? askedThen(question, today) : null;
  return !then || chosen.some(then.has) ? null : then.label;
}

/** The time the question names (askedTime), and whether a line is from it, for many lines: the question is read once. Null when it names none. */
export function askedThen(question: string, today?: string): { label: string; has: (entry: Entry) => boolean } | null {
  const label = askedTime(question, today);
  if (!label) return null;
  const { years, months, spans } = datesIn(question, today);
  const numbered = spans.map(([first, last]) => [monthNumber(first), monthNumber(last)] as [number, number]);
  return { label, has: (entry) => lineOnTime(entry, years, months, numbered) };
}

/** The months some record covers, chat lines aside, kept for a list of records (ask.py: covered). */
const coveredMonths = new WeakMap<Entry[], Set<number>>();

function covered(found: Entry[]): Set<number> {
  let out = coveredMonths.get(found);
  if (!out) {
    out = new Set();
    for (const entry of parts(found).rest) {
      const [first, last] = monthsOf(entry.day);
      for (let month = first; month <= last; month++) out.add(month);
    }
    coveredMonths.set(found, out);
  }
  return out;
}

const anyIn = (have: Set<number>, times: Time[]) => times.some(([, first, last]) => {
  for (let month = first; month <= last; month++) if (have.has(month)) return true;
  return false;
});

/** For a question about a season or a holiday as of today ("what did I do last summer", "where was I last Christmas")
 * when no record is from then: the same season or holiday a year or more earlier that has records, as the day to read
 * the question as of, and the times it names then (ask.py: instead). Null otherwise. */
export function instead(found: Entry[], question: string, today?: string): { then: string; times: Time[] } | null {
  if (!cyclic(question)) return null;
  const { times, vague } = timesIn(question, today);
  const have = covered(found);
  if (!times.length || vague || !have.size || anyIn(have, times)) return null;
  const day = (today ?? todayHere()).slice(0, 10);
  const earliest = Math.floor(Math.min(...have) / 12);
  for (let back = 1; back <= Number(day.slice(0, 4)) - earliest; back++) {
    const then = `${String(Number(day.slice(0, 4)) - back).padStart(4, '0')}${day.slice(4)}`.replace('-02-29', '-02-28');
    const shifted = timesIn(question, then).times;
    if (anyIn(have, shifted)) return { then, times: shifted };
  }
  return null;
}

const SEASON_NAMES = new Map([[12, 'winter'], [3, 'spring'], [6, 'summer'], [9, 'fall']]);
const SEASON_NAMES_RU = new Map([[12, 'последняя зима, которая'], [3, 'последняя весна, которая'], [6, 'последнее лето, которое'], [9, 'последняя осень, которая']]);
const HOLIDAY_NAMES: [string, string][] = [['christmas eve', 'Christmas Eve'], ['christmas', 'Christmas'], ["new year's eve", "New Year's Eve"],
  ['new years eve', "New Year's Eve"], ['new year', 'New Year'], ['easter', 'Easter'], ['halloween', 'Halloween'], ['thanksgiving', 'Thanksgiving'],
  ['рождеств', 'последнее Рождество, которое'], ['нов', 'последний Новый год, который']];

/** What Ask says above the records when nothing is from the time asked, in English and in Russian (ask.py: NOTICE). */
export const NOTICE = {
  en: { title: 'Nothing from {time}', ends: 'My data ends in {month}.', latest: 'These are the latest.',
    instead: 'These are from the latest {what} I have, {time}.', closest: 'My life has nothing dated then. These are the closest in time.' },
  ru: { title: 'Ничего нет {time}', ends: 'Мои данные заканчиваются {month}.', latest: 'Вот самые последние записи.',
    instead: 'Вот {what} у меня есть: {time}.', closest: 'В это время у меня ничего не записано. Вот самое близкое по времени.' },
};

/** The sentence above a sentence from my numbers, in each language, in one place so it can be reworded. */
export const FROM_MY_NUMBERS = { en: 'From my numbers', ru: 'По моим числам' };

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key]);

/**
 * What to say above the records when nothing is from the time a question names (ask.py: notice): a title ("Nothing from
 * June to August 2026") and a line: where my data ends, when that time comes after it, and what the records below are:
 * the latest, the same season or holiday earlier (`shifted`, from instead), or the closest in time. In Russian for a
 * question in Russian: «Ничего нет за июнь–август 2026 года», «Мои данные заканчиваются в августе 2025 года.»
 */
export function notice(found: Entry[], question: string, today?: string, shifted?: { then: string; times: Time[] } | null): { title: string; line: string } {
  const russian = inRussian(question);
  const say = russian ? NOTICE.ru : NOTICE.en;
  const { times } = timesIn(question, today);
  const day = times.length === 1 ? namedDay(question, today) : null;
  const time = russian && times.length
    ? day ? `за ${ru.dayLabel(day)}` : ru.inWords(times.map(([, first, last]) => ru.forTime(first, last)))
    : (askedTime(question, today) as string);
  const end = dataEnd(found, today);
  const ends = end !== null && times.length > 0 && times.every(([, first]) => first > end);
  const line: string[] = [];
  if (ends) line.push(fill(say.ends, { month: russian ? ru.inMonth(end as number) : `${MONTH_NAMES[(end as number) % 12]} ${Math.floor((end as number) / 12)}` }));
  if (shifted) {
    const [kind, which] = cyclic(question) as ['season', number] | ['holiday', string];
    const what = kind === 'season'
      ? ((russian ? SEASON_NAMES_RU : SEASON_NAMES).get(which) as string)
      : (HOLIDAY_NAMES.find(([start]) => which.startsWith(start) && ru.isCyrillic(start) === russian)?.[1] ??
        (russian ? 'последний такой праздник, который' : which));
    const label = russian
      ? ru.inWords(shifted.times.map(([, first, last]) => ru.spanLabel(first, last)))
      : inWords(shifted.times.map(([said]) => said));
    line.push(fill(say.instead, { what, time: label }));
  } else line.push(ends ? say.latest : say.closest);
  return { title: fill(say.title, { time }), line: line.join(' ') };
}

const CALENDAR = new Set([
  ...MONTHS.keys(),
  ...`monday tuesday wednesday thursday friday saturday sunday понедельник вторник среда среду четверг пятница пятницу суббота
субботу воскресенье`.split(/\s+/),
]);
const QUOTED = /"([^"]+)"|“([^”]+)”|«([^»]+)»/g;

/** The words a question writes with a capital letter, other than at its start or a sentence's start, casefolded: the
 * names it may hold (ask.py: capitals). "When did I meet Leo?" → {"leo"}. */
function capitals(question: string): Set<string> {
  const out = new Set<string>();
  for (const match of question.matchAll(WORD)) {
    const word = match[0];
    const before = question.slice(0, match.index).trimEnd();
    if (/^\p{Lu}/u.test(word) && word !== 'I' && before && !'.!?'.includes(before[before.length - 1])) out.add(casefold(word));
  }
  return out;
}

/** What a question names that is its own (ask.py: specific): the names in it (a word with a capital letter that doesn't
 * start the question or a sentence, other than "I", a month or a weekday), in their base form, and any phrase in
 * quotation marks. "Did I ever go to Mars?" names Mars. */
function specific(question: string): { names: string[]; phrases: string[] } {
  const phrases = [...question.matchAll(QUOTED)].map((m) => squash(ru.fold((m[1] ?? '') + (m[2] ?? '') + (m[3] ?? '')))).filter(Boolean);
  const names: string[] = [];
  for (const match of question.matchAll(WORD)) {
    const word = match[0];
    const before = question.slice(0, match.index).trimEnd();
    if (!/^\p{Lu}/u.test(word) || word === 'I' || !before || '.!?'.includes(before[before.length - 1])) continue;
    const lowered = casefold(word);
    if (!CALENDAR.has(lowered) && !STOP.has(lowered) && !/^\p{Nd}+$/u.test(lowered)) names.push(stem(ONE_WORD.get(lowered) ?? lowered));
  }
  return { names, phrases };
}

/** A person's name without what stands after the @ of an address (ask.py: called): "coming" is nobody at gmail.com. "Instagram · Leo
 * Hart" is Leo Hart, and "Omar, Vera's boyfriend" is Omar. */
const called = (name: string) => itself(name.includes(' · ') ? name.replace(SERVICE, '').replace(/(?<=\S) · message request$/u, '') : name).replace(/(?<=[\p{L}\p{N}_])@[\p{L}\p{N}_.-]+/gu, '');

/** The words of each person's name, from the records of the kind "person", as word → the names it's in (ask.py:
 * person_names). Group chats and unknown numbers aren't people. */
function personNames(found: Entry[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const entry of found) {
    if (entry.kind !== 'person') continue;
    const name = entry.text.split(': first message')[0];
    if (name.endsWith(' (group)') || name.startsWith('an unknown ') || /\S@\S/u.test(name)) continue;
    for (const word of words(called(name))) {
      if (!out.has(word)) out.set(word, new Set());
      out.get(word)?.add(name);
    }
  }
  return out;
}

/** How many messages each person's record says we wrote. */
function messagesOf(found: Entry[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const { kind, text } of found) {
    const n = kind === 'person' ? / ([\d,]+) messages$/.exec(text) : null;
    if (n) out.set(text.split(': first message')[0], Number(n[1].replace(/,/g, '')));
  }
  return out;
}

/** An old chat called just "Leo" gives way to the Leo I wrote ten times as much with. */
const FAR_MORE = 10;
/** Three times the messages of anyone else with the same name: the one a first name means. */
const MORE = 3;

/**
 * Of the people each word of a question could name, those it means (ask.py: who_is_named). "Tom" is the Tom whose chat is
 * called just that, not "Instagram · Tom" or Tom Berg: every word of the name is in the question, and no longer name is;
 * unless there is a Tom I wrote far more with (never for a family word: "Mom" isn't "Mom of Anna"). Else, when several are
 * left, the one I wrote with much more than with each of the others. With neither, all of them stay.
 */
function whoIsNamed(named: Set<string>[], messages: Map<string, number>, typed: string[]): Set<string>[] {
  const times = new Map<string, number>(); // how many of the question's words name each person
  for (const each of named) for (const name of each) times.set(name, (times.get(name) ?? 0) + 1);
  // "Mom" is neither «Катя мама Лёвы» nor "Leo's mom", unless the question says more of the name
  const names = named.map((each, n) => (each.size && ru.isFamily(typed[n]) ? new Set([...each].filter((name) => (times.get(name) as number) > 1 || ru.withoutWhose(name) === null)) : each));
  if (!names.some((each) => each.size > 1)) return names;
  const size = (name: string) => (called(name).match(WORD) ?? []).filter((word) => !/^\p{Nd}+$/u.test(word)).length;
  const first = (name: string) => casefold((called(name).match(WORD) ?? [''])[0]);
  return names.map((each, n) => {
    if (each.size < 2) return each;
    const whole = [...each].filter((name) => size(name) <= (times.get(name) as number));
    const longest = Math.max(0, ...whole.map(size));
    // with no whole name in the question, those with most of its words: "Vera Stone" is "Vera Stone (yoga)"
    const mostWords = Math.max(...[...each].map((name) => times.get(name) as number));
    let left = whole.length ? whole.filter((name) => size(name) === longest) : [...each].filter((name) => times.get(name) === mostWords);
    // "Tom" next to "Instagram · Tom": the one of the service the question names, else the plain one
    if (left.length > 1) {
      const asked = left.filter((name) => { const of = SERVICE.exec(name)?.[0]; return !!of && typed.includes(casefold(of.split(' ')[0])); });
      const plain = new Set(left.filter((name) => !SERVICE.test(name)).map((name) => casefold(called(name))));
      left = asked.length ? asked : left.filter((name) => !SERVICE.test(name) || !plain.has(casefold(called(name))));
    }
    if (longest === 1) {
      const had = Math.max(1, ...left.map((name) => messages.get(name) ?? 0));
      const words_ = new Set(left.map(first));
      const far = [...each].filter((name) => !left.includes(name) && words_.has(first(name)) && !ru.isFamily(first(name)) && (messages.get(name) ?? 0) >= FAR_MORE * had);
      if (far.length) left = far;
    }
    // "Anna" is an Anna before she is an Аня
    const written = left.filter((name) => first(name) === typed[n]);
    if (written.length && written.length < left.length) {
      const had = Math.max(1, ...written.map((name) => messages.get(name) ?? 0));
      left = left.filter((name) => written.includes(name) || (messages.get(name) ?? 0) >= FAR_MORE * had);
    }
    if (left.length > 1) {
      const [most, next] = left.map((name) => messages.get(name) ?? 0).sort((a, b) => b - a);
      if (most >= MORE * Math.max(1, next)) return new Set(left.filter((name) => messages.get(name) === most));
    }
    return new Set(left);
  });
}

/** A word of a person's name, with its keys for a name in the other alphabet, its stem and the name it's in. */
type NameWord = { word: string; cyrillic: boolean; keys: ru.NameKeys; stem: string; name: string };

/** Each word of the people's names with its keys for a name in the other alphabet (words.ts nameKeys) and the name
 * it's in, made the first time a question looks for one (ask.py: person_keys). */
function personKeys(people: Map<string, Set<string>>): NameWord[] {
  const out: NameWord[] = [];
  const names = [...new Set([...people.values()].flatMap((each) => [...each]))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (const name of names) {
    for (const found of called(name).match(WORD) ?? []) {
      const word = casefold(found);
      if (STOP.has(word) || /^\p{Nd}+$/u.test(word)) continue;
      out.push({ word, cyrillic: ru.isCyrillic(word), keys: ru.nameKeys(word), stem: stem(ONE_WORD.get(word) ?? word), name });
    }
  }
  return out;
}

/** How many words each kind's name has, as `words` counts them. */
const kindSize = new Map<string, number>();

type Item = Scored & { words: boolean; place?: number };

/** Scales the records of `group` down, keeping their order, so that each comes after every record of `above` that has
 * the question's words (ask.py: put_under). */
function putUnder(group: Item[], above: Item[]): void {
  let lowest = 0;
  let any = false;
  for (const item of above) if (item.words && (!any || item.score < lowest)) [lowest, any] = [item.score, true];
  if (!group.length || lowest <= 0) return;
  let highest = group[0].score;
  for (const item of group) if (item.score > highest) highest = item.score;
  if (highest >= lowest) for (const item of group) item.score = item.score * ((lowest * 0.5) / highest);
}

// ---------- names and places in two languages ----------

/** The stems of a Russian name's common case forms, made from the name as a dictionary writes it, so a place is found
 * whatever case a question puts it in (ask.py: ru_forms): "краков" → "крак" (Краков) and "краков" (в Кракове). */
function ruForms(word: string): Set<string> {
  const bases = [word];
  const last = word.slice(-1);
  if (['а', 'я', 'й', 'ь'].includes(last)) bases.push(word.slice(0, -1)); // Япония → Япони-и, Казань → Казан-и
  else if (ru.VOWELS.has(last)) return new Set([stem(word)]); // Токио, Сочи, Батуми: the same in every case
  const out = new Set<string>();
  for (const base of bases) for (const ending of ['', 'а', 'у', 'е', 'и', 'ы', 'ю', 'я', 'ом', 'ем', 'ой', 'ей', 'ах']) out.add(stem(base + ending));
  return out;
}

const nameWords = (name: string) => (name.match(WORD) ?? []).map(casefold).filter((word) => !STOP.has(word));

/** A place of the place table: every stem of every name it has, and its first English name, as the records write it. */
type Place = { stems: Set<string>; english: string };
/** One way of writing a place: a stem set per word, and whether it needs a capital letter. */
type Way = { each: Set<string>[]; capital: boolean; place: Place };

/** The place table (words.ts PLACES) as a lookup: the stems a name's first word can have → each way of writing the
 * name, the longest first (ask.py: _places). */
const PLACE_START = (() => {
  const start = new Map<string, Way[]>();
  for (const [russian, english] of ru.PLACES) {
    const place: Place = { stems: new Set(), english: english[0] };
    const ways: [Set<string>[], boolean][] = russian.map((name) => [nameWords(ru.fold(name.replace(/\*$/, ''))).map(ruForms), name.endsWith('*')]);
    for (const name of english) ways.push([nameWords(name).map((word) => new Set([stem(word)])), false]);
    for (const [each, capital] of ways) {
      if (!each.length) continue;
      for (const stems of each) for (const one of stems) place.stems.add(one);
      for (const first of each[0]) {
        if (!start.has(first)) start.set(first, []);
        start.get(first)?.push({ each, capital, place });
      }
    }
  }
  for (const found of start.values()) found.sort((a, b) => b.each.length - a.each.length); // "Новая Зеландия" before a word of it
  return start;
})();

/** The short-name table (words.ts NAMES) as lookups by stem: a short name → the full names, and a Russian full name →
 * its short names, each with whether it needs a capital letter (ask.py: _short_names). */
const [FULL_NAMES, SHORT_NAMES] = (() => {
  const full = new Map<string, { names: string[]; capital: boolean }>();
  const short = new Map<string, { names: string[]; capital: boolean }>();
  for (const [shorts, fulls] of ru.NAMES) {
    for (const name of shorts) {
      const word = ru.fold(name.replace(/\*$/, ''));
      const key = stem(word);
      if (!full.has(key)) full.set(key, { names: [], capital: name.endsWith('*') });
      full.get(key)?.names.push(...fulls.map((each) => each.replace(/\*$/, '')));
      for (const each of fulls) {
        if (!ru.isCyrillic(each)) continue;
        const back = stem(ru.fold(each.replace(/\*$/, '')));
        if (!short.has(back)) short.set(back, { names: [], capital: each.endsWith('*') });
        short.get(back)?.names.push(word);
      }
    }
  }
  return [full, short];
})();

/** The stem of a casefolded word written in the other alphabet: "лео" → "leo", "leo" → "ле". */
function otherAlphabet(word: string): string {
  return ru.isCyrillic(word) ? stem(ru.latin(ru.fold(word))) : stem(ru.cyrillic(word));
}

/**
 * What each of a question's own words also stands for, as stems searched with it (ask.py: across): a place in the other
 * language ("японии" also finds "Japan", and "Japan" finds «Япония»), the full names of a short one ("Аня" finds "Анна"
 * and "Anna"), a Russian name's short ones ("Анны" finds "Аня"), and a capitalized name in the other alphabet ("Лео"
 * finds "Leo"). A short or full name that is a word too ("Слава", "Надежда") counts as a name only with a capital letter
 * (`capital`). Also each word's full names (for people's names) and the place it is part of.
 */
function across(own: string[], typed: string[], capital: boolean[]): { alts: Set<string>[]; fulls: string[][]; places: (Place | null)[] } {
  const alts = own.map((word) => new Set([word]));
  const fulls: string[][] = own.map(() => []);
  const places: (Place | null)[] = own.map(() => null);
  for (let n = 0; n < own.length; n++) {
    // an everyday word is never the start of a place unless it is capitalized: «как дела» is not Delhi
    const starts = ru.COMMON.has(typed[n]) && !capital[n] ? [] : (PLACE_START.get(own[n]) ?? []);
    for (const { each, capital: needsCapital, place } of starts) {
      const size = each.length;
      if (n + size <= own.length && each.every((stems, k) => stems.has(own[n + k])) && (!needsCapital || capital[n])) {
        for (let k = n; k < n + size; k++) {
          for (const one of place.stems) alts[k].add(one);
          places[k] = place;
        }
        n += size - 1;
        break;
      }
    }
  }
  own.forEach((word, n) => {
    if (places[n]) return;
    const said = typed[n];
    const full = FULL_NAMES.get(word);
    if (full && (capital[n] || !full.capital)) {
      fulls[n] = [...full.names];
      for (const name of full.names) {
        for (const part of nameWords(ru.fold(name))) {
          alts[n].add(stem(part));
          if (ru.isCyrillic(part)) alts[n].add(otherAlphabet(part));
        }
      }
    }
    const short = SHORT_NAMES.get(word);
    if (short && (capital[n] || !short.capital)) for (const name of short.names) alts[n].add(stem(name));
    if (capital[n]) alts[n].add(otherAlphabet(said));
    for (const english of ru.meanings(said)) alts[n].add(stem(english)); // «познакомилась» also finds "Met"
    const family = ru.FAMILY_RU.get(said); // "mom" also finds «Мама» of my contacts, as «мама» finds "Mom"
    if (family) alts[n].add(stem(family[0]));
  });
  return { alts, fulls, places };
}

/** Which word of a person's name an everyday word or a place of the question is, or -1 (ask.py: word_of_name). An
 * English word has to be written the same, not only share a stem: "time" is not Tim. */
function wordOfName(name: string, typed: string, reading: Reading, n: number): number {
  if (reading.places[n] || ru.isCyrillic(typed)) return words(called(name)).findIndex((word) => reading.alts[n].has(word));
  return nameWords(called(name)).findIndex((word) => (ONE_WORD.get(word) ?? word) === typed);
}

/**
 * The people each of a question's own words names, and what it also stands for then (ask.py: people_in): their name's
 * word (stem), and that word in the other alphabet. A word names a person by a word of their name ("Leo"), through a
 * short name ("Аня" names "Anna Berg" through "Анна"), or as the same name in the other alphabet ("Лео" names "Leo
 * Hart"; words.ts sameName). An everyday word in small letters names somebody only when it is their first name ("hope"
 * for Hope Miller), when the whole name is in the question ("new world") or when another of its words names them too
 * ("anna school"): "whose birthday is next" is not about Birthday Cakes by Kim. So does a place that isn't the first word
 * of the name ("Berlin" is not Kate Berlin), and "in Florence" is never Florence herself.
 */
function peopleIn(reading: Reading, ready: Prepared): { names: Set<string>[]; alts: Set<string>[] } {
  ready.named ??= new WeakMap();
  let its = ready.named.get(reading);
  if (!its) ready.named.set(reading, (its = peopleNow(reading, ready)));
  return its;
}
/** The places among the words of the people's names (personKeys) of those that are this name in the other alphabet: looked for once for a word. */
function inOther(word: string, keys: NameWord[], ready: Prepared): number[] {
  ready.others ??= new Map();
  let at = ready.others.get(word);
  if (!at) {
    at = [];
    const [cyrillic, its] = [ru.isCyrillic(word), ru.nameKeys(word)];
    for (let n = 0; n < keys.length; n++) if (keys[n].cyrillic !== cyrillic && ru.keysMatch(its, keys[n].keys)) at.push(n);
    if (ready.others.size > 2000) ready.others.clear();
    ready.others.set(word, at);
  }
  return at;
}
function peopleNow(reading: Reading, ready: Prepared): { names: Set<string>[]; alts: Set<string>[] } {
  const people = ready.people;
  if (!ready.keys) ready.keys = personKeys(people);
  const keys = ready.keys;
  const names: Set<string>[] = [];
  const alts: Set<string>[] = [];
  const alone: Set<string>[] = [];
  const maybe: Set<string>[] = [];
  const asked = new Set(reading.alts.flatMap((each) => [...each]));
  const whole = (name: string) => words(called(name)).every((word) => asked.has(word));
  reading.typed.forEach((typed, n) => {
    const place = !!reading.places[n];
    const everyday = !place && !reading.inside.has(typed) && !ru.SOMEONE.has(typed) && (ru.COMMON.has(typed) || ru.ORDINARY.has(typed));
    alone.push(new Set());
    maybe.push(new Set());
    for (const alt of reading.alts[n]) {
      for (const name of people.get(alt) ?? []) {
        const at = everyday || place ? wordOfName(name, typed, reading, n) : 0;
        const onlyWith = (place && reading.afterIn.has(n)) || (everyday && name.includes('@'));
        if (at === 0 && !onlyWith && (!everyday || ru.FIRST_NAMES.has(typed))) alone[n].add(name);
        else if (at >= 0) (!onlyWith && whole(name) ? alone : maybe)[n].add(name);
      }
    }
  });
  reading.own.forEach((word, n) => {
    const typed = reading.typed[n];
    const more = new Set(reading.alts[n]);
    const found = new Set(alone[n]);
    for (const name of maybe[n]) if (alone.some((each, m) => reading.own[m] !== word && each.has(name))) found.add(name);
    if (found.size) more.add(otherAlphabet(typed));
    if (keys.length && !reading.places[n]) {
      // an everyday word in small letters is no name in the other alphabet: «где я рос» is not about Ross
      const everyday = ru.SMALL.has(typed) || (!reading.upper.has(typed) && (ru.COMMON.has(typed) || ru.ORDINARY.has(typed) || ru.looksLikePast(typed)));
      const asked = [...(everyday ? [] : [typed]), ...reading.fulls[n]].map((word) => inOther(word, keys, ready));
      for (const at of asked.length === 1 ? asked[0] : [...new Set(asked.flat())].sort((a, b) => a - b)) {
        found.add(keys[at].name);
        more.add(keys[at].stem);
      }
    }
    names.push(found);
    alts.push(more);
  });
  return { names: whoIsNamed(names, ready.messages, reading.typed), alts };
}

/** What an apostrophe leaves of a short form is no word (ask.py: NOT_WORDS): "Why don't I" is not about Don. */
const NOT_WORDS = /(?<![\p{L}\p{N}_])\p{L}*n['’]t(?![\p{L}\p{N}_])|['’](?:ll|ve|re|d|m|s)(?![\p{L}\p{N}_])/gu;
const AFTER_IN = /(?<![\p{L}\p{N}_])(?:in|near|around|в|во)\s+$/u;

/** How the search reads a question (ask.py: read): the times it names, the kinds of record its everyday words point
 * to, and its own words, as the records' words are stemmed (`own`) and as typed (`typed`, casefolded, short forms
 * written out). A word that only selects or counts ("last", "most") is its own word only inside quotation marks.
 * `side` is "sad" or "happy" when its feeling words lean one way, and `feelings` are those words. `alts`, `fulls` and
 * `places` say what each own word also stands for in the other language or alphabet (across). */
type Reading = {
  years: Set<string>;
  months: Set<number>;
  spans: [string, string][];
  kinds: Set<string>;
  rest: string;
  own: string[];
  typed: string[];
  side: string | null;
  feelings: Set<string>;
  /** what each own word also stands for (across) */
  alts: Set<string>[];
  /** each own word's full names, when it is a short one */
  fulls: string[][];
  /** the place each own word is part of */
  places: (Place | null)[];
  /** its words with a capital letter, casefolded */
  upper: Set<string>;
  /** the same, without a word that only starts a sentence */
  inside: Set<string>;
  /** which of its own words stand right after "in" */
  afterIn: Set<number>;
};

function read(question: string, today?: string): Reading {
  // every step of an answer reads the question again, and it reads the same for as long as it is the same day
  if (!today) return readNow(question, today);
  const key = `${today} ${question}`;
  let its = READ.get(key);
  if (!its) { if (READ.size > 60) READ.clear(); READ.set(key, (its = readNow(question, today))); }
  return its;
}
const READ = new Map<string, Reading>();
function readNow(question: string, today?: string): Reading {
  const { years, months, spans } = datesIn(question, today);
  const { kinds, rest } = hints(everydayDates(inFull(casefold(question)), today).rest);
  const quoted = [...rest.matchAll(QUOTED)].map((m) => (m[1] ?? '') + (m[2] ?? '') + (m[3] ?? '')).join(' ');
  const named = capitals(question);
  const own: string[] = [];
  const typed: string[] = [];
  const feelings = new Set<string>();
  const afterIn = new Set<number>();
  const left = rest.replace(QUOTED, ' ').replace(NOT_WORDS, ' ');
  for (const match of left.matchAll(WORD)) {
    const found = match[0];
    let word = casefold(found);
    if (/^\p{Nd}+$/u.test(word) || (STOP.has(word) && !(named.has(word) && FULL_NAMES.has(stem(word))))) continue; // "Will" may be a name
    word = ONE_WORD.get(word) ?? word;
    const stemmed = stem(word);
    if (SAD.has(stemmed) || HAPPY.has(stemmed)) feelings.add(stemmed);
    if (!MONTH_WORDS.has(stemmed) && !isHint(stemmed) && !SELECTORS.has(stemmed) && [...stemmed].length > 1) {
      if (AFTER_IN.test(left.slice(0, match.index))) afterIn.add(own.length);
      own.push(stemmed);
      typed.push(word);
    }
  }
  for (const found of quoted.match(WORD) ?? []) {
    let word = casefold(found);
    if (STOP.has(word) || /^\p{Nd}+$/u.test(word)) continue;
    word = ONE_WORD.get(word) ?? word;
    if (!MONTH_WORDS.has(stem(word)) && !isHint(stem(word))) {
      own.push(stem(word));
      typed.push(word);
    }
  }
  const upper = new Set((question.match(WORD) ?? []).filter((word) => /^\p{Lu}/u.test(word)).map(casefold)); // a name may start the question
  const { alts, fulls, places } = across(own, typed, typed.map((word) => upper.has(word)));
  const sad = [...feelings].some((word) => SAD.has(word));
  const happy = [...feelings].some((word) => HAPPY.has(word));
  const side = sad && !happy ? 'sad' : happy && !sad ? 'happy' : null;
  return { years, months, spans, kinds, rest, own, typed, side, feelings, alts, fulls, places, upper, inside: named, afterIn };
}

/** Words a question uses for what it asks, which a typo can't be (ask.py: NEVER_CORRECTED): corrected, "grandma" would
 * become "grandpa" when only Grandpa is in the records, and "countries" whatever is one letter away. */
const NEVER_CORRECTED = new Set(
  `country countries year years month months week weeks day days times often people person birthday favorite photo photos
picture pictures message messages text texts conversation chat chats post posts note notes book books trip trips journey
journeys event events appointment appointments calendar busiest hardest christmas easter halloween thanksgiving mom dad
grandpa grandma boyfriend girlfriend worse better страна страны стран месяц месяца месяцев неделя день дни раз часто люди
человек рождения рождение фото сообщения чат пост поста постов заметка книга поездка событие календарь мама папа бабушка дедушка
хуже лучше`
    .split(/\s+/)
    .map(stem),
);

/** Whether two different words, as letters, are one letter apart: one inserted, left out, changed, or two neighbors
 * swapped (ask.py: one_edit). */
export function oneEdit(typed: string[], known: string[]): boolean {
  if (Math.abs(typed.length - known.length) > 1) return false;
  if (typed.length === known.length) {
    const differ: number[] = [];
    for (let n = 0; n < typed.length; n++) if (typed[n] !== known[n]) differ.push(n);
    return (
      differ.length === 1 ||
      (differ.length === 2 && differ[1] === differ[0] + 1 && typed[differ[0]] === known[differ[1]] && typed[differ[1]] === known[differ[0]])
    );
  }
  const [short, long] = typed.length < known.length ? [typed, known] : [known, typed];
  let n = 0;
  while (n < short.length && short[n] === long[n]) n++;
  return short.slice(n).join('') === long.slice(n + 1).join('');
}

/** Whether two words, as letters, differ only by two neighboring letters in the other order (ask.py: swapped). */
function swapped(typed: string[], known: string[]): boolean {
  if (typed.length !== known.length || !oneEdit(typed, known)) return false;
  let differ = 0;
  for (let n = 0; n < typed.length; n++) if (typed[n] !== known[n]) differ++;
  return differ === 2;
}

/** The word as typed with the one change that makes its base form `target` (ask.py: spelled): "lisbn" → "lisbon", "mvoe"
 * → "move". The base form itself when no such change is found. */
function spelled(typed: string, target: string): string {
  const t = [...typed];
  const letters = [...new Set([...target, ...typed])].sort();
  const edits: string[] = [];
  for (let n = 0; n < t.length; n++) edits.push([...t.slice(0, n), ...t.slice(n + 1)].join(''));
  for (let n = 0; n < t.length - 1; n++) edits.push([...t.slice(0, n), t[n + 1], t[n], ...t.slice(n + 2)].join(''));
  for (let n = 0; n < t.length; n++) for (const letter of letters) edits.push([...t.slice(0, n), letter, ...t.slice(n + 1)].join(''));
  for (let n = 0; n <= t.length; n++) for (const letter of letters) edits.push([...t.slice(0, n), letter, ...t.slice(n)].join(''));
  return edits.find((edit) => stem(ONE_WORD.get(edit) ?? edit) === target) ?? target;
}

/** Whether a question finds anything at all (ask.py: finds): a word of it in some record (or naming someone), or a kind
 * of record its everyday words point to. */
function finds(found: Entry[], question: string, today?: string): boolean {
  const reading = read(question, today);
  const { rest, chats } = parts(found);
  const known = [prepare(rest), prepare(chats)];
  const { alts } = peopleIn(reading, known[0]);
  return reading.kinds.size > 0 || known.some((ready) => alts.some((look) => [...look].some((alt) => ready.inHowMany.has(alt))));
}

/**
 * A Russian question typed in Latin letters ("skolko soobshenii ot dedushki"), read back in Cyrillic (ask.py:
 * transliterated): only when at least half its words are Russian words of everyday questions (words.ts fromLatin) and
 * no English ones, the question as typed finds nothing, and in Cyrillic it finds something. Null otherwise, so a
 * question that already finds something is never changed.
 */
function transliterated(found: Entry[], question: string, today?: string): { question: string; meant: [string, string][] } | null {
  const typed = question.match(WORD) ?? [];
  if (!typed.length) return null;
  const hits = typed.filter((word) => ru.fromLatin(casefold(word)) && !STOP.has(casefold(word)) && !ru.COMMON.has(casefold(word)));
  if (hits.length * 2 < typed.length || finds(found, question, today)) return null;
  const meant: [string, string][] = [];
  for (const word of new Set(typed.map(casefold))) {
    const used = ru.fromLatin(word) ?? ru.cyrillic(word);
    if (used !== word) meant.push([word, used]);
  }
  let russian = question;
  for (const [word, used] of meant) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    russian = russian.replace(new RegExp(`(?<!${W})${escaped}(?!${W})`, 'giu'), () => used);
  }
  return finds(found, russian, today) ? { question: russian, meant } : null;
}

/** The kinds of record whose words are names, places and titles (ask.py: NAMED_IN). */
const NAMED_IN = new Set(['person', 'trip', 'home', 'photos', 'location history', 'book read', 'watched', 'music', 'LinkedIn']);
/** The words around the names in those records ("Trip to", "Listened most to"), which name nothing (ask.py: AROUND). */
const AROUND = new Set('trip days photos photo taken home visited listened watched messages message started left'.split(' ').map(stem));

/** The words a typo may be read as (ask.py: by_length): the names of people, the places and the titles in the records.
 * Any other word would change what was asked: "cheered" is not "cheese". */
function byLength(ready: Prepared, found: Entry[]): Map<number, string[][]> {
  if (!ready.byLength) {
    ready.byLength = new Map();
    const names = new Set<string>();
    for (const entry of found) {
      if (!NAMED_IN.has(entry.kind)) continue;
      for (const word of words(entry.kind === 'person' ? entry.text.split(': first message')[0] : entry.text)) if (!AROUND.has(word) && !MONTH_WORDS.has(word)) names.add(word);
    }
    for (const word of names) {
      const letters = [...word];
      const same = ready.byLength.get(letters.length);
      if (same) same.push(letters);
      else ready.byLength.set(letters.length, [letters]);
    }
  }
  return ready.byLength;
}

/** What a typo may be read as besides the words of the records, by length in letters (ask.py: _typo_targets): every
 * form of every name in the place table, with the place it names ("лиссабон" for "лисабоне", "japan" for "japn"), and
 * the longer stop words, which the search then leaves out ("кагда" is "когда"). A place's value is its English name, a
 * stop word's is "". */
const TYPO_TARGETS = (() => {
  const out = new Map<number, Map<string, string>>();
  const put = (word: string, value: string, keep: boolean) => {
    const size = [...word].length;
    if (!out.has(size)) out.set(size, new Map());
    const same = out.get(size) as Map<string, string>;
    if (!keep || !same.has(word)) same.set(word, value);
  };
  for (const ways of PLACE_START.values()) {
    for (const { place } of ways) for (const word of place.stems) if ([...word].length >= 4) put(word, place.english, false); // "jan" of "Jan Mayen" is no place
  }
  for (const word of STOP) if ([...word].length >= 4) put(stem(word), '', true);
  return out;
})();

/** The words a question starts with: a typo in one is read as it (ask.py: ASKING). */
const ASKING = new Set('when where which what whose когда почему зачем сколько откуда'.split(' ').map(stem));

/**
 * The question with its typos corrected, and what was corrected, as [typed, used] (ask.py: corrected). A word that is no
 * word (in no record, not an everyday word, words.ts COMMON and ORDINARY) is read as the one name, place or title of my
 * life one letter away from it, or a place of the place table, or a question word ("кагда"): a word of five letters or
 * more (in its base form) by any one change, a word of four by any one change into a place ("japn"). Two swapped letters
 * ("mvoe"), or one wrong letter inside a word of eight or more («велосипид»), are read as any word of the records. Several
 * forms of one place are one word. A word that is in some record, an everyday word ("doing" is never "going"), or one a
 * question uses for what it asks (NEVER_CORRECTED), is never changed.
 */
export function corrected(found: Entry[], question: string, today?: string): { question: string; meant: [string, string][] } {
  // one question is corrected by every step of its answer, and a long message is asked in several wordings: the last few are kept
  const key = `${today ?? ''} ${question}`;
  let known = CORRECTED.get(found);
  if (!known || known.size > 40) CORRECTED.set(found, (known = new Map()));
  let out = known.get(key);
  if (!out) known.set(key, (out = correct(found, question, today)));
  return out;
}
/** The word stands where somebody's name does: "Marta's birthday", "when did I meet Marta", «день рождения Марты». A name nobody here
 * has is then a name I haven't written yet, not Malta misspelled. */
function standsForSomeone(question: string, typed: string): boolean {
  const word = typed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(
    `(?<!${W})(?:meet|met|marry|married|date|dated|dating|know|call|called|hug|hugged|kiss|kissed|invite|invited|with|who(?:['’]?s| is| was)|(?:write|wrote|writing|written|talk|talked|talking|speak|spoke|spoken|said|say) (?:to|with)`
    + `|встретила?|познакомил\\p{L}*(?: со?)?|знаком\\p{L}* со?|зна[юел]\\p{L}*|писал\\p{L}*|(?:по)?звонил\\p{L}*|кто(?: так(?:ая|ой))?|д(?:ень|ня) рождения(?: у)?|др(?: у)?|со?|у) ${word}(?!${W})`
    + `|(?<!${W})${word}(?:['’]s(?!${W})|s? (?:birthday|bday)| (?:день рождения|др)(?!${W}))`, 'iu').test(question);
}
const CORRECTED = new WeakMap<Entry[], Map<string, { question: string; meant: [string, string][] }>>();

function correct(found: Entry[], question: string, today?: string): { question: string; meant: [string, string][] } {
  if (!ru.isCyrillic(question)) {
    const russian = transliterated(found, question, today);
    if (russian) {
      // a Russian question typed in Latin letters, read in Cyrillic, then its typos as any other
      const again = corrected(found, russian.question, today);
      return { question: again.question, meant: [...russian.meant, ...again.meant] };
    }
  }
  const { rest, chats } = parts(found);
  const known = [prepare(rest), prepare(chats)];
  const reading = read(question, today);
  const { alts } = peopleIn(reading, known[0]);
  const meant: [string, string][] = [];
  reading.own.forEach((word, i) => {
    const typed = reading.typed[i];
    if (
      NEVER_CORRECTED.has(word) || ru.isReal(typed) || TYPO_TARGETS.get([...word].length)?.get(word) || ru.looksLikePast(typed) ||
      known.some((ready) => [...alts[i]].some((alt) => ready.inHowMany.has(alt))) || meant.some(([seen]) => seen === typed)
    ) {
      return;
    }
    const slips = oneAway(found, word, typed);
    if (!slips) return;
    const { near, extra } = slips;
    const placeOf = (other: string) => TYPO_TARGETS.get([...other].length)?.get(other);
    const someone = [...near, ...extra].some(placeOf) && standsForSomeone(question, typed);
    const all = new Set([...near, ...extra].filter((other) => !(someone && placeOf(other))));
    const meaning = new Set([...all].map((other) => TYPO_TARGETS.get([...other].length)?.get(other) || other)); // the forms of a place are one
    if (meaning.size === 1) {
      const target = [...all].sort((a, b) => Number(!near.has(a)) - Number(!near.has(b)) || [...a].length - [...b].length || (a < b ? -1 : a > b ? 1 : 0))[0];
      meant.push([typed, spelled(typed, target)]);
    }
  });
  for (const [typed, used] of meant) {
    const escaped = typed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    question = question.replace(new RegExp(`(?<!${W})${escaped}(?!${W})`, 'giu'), () => used);
  }
  return { question, meant };
}

/** The words a word may be with one letter slipped: `near` of the records', `extra` of the places and stop words. Null for a word too short to say.
 * The words of a question are the same ones in each of its wordings, and each is held against every word of a life: once. */
type OneAway = { near: Set<string>; extra: Set<string> };
const ONE_AWAY = new WeakMap<Entry[], Map<string, OneAway | null>>();
function oneAway(found: Entry[], word: string, typed: string): OneAway | null {
  let known = ONE_AWAY.get(found);
  if (!known || known.size > 300) ONE_AWAY.set(found, (known = new Map()));
  const key = `${word} ${typed}`;
  let its = known.get(key);
  if (its === undefined) known.set(key, (its = lettersAway(found, word, typed)));
  return its;
}
function lettersAway(found: Entry[], word: string, typed: string): OneAway | null {
  const { rest, chats } = parts(found);
  const known = [prepare(rest), prepare(chats)];
  const letters = [...word];
  const sizes = [letters.length - 1, letters.length, letters.length + 1];
  const near = new Set<string>();
  const extra = new Set<string>();
  if (letters.length >= 5 || ([...typed].length >= 5 && ru.isCyrillic(typed))) {
    // a Russian stem is shorter than the word; a short Russian word is only read as a place or a stop word: with no
    // dictionary, "скоро" would become "скопо"
    if (!ru.isCyrillic(typed) || [...typed].length >= 7) {
      for (const size of sizes) for (const other of byLength(known[0], rest).get(size) ?? []) if (oneEdit(letters, other)) near.add(other.join(''));
    }
    if (!near.size) {
      for (const ready of known) {
        for (const other of ready.inHowMany.keys()) {
          if (Math.abs(other.length - word.length) > 1) continue;
          const to = [...other];
          if (swapped(letters, to) || (letters.length >= 8 && to[to.length - 1] === letters[letters.length - 1] && oneEdit(letters, to))) near.add(other);
        }
      }
    }
    for (const size of sizes) {
      for (const [other, place] of TYPO_TARGETS.get(size) ?? []) if ((place || ASKING.has(other) || swapped(letters, [...other])) && oneEdit(letters, [...other])) extra.add(other);
    }
  } else if ([...typed].length >= 4) {
    for (const ready of known) for (const other of ready.inHowMany.keys()) if (other.length === word.length && swapped(letters, [...other])) near.add(other);
    for (const size of sizes) {
      for (const [other, place] of TYPO_TARGETS.get(size) ?? []) if (place && other[0] === word[0] && oneEdit(letters, [...other])) extra.add(other); // "rain" is not Main
    }
  } else return null;
  return { near, extra };
}

/**
 * The records that match the question, best first (ask.py: ranked): by its words, by the kinds of record its everyday
 * words point to (HINTS), and by any time it names, as a year, a month or in everyday words ("last summer", as of
 * `today`). Chat lines (`chat`) are many and short, so they match by words only, and only with enough of the question's
 * words.
 *
 * How a kind hint counts. A record of a hinted kind with the question's own words counts HINT_LIFT times as much, so
 * "photos from Kraków" puts the photos taken there before a post that names the town. One with none of them still
 * counts HINT_ALONE, so "where did I go on vacation" finds trips whose text has neither word. But a hint never beats the
 * question's own words: records found by the hint alone rank under every record that has some of them, the latest
 * first. When no record has any, they still answer "am I sleeping worse than I used to?" ("worse" and "used" are in no
 * record, "sleeping" points to the sleep records), unless the question names something of its own that no record has, a
 * name or a phrase in quotation marks (specific): "Did I ever go to Mars?" finds nothing at all.
 *
 * Feeling words that lean one way ("sad", "happy") rank the mood records by their average: for "sad" the lowest months
 * first; and a diary line counts as hinted only when it has one of the question's
 * feeling words, so "when was I sad" isn't answered by the earliest diary line.
 *
 * A question that names a person ("how did I end up being friends with Anna?") is about them: their record of the kind
 * "person" comes first, after only the records that have more of the question's words than the name ("Met Leo" for
 * "When did I meet Leo?"); then everything else that names them, my own notes and posts before the rest; then the
 * records that don't name them; and the monthly counts of messages last, since a name is in dozens of those. When the
 * question names a time too, those monthly lines are what it asks for, and the ranking stays as it is. In any question
 * with a time, the month's messages line comes before a person's record on equal footing: the person's record is about
 * the whole friendship, and its day is only the first message.
 *
 * My own words (MINE) come before the monthly digests (DIGESTS) that have the question's words too, in a question with
 * no time: "Adopted Pixel the cat" before a month of searches about cats.
 *
 * A record whose whole text is one of the question's words (a note that reads just "Japan") tells nothing the question
 * didn't, so it counts ECHO times as much, and a record with more to say (the trip to Japan) comes first. Short records
 * otherwise win, as they should: "Left Studio Kran" is the answer to "When did I leave Studio Kran?".
 */
function ranked(found: Entry[], question: string, chat = false, today?: string, matched?: Matched): Scored[] {
  const reading = read(question, today);
  const { years, months, spans: named, own } = reading;
  const kinds = chat ? new Set<string>() : reading.kinds;
  const side = chat ? null : reading.side;
  const ready = prepare(found);
  const { lengths, counts: allCounts, inHowMany, average } = ready;
  const { names: namesOf, alts } = matched ?? (chat ? { names: own.map(() => new Set<string>()), alts: reading.alts } : peopleIn(reading, ready));
  // only the stems some record has: a place stands for dozens of forms, and each is looked up in every record
  const looks = alts.map((alt, n) => {
    const kept = [...alt].filter((word) => inHowMany.get(word));
    return kept.length ? kept : [own[n]];
  });
  const first: number[] = []; // each word's first place: a word asked twice counts once
  own.forEach((word, n) => {
    if (own.indexOf(word) === n) first.push(n);
  });
  const rarity = looks.map((look) => {
    let seen = 0;
    for (const word of look) seen += inHowMany.get(word) ?? 0;
    seen = Math.min(found.length, seen);
    return Math.log(1 + (found.length - seen + 0.5) / (seen + 0.5));
  });
  let whole = 0;
  for (const n of first) whole += rarity[n];
  const asked = new Set(looks.flat());
  const dated = years.size > 0 || months.size > 0 || named.length > 0;
  const spans = named.map(([start, last]) => [monthNumber(start), monthNumber(last)] as [number, number]);
  const nearTo = [...spans, ...[...years].map((year) => [Number(year) * 12, Number(year) * 12 + 11] as [number, number])]; // the times a record can be near to
  const namedWords = new Set<number>(dated || chat ? [] : own.map((_, n) => n).filter((n) => namesOf[n].size));
  const theirNames = new Set<string>();
  for (const n of namedWords) for (const name of namesOf[n]) theirNames.add(name);
  const nameWords = new Set(own.map((_, n) => n).filter((n) => [...namesOf[n]].some((name) => theirNames.has(name))));
  const afterMessages = KINDS.indexOf('messages') + 0.5; // where a person's record goes in a question with a time
  const short = months.size > 0 || (spans.length > 0 && spans.every(([first, last]) => last - first < 11)); // a season or a month, not a year
  const scored: Item[] = [];
  const alone: Item[] = [];
  // what each record has of the question's words, by the index: of forty words a record has two or three, and it isn't asked for the others
  const sums = new Float64Array(found.length);
  const shares = new Float64Array(chat ? found.length : 0);
  const [HAS_NAME, HAS_MORE] = [1, 2]; // whether it has a word that names somebody, and one that doesn't
  const has = new Uint8Array(namedWords.size ? found.length : 0);
  looks.forEach((look, k) => {
    const counted = chat && own.indexOf(own[k]) === k;
    const weighed = (i: number, n: number) => {
      sums[i] += (rarity[k] * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * lengths[i]) / average));
      if (counted) shares[i] += rarity[k];
      if (namedWords.size) has[i] |= nameWords.has(k) ? HAS_NAME : HAS_MORE;
    };
    if (look.length === 1) {
      ready.where.get(look[0])?.forEach((i) => weighed(i, allCounts[i].get(look[0]) as number));
      return;
    }
    const times = new Map<number, number>();
    for (const word of look) ready.where.get(word)?.forEach((i) => times.set(i, (times.get(i) ?? 0) + (allCounts[i].get(word) as number)));
    times.forEach((n, i) => weighed(i, n));
  });
  // a record with none of the words counts only for its kind or its date
  const any = !chat && (dated || kinds.size > 0);
  const weigh = (entry: Entry, i: number) => {
    const counts = allCounts[i];
    let score = sums[i];
    const hasWords = score > 0;
    if (hasWords) {
      if (!kindSize.has(entry.kind)) kindSize.set(entry.kind, words(entry.kind).length);
      if (lengths[i] <= (kindSize.get(entry.kind) as number) + 1) {
        // short enough to be one word
        const said = words(entry.text);
        if (said.length === 1 && asked.has(said[0])) score *= ECHO;
      }
    }
    let hinted = kinds.has(entry.kind);
    let lean = 1.0;
    if (hinted && side && entry.kind === 'mood') {
      // a feeling with a side: the months on that side first
      const average = moodsOf(entry)?.average ?? null;
      lean = average === null ? 0.5 : 0.5 + 0.625 * Math.min(4, Math.max(0, side === 'sad' ? 5 - average : average - 1));
    } else if (hinted && side && entry.kind === 'diary') {
      // and only the diary lines that say such a feeling
      hinted = [...reading.feelings].some((word) => counts.get(word));
      lean = 3.0;
    }
    if (hinted) score = hasWords ? score * HINT_LIFT : HINT_ALONE * lean;
    let onDate = false;
    let far = 0.2;
    if (dated) {
      onDate = lineOnTime(entry, years, months, spans);
      if (nearTo.length && !onDate) {
        // the further from the time asked, the lower
        const [first, last] = monthsOf(entry.day);
        let gap = Infinity;
        for (const [start, end] of nearTo) gap = Math.min(gap, Math.max(0, start - last, first - end));
        far = 0.2 / (1 + gap / 12);
      }
    }
    if (score > 0) score = score * (!dated || onDate ? 1.0 : far) + (onDate ? 5.0 : 0.0); // a matching date lifts them, a wrong date sinks them
    else if (onDate) score = short && entry.kind === 'trip' ? 1.5 : 1.0; // only the date matches: in a season or a month a trip first, then my own notes
    if (score <= 0) return;
    const kind = dated && entry.kind === 'person' ? afterMessages : kindIndex(entry.kind);
    const item: Item = { score, kind, day: entry.day, n: scored.length + alone.length, entry, words: hasWords };
    if (hinted && !hasWords && own.length) {
      item.score = score * (1 + monthsOf(entry.day)[1] * 1e-9); // among equals, the latest first
      alone.push(item);
      return;
    }
    if (namedWords.size && hasWords) {
      const names = (has[i] & HAS_NAME) > 0;
      const more = (has[i] & HAS_MORE) > 0;
      const theirs = entry.kind === 'person' && theirNames.has(entry.text.split(': first message')[0]);
      item.place =
        names && more && entry.kind !== 'person' && entry.kind !== 'messages' ? 0
        : theirs ? 1
        : names && OWN.includes(entry.kind) ? 2
        : names && entry.kind !== 'messages' ? 3
        : entry.kind === 'messages' ? 5
        : 4;
    }
    scored.push(item);
  };
  const least = CHAT_CLOSE * whole;
  for (let i = 0; i < found.length; i++) if (sums[i] > 0 ? !chat || shares[i] >= least : any && (dated || kinds.has(found[i].kind))) weigh(found[i], i);
  if (namedWords.size) {
    // the person first, then what names them, then the rest, and the monthly counts of messages last
    const groups = [0, 1, 2, 3, 4, 5].map((place) => scored.filter((item) => item.place === place));
    for (let place = 1; place < 6; place++) putUnder(groups[place], groups.slice(0, place).flat());
  } else if (!dated && !chat) {
    // my own words before the monthly digests that have the same words
    putUnder(
      scored.filter((item) => item.words && DIGESTS.includes(item.entry.kind)),
      scored.filter((item) => item.words && MINE.includes(item.entry.kind)),
    );
  }
  if (alone.length) {
    const { names, phrases } = specific(question);
    const unknown =
      own.some((word, n) => names.includes(word) && !looks[n].some((alt) => inHowMany.get(alt))) ||
      phrases.some((phrase) => !found.some((entry) => ru.fold(entry.text).includes(phrase)));
    if (!unknown) {
      // found by the hint alone: under every record with the question's own words
      putUnder(alone, scored);
      scored.push(...alone);
    }
  }
  return scored.map(({ score, kind, day, n, entry }) => ({ score: -score, kind, day, n, entry })).sort(order);
}

/** A question for the newest records ("what is the latest thing you know about me", "what's the newest"; ask.py:
 * NEWEST): it is answered with the latest records, when it asks for nothing more particular than a thing, something I
 * know or what happened. */
const NEWEST = new RegExp(`${B}(?:latest|newest|most\\s+recent)${E}|(?<!${W})(?:последн${W}*|нове${W}*|самое\\s+новое)(?!${W})`, 'u');
const VAGUE = new Set(
  `thing things stuff know knew record records data entry entries happen happened about news вещь знаешь знаете знаю знает обо
мне запись записи данные новост`
    .split(/\s+/)
    .map(stem),
);

/** Whether a question only asks for the newest records (ask.py: newest). */
function newest(question: string, reading: Reading): boolean {
  return NEWEST.test(casefold(question)) && !reading.kinds.size && !reading.years.size && !reading.months.size && !reading.spans.length &&
    reading.own.every((word) => VAGUE.has(word));
}

/** A yes-or-no question about ever (ask.py: EVER): "did I ever go to Brazil?" is answered "nothing" when Brazil is in no
 * record, in any case, though "go" alone points to every trip. */
const EVER = new RegExp(
  `${B}(?:did|have|has|was|were)\\s+i\\s+ever${E}|${B}have\\s+i\\s+(?:ever\\s+)?been${E}|(?<!${W})был[аи]?\\s+ли\\s+я\\s+когда-?нибудь(?!${W})`,
  'iu',
);

/**
 * For a question that asks for nothing in particular ("what happened?", "what have I been up to recently?", "what did I
 * do last Christmas?" when nothing is from then): the records nearest the time it names, or the latest when it names
 * none, from the year nearest that time (ask.py: latest): the nearest first, the newest of those first, and in each
 * month the person's own words (MINE) first. Chat lines are other people's words and aren't shown.
 */
const TIMELESS = new Set(['my answer', 'my words']);

function latest(found: Entry[], question: string, limit = 30, today?: string, hide: ((entry: Entry) => boolean) | null = null): Entry[] {
  // phone-only: what I didn't ask for from a time in care is not offered as the latest (careHidden), and my answers to
  // the app's questions and who people are to me are not things that happened on the day I typed them (mywords.ts)
  let records = found.filter((entry) => entry.kind !== 'chat' && !TIMELESS.has(entry.kind) && !hide?.(entry));
  const { years, spans } = datesIn(question, today);
  let nearTo: [number, number][] = [
    ...spans.map(([first, last]) => [monthNumber(first), monthNumber(last)] as [number, number]),
    ...[...years].map((year) => [Number(year) * 12, Number(year) * 12 + 11] as [number, number]),
  ];
  // the latest things I have are from today or before: a line dated after today is a plan
  const day = (today ?? todayHere()).slice(0, 10);
  if (!nearTo.length) records = records.filter((entry) => !afterToday(entry.day, day));
  if (!records.length) return [];
  if (!nearTo.length) {
    let end = -Infinity;
    for (const entry of records) end = Math.max(end, monthsOf(entry.day)[1]);
    nearTo = [[end, end]];
  }
  const gaps = records.map((entry) => {
    const [first, last] = monthsOf(entry.day);
    let gap = Infinity;
    for (const [start, end] of nearTo) gap = Math.min(gap, Math.max(0, start - last, first - end));
    return gap;
  });
  const nearest = Math.min(...gaps);
  const chosen = records
    .map((entry, n) => ({ entry, n, gap: gaps[n], mine: MINE.includes(entry.kind) ? 0 : 1, month: monthsOf(entry.day)[1] }))
    .filter((item) => item.gap <= nearest + 11);
  chosen.sort((a, b) => a.gap - b.gap || b.month - a.month || a.mine - b.mine || kindIndex(a.entry.kind) - kindIndex(b.entry.kind) || a.n - b.n);
  return chosen.slice(0, limit).map((item) => item.entry);
}

/**
 * The records that best match the question, the closest first (ask.py: best). Chat lines are searched on their own and
 * take up to a third of the places, or more when little else matches; among the closest, a chat line has to match twice
 * as well as a note. The same exchange is shown once. Typos are corrected first (corrected). A question that asks for
 * nothing in particular, and finds nothing, gets the latest records instead (latest).
 */
export function rank(found: Entry[], given: string, limit = 30, today?: string, marks: Marks = NO_MARKS): Entry[] {
  const matching = matches(found, given, today);
  const { question, reading, rest, unknown } = matching;
  const hide = careHidden(marks, question, today);
  if (newest(question, reading)) return latest(rest, question, limit, today, hide);
  if (unknown) return [];
  const { main, side } = matching.lines();
  const share = Math.min(side.length, limit, Math.max(Math.floor(limit / CHAT_SHARE), limit - main.length));
  const chosen = [...main.slice(0, limit - share), ...side.slice(0, share).map((item) => ({ ...item, score: item.score * CHAT_WEIGHT }))];
  if (!chosen.length && !reading.own.length && !reading.kinds.size) return latest(rest, question, limit, today, hide);
  return chosen.sort(order).map((item) => item.entry);
}

type Matches = { question: string; reading: Reading; rest: Entry[]; unknown: boolean; lines: () => { main: Scored[]; side: Scored[] } };
const MATCHES = new WeakMap<Entry[], { given: string; today: string | undefined; out: Matches }>();

/** What matches a question, every line scored, kept for the last question asked: the closest five and the thirty by day
 * are two cuts of one list. */
function matches(found: Entry[], given: string, today?: string): Matches {
  const had = MATCHES.get(found);
  if (had && had.given === given && had.today === today) return had.out;
  const { question } = corrected(found, given, today);
  const { rest, chats } = parts(found);
  const reading = read(question, today);
  const matched = peopleIn(reading, prepare(rest));
  const isUnknown = (alts: Set<string>) => ![...alts].some((word) => prepare(rest).inHowMany.has(word) || prepare(chats).inHowMany.has(word));
  let scored: { main: Scored[]; side: Scored[] } | null = null;
  const lines = () => {
    if (scored) return scored;
    let main = ranked(rest, question, false, today, matched);
    // "What did I do today?" is not answered with what I said about myself a month ago
    if (rest.some(({ timeless }) => timeless) && timesIn(question, today).times.length) main = main.filter(({ entry }) => !entry.timeless);
    if (WHY.test(question)) main = around(rest, main, 1, 8, reading.kinds); // "why" is answered by what the person wrote around the time
    const side: Scored[] = [];
    const seen = new Set<string>();
    const noOne = { names: matched.names.map(() => new Set<string>()), alts: matched.alts }; // chat lines count the same words, but name no one
    for (const item of chats.length ? ranked(chats, question, true, today, noOne) : []) {
      const key = casefold(item.entry.text);
      if (seen.has(key)) continue;
      seen.add(key);
      side.push(item);
    }
    return (scored = { main, side });
  };
  const out = { question, reading, rest, unknown: EVER.test(question) && matched.alts.some(isUnknown), lines };
  MATCHES.set(found, { given, today, out });
  return out;
}

/** The records that best match the question, oldest first, as the computer lists them (ask.py: search). Everyday dates
 * ("last summer") are read as of `today`, "YYYY-MM-DD", the phone's date when left out. */
export function search(found: Entry[], question: string, limit = 30, today?: string, marks: Marks = NO_MARKS): Entry[] {
  return byDay(rank(found, question, limit, today, marks));
}

/**
 * One or two sentences that answer the question from the numbers the records hold, with the records behind them, or
 * null when the question isn't one of the shapes answers.ts knows or the numbers aren't there (ask.py: summary).
 */
export function summary(found: Entry[], given: string, today?: string, marks: Marks = NO_MARKS): Summary | null {
  const { question } = corrected(found, given, today);
  const { rest, chats } = parts(found);
  const reading = read(question, today);
  const { times, vague } = timesIn(question, today);
  const { names, alts } = peopleIn(reading, prepare(rest));
  // my marks (phone-only): someone I said has died and didn't ask about by name is left out of what suggests getting in
  // touch, and is spoken of in the past; someone I keep out of Today is answered and counted like anyone (the owner's
  // decision, Dec 21, 2026: the mark only means the app never brings them up by itself). With no marks the reading is
  // the computer's.
  const asked = new Set(names.flatMap((each) => [...each]));
  const people = marks.gone.size || marks.maybe?.size
    ? { out: [...marks.gone.keys(), ...(marks.maybe ?? [])].filter((name) => !asked.has(name)), leftOut: (name: string) => (marks.gone.has(name) || !!marks.maybe?.has(name)) && !asked.has(name), lost: (name: string) => marks.gone.has(name) || !!marks.maybe?.has(name), gone: (name: string) => goneSaid(marks, name) }
    : {};
  if (marks.gone.size || marks.quiet.size || marks.maybe?.size) Object.assign(people, { unasked: (name: string) => notUnasked(marks, name) && !asked.has(name) });
  const hidden = careHidden(marks, question, today);
  if (hidden) Object.assign(people, { hidden });
  if (marks.cut) Object.assign(people, { cut: marks.cut, missing: marks.missing });
  if (marks.died) Object.assign(people, { died: marks.died });
  if (marks.grim) Object.assign(people, { grim: marks.grim });
  const day = (today ?? todayHere()).slice(0, 10);
  const russian = inRussian(question);
  const own: string[] = [];
  const done = new Set<Place>();
  reading.typed.forEach((typed, n) => {
    const place = reading.places[n];
    if (russian && place) {
      // a place is said as the records write it: "лиссабоне" is "lisbon"
      if (!done.has(place)) {
        done.add(place);
        own.push(...(place.english.match(WORD) ?? []).map(casefold));
      }
    } else own.push(ru.fold(typed));
  });
  const asks = {
    text: ru.fold(squash(reading.rest)),
    own,
    kinds: [...reading.kinds].sort(),
    times,
    vague,
    people: [...new Set(names.flatMap((each) => [...each]))].sort(),
    named: [...new Set(reading.typed.filter((_, n) => names[n].size).map(ru.fold))].sort(),
    russian,
    gender: russian ? gender(question) : null,
    today: Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1,
    day,
    newest: newest(question, reading),
    asked: ru.fold(squash(inFull(casefold(question)))),
    anchor: anchor(rest, question, reading),
    top: ASKS_WHEN.test(casefold(question)) ? told(rank(found, question, 1, today)[0] ?? null, reading, names, alts) : null,
    chats,
    ...people,
  };
  const all = summarize(rest, asks);
  // phone-only: "What was my worst month?" skips the months I handle with care and says so (the owner's decision, Dec 25,
  // 2026), and so does every sentence that rests on my mood diary, unless the question names that time
  const cared = (entry: Entry) => entry.kind === 'mood' && !!hidden?.(entry);
  if (!all?.records.some(({ kind }) => kind === 'mood') || !rest.some(cared)) return all;
  const without = summarize(rest.filter((entry) => !cared(entry)), asks);
  if (!without?.records.some(({ kind }) => kind === 'mood')) return { text: CARE_IS_IN[russian ? 'ru' : 'en'], records: [], alone: true };
  return without.text === all.text ? all : { ...without, text: apartFromCare(without.text, russian) };
}

/** When there is nothing but such a time to answer with. */
export const CARE_IS_IN = { en: 'That is from a time I handle with care. It is in My story.', ru: 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' };
/** How an answer begins that left out my moods from a time I handle with care: said at the end, the sentence before it wasn't true. */
export const CARE_LEFT_OUT = { en: 'Apart from the times I handle with care, ', ru: 'Если не считать времени, к которому я отношусь бережно, ' };
const SHORT_MONTH = /\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?= \d{4}\b)/gu;
/** "Apart from the times I handle with care, my lowest month was January 2025.": asked for the worst month, one is enough. */
export function apartFromCare(text: string, russian: boolean): string {
  const said = text
    .replace(/^(My lowest month was [^.]+\.) Next come [^.]+\.$/u, '$1')
    .replace(/^My (?:lowest|best) months? [^.]+\./u, (sentence) => sentence.replace(SHORT_MONTH, (short) => MONTH_NAMES.find((name) => name.startsWith(short))!))
    .replace(/^Мой (самый тяжёлый|лучший) месяц: (\p{L}+ \d{4})\.(?: Дальше ([^.]+)\.)?$/u, (_, which: string, month: string, next?: string) => (which === 'лучший' ? `Лучшим месяцем был ${month} года.${next ? ` Дальше ${next}.` : ''}` : `Самым тяжёлым месяцем был ${month} года.`));
  const lower = /^(?:My|By|In|From|On|Мо[йия]|По|В|Во|С|За|Самым|Лучши[ме]|Месяцы|Дней)(?!\p{L})/u.test(said);
  return `${CARE_LEFT_OUT[russian ? 'ru' : 'en']}${lower ? said[0].toLowerCase() + said.slice(1) : said}`;
}

/** Words of a "when" question that a note needn't have: "when did I get my cat" is answered by "Adopted Pixel the cat"
 * (ask.py: LIGHT). */
const LIGHT = new Set('get go take make have happen come came do day time year date moment actually exactly ever really получить взять случиться раз дата появился появилась появилось появились'.split(' ').map(stem));

/** The best match, when it says what the question asks: it has every word of the question's own, and a person the
 * question names is in the note's title, not only in what comes under it (ask.py: told). "Met Leo: At Anna's birthday
 * party" doesn't say when I met Anna, and "Started at the bookshop" doesn't say when I quit it. */
function told(entry: Entry | null, reading: Reading, names: Set<string>[], alts: Set<string>[]): Entry | null {
  if (!entry) return null;
  const all = new Set(words(entry.text));
  const title = entry.kind === 'my note' ? new Set(words(entry.text.split(': ')[0])) : all;
  const fits = reading.own.every((word, n) => {
    const said = names[n]?.size ? title : all;
    return LIGHT.has(word) || [word, ...alts[n], ...reading.alts[n]].some((one) => said.has(one));
  });
  return fits ? entry : null;
}

/** How Ask read a question, for the answer's first line (core/lead.ts): its own words as the search stems them, what
 * each also stands for (other spellings, the other language), the people each names, the kinds its everyday words point
 * to, its side ("sad", "happy") and whether it asks why. Phone-only use, but nothing here reads my marks. */
export type Asking = {
  question: string;
  own: string[];
  typed: string[];
  alts: Set<string>[];
  names: string[][];
  places: boolean[];
  kinds: Set<string>;
  side: string | null;
  why: boolean;
  timed: boolean;
  /** the months of a question with no year ("in May") */
  months: Set<number>;
  /** what stands after "about", without its times, as the search stems it: "what did Mom say about my job in 2024" → job */
  about: string[];
};

/** The words after "about": not a place or a time we talked in ("what did we talk about in Lisbon"). */
const ABOUT = new RegExp(`${B}about\\s+(?!(?:in|on|at|when|while|during|before|after|with|last|this)${E})(.+)$|(?<!${W})(?:о|об|обо|про)\\s+(?!(?:ч[её]м|ком)(?!${W}))(.+)$`, 'u');

export function asking(found: Entry[], given: string, today?: string): Asking {
  const { question } = corrected(found, given, today);
  const reading = read(question, today);
  const { names, alts } = peopleIn(reading, prepare(parts(found).rest));
  return {
    question,
    own: reading.own,
    typed: reading.typed,
    alts: reading.own.map((_, n) => new Set([...(alts[n] ?? []), ...(reading.alts[n] ?? [])])),
    names: names.map((each) => [...each]),
    places: reading.places.map(Boolean),
    kinds: reading.kinds,
    side: reading.side,
    why: WHY.test(question),
    timed: reading.years.size > 0 || reading.months.size > 0 || reading.spans.length > 0,
    months: reading.years.size || reading.spans.length ? new Set() : new Set(reading.months),
    about: words(ABOUT.exec(reading.rest)?.slice(1).find(Boolean) ?? ''),
  };
}

const ASKS_WHEN = new RegExp(`${B}when${E}|(?<!${W})когда(?!${W})`, 'u');

/**
 * For a question about how I felt around something ("was I happy at my first design job?"; ask.py: anchor): the record
 * that tells of that thing, a note, post, trip, job or calendar line, with the most of the question's words (its feeling
 * words aside), my own words first among equals. Null when the question names a time or nothing else.
 */
function anchor(found: Entry[], question: string, reading: Reading): Entry | null {
  const allowed = new Set(['mood', 'diary', 'LinkedIn', 'time', 'trip', 'my note', 'Keep note']);
  if (!reading.kinds.has('mood') || [...reading.kinds].some((kind) => !allowed.has(kind)) || reading.years.size || reading.months.size ||
    reading.spans.length || !reading.own.length) {
    return null;
  }
  if (reading.kinds.has('LinkedIn') && reading.own.includes('chang')) {
    // "when I changed jobs": the newest job it says I started
    const started = found.findLast((entry) => entry.kind === 'LinkedIn' && entry.text.startsWith('Started as '));
    if (started) return started;
  }
  const asked = new Set([...words(question), ...reading.alts.flatMap((alt) => [...alt])].filter((word) => {
    const kinds = HINTS.get(word);
    return !(kinds && kinds.length === 2 && kinds[0] === 'mood' && kinds[1] === 'diary') && !SAD.has(word) && !HAPPY.has(word);
  }));
  if (!asked.size) return null;
  const { counts } = prepare(found);
  let best: Entry | null = null;
  let most = 0;
  const place = reading.places.some(Boolean);
  found.forEach((entry, i) => {
    if (!EVENTS.includes(entry.kind)) return;
    let hits = place && entry.kind === 'trip' ? 0.5 : 0; // a place named: its trip
    for (const word of asked) if (counts[i].get(word)) hits += LIGHT.has(word) ? 0.5 : 1; // "when Pixel came" is about Pixel, not about anyone who came
    if (hits > most || (hits === most && best !== null && kindIndex(entry.kind) < kindIndex(best.kind))) [best, most] = [entry, hits];
  });
  return best;
}

const byDay = (entries: Entry[]) => [...entries].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));

/**
 * The questions to offer after an answer about a month ("2019-01") or a year ("2019"), in the language of the question
 * (ask.py: next_questions): what else happened then, how I felt, and who I wrote with. In Russian without a past tense
 * of my own, so they read the same for anyone: «Что ещё было в январе 2019?».
 */
export function nextQuestions(period: string, russian = false): [whatElse: string, feeling: string, talking: string] {
  const month = period.length >= 7 ? monthNumber(period) : null;
  if (russian) {
    const then = month !== null ? ru.during(month, month) : `в ${period.slice(0, 4)} году`;
    return [`Что ещё было ${then}?`, `Какое у меня было настроение ${then}?`, `С кем была переписка ${then}?`];
  }
  const then = month !== null ? `${MONTH_NAMES[month % 12]} ${Math.floor(month / 12)}` : period.slice(0, 4);
  return [`What else happened in ${then}?`, `How did I feel in ${then}?`, `Who did I talk to in ${then}?`];
}

// ---------- my marks ----------
//
// Phone-only. What I marked on the phone (core/mine.ts) and Ask keeps to: someone I said has died or that I keep out of
// Today is never named in a list I didn't ask them into (who I wrote with most or least, who I lost touch with, whose
// birthday is next, the questions to try), never counted at, and never offered for writing to; a year or month I handle
// with care is never offered when I didn't name it (the latest, what happened, the questions to ask next, the questions
// to try). Asking by name is asking: "how many messages with Grandpa" or "who did I talk to most in 2021" are answered.
// The computer has no marks, so ask.py has no twin of this; with no marks, every answer here is the computer's.

/** My marks as Ask reads them (core/mywords.ts: marksOf makes them from my words): who has died, with the line that says
 * so in my words ("Grandpa died in March 2026."), who I keep quiet, and the years and months in care ("2021", "2021-03"). */
export type Marks = {
  gone: Map<string, string>;
  quiet: Set<string>;
  care: Set<string>;
  /** the ones a line of mine says have died, which I marked nowhere (over.ts): a guess, so nothing is said of it, and they are only left out of lists */
  maybe?: Set<string>;
  /** no mark of mine either: whether a line of mine says that somebody died who has no chat here, by a name in a birthday; `alive` is a day they were still here */
  died?: (who: string, alive: string, on?: string) => boolean;
  /** nor this: whether a line tells of a death or a bad illness (whenlost.ts), for what comes up by itself */
  grim?: (entry: Entry) => boolean;
  /** no mark of mine: whether my copy of the chat with someone ended while we still wrote (today.ts: cutOff) */
  cut?: (name: string) => boolean;
  /** nor this: my chats that go on in a file that isn't here, in a sentence, or "" (future.ts: elsewhere) */
  missing?: (russian: boolean) => string;
};

/** No marks: the computer's answers. */
export const NO_MARKS: Marks = { gone: new Map(), quiet: new Set(), care: new Set() };

/** True when I said this person has died or keep them out of Today: Ask never lists them unasked. */
export const outOfTouch = (marks: Marks, name: string) => marks.gone.has(name) || marks.quiet.has(name);

/** The same, and whom a line of mine says I lost while I marked nobody (people.ts: notByItself): nobody Ask names when I asked for no one. */
export const notUnasked = (marks: Marks, name: string) => outOfTouch(marks, name) || !!marks.maybe?.has(name);

/** The line that says someone has died, in my words ("Grandpa died in March 2026."), or null when I didn't say so. */
export const goneSaid = (marks: Marks, name: string): string | null => marks.gone.get(name) ?? null;

/**
 * What a question leaves out of what Ask offers: a record from a year or month I handle with care, unless the question
 * names that time or a time inside it ("in 2021" names a year in care, and "in March 2021" names March of it; "in 2021"
 * doesn't name March 2021 when March has its own mark). A talk is left out for either of its two days. Null when I marked no time: then nothing is looked at, so a
 * life with no care marks costs nothing.
 */
export function careHidden(marks: Marks, question: string, today?: string): ((entry: Dated) => boolean) | null {
  if (!marks.care.size) return null;
  const { times } = timesIn(question, today);
  const named = new Set<string>();
  for (const time of marks.care) {
    const [first, last] = monthsOf(time);
    if (times.some(([, from, until]) => first <= from && until <= last)) named.add(time);
  }
  return (entry) => daysOf(entry).some((day) => careOfDay(marks.care, day).some((time) => !named.has(time)));
}

/** Whether a line from a time in care is what I asked for all the same: it has a place or another name the question names
 * ("Did I ever go to Mars?"), or a person it names and what I asked about them ("when did I meet Leo" asks for "Met Leo").
 * A person's name alone is not enough for anything but how much we wrote, and never a chat: "Leo" and "what did Leo write"
 * don't ask for what was said in a time I handle with care. Words are as the search stems them, with other spellings. */
function askedFor(found: Entry[], given: string, today?: string): (entry: Entry) => boolean {
  const { question } = corrected(found, given, today);
  const reading = read(question, today);
  const { names, alts } = peopleIn(reading, prepare(parts(found).rest));
  const [people, own, other] = [new Set<string>(), new Set<string>(), new Set<string>()];
  reading.own.forEach((word, n) => {
    const into = names[n]?.size ? people : reading.places[n] ? other : own;
    for (const one of [word, ...(alts[n] ?? []), ...(reading.alts[n] ?? [])]) into.add(one);
  });
  for (const name of specific(question).names) if (!people.has(name)) other.add(name);
  return (entry) => {
    if (entry.kind === 'chat') return false;
    const said = words(entry.text);
    if (said.some((word) => other.has(word))) return true;
    return said.some((word) => people.has(word)) && (entry.kind === 'person' || entry.kind === 'messages' || said.some((word) => own.has(word)));
  };
}

/**
 * The lines an answer shows: a line from a time I handle with care that I didn't ask for is left out (`hide`), and the
 * line of someone I said has died says so. Nobody is left out of a line for a mark: what I ask is answered, about
 * anyone (the owner's decision, Dec 21, 2026; "Don't bring X up" only means the app never brings X up by itself).
 * The same line always comes back as the same object, so an answer's lists still share their lines.
 */
function shownWith(marks: Marks, hide: ((entry: Entry) => boolean) | null) {
  const kept = new Map<Entry, Entry | null>();
  const one = (entry: Entry): Entry | null => {
    if (kept.has(entry)) return kept.get(entry) as Entry | null;
    let shown: Entry | null = entry;
    if (hide?.(entry)) shown = null;
    else if (entry.kind === 'person' && entry.text.includes(': first message ')) {
      // someone who has died: their line says so, in my words for when, and carries no day: the day of our first message
      // beside "Grandpa died" would read as the day it happened
      const name = entry.text.slice(0, entry.text.indexOf(': first message '));
      const died = goneSaid(marks, name);
      if (died) shown = { ...entry, day: '', text: `${died} ${entry.text.slice(name.length + 2).replace(/^f/, 'F')}` };
    }
    kept.set(entry, shown);
    return shown;
  };
  return (entries: Entry[]) => entries.map(one).filter((entry): entry is Entry => entry !== null);
}

// ---------- answers ----------

const SHORT_WORDS = new Set(['st', 'mr', 'mrs', 'ms', 'dr', 'vs', 'etc', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec']);

/** An answer cut into sentences; "Mar. 14" and "Dr. Lee" don't end one, and "party. [2]" becomes "party [2]." */
export function sentences(given: string): string[] {
  const text = squash(given).replace(/([.!?])\s*((?:\[\d+\])+)/g, ' $2$1');
  const out: string[] = [];
  let start = 0;
  for (const match of text.matchAll(/[.!?]\s+/gu)) {
    // the short words are four letters at most, so the end of the sentence is enough: a long one needn't be read again
    const before = text.slice(Math.max(start, match.index - 8), match.index);
    const last = /[\p{L}\p{Nl}\p{No}]+$/u.exec(before)?.[0];
    if (last && (SHORT_WORDS.has(casefold(last)) || [...last].length === 1)) continue;
    out.push(text.slice(start, (match.index as number) + match[0].length).trim());
    start = (match.index as number) + match[0].length;
  }
  if (text.slice(start).trim()) out.push(text.slice(start).trim());
  return out;
}

/** The numbers in a text, as Python's int() reads them: "1,122" is 1122, "03" is 3. */
export function numbers(text: string): Set<string> {
  const out = new Set<string>();
  for (const found of text.match(/\d[\d,]*/g) ?? []) {
    const digits = found.replace(/,/g, '');
    if (digits) out.add(digits.replace(/^0+(?=\d)/, ''));
  }
  return out;
}

/**
 * Keeps only the sentences that cite records and whose dates and numbers are in those records (ask.py: checked).
 * Returns the answer with its citations numbered from 1, and the records it used, in that order.
 */
export function checked(answer: string, chosen: Entry[]): { text: string; sources: Entry[] } {
  const kept: string[] = [];
  const used: number[] = [];
  for (const sentence of sentences(answer)) {
    const cited = [...sentence.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])).filter((n) => n >= 1 && n <= chosen.length);
    if (!cited.length) continue;
    const evidence = cited.map((n) => `${line(chosen[n - 1])} ${chosen[n - 1].day.replace(/-/g, ' ')}`).join(' ');
    const have = numbers(evidence);
    if ([...numbers(sentence.replace(/\[\d+\]/g, ''))].some((n) => !have.has(n))) continue;
    for (const n of cited) if (!used.includes(n)) used.push(n);
    kept.push(sentence.replace(/\[(\d+)\]/g, (_, n: string) => (used.includes(Number(n)) ? `[${used.indexOf(Number(n)) + 1}]` : '')));
  }
  return { text: kept.join(' '), sources: used.map((n) => chosen[n - 1]) };
}

/** What a model is given after SYSTEM: the numbered records, then the question, and the summary from the records'
 * own numbers (`fact`), when there is one, as something true it must not contradict. */
export function prompt(chosen: Entry[], question: string, fact?: string): string {
  let asked = `Records:\n${chosen.map((entry, i) => `[${i + 1}] ${line(entry)}`).join('\n')}\n\nQuestion: ${question}`;
  if (fact) asked += `\n\nCounted from these records, and true: ${fact} Do not contradict it.`;
  return WHY.test(question) ? `${asked}\n\n${WHY_NOTE}` : asked;
}

/** As many of the best records as fit in `chars` together with SYSTEM: a model on a phone reads about 4,000 tokens. */
export function fitting(found: Entry[], question: string, chars = Infinity, limit = 30, today?: string, marks: Marks = NO_MARKS): Entry[] {
  for (let n = limit; n > 5; n -= 5) {
    const chosen = search(found, question, n, today, marks);
    if (SYSTEM.length + prompt(chosen, question).length <= chars) return chosen;
  }
  return search(found, question, Math.min(5, limit), today, marks);
}

/** Three questions this life can answer, to try: `first`, or when you first talked to the person you wrote to most;
 * why you left your latest job, when LinkedIn says you left one; the place of the latest trip; the year with the most
 * notes of your own. With my marks (phone-only), never a person who has died or that I keep out of Today, and never
 * a question whose answer is in a year or month I handle with care: each is offered without my asking. Nor one about what is still to
 * come after `today`: a birthday in next year's calendar makes a year of it, and nothing has happened in it. */
export function examples(life: Pick<Life, 'people' | 'trips' | 'years'>, first?: string, found: Entry[] = [], marks: Marks = NO_MARKS, today = '9999'): string[] {
  const out: string[] = [];
  const cared = caredBy(marks);
  const person = life.people.find((p) => !p.group && !!p.first && !outOfTouch(marks, p.name) && !cared(p.first));
  // `first` is a question chosen for a life: offered only when the line that answers it is not in a time in care
  const answersIn = (question: string) => rank(found, question, 1)[0]?.day ?? '';
  if (first && !(marks.care.size && cared(answersIn(first)))) out.push(first);
  else if (person) out.push(`When did I first talk to ${firstOf(person.name)}?`);
  const left = found.filter((entry) => entry.kind === 'LinkedIn' && entry.text.startsWith('Left ') && !cared(entry.day)).pop();
  if (left) out.push(`Why did I leave ${left.text.slice(5)}?`);
  const trip = life.trips.findLast((each) => each.start <= today && !cared(each.start) && !cared(each.end));
  if (trip) out.push(`When did I go to ${trip.places[0]}?`);
  const year = life.years.filter((each) => each.year <= today.slice(0, 4) && !cared(each.year)).sort((a, b) => b.notes - a.notes || (a.year < b.year ? 1 : -1))[0];
  if (year) out.push(`What happened in ${year.year}?`);
  return out.slice(0, 3);
}

/** A model: the instructions and the prompt in, its answer out. */
export type Write = (system: string, prompt: string) => Promise<string>;

/** `records` are oldest first, as the computer lists them; `top` are the five closest of them, the closest first.
 * `notice` is set when the question names a time and none of the records shown falls in it: a title ("Nothing from June
 * to August 2026") and a line saying where my data ends and what the records are instead ("My data ends in August
 * 2025. These are from the latest summer I have, June to August 2025."), in the question's language. `outside` (that
 * time in plain words), `latest` (where the records end, when that time comes after all of them) and `instead` (the
 * same season or holiday earlier, whose records are shown) say the same in parts. `summary` is one or two sentences
 * from the records' own numbers ("I wrote most with Anna Berg: 1,240 messages."), counted here with no model; the
 * records behind it come first in `top`, in the sentence's order (show them in that order, not by date), and only
 * records that belong with it follow. When the sentence says my records don't know (`alone`), no records are shown.
 * `russian` says the question was asked in Russian, so the words around the answer are said in Russian too (NOTICE,
 * FROM_MY_NUMBERS, nextQuestions). `meant` are the typos read as other words, as [typed, used]. */
type Shown = {
  records: Entry[];
  top: Entry[];
  outside?: string;
  latest?: string;
  instead?: string;
  notice?: { title: string; line: string };
  summary?: string;
  alone?: boolean;
  /** the words may mean someone is in danger (danger.ts): `summary` is how to reach a person now, and nothing else shows */
  danger?: boolean;
  /** with `alone`: the question only I can answer, as the question card names it ("born"), so the screen can ask me */
  about?: string;
  /** whose birthday was asked and isn't here: a name, or "me" (writedown.ts) */
  birthdayOf?: string;
  /** with `summary`: how many of `top` are the lines the sentence rests on */
  backed?: number;
  /** `summary` says what a whole time was like (answers.ts: wholeTime) */
  whole?: boolean;
  /** with `whole`: its year or month, when it is one */
  time?: string;
  russian?: boolean;
  meant?: [string, string][];
};
export type Answer =
  /** nothing matches the question */
  | { kind: 'nothing'; meant?: [string, string][]; russian?: boolean }
  /** the records that match: no model was used */
  | ({ kind: 'found' } & Shown)
  /** an answer whose every sentence cites a record, the records it cites, and the ones the model was given */
  | ({ kind: 'written'; text: string; sources: Entry[] } & Shown)
  /** the model said the records don't say, or its answer couldn't be checked: the closest records instead */
  | ({ kind: 'unsure' | 'unchecked' } & Shown);

/** Under a sentence from my numbers, only what belongs with it (ask.py: related): records of the kinds the sentence rests
 * on, and records with the question's own words. "How many times did I go to Lisbon" shows trips and lines about Lisbon,
 * not months of the time tracker. */
function related(found: Entry[], given: string, said: Summary | null, entries: Entry[], today?: string): Entry[] {
  if (!said || !said.records.length) return entries;
  const kinds = new Set(said.records.map((entry) => entry.kind));
  const { question } = corrected(found, given, today);
  const stems = new Set(peopleIn(read(question, today), prepare(parts(found).rest)).alts.flatMap((alt) => [...alt]));
  return entries.filter((entry) => kinds.has(entry.kind) || words(entry.text).some((word) => stems.has(word)));
}

/** The answer to a question (ask.py: answer). Without a model, the matching records; with one, a checked answer. When
 * the records' own numbers answer it, `summary` says so, and a model is given it as a fact. When nothing it shows is
 * from the time the question names, `notice` says so, and for a season or holiday the same one earlier is shown. */
export async function answer(
  found: Entry[],
  typed: string,
  write?: Write,
  chars = Infinity,
  limit = 30,
  today?: string,
  /** my marks (phone-only; marksOf): none on the computer */
  marks: Marks = NO_MARKS,
): Promise<Answer> {
  if (danger(typed)) {
    const russian = inRussian(typed);
    return { kind: 'found', records: [], top: [], alone: true, danger: true, summary: helpText(russian), ...(russian ? { russian } : {}) };
  }
  const question = direct(typed);
  const said = summary(found, question, today, marks);
  const { meant } = corrected(found, question, today);
  const russian = inRussian(question);
  const extra = { ...(said ? { summary: said.text } : {}), ...(said?.about ? { about: said.about } : {}), ...(said?.birthdayOf ? { birthdayOf: said.birthdayOf } : {}), ...(said?.whole ? { whole: true, ...(said.time ? { time: said.time } : {}) } : {}), ...(meant.length ? { meant } : {}), ...(russian ? { russian } : {}) };
  if (said?.alone) return { kind: 'found', records: [], top: [], alone: true, ...extra };
  const shift = instead(found, question, today);
  const then = shift?.then ?? today;
  const backing = said?.records ?? [];
  // my marks (phone-only): what the answer shows, and what a model is given, leaves out what I didn't ask for. Nobody
  // is left out for a mark (Dec 21, 2026); someone who has died is said so. A line from a time in care shows only when the question names that time, or
  // when the line is what I asked for ("when did I meet Leo" asks for "Met Leo", whenever it was: askedFor); never as
  // the closest in time, the same season earlier, the latest, or a row under a count.
  const people = marks.gone.size > 0;
  const care = careHidden(marks, question, today);
  const asked = care ? askedFor(found, question, today) : null;
  const hide = care && asked ? (entry: Entry) => care(entry) && !asked(entry) : null;
  const shown = people || hide ? shownWith(marks, hide) : (entries: Entry[]) => entries;
  const first = (entries: Entry[]) => shown([...backing, ...related(found, question, said, entries, today).filter((entry) => !backing.includes(entry))]);
  const top = first(rank(found, question, 5, then, marks)).slice(0, 5);
  if (said) Object.assign(extra, { backed: top.filter((entry) => backing.includes(entry)).length });
  if (!top.length) {
    if (said) return { kind: 'found', records: [], top: [], ...extra };
    return { kind: 'nothing', ...(meant.length ? { meant } : {}), ...(russian ? { russian } : {}) };
  }
  const away = (shown: Entry[]) => {
    if (said) return {}; // the sentence says what there is
    const outside = outsideTime(shown, question, today);
    if (!outside) return {};
    const latest = dataEnds(found, question, today);
    return {
      outside,
      ...(latest ? { latest } : {}),
      ...(shift ? { instead: inWords(shift.times.map(([label]) => label)) } : {}),
      notice: notice(found, question, today, shift),
    };
  };
  if (!write) {
    const records = byDay(first(search(found, question, limit, then, marks)));
    return { kind: 'found', records, top, ...away(records), ...extra };
  }
  // the records behind the summary go to the model too, so a phone's small model gets that much fewer of the others
  const room = said ? said.text.length + 60 + backing.reduce((sum, entry) => sum + line(entry).length + 6, 0) : 0;
  const chosen = first(fitting(found, question, chars - room, limit, then, marks));
  const written = (await write(SYSTEM, prompt(chosen, question, said?.text))).trim();
  const closest = shown(search(found, question, 10, then, marks));
  if (casefold(written.replace(/\.+$/, '')) === casefold(NO_ANSWER.replace(/\.+$/, ''))) {
    return { kind: 'unsure', records: closest, top, ...away(closest), ...extra };
  }
  const { text, sources } = checked(written, chosen);
  if (!text) return { kind: 'unchecked', records: closest, top, ...away(closest), ...extra };
  return { kind: 'written', text, sources, records: chosen, top, ...away(chosen), ...extra };
}
