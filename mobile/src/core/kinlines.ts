// "How is Dad?" when he has no chat of his own, and "When was Dad discharged?": what my chats say about my own father is in my mother's
// messages and my sister's, and in what I wrote. In everybody else's "Dad" is another man: a friend's, a classmate's, and in my son's
// messages he is my ex-husband. And "What's my blood pressure?" is not told by my mother's.
//
// In English and Russian. Phone-only.

import { sameName, tellable, tidy } from './again.ts';
import { careHidden, linesWith, words, type Entry, type Marks } from './ask.ts';
import { addDays } from './dates.ts';
import { kinOf, kinWords } from './kin.ts';
import { dateOf, OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import { firstOf } from './names.ts';
import { isMyChild } from './oneplace.ts';
import { readSaid } from './said.ts';
import { saysDied, tellsOfDeath, them } from './whose.ts';
import * as ru from './words.ts';

export type Told = { by: string | null; to: string | null; group: string | null; words: string; mine: string };
/** Who wrote a line of my chats, to whom, and what I answered. */
/** What CHAT finds, by looking for its marks: a long life has tens of thousands of these lines, and one question reads them several times. */
function theirsAndMine(text: string): [by: string, theirs: string, mine: string] | null {
  if (!text.endsWith('”')) return null;
  const mine = text.lastIndexOf('” Me: “');
  if (mine < 0) return null;
  const theirs = text.indexOf(': “', 1);
  return theirs < 0 || theirs + 3 > mine || /[\n\r\u2028\u2029]/u.test(text) ? null : [text.slice(0, theirs), text.slice(theirs + 3, mine), text.slice(mine + 7, -1)];
}
export function toldIn(text: string): Told | null {
  const both = theirsAndMine(text);
  if (both) {
    const [by, group] = both[0].split(/ in (.+)/su);
    return { by, to: null, group: group ?? null, words: both[1], mine: both[2] };
  }
  const one = readSaid(text);
  return one && { ...one, words: one.by === null ? '' : one.words, mine: one.by === null ? one.words : '' };
}

const NEWS = 2 * 365; // days: an older line is no news of anybody
const PARENTS = new Set(['Mom', 'Dad']);
const NEAR = new Set(['Mom', 'Dad', 'Sister', 'Brother', 'Grandma', 'Grandpa']);
const YOURS = /(?<!\p{L})(?:your|ur|тво\p{L}+|ваш\p{L}*)\s+(?:\p{L}+\s+)?$/iu;
const THEIRS = /(?<!\p{L})(?:his|her|their|\p{L}+['’]s|его|е[её]|их|чей|чья)\s+(?:\p{L}+\s+)?$/iu;

/** Whether a piece of text has that family word for my own one. `family`: my mother or my sister says it. */
function mineIn(text: string, kin: Set<string>, family: boolean, me: boolean, children: string[]): boolean {
  if (children.length && text.split(/[^\p{L}]+/u).some((word) => children.some((name) => word.length > 2 && sameName(word, firstOf(name))))) return false;
  for (const found of text.matchAll(/\p{L}+/gu)) {
    if (!kin.has(found[0].toLowerCase().replace(/ё/gu, 'е'))) continue;
    const before = text.slice(0, found.index);
    const after = text.slice(found.index + found[0].length);
    // "Dad's watch" is about the watch, "Dad's home" about him
    if (/^['’]s(?!\s+(?:in|at|ok|okay|fine|good|home|not|been|doing|got|back|here|sick|better|still|on|out|asleep|\p{L}+ing)(?!\p{L}))/iu.test(after)) continue;
    if (THEIRS.test(before) || /^\s+(?:of\s|\p{Lu}\p{Ll}+[аяыи](?!\p{L}))/u.test(after)) continue; // «папа Ники»
    if (YOURS.test(before) ? !me : me || family) return true;
  }
  return false;
}

/** The lines of my life about my own father, mother or grandparent, the newest first. Theirs too, when they write about themselves. */
export function linesOf(kin: string, life: LeadLife, hide: ((entry: Entry) => boolean) | null): Entry[] {
  const forms = new Set(kinWords(kin).filter((word) => !/^[a-z]+s$/u.test(word) || /^(?:gramps|pops)$/u.test(word))); // "dads watch" is a watch
  const children = life.people.filter(({ name, group }) => !group && !NEAR.has(kinOf(firstOf(name)) ?? '') && isMyChild(name, life)).map(({ name }) => name);
  // two of each: my mother's mother is not my mother-in-law's word for hers, but a parent and a sister mean the same ones
  const isFamily = (name: string) => { const one = kinOf(firstOf(name)) ?? name.split(' ').map(kinOf).find((each) => each !== null) ?? null; return one !== null && NEAR.has(one) && (PARENTS.has(kin) ? !/^Grand/u.test(one) : true) && one !== kin; };
  const itself = (name: string) => kinOf(firstOf(name)) === kin;
  // by the index only the lines with one of those words in them, and what they wrote themselves
  const stems = new Set([...forms, ...life.people.filter(({ name }) => itself(name)).map(({ name }) => firstOf(name))].flatMap((word) => words(word)));
  return [false, true].flatMap((chats) => linesWith(life.found, stems, chats))
    .filter((entry) => {
      if (entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) return false;
      if (entry.kind !== 'chat') return OWN.has(entry.kind) && !entry.text.includes('?') && mineIn(entry.text, forms, false, true, children);
      const told = toldIn(entry.text);
      if (!told) return false;
      const whom = told.by ?? told.to;
      if (whom && children.includes(whom)) return false;
      const asks = (text: string) => /\?|^(?:мам|мама|mom)?,?\s*(?:как|how)(?!\p{L})/iu.test(text);
      if (told.by && itself(told.by)) return !told.group && /(?<!\p{L})(?:i|i'm|me|my|я|меня|мне|мной|мой|моя|мо[её])(?!\p{L})/iu.test(told.words.replace(/’/gu, "'"));
      if (told.words && !asks(told.words) && mineIn(told.words, forms, told.by !== null && !told.group && isFamily(told.by), false, children)) return true;
      return told.mine !== '' && !asks(told.mine) && mineIn(told.mine, forms, false, true, children);
    })
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}

/** "My brother Ray died" too, where the name stands between. */
const dead = (text: string, who: ReturnType<typeof them>, kin: string): boolean => {
  if (!tellsOfDeath(text)) return false;
  if (saysDied(text, who)) return true;
  const forms = kinWords(kin);
  return text.split(/[.!?…\n]+/u).some((one) => tellsOfDeath(one) && (one.toLowerCase().match(/\p{L}+/gu) ?? []).some((word) => forms.includes(word.replace(/ё/gu, 'е'))));
};

const HOW = /^(?:how(?:'s| is| are| has)|what's (?:up|new|going on|happening|wrong) with|any news (?:about|of|on|from)) (?:my |our )?(\p{L}+)(?: (?:been|doing|feeling|holding up|now|today|these days|lately|going|ok|okay|better))*$/u;
const HOW_RU = /^(?:как(?: там| сейчас| дела у| поживает| себя чувствует| здоровье| чувствует себя| там дела у| там у| дела сейчас у)?|что (?:там )?(?:нового )?(?:с|со|у)|что слышно (?:от|о|про)|какие новости (?:от|у|о)) (?:мо\p{L}+ |наш(?![её]?л)\p{L}* )?(\p{L}+)(?: (?:дела|там|сейчас|сегодня|поживает|себя чувствует|здоровье))*$/u;

/** "How is Leo?", «как там Тимка»: asked in full, or the name alone would open the card with their last kind words. */
export function howAreThey(question: string, whom: (who: string) => string | null): string {
  const russian = ru.isCyrillic(question);
  if (!/^(?:how|как)(?!\p{L})/u.test(tidy(question))) return question; // "Any news from Leo?" is the last thing they wrote
  const word = (russian ? HOW_RU : HOW).exec(tidy(question))?.[1];
  const name = word ? whom(word) : null;
  if (!name) return question;
  if (!russian) return `How is ${ru.isCyrillic(name) ? word : name} doing?`;
  return `Как дела у ${ru.personRu(name, 1)}?`;
}

const HOW_THEY_ARE = /(?<!\p{L})(?:doctor|cardiologist|hospital|discharged|surgery|feel(?:s|ing)?|sick|better|worse|recover\p{L}*|health|healthy|tired|pain|fever|blood pressure|врач\p{L}*|доктор\p{L}*|кардиолог\p{L}*|больниц\p{L}*|выписал\p{L}*|чувству\p{L}*|здоров\p{L}*|болеет|болит|заболел\p{L}*|поправ\p{L}*|полегчал\p{L}*|лучше|хуже|давление|температур\p{L}*|операци\p{L}*|устал\p{L}*)(?!\p{L})/iu;
/** «Как папа?», who has no chat here: that it can't be seen how he is, and the newest that is said about him. */
export function howIsKin(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const word = (russian ? HOW_RU : HOW).exec(tidy(question))?.[1];
  const kin = word ? kinOf(word) : null;
  if (!word || !kin || !NEAR.has(kin)) return null;
  if (life.people.some(({ name, group }) => !group && kinOf(firstOf(name)) === kin)) return null; // their own chat says more
  const who = them([kin, ...kinWords(kin)]);
  const lines = linesOf(kin, life, careHidden(marks, question, life.today));
  // of somebody who died nothing is said unasked, and no old line is put in their place
  if ([...marks.gone.keys()].some((name) => kinOf(firstOf(name)) === kin) || life.found.some((entry) => (entry.kind === 'chat' || OWN.has(entry.kind)) && dead(entry.kind === 'chat' ? toldIn(entry.text)?.mine ?? '' : entry.text, who, kin))) return nothing(russian);
  if (!lines.length || lines[0].day < addDays(life.today, -NEWS)) return nothing(russian);
  // the newest that tells how they are, where one does, and not the newest that only names them
  const well = lines.find((entry) => entry.day >= addDays(lines[0].day, -60) && HOW_THEY_ARE.test(entry.text));
  const last = well ?? lines[0];
  const rest = lines.filter((entry) => entry !== last);
  const name = russian ? ru.personRu(kin, 1).toLowerCase() : /^(?:Sister|Brother)$/u.test(kin) ? `my ${kin.toLowerCase()}` : kin;
  return {
    kind: 'answer', sure: true, from: last.kind === 'chat' ? 'chats' : 'mine',
    say: russian ? `Как сейчас дела у ${name}, отсюда не видно. ${last === lines[0] ? 'Самое новое' : 'Самое новое об этом'}: ${phrase(last, true)}` : `I can’t know how ${name} is today. The newest I have${last === lines[0] ? '' : ' about that'}: ${phrase(last)}`,
    lines: rest.slice(0, 3), rest: rest.slice(3, 20),
  };
}

/** "How is Stosh?", who writes only in a group of ours: the newest thing he said there that says something. */
export function howIsMember(question: string, life: LeadLife, marks: Marks): Reply | null {
  const russian = ru.isCyrillic(question);
  const word = (russian ? HOW_RU : HOW).exec(tidy(question))?.[1];
  if (!word || word.length < 3 || kinOf(word) || life.people.some(({ name, group }) => !group && sameName(name, word))) return null;
  const hide = careHidden(marks, question, life.today);
  const lines = life.found.filter((entry) => {
    if (entry.kind !== 'chat' || entry.day > life.today || !entry.text.includes(' in ')) return false;
    const told = toldIn(entry.text);
    return told !== null && told.group !== null && told.by !== null && sameName(firstOf(told.by), word) && (told.words.match(/\p{L}{2,}/gu) ?? []).length > 2 && !hide?.(entry) && tellable(life, told.words);
  }).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  if (!lines.length || lines[0].day < addDays(life.today, -NEWS)) return null;
  const by = toldIn(lines[0].text)?.by as string;
  if (new Set(lines.slice(0, 200).map(({ text }) => toldIn(text)?.by)).size > 1) return null; // two of that name
  return {
    kind: 'answer', sure: true, from: 'chats', lines: lines.slice(1, 4), rest: lines.slice(4, 20),
    say: russian ? `Как сейчас дела у ${ru.declines(by) ? ru.personRu(by, 1) : by}, отсюда не видно. Самое новое: ${phrase(lines[0], true)}` : `I can’t know how ${by} is today. The newest I have: ${phrase(lines[0])}`,
  };
}

const A_YEAR = /^(?:19|20)\d\d$/u;
/** "When did I bowl 268?": the line with that number in it, mine first, and never one without it. */
export function withThatNumber(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind === 'unknown' ? reply.settled || !/^(?:when|когда) /u.test(tidy(question)) : reply.kind !== 'answer' || reply.sure || !['chats', 'post', 'mine', 'note', 'diary', 'calendar'].includes(reply.from)) return null;
  const q = tidy(question);
  if (/(?<!\p{L})(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec|(?:январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)\p{L}*|years?|days?|weeks?|months?|лет|дней|when i was|am|pm)(?!\p{L})/u.test(q)) return null;
  const numbers = (q.match(/(?<![\p{L}\d.,:/-])\d{2,5}(?![\p{L}\d:/-]|[.,]\d)/gu) ?? []).filter((one) => !A_YEAR.test(one));
  if (numbers.length !== 1) return null;
  const has = new RegExp(`(?<![\\p{L}\\d.,:/-])${numbers[0]}(?![\\p{L}\\d:/-]|[.,]\\d)`, 'u');
  if (reply.kind === 'answer' && has.test(reply.say.replace(/^.*?(?=[“«])/su, ''))) return null;
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today);
  const mine = (entry: Entry) => (entry.kind === 'chat' ? has.test(toldIn(entry.text)?.mine ?? '') : OWN.has(entry.kind) || entry.kind === 'calendar');
  const lines = life.found.filter((entry) => entry.day.length === 10 && entry.day <= life.today && (entry.kind === 'chat' || OWN.has(entry.kind) || entry.kind === 'calendar') && has.test(entry.text) && !hide?.(entry));
  const [first, ...rest] = [...lines.filter(mine), ...(/(?<!\p{L})(?:i|my|we|я|мо[йеяи]|мы)(?!\p{L})/u.test(q) ? [] : lines.filter((entry) => !mine(entry)))];
  if (!first) return reply.kind === 'answer' ? nothing(russian) : null;
  // nothing was found by the words: then only a line that opens with the number, as a score does
  if (reply.kind === 'unknown' && !(numbers[0].length > 2 && new RegExp(`^\\W*${numbers[0]}(?!\\d)`, 'u').test(first.kind === 'chat' ? toldIn(first.text)?.mine ?? '' : first.text))) return null;
  return { kind: 'answer', sure: true, say: phrase(first, russian), from: first.kind === 'chat' ? 'chats' : first.kind === 'calendar' ? 'calendar' : 'mine', lines: rest.slice(0, 3), rest: rest.slice(3, 20) };
}

const BODY = /(?<!\p{L})(?:blood\s+(?:pressure|type|group|sugar)|sugar|cholesterol|weight|heart\s+rate|pulse|temperature|давлени\p{L}*|сахар\p{L}*|холестерин\p{L}*|вес(?!\p{L})|пульс\p{L}*|температур\p{L}*|групп\p{L}+\s+крови)(?!\p{L})/iu;
const MY = /(?<!\p{L})(?:my|i|у меня|мо\p{L}+|мне|я)(?!\p{L})/iu;
const BLOOD = /blood\s+(?:type|group)|групп\p{L}+\s+крови/iu;
const BLOOD_IS = /(?:blood\s+(?:type|group)|групп\p{L}+\s+крови).{0,24}?(?<![\p{L}\d])(?:ab|a|b|o|0|i{1,3}v?|iv|[1-4]|перв\p{L}+|втор\p{L}+|трет\p{L}+|четв[её]рт\p{L}+)(?![\p{L}\d])/iu;
const SMALL = new Set(words('when what where how why who was is did does do has have the a an my our your his her in on at of to for with from about last first time once у меня моя мой мои мне я когда где что как почему какой какая какое какие был была было были есть ли это за на в с по до от последний раз'));

const nothing = (russian: boolean, rest: Entry[] = []): Reply => ({ kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest, sure: true });

/** The answer again, when a line of my chats told of somebody else's: another line about mine, or that nothing here says so. */
/** What a question asks for, without its small words. */
const its_ = (question: string) => [...new Set(words(question))].filter((stem) => stem.length > 1 && !SMALL.has(stem) && !/^(?:когда|when|last|последн\p{L}*|раз|time)$/u.test(stem));

export function ofMyOwn(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply | null {
  if (reply.kind !== 'answer' || reply.sure || !['chats', 'post', 'mine', 'note', 'diary', 'calendar', 'data'].includes(reply.from)) return null;
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const hide = careHidden(marks, question, life.today);
  const answer = (lines: Entry[]): Reply => ({ ...reply, say: phrase(lines[0], russian), from: lines[0].kind === 'chat' ? 'chats' : 'mine', lines: lines.slice(1, 4), rest: lines.slice(4), sure: true });
  // a blood type is a letter or a number, and no song about one
  if (BLOOD.test(q) && !BLOOD_IS.test(reply.say)) return nothing(russian);
  // only a line of a day the answer names is put into words
  const days = new Map<string, boolean>();
  const named = (day: string) => { let is = days.get(day); if (is === undefined) days.set(day, (is = reply.say.includes(dateOf(day, russian)))); return is; };
  const at = life.found.find((entry) => entry.kind === 'chat' && named(entry.day) && reply.say === phrase(entry, russian));
  const told = at ? toldIn(at.text) : null;
  const kins = [...new Set((q.match(/\p{L}+/gu) ?? []).map(kinOf).filter((one) => one !== null))];
  if (BODY.test(q) && MY.test(q) && !kins.length) {
    const part = (BODY.exec(q) as RegExpExecArray)[0].slice(0, 5);
    if (!told || told.mine.toLowerCase().includes(part)) return null;
    const mine = life.found.filter((entry) => entry.day <= life.today && !hide?.(entry) && (entry.kind === 'chat' ? toldIn(entry.text)?.mine ?? '' : OWN.has(entry.kind) ? entry.text : '').toLowerCase().includes(part) && !/\?/u.test(entry.text)).sort((a, b) => (a.day < b.day ? 1 : -1));
    return mine.length ? answer(mine) : nothing(russian);
  }
  // «Когда мы помирились?»: somebody else's line in a group is not about us, mine is
  if (told?.group && told.by !== null && !kins.length && (/(?<!\p{L})(?:i|we|my|our|я|мы|мне|нам|мо\p{L}{1,3})(?!\p{L})/u.test(q) || /^(?:а )?когда (?:уже |наконец )?\p{L}+ли(?:сь)?$/u.test(q)) && !(told.mine && its_(question).every((stem) => new Set(words(told.mine)).has(stem)))) {
    const asked = its_(question);
    if (!asked.length || asked.length > 4) return null;
    // «Вера вышла замуж», in my own words, is Vera's wedding
    const ofAnother = (one: string) => !MY.test(one) && !/(?<!\p{L})(?:we|us|мы|нас|нам)(?!\p{L})/iu.test(one) && (one.match(/\p{L}{3,}/gu) ?? []).slice(0, 2).some((word) => kinOf(word) !== null || life.people.some(({ name, group }) => !group && firstOf(name).toLowerCase() === word.toLowerCase()));
    const own = life.found.filter((entry) => {
      const text = entry.kind === 'chat' ? toldIn(entry.text)?.mine ?? '' : OWN.has(entry.kind) ? entry.text : '';
      if (!text || text.includes('?') || entry.day.length !== 10 || entry.day > life.today || hide?.(entry)) return false;
      const has = new Set(words(text));
      return asked.every((stem) => has.has(stem)) && !text.split(/[.!?…\n]+/u).some((one) => { const said = new Set(words(one)); return asked.every((stem) => said.has(stem)) && ofAnother(one); });
    }).sort((a, b) => (a.day < b.day ? 1 : -1));
    if (own.length) return answer(own);
    return null;
  }
  // one person of my family asked about, and a line in which nobody means them
  if (kins.length !== 1 || !NEAR.has(kins[0]) || !told) return null;
  const [kin] = kins;
  // what they wrote themselves, and what I wrote to them, is theirs
  if (!at || [told.by, told.to].some((name) => name !== null && kinOf(firstOf(name)) === kin && !told.group)) return null;
  if (life.people.some(({ name, group }) => !group && !kinOf(firstOf(name)) && about(q, firstOf(name)))) return null; // somebody else is asked about too
  const forms = new Set(kinWords(kin));
  const its = [...new Set(words(question))].filter((stem) => !SMALL.has(stem) && ![...forms].some((form) => words(form).includes(stem)));
  if (!its.length) return null;
  const lines = linesOf(kin, life, hide);
  // «Папу выписали», and not «Выписали меня! Еду домой с папой»
  const together = ({ text }: Entry) => {
    const line = toldIn(text);
    const own = line?.by && kinOf(firstOf(line.by)) === kin;
    return (line ? [line.words, line.mine] : [text]).some((part) => part.split(/[.!?…\n]+/u).some((one) => {
      const has = new Set(words(one));
      return its.every((stem) => has.has(stem)) && (own || (one.match(/\p{L}+/gu) ?? []).some((word) => forms.has(word.toLowerCase().replace(/ё/gu, 'е'))));
    }));
  };
  if (lines.includes(at) && together(at)) return null;
  const right = lines.filter(together);
  if (right.length) return answer(right);
  return lines.includes(at) ? null : nothing(russian, [at]);
}
const about = (question: string, first: string): boolean => (question.match(/\p{L}{3,}/gu) ?? []).some((word) => sameName(word, first));
