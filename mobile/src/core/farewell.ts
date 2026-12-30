// The deaths my lines tell of without the bare "Dad died" (whose.ts): "nana ruth passed", an announcement of a farewell ("Ada Quinn, my
// sister. June 5. Funeral on Friday"), years ("1931-2020"), and, beside a line of such a day, a note that is only their name. over.ts asks it,
// so that whoever is gone never comes up by itself, and Ask (whenlost.ts), so that a death asked for outright is found.
//
// A loss is `sure` only by a line that says so in so many words, and such a line is quoted, never retold. The others only leave something out.
// Whoever still writes to me later is alive, whatever a line seems to say. Worked out once for a life.
//
// Phone-only.

import { MORE_NAMES } from './allnames.ts';
import { addDays, dayNumber, MONTH_NAMES, pad } from './dates.ts';
import { closeOne, kinOf as familyOf, kinWords as familyWords } from './kin.ts';
import * as ru from './words.ts';

export type Written = { day: string; text: string; chat: boolean };
/** `names`: their first name first, folded; `kin`: the family word for them; `roles`: every other word for what they are to me («жена», «жены»);
 * `line`: the one that says it outright, none when nothing does; `lines`: all that are about that day; `on`: the day a line gives for it. */
export type Loss = { day: string; on: string | null; names: string[]; kin: string | null; roles: string[]; line: Written | null; lines: Written[]; /** my lines name another one too whom I call that: "grandma" alone may be the other */ another?: boolean };

const { fold } = ru;
/** An uncle and an aunt are called so with their name, and kin.ts has them not. */
const UNCLES: [kin: string, words: string][] = [['Uncle', 'uncle дядя дяди дяде дядю дядей'], ['Aunt', 'aunt auntie aunty тетя тети тете тетю тетей']];
export const kinCalled = (word: string): string | null => familyOf(word) ?? UNCLES.find(([, words]) => words.split(' ').includes(fold(word)))?.[0] ?? null;
const kinOf = kinCalled;
const kinWords = (kin: string): string[] => UNCLES.find(([one]) => one === kin)?.[1].split(' ') ?? familyWords(kin);
const L = '\\p{L}';
const alone = (words: string) => `(?<!${L})(?:${words})(?!${L})`;
/** What such a line has at least: looked for first, in every line of mine once. */
const SIGN = /passed|died|is gone|funeral|burial|buried|laid to rest|rest in peace|loving memory|memorial|service|cremat|умер|не стало|больше нет|похорон|прощани|траурн|ритуальн|отпева|панихид|поминк|сконча|погиб|из жизни|(?:1[89]|20)\d\d ?[-\u2013\u2014] ?(?:\d\d?\.\d\d?\.)?(?:19|20)\d\d/iu;
/** Whether a message of mine may tell of one: the same look in fewer words, for a long life has a hundred thousand of them. */
export const mayTell = (text: string): boolean => /passed|died|is gone|funeral|buried|умер|не стало|больше нет|похорон|сконча|погиб|из жизни/iu.test(text);
/** Made up, on a screen, a joke, or somebody's work. */
const NOT_SO = new RegExp(`${alone(`dream${L}*|nightmares?|films?|movies?|novel|episode|season|series|character|songs?|poem|if|would|could|might|almost|nearly|funeral (?:home|director|parlou?r)|приснил${L}*|снил${L}*|сон|фильм${L}*|сериал${L}*|серия|роман${L}*|песн${L}*|стих${L}*|если|бы|чуть не|почти|бюро|агентств${L}*`)}|со? (?:смеху|скуки)`, 'iu');
/** Another day people come together for, or something that isn't a person. */
const NOT_THEM = new RegExp(alone(`wedding|birthday|graduat${L}*|bapti${L}*|christen${L}*|concert|premiere|tour|school|college|work(?:ed)?|company|cinema|club|studio|shop|war|season|warranty|свадьб${L}*|дн[еёя]м? рождения|день рождения|юбиле${L}*|крестин${L}*|выпускн${L}*|концерт${L}*|премьер${L}*|школ${L}*|завод${L}*|кинотеатр${L}*|магазин${L}*|войн${L}*|летом|зимой`), 'iu');
const STRONG = new RegExp(`${alone('funeral|burial|laid to rest|rest in peace|in loving memory|memorial service|cremation|отпевани\\p{L}*|панихид\\p{L}*|похорон\\p{L}*|поминк\\p{L}*')}|${alone('траурн\\p{L}* зал\\p{L}*|ритуальн\\p{L}* зал\\p{L}*')}`, 'iu');
const WEAK = new RegExp(alone('service|wake|farewell|прощание|кладбищ\\p{L}*'), 'iu');
/** «Похороны дедушки», "funeral of Ray": of the one named right there. */
const OF_WHOM = /(?:funeral|burial|service|wake|memory|похороны|поминки|отпевание|панихида|прощание) (?:for |of |со? |по )?(?:my |our |мо\p{L}+ |наш(?![её]?л)\p{L}+ )?(\p{L}+)/iu;

const MINE = `(?:my |our |мо\\p{L}+ |наш(?![её]?л)\\p{L}+ )?`;
const NAME = '\\p{L}[\\p{L}’\'-]*';
const JUST = "(?:has |had |just |suddenly |finally |peacefully |quietly |вчера |сегодня |ночью |утром |вечером |внезапно |тихо )*";
const PASSED = '(?:died|passed (?:away|on)(?! (?:the|a|my|to|from))|passed(?=[.,!;:)]|$| (?:last|this|on|yesterday|today|tonight|early|before|peacefully|quietly)(?!\\p{L})))';
const GONE_RU = '(?:умер(?:ла)?|скончал(?:ся|ась)|погиб(?:ла)?|уш[её]л из жизни|ушла из жизни|не стало|больше нет)';
/** "Grandpa Will passed", «бабушка Зоя умерла», «умерла бабушка Зоя», «не стало тёти Нины». */
const KIN_FIRST = new RegExp(`(?<![\\p{L}'’])(у )?${MINE}(${NAME}) (${NAME})(?: (${NAME}))? ${JUST}(?:${PASSED}|${GONE_RU})(?!\\p{L})`, 'giu');
const KIN_AFTER = new RegExp(`(?<!\\p{L})${GONE_RU} ${MINE}(${NAME}) (${NAME})`, 'giu');
/** «Зои больше нет», in a chat, where only a name written with a capital counts. */
const NO_MORE = new RegExp(`(?<!\\p{L})(\\p{Lu}${NAME}) больше нет(?!\\p{L})|(?<!\\p{L})(?:не стало|больше нет) (\\p{Lu}${NAME})`, 'gu');
const YEARS = new RegExp(`((?:${NAME}[ ,]+(?:of |из )?){1,4})\\(?(?:(?:\\d{1,2})\\.(?:\\d{1,2})\\.)?((?:1[89]|20)\\d\\d) ?[-\\u2013\\u2014] ?(?:(\\d{1,2})\\.(\\d{1,2})\\.)?((?:19|20)\\d\\d)(?!\\d)`, 'u');
/** Such a day in the life of whoever writes, with somebody named only by what they are to another («мамы больше нет», to a daughter). */
const THAT_DAY = new RegExp(alone(`(?:больше|уже) нет|не стало|умер(?:ла)?|скончал${L}+|похорон${L}*|died|passed(?: away)?|funeral|buried|is gone`), 'iu');

/** "The funeral is on Friday" is of somebody, and "my phone died" isn't. */
const THE_END = /funeral|buried|burial|похорон/iu;
const OUTRIGHT = new RegExp(`${alone('died|passed')}|${alone(GONE_RU)}`, 'iu');

/** «Павел» looks like a past tense, as «устал» does: it is a name with a capital letter, or by the list of names. */
const everyday = (word: string): boolean => { const low = fold(word); return ru.COMMON.has(low) || ru.ORDINARY.has(low) || MONTHS.has(low) || (ru.looksLikePast(low) && !/^\p{Lu}/u.test(word) && !namesPeopleHave().has(low)); };
const MONTHS = new Set([...MONTH_NAMES.map((month) => month.toLowerCase()), 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', ...ru.MONTHS.map(fold)]);
const isName = (word: string): boolean => [...word].length > 1 && !everyday(word) && !kinOf(word) && !NOT_THEM.test(word) && !STRONG.test(word) && !WEAK.test(word);
const wordsIn = (text: string): string[] => text.match(/\p{L}[\p{L}’'-]*/gu) ?? [];

/** Short names with their full ones: «Валя» is Валентина or Валентин. */
let shorts: Map<string, string[]> | null = null;
function fullsOf(name: string): string[] {
  if (!shorts) {
    shorts = new Map();
    for (const line of ru.NAMES_TEXT.trim().split('\n')) {
      const [some, fulls] = line.split('=').map((side) => side.split(',').map((one) => fold(one.replace('*', '').trim())));
      if (fulls) for (const short of some) shorts.set(short, [...(shorts.get(short) ?? []), ...fulls]);
    }
  }
  const out = shorts.get(name);
  if (out) return out;
  // «лиду», «лиде»: the short one in another case
  if (!ru.isCyrillic(name) || name.length > 7) return [];
  for (const [short, fulls] of shorts) if (short.length > 2 && sameWord(short, name)) return fulls;
  return [];
}
let firsts: Set<string> | null = null;
const namesPeopleHave = (): Set<string> => (firsts ??= new Set(`${ru.NAMES_TEXT}\n${MORE_NAMES}`.split(/[\n,=]/u).filter((one) => !one.includes('*')).map((one) => fold(one.trim())).filter((one) => one.length > 1)));
/** Whether a word is a first name people have, also as «Диму», «Глеба», and not «розы». A name that is a word of every day is none. */
export function isFirstName(word: string): boolean {
  const low = fold(word);
  const all = namesPeopleHave();
  return !everyday(low) && (all.has(low) || (/[уюая]$/u.test(low) && low.length > 2 && ['а', 'я', ''].some((end) => all.has(low.slice(0, -1) + end))));
}
const sameWord = (a: string, b: string): boolean => a === b || (a[0] === b[0] && a.length > 2 && b.length > 2 && ru.isCyrillic(a) === ru.isCyrillic(b) && Math.abs(a.length - b.length) < 3 && ru.isCyrillic(a) && a.slice(0, Math.min(a.length, b.length) - 1) === b.slice(0, Math.min(a.length, b.length) - 1));
/** Whether two names are of the same person: in any case of Russian, a short one and its full one too. */
export function sameName(a: string, b: string): boolean {
  const [x, y] = [fold(a), fold(b)];
  if (sameWord(x, y)) return true;
  if (!ru.isCyrillic(x) || !ru.isCyrillic(y)) return ru.isCyrillic(x) !== ru.isCyrillic(y) && ru.keysMatch(ru.nameKeys(x), ru.nameKeys(y));
  const [some, others] = [fullsOf(x), fullsOf(y)];
  return some.some((full) => sameWord(full, y) || others.includes(full)) || others.some((full) => sameWord(full, x));
}

/** Whether a chat may be with whoever a line names: the same first name, and where both have more names, one more in common. */
export const mayBe = (chat: string[], names: string[]): boolean =>
  sameName(chat[0] ?? '', names[0]) && (chat.length < 2 || names.length < 2 || chat.slice(1).some((one) => names.slice(1).some((other) => sameName(one, other))));

/** The day inside a line, at most two weeks before it was written: «14 сентября», "June 5". */
function dayIn({ day, text }: Written): string | null {
  for (const [, one, word, other, two] of text.matchAll(/(?<!\d)(\d{1,2}) (\p{L}{3,})|(?<!\p{L})(\p{L}{3,}) (\d{1,2})(?!\d)/gu)) {
    const said = fold(word ?? other);
    const month = MONTH_NAMES.findIndex((name) => name.toLowerCase() === said || (said.length < 5 && name.toLowerCase().startsWith(said)));
    const at = month >= 0 ? month : ru.MONTHS.findIndex((name) => sameWord(fold(name), said) || (fold(name).length < 4 && fold(name).slice(0, 2) === said.slice(0, 2) && said.length < 5));
    if (at < 0) continue;
    for (const year of [Number(day.slice(0, 4)), Number(day.slice(0, 4)) - 1]) {
      const on = `${year}-${pad(at + 1)}-${pad(Number(one ?? two))}`;
      if (on <= day && on >= addDays(day, -14)) return on;
    }
  }
  return null;
}

/** An announcement begins with their name, or what they are to me and the name, and tells of a farewell. */
function announced(line: Written): Pick<Loss, 'names' | 'kin' | 'roles' | 'on'> | null {
  const { text } = line;
  const strong = STRONG.test(text);
  if ((!strong && !WEAK.test(text)) || NOT_THEM.test(text)) return null;
  const segments = text.split(/[.,:;!?()\n]+/u).map((one) => one.trim()).filter(Boolean);
  const first = wordsIn(segments[0] ?? '');
  const called = first.length > 1 && /^(?:my|our|мо[йяие]|наш[аи]?)$/iu.test(first[0]) ? first.slice(1) : first;
  const kin = kinOf(called[0] ?? '');
  const names = kin ? called.slice(1) : called;
  if (!names.length || names.length > 4 || segments[0].length > 60 || !names.every((word) => /^\p{Lu}/u.test(word) && isName(word))) return null;
  let role: string[] = [];
  let kinSaid = kin;
  for (const one of segments.slice(1, 4)) {
    const words = wordsIn(one);
    if (words.length > 4 || !/^(?:my|our|мо[йяие]|наш[аи]?)$/iu.test(words[0] ?? '')) continue;
    const close = closeOne(words.slice(-1)[0]);
    if (close) role = close.forms;
    else kinSaid ??= kinOf(words.slice(-1)[0]);
  }
  const on = dayIn(line);
  if (!strong && !role.length && !kinSaid && !on && names.length < 3) return null;
  const whose = OF_WHOM.exec(text)?.[1];
  if (whose && (kinOf(whose) || (/^\p{Lu}/u.test(whose) && isName(whose))) && !names.some((name) => sameName(name, whose))) return null; // «Лена, похороны дедушки в 12»
  return { names: names.map(fold), kin: kinSaid, roles: role, on };
}

/** Whoever a line that is only a name names: a note «Лида» of that very day. */
function onlyAName(text: string): { names: string[]; kin: string | null } | null {
  const head = /^[^.:!\n\d]{2,40}(?=[.:!\n]|$)/u.exec(text)?.[0]; // most lines are longer than a name: they go no further
  if (!head) return null;
  const words = wordsIn(head);
  if (!words.length || words.length > 3) return null;
  const kin = kinOf(words[0]);
  const names = kin ? words.slice(1) : words;
  if (!names.every((word) => isName(word) && (kin !== null || /^\p{Lu}/u.test(word)) && (!ru.looksLikePast(fold(word)) || isFirstName(word)))) return null;
  return { names: names.map(fold), kin };
}

/** Every loss my lines tell of. `lines`: all I wrote for myself; `chats`: of what I wrote to others only what may tell of one;
 * `lastOf`: the day of the last message of somebody who may be called so (their first name, and the last one if the line has it), '' for nobody. */
export function lossesOf(lines: Written[], chats: Written[], lastOf: (names: string[]) => string): Loss[] {
  const out: Loss[] = [];
  const alive = (names: (string | undefined)[], day: string) => !!names[0] && lastOf(names.filter((one) => one !== undefined)) > addDays(day, 30);
  const put = (loss: Loss) => {
    const like = out.find((one) => Math.abs(Date.parse(one.day) - Date.parse(loss.day)) <= 12 * 86400000 && ((one.names[0] && loss.names[0] && loss.names.some((name) => one.names.some((other) => sameName(name, other)))) || ((!one.names.length || !loss.names.length) && one.kin !== null && one.kin === loss.kin)));
    if (!like) { out.push(loss); return; }
    for (const line of loss.lines) if (!like.lines.some(({ day, text }) => day === line.day && text === line.text)) like.lines.push(line);
    like.on ??= loss.on;
    like.kin ??= loss.kin;
    // "grandma Zoe died" says it plainer than her years or a funeral
    if (!like.line || (loss.line && OUTRIGHT.test(loss.line.text) && !OUTRIGHT.test(like.line.text))) like.line = loss.line;
    if (!like.roles.length) like.roles = loss.roles;
    like.names = [...like.names, ...loss.names.filter((name) => !like.names.includes(name))];
    if (loss.day < like.day) like.day = loss.day;
  };
  const sad = new Map<string, { text: string; own: boolean }[]>();
  const signed = lines.filter(({ day, text }) => day.length === 10 && SIGN.test(text));
  for (const line of [...signed, ...chats.filter(({ day }) => day.length === 10)]) {
    const { day, chat } = line;
    const text = line.text.replace(/[’‘]/gu, "'").slice(0, 1500);
    if (!SIGN.test(text)) continue;
    const told: Loss = { day, on: null, names: [], kin: null, roles: [], line, lines: [line] };
    for (const sentence of text.split(/(?<=[.!?\n])\s+/u)) {
      if (!mayTell(sentence) || NOT_SO.test(sentence) || /\?\s*$/u.test(sentence)) continue;
      if (THAT_DAY.test(sentence) && (THE_END.test(sentence) || wordsIn(sentence).some((word) => kinOf(word)))) sad.set(day, [...(sad.get(day) ?? []), { text: sentence, own: !chat }]);
      for (const [, whose, one, two, three] of sentence.matchAll(KIN_FIRST)) {
        if (whose) continue;
        const [kin, name] = kinOf(one) ? [kinOf(one), two] : three && kinOf(two) ? [kinOf(two), three] : [null, ''];
        if (kin && isName(name)) put({ ...told, names: [fold(name), ...(kinOf(one) && three && isName(three) ? [fold(three)] : [])], kin });
      }
      for (const [, one, two] of sentence.matchAll(KIN_AFTER)) {
        const kin = kinOf(one);
        if (kin && /^\p{Lu}/u.test(two) && isName(two)) put({ ...told, names: [fold(two)], kin });
      }
      for (const [, one, two] of sentence.matchAll(NO_MORE)) if (isName(one ?? two) && !alive([one ?? two], day)) put({ ...told, names: [fold(one ?? two)] });
    }
    if (chat) continue;
    const said = NOT_SO.test(text) ? null : announced(line);
    if (said && !alive(said.names, day)) {
      put({ ...told, ...said, day: said.on ?? day });
      sad.set(said.on ?? day, [...(sad.get(said.on ?? day) ?? []), { text, own: true }]);
    }
    const years = YEARS.exec(text);
    if (!years || NOT_SO.test(text) || NOT_THEM.test(text)) continue;
    const [, before, born, d, m, year] = years;
    const names = wordsIn(before).filter((word) => !kinOf(word) && !/^(?:of|из|born|my|our|мой|моя)$/iu.test(word));
    const age = Number(year) - Number(born);
    if (age < 20 || age > 115 || !names.length || !names.every(isName) || !(year === day.slice(0, 4) || (Number(year) === Number(day.slice(0, 4)) - 1 && day.slice(5, 7) < '03')) || alive(names, day)) continue;
    const on = d && m ? `${year}-${pad(Number(m))}-${pad(Number(d))}` : null;
    put({ ...told, names: names.map(fold), kin: wordsIn(before).map(kinOf).find(Boolean) ?? null, on });
  }
  // beside such a day a note or a whole day of my diary that is only a name is about them
  const days = new Map<string, string[]>();
  for (const day of sad.keys()) for (let n = -1; n <= 3; n++) days.set(addDays(day, n), [...(days.get(addDays(day, n)) ?? []), day]);
  if (days.size) for (const line of lines) {
    const near = days.get(line.day);
    if (!near) continue;
    const only = onlyAName(line.text);
    // a friend of the same name writes on, and a farewell of that week has another last name: the note is of whom that tells
    if (!only || (alive(only.names, line.day) && !out.some((loss) => Math.abs(dayNumber(loss.day) - dayNumber(line.day)) <= 3 && loss.names.some((name) => sameName(name, only.names[0]))))) continue;
    const fits = near.some((day) => (sad.get(day) ?? []).some(({ text, own }) => {
      const named = wordsIn(text).filter((word) => /^\p{Lu}/u.test(word) && isName(word) && text.indexOf(word) > 0);
      const kin = wordsIn(text).map(kinOf).find(Boolean) ?? null;
      if (named.length || (own && kin)) return named.some((name) => only.names.some((one) => sameName(one, name))) || (kin !== null && kin === only.kin);
      return !(kin && only.kin && kin !== only.kin);
    }));
    if (fits) put({ day: line.day, on: null, names: only.names, kin: only.kin, roles: [], line: null, lines: [line] });
  }
  // what else I wrote of that day stands with it
  for (const loss of out) for (const line of [...signed, ...chats]) if (!loss.lines.includes(line) && line.day >= loss.day && line.day <= addDays(loss.day, 21) && !NOT_SO.test(line.text) && ((line.day <= addDays(loss.day, 5) && THAT_DAY.test(line.text)) || ((STRONG.test(line.text) || WEAK.test(line.text)) && !NOT_THEM.test(line.text) && wordsIn(line.text).some((word) => (loss.kin !== null && kinOf(word) === loss.kin) || loss.names.some((name) => sameName(name, word)))))) loss.lines.push(line);
  for (const loss of out) if (loss.kin && loss.names.length) {
    const called = new RegExp(`(?<!${L})(?:${kinWords(loss.kin).join('|')}) (\\p{Lu}${L}+)`, 'giu');
    loss.another = lines.some(({ text }) => [...text.matchAll(called)].some(([, name]) => /^\p{Lu}/u.test(name) && isName(name) && !loss.names.some((one) => sameName(one, name))));
  }
  return out;
}

/** The losses that may be of whom I call so; `words`: a name, a family word, both, or «моя жена». `last`: when they last wrote to me. */
export function lossesFor(losses: readonly Loss[], words: string, last = ''): Loss[] {
  const some = wordsIn(words).filter((word) => !/^(?:my|our|the|мо[йяие]|мо(?:его|ей|ему|им|ем|ю)|наш(?![её]?л)\p{L}{0,3})$/iu.test(word));
  if (!some.length || !losses.length) return [];
  const kin = some.map(kinOf).find(Boolean) ?? null;
  const names = some.filter((word) => !kinOf(word));
  const close = some.length === 1 ? closeOne(some[0]) : null;
  return losses.filter((loss) => {
    if (last && last > addDays(loss.day, 30)) return false;
    if (close) return loss.roles.some((role) => close.forms.includes(role));
    if (!names.length) return kin !== null && loss.kin === kin && !loss.another;
    if (kin && loss.kin && kin !== loss.kin) return false;
    return names.every((name) => loss.names.some((one) => sameName(one, name))) || (names.length > 1 && loss.names.length === 1 && sameName(loss.names[0], names[0]));
  });
}
/** The one of them, null when none or more than one is meant. */
export function lossOf(losses: readonly Loss[], words: string, last = ''): Loss | null {
  const some = lossesFor(losses, words, last);
  return some.length === 1 ? some[0] : null;
}
/** The words a line may call them by, for looking whether one is about them. */
export const calledIn = ({ names, kin, roles }: Loss): string[] => [...names, ...(kin ? kinWords(kin) : []), ...roles];
/** Whether a line says that a person died, by any name: "Ray died", «умерла соседка Вера», and not "the car is dead". */
export function someoneDied(text: string): boolean {
  if (!/died|dead|умер|погиб/iu.test(text)) return false;
  const one = (word: string | undefined) => !!word && (/^(?:he|she|they|who|someone|somebody|people|man|woman|friend|neighbou?r|wife|husband|он|она|они|кто|друг|подруга|сосед|соседка|муж|жена|человек)$/iu.test(word) || kinOf(word) !== null || (/^\p{Lu}/u.test(word) && isName(word)) || isFirstName(word));
  for (const [, before, second, after] of text.matchAll(/(?:(\p{L}+) )?(?:(\p{L}+) )?(?:(?:has|had|just|is|was|вчера|сегодня|ночью|утром|уже) )*(?:died|dead|умер(?:ла|ли)?|погиб(?:ла|ли)?)(?!\p{L}| (?:battery|end|line|tired|серьезн))(?: (\p{L}+))?/giu)) if ([before, second].some(one) || (/умер|погиб/iu.test(text) && one(after))) return true;
  return false;
}
