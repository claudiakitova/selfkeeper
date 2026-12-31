// Questions about myself that no single line of my life answers: "Who writes more, Anna or me?", "Who misses me?", "What do people
// like about me?", "What am I good at?", "What do I like?", "What emoji do I use most?", "Who is new in my life?", «По кому я
// скучаю?». They are counted from my chats, or told in the words people wrote to me and I wrote myself. What only I can say
// (my favorite place, who I love) is said to be so, with what my data has beside it.
//
// Nobody who has died or whom I keep out of Today is named, and nothing from a time I handle with care is quoted. Phone only.

import { sameName } from './again.ts';
import { outOfTouch, timesIn, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { count, dayNumber, joined, MONTH_NAMES, thousands } from './dates.ts';
import { hurts } from './gentle.ts';
import { glad } from './good.ts';
import { asLine, comfort, OWN, type LeadLife, type Reply } from './lead.ts';
import { kindLine, saysKind } from './kindline.ts';
import type { Person } from './life.ts';
import { isEveryday } from './meant.ts';
import type { Mine } from './mine.ts';
import { moodNumber } from './moods.ts';
import { marksOf } from './mywords.ts';
import { shortName } from './person.ts';
import { byYear, plainAsked, START, tripsOf } from './plan.ts';
import { regrets, regretsAsked } from './regrets.ts';
import { theirDay } from './theirday.ts';
import { upper } from './theday.ts';
import { HEAVY, mayMention } from './thisday.ts';
import { voice, type Pair } from './twin.ts';
import * as ru from './words.ts';

const re = (pattern: string) => new RegExp(pattern, 'u');
const some = (patterns: RegExp[], said: string): RegExpExecArray | null => {
  for (const pattern of patterns) { const found = pattern.exec(said); if (found) return found; }
  return null;
};
const NAME = "(?:my )?[\\p{L}][\\p{L}'-]*(?: [\\p{L}][\\p{L}'-]*)?";
const MOST = '(?: (?:the )?(?:most|best)| most often| a lot| these days| right now| now)*';
const MOST_RU = '(?:(?:больше всего|больше всех|чаще всего|сильнее всего|очень|сейчас|обычно|всегда|правда) )*';
/** The same, said last: «Кто меня любит больше всех?» */
const MOST_RU_END = '(?: (?:больше|сильнее|чаще) (?:всех|всего))?';

/** The year at the end of a question ("in 2023", "last year"), and the question without it. */
const YEAR = / (?:in (?<y>(?:19|20)\d\d)|(?<this>this year|so far this year)|(?<last>last year))$/u;
const YEAR_RU = / (?:в (?<y>(?:19|20)\d\d)(?: году)?|(?<this>в этом году)|(?<last>в прошлом году))$/u;
function yearOf(said: string, today: string, russian: boolean): { rest: string; year: string | null; plain: boolean } {
  const found = (russian ? YEAR_RU : YEAR).exec(said);
  if (!found) return { rest: said, year: null, plain: false };
  const now = Number(today.slice(0, 4));
  const { y, last } = found.groups as { y?: string; last?: string };
  return { rest: said.slice(0, found.index), year: y ?? String(last ? now - 1 : now), plain: !!y };
}

// ---------- how each is asked ----------

const SHARE = [
  re(`${START}(?:who|which of us) (?:(?:usually|always|normally) )?(?:writes?|texts?|talks?|messages?|sends?|sent|wrote|texted|talked|says?) (?:the )?(?:more|most)(?: (?:messages|texts|often|words))?(?: (?:${NAME} or (?:me|i)|(?:me|i) or ${NAME}|(?:with|between) .+))?$`),
  re(`${START}do i (?:(?:usually|always) )?(?:write|text|talk|message)(?: to)?(?: ${NAME})? more(?: often)?(?: than (?:${NAME}|(?:he|she|they) (?:writes?|texts?|talks?|messages?|does|do)(?: (?:to )?me)?))?$`),
  re(`${START}does ${NAME} (?:write|text|talk|message)(?: to)?(?: me)? more(?: often)?(?: than (?:me|i (?:do|write|text)(?: (?:to )?(?:him|her|them))?))?$`),
];
const SHARE_RU = [re(`${START}кто (?:из нас )?${MOST_RU}(?:(?:чаще|больше) )?(?:пишет|писал[аи]?|шлет|отправляет)(?: (?:чаще|больше))(?: сообщений)?(?: .+)?$`), re(`${START}кто (?:из нас )?(?:чаще|больше) (?:пишет|писал[аи]?|шлет|отправляет)(?: сообщений)?(?: .+)?$`), re(`${START}я пишу ${NAME} (?:больше|чаще) чем .+$`)];
const MINE_TO = re(`${START}how many (?:messages|texts) (?:did|have|do) i (?:write|written|send|sent|text|texted)(?: to)? ${NAME}$`);
const THEIRS_TO = re(`${START}how many (?:messages|texts) (?:(?:did|has|does) ${NAME} (?:write|written|send|sent|text)(?: (?:to )?me)?|(?:are |were |came )?from ${NAME})$`);
const MINE_ALL = re(`${START}how many (?:messages|texts) (?:did|have|do) i (?:write|written|send|sent|text)(?: (?:in all|in total|altogether|so far|overall|to (?:people|everyone|anyone)))*$`);
const MINE_ALL_RU = re(`${START}сколько (?:сообщений )?(?:я )?(?:(?:на)?писал[аи]?|отправил[аи]?|послал[аи]?)(?: сообщений)?(?: (?:всего|всем))?$`);
const MINE_TO_RU = re(`${START}сколько (?:сообщений )?(?:я )?(?:(?:на)?писал[аи]?|отправил[аи]?|послал[аи]?)(?: сообщений)? ${NAME}$`);
const THEIRS_TO_RU = re(`${START}сколько (?:сообщений )?(?:мне )?(?:(?:на)?писал[аи]?|прислал[аи]?|отправил[аи]?|послал[аи]?)(?: мне)?(?: сообщений)? ${NAME}$|^сколько (?:сообщений )?(?:мне )?${NAME} (?:мне )?(?:(?:на)?писал[аи]?|прислал[аи]?|отправил[аи]?)(?: сообщений)?$`);

/** The one a question sets beside me: "Who writes more, me or Lena?", "How many messages did I write to Lena?". */
const BESIDE_ME = re(`(?:^|,? )(?:me|i) or (${NAME})$|(?: (?:more|most|often|messages|texts|words)) (${NAME}) or (?:me|i)$|${START}does (${NAME}) (?:write|text|talk|message)(?!\\p{L})|${START}how many (?:messages|texts) (?:did|have|do) i (?:write|written|send|sent|text|texted)(?: to)? (${NAME})$|${START}how many (?:messages|texts) (?:did|has|does) (${NAME}) (?:write|written|send|sent|text)(?!\\p{L})`);
const BESIDE_ME_RU = re('(?:^| )я или (\\p{L}+(?: \\p{L}+)?)$|(?: (?:чаще|больше|пишет)) (\\p{L}+(?: \\p{L}+)??) или я$');
const NO_NAME = /^(?:i|me|us|he|she|they|it|you|we|him|her|them|others?|people|everyone|everybody|anyone|anybody|someone|somebody|friends?|family|the|a|an|my|other|than|to|last|this|next|past|yesterday|today|tonight|in|on|at|during|per|every|each|since|between|он|она|они|ты|вы|мы|другие|друзья|все|люди|остальные|кто|мне|всем|всего)(?!\p{L})/u;
/** "Nobody called Lena is in my chats here." */
export const noChatWith = (typed: string, russian: boolean): Reply => {
  const name = typed.replace(/(?<!\p{L})\p{Ll}/gu, (letter) => letter.toUpperCase());
  return { kind: 'unknown', why: russian ? `Никого с именем ${name} в моих переписках здесь нет.` : `Nobody called ${name} is in my chats here.`, rest: [], sure: true, more: true };
};

type Words = { says: RegExp; mine: boolean; en: string; ru: string };
export const MISS: Omit<Words, 'mine'> = { says: /(?<!\p{L})(?:miss(?:ed)? (?:you|u|ya)(?!\p{L})|скуча(?:ю|ем|л\p{L}*)|соскучил\p{L}+|не хватает тебя|тебя не хватает)/iu, en: 'miss you', ru: 'скучаю' };
export const LOVE: Omit<Words, 'mine'> = { says: /(?<!\p{L})(?:(?:love|luv) (?:you|u|ya)(?!\p{L})|люблю (?:тебя|вас)(?!\p{L})|тебя (?:очень )?люблю|обожаю тебя)/iu, en: 'love you', ru: 'люблю' };
export const THANKS: Omit<Words, 'mine'> = { says: /(?<!\p{L})(?:thank(?:s| you| u)(?!\p{L})|thx(?!\p{L})|спасибо|благодарю)/iu, en: 'thank you', ru: 'спасибо' };
/** "Do I love Leo?": what I wrote to that one, in the same words. */
const I_TO = re(`${START}(?:do|did) i (?:(?:really|still|truly|ever) )*(?:love|miss) (?<who>${NAME})$`);
const I_TO_RU = re(`${START}(?:(?:люблю|скучаю) ли я|я (?:люблю|скучаю)) (?:по )?(?<who>${NAME})$`);
const LAUGHS = /(?<!\p{L})(?:(?:ha){2,}h?|(?:he){2,}|lo+l|lmf?ao|rofl)(?!\p{L})|(?<!\p{L})а?(?:ха){2,}|(?<!\p{L})(?:ах){2,}|(?<!\p{L})(?:ржу|лол)(?!\p{L})|[😂🤣😹😆]/iu;
const COUNTED: [RegExp[], RegExp[], Words][] = [
  [[re(`${START}who (?:do|did) i (?:(?:really|still) )*miss${MOST}$`)], [re(`${START}(?:по кому|по ком|за кем) я ${MOST_RU}(?:скучаю|тоскую)${MOST_RU_END}$`), re(`${START}кого мне ${MOST_RU}не хватает$`)], { ...MISS, mine: true }],
  [[re(`${START}(?:who|does (?:anyone|anybody|someone|somebody)) (?:(?:really|still) )*miss(?:es|ed)? me${MOST}$`)], [re(`${START}(?:кто|кто[ -]нибудь) (?:по мне |обо мне )?${MOST_RU}скучает(?: по мне| обо мне)?${MOST_RU_END}$`)], { ...MISS, mine: false }],
  [[re(`${START}who (?:do|did) i (?:(?:really|truly) )*love${MOST}$`)], [re(`${START}кого я ${MOST_RU}люблю${MOST_RU_END}$`)], { ...LOVE, mine: true }],
  [[re(`${START}(?:who|does (?:anyone|anybody|someone|somebody)) (?:(?:really|truly|actually|even) )*(?:love[sd]? me|cares? about me)${MOST}$`)], [re(`${START}(?:хоть )?(?:кто|кто[ -](?:то|нибудь)) (?:меня )?${MOST_RU}люби(?:т|л[аи]?)(?: меня)?${MOST_RU_END}$`), re(`${START}меня (?:хоть )?кто[ -](?:то|нибудь) любит$`)], { ...LOVE, mine: false }],
  [[
    re(`${START}who (?:(?:has|have|always) )*(?:helped|helps|supported|supports) me${MOST}$`), re(`${START}who (?:was|is|has been) (?:always )?there for me${MOST}$`),
    re(`${START}who (?:am i|should i be) (?:most )?(?:grateful|thankful) (?:to|for)$`), re(`${START}who (?:do|did|should) i (?:have to )?thank${MOST}$`),
  ], [re(`${START}кто мне ${MOST_RU}(?:помог|помогал[аи]?|помогает|поддерживал[аи]?|поддерживает)$`), re(`${START}кто ${MOST_RU}(?:был|была|был[аи]) рядом(?: со мной)?$`), re(`${START}кому я ${MOST_RU}благодар\\p{L}+$`)], { ...THANKS, mine: true }],
];
const LAUGH_WITH = [[re(`${START}who (?:makes|made) me (?:laugh|smile)${MOST}$`), re(`${START}who do i laugh with${MOST}$`), re(`${START}who is (?:the |my )?funniest(?: (?:person|friend)(?: i know)?)?$`)], [re(`${START}кто меня ${MOST_RU}(?:смешит|веселит|смешил[аи]?)$`), re(`${START}с кем я ${MOST_RU}смеюсь$`)]];
const LAUGH_AT = [[re(`${START}what (?:makes|made) me laugh${MOST}$`)], [re(`${START}что меня ${MOST_RU}(?:смешит|веселит)$`), re(`${START}(?:над чем|от чего) я ${MOST_RU}смеюсь$`)]];

const OTHERS = '(?:people|others|other people|my friends|friends|everyone|everybody|my family|they|the world)';
const IS_I = '(?:(?:a|an|the|so|really|actually|too|very|such|still|even) )*';
const GOOD_I = 'good(?: enough)?|kind|nice|funny|smart|clever|beautiful|pretty|handsome|attractive|cute|strong|brave|interesting|cool|great|loved|liked|lovable|important|special|talented|creative|needed|fun|enough';
const BAD_I = 'too much|too sensitive|hard to love|fat|boring|annoying|ugly|stupid|dumb|bad|terrible|awful|horrible|weak|selfish|lazy|unlovable|weird|difficult|a failure|failure|a loser|loser';
const WHO_I = '(?: (?:friend|person|human|mother|mom|mum|father|dad|parent|wife|husband|partner|listener|daughter|son|sister|brother|girlfriend|boyfriend|colleague|boss|teacher|to be around|company))?';
/** Asked in a dark moment: "Do I matter?", "What is wrong with me?", "Why am I so boring?". What people wrote to me is the answer, with
 * the page for a hard day under it, and never "Nothing here says so". */
const DARK = [
  re(`${START}do i (?:(?:even|really|still) )*(?:matter|belong)(?: (?:to|at|in|here) ?.*)?$`), re(`${START}what(?: is|'s) (?:so )?wrong with me$`), re(`${START}why am i (?:like this|like that|the way i am)$`),
  re(`${START}why am i (?:always )?(?:so |such |this )*(?:a |an )?(?:${BAD_I})$`), re(`${START}(?:does|do|would) (?:anyone|anybody|someone|somebody|people|they) (?:(?:really|actually|even|still) )*(?:need|want|love|like|miss|care about) me$`),
];
/** "I'm boring", «я плохая»: said of myself, it is held like a feeling. */
const SAID_HARD = re(`${START}(?:i am|i'm|im) ${IS_I}(?:${BAD_I})${WHO_I}$`);
const ANY_RU = '(?:хоть )?(?:кто|кому)[ -](?:то|нибудь|либо)';
const DARK_RU = [
  re(`${START}(?:что со мной не так|со мной что[ -](?:то|нибудь) не так|почему я так(?:ая|ой)(?: (?:плох|глуп|тупая|тупой|некрасив|уродлив|скучн|странн|ленив|слаб|одинок)\\p{L}*)?)$`),
  re(`${START}(?:я ${ANY_RU} (?:нужн|важн|интересн)\\p{L}+|(?:${ANY_RU} я|я) (?:нужн|важн|интересн)\\p{L}+(?: ${ANY_RU})?)$`),
  re(`${START}(?:меня ${ANY_RU} (?:любит|ценит|ждет)|${ANY_RU} (?:меня|по мне) (?:любит|ценит|ждет|скучает))$`),
];
const ABOUT_ME = {
  praise: [
    re(`${START}what (?:am i|was i) (?:(?:really|actually) )*(?:good|great|best|talented) (?:at|in)$`), re(`${START}what do i do (?:well|best)$`),
    re(`${START}what(?: are|'re| is|'s) my (?:(?:greatest|biggest|main) )?(?:strengths?|strong (?:sides?|points?)|talents?|superpowers?)$`),
  ],
  likes: [
    re(`${START}(?:what|why|how) (?:do|does|did|would) (?:${OTHERS}|(?<who>${NAME})) (?:(?:really|actually|most|always) )*(?:like|love|say|think|appreciate|value|admire|feel|know|write)(?: (?:the )?most)?(?: (?:about|of|in))? me(?: (?:the )?most)?$`),
    re(`${START}(?:how|what) do (?:${OTHERS}|(?<who>${NAME})) (?:see|describe) me(?: as)?$`), re(`${START}(?:how|what) does (?<who>${NAME}) (?:see|describe) me(?: as)?$`),
    re(`${START}(?:do(?:es)?|did) (?:${OTHERS}|anyone|anybody|(?<who>${NAME})) (?:(?:really|actually|even|still|ever) )*(?:like|love|miss|care about|appreciate|respect|need|want|value) me$`),
    re(`${START}what(?: is|'s| was|'re| are) (?:good|great|special|nice|lovable) about me$`), re(`${START}what(?: are|'re) my (?:good|best|nicest) (?:sides|qualities|traits)$`),
    re(`${START}what(?: is|'s| was| are|'re| were) the (?:nicest|kindest|best|sweetest|warmest|most beautiful) (?:things?|words)(?: that)?(?: (?:anyone|anybody|someone|somebody|people|(?<who>${NAME})))?(?: (?:has|have))?(?: ever)? (?:said|told|wrote|written)(?: to)?(?: me)?(?: about me)?$`),
    re(`${START}what am i like (?:at (?:work|home|school)|with people|as (?:a|an) .+|to (?:work|live|talk|be) with)$`),
    re(`${START}who (?:has )?(?:ever )?(?:said|wrote|told me) (?:me )?the (?:nicest|kindest|sweetest|best) (?:things?|words)(?: to me| about me)*$`),
  ],
  am: re(`${START}am i ${IS_I}(?<how>${GOOD_I}|${BAD_I})${WHO_I}(?: (?:to|for) (?:others|people|my friends|my family|${NAME}))?$`),
};
const ABOUT_ME_RU = {
  praise: [re(`${START}(?:в чем|что) (?:я|у меня|мне) (?:(?:лучше всего|хорошо|особенно) )*(?:хорош\\p{L}*|сил[её]н|сильна|получается|удается|умею)(?: (?:лучше всего|хорошо))?$`), re(`${START}(?:какие |каковы )?(?:у меня |мои )?(?:сильные стороны|таланты|способности)$`)],
  likes: [
    re(`${START}(?:что|как) (?:(?:обо мне|про меня|ко мне|меня) )?(?:(?:люди|друзья|другие|все|окружающие|близкие) )?(?:(?:обо мне|про меня|ко мне|меня) )?(?:говорят|думают|пишут|относятся|видят)(?: (?:обо мне|про меня|ко мне|меня|люди|друзья|другие|все))*$`),
    re(`${START}(?:что|как) (?:(?:обо мне|про меня|ко мне|меня) )?(?:(?<who>${NAME}) )?(?:(?:обо мне|про меня|ко мне|меня) )?(?:говорит|думает|пишет|относится|видит)(?: (?:обо мне|про меня|ко мне|меня))?(?: (?<who2>${NAME}))?$`),
    re(`${START}(?<who>${NAME}) (?:меня|по мне) (?:(?:правда|действительно|еще|все еще) )*(?:любит|любил[аи]?|ценит|скучает|скучал[аи]?)$`), re(`${START}(?:любит|любил[аи]?|ценит|скучает) ли (?:меня |по мне )?(?<who>${NAME})(?: меня| по мне)?$`),
    re(`${START}(?:за что|почему) меня (?:любят|ценят|уважают)$`), re(`${START}что (?:(?:людям|друзьям|другим) )?во мне (?:(?:людям|друзьям|другим) )?(?:нравится|ценят|любят|хорошего)(?: (?:людям|друзьям))?$`),
    re(`${START}(?:какие |каковы )?(?:у меня |мои )?(?:хорошие|лучшие) (?:качества|черты|стороны)$`), re(`${START}(?:какое )?сам(?:ое|ые) (?:приятн\\p{L}+|добр\\p{L}+|тепл\\p{L}+|лучш\\p{L}+)(?: слова)? (?:что )?мне (?:говорили|писали|сказали|написали)$`),
  ],
  am: re(`${START}я (?:(?:очень|правда|действительно|слишком) )*(?<how>хорош\\p{L}+|добр\\p{L}+|умн\\p{L}+|красив\\p{L}+|смешн\\p{L}+|интересн\\p{L}+|сильн\\p{L}+|талантлив\\p{L}+|скучн\\p{L}+|плох\\p{L}+|глуп\\p{L}+|некрасив\\p{L}+|нужн\\p{L}+|странн\\p{L}+|ленив\\p{L}+)(?: (?:человек|подруга|друг|мама|мать|отец|папа|жена|муж|дочь|сын|сестра|брат))?$`),
};

const LIKES = [
  re(`${START}what (?:do|did) i (?:(?:really|truly|still|actually) )*(?:like|love|enjoy)(?: (?:doing|to do))?${MOST}$`), re(`${START}what am i (?:(?:really|most) )*(?:into|interested in|passionate about|fond of)$`),
  re(`${START}what(?: are|'re) my (?:hobbies|interests|passions|likes|favou?rite things)$`), re(`${START}what do i (?:usually )?do (?:for fun|in my (?:free|spare) time)$`), re(`${START}what brings me joy$`),
];
/** "What is the meaning of my life?": what I come back to and whom I write with most is the nearest my data has. */
const MATTERS = [re(`${START}(?:what(?: is|'s)? (?:the )?(?:meaning|purpose) (?:of|in) (?:my )?life|what (?:gives|gave) (?:my life (?:any )?(?:meaning|purpose)|meaning to my life|me (?:meaning|purpose|a purpose))|(?:does|do) (?:my life|i) (?:even |really )*(?:have|has) (?:any |a )?(?:meaning|purpose)|what do i live for|what makes my life (?:worth living|good|meaningful))$`), re(`${START}what(?: are|'re) my (?:(?:core|main|personal|life|deepest) )*(?:values|priorities)(?: in life)?$`), re(`${START}what(?: is|'s)? (?:(?:really|most|the most) )*(?:important|matters|valuable)${MOST} (?:to|for) me(?: (?:the )?most)?$`), re(`${START}what do i (?:really )?(?:care about|value)${MOST}$`)];
const DISLIKES = [re(`${START}what (?:do i (?:(?:really) )?(?:hate|dislike|not like|not enjoy)|don't i (?:like|enjoy))${MOST}$`)];
const LIKES_RU = [re(`${START}что я ${MOST_RU}(?:люблю|обожаю)(?: делать| больше всего)*$`), re(`${START}что мне ${MOST_RU}нравится(?: делать| больше всего)*$`), re(`${START}(?:какие )?(?:у меня |мои )?(?:хобби|увлечения|интересы)$`), re(`${START}(?:чем я (?:увлекаюсь|интересуюсь)|что меня (?:радует|интересует))$`)];
const MATTERS_RU = [re(`${START}какие (?:у меня |мои )?(?:(?:главные|жизненные|личные) )*(?:ценности|приоритеты)$`), re(`${START}что (?:для меня|мне) (?:(?:самое|действительно|правда) )*(?:важно|главное|важное|дорого)$`), re(`${START}чем я (?:больше всего )?дорожу$`)];
const DISLIKES_RU = [re(`${START}(?:что|чего) (?:я не люблю|мне не нравится|я ненавижу|я терпеть не могу)$`)];

const PROUD = [re(`${START}what (?:am i|have i been|was i) (?:(?:most|really) )*proud of$`), re(`${START}what (?:did i|have i) (?:achieved?|accomplish(?:ed)?)(?: (?:so far|in (?:my )?life))?$`), re(`${START}what (?:are|were) my (?:(?:biggest|greatest|main) )?(?:achievements|accomplishments|wins|successes)$`)];
const PROUD_RU = [re(`${START}(?:чем я (?:(?:больше всего|могу) )*(?:горжусь|гордиться)|чего я (?:доби\\p{L}+|достиг\\p{L}*)|(?:какие )?(?:у меня |мои )?(?:главные )?(?:достижения|победы|успехи))$`)];
// What I'm afraid of: my own lines that say so, and when there are none, that in so many words. What I regret is read in regrets.ts.
const FEARS = [re(`${START}what (?:am i|was i) (?:(?:most|really|so|always) )*(?:afraid|scared|frightened|terrified|worried|anxious|nervous)(?: (?:of|about))?(?: most| the most)?$`), re(`${START}what(?: (?:are|is|were|was)|'s|'re) my (?:(?:biggest|greatest|worst|deepest|main) )?(?:fears?|worr(?:y|ies))$`), re(`${START}what (?:scares|frightens|terrifies|worries) me(?: (?:the )?most)?$`), re(`${START}what do i (?:fear|worry about)(?: (?:the )?most)?$`)];
const FEARS_RU = [re(`${START}(?:чего|кого) я (?:больше всего )?(?:боюсь|боялась|боялся)(?: больше всего)?$`), re(`${START}(?:что меня (?:больше всего )?(?:пугает|беспокоит|тревожит)|о чем я (?:больше всего )?(?:беспокоюсь|переживаю|тревожусь))$`), re(`${START}какие (?:у меня |мои )?(?:главные )?(?:страхи|тревоги)$`)];
/** What annoys me and what makes me cry. */
const FELT = [
  { asks: re(`${START}(?:what (?:(?:most|really|always|usually) )?(?:annoys|irritates|bothers|angers|upsets|infuriates|bugs|drives) me(?: crazy| mad)?(?: (?:the )?most)?|what makes me (?:(?:so|really) )?(?:angry|mad|furious|upset|annoyed|irritated)|what (?:am i|do i get) (?:(?:usually|often) )?(?:angry|annoyed|upset|mad) (?:about|at)|what do i (?:(?:usually|always|often) )?complain about|(?:что|кто) меня (?:(?:больше всего|обычно|часто) )?(?:бесит|злит|раздражает|расстраивает|огорчает|выводит из себя)(?: больше всего)?|на что я (?:(?:обычно|часто) )?(?:жалуюсь|злюсь)|из-за чего я (?:(?:обычно|часто) )?(?:злюсь|расстраиваюсь))$`),
    says: /(?<!\p{L})(?:(?:annoy|irritat|bother|anger|infuriat|upset|bug)(?:s|es|ed|ing)? me|(?:makes|made|making) me (?:so |really )?(?:angry|mad|furious|upset)|(?:drives|drove) me (?:crazy|mad|nuts)|i(?:'m| am| was) (?:so |really |still )?(?:angry|furious|annoyed|irritated|upset)|i(?: (?:just|really))? can't stand|меня (?:\p{L}+ )?(?:бес(?:ит|ят|ил\p{L}?)|раздража\p{L}+|зл(?:ит|ят|ил\p{L}?)|расстраива\p{L}+|расстроил\p{L}*|огорч\p{L}+)|я (?:\p{L}+ )?(?:злюсь|злилась|злился|расстроилась|расстроился|расстроен\p{L}?))(?!\p{L})/iu,
    en: 'I haven’t written here what annoys me.', inRussian: 'Здесь не записано, что меня раздражает.' },
  { asks: re(`${START}(?:what (?:makes|made) me (?:cry|sad)|why (?:did|do) i cry|что (?:заставляет меня плакать|меня печалит)|из-за чего я (?:плачу|плакал[аи]?|грущу)|почему я плакал[аи]?)$`),
    says: /(?<!\p{L})(?:(?:makes|made) me (?:cry|sad)|i (?:\p{L}+ )?(?:cried|was crying|sobbed)(?! with (?:relief|joy|laughter))|(?<!не )(?:я )(?:(?!не )\p{L}+ )?(?:плакала|плакал|рыдала|рыдал|реву|ревела))(?!\p{L})/iu,
    en: 'I haven’t written here what makes me cry.', inRussian: 'Здесь об этом ничего не записано.' },
];
const I_FEAR = /(?<!\p{L})(?:i(?:'m| am| was|'ve been) (?:(?:so|really|very|still|always|a bit|a little|kind of) )*(?:afraid|scared|terrified|worried|anxious|nervous)|i (?:fear|dread|worry)|(?:scares|worries|frightens|terrifies) me|my (?:(?:biggest|greatest) )?fear|(?:я |мне )(?:(?:очень|так|немного|всегда) )*(?:боюсь|боялась|боялся|страшно|волнуюсь|переживаю|тревожно)|меня пугает)(?!\p{L})/iu;

const GRATEFUL = [re(`${START}what (?:am i|should i be|can i be|do i have to be) (?:(?:most|really) )*(?:grateful|thankful|happy|glad) (?:for|about)$`)];
const GRATEFUL_RU = [re(`${START}(?:за что|чему) я (?:(?:больше всего|могу быть) )*(?:благодар\\p{L}+|рад\\p{L}*)$`)];
const FAVORITE = re(`${START}(?:(?:what|which|who)(?: is| are|'s|'re| was| were)? )?my (?:(?:most|all time) )?favou?rite (?<what>place|city|town|country|destination|trip|vacation|book|show|series|tv show|movie|film|person|friend|people)s?(?: (?:in the world|of all(?: time)?|to (?:go|visit|travel|be)))*$`);
const FAVORITE_RU = re(`${START}(?:(?:какое|какой|какая|какие|кто) )?(?:(?:у меня|мо[йяеи]) )*(?:сам(?:ый|ое|ая) )?любим\\p{L}+ (?<what>мест\\p{L}+|город|страна|поездка|путешествие|книга|сериал|фильм|человек)$`);

const WORDS = [re(`${START}what do i (?:write|say|text)${MOST}$`), re(`${START}(?:what|which) (?:words?|phrases?) do i (?:use|say|write)${MOST}(?: too much)?$`), re(`${START}(?:(?:what|which)(?: is|'s| are|'re) )?my (?:most (?:used|common|frequent)|favou?rite|top) words?$`)];
const WORDS_RU = [re(`${START}какие слова я ${MOST_RU}(?:использую|пишу|говорю|употребляю)(?: ${MOST_RU.slice(0, -1)})?(?:чаще всего|больше всего)?$`), re(`${START}(?:(?:какое|какие) )?(?:(?:у меня|мо[еи]) )*(?:любим\\p{L}+|сам\\p{L}+ част\\p{L}+) слов[оа]$`)];
const EMOJI = [re(`${START}(?:what|which) (?:emojis?|smileys?) do i (?:use|send|write)${MOST}$`), re(`${START}(?:(?:what|which)(?: is|'s| are|'re) )?(?:my )?(?:most (?:used|common|frequent)|favou?rite|top) (?:emojis?|smileys?)$`)];
const EMOJI_RU = [re(`${START}как(?:ие|ой) (?:эмодзи|смайлик\\p{L}*|смайл\\p{L}*) я ${MOST_RU}(?:использую|ставлю|отправляю|шлю|пишу)(?: (?:чаще|больше) всего)?$`), re(`${START}(?:как(?:ой|ие) )?(?:(?:у меня|мо[йи]) )*(?:любим\\p{L}+|сам\\p{L}+ част\\p{L}+) (?:эмодзи|смайлик\\p{L}*|смайл\\p{L}*)$`)];
const STYLE = [re(`${START}how do i (?:(?:usually|normally) )?(?:write|text|message|sound)(?: to (?:people|others|my friends))?$`), re(`${START}what(?: is|'s) my (?:writing|texting) style(?: like)?$`)];

const STYLE_TO = re(`${START}how do i (?:(?:usually|normally) )?(?:write|text|talk|message|answer|reply)(?: to)? (?<who>${NAME})$`);

const NEW_PEOPLE = re(`${START}(?:who(?: is|'s| are)? new(?: in my life)?|who (?:did|have) i (?:meet|met|get to know|gotten to know)|(?:did|have) i (?:meet|met) (?:anyone|anybody|someone|somebody)(?: new)?|(?:what|which|how many) new (?:people|friends) (?:did|have) i (?:meet|met|make|made)|(?:who are )?my new (?:friends|people)|who came into my life)(?<time>(?: .+)?)$`);
const NEW_PEOPLE_RU = re(`${START}(?:кто (?:у меня )?(?:новый|новенький|появил\\p{L}+)(?: (?:в (?:моей )?жизни|у меня))?|с кем я познакомил\\p{L}+|кто (?:нов\\p{L}+ )?(?:в моей жизни|появил\\p{L}+ в моей жизни)|мои новые (?:друзья|знакомые))(?<time>(?: .+)?)$`);
const LOW_WITH = re(`${START}who (?:do|did) i (?:usually )?(?:talk|write|turn|go|text|reach out)(?: to)? (?:when|if) (?:i'm|i am|im|i feel|i was|i felt) (?:sad|down|low|upset|lonely|unhappy|stressed|anxious|blue|bad)$`);
const LOW_WITH_RU = re(`${START}(?:кому|с кем) я (?:обычно )?(?:пишу|говорю|разговариваю|общаюсь|делюсь)(?:,)? (?:когда|если) (?:мне )?(?:грустно|плохо|тяжело|одиноко|тревожно|тоскливо)$`);

// ---------- what is counted ----------

export type Tools = { life: LeadLife; marks: Marks; russian: boolean; fine: (name: string) => boolean; calls: (name: string) => string };
export const answered = (say: string, from: Extract<Reply, { kind: 'answer' }>['from'], more: Partial<Extract<Reply, { kind: 'answer' }>> = {}): Reply => ({ kind: 'answer', say: say.trim(), from, lines: [], rest: [], sure: true, apart: true, ...more });
const nothing = (russian: boolean): Reply => ({ kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true });
export const times = (n: number, russian: boolean) => (russian ? `${ru.thousandsRu(n)} ${ru.plural(n, 'раз', 'раза', 'раз')}` : count(n, 'time'));

/** Mine and theirs side by side: «моих 450, от мамы 429», «моих 690, Катя: 710» for a name that doesn't decline. */
export const theirsBeside = (mine: string, them: string, theirs: string): string => `моих ${mine}, ${ru.declines(them) ? `от ${ru.personRu(them, 1)} ${theirs}` : `${them}: ${theirs}`}`;

/** "Who writes more, Anna or me?", "How many messages did Anna write to me?": how many of our messages are mine. */
function share(said: string, tools: Tools, named: () => string | null): Reply | null {
  const { life, russian, calls } = tools;
  if ((russian ? MINE_ALL_RU : MINE_ALL).test(said)) {
    const [sent, everything] = [life.people.reduce((sum, { mine = 0 }) => sum + mine, 0), life.people.reduce((sum, { messages }) => sum + messages, 0)];
    if (sent <= 0 || sent >= everything) return null;
    return answered(russian ? `Моих сообщений ${ru.thousandsRu(sent)}, а всего в переписках ${ru.thousandsRu(everything)}.` : `I wrote ${thousands(sent)} of the ${count(everything, 'message')} in my chats.`, 'counted');
  }
  const { rest, year, plain } = yearOf(said, life.today, russian);
  const mineAsked = (russian ? MINE_TO_RU : MINE_TO).test(rest);
  const theirsAsked = !mineAsked && (russian ? THEIRS_TO_RU : THEIRS_TO).test(rest);
  if (!mineAsked && !theirsAsked && !some(russian ? SHARE_RU : SHARE, rest)) return null;
  const who = named();
  const beside = who ? null : (russian ? BESIDE_ME_RU : BESIDE_ME).exec(rest)?.slice(1).find(Boolean)?.replace(/^(?:my|мо[йяи]) /u, '');
  if (beside && !NO_NAME.test(beside) && !isEveryday(beside) && !timesIn(beside, life.today).times.length && !life.people.some(({ name }) => sameName(name, beside.split(' ')[0]))) return noChatWith(beside, russian);
  if (!who && !mineAsked && !theirsAsked && !year) return shares(tools);
  const person = who ? life.people.find(({ name, group }) => name === who && !group) : null;
  if (!who || !person || (year && !plain && careOf(life.mine, year))) return null;
  let { messages, mine = 0 } = person;
  if (year) {
    // a year's own share is known only when this phone still has every message of ours
    const [sent, got] = [(life.toThem?.() ?? []).filter(({ person: to }) => to === who), (life.theirs ?? []).filter(({ person: by }) => by === who)];
    if (sent.length !== mine || got.length !== messages - mine) return null;
    mine = sent.filter(({ day }) => day.startsWith(year)).length;
    messages = mine + got.filter(({ day, wrote }) => (wrote ?? day).startsWith(year)).length;
  }
  const theirs = messages - mine;
  if (mine <= 0 || theirs <= 0) return null; // a copy that doesn't tell the two of us apart
  const them = calls(who);
  if (russian) {
    const [all, my, other] = [messages, mine, theirs].map(ru.thousandsRu);
    const both = theirsBeside(my, them, other);
    if (year) return answered(`В ${year} году у нас ${all} ${ru.plural(messages, 'сообщение', 'сообщения', 'сообщений')}: ${both}.`, 'counted');
    if (mineAsked) return answered(ru.declines(them) ? `Моих сообщений ${my}. Всего у нас ${all}, остальные ${other} от ${ru.personRu(them, 1)}.` : `Моих сообщений ${my}, ${them}: ${other}. Всего у нас ${all}.`, 'counted');
    if (theirsAsked) return answered(`${ru.declines(them) ? `От ${ru.personRu(them, 1)}` : `${them}:`} ${other} ${ru.plural(theirs, 'сообщение', 'сообщения', 'сообщений')}, от меня ${my}. Всего у нас ${all}.`, 'counted');
    if (Math.abs(mine - theirs) <= messages * 0.04) return answered(`Почти поровну: из ${all} сообщений ${both}.`, 'counted');
    return answered(mine > theirs ? `Чаще пишу я: из ${all} сообщений ${both}.` : `Чаще пишет ${them}: ${other} из ${all} сообщений, а моих ${my}.`, 'counted');
  }
  const [all, my, other] = [messages, mine, theirs].map(thousands);
  if (year) return answered(theirsAsked ? `In ${year} ${them} wrote me ${count(theirs, 'message')}, and I wrote ${my}.` : `In ${year} I wrote ${them} ${count(mine, 'message')}, and ${them} wrote me ${other}.`, 'counted');
  if (mineAsked) return answered(`I wrote ${them} ${count(mine, 'message')}, and ${them} wrote me ${other}.`, 'counted');
  if (theirsAsked) return answered(`${them} wrote me ${count(theirs, 'message')}, and I wrote ${my} back.`.replace(' back.', '.'), 'counted');
  if (Math.abs(mine - theirs) <= messages * 0.04) return answered(`About the same: of our ${all} messages ${them} wrote ${other} and I wrote ${my}.`, 'counted');
  return answered(mine > theirs ? `I do: ${my} of our ${all} messages are mine, and ${other} are from ${them}.` : `${them} does: ${other} of our ${all} messages are from ${them}, and ${my} are mine.`, 'counted');
}

/** "Who writes more?" with nobody named: the ones I write with most, each beside me. */
function shares(tools: Tools): Reply | null {
  const { russian, calls } = tools;
  const known = closest(tools).filter(({ messages, mine = 0 }) => mine > 0 && mine < messages);
  if (!known.length) return null;
  const even = ({ messages, mine = 0 }: Person) => Math.abs(2 * mine - messages) <= messages * 0.04;
  const [same, me, them] = [known.filter(even), known.filter((one) => !even(one) && 2 * (one.mine ?? 0) > one.messages), known.filter((one) => !even(one) && 2 * (one.mine ?? 0) < one.messages)];
  const names = (all: Person[]) => all.map(({ name }) => calls(name));
  const each = (one: Person) => (russian ? `${calls(one.name)}: моих ${ru.thousandsRu(one.mine ?? 0)} из ${ru.thousandsRu(one.messages)}` : `${thousands(one.mine ?? 0)} of ${thousands(one.messages)} with ${calls(one.name)}`);
  if (russian) return answered(`${same.length === known.length ? 'Почти поровну' : 'Смотря с кем'}. ${known.map((one) => upper(each(one))).join('. ')}.`, 'counted');
  const parts = [me.length ? `I write more to ${joined(names(me))}.` : '', them.length ? `${joined(names(them))} ${them.length > 1 ? 'write' : 'writes'} more to me.` : '', same.length ? `With ${joined(names(same))} it’s about the same.` : ''];
  return answered(`${parts.filter(Boolean).join(' ')} Mine are ${joined(known.map(each))}.`, 'counted');
}

type Tally = { name: string; n: number; last: Pair };
/** Who such words went to, or came from, the most of them first. */
function tally(all: Pair[], says: RegExp, { life, fine }: Tools, year: string | null = null): Tally[] {
  const out = new Map<string, Tally>();
  for (const pair of all) {
    if ((year && !(pair.wrote ?? pair.day).startsWith(year)) || !saysKind(pair.said, says) || !fine(pair.person)) continue;
    const had = out.get(pair.person);
    if (!had) out.set(pair.person, { name: pair.person, n: 1, last: pair });
    else { had.n++; if ((pair.wrote ?? pair.day) >= (had.last.wrote ?? had.last.day) && !careOf(life.mine, pair.day)) had.last = pair; }
  }
  return [...out.values()].sort((a, b) => b.n - a.n || (a.last.day < b.last.day ? 1 : -1));
}
export const mineTo = ({ day, person, said }: Pair): Entry => ({ day, kind: 'chat', text: `Me to ${person}: “${said}”` });
export const theirsTo = (pair: Pair, russian: boolean): Entry => asLine({ who: pair.person, said: pair.said, ...theirDay(pair.day, pair.wrote) }, russian);
/** The people I write with most, for what nobody has written in those words. */
export const closest = ({ life, fine }: Tools) => ([...life.people] as Person[]).filter(({ name, group }) => !group && fine(name)).sort((a, b) => b.messages - a.messages).slice(0, 3);

/** "Who misses me?", "Who do I love?", "Who helped me?": how often I wrote such words to each, or they to me. */
function saidTo(said: string, tools: Tools): Reply | null {
  const { life, russian, calls } = tools;
  const { rest, year, plain } = yearOf(said, life.today, russian);
  const found = COUNTED.find(([english, inRussian]) => some(russian ? inRussian : english, rest))?.[2];
  if (!found) return null;
  // a year I handle with care opens only when the question names it
  if (year && !plain && careOf(life.mine, year)) return nothing(russian);
  const all = found.mine ? (life.toThem?.() ?? []) : (life.theirs ?? life.pairs);
  const top = tally(all, found.says, tools, year).slice(0, 3);
  const dark = !!some(russian ? DARK_RU : DARK, rest);
  const open = dark ? { open: 'hard' as const } : {};
  if (!top.length) {
    if (dark) return comfort(life, tools.marks);
    if (year) return nothing(russian);
    // "Who loves me?" with no such words here: the people I write with most, not "Nothing here says so"
    const near = found.says === THANKS.says ? [] : closest(tools);
    if (!near.length) return null;
    const names = near.map(({ name }) => calls(name));
    return answered(russian ? `Этих слов здесь никто не пишет. Больше всего сообщений: ${ru.inWords(names)}.` : `Nothing here says it in those words. The ${near.length === 1 ? 'one' : 'people'} I write with most ${near.length === 1 ? 'is' : 'are'} ${joined(names)}.`, 'counted');
  }
  const lines = top.flatMap(({ name }) => { const from = all.filter(({ person, day, wrote }) => person === name && (!year || (wrote ?? day).startsWith(year)) && !careOf(life.mine, day)); return kindLine(from.filter(({ said }) => found.says.test(said)), from, found.says) ?? []; }).map((pair) => (found.mine ? mineTo(pair) : theirsTo(pair, russian)));
  const each = top.map(({ name, n }, i) => (russian ? `${calls(name)} (${i ? ru.thousandsRu(n) : times(n, true)})` : `${calls(name)} (${i ? thousands(n) : times(n, false)})`));
  if (russian) return answered(`${year ? `В ${year} году ` : ''}«${found.ru}» в ${found.mine ? 'моих сообщениях' : 'сообщениях мне'}: ${ru.inWords(each)}.`, 'chats', { lines, ...open });
  const only = top.length === 1;
  const when = year ? `In ${year} ` : '';
  return answered(found.mine ? `${when}I wrote “${found.en}”${only ? '' : ' most'} to ${joined(each)}.` : only ? `${when}${calls(top[0].name)} wrote me “${found.en}” ${times(top[0].n, false)}.` : `${when}I got “${found.en}” most from ${joined(each)}.`, 'chats', { lines, ...open });
}

/** "Does Leo love me?", "Did Grandpa miss me?", "Do I love Leo?": how often it was written in so many words. Asked by name, someone who
 * has died answers too. With no such words here I'm told that, and that a chat doesn't say everything. */
export function warm(one: string, mine: boolean, tools: Tools, /** asked whether they are grateful or kind, and not of love */ thanks = false): Reply {
  const { life, russian, calls } = tools;
  const from = (mine ? (life.toThem?.() ?? []) : (life.theirs ?? life.pairs)).filter(({ person }) => person === one);
  const them = calls(one);
  const found = [LOVE, MISS, ...(thanks ? [THANKS] : [])].map((words) => ({ words, all: from.filter(({ said }) => (words === THANKS ? words.says.test(said) : saysKind(said, words.says))) })).filter(({ all, words }) => all.length && (words !== THANKS || all.length > 2));
  if (!found.some(({ words }) => words !== THANKS)) {
    const { messages = 0 } = life.people.find(({ name }) => name === one) ?? {};
    if (!messages) return nothing(russian);
    return answered(russian ? `Этих слов здесь нет, но сообщения говорят не всё. У нас их ${ru.thousandsRu(messages)} (${them}).` : `Not here in those words, and messages don’t say everything. ${them} and I wrote ${count(messages, 'message')} to each other.`, 'counted');
  }
  const each = found.map(({ words, all }) => (russian ? `«${words.ru}» ${times(all.length, true)}` : `“${words.en}” ${times(all.length, false)}`));
  const lines = found.filter(({ words }) => words !== THANKS).flatMap(({ all, words }) => kindLine(all.filter(({ day }) => !careOf(life.mine, day)), from, words.says) ?? []).sort((a, b) => (a.day < b.day ? 1 : -1)).map((pair) => (mine ? mineTo(pair) : theirsTo(pair, russian)));
  const say = russian ? (mine ? `В моих сообщениях (${them}): ${ru.inWords(each)}.` : `${upper(them)} мне: ${ru.inWords(each)}.`) : mine ? `I wrote ${them} ${joined(each)}.` : `${them} wrote me ${joined(each)}.`;
  return answered(say, 'chats', { lines: lines.filter((line, i) => lines.findIndex(({ text }) => text === line.text) === i) });
}

/** "Who makes me laugh?", "What makes me laugh?": what I answered with a laugh. */
function laughs(said: string, tools: Tools): Reply | null {
  const { life, russian, calls } = tools;
  const { rest, year } = yearOf(said, life.today, russian);
  const who = some(LAUGH_WITH[russian ? 1 : 0], rest);
  if (!who && !some(LAUGH_AT[russian ? 1 : 0], rest)) return null;
  const laughed = life.pairs.filter(({ day, person, said: theirs, reply }) => (!year || day.startsWith(year)) && LAUGHS.test(reply) && theirs && tools.fine(person) && !careOf(life.mine, day) && !hurts(theirs));
  if (!laughed.length) return nothing(russian);
  const by = new Map<string, number>();
  for (const { person } of laughed) by.set(person, (by.get(person) ?? 0) + 1);
  const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 3);
  // the latest ones that say something, not "ok" or a photo's name
  const worth = laughed.filter(({ said: theirs }) => theirs.length > 12 && theirs.length < 200).slice(-3).reverse();
  const lines = worth.map(({ day, person, said: theirs, reply }): Entry => ({ day, kind: 'chat', text: `${person}: “${theirs}” Me: “${reply}”` }));
  if (!who && lines.length) return answered(russian ? 'Вот на что мой ответ был смехом, сначала последнее.' : 'This is what I answered with a laugh, the latest first.', 'chats', { lines });
  const each = top.map(([name, n], i) => `${calls(name)} (${i ? (russian ? ru.thousandsRu(n) : thousands(n)) : times(n, russian)})`);
  return answered(russian ? `${year ? `В ${year} году чаще` : 'Чаще'} всего я смеюсь в ответ: ${ru.inWords(each)}.` : `${year ? `In ${year} ` : ''}I answered with a laugh${top.length > 1 ? ' most often' : ''} to ${joined(each)}.`, 'chats', { lines });
}

// ---------- what people wrote to me about me ----------

const GOOD = '(?:kind|funny|smart|clever|brilliant|talented|beautiful|gorgeous|pretty|amazing|awesome|great|wonderful|best|incredible|lovely|sweet|brave|strong|patient|generous|thoughtful|caring|creative|genius|star|hero|angel|legend|perfect|special|unique|helpful|reliable|honest|wise|cool|cute|inspiring|hilarious|hardworking|treasure|gem|blessing|life ?saver|good (?:friend|person|listener|mom|mum|mother|dad|father|sister|brother|daughter|son|cook|writer|teacher|dancer|singer|designer|at|with|to me|egg))';
const TO_ME = new RegExp(
  `(?<!\\p{L})(?:(?:you(?:'re| are|r| were)|ur|u r|u are) (?:(?:so|really|very|the|a|an|such|always|just|absolutely|my|truly|incredibly|one|of|most|literally|also|still|honestly) )*${GOOD}(?!\\p{L})`
  + "|you (?:look|looked|sound|sounded) (?:(?:so|really|very|absolutely|just) )*(?:good|great|beautiful|amazing|lovely|gorgeous|stunning|wonderful)(?!\\p{L})|proud of (?:you|u)(?!\\p{L})|(?:lucky|blessed|grateful|thankful|glad|happy) to have (?:you|u)(?!\\p{L})"
  + "|couldn't (?:have )?(?:done|do|made|make)(?: (?:it|this|that))? without (?:you|u)(?!\\p{L})|you (?:always )?make (?:me|us|everyone|people) (?:(?:so|feel) )*(?:happy|laugh|smile|better|proud)(?!\\p{L})|you made my (?:day|week|month|year)|i (?:love|like|admire|appreciate) (?:how|that|the way) (?:you|u)(?!\\p{L})"
  + "|you have (?:(?:such|the|a|an) )*(?:good|great|big|kind|beautiful|best|amazing) (?:heart|taste|eye|sense|voice|soul|energy|smile|mind)|you(?:'ve| have) (?:always )?been (?:so|such|there)|thank(?:s| you) for (?:being|listening|always)"
  + '|ты (?:(?:такая|такой|очень|самая|самый|самое|просто|настоящ\\p{L}+|у меня|у нас|моя|мой|мое|моё|всегда|же|вообще|правда) )*(?:добр\\p{L}+|умн\\p{L}+|умниц\\p{L}|красив\\p{L}+|красавиц\\p{L}|красотк\\p{L}|талант\\p{L}*|классн\\p{L}+|крут\\p{L}+|лучш\\p{L}+|молодец|молодчин\\p{L}|замечательн\\p{L}+|прекрасн\\p{L}+|чудесн\\p{L}+|сильн\\p{L}+|смел\\p{L}+|смешн\\p{L}+|забавн\\p{L}+|гени\\p{L}+|супер\\p{L}*|золот\\p{L}*|чудо|солнышко|солнце|потрясающ\\p{L}+|невероятн\\p{L}+|удивительн\\p{L}+|заботлив\\p{L}+|над[её]жн\\p{L}+|мудр\\p{L}+)(?!\\p{L})'
  + '|горжусь тобой|спасибо(?: тебе)?(?: (?:огромное|большое))?,? (?:за то,? )?что ты|(?:хорошо|здорово|счастье),? что ты (?:есть|у меня есть|рядом)|с тобой (?:так |очень )?(?:хорошо|легко|весело|интересно|спокойно)|ты (?:мне |нам )?(?:очень |так )?помог\\p{L}*)',
  'iu',
);
const PRAISE = /(?<!\p{L})(?:(?:great|good|nice|amazing|excellent|awesome|beautiful|fantastic|incredible) (?:job|work)|well done|bravo|impressive|nailed it|you did (?:it|so well|great)|good at|(?:отличн|прекрасн|хорош|классн|крут)\p{L}+ работа|молодец|браво|здорово получилось|у тебя (?:так |очень )?(?:здорово|хорошо|отлично|классно) (?:получ|выш)\p{L}+)(?!\p{L})/iu;
/** Not before such words: "you're not the best", "if you were kind", "ты не лучшая". */
const UNLESS = /(?<!\p{L})(?:not|never|n't|if|unless|who|не|если|кто)\s+(?:\p{L}+\s+)?$/iu;
const KINDS: [RegExp, RegExp][] = [
  [/funny|fun|boring|смешн|скучн/u, /funny|hilarious|laugh|смешн|забавн|весел/iu], [/kind|nice|selfish|добр/u, /kind|sweet|thoughtful|caring|generous|heart|добр|заботлив/iu], [/smart|clever|stupid|dumb|умн|глуп/u, /smart|clever|brilliant|genius|wise|умн|гени|мудр/iu],
  [/beautiful|pretty|handsome|attractive|cute|ugly|красив/u, /beautiful|gorgeous|pretty|stunning|lovely|cute|красив|красавиц|красот/iu], [/strong|brave|weak|сильн/u, /strong|brave|сильн|смел/iu], [/talented|creative|талантлив/u, /talent|creative|genius|талант|гени/iu],
];

/** Whether a message says such a thing about me: it isn't a question, takes nothing back, and isn't from a time in care. */
function saysOfMe({ day, said: theirs }: Pick<Pair, 'day' | 'said'>, says: RegExp, mine: Mine): boolean {
  if (theirs.length > 240) return false;
  const text = theirs.replace(/[’‘]/gu, "'");
  const at = says.exec(text);
  return !!at && !UNLESS.test(text.slice(0, at.index)) && !/\?\s*$/u.test(text) && !hurts(text) && !HEAVY.test(text) && !careOf(mine, day);
}
/** Whether "What do people like about me?" has an answer: somebody wrote so in the latest few thousand messages. */
export const saidOfMe = (theirs: Pick<Pair, 'day' | 'person' | 'said'>[], mine: Mine): boolean => theirs.slice(-3000).some((one) => !outOfTouch(marksOf(mine), one.person) && saysOfMe(one, TO_ME, mine));
/** Whether "What emoji do I use most?" has one: the same one twice. */
export function usesEmoji(replies: string[]): boolean {
  const seen = new Set<string>();
  for (const text of replies) for (const [sign] of text.matchAll(EMOJIS)) { const one = bare(sign); if (seen.has(one)) return true; seen.add(one); }
  return false;
}

const hardly = (am: string) => new RegExp(`^(?:${BAD_I}|enough|good enough|loved|liked|lovable|needed|important)$|^(?:плох|глуп|некрасив|скучн|странн|ленив|нужн)`, 'u').test(am);

/** "What do people like about me?", "What does Anna think of me?", "Am I funny?", "What am I good at?": what they wrote to me, in
 * their words. Asked whether I'm boring or bad, I get the same kind words; with none here, what a hard day gets. */
function aboutMe(said: string, typed: string, tools: Tools, named: () => string | null): Reply | null {
  const { life, marks, russian, calls } = tools;
  const asks = russian ? ABOUT_ME_RU : ABOUT_ME;
  const to = (russian ? I_TO_RU : I_TO).exec(said);
  // «я скучаю по Анне» tells how it is; with a question mark it asks
  if (to && (!russian || / ли я |я люблю /u.test(to[0]) || /\?\s*$/u.test(typed))) { const them = named(); return them ? warm(them, true, tools) : null; }
  const praise = !!some(asks.praise, said);
  const am = praise ? null : asks.am.exec(said)?.groups?.how ?? null;
  // «я плохая» tells how it is, «я плохая?» asks
  if (am && russian && !/\?\s*$/u.test(typed)) return hardly(am) ? comfort(life, marks) : null;
  if (!russian && SAID_HARD.test(said)) return comfort(life, marks);
  const likes = praise || am ? null : some(asks.likes, said);
  const dark = !praise && (!!some(russian ? DARK_RU : DARK, said) || (!!am && hardly(am)));
  if (!praise && !am && !likes && !dark) return null;
  const one = likes?.groups?.who || likes?.groups?.who2 ? named() : null;
  if ((likes?.groups?.who || likes?.groups?.who2) && !one) return null;
  // "Does Leo love me?" is answered by the words themselves
  if (one && /^(?:(?:do(?:es)?|did) |.+ (?:меня|по мне) .*(?:люб|цен|скуча)|(?:люб|цен|скуча)\p{L}+ ли )/u.test(likes![0])) return warm(one, false, tools, /appreciate|value|respect|цен/u.test(likes![0]));
  const good = (pair: Pair, says: RegExp) => (one ? pair.person === one : tools.fine(pair.person)) && saysOfMe(pair, says, life.mine);
  const all = life.theirs ?? life.pairs;
  const gather = (says: RegExp) => {
    const seen = new Set<string>();
    return [...all].reverse().filter((pair) => { const key = pair.said.toLowerCase(); if (seen.has(key) || !good(pair, says)) return false; seen.add(key); return true; });
  };
  const about = gather(TO_ME);
  const praised = praise ? gather(PRAISE) : [];
  const like = am ? KINDS.find(([ask]) => ask.test(am))?.[1] : null;
  const fits = like ? about.filter(({ said: theirs }) => like.test(theirs)) : [];
  const from = praise ? [...praised, ...about.filter((pair) => !praised.includes(pair))] : fits.length ? fits : about;
  if (!from.length) {
    if (one) return warm(one, false, tools, true);
    return comfort(life, marks);
  }
  // one line of each person first, the latest of theirs
  const heard = new Set<string>();
  const first = from.filter(({ person }) => !heard.has(person) && heard.add(person));
  const order = [...first, ...from.filter((pair) => !first.includes(pair))];
  const lines = order.slice(0, 3).map((pair) => theirsTo(pair, russian));
  const who = one ? calls(one) : null;
  const say = russian
    ? praised.length ? 'Вот за что меня хвалят.' : who ? `Вот что мне пишет ${who}.` : 'Вот что мне пишут обо мне.'
    : praised.length ? 'This is what people praised me for.' : who ? `This is what ${who} wrote to me about me.` : 'This is what people wrote to me about me.';
  return answered(say, 'chats', { lines, rest: order.slice(3, 9).map((pair) => theirsTo(pair, russian)), ...(dark ? { open: 'hard' as const } : {}) });
}

// ---------- what I like ----------

const I_LIKE = /(?<!\p{L})i(?:'m)? (?:(?:really|still|just|absolutely|always|so|also|truly) )*(?:love|loved|like|enjoy|enjoyed|adore|obsessed with|into|am into|am obsessed with)(?= \p{L})(?! (?:you|u|him|her|them|how you|your|it when you|to (?:see|know|think|say|thank|be|have|go home))(?!\p{L}))|(?<!\p{L})(?:(?:я )?(?:(?:очень|так|просто|безумно) )*(?:люблю|обожаю)(?= \p{L})(?! (?:тебя|вас|его|ее|её|их|тво\p{L}+|ваш\p{L}*)(?!\p{L}))|мне (?:(?:очень|так) )*нрав(?:ится|ятся)(?= \p{L}))/iu;
const I_DISLIKE = /(?<!\p{L})(?:i (?:(?:really|still|just) )*(?:hate|can't stand|dislike|don't (?:like|enjoy))(?= \p{L})(?! (?:you|him|her|them|myself)(?!\p{L}))|(?:я )?(?:не люблю|ненавижу|терпеть не могу)(?= \p{L})(?! (?:тебя|его|ее|её|их|себя)(?!\p{L}))|мне не нрав(?:ится|ятся)(?= \p{L}))/iu;

const I_DID = /(?<!\p{L})(?:proud of (?!you)|proud|promot(?:ed|ion)|finally (?!friday|weekend|home)|graduat\p{L}+|passed (?:my|the) |i (?:did|made|built|finished|won|got) (?:it|the job|in)|got the job|(?:my|the) first (?!day|time)|can't believe (?:it|i)|горжусь (?!тобой)|наконец-?то|повысили|повышение|диплом|получилось|сдала?(?!\p{L}))/iu;
const I_THANK = /(?<!\p{L})(?:grateful|thankful|blessed|lucky|благодар\p{L}+|повезло|счастье)/iu;

/** "What am I afraid of?", "What do I regret?", "What annoys me?": my own lines that say so, as I wrote them. */
function fears(said: string, tools: Tools): Reply | null {
  const { russian } = tools;
  for (const { asks, says, en, inRussian } of FELT) {
    if (!asks.test(said)) continue;
    const lines = ownLines(tools, says);
    if (lines.length) return answered(russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.', 'mine', { lines: lines.slice(0, 3), rest: lines.slice(3, 8) });
    return { kind: 'unknown', why: russian ? inRussian : en, rest: [], sure: true, settled: true };
  }
  if (!some(russian ? FEARS_RU : FEARS, said)) return sorryFor(said, tools);
  const lines = ownLines(tools, I_FEAR);
  if (lines.length) return answered(russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.', 'mine', { lines: lines.slice(0, 3), rest: lines.slice(3, 8) });
  return { kind: 'unknown', why: russian ? 'Мои страхи здесь не записаны.' : 'I haven’t written here what I’m afraid of.', rest: [], sure: true, begin: russian ? 'Я боюсь ' : "I'm afraid of " };
}
/** "What do I regret?", "my regrets for 2026": my own words, those of that time alone when one is named, and nothing in their place. */
function sorryFor(said: string, { life, russian }: Tools): Reply | null {
  const asked = regretsAsked(said, life.today);
  if (!asked) return null;
  const { own, toOthers } = regrets(life, asked.when);
  const lines = own.length ? own : toOthers;
  if (lines.length) return answered(russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.', 'mine', { lines: lines.slice(0, 3), rest: [...lines.slice(3), ...(own.length ? toOthers : [])].slice(0, 5) });
  if (asked.when) return { kind: 'unknown', why: russian ? 'Здесь об этом ничего не сказано.' : 'Nothing here says so.', rest: [], sure: true, settled: true };
  return { kind: 'unknown', why: russian ? 'Здесь не записано ничего, о чём я жалею.' : 'I haven’t written here about anything I regret.', rest: [], sure: true, settled: true, begin: russian ? 'Я жалею, что ' : 'I regret ' };
}

/** "What am I proud of?", "What am I grateful for?": my own lines that say so, and for the second the glad ones too. */
function proud(said: string, tools: Tools): Reply | null {
  const { russian } = tools;
  const grateful = some(russian ? GRATEFUL_RU : GRATEFUL, said);
  if (!grateful && !some(russian ? PROUD_RU : PROUD, said)) return null;
  const all = ownLines(tools, grateful ? I_THANK : I_DID).filter(({ text }) => !hurts(text));
  const lines = all.length || !grateful ? all : ownLines(tools, /./u).filter(({ text }) => glad(text));
  if (!lines.length) return nothing(russian);
  const say = !grateful ? (russian ? 'Вот мои слова о том, что получилось, сначала последние.' : 'This is what I wrote about things I did, the latest first.')
    : all.length ? (russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.') : russian ? 'Вот о чём я пишу с радостью, сначала последнее.' : 'These are glad things I wrote, the latest first.';
  return answered(say, 'mine', { lines: lines.slice(0, 3), rest: lines.slice(3, 8) });
}

/** My own lines that say something, the latest first: nothing hard, nothing from a time in care, nobody I keep out. */
export function ownLines({ life }: Pick<Tools, 'life'>, says: RegExp): Entry[] {
  const seen = new Set<string>();
  return life.found.filter(({ day, kind, text }) => OWN.has(kind) && day.length === 10 && day <= life.today && text.length <= 300 && says.test(text.replace(/[’‘]/gu, "'")) && !HEAVY.test(text) && !careOf(life.mine, day) && mayMention(life.mine, text))
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).filter(({ text }) => !seen.has(text) && !!seen.add(text));
}

/** The one with the most of a kind over all my months: an artist by minutes, a show by episodes. */
function top({ life }: Tools, kind: 'music' | 'watched'): [string, number] | null {
  const sums = new Map<string, number>();
  for (const [month, view] of life.months ?? []) if (!careOf(life.mine, month)) for (const [name, n] of view[kind] ?? []) sums.set(name, (sums.get(name) ?? 0) + n);
  return [...sums].sort((a, b) => b[1] - a[1])[0] ?? null;
}
/** The places I went back to, the most often first: "Kraków (2019 and 2026)". */
function again(tools: Tools): string[] {
  const by = new Map<string, ReturnType<typeof tripsOf>>();
  for (const trip of tripsOf(tools)) for (const place of new Set(trip.places)) by.set(place, [...(by.get(place) ?? []), trip]);
  return [...by].filter(([, all]) => all.length > 1).sort((a, b) => b[1].length - a[1].length || (a[1].at(-1)!.start < b[1].at(-1)!.start ? 1 : -1)).slice(0, 3).map(([place, all]) => byYear(place, all, tools.russian));
}

/** "What do I like?", "What matters to me?": what I keep coming back to, counted, and my own words for it. */
function likes(said: string, tools: Tools): Reply | null {
  const { russian, calls } = tools;
  if (some(russian ? DISLIKES_RU : DISLIKES, said)) {
    const lines = ownLines(tools, I_DISLIKE);
    return lines.length ? answered(russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.', 'mine', { lines: lines.slice(0, 3), rest: lines.slice(3, 8) }) : nothing(russian);
  }
  const matters = some(russian ? MATTERS_RU : MATTERS, said);
  if (!matters && !some(russian ? LIKES_RU : LIKES, said)) return null;
  const lines = ownLines(tools, I_LIKE).filter(({ text }) => !hurts(text));
  const people = matters ? closest(tools).map(({ name }) => calls(name)) : [];
  const [artist, show, places] = [top(tools, 'music')?.[0], top(tools, 'watched')?.[0], again(tools)];
  const counted = (russian
    ? [artist ? `Чаще всего слушаю ${artist}.` : '', places.length ? `Не один раз: ${ru.inWords(places)}.` : '', show ? `Больше всего смотрю ${show}.` : '']
    : [artist ? `I listen most to ${artist}.` : '', places.length ? `I went back to ${joined(places)}.` : '', show ? `What I watched most is ${show}.` : '']).filter(Boolean);
  const what = people.length ? people : [artist, ...places.map((one) => one.replace(/ \([^)]*\)$/u, '')), show].filter((one): one is string => !!one);
  if (!what.length && !lines.length) return null;
  if (!what.length) return answered(russian ? 'Вот мои слова об этом, сначала последние.' : 'This is what I wrote about it, the latest first.', 'mine', { lines: lines.slice(0, 3), rest: lines.slice(3, 8) });
  const first = russian ? `${ru.inWords(what)}, если судить по ${people.length ? 'числу сообщений' : 'тому, к чему я возвращаюсь'}.` : `${joined(what)}, going by ${people.length ? 'who I write with most' : 'what I come back to'}.`;
  return answered(`${first[0].toUpperCase()}${first.slice(1)} ${counted.join(' ')}`, 'counted', { lines: lines.slice(0, 3), rest: lines.slice(3, 8) });
}

/** "What is my favorite place?": that is for me to say; what I went back to, watched most or read last stands beside it. */
function favorite(said: string, tools: Tools): Reply | null {
  const { life, russian, calls } = tools;
  const what = (russian ? FAVORITE_RU : FAVORITE).exec(said)?.groups?.what;
  // a line of mine that says so has been told already (favorites.ts)
  if (!what) return null;
  const unsaid = (kin: string) => (russian ? `${kin} здесь не названо.` : 'I haven’t said which is my favorite.');
  if (/place|city|town|country|destination|trip|vacation|мест|город|стран|поездк|путешеств/u.test(what)) {
    const back = again(tools);
    if (back.length) return answered(`${unsaid('Любимое место')} ${russian ? `Не один раз: ${ru.inWords(back)}.` : `I went back to ${joined(back)}.`}`, 'trips');
    const longest = [...tripsOf(tools)].sort((a, b) => b.days - a.days)[0];
    if (!longest) return null;
    return answered(`${unsaid('Любимое место')} ${russian ? `Самая длинная поездка: ${ru.inWords(longest.places.slice(0, 2).map(ru.placeRu))}, ${longest.days} ${ru.plural(longest.days, 'день', 'дня', 'дней')}, ${longest.start.slice(0, 4)}.` : `My longest trip was to ${joined(longest.places.slice(0, 2))}, ${count(longest.days, 'day')} in ${longest.start.slice(0, 4)}.`}`, 'trips');
  }
  if (/person|friend|people|человек/u.test(what)) {
    const [one] = closest(tools);
    return one ? answered(russian ? `Кто это, здесь не сказано. Больше всего сообщений: ${calls(one.name)}, ${ru.thousandsRu(one.messages)}.` : `I haven’t said who that is. I wrote most with ${calls(one.name)}: ${count(one.messages, 'message')}.`, 'counted') : null;
  }
  if (/book|книг/u.test(what)) {
    const last = [...(life.titles?.dated ?? [])].filter((one) => !one.shows).sort((a, b) => (a.day < b.day ? 1 : -1))[0];
    return last ? answered(`${unsaid('Любимая книга')} ${russian ? `Последняя: ${last.title}, ${last.day.slice(0, 4)}.` : `The last one I read was ${last.title}, in ${MONTH_NAMES[Number(last.day.slice(5, 7)) - 1]} ${last.day.slice(0, 4)}.`}`.replace('книга здесь не названо', 'книга здесь не названа'), 'counted') : null;
  }
  const show = top(tools, 'watched');
  return show ? answered(russian ? `Любимый здесь не назван. Больше всего смотрю ${show[0]}.` : `I haven’t said which is my favorite. What I watched most is ${show[0]}.`, 'counted') : null;
}

// ---------- how I write ----------

const SMALL = new Set((
  "a about above after again all almost already also always am an and any anything are aren't around as at away back be because been before being but by came can can't cannot come coming could couldn't did didn't do does doesn't doing don't done down each even ever every everything few for from get gets getting give go goes going gone gonna got gotta had has hasn't have haven't having he he'd he's her here here's hers him his how i i'd i'll i'm i've if im in into is isn't it it'd it'll it's its itself just keep know let let's like little long look looking lot made make makes many may maybe me mean might mine more most much must my myself need never next no not nothing now of off oh ok okay on once one only or other our out over own please put quite rather re really right said same saw say saying see seem she she's should shouldn't since so some someone something still such sure take tell than that that's the their them then there there's these they they're thing things think this those though thought through to told too took try trying two u under until up upon ur us use used very want wanted wants was wasn't way we we'll we're we've well went were weren't what what's when where which while who who's why will with without won't would wouldn't ya yea yeah yep yes yet you you'd you'll you're you've your yours yup hey hi hello haha hahaha lol omg btw gonna wanna kinda thank thanks thx tonight today tomorrow yesterday morning evening night day time "
  + "а без более бы был была были было быть в вам вас ваш ведь весь вдруг во вот все всё всегда всего всем всех вы где да давай даже для до другой его ее её ей ему если есть еще ещё ж же за зачем здесь и из или им иногда их к каждый как какая какие какой кем когда когда-нибудь кого кое который кто куда ли либо лишь лучше между меня мне много может можно мной мои мой моя мы на над надо нам нас наш не него неё ней нее нет нибудь ни никогда ним них ничего но ну нужно о об один однако он она они оно от отсюда очень первый перед по под пока после потом потому почему почти при про просто раз разве с сам свои свой себе себя сегодня сейчас снова со совсем так такая такие такой там твой тебе тебя тем теперь то тобой тогда того тоже той только том тот три тут ты у уж уже хоть хорошо хотя хочу чего чей чем через что чтоб чтобы чтото чуть эта эти это этого этой этом этот эту я ага ок окей угу ой ладно короче вообще кстати типа блин привет надо буду будет будем будешь хочешь могу можешь знаю знаешь думаю делать сделать спасибо завтра вчера утром вечером день время"
).split(' '));
const EMOJIS = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF](?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D[\u{1F000}-\u{1FAFF}\u2600-\u27BF]\uFE0F?)*/gu;
const bare = (sign: string) => sign.replace(/\uFE0F|[\u{1F3FB}-\u{1F3FF}]/gu, '');

/** "What emoji do I use most?", "What words do I use most?", "How do I write?": counted in what I wrote to people. */
function writing(said: string, tools: Tools, named: () => string | null): Reply | null {
  const { life, russian } = tools;
  if (!russian && STYLE_TO.test(said) && !some(STYLE, said)) {
    const one = named();
    const lines = one ? voice(life.pairs.filter(({ person }) => person === one)) : [];
    return one && lines.length ? answered(`${lines.join(' ')} That is how I answer ${tools.calls(one)}.`, 'counted') : null;
  }
  const [emoji, words, style] = [some(russian ? EMOJI_RU : EMOJI, said), some(russian ? WORDS_RU : WORDS, said), !russian && some(STYLE, said)];
  if (!emoji && !words && !style) return null;
  if (style) {
    const lines = voice(life.pairs);
    return lines.length ? answered(lines.join(' '), 'counted') : null;
  }
  const mine = life.toThem?.() ?? life.pairs.map(({ day, person, reply }): Pair => ({ day, person, said: reply, reply: '' }));
  const counts = new Map<string, number>();
  const names = new Set(life.people.flatMap(({ name }) => name.toLowerCase().split(/\s+/u)));
  let messages = 0;
  for (const { said: text } of mine) {
    messages++;
    if (emoji) { for (const [sign] of text.matchAll(EMOJIS)) { const one = bare(sign); counts.set(one, (counts.get(one) ?? 0) + 1); } continue; }
    // a word counts once in a message
    const each = new Set((text.toLowerCase().replace(/[’‘]/gu, "'").replace(/https?:\S+/gu, ' ').match(/\p{L}[\p{L}'-]*/gu) ?? []).filter((word) => word.length > 2 && !SMALL.has(word) && !SMALL.has(word.replace(/ё/gu, 'е')) && !names.has(word) && !names.has(word.replace(/'s$/u, ''))));
    for (const word of each) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const top3 = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!top3.length) return null;
  const each = top3.map(([one, n], i) => { const sign = emoji ? (one.codePointAt(0)! < 0x1f000 ? `${one}\uFE0F` : one) : russian ? `«${one}»` : `“${one}”`; return `${sign} (${i ? (russian ? ru.thousandsRu(n) : thousands(n)) : times(n, russian)})`; });
  const of = russian ? `Посчитано в моих сообщениях: ${ru.thousandsRu(messages)}.` : `That is counted in ${count(messages, 'message')} of mine.`;
  if (emoji) return answered(russian ? `Чаще всего ${ru.inWords(each)}. ${of}` : `I use ${joined(each)} most. ${of}`, 'counted');
  return answered(russian ? `Если не считать мелких слов, чаще всего ${ru.inWords(each)}. ${of}` : `Leaving out small words, I write ${joined(each)} most. ${of}`, 'counted');
}

// ---------- the people ----------

/** "Who is new in my life?", "Did I meet anyone new this year?": the ones whose first message is from that year. A chat that has no older
 * copy here says nothing about when we met. */
function newPeople(said: string, tools: Tools): Reply | null {
  const { life, russian, calls, fine } = tools;
  const found = (russian ? NEW_PEOPLE_RU : NEW_PEOPLE).exec(said);
  if (!found) return null;
  const time = found.groups?.time?.trim() ?? '';
  const now = Number(life.today.slice(0, 4));
  const { times: spans } = timesIn(time, life.today);
  const year = !time || /^(?:lately|recently|недавно|в последнее время)$/u.test(time) ? now : spans.length === 1 && spans[0][2] - spans[0][1] === 11 && spans[0][1] % 12 === 0 ? spans[0][1] / 12 : /this year|этом году/u.test(time) ? now : null;
  if (year === null || !life.chatsFrom) return null;
  const met = /(?<!\p{L})(?:met|got to know|познакомил\p{L}+)(?!\p{L})/iu;
  // my own words tell whom I met
  const told = ownLines(tools, met).filter(({ day }) => day.startsWith(String(year)));
  if (told.length) return answered(russian ? `Вот мои слова об этом, ${year} год.` : `This is what I wrote about it in ${year}.`, 'mine', { lines: told.slice(0, 3), rest: told.slice(3, 8) });
  const talked = life.people.filter(({ name, group, messages }) => !group && messages >= 20 && fine(name));
  const known = talked.filter(({ name }) => { const from = life.chatsFrom!(name); return from === '' || from < `${year}-01-01`; });
  if (!known.length) return null;
  const fresh = known.filter(({ first }) => first.startsWith(String(year))).sort((a, b) => b.messages - a.messages).slice(0, 3);
  // a chat that begins in that year, long after my others do: maybe we met then, and maybe only its older part isn't here
  const start = life.people.reduce((had, { first }) => (first.length === 10 && (!had || first < had) ? first : had), '');
  const begun = fresh.length || !start ? [] : talked.filter(({ name, first }) => first.startsWith(String(year)) && !known.some((one) => one.name === name) && dayNumber(first) - dayNumber(start) > 60).sort((a, b) => b.messages - a.messages).slice(0, 3);
  if (begun.length) {
    const from = begun.map(({ name, first }, i) => (russian ? `${calls(name)} (${ru.MONTHS[Number(first.slice(5, 7)) - 1]} ${year})` : `${calls(name)} ${i ? '' : 'here '}is from ${MONTH_NAMES[Number(first.slice(5, 7)) - 1]}${i === begun.length - 1 ? ` ${year}` : ''}`));
    return answered(russian ? `Первые сообщения здесь: ${ru.inWords(from)}. Возможно, знакомство было раньше.` : `My first message with ${from.length > 1 ? from.join(', with ').replace(/, with ([^,]*)$/u, ' and with $1') : from[0]}. We may have known each other before.`, 'counted');
  }
  if (!fresh.length) return answered(russian ? `Если судить по сообщениям, в ${year} году никого нового. Со всеми, кому я много пишу, переписка началась раньше.` : `Going by my messages, nobody new in ${year}. The people I write with most were there before.`, 'counted');
  const each = fresh.map(({ name, first }) => `${calls(name)} (${russian ? `первое сообщение в ${ru.IN_MONTHS[Number(first.slice(5, 7)) - 1]}` : `first message in ${MONTH_NAMES[Number(first.slice(5, 7)) - 1]}`})`);
  return answered(russian ? `Если судить по сообщениям, в ${year} году: ${ru.inWords(each)}.` : `Going by my messages, new in ${year}: ${joined(each)}.`, 'counted');
}

/** "Who do I talk to when I'm sad?": whom I wrote with on the days I marked low. */
function lowDays(said: string, tools: Tools): Reply | null {
  const { life, russian, calls, fine } = tools;
  if (!(russian ? LOW_WITH_RU : LOW_WITH).test(said)) return null;
  const low = new Set([...(life.months?.values() ?? [])].flatMap(({ moods }) => moods).filter(([day, mood]) => (moodNumber(mood) ?? 3) <= 2 && !careOf(life.mine, day)).map(([day]) => day));
  if (low.size < 5) return null;
  const beside = new Map<string, Set<string>>();
  for (const { day, person } of life.toThem?.() ?? []) if (low.has(day) && fine(person)) beside.set(person, (beside.get(person) ?? new Set()).add(day));
  const top3 = [...beside].sort((a, b) => b[1].size - a[1].size).slice(0, 3);
  if (!top3.length) return null;
  if (russian) return answered(`${upper(ru.inWords(top3.map(([name]) => calls(name))))}. Дней, отмеченных как плохие, ${ru.thousandsRu(low.size)}, и чаще всего в эти дни мои сообщения им: ${top3.map(([, days]) => days.size).join(', ')}.`, 'counted');
  return answered(`${joined(top3.map(([name]) => calls(name)))}. Of the ${count(low.size, 'day')} I marked low, I wrote with ${joined(top3.map(([name, days]) => `${calls(name)} on ${days.size}`))}.`, 'counted');
}

/** The answer to a question about myself, or null when it asks something else or nothing here can tell. `named` is the one person it
 * names, `typed` the question as I typed it. */
/** What the answers about me work with: who may be named, and what I call them. */
export function toolsOf(life: LeadLife, marks: Marks, russian: boolean): Tools {
  const known = new Set(life.people.filter(({ name, group }) => !group && !name.startsWith('an unknown ') && !outOfTouch(marks, name)).map(({ name }) => name));
  const calls = (name: string) => { const short = shortName({ name, group: false }, life.people as Person[]); return russian ? ru.personRu(short) : short; };
  return { life, marks, russian, fine: (name) => known.has(name), calls };
}

export function aboutSelf(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null): Reply | null {
  const said = plainAsked(question);
  const tools = toolsOf(life, marks, ru.isCyrillic(question));
  return share(said, tools, named) ?? saidTo(said, tools) ?? laughs(said, tools) ?? aboutMe(said, question, tools, named) ?? likes(said, tools) ?? proud(said, tools) ?? fears(said, tools) ?? favorite(said, tools) ?? writing(said, tools, named) ?? newPeople(said, tools) ?? lowDays(said, tools);
}
