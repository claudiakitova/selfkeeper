// A question with somebody's death in it, asked of something else: "what did Hugo say when Grandpa died", «когда умерла бабушка, что написал
// Глеб», "how did I feel after Grandpa died". The one who died is the one the words "when … died" name, and nobody else: to say of whoever is
// asked about that nothing tells of their death would hurt. And the time begins with that day: how I felt a year before says nothing.
//
// A death asked for outright is told by the line that says it, quoted with its day, also when it is an announcement or two years with a line
// between them (farewell.ts); where only something near it is there, that is shown, and nothing is told.
//
// And a line about a death, a bad illness or an accident isn't put beside a question that asks for something else (noHeavyNear).
//
// In English and Russian. Phone-only.

import { whatSaid } from './answers.ts';
import { birthdayIn } from './birthdays.ts';
import { careHidden, monthNumber, type Entry, type Marks } from './ask.ts';
import { contentOf, strongIn } from './closest.ts';
import { addDays, count, MONTH_NAMES, when } from './dates.ts';
import { calledIn, isFirstName, lossesFor, lossOf, sameName, someoneDied, type Loss, type Written } from './farewell.ts';
import { hushedIn } from './hushed.ts';
import { closeOne, kinOf } from './kin.ts';
import { OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { mineKey, said } from './mine.ts';
import { moodSaid, moodsWithin } from './moods.ts';
import { myNews } from './mynews.ts';
import { firstOf } from './names.ts';
import { nearest } from './nearest.ts';
import { aSecret } from './nohint.ts';
import { wroteTheyDied } from './over.ts';
import { whosIn } from './relatives.ts';
import { goneWhen } from './thisday.ts';
import { toldOf } from './told.ts';
import { tellsALoss } from './toldloss.ts';
import { chatSaysDied, linesOfDeath, saysDied, them } from './whose.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

const L = '\\p{L}';
const alone = (words: string) => `(?<!${L})(?:${words})(?!${L})`;

// ---------- "when Grandpa died", in any place of a question ----------

const WHO = "((?:my |our )?\\p{L}(?:[\\p{L}'-]*\\p{L})?(?: \\p{L}(?:[\\p{L}'-]*\\p{L})?){0,2}?)";
const WHO_RU = '((?:мо\\p{L}{1,3} |наш(?![её]?л)\\p{L}{0,3} )?\\p{L}[\\p{L}-]*(?: \\p{L}[\\p{L}-]*)?)';
const END = '(?=[,?!. ]|$)';
const DIED_ = "(?:(?:had |has |just )*(?:died|passed(?: away| on)?|was gone|dies))";
const DIED_RU = '(?:умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|уш[её]л из жизни|ушла из жизни|не стало)';
const DIES = new RegExp(`(?<!${L})(?:${DIED_}|${DIED_RU}|(?:смерти|похорон|ухода|потери))(?!${L})`, 'iu');
const CLAUSES: { is: RegExp; after: boolean }[] = [
  { is: new RegExp(`(?<!${L})(?:(?:right |just |soon |shortly )?after|since|once|the (?:day|week|month) after) (?:the day )?${WHO} ${DIED_}${END}`, 'iu'), after: true },
  { is: new RegExp(`(?<!${L})(?:(?:the|that) (?:day|night|morning|evening|week|time) )?(?:when|that) ${WHO} ${DIED_}${END}`, 'iu'), after: false },
  { is: new RegExp(`(?<!${L})(?:on )?(?:the|that) (?:day|night|morning|evening|week) ${WHO} ${DIED_}${END}`, 'iu'), after: false },
  { is: new RegExp(`(?<!${L})(?:after|since|following) ${WHO}(?:'s|s'?) (?:death|passing|funeral)${END}`, 'iu'), after: true },
  { is: new RegExp(`(?<!${L})(?:after|since) (?:losing|i lost|we lost) ${WHO}(?=[,?!.]|$)`, 'iu'), after: true },
  { is: new RegExp(`(?<!${L})(?:после того,? как|с тех пор,? как|как только|когда) (?:у меня |у нас )?${DIED_RU} ${WHO_RU}(?=[,?!. ]|$)`, 'iu'), after: false },
  { is: new RegExp(`(?<!${L})(?:после того,? как|с тех пор,? как|как только|в (?:тот |этот )?день,? когда|когда) ${WHO_RU} ${DIED_RU}${END}`, 'iu'), after: false },
  { is: new RegExp(`(?<!${L})(?:после|со дня|с|в день) (?:смерти|похорон|ухода|потери) ${WHO_RU}(?=[,?!. ]|$)`, 'iu'), after: true },
];
/** "how long was I sad after Grandpa": the death isn't said, and only of whom I lost it is one. */
const ONLY_AFTER = new RegExp(`(?<!${L})(?:after|since|после|без) (${L}[${L}'-]*(?: ${L}[${L}'-]*)?)[?!. ]*$`, 'iu');

/** What asks, in a sentence with a death in it: without any of it I only tell of it, «Лида умерла», "it's hard since Grandpa died". */
const ASKS = new RegExp(`[?]|(?<!${L})(?:when|what|which|who|whose|where|why|how|did|does|do|is|was|has|date|my moods?|когда|кто|что|чем|где|почему|отчего|как|как(?:ого|ой|ая|ое|ом|ую)|сколько|долго|ли|дат[аыуе]|мо[её] настроение)(?!${L})`, 'iu');
/** «Мне больно, что Лида умерла», "I can't believe that Grandpa died", «как же так»: the same words, and nothing is asked. */
const NO_ASK = new RegExp(`(?:,\\s*|(?<!${L})(?:больно|жаль|обидно|страшно|плохо|тяжело|грустно|верится|верю|знаю|понимаю)\\s+)(?:что|как)(?!${L})|(?<!${L})как же так(?!${L})`, 'giu');
/** Whether it is told, not asked: such words are held (lead.ts, mynews.ts), and no line is read back to me for them. */
export const onlyTells = (asked: string, life: LeadLife): boolean => tellsALoss(asked, knowsOf(life)) || ((!ASKS.test(asked.replace(NO_ASK, ' ')) || (!asked.includes('?') && myNews(asked) === 'hard')) && DIES.test(asked));
/** Whether a name is of somebody my lines say is gone, or of somebody I know. */
export const knowsOf = (life: LeadLife) => (name: string): 'lost' | 'known' | null => (life.died?.(name, '') || lossesFor(lossesIn(life), name).length ? 'lost' : life.people.some((one) => !one.group && sameName(firstOf(one.name), name)) ? 'known' : null);

export type Clause = { who: string; main: string; after: boolean };
/** "What day was it when Grandpa died" asks for the death itself. */
const ONLY_THE_DAY = /^(?:(?:and|so|а|и|ну|в|on|in|what|which|the|was|is|it|that|какая|какого|каком|какой|какое|это|было|была|был) )*(?:date|day|year|month|time|дата|день|число|числа|год|году|месяц|месяце)(?: (?:was|is|it|that|это|было|была|был))*$/iu;
/** Who died by a question that asks for something else about that time, and what it asks; null for "when did Grandpa die". */
export function deathClause(question: string): Clause | null {
  const its = clauseIn(question);
  return its && !ONLY_THE_DAY.test(its.main) ? its : null;
}
function clauseIn(question: string): Clause | null {
  const text = question.replace(/[’‘]/gu, "'").trim();
  for (const { is, after } of CLAUSES) {
    const found = is.exec(text);
    if (!found) continue;
    let who = found[1];
    // «когда умерла бабушка что написал Глеб»: the second word may be the question's own
    const words = who.split(' ');
    if (words.length > 1 && /^(?:что|как|где|кто|чем|какое|какой|какая|я|мне|ли|what|how|where|who|did|was|i)$/iu.test(words[words.length - 1])) who = words.slice(0, -1).join(' ');
    const main = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length - (found[1].length - who.length))}`.replace(/^[\s,]+|[\s,?!.]+$/gu, '').replace(/\s+/gu, ' ');
    if (!/^(?:he|she|they|it|i|we|he|the|он|она|они|я|мы)$/iu.test(who) && /\p{L}{2}/u.test(main.replace(/^(?:and|so|а|и|ну|the|in|on|at|around)$/iu, ''))) return { who, main, after };
  }
  return null;
}
/** Whether they are the one a clause says died: "Grandpa" and «дедушка», «Лида» and «Лиды». */
export function isWho(clause: Clause, name: string, mine: Mine_): boolean {
  const [words, theirs] = [clause.who, name].map((one) => one.split(/\s+/u).filter((word) => !/^(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3})$/iu.test(word)));
  const is = said(mine, mineKey.personIs(name)) ?? '';
  return words.some((word) => theirs.some((other) => sameName(word, other)) || (kinOf(word) !== null && [...theirs, ...is.split(/[\s,]+/u)].some((other) => kinOf(other) === kinOf(word))) || (closeOne(word) !== null && closeOne(is)?.role === closeOne(word)?.role));
}
type Mine_ = LeadLife['mine'];

// ---------- the day of it ----------

const plain = (text: string) => ru.fold(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** The line of mine that is `written`, as Ask knows it. */
function entryOf(written: Written, life: LeadLife): Entry | undefined {
  const start = plain(written.text).slice(0, 40).trim();
  return life.found.find((entry) => entry.day === written.day && (written.chat ? entry.kind === 'chat' : OWN.has(entry.kind) || entry.kind === 'calendar') && plain(entry.text).includes(start));
}
const lossesIn = (life: LeadLife): Loss[] => life.losses?.() ?? [];
const lastFrom = (name: string | null, life: LeadLife): string => (name && life.people.find((one) => one.name === name)?.last) || '';

type Then = { day: string; line: Entry | null };
/** The day somebody died, as far as my lines know it: what I marked, the line that says so, an announcement. */
function dayOf(who: string, life: LeadLife, marks: Marks): Then | null {
  const words = who.replace(/^(?:my|our|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) /iu, '');
  const [one] = whosIn(plainly(who).split(' '), life, marks).filter(({ me }) => !me);
  const name = one?.name ?? null;
  const whom = them([words, ...(name ? [name] : [])]);
  const line = linesOfDeath(life.found).find((entry) => entry.day.length === 10 && (entry.kind === 'chat' ? chatSaysDied(entry.text, whom) : saysDied(entry.text, whom))) ?? null;
  const loss = lossOf(lossesIn(life), who, lastFrom(name, life));
  const its = loss?.line && entryOf(loss.line, life);
  const marked = name ? goneWhen(said(life.mine, mineKey.personGone(name)) ?? '') ?? wroteTheyDied(life.mine, name)?.day ?? null : null;
  if (marked?.length === 10) return { day: marked, line: line ?? its ?? null };
  const last = lastFrom(name, life);
  if (line && !(last > addDays(line.day, 30)) && !(loss && loss.day < line.day)) return { day: line.day, line };
  return loss ? { day: loss.on ?? loss.day, line: its ?? line } : null;
}

// ---------- what somebody said then, how I was ----------

const SAID = /^(?:(?:and|so) )?what (?:did|had|has) (.+?) (?:say|said|write|written|tell|told|text|texted|send|sent|answer|reply|message)(?: (?:to )?(?:me|us))?(?: back)?$/iu;
const SAID_RU = /^(?:а |и )?что (?:мне |нам )?(?:(?:сказал|написал|говорил|писал|ответил|прислал)[аи]? (?:мне |нам )?(.+?)|(.+?) (?:мне |нам )?(?:сказал|написал|говорил|писал|ответил|прислал)[аи]?(?: мне| нам)?)$/iu;
const HOW = /^(?:(?:and|so) )?how (?:was|were|is|did) (.+?)(?: (?:doing|feeling|coping|holding up|taking it|cope|feel|take it|react))?$/iu;
const HOW_RU = /^(?:а |и )?как (?:(?:был[аи]?|чувствовал[аи]? себя|держал(?:ся|ась)|справлял(?:ся|ась)|пережил[аи]?|отреагировал[аи]?|дела(?: были)? у) (.+?)|(.+?) (?:был[аи]?|себя чувствовал[аи]?|держал(?:ся|ась)|справлял(?:ся|ась)|пережил[аи]?|отреагировал[аи]?)(?: это)?)$/iu;
const SAD = 'sad|down|low|depressed|grieving|griev\\p{L}*|mourn\\p{L}*|bad|cry|crying|upset|unhappy|okay|ok|happy|miserable|numb';
const MY_MOOD = new RegExp(`^(?:(?:and|so) )?(?:how (?:long|many (?:days|weeks|months)|much time|sad) (?:was|did|had|have|were) i (?:been |feel |felt |feeling )?(?:so )?(?:${SAD})?|how (?:did|have|had|was|were|am) i (?:feel|felt|feeling|been|doing|do|cope|coping|hold up|holding up)?|(?:how|what) (?:was|is|has|s|were) my moods?(?: been| like)?|was i (?:so )?(?:${SAD})(?: for long)?|my moods?)$`, 'iu');
const MY_MOOD_RU = /^(?:а |и )?(?:(?:сколько|как долго|долго ли)(?: времени| дней| недель| месяцев)? (?:я |мне )?(?:был[аои]? )?(?:груст|горева|плака|тоскова|печал|пережива|страда|плохо|тяжело)\p{L}*(?: я)?|как (?:я|мне) (?:себя |тогда )?(?:чувствовал[аи]?(?: себя)?|был[аои]?|жил(?:а|ось)?)|как я (?:держал(?:ся|ась)|справлял(?:ся|ась))|как(?:ое|им) (?:у меня |мо[её] )?(?:было )?(?:у меня |мо[её] )?настроение(?: у меня)?(?: было)?|(?:мо[её] )?настроение|(?:был[оа]? ли )?мне (?:было )?(?:грустно|плохо))$/iu;

const nothing = (russian: boolean, rest: Entry[] = []): Reply => ({ kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest, sure: true, settled: true } as Reply);
const DAYS = 3; // after it: whoever hears of it writes in these days
const LONGER = 14;

/** The answer to a question about the time somebody died, or null for any other question. */
export function whenLost(asked: string, life: LeadLife, marks: Marks): Reply | null {
  if (onlyTells(asked, life)) return null;
  const russian = ru.isCyrillic(asked);
  const old = ageAtEnd(asked, life, marks, russian);
  if (old) return old;
  const clause = clauseIn(asked) ?? onlyAfter(asked, life, marks);
  if (!clause) return null;
  // «в какой день это было, когда умерла Лида»: told here, before "what day" is read as today
  if (ONLY_THE_DAY.test(clause.main)) {
    const its = lossTold(clause.who, personOf(clause.who, life, marks) ?? null, life, russian, false);
    return its?.kind === 'answer' ? its : null;
  }
  const { main } = clause;
  const mood = (russian ? MY_MOOD_RU : MY_MOOD).test(main);
  const says = (russian ? SAID_RU : SAID).exec(main);
  const how = mood || says ? null : (russian ? HOW_RU : HOW).exec(main);
  const typed = says?.[1] ?? says?.[2] ?? how?.[1] ?? how?.[2] ?? null;
  if (!mood && !typed) return null;
  const then = dayOf(clause.who, life, marks) ?? theirLoss(clause.who, typed, life, marks);
  // "after the phone died" is nobody's death, and any other rule may tell it
  if (mood) return then ? moodAfter(then, life, careHidden(marks, asked, life.today), russian) : isPerson(clause.who, life, marks) ? nothing(russian) : null;
  const name = personOf(typed as string, life, marks);
  if (!name || marks.quiet.has(name) || isWho(clause, name, life.mine)) return null;
  if (!then) return null;
  const hide = careHidden(marks, asked, life.today);
  const from = clause.after && /(?<!\p{L})(?:day|morning|week) after(?!\p{L})/iu.test(asked) ? addDays(then.day, 1) : then.day;
  const between = (until: string) => life.found.filter((entry) => entry.kind === 'chat' && entry.day >= from && entry.day <= until && !hide?.(entry));
  const of = (entry: Entry) => { const told = toldOf(entry); return !!told && !told.group && (told.by === name || told.to === name); };
  const near = between(addDays(then.day, DAYS));
  const theirs = (entries: Entry[]) => entries.filter((entry) => of(entry) && toldOf(entry)?.by === name && toldOf(entry)?.words);
  // "how did Hugo take it" is told by what they wrote, as "what did they say"
  const wrote = says || /(?<!\p{L})(?:react|respond|take it|taking it|отреагировал[аи]?)(?!\p{L})/iu.test(main);
  const words = wrote ? [theirs(near), theirs(between(addDays(then.day, LONGER)))].find((one) => one.length) : undefined;
  if (words) return { kind: 'answer', say: phrase(words[0], russian), from: 'chats', lines: words.slice(1, 4), rest: [], sure: true, day: words[0].day };
  const rest = (wrote ? [] : between(addDays(then.day, LONGER)).filter(of)).slice(0, 3);
  return rest.length ? { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано. Вот сообщения тех дней.' : 'Nothing here says so outright. These are the messages of those days.', rest, sure: true, settled: true } as Reply : nothing(russian);
}
const isPerson = (who: string, life: LeadLife, marks: Marks): boolean => who.split(' ').some((word) => kinOf(word) !== null || closeOne(word) !== null || isFirstName(word) || (/^\p{Lu}/u.test(word) && !/^(?:My|The|Мо)/u.test(word))) || whosIn(plainly(who).split(' '), life, marks).some(({ me }) => !me);
/** The one of my chats a question calls so, also in the other alphabet: «эмма» is Emma. */
function personOf(typed: string, life: LeadLife, marks: Marks): string | undefined {
  const some = whosIn(plainly(typed).split(' '), life, marks).filter(({ me }) => !me);
  if (some.length > 1) return undefined;
  if (some[0]?.name || typed.includes(' ')) return some[0]?.name;
  const its = ru.typedName(typed);
  const alike = its ? life.people.filter(({ name, group }) => !group && ru.nameHasTyped(firstOf(name), its)) : [];
  return alike.length === 1 ? alike[0].name : undefined;
}
/** «Что сказал Глеб, когда умерла бабушка», when she was my wife and his grandmother: the loss they wrote to me about by that word. */
function theirLoss(who: string, typed: string | null, life: LeadLife, marks: Marks): Then | null {
  const kin = kinOf(who.split(' ').pop() ?? '');
  const name = kin && typed ? personOf(typed, life, marks) : undefined;
  if (!kin || !name) return null;
  for (const loss of lossesIn(life)) {
    const day = loss.on ?? loss.day;
    const wrote = life.found.some((entry) => entry.kind === 'chat' && entry.day >= day && entry.day <= addDays(day, DAYS) && toldOf(entry)?.by === name && ru.fold(toldOf(entry)?.words ?? '').split(/[^\p{L}]+/u).some((word) => word.length > 2 && kinOf(word) === kin));
    if (wrote) return { day, line: (loss.line && entryOf(loss.line, life)) ?? null };
  }
  return null;
}
const AGE = /^(?:and |so )?(?:how old (?:is|was|were|would) (.+?)(?: be)?|what age (?:is|was) (.+?)|at what age did (.+?) (?:die|pass(?: away)?))(?: (?:when|by the time) (?:(?:he|she|they)|my \p{L}+|\p{L}+) (?:died|passed(?: away)?))?$/iu;
const AGE_RU = /^(?:а |и )?(?:(?:сколько|скока) (?:было )?лет (?:было )?(.+?)|в каком возрасте (?:умер(?:ла)?|не стало) (.+?))(?:,? когда (?:он|она|его|е[её])? ?(?:умер(?:ла)?|не стало|скончал(?:ся|ась)))?$/iu;
/** "How old was Grandpa when he died", «сколько лет бабушке» of somebody who is gone: by the line that says it. */
function ageAtEnd(asked: string, life: LeadLife, marks: Marks, russian: boolean): Reply | null {
  const found = (russian ? AGE_RU : AGE).exec(asked.replace(/[?.!\s]+$/gu, ''));
  const who = found?.slice(1).find(Boolean);
  if (!who || who.split(' ').length > 3) return null;
  const [one, ...more] = whosIn(plainly(who).split(' '), life, marks);
  if (one?.me || more.length) return null;
  const { line } = endOf(who, one?.name ?? null, life, marks);
  return line ? { kind: 'answer', say: phrase(line, russian), from: line.kind === 'chat' ? 'chats' : 'mine', lines: [], rest: [], sure: true, ruled: true, day: line.day } as Reply : null;
}
function onlyAfter(asked: string, life: LeadLife, marks: Marks): Clause | null {
  const found = ONLY_AFTER.exec(asked.trim());
  if (!found) return null;
  const main = asked.slice(0, found.index).trim();
  if (!(ru.isCyrillic(asked) ? MY_MOOD_RU : MY_MOOD).test(main)) return null;
  return dayOf(found[1], life, marks) ? { who: found[1], main, after: true } : null;
}

/** My mood from that day on: of its month, or of the first of the next two in which I marked any; behind it the months after. */
function moodAfter(then: Then, life: LeadLife, hide: ReturnType<typeof careHidden>, russian: boolean): Reply {
  const rows = life.found.filter((entry) => entry.kind === 'mood' && !hide?.(entry) && entry.day.slice(0, 7) >= then.day.slice(0, 7)).sort((a, b) => (a.day < b.day ? -1 : 1)).slice(0, 4);
  const start = monthNumber(then.day);
  const own = life.found.filter((entry) => OWN.has(entry.kind) && !hide?.(entry) && entry.day > then.day && entry.day <= addDays(then.day, 45)).slice(0, 3);
  for (const row of rows) {
    const month = monthNumber(row.day);
    if (month - start > 2) break;
    const its = moodsWithin([row], then.day, `${row.day.slice(0, 7)}-31`);
    if (!its) continue;
    const on = russian ? ru.date(when(then.day)) : when(then.day);
    const what = then.line && then.line.kind !== 'chat' ? `${whatSaid(then.line, russian)}` : null;
    const lines = [...(then.line ? [then.line] : []), ...rows.filter((one) => one.day >= row.day && monthNumber(one.day) - start <= 3)];
    const say = russian
      ? `${what ? `${upper(what)}: ${on}. ` : ''}${upper(ru.monthLabel(month))} в дневнике настроения: ${its.days} ${ru.plural(its.days, 'день', 'дня', 'дней')}, ${moodSaid(its, true)}.`
      : `${what ? `Around ${what} (${on}), my` : 'My'} mood was ${moodSaid(its)}: I marked it on ${count(its.days, 'day')} in ${MONTH_NAMES[month % 12]} ${Math.floor(month / 12)}.`;
    return { kind: 'answer', say, from: 'moods', lines, rest: own, sure: true, day: then.day };
  }
  return nothing(russian, own);
}
const upper = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// ---------- a death asked for, and how old they were ----------

/** The line that says outright that they died, where "died" with their name stands nowhere (known.ts), or what is near it and no answer.
 * `besides`: something else was asked about that time. Null when no line of mine tells of such a loss. */
export function lossTold(who: string, name: string | null, life: LeadLife, russian: boolean, besides: boolean): Reply | null {
  const loss = lossOf(lossesIn(life), who, lastFrom(name, life));
  if (!loss) return null;
  const line = loss.line && entryOf(loss.line, life);
  if (line && !besides) return { kind: 'answer', say: phrase(line, russian), from: line.kind === 'chat' ? 'chats' : 'mine', lines: [], rest: [], sure: true, ruled: true, day: line.day } as Reply;
  const rest = loss.lines.flatMap((one) => entryOf(one, life) ?? []).slice(0, 3);
  return rest.length ? { kind: 'unknown', why: russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest, sure: true, settled: true } as Reply : null;
}

/** An age in a line about somebody's end: "She was 88", «ей было 91», "1931-2020". */
const AGED = new RegExp(`(?<!${L})(?:(?:he|she|they) (?:was|were|turned|made it to) (?:only |just |almost |nearly )?\\d{2,3}(?!\\d| ?(?:%|am|pm|km|kg|lbs|miles|minutes|hours|days|weeks|months|pounds|degrees|years (?:together|married|with)))|aged? \\d{2,3}(?!\\d)|at (?:the age of )?\\d{2,3}(?=[.,!;)]|$)|(?:ей|ему|им) (?:было |исполнилось )?(?:всего |почти )?\\d{2,3}(?!\\d| ?(?:%|км|кг|минут|час|дн|недел|месяц))|на \\d{2,3}-?м году|в (?:возрасте )?\\d{2,3} (?:лет|года?)(?!${L}))|(?:1[89]|20)\\d\\d ?[-\\u2013\\u2014] ?(?:\\d\\d?\\.\\d\\d?\\.)?(?:19|20)\\d\\d(?!\\d)`, 'iu');
/** Whether somebody is gone by what I marked or wrote, and the line that says how old they were then. */
export function endOf(who: string, name: string | null, life: LeadLife, marks: Marks): { gone: boolean; line: Entry | null } {
  const words = who.replace(/^(?:my|our|the|мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) /iu, '');
  const whom = them([words, ...(name ? [name] : [])]);
  const last = lastFrom(name, life);
  const told = linesOfDeath(life.found).filter((entry) => (entry.kind === 'chat' ? chatSaysDied(entry.text, whom) : saysDied(entry.text, whom)) && !(last > addDays(entry.day.padEnd(10, '-28').slice(0, 10), 30)));
  const loss = lossOf(lossesIn(life), who, last);
  const lines = [...told, ...(loss?.lines ?? []).flatMap((one) => entryOf(one, life) ?? [])];
  return { gone: (!!name && marks.gone.has(name)) || lines.length > 0, line: lines.find(({ text }) => AGED.test(text)) ?? null };
}

// ---------- what isn't put beside a question of something else ----------

/** What nobody wants to read under a question about the dog: a death, a bad illness, an accident. */
const HARD = new RegExp(alone('passed away|(?:his|her|their|my \\p{L}+(?:\'s)?) death|funeral|burial|cremated|chemo|tumou?r|cancer|heart attack|(?:a|the|his|her|my) stroke|coma|overdose|intensive care|ambulance|(?:car|bike|motorcycle|road) (?:crash|accident)|no longer with us|rest in peace|соболезновани\\p{L}*|онколог\\p{L}*|опухол\\p{L}*|химиотерапи\\p{L}*|скончал\\p{L}+|похорон\\p{L}*|поминк\\p{L}*|не стало|смерт(?:ь|и|ью)|инфаркт\\p{L}*|инсульт\\p{L}*|реанимаци\\p{L}+|скорую|скорая помощь|попал[аи]? в аварию'), 'iu');
/** What is written to somebody in those days. */
const SO_SORRY = /(?<!\p{L})(?:sorry|condolences|thinking of you|жаль|соболезн\p{L}*|держись|крепись|держитесь|крепитесь)(?!\p{L})/iu;
/** A question that does ask for it, or for a hard time, or for the last of something. */
const ASKS_IT = new RegExp(alone(`die|died|dies|dying|dead|deaths?|pass(?:ed)?(?: away)?|passing|gone|funerals?|buried|bury|graves?|cemetery|lost|lose|loss|miss(?:ed|ing)?|grie[fv]${L}*|mourn${L}*|sick|ill|illness|disease|hospitals?|doctors?|surger${L}*|operations?|health${L}*|heart|attack|stroke|cancer|accidents?|crash${L}*|ambulance|emergency|hard(?:est)?|worst|bad|sad${L}*|cr(?:y|ied|ying)|scar${L}+|afraid|difficult|last|final|happen(?:ed|s)?|goodbye|alive|hurt|pain|stairs|service|старост${L}*|умер${L}*|умир${L}*|скончал${L}*|погиб${L}*|похорон${L}*|хорон${L}*|мертв${L}*|мёртв${L}*|смерт${L}*|кладбищ${L}*|могил${L}*|поминк${L}*|потеря${L}*|скуча${L}*|гор(?:е|ю|евал${L}*)|бол(?:ел|езн|ен|ит|ь)${L}*|заболе${L}*|больниц${L}*|врач${L}*|здоров${L}*|операци${L}*|инфаркт${L}*|инсульт${L}*|сердц${L}*|скор(?:ая|ую)|авари${L}*|тр(?:удн|уден)${L}*|тяж[её]л${L}*|худш${L}*|плохо${L}*|груст${L}*|плака${L}*|страшн${L}*|последн${L}*|случил${L}*|произошл${L}*|проща${L}*|прост(?:ил|ить)${L}*|жива?|не стало|годовщин${L}*|помн${L}*|вспомин${L}*|remember${L}*|memor${L}*|anniversar${L}*`), 'iu');
const BURIED = /похорон|хоронил|кладбищ|могил|(?<!\p{L})(?:buried|bury|burial|grave|cemetery|laid to rest)(?!\p{L})/iu;
/** A time it names: what is there then is there. */
const A_TIME = /(?<!\d)(?:19|20)\d\d(?!\d)|\d{1,2} (?:january|february|march|april|may|june|july|august|september|october|november|december|января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)|(?:january|february|march|april|may|june|july|august|september|october|november|december) \d/iu;
/** "Married 43 years": how long, in a note of that day. */
const HOW_LONG = /(?<!\p{L})(?:how (?:long|many years)|сколько (?:лет|времени)|как долго)(?!\p{L})/iu;
const YEARS_LONG = /[\p{L}\d] (?:years|лет|года?)(?!\p{L})/iu;

/** Whether a line tells of a death, a bad illness or an accident, or is of the days somebody died. */
export function grimIn(life: LeadLife): (entry: Entry) => boolean {
  const losses = lossesIn(life);
  const ofLoss = new Set(losses.flatMap(({ lines }) => lines.filter(({ chat }) => !chat).map(({ day, text }) => `${day} ${plain(text).slice(0, 14)}`)));
  const ofChats = new Set(losses.flatMap(({ lines }) => lines.filter(({ chat }) => chat).map(({ day, text }) => `${day} ${plain(text).slice(0, 14)}`)));
  const consoles = (entry: Entry) => entry.kind === 'chat' && (ofChats.has(`${entry.day} ${plain(toldOf(entry)?.mine ?? '').slice(0, 14)}`) || (SO_SORRY.test(entry.text) && losses.some(({ day }) => entry.day >= day && entry.day <= addDays(day, LONGER))));
  return (entry) => consoles(entry) || HARD.test(entry.text) || someoneDied(entry.text) || (entry.kind !== 'chat' && ofLoss.has(`${entry.day} ${plain(entry.text).slice(0, 14)}`));
}
/** "What happened on this day" asks for no day by its name. */
const THIS_DAY = /(?<!\p{L})(?:(?:on )?this (?:day|date)|в этот (?:же )?день|today in (?:other|past|previous|earlier) years)(?!\p{L})/iu;
const WHO_IS = /(?<!\p{L})(?:who|whos|name|named|called|кто|зовут|звали|имя)(?!\p{L})/iu;
const A_PRESENT = /(?<!\p{L})(?:gifts?|presents?|what (?:does|do|would|should|to|can) .*(?:like|want|get|give|buy)|что .*(?:любит|нравится|хочет)|подар\p{L}*)(?!\p{L})/iu;
const A_BIRTHDAY = /birthday|рождени|(?<!\p{L})др(?!\p{L})/iu;

/** The reply without such lines beside it, and with the next near ones in their place. A line that has what the question asks for stays, and so
 * does one that is the answer. */
export function noHeavyNear(asked: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if ((reply.kind !== 'unknown' && reply.kind !== 'answer') || !(reply.rest.length || (reply.kind === 'answer' && (reply.lines.length || !reply.sure)))) return reply;
  const buried = BURIED.test(asked) ? reply.rest.filter(({ text }) => BURIED.test(text)) : [];
  if (buried.length) return { ...reply, rest: [...buried, ...reply.rest.filter((entry) => !buried.includes(entry))] }; // "where is Grandpa buried"
  const day = THIS_DAY.test(asked);
  if (!day && (ASKS_IT.test(asked) || A_TIME.test(asked) || deathClause(asked))) return reply;
  const group = hushedIn(asked);
  if (group.has('death') || group.has('illness')) return reply;
  const losses = lossesIn(life);
  const names = new Set(losses.flatMap(calledIn).map(ru.fold));
  const words = plainly(asked).split(' ');
  const content = contentOf(words.filter((word) => !names.has(ru.fold(word)) && !kinOf(word) && !closeOne(word) && !losses.some((loss) => loss.names.some((name) => sameName(name, word)))).join(' '));
  if (!content.length && !/^(?:where|why|when|what|где|куда|почему|зачем|когда|что)(?!\p{L})/iu.test(asked.trim())) return reply; // only who they are: "how is Grandpa"
  const grim = grimIn(life);
  // «как звали мою жену»: the line of her farewell may be the only one with her name
  const whose = WHO_IS.test(asked) ? words.filter((word) => kinOf(word) !== null || closeOne(word) !== null) : [];
  const heavy = (entry: Entry): boolean => {
    if (!grim(entry)) return false;
    if (day) return true;
    if (HOW_LONG.test(asked) && YEARS_LONG.test(entry.text)) return false;
    if (whose.length && entry.text.split(/[^\p{L}]+/u).some((word) => whose.some((one) => (kinOf(one) !== null && kinOf(one) === kinOf(word)) || (closeOne(one) !== null && closeOne(one)?.role === closeOne(word)?.role)))) return false;
    const has = strongIn(content, entry.text);
    return !content.length || (has < content.length && has < 2);
  };
  // the birthday of whoever has passed away isn't put beside the ones to come, unless I ask for theirs
  const bornIn = (entry: Entry) => (entry.kind === 'chat' ? null : birthdayIn({ day: entry.day, kind: entry.kind, text: entry.text }, () => false)?.who ?? null);
  const theirs = (entry: Entry): boolean => {
    if (!A_BIRTHDAY.test(asked) || !A_BIRTHDAY.test(entry.text)) return false;
    const who = bornIn(entry);
    if (who === 'me') return false;
    if (who && life.died) return !words.some((one) => who.split(' ').some((word) => sameName(one, word))) && life.died(who, '', entry.day.slice(5));
    return ofTheirs(toldOf(entry) ? `${toldOf(entry)?.words ?? ''} ${toldOf(entry)?.mine ?? ''}` : entry.text);
  };
  const ofTheirs = (text: string) => losses.some((loss) => text.split(/[^\p{L}]+/u).some((word) => word.length > 2 && !words.some((one) => sameName(one, word)) && (loss.names.some((name) => sameName(name, word)) || (loss.kin !== null && !loss.another && kinOf(word) === loss.kin))));
  // and what somebody told me in trust stands beside no question about presents or what they like (nohint.ts)
  const trusted = (entry: Entry) => A_PRESENT.test(asked) && aSecret(toldOf(entry)?.words ?? '');
  const fits = (entry: Entry) => !heavy(entry) && !theirs(entry) && !trusted(entry);
  const more = (some: Entry[], most: number) => {
    const had = new Set(some);
    for (const { entry } of nearest(asked, life, marks, 12)) if (some.length < most && !had.has(entry) && fits(entry)) some.push(entry);
    return some;
  };
  // «grandpa», all I wrote in my diary that day, is no answer to "where did I go with Grandpa"
  const told = reply.kind === 'answer' && !reply.sure && losses.length ? losses.flatMap(({ lines }) => lines.flatMap((one) => entryOf(one, life) ?? [])).find((entry) => heavy(entry) && reply.say === phrase(entry, ru.isCyrillic(asked))) : undefined;
  const rest = reply.rest.filter(fits);
  if (told) return { kind: 'unknown', why: ru.isCyrillic(asked) ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.', rest: more(rest, 3), sure: true };
  // of the lines under an answer the one it is told by stays
  const lines = reply.kind === 'answer' ? reply.lines.filter((entry) => !heavy(entry) || plain(reply.say).includes(plain(toldOf(entry)?.words || toldOf(entry)?.mine || entry.text.split(': ')[0]).slice(0, 30).trim())) : [];
  if (rest.length === reply.rest.length && (reply.kind !== 'answer' || lines.length === reply.lines.length)) return reply;
  if (reply.kind === 'answer') return { ...reply, lines, rest };
  return { ...reply, rest: more(rest, reply.rest.length) };
}
