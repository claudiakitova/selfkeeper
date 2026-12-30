// "How old is my son?" when one son of mine writes to me: the question with his name in it, so that whatever finds "Leo" finds him. A
// child is somebody who calls me "Mom" (young.ts). Son or daughter is told by the words: how they write of themselves in Russian, «я
// поел», and "he" or "she" in what I wrote about them. Two sons, or nothing that tells, and the question stays as it is.
//
// In English and Russian. Phone-only.

import { sameName } from './again.ts';
import { linesWith, wordsIn, type Entry } from './ask.ts';
import { kinOf } from './kin.ts';
import { toldIn } from './kinlines.ts';
import type { LeadLife } from './lead.ts';
import { firstOf } from './names.ts';
import { childSaid, isMyChild, mayBe } from './oneplace.ts';
import { cases, isPetOf } from './pets.ts';
import * as ru from './words.ts';
import { IN_JEST } from './young.ts';

const ASKED = /(?<!\p{L})(?:my|our) (?:only |little |own )?(son|daughter)(?!['’]?s? (?:in[- ]law|name))(?=['’]s|s?(?!\p{L}))/iu;
const ASKED_RU = /(?<!\p{L})(?:мо\p{L}{1,3}|наш(?![её]?л)\p{L}{0,3}) (сын(?:а|у|ом|е|очек|очка|очку)?|доч(?:ь|ка|ки|ке|ку|кой|ери|ерью))(?!\p{L})/iu;
const BARE_RU = /(?<!\p{L})(сын(?:а|у|ом|е)?|доч(?:ь|ка|ки|ке|ку|кой|ери|ерью))(?=[?.! ]*$)/iu;
const WHO = /(?<!\p{L})(?:who|name|called|кто|зовут|звать|имя|назвал\p{L}*)(?!\p{L})/iu;
const FEW = 3;

const WISHED = /(?<!\p{L})(?:happy (?:birthday|bday|b-day)|hb|hbd|с дн[её]м рождения)(?:,| to)? (?:(?:my|dear|favou?rite|дорог\p{L}+|любим\p{L}+|мо[йя]) )*(?:son|daughter|сын\p{L}*|доч\p{L}+)(?!\p{L})/iu;
/** «Доча», «сынок», said to them: it stands alone, first, or between commas. "Whose daughter is she" and «у нее дочь поступила» are about others. */
const MY_GIRL = /(?<!\p{L})my (?:\p{L}+ )?(?:girl|daughter)(?!\p{L})|(?:^|[.,!?…)] ?|(?<!\p{L})(?:мо[йя]|мил(?:ая|ой)|любимая|дорогая|привет|спасибо|умница|молодец|да|нет|ну|ок) )(?:(?:доча|доченька|дочура|дочуля)(?!\p{L})|(?:дочь|дочка)(?=\s*(?:[.,!?…)]|$)))/iu;
const CHILDREN = new WeakMap<Entry[], Set<string>>();
/** "Happy birthday son", «с днем рождения, сынок»: my child who never writes "Dad". Everybody I wrote that to, by the lines with such a
 * word and once for a life: looked for with each person I write with, it read all my lines a thousand times over. */
function calledChild(found: Entry[]): Set<string> {
  let names = CHILDREN.get(found);
  if (!names) {
    CHILDREN.set(found, (names = new Set()));
    for (const { text } of linesWith(found, [...wordsIn(found, true)].filter((word) => /^(?:son|daughter|сын|доч)/u.test(word)), true)) {
      const told = toldIn(text);
      const name = told && !told.group ? told.to ?? told.by : null;
      // "happy birthday son 😂" to a friend of fifty is a joke
      if (told && name && WISHED.test(told.mine) && !IN_JEST.test(told.mine)) names.add(name);
    }
  }
  return names;
}

const SONS = new WeakMap<Entry[], Map<string, number>>();
/** Whether they are a son (1), a daughter (-1), or nothing tells (0). */
function sonOrDaughter(name: string, { found }: LeadLife): number {
  let had = SONS.get(found);
  if (!had) SONS.set(found, (had = new Map()));
  let is = had.get(name);
  if (is === undefined) had.set(name, (is = readSonOrDaughter(name, found)));
  return is;
}
function readSonOrDaughter(name: string, found: Entry[]): number {
  let [he, she, called] = [0, 0, 0];
  const first = firstOf(name);
  // each word is compared with the name once: a long life says the same few thousand words again and again
  const them = new Map<string, boolean>();
  const isThem = (word: string): boolean => {
    let same = them.get(word);
    if (same === undefined) them.set(word, (same = sameName(first, word) || isPetOf(first, word)));
    return same;
  };
  for (const { kind, text } of found) {
    if (kind !== 'chat') continue;
    const told = toldIn(text);
    if (!told) continue;
    if (told.by === name && !told.group) {
      he += (told.words.match(/(?<!\p{L})я (?:уже |не |тоже |там )?\p{L}{2,}(?:л|лся)(?!\p{L})/giu) ?? []).length;
      she += (told.words.match(/(?<!\p{L})я (?:уже |не |тоже |там )?\p{L}{2,}(?:ла|лась)(?!\p{L})/giu) ?? []).length;
    }
    // "hb son", "thats my girl", «сынок», to themselves
    if (told.mine && !told.group && (told.to ?? told.by) === name) {
      if (/(?<!\p{L}|(?:a|his|her|your|ur|their|the|s) )son(?=\s*(?:[.!,]|$))|(?<!\p{L})(?:my (?:\p{L}+ )?(?:boy|son)|сынок|сыночек|сынуля)(?!\p{L})/iu.test(told.mine)) called += 1;
      if (MY_GIRL.test(told.mine)) called -= 1;
    } else if (told.mine && (told.to ?? told.by) !== name && (told.mine.match(/\p{L}{3,}/gu) ?? []).some(isThem)) {
      he += (told.mine.match(/(?<!\p{L})(?:he|him|his|he's|он|его|ему)(?!\p{L})/giu) ?? []).length;
      she += (told.mine.match(/(?<!\p{L})(?:she|her|hers|she's|она|ее|её|ей)(?!\p{L})/giu) ?? []).length;
    }
  }
  if (called) return called > 0 ? 1 : -1; // what I call them says more than a "he" in the same line
  return he >= FEW && he > 3 * she ? 1 : she >= FEW && she > 3 * he ? -1 : 0;
}

/** My one son or my one daughter among those I write with, or null: none, or more than one can be meant. */
export function childCalled(son: boolean, life: LeadLife): string | null {
  const children = life.people.filter(({ name, group }) => !group && !name.split(' ').some(kinOf) && (isMyChild(name, life) || (calledChild(life.found).has(name) && mayBe('child', name, life))));
  const fits = children.map(({ name }) => ({ name, is: sonOrDaughter(name, life) }));
  const [only, ...others] = fits.filter(({ is }) => is === (son ? 1 : -1));
  if (!only || others.length || fits.some(({ is }) => is === 0) || !mayBe(son ? 'son' : 'daughter', only.name, life)) return null;
  // a note names my daughter: another one by the chats alone is a guess against it
  return childSaid(son, life).some((name) => name !== only.name) ? null : only.name;
}

/** The question with my child's name for "my son" and «моя дочка», when only one of them can be meant. */
export function withMyChild(question: string, life: LeadLife): string {
  const russian = ru.isCyrillic(question);
  // «когда я последний раз писала сыну»: without «моему» it is mine too, when I am the one in the question
  const found = (russian ? ASKED_RU : ASKED).exec(question) ?? (russian && /(?<!\p{L})(?:я|мне|мной)(?!\p{L})/iu.test(question) ? BARE_RU.exec(question) : null);
  if (!found || WHO.test(question) || !life.child) return question;
  const son = /^(?:son|сын)/iu.test(found[1]);
  const only = childCalled(son, life);
  if (!only) return question;
  const first = firstOf(only);
  if (!russian) return question.replace(found[0], first);
  const end = found[1].toLowerCase();
  const at = /^(?:сын|дочь|дочка|сыночек)$/u.test(end) ? 0 : /^(?:сына|дочери|дочки|сыночка)$/u.test(end) ? 1 : /^(?:сыну|дочке|сыночку)$/u.test(end) ? 2 : /^дочку$/u.test(end) ? 3 : /^(?:сыном|дочкой|дочерью)$/u.test(end) ? 4 : 5;
  const form = ru.isCyrillic(first) ? cases(first.toLowerCase())[at] ?? first : first;
  return question.replace(found[0], form.replace(/^\p{L}/u, (letter) => letter.toUpperCase()));
}
