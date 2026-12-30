// Whether somebody I write with is a child of mine who still goes to school. The app never offers a child as the one to call or to
// write to when I can't go on, however close we are: what they are to me isn't changed, only that card leaves them out.
//
// It is known from their own messages: they call me "Mom" or «пап», and they write about homework, a teacher, a test. A grown
// daughter calls me "Mom" too, and stays. Phone only.

import { addDays } from './dates.ts';
import type { FileLife } from './readers.ts';
import { kept } from './silence.ts';

const YEARS = 2 * 365; // days: a son who wrote about homework eight years ago is grown
/** They call me that, and don't tell me about her: "Mom called" from my sister is about our mother. */
const PARENT = /^[^\p{L}]*(?:(?:hey|hi|ok|okay|but|and|ну|а|но|да|нет|привет) )?(?:mommy|mummy|daddy|мам|мамочка|мамуль|мамуля|мамуся|пап|папочка|папуль|(?:mom|mum|mama|momma|dad|papa|мама|папа)(?=[^\p{L}\p{N}]*$|[,.!?…)]| (?:can|could|i|i'm|im|where|when|what|why|how|are|do|did|please|my|look|you|u|я|ты|а|где|когда|что|почему|как|можно|мне|у меня|смотри|скажи|дай|купи|забери|не)(?!\p{L})))(?![\p{L}'’])/iu;
const SCHOOL = /(?<!\p{L})(?:homework|my teacher|the teacher|math test|spelling|recess|field trip|report card|after school|from school|no school|to school|school (?:bus|play|trip|lunch)|detention|\d(?:st|nd|rd|th) grade|домашк\p{L}*|домашн\p{L}+ задани\p{L}+|дз|уроки|урока|уроков|учительниц\p{L}*|учитель\p{L}*|училк\p{L}*|контрольн\p{L}+|диктант\p{L}*|четверт\p{L}+|тетрад\p{L}+|продл[её]нк\p{L}*|физр\p{L}+|двойк\p{L}+|тройк\p{L}+|пят[её]рк\p{L}+|(?:в|из) школ[уые]|дневник|портфель)(?!\p{L})/iu;

/** Such a word that is only said to a parent: «мам», «пап», not «мама» or "Mom", with which a line about her begins as well. */
const ONLY_TO = /^[^\p{L}]*(?:\p{L}+,? )?(?:мам|мамуль|мамусь|пап|папуль)(?!\p{L})/iu;
/** What makes a line that begins with "Mom" one to me: nothing after it ("Mom?"), a comma, me or you in the same sentence, or something asked of
 * me. "Mom what a voice" and «мама уехала на рынок» are about somebody's mother. */
const TO_ME = /^[^\p{L}]*(?:\p{L}+ )?\p{L}+(?:, ?\p{L}|[^\p{L}\p{N}]*$)|(?<!\p{L})(?:i|i['’]?m|im|i['’]?ve|i['’]?ll|me|my|mine|we|us|our|you|u|ur|your|can|could|please|pls|look|help|я|мне|меня|мной|мо[йяеию]|мы|нам|нас|ты|тебе|тебя|тво[йяеию]|вы|можно|смотри|скажи|дай|купи|забери|помоги|позвони|приезжай|пожалуйста)(?!\p{L})/iu;
/** Said with a laugh: "yes mom lol" to somebody who told them to wear a scarf. */
export const IN_JEST = /(?<!\p{L})(?:lol|lmao|rofl|jk|ha(?:ha)+h?|(?:а?ха)+х?|ахах\p{L}*)(?!\p{L})|[😂🤣😏😜😈]/iu;
/** "Ok mom", and nothing else: friends say it to whoever told them to wear a scarf. */
const OBEYS = /^[^\p{L}]*(?:ok|okay|yes|fine|sure|да|ладно|хорошо|ок)[^\p{L}]+\p{L}+[^\p{L}\p{N}]*$/iu;
const callsMeThat = (text: string): boolean => { if (!PARENT.test(text) || IN_JEST.test(text) || OBEYS.test(text)) return false; return ONLY_TO.test(text) || TO_ME.test(/^[^.!?…\n]*[.!?…]*/u.exec(text.trimStart())![0]); };
/** What a parent and a child don't call each other: where it is said as often as "daddy", we are in love. "Baby" may be her baby. */
const LOVER = /(?<!\p{L})(?:babe|bae|hubby|wifey|sexy|люб(?:имый|имка)(?=[^\p{L}]*$|[,!]))(?!\p{L})/iu;
const FEW = 3;
const SELDOM = 1000; // of so many messages of theirs one at least: a few in a long chat are chance
const CHILDREN = new WeakMap<object, Map<string, boolean>>();
/** Somebody who calls me "Mom" or «пап», grown or not: "Dad" in their messages is me, or their other parent, and never mine. Not somebody I call
 * that as often: then it is my own mother, who tells of hers. */
export function myChild(files: Pick<FileLife, 'replies' | 'said' | 'talk'>, name: string): boolean {
  let had = CHILDREN.get(files);
  if (!had) CHILDREN.set(files, (had = new Map()));
  let is = had.get(name);
  if (is === undefined) {
    const turns = kept(files).turns.get(name) ?? [];
    const calls = turns.filter(({ mine, text }) => !mine && callsMeThat(text));
    const theirs = calls.length < FEW ? 0 : turns.filter(({ mine }) => !mine).length;
    is = calls.length >= FEW && calls.length * SELDOM >= theirs && new Set(calls.map(({ day }) => day)).size > 1 && turns.filter(({ mine, text }) => mine && callsMeThat(text)).length < calls.length
      && turns.filter(({ text }) => LOVER.test(text)).length < calls.length;
    had.set(name, is);
  }
  return is;
}

export function young(files: Pick<FileLife, 'replies' | 'said' | 'talk'>, name: string): boolean {
  const theirs = (kept(files).turns.get(name) ?? []).filter(({ mine }) => !mine);
  const last = theirs.at(-1);
  if (!last) return false;
  const late = theirs.filter(({ day }) => day >= addDays(last.day, -YEARS));
  return late.filter(({ text }) => PARENT.test(text)).length >= 3 && late.filter(({ text }) => SCHOOL.test(text)).length >= 2;
}
