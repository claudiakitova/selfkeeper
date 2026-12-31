// What no data can answer: something I tell about myself or somebody ("I keep setting the table for two"), and a question of
// blame or worth ("Did I do enough for her?"). When nothing here answers it, Ask says that in one line, and neither "Nothing here
// says so" nor a list of lines that only sound close. A search needs no question mark ("the last book I read"), and stays one.
//
// Phone-only.

import { tells } from './danger.ts';
import { itAsks } from './itasks.ts';
import * as ru from './words.ts';

/** For what I only told, and didn't ask. */
export const TOLD_ME = { en: 'I can write this down.', ru: 'Это можно записать.' };
export const CANT_ANSWER = { en: 'That isn’t something my data can answer.', ru: 'Здесь ответа на это нет.' };

const plain = (text: string) => text.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}'\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();
const any = (list: string[]) => new RegExp(list.join('|'), 'u');

/** What is looked for: photos, books, days. "The day I met Leo" is a search, "The day I lost her won't leave me" is not. */
const THING = "(?:photos?|pictures?|pics?|videos?|messages?|texts?|chats?|conversations?|emails?|letters?|notes?|entries|books?|films?|movies?|shows?|series|songs?|music|albums?|podcasts?|trips?|travels?|flights?|hotels?|places?|cit(?:y|ies)|countr(?:y|ies)|towns?|restaurants?|cafes?|museums?|concerts?|games?|recipes?|people|person|friends?|doctors?|jobs?|addresses|address|tickets?|dates?|birthdays?|gifts?|names?|events?|part(?:y|ies)|classes|courses?|runs?|walks?|hikes?|posts?|calls?|plans?)";
const WHEN_IT_WAS = '(?:days?|times?|years?|months?|weeks?|weekend|night|evening|morning|summer|winter|spring|fall|autumn|christmas)';
const OF_IT = "(?:(?:the|my|our|all|any|every|some|a|an|that|those|these|last|first|best|worst|favou?rite|old|oldest|new|newest|latest|recent|other|only|same|most [a-z]+(?:ed|en|ght|n)|top|[a-z]+'s|\\d+|ski|road|work|family) )*";
/** A word that makes a sentence of it: "Friends I had are gone". */
const SAYS = /(?<!\p{L})(?:is|are|isn't|aren't|feels?|hurts?|makes?|made me|reminds?|gone|haunts?|kills?|breaks?|broke|won't|doesn't|don't|can't|never|without)(?!\p{L})|(?<=^(?:the |my )?doctors? )(?:said|says?|found|told)/u;
const SEARCH = any([
  '^(?:(?:please|so|and|ok|hey|can you|could you) )*(?:show|find|open|search|look (?:up|for)|read (?:me|us|out|to me|aloud)|give me|tell me|remind me|list|play|predict|guess|describe|sum(?:marize| up)|compare|explain|write|pick|choose|surprise|translate|name)(?!\\p{L})',
`^(?:(?:so|and|well) )*(?:i |i'm |im |i'd |id )(?:(?:just|really|only|still|also) )*(?:(?:want|need|like|love|try|trying|wanted|would like) )?(?:to )?(?:see|find|look(?:ing)? (?:for|at|up)|know|read|reread|remember|check|search(?:ing)?(?: for)?|count) (?:(?:when|where|who|which|how many|how often|how long|what)(?!\\p{L})|${OF_IT}(?:\\S+ )?${THING}(?!\\p{L}))`,
  "^(?:i |i've )(?:(?:don't|do not|can't|cannot|can not|never) (?:remember|recall|know)|forgot|forget|wonder|am wondering) (?:when|where|which|how many|how often|what (?:day|year|month|book|film|movie|song)|who (?:(?:i|we) (?!am|are|was|were)|came|was|gave|wrote)|the (?:name|date|year|title|address))",
  '^(?:everything|anything|all|whatever) (?:that )?(?:i|we) (?:wrote|said|know|have|read|noted|saved|posted|made) (?:about|on|with|in|from|to)(?!\\p{L})', `^i (?:need|want) ${OF_IT}(?:\\S+ )?(?:address|photos?|pictures?|number|tickets?|name|dates?|recipe|receipt|passport|code|password|messages?|notes?|documents?)(?!\\p{L})`,
  '^(?:me and \\S+(?: \\S+)?|\\S+(?: \\S+)? and (?:me|i))(?: (?:in|on|at|by|near|from|with) .+)?$',
  "^(?:\\S+ )?(?:wedding|evening|morning|meeting|dinner|lunch|breakfast|swimming|skiing|hiking|sailing|camping|running|cycling|climbing|dancing|cooking|training|painting|building)s? (?:in|at|with|on|by|near|of) (?:the |my )?\\S+(?: \\S+)?$",
]);
const NOUN_FIRST = any([`^${OF_IT}(?:\\S+ )?${THING}(?!\\p{L})`, `^${OF_IT}${WHEN_IT_WAS} (?:when |that )?(?:i|we) (?:first |last )?(?:met|moved|went|saw|visited|started|got|bought|flew|wrote|called|came|had|were|was|took|graduated|joined|spent)(?!\\p{L})`]);

const THING_RU = '(?:фот\\p{L}+|снимк\\p{L}+|видео|сообщени\\p{L}+|переписк\\p{L}+|чат\\p{L}*|пис(?:ьм\\p{L}+|ем)|заметк\\p{L}+|запис\\p{L}+|поездк\\p{L}+|путешестви\\p{L}+|книг\\p{L}*|фильм\\p{L}*|сериал\\p{L}*|пес(?:ен|н\\p{L}+)|музык\\p{L}+|концерт\\p{L}*|мест(?:о|а|у)?|город\\p{L}*|стран\\p{L}*|люди|люде\\p{L}*|друзья|друзей|врач\\p{L}*|отел\\p{L}+|ресторан\\p{L}*|кафе|адрес\\p{L}*|билет\\p{L}*|план\\p{L}*|праздник\\p{L}*|рецепт\\p{L}*|встреч\\p{L}*|свадьб\\p{L}+|подар\\p{L}+|погод\\p{L}+|день рождения|дни рождения)';
const OF_IT_RU = '(?:(?:мо\\p{L}+|наш(?![её]?л)\\p{L}*|все|вс[юе]|та|тот|те|ту|эт\\p{L}+|сам\\p{L}+|последн\\p{L}+|перв\\p{L}+|стар\\p{L}+|нов\\p{L}+|любим\\p{L}+|лучш\\p{L}+|худш\\p{L}+|прошл\\p{L}+) )*';
const SAYS_RU = /(?<!\p{L})(?:больно|тяжело|плачу|реву|не могу|невыносимо|страшно|пуст\p{L}*|убива\p{L}+|ранит|ранят|режет|разбил\p{L}*|напомина\p{L}+|перечитываю|пересматриваю|без него|без нее|без них|нет сил|никому|никто|не нужн\p{L}+)(?!\p{L})|^врачи? (?:сказал|наш|говор)/u;
const SEARCH_RU = any([
  '^(?:(?:а|и|ну|пожалуйста|можешь) )*(?:покажи|найди|открой|прочитай|прочти|почитай|напомни|расскажи|скажи|поищи|посчитай|дай|перечисли|предскажи|угадай|опиши|сравни|объясни|напиши|выбери|удиви|переведи|назови)(?!\\p{L})',
  '^(?:(?:я|мне|просто|очень|бы) )*(?:хочу|хотела бы|хотел бы|хочется|надо|нужно) (?:(?:бы|я|мне) )*(?:увидеть|посмотреть|найти|вспомнить|узнать|почитать|прочитать|знать|посчитать|проверить)(?!\\p{L})',
  '^(?:все|что|все то|то) (?:что )?(?:я |мы )?(?:писал|говорил|зна|чита|отмеча|сохран|записыва)\\p{L}* (?:про|о|об|обо|с|в|за)(?!\\p{L})', '^(?!(?:пью|лью|шью|бью|вью) )\\p{L}{3,}ью (?:про|о|об|с|из|в|на) ',
  '^(?:я )?(?:ищу|пытаюсь (?:найти|вспомнить))(?!\\p{L})',
  '^(?:я )?(?:(?:не|уже не|никак не) (?:помню|могу вспомнить|знаю)|забыла?|интересно) (?:когда|где|как (?:зовут|звали|назыв\\p{L}+)|в каком|какого|сколько|какую (?:книгу|песню)|какой (?:фильм|день)|название|дату|адрес)',
  '^(?:\\S+ и я|я и \\S+|мы с \\S+)(?: (?:в|на|у|под|около) .+)?$',
  '^(?:вечер|ночь|утро|мать|запись|кровать|печать|обед|ужин|завтрак) (?:в|на|с|к|у|из|от) \\S+(?: \\S+)?$',
]);
const NOUN_FIRST_RU = any([`^${OF_IT_RU}(?:(?!(?:на|в|во|с|со|без|после|у|от|к|по|за|из|о|об|про|для|я|мне|не) )\\S+ )?${THING_RU}(?!\\p{L})`, `^\\S+(?: и \\S+)? (?:фото|видео|адрес|телефон|номер|день рождения)$`, `^${OF_IT_RU}(?:день|дни|раз|год|месяц|неделя|лето|зима|весна|осень|вечер|утро|ночь) (?:когда|где|в котор\\p{L}+) (?:я |мы )?(?:\\S+ )?(?:познаком|встрет|переех|был|поех|съезд|начал|купил|завел|получил|увид|прилет|вышл)`]);

/** Somebody the sentence is about, and no "I" in it: "He left without saying goodbye", «Никто не пришёл на похороны». */
const OF_SOMEBODY = /^(?:(?:and|but|now|so|because|today|sometimes|maybe) )*(?:(?:he|she|they|we|it|nobody|no one|everyone|everybody|nothing|everything|life|there|people)(?:'s|'re|'ll|'d)? \S+|(?:(?:the )?doctors?|mom|mum|mama|dad|grandma|grandpa) (?:has|had|is|was|said|says?|found|told|forgot|left|died|never|doesn't|didn't|won't|can't) \S+|my \S+(?: \S+)? (?:is|are|was|were|has|had|left|died|feels|doesn't|does not|won't|can't|never|always|still|just|keeps?|\p{L}+(?:ed|'t)|hates|hurts|cries|drinks|says|said|told|forgot|forgets|went|came|got|took|gave|used to)|(?:the|this|our|his|her|their) (?:\S+ ){1,6}?(?:is|are|was|were|isn't|aren't|feels?|hurts?|won't|doesn't|don't|never|still|keeps?|makes?|reminds?))(?: |$)/u;
const OF_SOMEBODY_RU = /^(?:(?:а|и|но|теперь|сегодня|иногда|может|опять|снова|уже|вчера) )*(?:он|она|они|мы|никто|никого|никому|все|ничего|ничто|жизнь|легче|лучше|врачи?|жду|живу|сплю|(?:мама|папа|мать|отец|сын|дочь|дочка|муж|жена|брат|сестра|бабушка|дедушка|друг|подруга|друзья|родители|дети|парень|бывший) (?:\S+ ){0,2}?(?:не|\p{L}{2,}(?:ла|л|ли|лась|лся|лись|ет|ит|ут|ют|ят|ется|ится))|пью|ем|вру|иду|бегу|дома|дом|внутри|кругом|вокруг|надо было|говорят|зря|некому|незачем|целыми днями|каждый день|каждую ночь|каждый вечер|по ночам|по вечерам|иногда|опять|снова|до сих пор) \S+|(?<!\p{L})(?:мной|мною|себя|себе|собой|нас|нам|нами|мы|теперь|больше н\p{L}+|до сих пор|все еще|так и не|по прежнему)(?!\p{L})/u;

/** A question typed with no question mark. */
const QUESTION = /^(?:(?:and|so|but|hey|ok|а|и|но|ну) )*(?:who|whom|whose|what|when|where|why|how|which|did|do|does|is|are|am|was|were|have|has|had|can|could|will|would|should|may|кто|кого|кому|с кем|о чем|что|чего|когда|где|куда|откуда|почему|зачем|сколько|как|как(?:ой|ая|ое|ие|ую|ого)|чей|чья|чье|чьи|есть ли|\p{L}+ ли)(?!\p{L}|')|(?<!\p{L})(?:сколько(?!\p{L})|(?:когда|где|куда|кто|почему|какой|какая)$)/u;
/** The same with a day said first: "Saturday what did I do", «в субботу что было», «вчера у меня было что нибудь». "Today someone left" and
 * «сегодня что то грустно» tell. */
const DAY_THEN_QUESTION = any([
  "^(?:(?:and|so|but|ok) )*(?:(?:on|last|this|this past) )*(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day|yesterday|today|last night|last week(?:end)?|this week(?:end)?)(?: (?:morning|afternoon|evening|night))? (?:what|who|whom|where|how (?:many|much|long))(?:'s|s)? (?:did|do|was|were|am|is|are|have|happened|i|we)(?!\\p{L}|')",
  '^(?:(?:а|и|ну) )*(?:(?:(?:во?|на) )?(?:(?:прошл|эт)\\p{L}{1,3} )?(?:воскресень[ея]|понедельник|вторник|сред[уа]|четверг|пятниц[уа]|суббот[уа]|выходны[ех]|неделе)|вчера|позавчера|сегодня)(?: (?:утром|днем|вечером|ночью))? (?:у меня )?(?:(?:что|кто|где|куда|кому|с кем|чем|сколько)(?: (?:я|мы|у меня|со мной))? (?:был[аои]?|есть|дела\\p{L}+|писал[аи]?|ходил[аи]?|ездил[аи]?|происходило|случилось|произошло|прошл[аои]|прошел|шагов)(?!\\p{L})|был[ои] (?:что|какие))(?!\\p{L})',
]);
const TIME = "(?:19|20)\\d\\d|(?:january|february|march|april|june|july|august|september|october|november|december)(?!\\p{L})|(?:in|of|since|last|this) may(?!\\p{L})|(?:январ|феврал|апрел|июн|июл|август|сентябр|октябр|ноябр|декабр)\\p{L}*|март(?:а|е|у)?(?!\\p{L})|(?<=(?:в|с|до|к|этого|прошлого) )ма(?:е|я)(?!\\p{L})";
const ASKED = '(?:year|month|day|week|date|time|age|city|town|country|place|job|name|number|order|season)s?';
/** Words that ask, though no question mark says so and the sentence begins like a told one: a question word after its preposition
 * ("since when do I know Leo", «в каких городах я была», «работаю в Lumen с какого года»), a sentence left open for its answer ("we
 * moved in together when", "my cat is called"), or a month or a year, which only my data has. */
const ASKS = any([
  // "I was in Portugal twice, which year was the second one", "turning points in my life"
  `(?<!\\p{L})(?:which|what) ${ASKED} (?:was|were|is|did|have)(?!\\p{L})`, '^(?!(?:i|we|he|she|it|they|there|this|that|everything|nothing)(?!\\p{L}))(?:\\p{L}+ )?\\p{L}+s (?:in|of) my life$',
  '^(?:in|on|at|since|from|until|till|by|for|to|with|about|of|during|after|before) (?:what|which|when|whom|who|where|how (?:many|much|long))(?!\\p{L})', `(?<!\\p{L})(?:in|on|at|since|from|until|till|by|during) (?:what|which) ${ASKED}(?!\\p{L})`,
  '(?<!\\p{L})(?:when|since|since when|called|named|which year|what year)$', "(?:name|birthday|favou?rite \\S+|number|address|job|age)(?:'s)? (?:is|was)(?: on| in| at)?$", '^(?:\\S+ and )?(?:i|we)(?: \\S+){1,3} (?:in|on|at|from)$',
  '^(?:the |my |all )*(?:stories|things|words|jokes|songs|recipes|names|people|friends) (?:that )?(?:i|we) (?:tell|told|learn(?:ed|t)|like|love|do|did|wrote|made|cook|sing|use|know|see|saw|met)(?: (?:most|often|the most|a lot))?$',
  // what my data holds, said in a few words: "I searched for cello", "I was in Krakow twice"
  '^i (?:searched for|googled|listened to|watched|read|drove to|flew to|went to|visited|travell?ed to|was in|have been (?:in|to)|ve been (?:in|to)) (?!(?:love|pain|shock|tears|trouble|hospital|bed|therapy|rehab|court|jail|prison|him|her|them)(?!\\p{L}))\\S+(?: \\S+)?(?: (?:once|twice|again))?$',
  `(?<!\\p{L})(?:${TIME})`,
]);
const ASKS_RU = any([
  '^(?:кем|чем|насколько|скольк\\p{L}*|котор\\p{L}+|(?:про|на|за|через) что)(?!\\p{L})',
  '(?<!(?:^|\\s)(?:не|ни) )(?<!\\p{L})(?:в|во|на|с|со|из|от|до|к|по|о|об|за|у|для|про|при|через|под) (?:как(?:ой|ом|ого|ому|их|им|ими|ие|ую|ая)(?! (?:то|нибудь|либо)(?!\\p{L}))|скольк\\p{L}+|кем|чем|ком|кого|чего|когда)(?!\\p{L}| (?:то|нибудь|либо)(?!\\p{L}))',
  '(?<!\\p{L})(?:когда|зовут|называется|с какого|сколько)$', '^\\S+(?: \\S+)? (?:что|когда|где|куда|сколько|как часто)(?: (?:я|мы|раз))* \\p{L}+(?:л|ла|ли|лся|лась|лись)(?: \\S+)?$', '^давно (?:ли )?(?:я|мы) ', '^(?:месяц\\p{L}*|год\\p{L}*|дн\\p{L}+) (?:когда|в котор\\p{L}+) (?:я|мы) (?:больше|чаще|реже|меньше)', '(?<!\\p{L})(?:больше|чаще|меньше|реже) .*(?<!\\p{L})или(?!\\p{L})', '^мы с \\S+(?: \\S+)?$', '^(?:\\S+ и )?(?:я|мы)(?: \\S+){1,3} (?:в|на|с|из)$', '^(?:мои |все )*(?:истории|вещи|слова|шутки|песни|рецепты|люди|друзья) котор\\p{L}+ (?:я|мы) \\p{L}+(?: чаще всего| часто)?$',
  `(?<!\\p{L})(?:${TIME})`,
]);
const OF_A_TIME = new RegExp(`(?<!\\p{L})(?:${TIME})`, 'u');
/** "Not a soul to talk to" and "I don't know with whom" ask nothing. */
const ASKS_NOTHING = /(?<!\p{L})(?:не знаю|не понимаю|все равно|неважно|don't know|dont know|no idea)(?!\p{L})/u;
const asksForSomething = (said: string, russian: boolean): boolean => (russian ? ASKS_RU : ASKS).test(said) && !ASKS_NOTHING.test(said);

/** A question about what was, somewhere in the sentence: "last year what did I do", "I miss Lisbon when was I last there", «кода я была в
 * Кракове». "My mom died what do I do" and "I don't know what I did" ask for no such thing. */
const ASKS_INSIDE = /(?<!\p{L})(?:(?:what|when|where|who|whom|which|how (?:many|much|long|often))(?:'s)? (?:(?:did|was|were|had) (?:i|we|my|our|it|the|that)|(?:have|am) i|(?:do|does|is|are) (?:my|our|the))(?!\p{L})|(?:last|first) (?:thing|time|place|book|show|movie|song|person|day|trip|one) (?:that )?(?:i|we)(?!\p{L}))/u;
const ASKS_INSIDE_RU = /(?<!\p{L})(?<!(?:день|дня|дни|ночь|время|год|момент|лето|зима|тогда|тем|минута|минуты) )(?:(?:когда|кода|када|кагда|где|куда|откуда|сколько|скока|с кем|чему|о чем|кому|как часто|во сколько|как долго)(?!\p{L} (?:нибудь|то|либо)) (?:\p{L}+ ){0,3}(?:я|мы|у меня|у нас|мой|моя|мои|мне)(?!\p{L})|(?:я|мы|мне|у меня) (?:\p{L}+ ){0,2}(?:когда|где|куда|сколько)$)/u;
/** A sentence about me or somebody, and no search. */
export function isTold(question: string, russian: boolean): boolean {
  const said = plain(question);
  if (/\?\s*$/u.test(question) || said.split(' ').length < 3 || QUESTION.test(said) || DAY_THEN_QUESTION.test(said) || asksForSomething(said, russian) || ((russian ? ASKS_INSIDE_RU : ASKS_INSIDE).test(said) && !ASKS_NOTHING.test(said))) return false;
  if (russian ? SEARCH_RU.test(said) || (NOUN_FIRST_RU.test(said) && !SAYS_RU.test(said)) : SEARCH.test(said) || (NOUN_FIRST.test(said) && !SAYS.test(said))) return false;
  return (tells(question) || (russian ? OF_SOMEBODY_RU : OF_SOMEBODY).test(said)) && !itAsks(question);
}

/** Blame, worth, being forgiven, whether it gets better: asked of somebody, and never of data. */
const OF_WORTH = any([
  "^(?:(?:and|but|so) )*(?:did|have|had|do) i (?:(?:ever|really|even|truly) )*(?:do|done|give|given|love|loved|try|tried|care|cared|say|said|help|helped|show|showed|listen|listened|visit|call|be|been|tell|told|appreciate)(?: \\S+){0,7} (?:enough|all i could|everything i could|my best)(?!\\p{L})",
  "^(?:(?:and|but|so) )*(?:was|am|were|have) i (?:(?:being|been|ever|really|even|just|always|too|such|so|a|an|the) )*(?:good|bad|terrible|awful|horrible|decent|worthy|enough|selfish|cruel|cold|harsh|hard on|strict|wrong|right to|to blame|unfair|unkind|kind|problem|failure|burden|disappointment|mean|stupid|weak|at fault|responsible|guilty|loved|lovable|there for)(?!\\p{L})",
  "^why (?:can't|couldn't|didn't|wasn't|don't|aren't) i(?!\\p{L})", "^why (?:am|was|did|do) i (?:not |(?:(?:ever|just|always|even|never) )*(?:enough|so|such|like this|this way|deserve|hurt|push|ruin|fail|let)(?!\\p{L}))", "^why (?:didn't|couldn't|wasn't|did|do|don't|doesn't|does|won't) (?:he|she|they|my \\S+) (?:not )?(?:(?:ever|just|always|even|never) )*(?:stay|leave|love|want|care|tell|say|notice|listen|have to|deserve|hate|enough)(?!\\p{L})",
  "^(?:was|is) (?:(?:it|this|that|all|really|just|this all) )+(?:(?:my|our) (?:fault|doing)|because of me|on me)(?!\\p{L})",
  "^(?:did|have) i (?:(?:really|just|ever) )*(?:cause (?:it|this|that)|deserve|fail$|fail as|(?:ruin|fail|let|hurt|disappoint|push|waste|abandon|betray|break|wrong|neglect)(?:ed|d|en)? (?:him|her|them|us|everyone|everybody|everything|it all|my (?:son|daughter|kids|child|children|mom|mum|mother|dad|father|parents|husband|wife|family|friends?|brother|sister|life|marriage)|(?!it$)\\p{L}+$))(?!\\p{L})",
  "^(?:do|does|did) (?:i|he|she|they|we) (?:(?:really|even) )*deserve(?!\\p{L})",
  "^(?:could|should|would) (?:i|we) (?:(?:not|ever|really) )*have (?:done|saved|stopped|helped|prevented|changed|known|stayed|noticed|been (?:there|kinder|nicer|better|more|with|a)|said|called|gone|told|left|tried)(?!\\p{L})",
  "^(?:will|would|could|can|does|did|do|has|is|was|were|are) (?:he|she|they|god|anyone|somebody|someone|you|people|mom|mum|dad|my \\S+|\\p{L}+) (?:(?:ever|really|still|even|be|been|have|always|at all) )*(?:forgive|forgiven|hate|hates|blame|resent|respect|proud of|ashamed of|disappointed|mad at|angry with|understand) (?:(?:in|with|at) )?(?:me|us)(?!\\p{L})",
  "^(?:did|does) (?:he|she|they|mom|mum|dad|my \\S+|\\p{L}+) (?:(?:ever|really) )*know (?:that |how much )?i (?:love|loved|cared|was sorry|am sorry)(?!\\p{L})",
  "^what(?: (?:is|was)|'?s) wrong with me(?!\\p{L})", "^what did i do (?:wrong|to deserve)(?!\\p{L})", '^why me$',
  "^(?:will|does|when will|when does) (?:it|this|things|life|the pain) (?:(?:ever|all|really) )*(?:get|be|stop|end|pass|go away) ?(?:better|easier|ok|okay|alright|all right|hurting)?(?: again| for me)?$",
  "^(?:will|can) i (?:(?:ever|really) )+(?:be (?:happy|ok|okay|loved|myself|forgiven|enough)|feel|get over|heal|recover|love again|find (?:someone|love|peace)|stop)(?!\\p{L})",
  "^is (?:there|life|it) (?:(?:any|still|even|a|all) )*(?:point|meaning|hope|worth it|too late)(?!\\p{L})",
  "^how (?:do|can|could|will) (?:i|you) (?:(?:ever|even|just) )*(?:forgive|live with|live without|go on|cope|get over|let go|move on|stop (?:missing|loving|crying|blaming|hurting))(?!\\p{L})",
  "^(?:what|how) (?:would|could) (?:he|she|they|mom|mum|dad|my \\S+) (?:say|think|feel) (?:about|of) me(?: now)?$",
]);
const OF_WORTH_RU = any([
  '(?<!\\p{L})(?:достаточно|все что могла?|все что было в моих силах|все возможное)(?!\\p{L})(?= .*(?:я|мне) | (?:ли )?(?:я|сделал|дала|дал|любил|старал|помог)|$)',
  '^(?:(?:а|и|но|разве) )*(?:я|была? ли я) (?:(?:и правда|правда|действительно|всегда|была?|была бы|такая|такой|слишком|очень|просто|недостаточно) )*(?:плох|хорош|ужасн|достойн|недостойн|виноват|неправ|жесток|эгоист|строг|холодн|груб|слаб|глуп|нормальн|обуз|неудачни|никчемн|лишн|злая|злой)\\p{L}*',
  '^(?:(?:а|и|но) )*(?:это|все это|разве это|неужели это) (?:(?:я|была?|было|все|ведь|правда|только) )*(?:моя вина|из за меня|по моей вине|я виноват\\p{L}*)', '^виноват\\p{L}* ли я(?!\\p{L})', '^в чем (?:я|моя) (?:виноват\\p{L}*|вина)(?!\\p{L})',
  '^(?:(?:а|и|разве|неужели) )*(?:я (?:бы )?(?:могла?|смогла?|должна была|должен был)|могла? (?:ли |бы )*я|надо было(?: ли)?(?: мне)?|стоило ли(?: мне)?) (?:(?:ли|бы|его|ее|их|ему|ей|им|как то|тогда|это|все|что то|мне) )*(?:спасти|помочь|остановить|изменить|сделать|предотвратить|успеть|заметить|остаться|уйти|понять|знать|сказать|поступить|быть)(?!\\p{L})',
  '(?<!\\p{L})(?:прост(?:ит|ил|ила|или|ят)|ненавид(?:ит|ел|ела|ят)|вин(?:ит|ил|ила|ят)|осуждает|презирает|горд(?:ится|ился|илась|ились|ятся)|стыд(?:ится|ился|илась)|разочаров\\p{L}+|зл(?:ится|ился|илась))(?!\\p{L})(?=.* (?:меня|мной|мною|мне)(?!\\p{L}))|(?<!\\p{L})(?:меня|мной|мною|мне)(?!\\p{L})(?=.* (?:прост(?:ит|ил|ила|или|ят)|ненавид(?:ит|ел|ела|ят)|вин(?:ит|ил|ила|ят)|осуждает|презирает|горд(?:ится|ился|илась|ились|ятся)|стыд(?:ится|ился|илась)|разочаров\\p{L}+|зл(?:ится|ился|илась))(?!\\p{L}))',
  '^(?:прост(?:ит|ят|ил|ила)|горд(?:ится|илась|ился)|знал[аи]?|понимал[аи]?) ли (?:он|она|они|мама|папа|\\p{L}+) (?:меня|мной|как (?:сильно )?я|что я (?:ее|его|их) люб)', '^(?:он|она|они|мама|папа) (?:знал[аи]?|понимал[аи]?) (?:как (?:сильно )?я|что я) (?:(?:ее|его|их) )?люб\\p{L}+',
  '^что (?:со мной не так|я (?:сделала?|делаю) не так)(?!\\p{L})', '^(?:за что|почему) (?:мне (?:это|все это|так)|это (?:со мной|случилось|произошло)|именно я|я (?:такая|такой|всегда|никому|опять|недостаточно|не смогла?|не заметила?|не остановила?|не спасла?|не успела?|не сказала?))(?!\\p{L})',
  '^почему (?:же )?я (?:(?:ему|ей|им|его|ее|их|тогда|раньше|сразу|ничего|даже|так|вовремя) )*не ', '^(?:мне )?надо (?:ли )?было(?!\\p{L})', '^(?:(?:уже|еще|не|слишком|мне|разве) )*поздно(?!\\p{L})', '(?<!\\p{L})заслужил[аи]?(?!\\p{L})', '^(?:(?:а|и) )*(?:я|неужели я) (?:(?:все|его|ее|их|всех) )*(?:испортила?|разрушила?|подвела?|предала?|бросила?|обидела?|упустила?)(?!\\p{L})',
  '^(?:(?:а|и|когда|мне|нам|это|когда нибудь|ли) )*(?:станет|будет|полегчает|пройдет|закончится|кончится|отпустит)(?: (?:ли|мне|когда нибудь|это|все|хоть))* ?(?:легче|лучше|хорошо|боль|больно)?(?: когда нибудь)?$',
  '^(?:буду|смогу) ли я (?:(?:когда нибудь|снова|еще|опять) )*(?:счастлив|люб|нужн|прост|забы|пережи|жить|радова)\\p{L}*', '^(?:есть ли|какой|в чем) (?:(?:еще|тогда|вообще) )*(?:смысл|надежда)(?!\\p{L})',
  '^как (?:(?:мне|же|теперь|дальше|вообще|с этим|без него|без нее|жить) )*(?:жить|простить себя|пережить|смириться|отпустить|справиться|забыть (?:его|ее|их)|перестать (?:плакать|скучать|винить|любить))(?!\\p{L})',
]);

/** "I lost my keys", "i want pizza", «хочу в Лиссабон»: told, answered by nothing, and no hard day either. Only what is plainly an everyday
 * thing is listed: anything else I tell keeps the people I could write to and the way to help. */
const EVERYDAY_THING =
  'keys?|car keys|wallet|phone|charger|laptop|passwords?|pin|umbrella|glasses|sunglasses|bag|tickets?|passport|receipts?|headphones|earbuds|airpods|gloves|hat|scarf|socks|photos|pictures|files|notes|shoes|sneakers|boots|coat|jacket|dress|jeans|bike|car|computer|sofa|couch|desk|lamp|plants?|groceries|milk|eggs|bread|cheese|fruit|pizza|coffee|tea|sushi|pasta|burgers?|ice cream|chocolate|cakes?|cookies|soup|salad|sandwich|fries|tacos|ramen|snacks?|lunch|dinner|breakfast|haircut|manicure|vacation|holiday|cats|dogs|animals|music|books|movies|films|summer|winter|spring|autumn|fall|rain|snow|the sea|the beach|the mountains|hiking|swimming|cooking|baking|reading|running|dancing|painting|football|tennis|chess|yoga';
const EVERYDAY_PLACE = 'the beach|the sea|the mountains|the movies|the cinema|the gym|the park|the pool|the zoo|the store|the shop|the market|a museum|the museum|a concert|the concert|the library';
const EVERYDAY = any([
  `^(?:(?:and|so|ok|hey|oh|ugh|today) )*(?:i|i've|i'm) (?:(?:really|just|also|still|always|already) )*(?:want|need|like|love|hate|lost|forgot|found|bought|got|ordered|ate|had|can't find|cannot find|left|broke) (?:(?:my|a|an|the|some|more|new|old|another|good|nice|big|small|home) )*(?:${EVERYDAY_THING})(?: (?:again|today|tonight|now|at home|please|so much|a lot))*$`,
  `^i (?:(?:really|just|also|still) )*(?:want|need|have|would like|'d like) to go to (?:${EVERYDAY_PLACE})(?: (?:today|tonight|tomorrow|this weekend|soon|again))*$`,
]);
const EVERYDAY_RU = any([
  '^(?:(?:а|и|ну|ой|блин|опять|снова|сегодня) )*(?:(?:я|мне|у меня|очень|так|просто|тоже|уже|опять|всегда) )*(?:хочу|хочется|нуж(?:ен|на|но|ны)|надо|люблю|обожаю|нрав(?:ится|ятся)|потерял[а-я]*|забыл[а-я]*|нашл?[аё]?л?|купил[а-я]*|заказал[а-я]*|не могу найти|съел[а-я]*) (?:(?:я|мне|мо[йеяюи]|свои|свой|свою|нов\\p{L}{2}|стар\\p{L}{2}|вкусн\\p{L}{2}|дома) )*(?:ключи|кошел[её]к|телефон|зарядк[ау]|ноутбук|парол[ьи]|зонт|зонтик|очки|сумк[ау]|билеты?|паспорт|карт[ау]|чеки?|наушники|перчатки|шапк[ау]|шарф|носки|фото|фотографии|туфли|кроссовки|сапоги|пальто|куртк[ау]|платье|джинсы|велосипед|машин[ау]|диван|ламп[ау]|цветы|продукты|молоко|яйца|хлеб|сыр|фрукты|пицц[ау]|кофе|чай|суши|паст[ау]|бургер|мороженое|мороженого|шоколад|шоколадку|шоколада|торт|суп|салат|стрижк[ау]|маникюр|отпуск|кот(?:ов|ики)|кош(?:ек|ки)|собак[аи]?|животных|музык[ау]|книги|кино|фильмы|лето|зим[ау]|весн[ау]|осень|дождь|снег|море|на море|в горы|в кино|в музей|на концерт|в бассейн|в отпуск)(?: (?:сегодня|завтра|опять|снова|уже|очень|сильно))*$',
]);
/** "Help me answer a message", «помоги ответить Ане», "I have a brother", «меня зовут Саша»: something to do, or a plain fact. What may be a
 * goodbye, an illness or a danger isn't one of these. */
const MAY_BE_HARD = /(?<!\p{L})(?:goodbye|farewell|last|suicid\p{L}*|di(?:e|es|ed|ing)|dead|death|kill\p{L}*|gone|funeral|will|eulogy|obituary|sick|ill|dying|hospital|cancer|police|lawyer|court|pain|hurt\p{L}*|abus\p{L}*|left|lost|never|anymore|прощальн\p{L}*|прощани\p{L}*|предсмертн\p{L}*|последн\p{L}*|суицид\p{L}*|смерт\p{L}*|умер\p{L}*|умир\p{L}*|похорон\p{L}*|завещани\p{L}*|некролог\p{L}*|бол(?:ен|ьн|е|и)\p{L}*|рак\p{L}{0,2}|полици\p{L}*|суд\p{L}{0,2}|боль\p{L}*|бьет|бил|ушел|ушла|погиб\p{L}*|убить|убива\p{L}*)(?!\p{L})/u;
const DOING = 'answer|reply(?: to)?|respond(?: to)?|write(?: to)?|draft|text|email|call|remember|recall|find|choose|pick|plan|pack for|translate|spell|cook|name|sort|count|learn';
const DONE_TO = '(?:a|an|the|my|our|this|that|some|his|her|their|old|new|short|nice) ';
const A_THING = 'messages?|texts?|emails?|letters?|notes?|reply|postcards?|cards?|names?|words?|titles?|songs?|films?|movies?|books?|photos?|pictures?|recipes?|gifts?|presents?|trips?|vacation|holiday|party|dinner|lunch|weekend|day|week|list|address|number|password|birthday|dates?|places?|dress|outfit|cv|resume|cover letter|speech|toast|homework|essay|post|caption|flight|hotel|ticket';
const DOING_RU = 'ответить|написать|составить|вспомнить|найти|выбрать|придумать|перевести|спланировать|собрать|приготовить|посчитать|подобрать|позвонить|поздравить|разобрать|выучить';
const A_THING_RU = 'сообщени\\p{L}+|письм\\p{L}+|ответ\\p{L}*|открытк\\p{L}+|записк\\p{L}+|им(?:я|ена)|слов\\p{L}*|названи\\p{L}+|песн\\p{L}+|фильм\\p{L}*|книг\\p{L}*|фот\\p{L}+|рецепт\\p{L}*|подар\\p{L}+|поездк\\p{L}+|отпуск\\p{L}*|праздник\\p{L}*|ужин\\p{L}*|обед\\p{L}*|выходные|список|списк\\p{L}+|адрес\\p{L}*|номер\\p{L}*|пароль|дат[уы]|мест\\p{L}+|плать\\p{L}+|чемодан|резюме|речь|тост|домашк\\p{L}+|пост|билет\\p{L}*|день рождения|поздравлени\\p{L}+';
const RELATIVES = 'brothers?|sisters?|sons?|daughters?|cousins?|nephews?|nieces?|aunts?|uncles?|husband|wife|boyfriend|girlfriend|cats?|dogs?|kids|children|car|garden|bike';
const RELATIVES_RU = 'брат\\p{L}*|сестр\\p{L}+|с[её]стры|сестер|сын\\p{L}*|доч\\p{L}+|племянни\\p{L}+|т[её]т\\p{L}+|дяд\\p{L}+|муж|жена|парень|девушка|кот|кошка|собак\\p{L}+|дет(?:и|ей)|машин\\p{L}+|сад|дача';
const MANY = '(?:(?:a|an|one|two|three|four|five|\\d|little|big|older|younger|elder|twin|new) )*';
const MANY_RU = '(?:(?:один|одна|два|две|три|четыре|двое|трое|\\d|старш\\p{L}+|младш\\p{L}+|двоюродн\\p{L}+|родн\\p{L}+|новая|новый) )*';
const PLAIN = any([
  `^(?:(?:please|can you|could you|ok|hey|so) )*help me (?:to )?(?:${DOING}) (?:${DONE_TO})*(?:${A_THING})(?: (?:to|for|from|about|of) (?:my |the |a )?\\S+(?: \\S+)?)?$`,
  '^(?:(?:please|can you|could you|ok|hey|so) )*help me (?:to )?(?:answer|reply to|respond to|write to|text|email|call|name|congratulate) (?:my )?\\p{L}+$',
  '^(?:hi |hello |hey )?(?:my name is|call me) \\p{L}+(?: \\p{L}+)?$', `^i(?: have|'ve got| have got) ${MANY}(?:${RELATIVES})(?: and ${MANY}(?:${RELATIVES}))?$`,
]);
const PLAIN_RU = any([
  `^(?:(?:пожалуйста|а|и|ну) )*помоги(?:те)? (?:мне )?(?:${DOING_RU}) (?:(?:на|мо\\p{L}+|наш(?![её]?л)\\p{L}*|это|этот|эту|новое|новый|его|ее|их|как[а-я]+ то|хорош\\p{L}+|коротк\\p{L}+) )*(?:${A_THING_RU})(?: (?:(?:для|к|от|на|про|о|об|в) )?(?:мо\\p{L}+ )?\\p{L}+)?$`,
  '^(?:(?:пожалуйста|а|и|ну) )*помоги(?:те)? (?:мне )?(?:ответить|написать|позвонить|поздравить) (?:мо\\p{L}+ )?\\p{L}+$',
  '^(?:привет )?(?:меня зовут|мое имя|зови меня) \\p{L}+(?: \\p{L}+)?$', `^у меня(?: есть)? ${MANY_RU}(?:${RELATIVES_RU})(?: и ${MANY_RU}(?:${RELATIVES_RU}))?$`,
]);
const TO_ANSWER = /^(?:(?:please|can you|could you|ok|hey|so) )*(?:help me (?:to )?(?:answer|reply|respond|draft (?:a |my )?reply|write (?:a |my )?(?:reply|answer))|draft (?:a |my )?reply)(?: to)?(?: (?:a|an|the|this|that|my|his|her|their))?(?: (message|text|email|it|\p{L}+))?$/u;
const TO_ANSWER_RU = /^(?:(?:пожалуйста|а|и|ну) )*помоги(?:те)? (?:мне )?(?:ответить|написать ответ)(?: на)?(?: (?:это|одно|его|ее|мо[её]))?(?: (сообщение|письмо|смс|\p{L}+))?$/u;
/** "Help me answer a message", «помоги ответить Ане»: what the button of that name on Ask does, and whom it is for when the words name one of
 * `people`. Null for anything else. */
export function toAnswerSomeone(question: string, people: string[]): { person: string | null } | null {
  const said = plain(question);
  const russian = ru.isCyrillic(question);
  const found = (russian ? TO_ANSWER_RU : TO_ANSWER).exec(said);
  if (!found || MAY_BE_HARD.test(said)) return null;
  const word = found[1];
  if (!word || /^(?:message|text|email|it|сообщение|письмо|смс)$/u.test(word)) return { person: null };
  const them = people.filter((name) => { const first = plain(name).split(' ')[0]; return first === word || (russian && ru.isCyrillic(name) && ru.stemRu(first) === ru.stemRu(word)); });
  return { person: them.length === 1 ? them[0] : null };
}

/** "Sam hit me up on Instagram", "Leo beat me at chess", "my dog bit me", «папа обыграл меня в карты»: words that sound like harm and are a
 * message, a game or a pet. Whether someone is hurt is asked before this (danger.ts), so "Sam hit me" never gets here. */
const PET = "(?:my|our|the|leo's|a|his|her|their) (?:\\p{L}+ )?(?:dog|puppy|cat|kitten|parrot|rabbit|hamster|horse|goat|goose|bee|wasp|mosquito)";
const WHOEVER = "(?:he|she|they|\\p{L}+(?: \\p{L}+)?|(?:my|our) \\p{L}+(?: \\p{L}+)?)";
const IN_GAME = '(?:chess|cards|checkers|poker|uno|scrabble|monopoly|darts|pool|golf|tennis|ping pong|table tennis|badminton|backgammon|bowling|soccer|football|basketball|volleyball|video games?|mario kart|a (?:game|race|quiz|match|run)|the (?:game|race|quiz|match|final|run)|trivia|wordle|swimming|running|arm wrestling|everything|every game)';
const HARMLESS = any([
  `^${WHOEVER} (?:(?:just|always|finally|again|once) )*(?:hit|hits) me (?:up|back)(?: (?:on|about|for|with|again|today|yesterday|last night|out of the blue) ?.*)?$`,
  `^${WHOEVER} (?:(?:just|always|finally|again|once|almost|nearly) )*(?:beat|beats|crushed|destroyed|kicked my (?:ass|butt)) (?:me |us )?(?:(?:at|in) ${IN_GAME}|(?:back )?home|here|there|to (?:it|the (?:punch|door|top|finish|finish line|shop|store|shower|bathroom|car|bus|train|station|table|office|kitchen|elevator)|work|school|bed))(?: (?:again|today|yesterday|last night|twice|tonight|this time|by \\p{L}+(?: \\p{L}+)?))*$`,
  `^${PET} (?:(?:just|always|again|accidentally|sometimes) )*(?:hit|hits|bit|bites|scratched|scratches|kicked|stung|attacked|attacks) me(?: .*)?$`,
]);
const HARMLESS_RU = any([
  '^\\p{L}+(?: \\p{L}+)? (?:(?:опять|снова|вчера|сегодня|всегда) )*(?:обыграл[аи]?|обыгрывает|обогнал[аи]?|сделал[аи]?|разгромил[аи]?|победил[аи]?) (?:меня|нас)(?: в [\\p{L} ]+)?(?: (?:опять|снова|вчера|сегодня))*$',
  '^(?:(?:моя|мой|наша|наш|чужая|соседская) )?(?:собака|пес|щенок|кот|кошка|котенок|попугай|лошадь|гусь|пчела|оса|комар|хомяк|кролик) (?:(?:опять|снова|вчера|сегодня|случайно) )*(?:меня )?(?:укусил[аи]?|поцарапал[аи]?|ударил[аи]?|клюнул[аи]?|ужалил[аи]?|лягнул[аи]?|куснул[аи]?)(?: меня)?(?: [\\p{L} ]+)?$',
]);

/** Told, and plainly an everyday thing; `place`: whether some words are only a town or a country. */
export function everydayTold(question: string, place: (words: string) => boolean): boolean {
  const said = plain(question);
  if ((ru.isCyrillic(question) ? EVERYDAY_RU : EVERYDAY).test(said)) return true;
  if ((ru.isCyrillic(question) ? HARMLESS_RU : HARMLESS).test(said)) return true;
  if ((ru.isCyrillic(question) ? PLAIN_RU : PLAIN).test(said) && !MAY_BE_HARD.test(said)) return true;
  const to = /^i (?:(?:really|just|also|still) )*(?:want|would like|need|have) to (?:go to|visit|see|move to|fly to) (\p{L}+(?: \p{L}+)?)$/u.exec(said) ?? /^(?:(?:я|мне|очень|так) )*(?:хочу|хочется) (?:(?:поехать|съездить|слетать|полететь) )?(?:в|на) (\p{L}+(?: \p{L}+)?)$/u.exec(said);
  return !!to && place(to[1]);
}

/** "Nothing here says so", that it hasn't happened yet, or who "she" is. "Dad's messages aren't here yet" says more, and stays. */
const SAYS_LITTLE = /^(?:Nothing here says so|Здесь об этом ничего не сказано|That hasn’t happened yet|Этого ещё не было|That one is mine to decide|Это могу решить только я|Nothing here says who “|I haven’t said who my|Здесь не видно, кто|Здесь не сказано, кто)/u;

/** What isn't here and could be: "Dad's messages aren't here yet", «Моих звонков здесь нет». */
const SAYS_WHAT_IS_MISSING = /^(?:[^.]*(?:messages|calls) aren’t here|[^.]*(?:[Сс]ообщени\p{L}*|звонков)[^.]* нет|There may be two people called|Здесь может быть два)/u;

/** Whether nothing of mine could answer it: a sentence that tells and asks nothing, or a question of blame or worth that got `why`. */
export function beyondData(question: string, why: string | null): boolean {
  const russian = ru.isCyrillic(question);
  return (isTold(question, russian) && !(why !== null && SAYS_WHAT_IS_MISSING.test(why))) || (why !== null && SAYS_LITTLE.test(why) && (russian ? OF_WORTH_RU : OF_WORTH).test(plain(question)) && !OF_A_TIME.test(plain(question)));
}
