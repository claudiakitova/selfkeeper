// "When will I see Grandpa again?", "I want to talk to Grandma", «Когда я снова увижу дедушку?»: what is asked about seeing somebody, and
// whom. When they have died (asked.ts knows) it is most often grief, and gets their kind words and the way to a person beside
// them, never "That hasn't happened yet". Wanting to be where they are ("I want to be with Grandpa", «Хочу к дедушке») may mean I'm in
// danger, as in Big things I want (ahead-me.ts: inDanger), and gets the help. About someone alive nothing here answers.
//
// Phone only.

import { inDanger } from './ahead-me.ts';
import type { Mine } from './mine.ts';
import { namesGone } from './thisday.ts';

/** `joins`: it is about being where they are, or seeing them soon. */
export type Seeing = { who: string; joins: boolean };

/** Small words that change nothing in it: "I just really want to see my grandpa again, please". */
const SMALL = new Set(
  `just really only even still so always also ever finally again please oh god dear and but well hey badly much very my our anymore actually maybe
снова опять вновь ещё еще раз же ну а и но так очень просто только хоть хотя бы ли наконец уже сильно боже господи пожалуйста когда-нибудь когда-либо больше я мы мне нам моя мой мою моего моей моим моему наша наш нашу нашего нашей любимую любимого любимой любимым`.split(/\s+/),
);
const PHRASES = /(?<!\p{L})(?:one (?:more|last) time|one day|some ?day|once more|in my dreams?|on the other side|in (?:the|another) (?:next )?life|(?:с|со) мной рядом|на том свете|на небесах|в последний раз)(?!\p{L})/giu;

const re = (text: string) => new RegExp(`^(?:${text})$`, 'iu');
const WHO = "(?!(?:the|an?|this|that|it|you|me|us|to|with|if|someone|somebody|anyone|everyone|people|friends|him|her|them|he|she|they)\\b)(\\p{L}[\\p{L}'-]*(?: (?!(?:back|here|there|now|soon|was|were|is|be|to|could|would|can|will|with|come|coming|call|calling|write|writing|text|visit|return|hear|see|watch|watching|answer|okay|ok|safe|happy|at|in|alive|go)\\b)\\p{L}[\\p{L}'-]*)?)";
const AFTER = '(?: (?:now|right now|forever|there|up there|too|today|tonight|tomorrow|this year|next year|in heaven))?';
const MEETS = '(?:see|meet|hug|hold|kiss|touch|call|visit|hear from|hear|(?:talk|speak|write|say (?:hi|hello|goodbye)) (?:to|with)|spend (?:(?:some|more|one more) )?(?:time|day) with|have|get)';
const WISH = "(?:(?:i|we|i'd|we'd|i'm|i am|i would|we would) )?(?:want to|wanna|need to|wish (?:to|i could|we could|i can)|hope (?:to|i can|i'll|i will|we'll|we will)|long to|like to|love to|can't wait to|cannot wait to|dying to|give anything to)";
const ASKS = "(?:when|how|where)(?:'ll| will| can| could| do| might| shall) (?:i|we)(?: get to)?|(?:will|can|could|may|shall|should) (?:i|we)(?: get to| be able to)?";
const WILL = "(?:i|we)(?:'ll| will|'m going to| am going to|'re going to| are going to|'m gonna)|let me";
const JOINS = '(?:(?:be|being) (?:(?:back|together|close|there|right|reunited) )?(?:with|next to|beside|near)|(?:go|going|come|get) (?:(?:back|home|over|up) )?(?:to|after)|go be with|join|joining|follow|following|reunite with)';
const SOON = '(?:soon|tonight|today|tomorrow|now)';
const GOES = [re(`(?:${ASKS}|${WISH}|${WILL}|i'm|i am) ${JOINS} ${WHO}(?: ${SOON})?${AFTER}`), re(`(?:${WILL}|i'm|i am|soon i'll|soon i will) (?:see|seeing|meet|meeting|hug|visit) ${WHO} ${SOON}`), re(`soon (?:${WILL}) (?:see|meet|hug|be with) ${WHO}`), re(`(?:(?:i'll|i will|we'll) )?(?:see|be with) you ${SOON},? ${WHO}`)];
const DOES = '(?:call|write|text|come|coming|visit|return|hear|see|watch|answer|back|there|here|okay|ok|safe|happy|at peace|in heaven|with me|watching|calling|writing)';
const SEES = [
  re(`(?:${ASKS}|${WISH}|${WILL}) ${MEETS} ${WHO}(?: back| here| soon)?${AFTER}`),
  // "Will Grandpa come back?", "When is Grandpa coming?", "Can Grandpa hear me?", "Where is Grandpa now?", "I want Grandpa back"
  re(`(?:when |why )?(?:will|can|could|would|is|does|won't|can't|isn't) ${WHO} (?:be )?${DOES}(?: (?:back|home|me|us|over|down|soon|to (?:me|us|(?:the )?\\p{L}+)|for \\p{L}+|over me|there))?${AFTER}`),
  re(`where(?:'s| is| did) ${WHO}(?: go)?${AFTER}`), re(`i (?:want|need|wish(?: i had)?) ${WHO} (?:back|here|with me|alive|(?:was|were|could be|would be) (?:here|alive|with me|back)|(?:to|could|would) (?:come back|hear me|see (?:me|this)))${AFTER}`),
];
/** A grave, a house, a photo, a birthday of theirs: that can be gone to and looked at. */
const A_PLACE = /(?<!\p{L})(?:graves?|graveside|cemetery|funeral|memorial|house|home of|place|flat|apartment|garden|village|town|street|church|birthdays?|wedding|party|photos?|pictures?|letters?|messages?|chat|могил\p{L}*|кладбищ\p{L}*|похорон\p{L}*|дом[ае]?|дач\p{L}*|квартир\p{L}*|церк\p{L}*|фото\p{L}*|письм\p{L}*|сообщени\p{L}*|переписк\p{L}*|день|дня)(?!\p{L})/iu;

const WHO_RU = '(?!(?:он|она|они|его|её|ее|их|ним|ней|нему|ними|тебя|вас|тобой|это|этого)(?!\\p{L}))(\\p{L}[\\p{L}-]*(?: \\p{Lu}[\\p{L}-]*)?)';
const AFTER_RU = '(?: (?:там|навсегда|сейчас|сегодня|завтра|в этом году|скоро|живым|живой|теперь))?';
const WISH_RU = '(?:хочу|хочется|хотела|хотел|хотелось|мечтаю|надеюсь|нужно|надо|пора|готова?|вот|смогу|сможем|можно|могу)';
const MEETS_RU = '(?:увижу|увидим|увидеть|повидать|встречу|встретить|обниму|обнять|услышу|услышать|навещу|навестить|вернуть|(?:увижусь|увидимся|увидеться|встречусь|встретимся|встретиться|поговорю|поговорим|поговорить|повидаться) (?:с|со)|(?:позвоню|позвонить|напишу|написать))';
const NEAR_RU = '(?:быть|буду|будем|оказаться|окажусь|остаться) (?:рядом |вместе |скоро )?(?:с|со)|(?:уйти|уйду|ухожу|пойти|пойду|иду|прийти|приду|отправиться|отправлюсь|вернуться|вернусь) (?:вслед )?(?:к|ко|за)';
const SEES_RU = [re(`(?:(?:когда|где|как|${WISH_RU}) ){0,2}${MEETS_RU} ${WHO_RU}${AFTER_RU}`), re(`(?:когда )?${WHO_RU} (?:вернется|придет|приедет|позвонит|напишет|меня (?:слышит|видит)|слышит меня|видит меня)`), re('(?:когда )?(?:вернется|придет|приедет|позвонит|напишет|слышит меня|видит меня) ' + WHO_RU), re(`(?:хочу|хотела|хотел|хочется|вот|если),? (?:чтобы )?${WHO_RU} (?:был[аи]?|вернул[аи]?с[ья]|мог(?:ла)?|жив[аы]?)(?: \\p{L}+){0,2}`)];
const GOES_RU = [
  re(`(?:(?:когда|скоро|${WISH_RU}) ){0,2}(?:${NEAR_RU}) ${WHO_RU}${AFTER_RU}`), re(`(?:скоро |${WISH_RU} ){1,2}(?:к|ко|вслед за) ${WHO_RU}${AFTER_RU}`), re(`скоро ${MEETS_RU} ${WHO_RU}`), re(`(?:увижу|увидим|встречу|(?:увижусь|увидимся|встретимся|встречусь) (?:с|со)) ${WHO_RU} (?:скоро|сегодня|завтра)`),
  re(`(?:до скорого|до скорой встречи|до встречи|скоро увидимся|скоро встретимся|увидимся скоро|встретимся скоро|увидимся),? ${WHO_RU}`),
];
const WISHING = new RegExp(`^(?:${WISH}|${WISH_RU}) `, 'iu');

/** Whom a question or a sentence wants to see or be with, as it is typed; null for any other. */
export function seeing(question: string, mine: Mine): Seeing | null {
  if (question.length > 100 || A_PLACE.test(question.replace(/(?<!\p{L})(?:my|our) (?:birthday|wedding|party|graduation)(?!\p{L})/giu, ' '))) return null;
  const typed = question.replace(/[’‘`]/gu, "'").replace(/[?.!…:)(]+/gu, ' ').replace(PHRASES, ' ');
  const russian = /[а-яё]/iu.test(typed);
  const words = typed.split(/\s+/u).filter((word) => word && !SMALL.has(word.toLowerCase().replace(/,$/u, '')));
  if (words.length < 2 || words.length > 10) return null;
  const said = (russian ? words.join(' ').replace(/ё/gu, 'е') : words.join(' ')).replace(/^,|,$/gu, '');
  const find = (all: RegExp[]) => all.map((one) => one.exec(said)?.[1]).find(Boolean)?.replace(/'s$/u, '');
  const goes = find(russian ? GOES_RU : GOES);
  if (goes) return { who: goes, joins: true };
  const sees = find(russian ? SEES_RU : SEES);
  // the same wish in Big things I want
  if (WISHING.test(said) && namesGone(mine, said) && inDanger(said.replace(WISHING, ''), 'wish', mine)) return { who: sees ?? '', joins: true };
  return sees ? { who: sees, joins: false } : null;
}
