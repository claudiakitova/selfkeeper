// "Don't show me Leo anymore", "I broke up with Leo". Ask can't tick a box for me, so it says where the box is and opens
// that page. Without this it counted our messages, which is the last thing I want to read that evening.
import { isByHand } from './byhand.ts';
import { tells } from './danger.ts';
import type { LeadLife, Reply } from './lead.ts';
import { namedPlainly } from './meant.ts';
import type { Mine } from './mine.ts';
import { isGone, isQuiet } from './people.ts';
import { firstName } from './person.ts';
import { notSuggested } from './silence.ts';
import { formsOf, them } from './whose.ts';
import { cyrillic, isCyrillic } from './words.ts';

/** An order to leave someone out: "stop showing me", "hide". Not "delete", which would promise more than the box does. */
const HIDE =
  /^(?:please,? )?(?:(?:(?:don['’]?t|do not|never|stop|no longer) (?:ever )?(?:show|bring|mention|remind|suggest|(?:ask|tell|nag)(?=(?:ing)? me to (?:write|text|message|call)))(?:ing)?|hide|mute)(?!\p{L})(?! and seek)|(?:(?:больше )?не (?:показывай|напоминай|упоминай|предлагай)|(?:перестань|хватит) (?:показывать|напоминать|упоминать|предлагать)|скрой|спрячь)(?!\p{L}))/iu;
/** "Delete Leo", "Remove Anna Berg", «Удали Лео»: nothing but the order and a name. */
const DROP = /^(?:please,? )?(?:(?:how (?:do|can) i|can i|i want to) )?(?:delete|remove|erase|take off)(?: my)? (.{2,40}?)(?: (?:from (?:here|people|my people|the app|this app)|off(?: people)?))?[\s?.!]*$|^(?:пожалуйста,? )?(?:(?:как|хочу|можно) )?(?:удали|убери|сотри|удалить|убрать|стереть) (.{2,40}?)(?: (?:отсюда|из (?:людей|приложения)))?[\s?.!]*$/iu;
/** Not to be asked to write to them: the small mark, not the one that keeps them out of everything. */
const WRITING = /(?<!\p{L})(?:(?:suggest|remind|ask|tell|nag)(?:ing)?(?: me)?(?: to)? (?:writ(?:e|ing)|text(?:ing)?|messag(?:e|ing)|call(?:ing)?|contact(?:ing)?|get(?:ting)? in touch)|(?:предлаг\p{L}+|напомина\p{L}+|прос\p{L}+)(?: мне)? (?:на)?(?:писать|писал\p{L}*|звонить|позвонить))(?!\p{L})/iu;
/** Told, not asked: we are no longer together. */
const OVER =
  /(?<!\p{L})(?:broke up|broken up|breaking up|split up|splitting up|separated|got divorced|getting divorced|are divorced|are over|left me[.!]*$|расстал\p{L}*|расста[её]мся|разошлись|развел\p{L}*|разводимся|бросил\p{L}* меня)(?!\p{L})/iu;

const plainly = (question: string) => question.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/gu, ' ').trim();
const TRYING = "(?:(?:so|well|and|but|ok|okay|now|today|maybe|i think|i guess|how (?:do|can|could|should|will) i|should i|am i|have i|did i|can i|i|i'm|im|i am|i've|ive|i have|it's|its|it is|is it|finally|slowly|trying to|ready to|going to|gonna|just|still|not|never|really|learning to|starting to|can't|cant|cannot|need to|needed to|have to|had to|got to|gotta|want to|wanna|should|must|time to|to|wish i could|don't know how to|already) )*";
const TRYING_RU = '(?:(?:а|и|ну|вот|как|пора|надо|нужно|мне|я|мы|хочу|хочется|пытаюсь|стараюсь|учусь|не могу|наконец|наконец то|уже|время|просто|должна|должен|буду|решила|решил|кажется|сейчас|теперь) )*';
const LATELY = '(?: (?:now|today|already|slowly|finally|completely|yet|again|anymore|with (?:my|our) (?:life|lives)|in life))*';
/** "I'm moving on from Leo", "How do I get over Leo?", «Пора отпустить Лео»: whom, the last words of it. */
const ON_FROM = new RegExp(`^(?:${TRYING}(?:mov(?:e|ed|ing) on (?:from|without)|let(?:ting)? go of|g(?:et|ot|otten|etting) over|(?<!(?:did|have|do|should) i |^i )forget|over) (?:my (?:ex )?)?(?!.*'s )\\p{L}[\\p{L}' -]*?${LATELY}|${TRYING_RU}(?:отпустить|отпускаю|отпустила?|забыть|разлюбить|разлюбила?) \\p{L}[\\p{L} -]*)$`, 'u');
/** "I'm moving on", "I need to let go", «Надо двигаться дальше», with nobody named. Not "I'm moving on Friday" or "moving on to a new job". */
const ON = new RegExp(`^(?:${TRYING}(?:mov(?:e|ed|ing) on|let(?:ting)? (?:(?:him|her|them|it|us|this|that|everything|the past|the pain) )?go(?: of (?:him|her|them|it|us|this|that|everything|the past|the pain))?|g(?:et|ot|otten|etting) over (?:him|her|them|it|us|this|that|(?:the|my|our|a) (?:break ?up|divorce|heartbreak|loss)))(?: (?:from|without) (?:him|her|them|it|us|this|that|everything|the past|(?:the|my|our|a) (?:break ?up|divorce|relationship)))?${LATELY}|${TRYING_RU}(?:двигаться дальше|двигаюсь дальше|идти дальше|иду дальше|(?:(?:его|ее|их|все|это|прошлое|нас) )?(?:отпустить|отпускаю|отпустила?)(?: (?:его|ее|их|все|это|прошлое|ситуацию|нас|эту историю))?|(?:забыть|пережить) (?:его|ее|это|все|расставание|разрыв|развод)))$`, 'u');
const SAID_SO = /^(?:let (?:it|him|her|them|this|that|everything) go|let go|отпусти(?:ть|л|ла)?|забыть)$/u;
/** Whether I tell, or ask how, to leave something behind. It says no name, or one that isn't in my chats. */
export const movesOn = (question: string): boolean => {
  const said = plainly(question);
  return said.length < 90 && !SAID_SO.test(said) && ON.test(said);
};
/** The same said of somebody: "I'm moving on from Leo", «Как забыть Лео?». */
export const partsFrom = (question: string): boolean => question.length < 90 && ON_FROM.test(plainly(question));

/** The one a sentence names. In a Russian one a Latin name is written in Russian letters and with an ending: «Не показывай мне Лео», «Убери Анну»;
 * of several with that first name it is the one I write with most. */
function whoIn(said: string, people: LeadLife['people']): LeadLife['people'][number] | undefined {
  const plain = namedPlainly(said, people);
  if (plain || !isCyrillic(said)) return people.find((one) => one.name === plain);
  const typed = new Set(plainly(said).split(' '));
  const has = (word: string) => formsOf(them([isCyrillic(word) ? word : cyrillic(word.toLowerCase())])).some((form) => typed.has(plainly(form)));
  const some = people.filter((one) => !one.group && firstName(one).length > 1 && has(firstName(one).split(' ')[0])).sort((a, b) => b.messages - a.messages);
  return some.find((one) => one.name.split(/\s+/u).slice(1).some(has)) ?? some[0];
}

export function letGo(given: string, people: LeadLife['people'], mine: Mine): Extract<Reply, { kind: 'answer' }> | null {
  const words = given.trim();
  const drop = words.length <= 90 ? DROP.exec(words) : null;
  const whom = drop?.[1] ?? drop?.[2];
  if (whom) {
    const one = whoIn(whom, people);
    // every word of it is the name: "Delete Leo's birthday" is about something else
    if (one && !one.group && whom.split(/\s+/u).length <= one.name.split(/\s+/u).length && !/['’]s?(?!\p{L})/u.test(whom)) {
      const first = firstName(one);
      if (isByHand(one)) return {
        kind: 'answer', from: 'app', lines: [], rest: [], sure: true, person: one.name,
        say: isCyrillic(words) ? `Это имя добавлено вручную (${first}). Убрать его можно на этой странице внизу: «Take ${first} out».` : `I added ${first} by hand. At the bottom of ${first}’s page there is “Take ${first} out”.`,
      };
      return {
        kind: 'answer', from: 'app', lines: [], rest: [], sure: true, person: one.name,
        say: isCyrillic(words)
          ? `На странице ${first} внизу есть «Take ${first} off People». Тогда этого имени не будет среди людей. Сама переписка останется в моих данных.`
          : `At the bottom of ${first}’s page there is “Take ${first} off People”. Then ${first} isn’t among my people or in what comes up. What we wrote stays in my data.`,
      };
    }
  }
  if (words.length > 90 || !(HIDE.test(words) || (OVER.test(words) && tells(words)) || ON_FROM.test(plainly(words)))) return null;
  const person = whoIn(words, people);
  if (!person || person.group || isGone(mine, person.name)) return null;
  const first = firstName(person);
  const russian = isCyrillic(words);
  const answer = (say: string): Extract<Reply, { kind: 'answer' }> => ({ kind: 'answer', say, from: 'app', lines: [], rest: [], sure: true, person: person.name });
  if (WRITING.test(words) && !isQuiet(mine, person.name)) {
    if (notSuggested(mine, person.name)) return answer(russian ? `Приложение уже не предлагает написать этому человеку. Вернуть это можно на странице ${first}.` : `The app doesn’t suggest writing to ${first} anymore. On ${first}’s page I can turn it on again.`);
    return answer(russian ? `На странице ${first} есть «Don’t ask me to write to ${first}». Больше ничего от этого не изменится.` : `On ${first}’s page I can tap “Don’t ask me to write to ${first}”. Nothing else changes then.`);
  }
  const say = isQuiet(mine, person.name)
    ? russian
      ? `Приложение уже не напоминает о человеке ${first} само. Эта отметка на странице ${first}.`
      : `The app doesn’t bring ${first} up by itself anymore. The box for it is on ${first}’s page.`
    : russian
      ? `На странице ${first} есть отметка «Don’t bring ${first} up». С ней приложение не будет само напоминать об этом человеке.`
      : `On ${first}’s page I can tick “Don’t bring ${first} up”. Then the app won’t bring ${first} up by itself.`;
  return answer(say);
}
