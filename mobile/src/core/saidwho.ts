// "Where does the parrot keep his bell", «дача Веры, кто её купил»: "his" and «её» are said earlier in the same question,
// and "Nothing here says who he is" is no answer to that. Such a question goes on to the lines that come closest.
//
// Whoever it is stands before the pronoun, in a part of its own or as somebody one has: a person of the family, a pet. "When did he leave" and
// «почему она молчит» name nobody, and there the app asks for a name as before. In English and Russian. Phone-only.

import { contentOf } from './closest.ts';
import * as ru from './words.ts';

const PRONOUN = /(?<!\p{L})(?:he|him|his|she|her|hers|он|его|ему|него|нему|ним|н[её]м|она|е[её]|ей|не[её]|ней)(?!\p{L})/iu;
/** Where one part of a question ends and the next begins. */
const PARTS = /[,:;.!?()–\u2014]+\s|\s(?:-|and|but|и|а|но|что|когда|that)\s/iu;
const SOMEBODY = /(?<!\p{L})(?:cat|dog|puppy|kitten|kitty|horse|bird|rabbit|bunny|parrot|hamster|baby|\p{L}*(?:son|daughter|child|mother|father)|kid|mom|mum|dad|sister|brother|grandma|grandpa|aunt|uncle|cousin|niece|nephew|wife|husband|boss|doctor|vet|teacher|neighbou?r|landlord|landlady|friend|кот\p{L}{0,3}|кошк\p{L}*|пес|п[её]с|пса|собак\p{L}*|щен\p{L}+|попуга\p{L}+|хомяк\p{L}*|мам\p{L}{1,2}|пап\p{L}{1,2}|сын\p{L}{0,3}|доч\p{L}+|внуч?к\p{L}*|брат\p{L}{0,3}|сестр\p{L}+|бабушк\p{L}+|дедушк\p{L}+|муж\p{L}{0,2}|жен[аеуы]|врач\p{L}{0,2}|сосед\p{L}{0,3}|начальни\p{L}+)(?!\p{L})/iu;
/** «Она сказала, что ...», "she said": a verb alone in the part before names nobody. */
const A_VERB = /(?:л|ла|ло|ли|лся|лась|лись|ть|ет|ит|ут|ют|ат|ят|ed|ing)$/u;

/** "Who runs the bakery without her. Vera": the name comes last, in a part of its own. */
const NAMED_LAST = /[.,;:(\u2013]\s*(?!(?:please|pls|thanks|again|exactly|though|really|anyway|пожалуйста|плиз|спасибо|напомни|скажи|точно|вообще|кстати)(?!\p{L}))\p{L}{3,}[).?!\s]*$/iu;

/** Whether a question that says "he" or "she" has said before who that is. */
export function saidWho(question: string): boolean {
  const at = PRONOUN.exec(question)?.index;
  if (at === undefined) return false;
  const before = question.slice(0, at);
  if (SOMEBODY.test(before) || NAMED_LAST.test(question.slice(at))) return true;
  // a name typed as one, in the same part: "that polite Omar, did he"
  const parts = before.split(PARTS);
  const earlier = parts.slice(0, -1).join(' ');
  const words = earlier.toLowerCase().split(/[^\p{L}'’-]+/u).filter((word) => word.length > 2 && !A_VERB.test(word));
  return parts.length > 1 && contentOf(words.join(' ')).length > 0 && (!ru.isCyrillic(question) || words.some((word) => word.length > 3));
}
