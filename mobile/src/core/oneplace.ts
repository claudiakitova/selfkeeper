// One person has one place in my family. What a note, a diary line, a wedding, a birthday in the calendar, somebody's page or an answer of mine
// says of a person stands above any word from a chat: my husband is no daughter, my sister no child, and the other way round.
//
// Only what shuts a guess out is read here, so it may be read loosely; who somebody is is told by whois.ts and by their page. In English and
// Russian. Phone-only.

import { sameName } from './again.ts';
import type { Entry } from './ask.ts';
import { addDays } from './dates.ts';
import { closeOne, isEx, kinOf } from './kin.ts';
import { OWN, type LeadLife } from './lead.ts';
import { firstOf } from './names.ts';
import { whoIs } from './people.ts';
import { cases, isPetOf } from './pets.ts';
import { spokenRoles } from './whois.ts';

/** What somebody is to me, as far as one shuts out the other: my husband and my ex are both `love`. */
export type Place = 'love' | 'son' | 'daughter' | 'child' | 'mom' | 'dad' | 'sister' | 'brother' | 'grandma' | 'grandpa' | 'relative' | 'friend' | 'other';

const L = '(?<!\\p{L})';
const E = '(?!\\p{L})';
const PLACES: [Place, RegExp][] = ([
  ['love', 'husband|hubby|wife|wifey|spouse|boyfriend|girlfriend|bf|gf|partner|fianc[eé]e?|муж(?:а|у|ем|е)?|жен(?:а|ы|е|у|ой)|супруг\\p{L}*|жених(?:а|у|ом|е)?|невест(?:а|ы|е|у|ой)|(?:мой|моего|моему|моим) пар(?:ень|ня|ню|нем)|(?:моя|моей|мою) девушк\\p{L}+'],
  ['son', 'son|stepson|сын(?:а|у|ом|е|ок|очек)?'], ['daughter', 'daughter|stepdaughter|доч(?:ь|ери|ерью|ка|ки|ке|ку|кой)'],
  ['relative', 'aunt(?:ie|y)?|uncle|cousin|nephew|niece|(?:mother|father|sister|brother|son|daughter)[- ]in[- ]law|т[её]т(?:я|и|е|ю|ей)|дяд(?:я|и|е|ю|ей)|племянни\\p{L}+|кузин\\p{L}*|кузен\\p{L}*|свекр\\p{L}+|т[её]щ\\p{L}+|тесть|зять|невестк\\p{L}+|вну(?:к|чк)\\p{L}*|grandson|granddaughter'],
  ['friend', 'friend|bff|bestie|buddy|друг(?:а|у|ом|е)?|подруг(?:а|и|е|у|ой)'],
  ['other', 'boss|manager|colleague|co-?worker|roommate|flatmate|housemate|neighbou?r|classmate|teacher|professor|student|landlord|landlady|doctor|dentist|therapist|начальни\\p{L}+|коллег\\p{L}*|сосед\\p{L}*|однокласс\\p{L}+|однокурс\\p{L}+|учител\\p{L}+|преподавател\\p{L}+|студент\\p{L}*|врач\\p{L}*'],
] as [Place, string][]).map(([place, words]) => [place, new RegExp(`${L}(?:${words})${E}`, 'iu')]);
const KIN: Record<string, Place> = { Mom: 'mom', Dad: 'dad', Sister: 'sister', Brother: 'brother', Grandma: 'grandma', Grandpa: 'grandpa' };
/** Somebody else's: "Vera's husband", «муж Веры», "her son". */
const THEIRS = /(?:\p{L}['’]s|(?<!\p{L})(?:his|her|their|его|е[её]|их))\s*$/iu;

/** Whose: "my mother's father" and «папа мамы» are a grandfather, "my daughter's teacher" is no daughter. Null where it can't be told: "my son's mom". */
function through(owner: Place, one: Place | null): Place | null {
  if (one === null || one === 'friend' || one === 'other' || one === 'relative') return one;
  const [parent, sibling, love, child] = [/^(?:mom|dad)$/u, /^(?:sister|brother)$/u, /^love$/u, /^(?:son|daughter|child)$/u].map((is) => is.test(one));
  if (/^(?:mom|dad)$/u.test(owner)) return parent ? (one === 'mom' ? 'grandma' : 'grandpa') : sibling ? 'relative' : null;
  if (owner === 'love') return parent || sibling ? 'relative' : null;
  return /^(?:sister|brother|son|daughter|child)$/u.test(owner) && (love || child) ? 'relative' : null;
}
/** After "my mother": "'s father", and not "'s birthday". */
const HAS = /^(?:['’]s|s['’])\s+(?!(?:big |\d+\p{L}* )?(?:birthday|b-?day))/iu;
/** After «папа»: «мамы», «моей мамы». */
const OF_WHOM = /^\s+(?:(?:мо|наш)(?:ей|его) )?(\p{Ll}+)/u;
/** «Мамин папа», «папина сестра». */
const MOMS = /^(мам|пап)ин(?:а|о|ы|у|ой|ого|ому|ым)?$/iu;

/** The place the first such word of a text gives, or null: "my husband since 2015", «муж», "a friend from rowing". */
function placeIn(text: string): Place | null {
  const plain = text.replace(/ё/gu, 'е');
  let [first, at, end]: [Place | null, number, number] = [null, Infinity, 0];
  for (const [place, is] of PLACES) { const found = is.exec(plain); if (found && found.index < at) [first, at, end] = [place, found.index, found.index + found[0].length]; }
  for (const { 0: word, index } of plain.matchAll(/\p{L}+/gu)) {
    if (index >= at) break;
    const moms = MOMS.exec(word);
    if (moms) return through(/^м/iu.test(moms[1]) ? 'mom' : 'dad', placeIn(plain.slice(index + word.length)));
    const kin = KIN[kinOf(word.toLowerCase()) ?? ''];
    if (kin) { [first, at, end] = [kin, index, index + word.length]; break; }
  }
  if (first === null || THEIRS.test(plain.slice(0, at))) return null;
  const rest = plain.slice(end);
  const has = HAS.exec(rest);
  if (has) return through(first, placeIn(rest.slice(has[0].length)));
  const owner = OF_WHOM.exec(rest);
  const whose = owner && /[аеийоуыэюя]$/u.test(owner[1]) ? placeIn(owner[1]) : null;
  return whose ? through(whose, first) : first;
}

const ANSWER = /^(?:My answer to|Мой ответ на(?: вопрос)?) [“«"](.+?)[”»"]:\s*(.+)$/isu;
const BARE_ANSWER = /^(.+?\?)\s+(.+)$/su;
const A_BIRTHDAY = /birthday|b-?day|рождени|(?<!\p{L})др(?!\p{L})/iu;
const NONE = /^\W*(?:no(?:ne|body|pe)?|not? (?:any|one)|zero|0|нет|никого|ни одного)(?!\p{L})/iu;
const CHILDREN = /(?<!\p{L})(?:kids?|child(?:ren)?|sons?|daughters?|дет(?:и|ей)|реб[её]н\p{L}+|сын(?:а|овья)?|доч(?:ь|ери|ка|ки))(?!\p{L})/iu;
const NO_CHILDREN = /(?<!\p{L})(?:i|we)(?: (?:don['’]?t|do not|never|still don['’]?t))(?: \p{L}+)? (?:have|had) (?:any )?(?:kids|children)|(?<!\p{L})(?:i|we) have no (?:kids|children)|no (?:kids|children) of (?:my|our) own|i(?:['’]?m| am) (?:childless|child-?free)|у (?:меня|нас)(?: \p{L}+)? нет (?:своих )?детей|детей (?:у (?:меня|нас) )?(?:пока )?нет(?!\p{L})|(?<!\p{L})я (?:бездетн|чайлдфри)/iu;
const IF = /(?<!\p{L})(?:if|when|unless|если|когда|бы)(?!\p{L})|\?/iu;

type Said = { /** by a line that has a birthday, or an answer of mine */ named: { word: string; place: Place }[]; /** the newest day I say that I have no children */ childless: string };
const SAID = new WeakMap<Entry[], Said>();
/** What my calendar and my answers say, read once for a life. */
function saidIn({ found, today }: LeadLife): Said {
  let its = SAID.get(found);
  if (its) return its;
  SAID.set(found, (its = { named: [], childless: '' }));
  const add = (text: string, place: Place | null) => { if (place) for (const [word] of text.matchAll(/\p{Lu}[\p{L}-]+/gu)) if (!kinOf(word)) (its as Said).named.push({ word, place }); };
  for (const { kind, day, text } of found) {
    if (day > today && kind !== 'calendar') continue;
    if (kind !== 'calendar' && !OWN.has(kind)) continue;
    if (text.length < 200 && A_BIRTHDAY.test(text)) add(text, placeIn(text));
    if (kind === 'calendar') continue;
    const answer = ANSWER.exec(text) ?? (kind === 'my answer' ? BARE_ANSWER.exec(text) : null);
    if (answer) {
      const [, asked, told] = answer;
      // "Who is Hugo to me?" "my husband", and "Who is my husband?" "Hugo"
      add(asked, placeIn(told));
      if (!CHILDREN.test(told)) add(told, placeIn(asked));
      if (CHILDREN.test(asked) && NONE.test(told) && day > its.childless) its.childless = day;
    } else if (day > its.childless && kind !== 'comment' && NO_CHILDREN.test(text)) {
      const one = text.split(/[.!?\n]+/u).find((each) => NO_CHILDREN.test(each)) ?? '';
      if (!IF.test(one)) its.childless = day;
    }
  }
  return its;
}

const PLACED = new WeakMap<Entry[], Map<string, Set<Place>>>();
/** Every place my own words give somebody. */
function placesOf(name: string, life: LeadLife): Set<Place> {
  let had = PLACED.get(life.found);
  if (!had) PLACED.set(life.found, (had = new Map()));
  const page = whoIs(life.mine, name);
  const key = `${name}\n${page ?? ''}`;
  let its = had.get(key);
  if (its) return its;
  had.set(key, (its = new Set()));
  if (page) { const place = closeOne(page) || isEx(page) ? placeIn(page) ?? 'love' : placeIn(page); if (place) its.add(place); }
  const first = firstOf(name);
  for (const { role, wed } of spokenRoles(life, name, OWN)) { const place = wed ? 'love' : placeIn(role ?? ''); if (place) its.add(place); }
  const forms = new Set(cases(first.toLowerCase()));
  for (const { word, place } of saidIn(life).named) if (forms.has(word.toLowerCase()) || sameName(first, word) || isPetOf(first, word.toLowerCase())) its.add(place);
  return its;
}

const A_CHILD = new Set<Place>(['son', 'daughter', 'child']);
const YEARS = 5 * 365; // days: "we have no children yet", and a child who writes to me is at least that old
/** Whether my own words leave room for somebody to be that to me. A friend may be a chat called "Sis" to me, and no child of mine. */
export function mayBe(place: Place, name: string, life: LeadLife): boolean {
  const its = placesOf(name, life);
  if (A_CHILD.has(place)) {
    const { childless } = saidIn(life);
    if ([...its].some((one) => !A_CHILD.has(one) || (one !== place && one !== 'child' && place !== 'child'))) return false;
    if (its.size || !childless) return true;
    const from = life.people.find((one) => one.name === name && !one.group)?.first ?? '';
    return from.length === 10 && from >= addDays(childless, YEARS);
  }
  return [...its].every((one) => one === place || (one === 'friend' && !/^(?:sister|brother)$/u.test(place)));
}

/** Somebody who calls me "Mom" or «пап», unless they are a parent of mine by the name of the chat, or something else by my own words. */
export const isMyChild = (name: string, life: LeadLife): boolean => !!life.child?.(name) && !name.split(' ').some(kinOf) && mayBe('child', name, life);
/** Whether notes, a page or the calendar already name another child of that kind. */
export const childSaid = (son: boolean, life: LeadLife): string[] => life.people.filter(({ name, group }) => !group && placesOf(name, life).has(son ? 'son' : 'daughter')).map(({ name }) => name);

const ANIMAL = 'cats?|kitten|kitty|dog|puppy|pup|rabbit|bunny|hamster|parrot|horse|turtle|tortoise|ferret|budgie|hen|кот(?:а|ик|ика|енок|енка)?|кошк\\p{L}+|кошечк\\p{L}+|собак\\p{L}*|собачк\\p{L}+|п[её]с|пса|щен(?:ок|ка)|кролик\\p{L}*|хомяк\\p{L}*|попуга\\p{L}+|лошад\\p{L}+|черепах\\p{L}+';
/** Only an animal does or has that: "my dog Rex" beside my daughter leaves her my daughter. */
const LIKE_ONE = new RegExp(`${L}(?:paws?|purr\\p{L}*|meow\\p{L}*|litter ?box|лап(?:ы|ками|ки)|мурлы\\p{L}+|мяука\\p{L}+|мяу|лоток|лотк\\p{L}+)${E}`, 'iu');
const PETS = new WeakMap<Entry[], Set<string>>();
/** The names my own lines give to animals: "adopted a cat, Pixel", «взяли кошку, назвали Плюша». */
function petNames(found: Entry[]): Set<string> {
  let names = PETS.get(found);
  if (names) return names;
  PETS.set(found, (names = new Set()));
  const N = '(\\p{Lu}\\p{Ll}+)';
  const said = [
    new RegExp(`${L}(?:[Mm]y|[Oo]ur|[Нн]аш\\p{L}{0,2}|[Мм]о[йяюе]\\p{L}{0,2}) (?:\\p{L}+ )?(?:${ANIMAL}),? ${N}`, 'gu'), new RegExp(`${L}(?:${ANIMAL}), ${N}(?=[,.!?]|$)`, 'gu'),
    new RegExp(`${L}(?:${ANIMAL})(?! (?:walker|sitter|groomer|trainer))[^.!?\\n]{0,40}(?:named|called|name (?:is|was)|назвал\\p{L}*|зовут|кличк\\p{L}+|по имени)(?: (?:him|her|it|е[её]|его))? ${N}`, 'gu'),
    new RegExp(`(?<!\\p{L})${N},? (?:(?:our|my|the|is|наш|наша|мой|моя|это) )+(?:\\p{L}+ )?(?:${ANIMAL})${E}(?! (?:walker|sitter|groomer|trainer|person|lover))`, 'gu'),
  ];
  const any = new RegExp(`${L}(?:${ANIMAL})${E}`, 'iu');
  for (const { kind, text } of found) if (OWN.has(kind) && text.length < 6000 && any.test(text)) for (const one of said) for (const match of text.matchAll(one)) names.add(match[1].toLowerCase());
  return names;
}
/** "My daughter Pixel knocked the vase over": a cat, by this line or another. `sentence`: where the word stands. */
export const isAnimal = (name: string | null, sentence: string, life: LeadLife): boolean => {
  if (LIKE_ONE.test(sentence)) return true;
  if (name === null || life.people.some((one) => !one.group && sameName(firstOf(one.name), name))) return false;
  const pets = petNames(life.found);
  return [name.toLowerCase(), ...cases(name.toLowerCase())].some((form) => pets.has(form));
};
