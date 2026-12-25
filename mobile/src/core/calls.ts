// "Did I call Mom on her birthday?", "When did Leo last call me?", «Я звонила маме?»: a phone keeps its calls to itself, so with none of
// them here that is said, and then what the messages say of the same. Only a question about who called whom: "What did I call my
// cat?", "Did I call in sick?" and "Who can I call?" are others.
//
// Phone-only.

import * as ru from './words.ts';

const LEAD = '^\\s*(?:(?:so|and|but|well)\\s+)*';
const OFTEN = '(?:(?:ever|last|really|usually|even|first|just|also|still|already)\\s+)*';
const NAME = "(?:my\\s+)?\\p{L}[\\p{L}'’-]*(?:\\s+\\p{Lu}[\\p{L}'’-]*)?";
const WHEN = "(?:\\s+(?:back|ever|yet|yesterday|today|tonight|recently|lately|then|more|often|a\\s+lot|every\\s+\\p{L}+|(?:the\\s+)?(?:last|this|other|past)\\s+\\p{L}+)){0,3}(?:\\s+(?:on|in|for|at|before|after|during|since|around)\\s[\\p{L}\\p{N}'’,. ]{1,60})?";
/** Who, the calling, and whom with when. */
const CALLED = new RegExp(`${LEAD}(?<how>(?:did|do|does|have|has|had)|when\\s+(?:did|do|does|have|has)|when\\s+was\\s+the\\s+last\\s+time|how\\s+(?:often|many\\s+times|much)\\s+(?:did|do|does|have|has))\\s+(?<who>${NAME}|i|we)\\s+(?<often>${OFTEN})(?<verb>call(?:ed)?|phoned?|rang|ring|facetimed?|video[\\s-]?call(?:ed)?)\\s+(?<whom>${NAME}|me)(?<when>${WHEN})[\\s?.!]*$`, 'u');
const WHO_CALLED = new RegExp(`${LEAD}who\\s+(?<often>${OFTEN})(?:called|calls|phoned|rang)\\s+me(?<when>${WHEN}|\\s+(?:the\\s+)?most)[\\s?.!]*$`, 'iu');
/** "My calls", "Show me my call history", "How many calls did I make?" */
const MY_CALLS = [
  new RegExp(`${LEAD}(?:(?:show\\s+me|what\\s+(?:are|were)|where\\s+are|list)\\s+)?(?:(?:my|all|the|last|latest|recent|missed|phone)\\s+)+calls?(?:\\s+(?:history|log|list))?(?:\\s+(?:with|to|from)\\s+${NAME})?${WHEN}[\\s?.!]*$`, 'iu'),
  new RegExp(`${LEAD}how\\s+many\\s+(?:phone\\s+)?calls\\s+(?:did|have|do)\\s+(?:i|we|${NAME})\\s+(?:make|made|have|had|get|got|receive|received)${WHEN}[\\s?.!]*$`, 'iu'),
  /^\s*(?:(?:покажи|какие|где)\s+)?(?:(?:мои|все|последние|пропущенные)\s+)+звонки[\s?.!]*$|^\s*сколько\s+(?:было\s+)?звонков(?:\s+(?:я\s+сделала?|у\s+меня|было))*[\s?.!]*$/iu,
];
const RANG = /(?<!\p{L})(?:по|пере)?звон(?:ил(?:а|и)?|ю|ит|ят|им)(?!\p{L})/iu;
/** «Кому мне позвонить?» is asked for help, and «звонил будильник» is no call. */
const OTHER_RU = /(?<!\p{L})(?:позвонить|звонить|будильник|колокол|звонок|дверь|врач\p{L}*|скор\p{L}+)(?!\p{L})/iu;
const WROTE: [RegExp, string][] = [[/позвонила(?!\p{L})/giu, 'написала'], [/позвонили(?!\p{L})/giu, 'написали'], [/позвонил(?!\p{L})/giu, 'написал'], [/(?:пере)?звонила(?!\p{L})/giu, 'писала'], [/(?:пере)?звонили(?!\p{L})/giu, 'писали'], [/(?:пере)?звонил(?!\p{L})/giu, 'писал'], [/звоню(?!\p{L})/giu, 'пишу'], [/звонит(?!\p{L})/giu, 'пишет'], [/звонят(?!\p{L})/giu, 'пишут'], [/звоним(?!\p{L})/giu, 'пишем']];

/** The question about calls said as one about messages ("Did I write to Mom on her birthday?"), '' when there is no such question, and null
 * when it isn't about calls. `isHere`: somebody of mine, or a family word. */
export function callsAsked(question: string, isHere: (typed: string) => boolean): string | null {
  if (MY_CALLS.some((one) => one.test(question))) return '';
  if (ru.isCyrillic(question)) {
    if (!RANG.test(question) || OTHER_RU.test(question)) return null;
    const somebody = question.split(/[^\p{L}-]+/u).some((word) => word.length > 2 && !RANG.test(word) && isHere(word));
    if (!somebody && !/(?<!\p{L})кто(?!\p{L})/iu.test(question)) return null;
    return WROTE.reduce((text, [rang, wrote]) => text.replace(rang, wrote), question);
  }
  if (WHO_CALLED.test(question)) return question.replace(/(?:called|calls|phoned|rang)(?=\s+me)/iu, (word) => (/s$/u.test(word) ? 'writes to' : 'wrote to'));
  const said = CALLED.exec(question.replace(/^\s*\p{Lu}/u, (letter) => letter.toLowerCase()).replace(/(?<!\p{L})I(?!\p{L})/gu, 'i'))?.groups;
  if (!said) return null;
  const me = (word: string) => /^(?:i|we|me)$/u.test(word);
  const other = me(said.who) ? said.whom : me(said.whom) ? said.who : '';
  if (!other || me(other) || !isHere(other.replace(/^my\s+/u, ''))) return null;
  const how = said.how[0].toUpperCase() + said.how.slice(1);
  const who = said.who === 'i' ? 'I' : said.who;
  const verb = /^(?:have|has|had)$|have$|has$/u.test(said.how) ? 'written to' : /time$/u.test(said.how) ? 'wrote to' : 'write to';
  return `${how} ${who} ${said.often}${verb} ${said.whom}${said.when}?`;
}
