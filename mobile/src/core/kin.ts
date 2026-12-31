// Family words and the people behind them, so what I said about a person holds under every name they go by: my calendar
// says "Grandpa's birthday" or «День рождения дедушки», my chats have him as Viktor Novak, and "my grandfather" is what
// I wrote on his page. Used by Today (thisday.ts, today.ts) to keep someone who has died, or whom I keep out of it, out
// of it in any of these words. Phone only: it reads what I typed on the phone (mine.ts).

import { family, FAMILY } from './birthdays.ts';
import type { Person } from './life.ts';
import { saidUnder, type Mine } from './mine.ts';
import { alsoCalled } from './people.ts';
import { joins } from './same.ts';
import { casefold } from './text.ts';

const fold = (word: string) => casefold(word).replace(/ё/g, 'е');
/** A word as the family words are kept (kinWords). */
export const foldWord = fold;

/** More forms than a birthday line needs (birthdays.ts: FAMILY, which the computer shares): how people name a contact,
 * and the other cases of the Russian words. */
const MORE = new Map<string, string>(
  (
    [
      ['Mom', 'mama mamma momma mummy mami mamá mamita mutti maman mamãe мамуся маму мамой мамочку мамочки мамочке мамули мамуле'],
      ['Dad', 'papa pops papi papá papito papai babbo vati тато папу папой папочку папочки папочке папули отец отца отцу отцом'],
      ['Grandma', 'nana gran gramma grannie babushka oma omi abue abuela abuelita nonna mamie babcia yiayia vovó бабушку бабушкой бабули бабуле бабулю бабуся'],
      ['Grandpa', 'granddad grandad gramps grandpapa grampa grampy dedushka opa abuelo abuelito nonno dziadek vovô дед деду дедом дедушку дедушкой дедули дедуле дедулю'],
      ['Sister', 'hermana hermanita sorella schwester сестру сестрой сестрёнки сестрёнке сестрёнку сестричка'],
      ['Brother', 'hermano hermanito fratello bruder братом братишка братик'],
    ] as [string, string][]
  ).flatMap(([kin, words]) => words.split(' ').map((word) => [fold(word), kin] as [string, string])),
);
/** A contact may be called this («Баба Нина», «Мать»), but in a sentence the word is too often something else. */
const ONLY_NAMES = new Map<string, string>([['баба', 'Grandma'], ['мать', 'Mom'], ['матери', 'Mom']]);

/** The family word a word is, or null: "Mama", «маме» and "mother" are "Mom". */
export function kinOf(word: string): string | null {
  let is = KIN_WORDS.get(word);
  if (is === undefined) {
    if (KIN_WORDS.size > 20000) KIN_WORDS.clear();
    KIN_WORDS.set(word, (is = family(word) ?? MORE.get(fold(word)) ?? ONLY_NAMES.get(fold(word)) ?? null));
  }
  return is;
}
/** Words looked up already. */
const KIN_WORDS = new Map<string, string | null>();

/** Every way to write one family word in a sentence, folded: "Grandpa" → grandpa, grandfather, дедушка, дедушке... */
export function kinWords(kin: string): string[] {
  const out: string[] = [];
  for (const words of [FAMILY, MORE]) for (const [word, of] of words) if (of === kin) out.push(fold(word));
  return out;
}

const wordsOf = (text: string) => text.split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean);

/** Words that may stand before the family word without changing whose it is. */
const BEFORE = new Set('my our the dear beloved late older elder younger big little мой моя мои наш наша дорогой дорогая любимый любимая родной родная старший старшая младший младшая'.split(' '));

/**
 * Who someone is to me when my words say it plainly: "my grandfather, who taught me to fish" → Grandpa, «мой дедушка
 * Виктор» → Grandpa, with the names said right after it. Null when the words are about somebody else's family ("Leo's
 * dad", «мамин папа», "my sister's father") or only like family ("like a sister to me").
 */
export function relationOf(text: string): { kin: string; names: string[] } | null {
  const words = wordsOf(text.split(/[,.;:(!?\n]/)[0]);
  for (let i = 0; i < words.length; i++) {
    const kin = kinOf(words[i]);
    if (!kin) {
      if (BEFORE.has(fold(words[i]))) continue;
      return null;
    }
    const after = words.slice(i + 1);
    if (after[0] && (kinOf(after[0]) || /^(?:of|in-law)$/i.test(after[0]))) return null; // «папа мамы», "father of my children"
    const names: string[] = [];
    for (const word of after) {
      if (!/^\p{Lu}/u.test(word)) break;
      names.push(word);
    }
    return { kin, names };
  }
  return null;
}

/** What someone is to me that isn't one of the family words above, as a question says it and as I said it on their page. `own`:
 * the Russian word means somebody else too («девушка», «парень»), so it counts only with "my" before it. */
const ROLES: { role: string; en: string; ru: string; own?: true }[] = [
  { role: 'husband', en: 'husband|hubby', ru: 'муж(?:а|у|ем|е)?' }, { role: 'wife', en: 'wife', ru: 'жен(?:а|ы|е|у|ой)' },
  { role: 'boyfriend', en: 'boyfriend|bf', ru: 'пар(?:ень|ня|ню|нем|не)', own: true }, { role: 'girlfriend', en: 'girlfriend|gf', ru: 'девушк(?:а|и|е|у|ой)', own: true },
  { role: 'partner', en: 'partner', ru: 'партнер\\p{L}*', own: true }, { role: 'fiancé', en: 'fianc[eé]e?', ru: 'жених(?:а|у|ом|е)?|невест(?:а|ы|е|у|ой)', own: true },
  { role: 'son', en: 'son', ru: 'сын(?:а|у|ом|е|ок|очек)?' }, { role: 'daughter', en: 'daughter', ru: 'доч(?:ь|ери|ерью|ка|ки|ке|ку|кой)' },
  { role: 'cousin', en: 'cousin', ru: 'кузен\\p{L}*|кузин\\p{L}*|двоюродн\\p{L}+ (?:брат|сестр)\\p{L}*' }, { role: 'nephew', en: 'nephew', ru: 'племянник\\p{L}*' }, { role: 'niece', en: 'niece', ru: 'племянниц\\p{L}*' },
  { role: 'boss', en: 'boss|manager', ru: 'начальни(?:к\\p{L}*|ц\\p{L}+)|босс\\p{L}*' }, { role: 'roommate', en: 'roommate|flatmate|housemate', ru: 'сосед\\p{L}* по (?:комнате|квартире)' },
  { role: 'therapist', en: 'therapist|psychologist', ru: 'психолог\\p{L}*|терапевт\\p{L}*' }, { role: 'doctor', en: 'doctor', ru: 'врач\\p{L}*', own: true }, { role: 'teacher', en: 'teacher', ru: 'учител\\p{L}+', own: true },
  { role: 'best friend', en: 'best friend|bff|bestie', ru: 'лучш\\p{L}+ (?:друг|подруг)\\p{L}*', own: true },
  { role: 'ex', en: 'ex(?:[- ](?:husband|wife|boyfriend|girlfriend|partner))?', ru: 'бывш\\p{L}+(?: (?:муж|жен|парн|девушк)\\p{L}*)?', own: true },
];
const FIRST = `^(?:(?:${[...BEFORE].join('|')}|и|and) )*`;
const roles = ROLES.map((one) => ({
  ...one,
  is: new RegExp(`${FIRST}(?:${one.en}|${one.ru})(?![\\p{L}\\p{N}]|['’-]\\p{L})(?! (?:of|\\p{L}+['’]s|мо(?:ей|его)|наш(?:ей|его)) )`, 'u'),
  asked: new RegExp(`(?<![\\p{L}\\p{N}-])(?:(?:my|our) (?:${one.en})|(?:(?:мо(?:й|я|его|ему|ей|им|ем|ю)|сво(?:й|я|его|ему|ей|им|ем|ю)|наш(?:а|его|ему|ей|им|ем|у)?) )${one.own ? '' : '?'}(?:${one.ru}))(?![\\p{L}\\p{N}]|-\\p{L})`, 'iu'),
}));

/** The word for somebody in a question that is about "my husband", «мужу»: where it stands, and everyone my words call that. */
export function rolesAsked(question: string, mine: Mine): { role: string; at: number; end: number; names: string[] }[] {
  const told = saidUnder(mine, 'person:').filter(([id]) => id.endsWith(':is'));
  const text = question.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
  return roles.flatMap(({ role, is, asked }) => {
    const found = asked.exec(text);
    return found ? [{ role, at: found.index, end: found.index + found[0].length, names: told.filter(([, words]) => is.test(fold(words.split(/[,.;:(!?\n]/)[0].trim()))).map(([id]) => id.slice(0, -3)) }] : [];
  });
}

/** The ones a line of mine about a loss may call by what they are to me and not by a name ("My husband died"), each with the forms it has
 * there. Not a boss or a doctor: I may have had many. */
const CLOSE_ONES: Record<string, string> = {
  husband: 'husband hubby муж мужа мужу мужем', wife: 'wife жена жены жене жену женой', boyfriend: 'boyfriend bf', girlfriend: 'girlfriend gf', partner: 'partner партнер партнера',
  fiancé: 'fiance fiancé жених жениха женихом невеста невесты невесту невестой', son: 'son сын сына сыну сыном сынок', daughter: 'daughter дочь дочери дочерью дочка дочки дочку',
  cousin: 'cousin', nephew: 'nephew племянник племянника', niece: 'niece племянница племянницу', 'best friend': 'friend друг друга подруга подругу подруги',
};
/** Whether a word is one of those: "husband", «мужа». */
const CLOSE_WORDS = new Set(Object.values(CLOSE_ONES).join(' ').split(' '));
export const isCloseWord = (word: string): boolean => CLOSE_WORDS.has(word);
/** What my words about someone say they are ("my husband, since 2019"), with the forms of the word; null for anyone else, and for an ex. */
export function closeOne(words: string): { role: string; forms: string[] } | null {
  const told = fold(words.split(/[,.;:(!?\n]/)[0].trim());
  const found = roles.find(({ role, is }) => CLOSE_ONES[role] && is.test(told));
  return found && !isEx(words) ? { role: found.role, forms: CLOSE_ONES[found.role].split(' ') } : null;
}

/** Whether my words about someone say they are an ex: "my ex-husband", «бывшая». */
const FORMER = /бывш\p{L}* (?!муж|жен|парн|девуш)\p{L}/iu; // "бывший коллега" is a former anything, no ex
export const isEx = (words: string): boolean => !FORMER.test(words) && roles.some(({ role, is }) => role === 'ex' && is.test(fold(words.split(/[,.;:(!?\n]/)[0].trim())));

/** The people one name or family word may mean. `person` is the one in my chats, when it can only be one. */
export type Meant = { names: string[]; person: string | null };

/**
 * Finds whom a birthday line means. A name of someone in my chats is that person (`named`: today.ts personNamed), and
 * so is a name I joined to theirs. A family word is everyone who may be that to me: a contact called that in either
 * language, someone whose page says it in my words, a name I marked that isn't in my chats. When a word may mean
 * several people, all are given, so a mark on any of them counts.
 */
export function whoIsMeant(people: Person[], mine: Mine, named: (name: string) => string | null): (who: string) => Meant {
  const chats = new Set<string>();
  const byKin = new Map<string, Set<string>>();
  const byWord = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, name: string) => {
    const had = map.get(key);
    if (had) had.add(name);
    else map.set(key, new Set([name]));
  };
  /** what a name says by itself: "Mama" and "Grandpa Viktor" are family words */
  const byName = (written: string, name: string) => {
    const kin = kinOf(wordsOf(written)[0] ?? '');
    if (kin) add(byKin, kin, name);
  };
  for (const person of people) {
    if (person.group) continue;
    chats.add(person.name);
    byName(person.name, person.name);
  }
  for (const [other, name] of joins(mine)) {
    byName(other, name);
    add(byWord, fold(other), name);
    for (const word of wordsOf(other)) add(byWord, fold(word), name);
  }
  for (const [id, words] of saidUnder(mine, 'person:')) {
    const at = id.lastIndexOf(':');
    const name = id.slice(0, at);
    const what = id.slice(at + 1);
    if (what === 'is') {
      const told = relationOf(words);
      if (told) add(byKin, told.kin, name);
      for (const word of told?.names ?? []) add(byWord, fold(word), name);
    } else if (what === 'names') {
      // the other names I call them, as I typed them on their page: «дед», "Gramps"
      for (const also of alsoCalled(mine, name)) {
        byName(also, name);
        add(byWord, fold(also), name);
      }
    } else if ((what === 'gone' || what === 'quiet') && !chats.has(name)) {
      byName(name, name);
      add(byWord, fold(name), name);
    }
  }
  return (who) => {
    const found = new Set<string>();
    const literal = named(who);
    if (literal) found.add(literal);
    if (!found.size) {
      const words = wordsOf(who);
      const rest = words.filter((word) => !kinOf(word));
      for (const name of byWord.get(fold(who)) ?? []) found.add(name);
      // "Grandpa Viktor": the name first, then the family word
      if (words.length > 1) for (const word of rest) {
        const person = named(word);
        if (person) found.add(person);
      }
      if (!found.size) for (const word of rest) for (const name of byWord.get(fold(word)) ?? []) found.add(name);
      // "Grandma Ann" is not Grandma Rose: a family word finds someone only while no name beside it says another
      const other = (name: string) => rest.length > 0 && wordsOf(name).some((word) => !kinOf(word)) && !wordsOf(name).some((word) => rest.some((one) => fold(one) === fold(word)));
      if (!found.size) for (const word of words) for (const name of byKin.get(kinOf(word) ?? '') ?? []) if (!other(name)) found.add(name);
    }
    const names = [...found];
    const inChats = names.filter((name) => chats.has(name));
    return { names, person: inChats.length === 1 ? inChats[0] : null };
  };
}
