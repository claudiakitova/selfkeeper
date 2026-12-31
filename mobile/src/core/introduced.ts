// "Who is Tamara?" when she has no chat with me and is only named in my lines and in what people wrote: the line that introduces her
// ("he has a daughter, Tamara", «девочка, 3400, Вероника»), and how often she comes up. Before, the answer was any line with a name like
// hers in it, a dog of somebody called Nika or a fishing trip. And "What's the name of Leo's daughter?": the line that says so, never a
// word about a daughter of mine.
//
// In English and Russian. Phone-only.

import { placeAsked, sameName, tellable, tidy } from './again.ts';
import { careHidden, type Entry, type Marks } from './ask.ts';
import { when } from './dates.ts';
import { kinOf } from './kin.ts';
import { kindsOf } from './kinds.ts';
import { phrase, type LeadLife, type Reply } from './lead.ts';
import * as ru from './words.ts';
import { kinAsked } from './whokin.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const NAME = "(?<x>\\p{L}[\\p{L}'-]+(?: \\p{L}[\\p{L}'-]+)?)";
const WHO = [re(`(?:who(?:'s| is| was| are)|do i know(?: anyone (?:named|called))?|(?:do you know )?who) (?:this |that )?${NAME}`), re(`${NAME}, who(?: is| was)?(?: (?:it|that|he|she|this))?`)];
const WHO_RU = [re(`(?:кто (?:так(?:ой|ая|ие)|это|был|была)(?: так(?:ой|ая|ие))?|что за) ${NAME}`), re(`${NAME},? (?:это )?кто(?: (?:это|такой|такая))?`)];

/** What somebody is to somebody, or an animal is, as a line that introduces them says it. */
const ROLE = /(?<!\p{L})(?:daughters?|sons?|kids?|child(?:ren)?|baby|girl|boy|husband|wife|mom|mum|mother|dad|father|sister|brother|cousin|aunt|uncle|niece|nephew|grand\p{L}+|friend|buddy|neighbou?r|boss|manager|coworker|co-worker|colleague|teacher|coach|doctor|dentist|therapist|landlord|landlady|roommate|girlfriend|boyfriend|fianc[eé]e?|cat|kitten|(?<!hot )dog|pup(?:py)?|parrot|named|called|name(?:'s|’s| is)|introduc\p{L}+|дочь|дочк\p{L}+|дочер\p{L}+|сын\p{L}{0,3}|девочк\p{L}+|мальчик\p{L}*|муж\p{L}{0,2}|жен[аеыу]|жену|мам[аеуы]|пап[аеуы]|сестр\p{L}+|брат\p{L}{0,2}|т[её]т[яеиюь]\p{L}*|дяд[яеию]|племянни\p{L}+|внуч\p{L}+|внук\p{L}*|подруг\p{L}+|друг\p{L}{0,2}|сосед\p{L}*|начальни\p{L}+|коллег\p{L}+|учитель\p{L}*|тренер\p{L}*|врач\p{L}*|кот|кота|кошк\p{L}+|кот[её]н\p{L}+|собак\p{L}+|щен\p{L}+|зовут|назвал\p{L}*|родил\p{L}*|познаком\p{L}+)(?!\p{L})/iu;
const OWN = kindsOf(['my note', 'my line', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story', 'calendar']);

/** A name in any case it stands in: «Тамарой», "Tamara's". */
function named(name: string): RegExp {
  const parts = name.split(' ').map((one) => {
    if (!ru.isCyrillic(one)) return `${one}(?:['’]?s)?`;
    const stem = one.replace(/[аяийоьуюеы]+$/u, '');
    return stem.length < 2 ? one : `${stem.replace(/[её]/gu, '[её]')}(?:а|я|ы|и|е|у|ю|ой|ей|ою|ею|ом|ем|ём|ия|ии|ию|ией|ий|ь|й)?`;
  });
  return new RegExp(`(?<!\\p{L})${parts.join(' ')}(?![\\p{L}\\p{N}])`, 'iu'); // "Buster123" is a password, and names nobody
}

export const PATRONYMIC = /(?<!\p{L})\p{L}{2,}(?:овн|евн|ичн)(?:а|ы|е|у|ой)(?!\p{L})|(?<!\p{L})\p{L}{2,}(?:ович|евич|ьич)(?:а|у|ем|е)?(?!\p{L})/iu;
const day = (entry: Entry, russian: boolean) => (russian ? ru.date(when(entry.day)) : when(entry.day));
const answer = (say: string, entry: Entry, lines: Entry[]): Reply => ({ kind: 'answer', say, from: entry.kind === 'chat' ? 'chats' : entry.kind === 'calendar' ? 'calendar' : 'mine', lines, rest: [], sure: true });

/** What is said in a line, without who wrote it to whom: «Me to Оля сестра: “…”» names no sister. */
const body = (entry: Entry): string => (entry.kind === 'chat' ? entry.text.replace(/^(?:Me to )?[^“”]*?: (?=“)/u, '') : entry.text);
/** Who wrote a line in a group: "Nora Berg in Book club: “…”" */
const inGroup = (entry: Entry): RegExpExecArray | null => (entry.kind === 'chat' ? /^(?!Me to )([^“”]+?) in ([^“”]+?): “(.*?)”/su.exec(entry.text) : null);

/** The lines with a name in them, read once for the name: a question is asked in several ways, and each looks for it. */
function naming(name: string, is: RegExp, found: Entry[]): Entry[] {
  let had = NAMED.get(found);
  if (!had) NAMED.set(found, (had = new Map()));
  let its = had.get(name);
  if (!its) had.set(name, (its = found.filter((entry) => (entry.kind === 'chat' || OWN.has(entry.kind)) && is.test(entry.text))));
  return its;
}
const NAMED = new WeakMap<Entry[], Map<string, Entry[]>>();
/** Somebody my lines name and no chat of mine is with. */
export function introduced(question: string, life: LeadLife, marks: Marks): Reply | null {
  if (kinAsked(question)) return null; // "who is my son" is nobody called Son
  const russian = ru.isCyrillic(question);
  const q = tidy(question);
  const x = (russian ? WHO_RU : WHO).map((one) => one.exec(q)?.groups?.x).find(Boolean)?.replace(/^(?:my|the|мой|моя|мои) /u, '');
  if (!x || x.length < 3 || /^(?:i|me|you|he|she|they|we|it|this|that|there|я|ты|он|она|они|мы|вы|это|здесь|там)(?: |$)/u.test(x)) return null;
  const parts = x.split(' ');
  // "who are my neighbors" asks for people, and is no name
  if (parts.some((word) => /^(?:neighbou?rs?|co-?workers?|colleagues?|friends?|roommates?|boss(?:es)?|landlords?|teachers?|doctors?|сосед\p{L}*|коллег\p{L}*|друз\p{L}*|подруг\p{L}*|начальни\p{L}*|учител\p{L}*)$/u.test(word))) return null;
  if (kinOf(x) !== null || parts.some((word) => kinOf(word) !== null || ru.COMMON.has(word) || ru.ORDINARY.has(word)) || placeAsked(x).known.length) return null;
  // «Елена Павловна» is no Lena of my chats
  const father = PATRONYMIC.test(parts[1] ?? '');
  if (life.people.some(({ name, group }) => !group && (father ? PATRONYMIC.test(name) && sameName(name, x) : sameName(name, x) || sameName(name.split(' ')[0], x)) && ru.withoutWhose(name) !== '')) return null;
  const is = named(x);
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const lines = naming(x, is, life.found).filter((entry) => entry.day <= life.today && !hide?.(entry) && tellable(life, entry.text)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // somebody who writes in a group I am in, by the name they have there
  const theirs = lines.filter((entry) => { const by = inGroup(entry)?.[1]; return !!by && is.test(ru.withoutWhose(by) ?? by); }); // «Анна мама Гоши» isn't Gosha
  const group = theirs.length ? inGroup(theirs[theirs.length - 1])! : null;
  if (group && theirs.every((entry) => inGroup(entry)![1] === group[1])) {
    const [last] = theirs.slice(-1);
    const say = russian
      ? `${group[1]} пишет в чате «${group[2]}»: здесь ${theirs.length} ${ru.plural(theirs.length, 'такая строка', 'такие строки', 'таких строк')}, последняя ${day(last, true)}: «${group[3]}»`
      : `${group[1]} writes in the group “${group[2]}”: ${theirs.length} ${theirs.length === 1 ? 'line' : 'lines'} here, the last on ${day(last, false)}: “${group[3]}”`;
    return answer(say, last, theirs.slice(-4, -1).reverse());
  }
  const told = lines.filter((entry) => is.test(body(entry)));
  if (!told.length) return null;
  const near = (text: string) => { const at = is.exec(text)!; return ROLE.test(text.slice(Math.max(0, at.index - 32), at.index + at[0].length + 24)); };
  const first = told.find((entry) => near(body(entry))) ?? told[0];
  const last = lines[lines.length - 1];
  const title = x.replace(/(?<!\p{L})\p{L}/gu, (letter) => letter.toUpperCase());
  const more = lines.length < 2 ? '' : russian ? ` Имя «${title}» есть здесь в ${lines.length} ${ru.plural(lines.length, 'строке', 'строках', 'строках')}, последний раз ${day(last, true)}.` : ` ${title} comes up in ${lines.length} lines here, the last on ${day(last, false)}.`;
  return answer(`${phrase(first, russian)}${more}`, first, lines.filter((one) => one !== first).slice(-3).reverse());
}

const KIN = "(?:husband|wife|daughter|son|sister|brother|mom|mum|mother|dad|father|boyfriend|girlfriend|partner|kid|child|baby|dog|cat)";
const THEIR = [re(`(?:what(?:'s| is| was) (?:the )?name of |who(?:'s| is| was) )${"(?<who>\\p{L}[\\p{L}-]+)'?s"} (?<role>${KIN})`), re(`what(?:'s| is| was) ${"(?<who>\\p{L}[\\p{L}-]+)'?s"} (?<role>${KIN})(?:'?s)?(?: name| called| named)`)];
const KIN_RU = '(?:муж|жен|дочь|дочер|дочк|сын|сестр|брат|мам|пап|парн|девушк|реб[её]нк|дет|собак|кошк|кот)\\p{L}{0,3}';
const THEIR_RU = [re(`(?:как (?:зовут|звать|звали)|кто) (?<role>${KIN_RU}) (?<who>\\p{L}{3,})`), re(`как (?<who>\\p{L}{3,}) (?<role>${KIN_RU}) зовут`)];
const ROLE_RU: [RegExp, string][] = [[/^муж/u, 'муж\\p{L}{0,3}'], [/^жен/u, 'жен\\p{L}{1,2}'], [/^доч/u, 'доч\\p{L}+'], [/^сын/u, 'сын\\p{L}{0,3}'], [/^сестр/u, 'сестр\\p{L}+'], [/^брат/u, 'брат\\p{L}{0,2}'], [/^мам/u, 'мам\\p{L}{1,2}'], [/^пап/u, 'пап\\p{L}{1,2}'], [/^парн/u, 'пар(?:ень|н\\p{L}{1,2})'], [/^девушк/u, 'девушк\\p{L}+'], [/^(?:ребенк|дет)/u, '(?:реб[её]н\\p{L}+|дет\\p{L}+|сын\\p{L}{0,3}|доч\\p{L}+)'], [/^собак/u, '(?:собак\\p{L}+|п[её]с\\p{L}*|щен\\p{L}+)'], [/^к/u, 'ко(?:т|та|шк\\p{L}+)']];

/** "What's Leo's daughter's name?" asks about a daughter of theirs: null when it asks something else. */
export function theirKin(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const q = tidy(question);
  const found = (russian ? THEIR_RU : THEIR).map((one) => one.exec(q)?.groups).find(Boolean);
  if (!found || /^(?:my|our|мо\p{L}{1,2}|наш(?![её]?л)\p{L}*|мен[яе]|у)$/u.test(found.who) || (kinOf(found.who) !== null && !russian)) return null;
  const { who, role } = found;
  const it = new RegExp(`(?<!\\p{L})(?:${russian ? (ROLE_RU.find(([one]) => one.test(role))?.[1] ?? role) : `${role}s?`})(?!\\p{L})`, 'iu');
  const them = named(who);
  const chat = life.people.find(({ name, group }) => !group && sameName(name.split(' ')[0], who))?.name ?? null;
  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const lines = life.found.filter((entry) => (entry.kind === 'chat' || OWN.has(entry.kind)) && entry.day <= life.today && it.test(body(entry)) && !hide?.(entry) && tellable(life, entry.text)).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // "his name is Leo, he has a daughter Tamara", or Leo himself: "my daughter Tamara"
  const say = (text: string) => (/^(.+?): “(.*?)”/su.exec(text) ?? []) as string[];
  const theirs = lines.filter(({ kind, text }) => (kind === 'chat' && chat !== null && say(text)[1] === chat ? /(?<!\p{L})(?:my|our|мо[йяеи]\p{L}{0,2}|наш(?![её]?л)\p{L}*)(?!\p{L})/iu.test(say(text)[2]) && it.test(say(text)[2]) : them.test(kind === 'chat' ? text.replace(/^(?:Me to )?[^“”]*?: (?=“)/u, '') : text)));
  const first = theirs[0];
  if (first) return answer(phrase(first, russian), first, theirs.slice(1, 4));
  return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true };
}
