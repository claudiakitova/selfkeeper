// Who a question is about, by any word for them and in any case: «мужу сестры», «дочке левана», "my sister's husband", "Leo's daughter".
// The one named first is asked about, and never the other: «сколько лет дочке левана» was answered with Levan's own age. What somebody's
// husband or daughter is called is read from a wedding («свадьба Оли и Дениса»), from "she has a daughter, Tamara", and from their own
// "I had a girl, Veronica".
//
// In English and Russian. Phone-only.

import { placeAsked, sameName } from './again.ts';
import { linesWith, words as stemsOf, type Entry, type Marks } from './ask.ts';
import { kinOf } from './kin.ts';
import { toldIn } from './kinlines.ts';
import { OWN, type LeadLife } from './lead.ts';
import { childCalled } from './mychild.ts';
import { firstOf } from './names.ts';
import { mayBe, type Place } from './oneplace.ts';
import { cases, isPetOf } from './pets.ts';
import * as ru from './words.ts';

export type Kin = 'son' | 'daughter' | 'child' | 'sister' | 'brother' | 'mom' | 'dad' | 'husband' | 'wife' | 'grandma' | 'grandpa' | 'niece' | 'nephew' | 'aunt' | 'uncle' | 'granddaughter' | 'grandson';
export const low = (text: string) => { const small = text.toLowerCase(); return /[ё’‘`]/.test(small) ? small.replace(/ё/gu, 'е').replace(/[’‘`]/gu, "'") : small; };

const all = (...names: string[]) => names.map(cases);
const RU: [Kin, string[][]][] = [
  ['son', [['сын', 'сына', 'сыну', 'сына', 'сыном', 'сыне'], ['сынок', 'сынка', 'сынку', 'сынка', 'сынком', 'сынке'], ...all('сынишка', 'сынуля')]],
  ['daughter', [['дочь', 'дочери', 'дочери', 'дочь', 'дочерью', 'дочери'], ...all('дочка', 'доча', 'дочурка')]],
  ['child', [['ребенок', 'ребенка', 'ребенку', 'ребенка', 'ребенком', 'ребенке']]],
  ['sister', all('сестра', 'сестренка', 'сестричка')], ['brother', all('брат', 'братишка')],
  ['mom', [...all('мама', 'мамочка', 'мамуля'), ['мать', 'матери', 'матери', 'мать', 'матерью', 'матери']]], ['dad', [...all('папа', 'папочка', 'папуля'), ['отец', 'отца', 'отцу', 'отца', 'отцом', 'отце']]],
  ['husband', [['муж', 'мужа', 'мужу', 'мужа', 'мужем', 'муже']]], ['wife', all('жена')],
  ['grandma', all('бабушка', 'бабуля')], ['grandpa', [...all('дедушка', 'дедуля'), ['дед', 'деда', 'деду', 'деда', 'дедом', 'деде']]],
  ['niece', all('племянница', 'племяшка')], ['nephew', all('племянник')], ['aunt', all('тетя')], ['uncle', all('дядя')], ['granddaughter', all('внучка')], ['grandson', all('внук')],
];
const FORMS = new Map<string, { kin: Kin; at: Set<number> }>();
for (const [kin, words] of RU) for (const word of words) word.forEach((form, at) => { const had = FORMS.get(form); if (had) had.at.add(at); else FORMS.set(form, { kin, at: new Set([at]) }); });
const EN = new Map<string, Kin>(Object.entries({ son: 'son', daughter: 'daughter', child: 'child', kid: 'child', sister: 'sister', sis: 'sister', brother: 'brother', bro: 'brother', mom: 'mom', mum: 'mom', mother: 'mom', dad: 'dad', father: 'dad', husband: 'husband', wife: 'wife', grandma: 'grandma', grandmother: 'grandma', grandpa: 'grandpa', grandfather: 'grandpa', niece: 'niece', nephew: 'nephew', aunt: 'aunt', uncle: 'uncle', granddaughter: 'granddaughter', grandson: 'grandson' }));
/** Which of my family a word is, in any of its cases: "aunt", «дяде». */
export const kinWord = (word: string): Kin | null => { const its = low(word); return FORMS.get(its)?.kin ?? EN.get(its) ?? null; };

/** "Mami", "Abue", "Oma": what the rest of the app takes as one of my family. */
const BY_NAME: Record<string, Kin | undefined> = { Mom: 'mom', Dad: 'dad', Grandma: 'grandma', Grandpa: 'grandpa', Sister: 'sister', Brother: 'brother' };

/** Somebody a question names. `at`: the cases the word can be in. `name`: as my chats have them. `first`: what they are called. */
export type Who = { me?: true; kin?: Kin; name?: string; first?: string; of?: Who; at: Set<number>; said: string; from: number; to: number; entry?: Entry };

const people = (life: LeadLife, marks: Marks) => life.people.filter(({ name, group }) => !group && !marks.quiet.has(name));
const KIN_NAME: Partial<Record<Kin, string>> = { mom: 'Mom', dad: 'Dad', sister: 'Sister', brother: 'Brother', grandma: 'Grandma', grandpa: 'Grandpa', aunt: 'Aunt', uncle: 'Uncle', husband: 'Husband', wife: 'Wife' };

/** Which chat is my mother's or my sister's: called «Мама», «Оля сестра», and not «Катя мама Лёвы». */
function ofMine(kin: Kin, life: LeadLife, marks: Marks): { name: string; first: string } | null {
  if (kin === 'son' || kin === 'daughter' || kin === 'child') {
    const names = kin === 'child' ? [childCalled(true, life), childCalled(false, life)].filter((one): one is string => one !== null) : [childCalled(kin === 'son', life)].filter((one): one is string => one !== null);
    return names.length === 1 ? { name: names[0], first: firstOf(names[0]) } : null;
  }
  const is = KIN_NAME[kin];
  const called = is ? people(life, marks).filter(({ name }) => kinOf(name) === is || (name.includes(' ') && kinOf(name.split(' ').pop() as string) === is) || (name.includes(' ') && kinOf(firstOf(name)) === is && name.split(' ').length === 2)) : [];
  // a chat I call "Daddy" is no father when his page says "my husband"
  const [only, ...others] = called.filter(({ name }) => mayBe((['mom', 'dad', 'sister', 'brother', 'grandma', 'grandpa'].includes(kin) ? kin : kin === 'husband' || kin === 'wife' ? 'love' : 'relative') as Place, name, life));
  return only && !others.length ? { name: only.name, first: firstOf(only.name) } : null;
}

const DEAD_ENDS = new Set('и а но на в во с со у к по за из от до не ни же ли бы что как где кто когда почему зачем сколько какой какая какие он она оно они мы вы ты the a an of in on at to is was are were do does did how what who when where why'.split(' '));
/** Somebody I write with, by a word in any case. */
function named(word: string, life: LeadLife, marks: Marks): { name: string; first: string; at: Set<number> } | null {
  if (word.length < 2 || DEAD_ENDS.has(word)) return null;
  const bare = word.replace(/'s$/u, '');
  const found = people(life, marks).filter(({ name }) => { const first = firstOf(name); return low(first) === bare || (word.length > 2 && (isPetOf(first, bare) || (/^[a-z]/u.test(bare) && sameName(first, bare)))); });
  if (!found.length || found.some(({ name }) => !sameName(firstOf(name), firstOf(found[0].name)) && !sameName(firstOf(found[0].name), firstOf(name)))) return null;
  const [{ name }] = found; // the one I write with most
  const first = firstOf(name);
  return { name, first, at: caseOf(bare, first) };
}
/** Somebody my lines tell of and I don't write with: «денис борщ сварил», "Rudy is getting married", «девочка, 3400, Вероника». */
export function nameOnly(word: string, life: LeadLife): { first: string; at: Set<number>; entry?: Entry } | null {
  let had = ONLY_NAMES.get(life.found);
  if (!had) ONLY_NAMES.set(life.found, (had = new Map()));
  let its = had.get(word);
  if (its === undefined) had.set(word, (its = nameByLines(word, life)));
  return its;
}
const A_LETTER = /\p{L}/u;
/** The letters all of these words begin with. */
const beginOf = (forms: Iterable<string>): string => [...forms].reduce((a, b) => { let n = 0; while (n < a.length && a[n] === b[n]) n++; return a.slice(0, n); });
/** Where a text in small letters has one of these words, whole. */
function placesOf(text: string, start: string, forms: { has: (word: string) => boolean }): [from: number, until: number][] {
  const out: [number, number][] = [];
  for (let at = text.indexOf(start); at >= 0 && at < text.length; at = text.indexOf(start, at + 1)) {
    if (at > 0 && A_LETTER.test(text[at - 1])) continue;
    let end = at + start.length;
    while (end < text.length && A_LETTER.test(text[end])) end++;
    if (forms.has(text.slice(at, end))) out.push([at, end]);
  }
  return out;
}
const ONLY_NAMES = new WeakMap<Entry[], Map<string, ReturnType<typeof nameByLines>>>();
function nameByLines(word: string, life: LeadLife): { first: string; at: Set<number>; entry?: Entry } | null {
  const bare = word.replace(/'s$/u, '');
  if (bare.length < 3 || !/^\p{Ll}+$/u.test(bare) || DEAD_ENDS.has(bare) || FORMS.has(bare) || kinOf(bare) !== null) return null;
  const russian = ru.isCyrillic(bare);
  const forms = new Set(russian ? bases(bare).filter((base) => cases(base).some((form) => low(form) === bare)).flatMap((base) => cases(base).map(low)) : [bare]);
  const stems = new Set([...forms].flatMap((form) => stemsOf(form)));
  if (!stems.size) return null;
  const lines = [false, true].flatMap((chats) => linesWith(life.found, stems, chats).slice(-150)).filter(({ kind }) => kind === 'chat' || kind === 'calendar' || OWN.has(kind));
  let seen = 0;
  let small = 0;
  let born: Entry | undefined;
  let does = false;
  // where the text has a word that begins as all of them do: a pattern with sixty endings takes a phone much longer
  const start = beginOf(forms);
  const wordsAt = (text: string) => placesOf(low(text), start, forms).map(([at, end]) => ({ 0: text.slice(at, end), index: at }));
  for (const entry of lines) {
    for (const found of wordsAt(entry.text)) {
      const capital = /^\p{Lu}\p{Ll}/u.test(found[0]);
      const before = entry.text.slice(0, found.index).trimEnd().slice(-1);
      if (capital) seen += /[\p{L}\d,&]/u.test(before) ? 1 : 0.4; else small += 1;
      const after = low(entry.text.slice(found.index + found[0].length, found.index + found[0].length + 40));
      if (found.index === 0 && entry.kind === 'chat' && capital) does = true; // they write in a group I'm in
      if (russian ? /^ (?:\p{L}+ ){0,2}(?:\p{L}+(?:ла|л|лся|лась)|спрашивает|говорит|пишет|звонит|приедет|заболел\p{L}*)(?!\p{L})/u.test(after) : /^(?:'s (?:birthday|wedding|party|baby|house|mom|dad)| (?:is|was|has|said|says|got|turned|told|came|went|asked|called|texted|and i|and me)(?!\p{L}))/u.test(after)) does = true;
      if (/(?:родила|родил|девочк|мальчик|gave birth|baby (?:girl|boy)|was born|had (?:a|the) baby)/iu.test(entry.text) && capital) born ??= entry;
    }
  }
  if (!born && (!does || seen + small < 1 || (small > 4 && seen * 4 < small))) return null;
  if (placeAsked(cap(bare)).known.length > 0 && !born) return null;
  const first = firstForm(bare, life, null);
  return { first, at: caseOf(bare, first), ...(born ? { entry: born } : {}) };
}
/** Which case a form of a first name is in. */
function caseOf(word: string, first: string): Set<number> {
  const its = new Set<number>();
  if (!ru.isCyrillic(word)) return its;
  for (const base of [low(first), ...bases(word)]) cases(base).forEach((form, i) => { if (low(form) === word) its.add(i); });
  return its;
}
/** The first forms a word may come from: «тиме» is «тима», «левана» is «леван». */
function bases(word: string): string[] {
  const stem = word.replace(/(?:ой|ей|ом|ем|[аяыиеуюй])$/u, '');
  return [...new Set([word, stem, `${stem}а`, `${stem}я`, `${stem}й`])].filter((one) => one.length > 1);
}

/** Everybody a question names, in its order: `words` are its words in small letters. Names of nobody I write with only stand beside a family word. */
export function whosIn(typed: string[], life: LeadLife, marks: Marks): Who[] {
  let had = NAMED_IN.get(marks);
  if (!had || had.found !== life.found || had.people !== life.people) NAMED_IN.set(marks, (had = { found: life.found, people: life.people, by: new Map() }));
  const key = typed.join(' ');
  let its = had.by.get(key);
  if (!its) had.by.set(key, (its = lookedFor(typed, life, marks)));
  return [...its];
}
/** Many rules ask it of the same question. */
const NAMED_IN = new WeakMap<Marks, { found: Entry[]; people: LeadLife['people']; by: Map<string, Who[]> }>();
function lookedFor(typed: string[], life: LeadLife, marks: Marks): Who[] {
  // "whats abues bday", "my sisters husband": typed without the apostrophe
  const words = typed.map((word) => (/^[a-z\u00e0-\u00ff]{3,}s$/u.test(word) && !named(word, life, marks) && (kinOf(word.slice(0, -1)) !== null || EN.has(word.slice(0, -1)) || named(word.slice(0, -1), life, marks)) ? `${word.slice(0, -1)}'s` : word));
  const out: Who[] = [];
  const one = (i: number): Who | null => {
    const word = words[i];
    if (word === undefined) return null;
    if (/^(?:я|i|me)$/u.test(word)) return { me: true, at: new Set([word === 'me' ? 3 : 0]), said: word, from: i, to: i };
    if (/^(?:мне|меня|мной|мною)$/u.test(word)) return { me: true, at: new Set(word === 'мне' ? [2, 5] : word === 'меня' ? [1, 3] : [4]), said: word, from: i, to: i };
    const form = FORMS.get(word);
    const kin = form?.kin ?? EN.get(word.replace(/'s$/u, '')) ?? (word.length > 2 ? BY_NAME[kinOf(word.replace(/'s$/u, '')) ?? ''] : undefined);
    if (kin) return { kin, at: form?.at ?? new Set(), said: word, from: i, to: i };
    const who = named(word, life, marks) ?? nameOnly(word, life);
    return who ? { ...who, said: word, from: i, to: i } : null;
  };
  for (let i = 0; i < words.length; i++) {
    const adjective = /^(\p{L}{2,})(?:ин|ын)(?:а|о|ы|ого|ому|ым|ом|ой|у)?$/u.exec(words[i])?.[1]; // «олин муж», «маминой сестре»
    const whose = adjective && !/^маш$/u.test(adjective) && (FORMS.has(words[i + 1] ?? '') || !one(i)) ? [`${adjective}а`, `${adjective}я`].map((base) => FORMS.get(base) ? { kin: (FORMS.get(base) as { kin: Kin }).kin, at: new Set([1]), said: base, from: i, to: i } as Who : (() => { const who = named(base, life, marks); return who ? { ...who, said: base, from: i, to: i } as Who : null; })()).find(Boolean) : null;
    const owner = whose && FORMS.has(words[i + 1] ?? '') ? whose : undefined;
    if (owner) { const mine = one(i + 1) as Who; out.push(filled({ ...mine, of: filled(owner, life, marks), from: i }, life, marks)); i += 1; continue; }
    // «мамино давление», «папин телефон»
    if (whose && !owner && words[i + 1]) { out.push(filled(whose, life, marks)); continue; }
    const who = one(i);
    if (!who) continue;
    let next = i + 1;
    if (who.kin && !who.me) {
      // "my sister's husband": the owner comes first in English
      if (/'s$/u.test(words[i]) && EN.has(words[next] ?? '')) { const its = one(next) as Who; out.push(filled({ ...its, of: filled(who, life, marks), from: i }, life, marks)); i = next; continue; }
      if (words[next] === 'of') next += 1;
      while (/^(?:мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}|my|our|the)$/u.test(words[next] ?? '')) next += 1;
      const other = one(next);
      const their = other && !other.me && (words[i + 1] === 'of' || (other.at.has(1) && ![...who.at].some((each) => each !== 1 && other.at.has(each) && !other.kin && other.at.size === 1 && !who.at.has(1))));
      if (their && !(other.at.has(0) && who.at.has(0))) { out.push(filled({ ...who, of: filled(other, life, marks), to: next }, life, marks)); i = next; continue; }
      // «моя подруга аня», «сестре оле»: one person, by both
      if (other && !other.me && !other.kin && [...who.at].some((each) => other.at.has(each))) { out.push({ ...other, from: i }); i = next; continue; }
    } else if (/'s$/u.test(words[i]) && EN.has(words[next] ?? '')) { const its = one(next) as Who; out.push(filled({ ...its, of: who, from: i }, life, marks)); i = next; continue; }
    out.push(filled(who, life, marks));
  }
  return out;
}

function filled(who: Who, life: LeadLife, marks: Marks): Who {
  if (who.name || who.me || !who.kin) return who;
  if (!who.of) {
    const mine = ofMine(who.kin, life, marks);
    if (mine) return { ...who, ...mine };
    // my niece is my sister's daughter
    if (who.kin === 'niece' || who.kin === 'nephew') {
      for (const kin of ['sister', 'brother'] as const) { const near = ofMine(kin, life, marks); const its = near && tie(who.kin === 'niece' ? 'daughter' : 'son', { kin, ...near, at: new Set(), said: '', from: 0, to: 0 }, life); if (its) return { ...who, first: its.name, entry: its.entry }; }
    }
    return who;
  }
  const its = tie(who.kin, who.of, life);
  return its ? { ...who, first: its.name, entry: its.entry } : who;
}

const cap = (word: string) => word.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
const NO_NAME = new Set('и а но он она они я мы ты вы у в на с не да уже теперь сегодня вчера новый новая мой моя наш наша его ее их моего нашего the and a an his her my our now today new named called who that this it is was будьте'.split(' '));
/** «Дениса» is «Денис», «Вероникой» «Вероника»: the first form, when another line has it, or by its ending. */
function firstForm(word: string, life: LeadLife, man: boolean | null): string {
  if (!ru.isCyrillic(word)) return cap(word);
  const maybe = bases(low(word)).filter((base) => cases(base).some((form) => low(form) === low(word)));
  const seen = new Map(maybe.map((base) => [base, 0]));
  // only the lines that have one of them, by the index
  const some = [false, true].flatMap((chats) => linesWith(life.found, new Set(maybe.flatMap((base) => stemsOf(base))), chats));
  const start = maybe.length ? beginOf(maybe) : '';
  for (const { kind, text } of maybe.length ? some : []) if (kind === 'chat' || kind === 'calendar' || OWN.has(kind)) {
    const all = low(text);
    for (const [at, end] of placesOf(all, start, seen)) { const one = all.slice(at, end); seen.set(one, (seen.get(one) as number) + 1); }
  }
  const best = [...seen].filter(([base]) => man === null || man !== /[ая]$/u.test(base)).sort((a, b) => b[1] - a[1])[0];
  return cap(best && best[1] > 0 ? best[0] : low(word));
}

/** What somebody's husband, wife or child is called, by a line that says it. */
export function tie(kin: Kin, whose: Who, life: LeadLife): { name: string; entry: Entry } | null {
  const first = whose.first;
  if (!first) return null;
  const is = (word: string) => low(word) === low(first) || isPetOf(first, low(word)) || (!ru.isCyrillic(word) && sameName(first, word));
  const lines = life.found.filter(({ kind, day }) => day <= life.today && (kind === 'chat' || kind === 'calendar' || OWN.has(kind)));
  const saidBy = (entry: Entry) => { const told = entry.kind === 'chat' ? toldIn(entry.text) : null; return { by: told?.by ?? null, words: told?.words ?? '', mine: told ? told.mine : entry.kind === 'chat' ? '' : entry.text }; };
  if (kin === 'husband' || kin === 'wife') {
    for (const entry of lines) {
      const { by, words, mine } = saidBy(entry);
      for (const text of [mine, words]) {
        const pair = /(?:свадьб\p{L}+|wedding(?: of)?|married|:)?\s*(\p{Lu}\p{L}+)(?:,| и| and| &)\s*(\p{Lu}\p{L}+)(?='s wedding|,? (?:будьте|get|got|are getting)|\s*$|[!.,])/u.exec(text);
        if (pair && /(?<!\p{L})(?:свадьб\p{L}+|невест\p{L}+|жених\p{L}*|поженил\p{L}+|расписал\p{L}+|будьте счастливы|wedding|married|newlyweds)(?!\p{L})/iu.test(text)) {
          const [a, b] = [pair[1], pair[2]];
          if (is(a) !== is(b)) return { name: firstForm(is(a) ? b : a, life, kin === 'husband'), entry };
        }
      }
      const theirs = whose.name && by === whose.name ? /(?<!\p{L})(?:мой муж|моя жена|my husband|my wife),? (?!(?:is|was|has|had|and|said)(?!\p{L}))(\p{Lu}\p{L}+)/u.exec(words)?.[1] : undefined;
      const said = theirs ?? /(\p{L}+)['’]s (?:husband|wife),? (\p{Lu}\p{L}+)/u.exec(mine)?.slice(1).filter((_, i, both) => i === 1 && is(both[0]))[0] ?? /(?<!\p{L})(?:муж|жена) (\p{L}+),? (\p{Lu}\p{L}+)/u.exec(mine)?.slice(1).filter((_, i, both) => i === 1 && is(both[0]))[0];
      if (said) return { name: firstForm(said, life, kin === 'husband'), entry };
    }
    return null;
  }
  if (kin === 'daughter' || kin === 'son' || kin === 'child') {
    const word = kin === 'son' ? '(?:сын\\p{L}*|мальчик\\p{L}*|son|boy)' : kin === 'daughter' ? '(?:доч\\p{L}+|девочк\\p{L}+|daughter|girl)' : '(?:сын\\p{L}*|мальчик\\p{L}*|доч\\p{L}+|девочк\\p{L}+|реб[её]н\\p{L}+|son|boy|daughter|girl|baby|kid)';
    const born = /(?<!\p{L})(?:родила?|родил(?:ся|ась)|had (?:a|the|our) (?:baby|girl|boy)|gave birth|is here|was born)(?!\p{L})/iu;
    for (const entry of lines) {
      const { by, words, mine } = saidBy(entry);
      // «Марин я родила. девочка, 3400, Вероника», from her
      if (whose.name && by === whose.name && born.test(words) && new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'iu').test(words)) {
        const name = [...words.slice(words.search(born)).matchAll(/(?<=[\s,(])\p{Lu}\p{L}{2,}/gu)].map(([one]) => one).find((one) => !NO_NAME.has(low(one)) && !/^(?:Мар|Девоч|Мальч|Girl|Boy|Baby)/u.test(one));
        if (name) return { name: firstForm(name, life, null), entry };
      }
      // «его зовут леван, ему 44, есть дочь тамара», "Leo has a daughter, Mia"
      const has = new RegExp(`(?:есть|has|got|with|их|его|е[её]|his|her|their) (?:a |an |one |взросл\\p{L}+ |маленьк\\p{L}+ )?${word},? (?:named |called |по имени |зовут )?(\\p{L}{3,})`, 'iu').exec(mine) ?? new RegExp(`${word} (\\p{L}{3,})(?=$|[.,!])`, 'iu').exec(mine);
      if (has && !NO_NAME.has(low(has[1])) && (mine.match(/\p{L}+/gu) ?? []).some(is)) return { name: firstForm(has[1], life, kin === 'son' ? null : false), entry };
    }
    return null;
  }
  return null;
}

/** A drawn-out sound, one letter again and again, passes for any name that has it. */
const ONE_LETTER = /^(\p{L})\1+$/iu;
/** Whether words name somebody, by their first name, a pet name of it, or what they are to me. */
export function namesThem(who: Who, text: string): boolean {
  let known = THEM.get(who);
  if (!known) {
    const first = who.first ?? (who.name ? firstOf(who.name) : null);
    const kin = who.kin && !who.of ? kinOf(who.said) ?? (who.name ? kinOf(firstOf(who.name)) : null) : who.name ? kinOf(firstOf(who.name)) : null;
    // each rule reads the question anew, and the same name was held against every word of a life each time
    const key = `${kin ?? ''}|${first ?? ''}`;
    known = first === null && kin === null ? undefined : HELD.get(key);
    if (!known) {
      if (HELD.size > 1) HELD.clear();
      HELD.set(key, (known = { kin, first, forms: new Set(first === null ? [] : cases(low(first))), words: new Map() }));
    }
    THEM.set(who, known);
  }
  const { kin, first, forms, words } = known;
  return (text.match(/\p{L}+/gu) ?? []).some((word) => {
    let is = words.get(word);
    if (is === undefined) words.set(word, (is = !ONE_LETTER.test(word) && ((kin !== null && kinOf(word) === kin) || (first !== null && word.length > 1 && (forms.has(low(word)) || sameName(first, word) || isPetOf(first, low(word)))))));
    return is;
  });
}
/** What somebody is known by, and the words already held against it. */
type Known = { kin: string | null; first: string | null; forms: Set<string>; words: Map<string, boolean> };
const THEM = new WeakMap<Who, Known>();
/** The same by the name itself, for the last two people asked about: more would take a phone too much room. */
const HELD = new Map<string, Known>();
/** «Оле», «маме», «моей племяннице», as a sentence has them; in English the name alone. `at`: 0 to 5, the case. */
export function saidOf(who: Who, at: number, russian: boolean): string {
  if (who.me) return russian ? ['я', 'меня', 'мне', 'меня', 'мной', 'мне'][at] : 'I';
  const kin = !who.of && (!who.first || kinOf(who.first)) ? who.kin ?? null : null;
  if (!russian) return kin ? (KIN_NAME[kin] && ['mom', 'dad', 'grandma', 'grandpa'].includes(kin) ? KIN_NAME[kin] as string : `my ${kin}`) : who.first ?? `${who.of ? possessive(who.of) : 'my'} ${who.kin}`;
  if (who.first && !kinOf(who.first)) { const first = ru.isCyrillic(who.first) ? low(who.first) === who.first.toLowerCase() ? who.first : who.first : who.first; return ru.isCyrillic(first) ? cap(cases(first.toLowerCase())[at] ?? first) : first; }
  const base = who.kin ? (RU.find(([one]) => one === who.kin) as [Kin, string[][]])[1][0][at] : who.said;
  return who.of ? `${base} ${saidOf(who.of, 1, true)}` : base;
}
const possessive = (who: Who): string => { const name = saidOf(who, 0, false); return who.me ? 'my' : `${name}'s`; };
