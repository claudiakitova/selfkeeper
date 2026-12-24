// What is over, by my own words, so that it never comes up by itself as if it weren't: someone who has died, or a pet
// ("Grandpa's funeral" in my calendar, "Rex died", «дедушка умер»), and what someone and I ended ("We broke up",
// "Divorced"). Without it Today would say "Grandpa turns 94" and My 2027 "12 years since I got married" to someone who
// wrote the rest down and marked nothing. It only ever leaves a date out. Nothing of it is said, kept or shown: a line can
// be read wrong, and where it isn't clear whom it means, the date is left out too.
//
// The lines are my notes, calendar, posts, diary and Keep, and what I wrote in my chats, never what others wrote there.
// Phone-only.

import { addDays } from './dates.ts';
import { kinOf, relationOf } from './kin.ts';
import type { Life, Note } from './life.ts';
import { mineKey, said, type Mine } from './mine.ts';
import { alsoCalled } from './people.ts';
import type { FileLife } from './readers.ts';
import { myMessages } from './said.ts';
import { maybeGoneKey } from './same.ts';
import { casefold } from './text.ts';
import { wordOf } from './names.ts';
import { CASES, deathIn, DROPS, formsOf, them, type Them } from './whose.ts';
import * as ru from './words.ts';

type Line = { day: string; text: string; chat: boolean };
/** A line about a death, read once and asked about everyone. */
type Death = { day: string; died: ((who: Them) => boolean) | null; farewell: ((forms: Set<string>) => boolean) | null };
export type Over = {
  /** Whether a line of mine says that they died. `names` are all they go by, and `alive` the last day they surely were: with
   * a message of theirs long after that line, it was about somebody else. */
  died: (names: string[], alive?: string) => boolean;
  /** Whether what a line of mine from that day tells of ("Met Leo", "Got married") has ended since. */
  ended: (day: string, text: string) => boolean;
};

const fold = (word: string) => casefold(word).replace(/ё/gu, 'е');
const wordsOf = (text: string) => text.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? [];

// ---------- someone who died ----------

/** What a line about a death or a parting has in it, in small letters: all my lines are searched for these at once, since a
 * phone reads twenty thousand of them one by one too slowly while the app opens. `IN_CHATS` for what I wrote in my chats. */
const IN_CHATS = `died|passed away|funeral|умер|сконча|погиб|похорон|не стало
|broke|break|split|divorc|separat|left me|dumped me|расст|разош|расход|развод|развож|развел|развёл|бросил|ушел от|ушёл от|ушла от`
  .replace(/\n/g, '').split('|');
const IN_MINE = [...IN_CHATS, ...`passed|memorial|burial|buried|death|lost|peace|rip|r.i.p|memory|goodbye|good bye|farewell|to sleep|put down|rainbow
|no longer|heaven|let |смерт|поминк|больше нет|прощай|памят|царств|усыпи|s over|re over|is over|are over|over between|called off`.replace(/\n/g, '').split('|')];
/** The places in a list of texts where one of the signs is. */
function signed(texts: string[], signs: string[]): Set<number> {
  const low = texts.map((text) => text.toLowerCase());
  const all = low.join('\n');
  const ends: number[] = [];
  let end = 0;
  for (const text of low) ends.push((end += text.length + 1));
  const out = new Set<number>();
  for (const sign of signs) {
    let line = 0;
    for (let at = all.indexOf(sign); at >= 0; at = all.indexOf(sign, ends[line])) {
      let high = ends.length - 1; // the first text that ends after this place
      while (line < high) {
        const middle = (line + high) >> 1;
        if (ends[middle] > at) high = middle;
        else line = middle + 1;
      }
      out.add(line);
    }
  }
  return out;
}

/** The look before a line is read in its pieces; in my chats only what can't be said of a game or a phone lightly. */
const A_DEATH = /died|passed|funeral|memorial|burial|buried|death|lost|peace|\brip\b|in (?:loving )?memory|goodbye|good bye|farewell|to sleep|put down|rainbow|no longer with us|heaven|let \S+ go|умер|сконча|погиб|похорон|смерт|поминк|не стало|больше нет|прощай|память|памяти|царств|усыпи/iu;
const IN_CHAT = /died|passed away|funeral|умер|сконча|погиб|похорон|не стало/iu;
/** Words of leaving someone for good, with "@" where their name was. */
const FAREWELL = new RegExp(
  [
    '(?:good ?bye|farewell|rest in peace|rest easy|r\\.?i\\.?p\\.?)[,!.]? (?:to )?(?:(?:my|our|dear|sweet|beloved|old|little) )*@(?! at the )', '@[,!.]? (?:rest in peace|rest easy|r\\.?i\\.?p)(?!\\p{L})',
    'in (?:loving )?memory of (?:(?:my|our|dear|beloved) )*@', '(?:put|putting) @ (?:to sleep|down)', '(?:let|letting) @ go(?=[.,!]|$)', '@ (?:has |just |is )*(?:crossed|over) the rainbow bridge',
    '@ (?:is|was) (?:no longer with us|in heaven|put (?:to sleep|down))', '@ (?:has )?passed(?: on)?(?=[.,!]|$| (?:last|this|on|in|yesterday|today))',
    'прощай,? @', '(?:светлая|вечная) память,? @', '(?<!\\p{L})памяти @', 'царств\\p{L}+ небесн\\p{L}+,? @', '@ больше нет(?=[.,!]|$)', 'больше нет @', '(?:усыпил[аи]?|усыпить) @', '@ (?:пришлось )?усыпи',
  ].join('|'),
  'iu',
);
/** What each of them has besides the name. */
const A_FAREWELL = /good ?bye|farewell|rest in peace|rest easy|r\.?i\.?p|memory of|to sleep|down|let(?:ting)? \S+ go|rainbow bridge|no longer with us|in heaven|passed|прощай|памят|царств|больше нет|усыпи/iu;
function farewellIn(text: string): Death['farewell'] {
  if (!A_FAREWELL.test(text)) return null;
  const parts = text.split(/([\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*)/u); // the words are at the odd places
  const words = parts.map((part, i) => (i % 2 ? fold(part) : ''));
  return (forms) => FAREWELL.test(parts.map((part, i) => (i % 2 && forms.has(words[i]) ? '@' : part)).join(''));
}

// ---------- what someone and I ended ----------

const PART = "(?:(?:broke|break|breaking|broken|split|splitting) up|break-?up|split (?:from|with)|separated|separating|separation|divorc\\p{L}*|left me|dumped me|(?:we're|we are|it's|it is) over|over between us|called off (?:the|our) (?:wedding|engagement)|no longer together|расста(?:лись|лся|лась|ться|юсь|[её]мся|вани\\p{L}*)|разошлись|расходимся|развод\\p{L}*|развожусь|разв[её]л(?:ись|ся|ась)|бросил[аи]? меня|уш(?:[её]л|ла) от меня)(?!\\p{L})";
const PARTED = new RegExp(`(?<!\\p{L})${PART}`, 'iu');
const MINE = /(?<!\p{L})(?:i|i'm|i've|we|we're|we've|me|my|us|our|я|мы|меня|мне|нас|нам|мой|мо[её]го|моем|наш\p{L}*)(?!\p{L})/iu;
/** Whether a line tells of a parting, anyone's: "Tom left me", "Anna got divorced". */
export const ofParting = (text: string): boolean => PARTED.test(text.replace(/[’‘]/gu, "'"));
/** "Divorced", "Broke up with Tom", «Расстались»: the line itself begins with it. */
const BARE = new RegExp(`^\\W*(?:(?:officially|finally|just|the|a|today|and|so|got|getting|снова|наконец|все|всё) )*${PART}`, 'iu');
/** Somebody else's: "her divorce", "Anna's breakup", "my parents are getting divorced". */
const THEIRS = new RegExp(`(?<!\\p{L})(?:(?:his|her|their|your|его|е[её]|их|твой|твоего|\\p{L}+['’]s) (?:\\p{L}+ )?|(?:my|our|мо[йяи]|наши?) (?!(?:husband|wife|boyfriend|girlfriend|partner|ex|муж|жена|парень|девушка|${PART}))\\p{L}+ (?:\\p{L}+ ){0,3})${PART}`, 'iu');
/** In a chat only in so many words. */
const TOLD = /(?<!\p{L})(?:(?:we|i|he|she)(?:'ve|'re|'m|'s| have| has| are| just| finally| officially| both| had| got)* (?:broke|broken|split|breaking) up|and i (?:just |finally |have |are )*(?:broke|broken|split|breaking) up|i'?m (?:getting )?divorced|(?:i'm|we're|i am|we are) getting a divorce|we(?:'re| are) (?:getting )?(?:divorced|divorcing|separated)|(?:my|our) (?:divorce|break-?up|separation)|left me(?! (?:a|an|the|some|with|on|in|at|to|alone)(?!\p{L}))|dumped me|мы (?:\p{L}+ )?(?:расстались|развелись|разводимся|разошлись|расходимся)|я (?:\p{L}+ )?(?:развожусь|разв[её]л\p{L}+|рассталась|расстался)|(?:мой|наш) развод|бросил[аи]? меня|уш(?:[её]л|ла) от меня)(?!\p{L})/iu;

/** A line of someone and me: how we met, moved in, married. */
const OF_LOVE = /(?<!\p{L})(?:met|married|engaged|engagement|together|moved in|wedding|(?:first|1st) (?:date|kiss)|our|we|anniversary|познакомил\p{L}*|встретил\p{L}*|замуж|женил\p{L}*|поженил\p{L}*|расписал\p{L}*|свадьб\p{L}*|съехал\p{L}*|годовщин\p{L}*|вместе|мы|наш\p{L}*)(?!\p{L})/iu;
/** The one it is with. */
const WITH = /(?:[Mm]oved in with|[Mm]arried|[Ee]ngaged to|[Tt]ogether with|(?:date|kiss|wedding|anniversary) with|[Сс]ъехал\p{L}* с|замуж за|[Жж]енил\p{L}* на|[Пп]омолвлен\p{L}* с|[Сс]вадьб\p{L}* с) (\p{Lu}\p{L}+)/u;
const NOT_NAMES = /^(?:i|january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|christmas|new|year|easter)$/iu;

/** Everyone a line of mine names: with a name, or a family word as "Grandpa". */
export const whoIn = (text: string): string[] => [...namesIn(text), ...wordsOf(text).flatMap((word) => kinOf(word) ?? [])];

/** The names in a line: words with a capital letter that don't begin a sentence, or that "and I" follows. */
function namesIn(text: string): string[] {
  const out: string[] = [];
  for (const found of text.matchAll(/(?<!\p{L})(\p{Lu}\p{L}+)(\s+(?:and|&)\s+I(?!\p{L}))?/gu)) {
    const begins = /(?:^|[.!?:]\s+|\n)["“«(]?$/u.test(text.slice(0, found.index));
    if ((!begins || found[2]) && !NOT_NAMES.test(found[1]) && !kinOf(found[1])) out.push(fold(found[1]));
  }
  return out;
}
const russian = new Map<string, string>(); // a name in Russian letters: the same few are compared again and again
function inRussian(name: string): string {
  let out = russian.get(name);
  if (out === undefined) russian.set(name, (out = ru.isCyrillic(name) ? name : fold(ru.cyrillic(name))));
  return out;
}
/** Whether two names are the same, in either alphabet and in any case of Russian: "Tom" and «Томом». */
const alike = (a: string, b: string): boolean => {
  if (a === b) return true;
  if (!ru.isCyrillic(a) && !ru.isCyrillic(b)) return false;
  const [x, y] = [inRussian(a), inRussian(b)];
  return Math.min(x.length, y.length) > 2 && (x.startsWith(y.slice(0, Math.max(3, y.length - 1))) || y.startsWith(x.slice(0, Math.max(3, x.length - 1))));
};
const share = (a: string[], b: string[]) => a.some((one) => b.some((other) => alike(one, other)));

/** The last day of a time known by its month or year. */
const endOf = (day: string) => (day.length === 10 ? day : day.length === 7 ? `${day}-28` : `${day.slice(0, 4)}-12-31`);
const SOON = 30; // days: a last message can come in after the line, from their phone or as mine to them

// ---------- both ----------

const had = new WeakMap<Life, { said: object | null; over: Over }>();

/** What my lines say is over; worked out once for a life. `files` has my messages. */
export function over(life: Life, files: Pick<FileLife, 'replies' | 'said'> | null = null): Over {
  const known = had.get(life);
  if (known && (!files || known.said === files.replies)) return known.over;
  const notes: Note[] = [...life.years.flatMap((year) => year.yearNotes), ...[...life.months.values()].flatMap((month) => month.notes)];
  const lines: Line[] = notes.map(({ date, title, note }) => ({ day: date, text: note ? `${title}. ${note}` : title, chat: false }));
  for (const month of life.months.values()) {
    for (const [day, text] of [...month.calendar, ...month.diary, ...month.kept]) lines.push({ day, text, chat: false });
    for (const [day, , text] of month.posts) lines.push({ day, text, chat: false });
  }
  const chats: Line[] = files ? myMessages(files).map(([day, , , text]) => ({ day, text, chat: true })) : [];
  const found = (all: Line[], signs: string[]) => [...signed(all.map(({ text }) => text), signs)].map((at) => all[at]);

  const deaths = new Map<string, Death[]>(); // each word of such a line
  const parted: (Line & { names: string[] })[] = [];
  for (const { day, text: wrote, chat } of [...found(lines, IN_MINE), ...found(chats, IN_CHATS)]) {
    const text = wrote.replace(/[’‘]/gu, "'");
    if ((chat ? IN_CHAT : A_DEATH).test(text)) {
      const line = { day, died: deathIn(text), farewell: chat ? null : farewellIn(text) };
      if (line.died || line.farewell) for (const word of new Set(wordsOf(text).map(fold))) {
        const list = deaths.get(word);
        if (list) list.push(line);
        else deaths.set(word, [line]);
      }
    }
    if (!(chat ? TOLD : PARTED).test(text)) continue;
    const ours = chat ? [text] : text.split(/(?<=[.!?;])\s+|\n+/u).filter((one) => PARTED.test(one) && !THEIRS.test(one) && (MINE.test(one) || BARE.test(one)));
    if (ours.length) parted.push({ day, text, chat, names: namesIn(ours.join(' ')) });
  }
  const loves: { day: string; names: string[] }[] = [];
  const partners: string[] = [];
  if (parted.length) for (const { date, title } of notes) {
    if (!OF_LOVE.test(title)) continue;
    loves.push({ day: date, names: namesIn(title) });
    const [, name] = WITH.exec(title) ?? [];
    if (name && !kinOf(name)) partners.push(fold(name));
  }

  // the Russian words of those lines by how they begin: a name has other endings there, or stands in the other alphabet
  const begin = new Map<string, string[]>();
  for (const word of deaths.keys()) {
    if (!ru.isCyrillic(word)) continue;
    const list = begin.get(word.slice(0, 2));
    if (list) list.push(word);
    else begin.set(word.slice(0, 2), [word]);
  }
  /** The words of those lines that may be this name. */
  const like = (name: string): string[] => {
    const low = fold(name);
    const same = deaths.has(low) ? [low] : [];
    if (!begin.size) return same;
    const there = inRussian(low);
    const stems = [there.slice(0, Math.max(2, there.length - 1)), DROPS.get(there)].filter((stem) => stem !== undefined);
    for (const stem of stems) for (const word of begin.get(stem.slice(0, 2)) ?? []) if (word !== low && word.startsWith(stem) && word.length <= there.length + 2) same.push(word);
    return same;
  };
  const answers = new Map<string, boolean>();
  const result: Over = {
    died(names, alive = '') {
      if (!deaths.size) return false;
      const words = names.map(wordOf);
      if (!words.some((word) => kinOf(word) !== null) && !names.some((name) => wordsOf(name).some((word) => like(word).length))) return false;
      const key = `${names.join('\n')}\n${alive}`;
      let is = answers.get(key);
      if (is === undefined) {
        const who = them(names);
        // as my lines write it: without a capital letter, or in the other alphabet with an ending of its own («Игоря» for Igor)
        for (const form of words.filter((word) => kinOf(word) === null && !ru.isCyrillic(word)).flatMap(like)) for (const one of CASES) who[one].add(form);
        const forms = new Set(formsOf(who));
        for (const form of forms) who.small.add(form);
        const about = new Set([...forms].flatMap((form) => deaths.get(form) ?? []));
        is = [...about].some((line) => addDays(endOf(line.day), SOON) >= endOf(alive || '0001-01-01') && (line.died?.(who) || line.farewell?.(forms)));
        answers.set(key, is);
      }
      return is;
    },
    ended(day, text) {
      if (!parted.length) return false;
      const names = namesIn(text);
      const love = OF_LOVE.test(text) && !wordsOf(text).some((word) => kinOf(word));
      return parted.some((end) => {
        if (end.day < day) return false;
        const same = share(names, end.names);
        // someone it names stays when the end was with another one; who isn't named may be anybody
        if (names.length && !same && (end.names.length || !love || (end.chat && !share(names, partners)))) return false;
        if (!names.length && !love) return false;
        return !loves.some((later) => later.day > end.day && (names.length ? share(names, later.names) : false));
      });
    },
  };
  had.set(life, { said: files?.replies ?? null, over: result });
  return result;
}

/** My words with a silent mark (same.ts: maybeGone) on everyone in my chats a line of mine says has died, by any name they go
 * by, so that they are kept out of what comes up by itself. Nothing of it is kept. The same object when there is no one. */
export function withDied(mine: Mine, life: Life, files: Pick<FileLife, 'replies' | 'said'> | null = null): Mine {
  const { died } = over(life, files);
  const out: Mine = {};
  for (const { name, group, last } of life.people) {
    if (group) continue;
    const kin = relationOf(said(mine, mineKey.personIs(name)) ?? '')?.kin;
    if (died([name, ...alsoCalled(mine, name), ...(kin ? [kin] : [])], last)) out[maybeGoneKey(name)] = 'yes';
  }
  return Object.keys(out).length ? { ...mine, ...out } : mine;
}
