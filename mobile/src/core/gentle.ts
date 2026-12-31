// Words that keep a line out of what comes up by itself: a line with one of them isn't something good, and isn't what
// matters to me, whatever else it says ("I want to disappear", "Love you, I'm so sorry about the funeral"). Leaving out
// a line too many costs nothing; showing one of these on a bad day can hurt. In English and Russian, matched from the
// start of a word. This list doesn't recognize someone who needs help: Ask does that by its own rules (danger.ts). Those are
// too slow for every line of a life, so where a line is about to come up by itself it is read by them too, at the very end.

import { danger } from './danger.ts';

const L = '\\p{L}';
/** A wish not to live, also one from long ago: "I did not want to live", "I didn't want to be here anymore", «не хотела жить». */
const WISH = [
  "(?:did not|didn't|didnt|do not|don't|dont|not|never|no longer) want(?:ed|ing)? to (?:live|be here|be alive|be around|wake up|exist|go on)", "wish(?:ed|ing)? (?:that )?i (?:was|were|had|wasn't|weren't|hadn't|could)(?: never| not| just)*(?: been| be)? (?:born|here|alive|gone|asleep forever)",
  'never (?:been |be )?born', 'better off without me', 'end(?:ed|ing)? (?:it all|my life|everything)', 'it all to (?:end|stop)', '(?:take|took|taking|taken) my (?:own )?life', '(?:cut|cutting|harm(?:ed|ing)?|burn(?:ed|t|ing)?) myself', 'self[- ]?harm', 'no (?:reason|point) (?:to|in) (?:live|living|go on|going on)', 'worth living', 'tired of (?:living|life)', 'overdos',
  'не (?:хочу|хотел[аи]?|хотелось|хочется)(?: \\p{L}+)? (?:жить|просыпаться|существовать)', 'жить (?:\\p{L}+ )?не (?:хочу|хотел|хочется)', 'лучше бы (?:меня|я|мне) не', 'покончи', '(?:резал|порезал|режу)\\p{L}* себя', 'самоповрежд', '(?:нет|без|не вижу|не видел[аи]?) смысла жить', 'устал[аи]? жить', 'не проснуться',
];
const HURTS = [
  ...WISH,
  // English
  'die\\b', 'died', 'dies\\b', 'dying', 'dead', 'death', 'kill', 'suicid', 'funeral', 'grief', 'griev', 'disappear', 'cry\\b', 'cried', 'crying', 'tears\\b', 'sad\\b', 'sadder',
  'sadness', 'lonely', 'alone', 'hopeless', 'depress', 'anxi', 'panic', 'afraid', 'scared', 'hospital', 'surgery', 'cancer', 'sick\\b', 'pain', 'hurt', 'worst', 'hate',
  'awful', 'terribl', 'horribl', 'sorry', 'divorc', 'broke up', 'break up', 'breakup', 'fired\\b', 'laid off', 'gave up', 'give up', 'giving up', "can't go on", 'rip\\b', 'rest in peace', 'condolence',
  '(?:mini|micro)[- ]?stroke', '(?:had|having|has|a) (?:a |another )?stroke\\b', 'leuk(?:a)?emia', 'lymphoma', 'melanoma', 'sarcoma', 'carcinoma', 'metasta',
  // a job, a home or a chance that was taken away, and what others did: "Lost my job" is no memory to open the app on
  '(?:lost|losing|lose) (?:my|the|his|her|our|their|a) (?:job|work|house|home|flat|apartment|business|baby|license|licence)', 'layoff', 'laying off', 'made redundant', 'redundanc', 'sacked\\b', '(?:they|he|she|company|boss) let me go\\b', '(?:was|were|got|been) let go\\b', 'evict', 'bankrupt', 'foreclos',
  'coffin', 'casket', 'hearse', "(?:it|cancer|tumou?r)(?:'s| has| had)? spread\\b", '(?:found|have|has|felt) (?:a|another) lump', '(?:on|in) the (?:\\p{L}+ )?ward\\b', '(?:the|my|his|her|your) (?:scan|biopsy)\\b', 'chemo', 'intensive care', 'icu\\b', 'relaps', '(?:drank|drinking|used|using) again', 'off the wagon',
  '(?:took|taken|taking|takes) (?:the|my|our) (?:kids|children|son|daughter|baby)(?: away)?\\b(?! (?:to|for|on|out|home|swimming|skiing|sledding|camping|there|with|along|and))', 'changed the locks', 'took the house', '(?:sleep|sleeping|slept|live|living) in (?:the|my|a|our) car\\b', '(?:nobody|no one) (?:came|called|knows|cares|remembered)\\b', "(?:does not|doesn't|did not|didn't) (?:know|recogni[sz]e) (?:who i am|me)\\b", "without (?:him|her|them)\\b",
  'robbed\\b', 'mugged\\b', 'burgl', 'assault', 'arrested\\b', 'car (?:crash|accident)', 'homeless',
  // Russian
  'умер', 'умир', 'смерт', 'похорон', 'мертв', 'мёртв', 'убит', 'убить', 'исчезн', 'плач', 'плак', 'груст', 'печал', 'одинок', 'тоск', 'страшн', 'боюсь', 'больниц', 'операци',
  'болит', 'больно', 'боль\\b', 'болею', 'ненави', 'ужас', 'прости', 'извини', 'развод', 'развел', 'развёл', 'уволили', 'соболезн',
  '(?:потерял|лишил)\\p{L}* (?:\\p{L}+ )?(?:работ|квартир|дом|жиль)', 'без работы', 'сократили', 'попал\\p{L}* под сокращени', 'выселил', 'выселя', 'обокрал', 'ограбил', 'банкрот', 'арестовал', 'авари', 'бездомн',
  'гроб(?!\\p{L}*ниц)', 'морг\\b', 'поминк', 'поминал', 'опухол', 'диагноз', 'реанимаци', 'химиотерап', 'рак(?:а|ом)?\\b(?= )', 'напил(?:ась|ся)\\b', '(?:опять|снова) (?:сорвал|запил|пью|пила|пил)', 'в запое', 'забрал\\p{L}* (?:у меня )?(?:детей|сына|дочь|дочку|ребёнка|ребенка)(?! (?:из|с|от|в|на|после))', '(?:сменил|поменял)\\p{L}* замки', '(?:живу|сплю|ночую|жила|спала) в машине', 'никто не (?:пришёл|пришел|позвонил|вспомнил|знает)', 'не узнаёт меня', 'не узнает меня', 'меня не узна', 'без (?:неё|нее|него|них)\\b',
  '(?:микро|пред|мини)?инсульт', '(?:микро)?инфаркт', 'лейкоз', 'лейкеми', 'лимфом', 'меланом', 'саркома', 'карцином', 'метастаз',
];
// \b knows only Latin letters, so the end of a word is spelled out
const oneOf = (words: string[]) => new RegExp(`(?<!${L})(?:${words.map((word) => word.replace('\\b', `(?!${L})`)).join('|')})`, 'iu');
const HURTS_RE = oneOf(HURTS);
const WISH_RE = oneOf(WISH);

/** Whether a line speaks of something hard. */
export const hurts = (text: string): boolean => HURTS_RE.test(text.replace(/’/g, "'").replace(/\u2002/g, ' ')); // the wide space stands between two messages in a row (ask.ts: NEXT)

/** Whether a line tells of a wish not to live, or of any danger Ask answers with help (danger.ts). It never comes up by
 * itself, not even last. Slow: only for a line that is about to be shown. */
export const isDark = (text: string): boolean => WISH_RE.test(text.replace(/’/g, "'")) || danger(text);

// A kind word can be taken back in the same breath: "I don't love you", "Miss you but we can't", "Goodbye, darling", «Люблю тебя, но нам
// лучше расстаться». Such a line isn't a kind one, and on a hard day it is the worst to be shown. As above, one too many costs nothing.
const KIND = 'love[sd]?|miss(?:ed|es)?|proud|glad|happy';
const KIND_RU = 'люблю|любит|любил\\p{L}*|люби(?:м|шь)|любовь|скуча\\p{L}*|горжусь|гордил\\p{L}+|рад\\p{L}?|обнимаю|целую';
const BACK = [
  // "I don't love you", "nobody will ever love you", not "I can't believe how proud I am" or "don't forget I love you"
  `(?<!${L})(?:${L}+n't|dont|not|never|no longer|nobody|no one|hardly|barely|used to|stop|if|less|pretend${L}*)(?!\\s+(?:believe|wait|tell|say|stop|help|forget|ever forget|worry|imagine|doubt|be|been|only)(?!${L}))(?:\\s+[\\p{L}']+){0,3}\\s+(?:${KIND})(?!${L})`,
  `(?<!${L})(?:not|never|nobody|no one)\\s+(?:[\\p{L}']+\\s+){0,2}(?:be|been)\\s+(?:${KIND})(?!${L})`,
  `(?<!${L})(?:used to|wish I (?:could|did|still)|tried|trying|hard to|hate[sd]?)(?:\\s+[\\p{L}']+){0,4}\\s+(?:${KIND})(?!${L})`, `(?<!${L})(?:(?:don't|dont|not|stop|quit) call(?:ing)? me|не (?:называй|зови)(?:те)? меня)(?!${L})`,
  `(?<!${L})(?:(?:${KIND})(?!${L})|sweetheart|darling|honey|dear|hugs?|kisses|congrat${L}*|thinking of)[^.!?\\n]{0,60}(?<!${L})(?:but|however|although|though|unless|less)(?!${L})`,
  `(?<!${L})(?:goodbye|good bye|farewell|(?:leaving|leave|left) (?:you|me)(?! (?:a|an|some|the|my|your|to|with)(?!${L}))|(?:it's|its|it is|we're|we are) (?:over|done|through|finished)|over between|(?:need|have|got) to talk|can't (?:do this|be together|be with|stay|go on)|too much to|moving out|mov(?:ed|e|ing) on|let(?:ting)? (?:you|me|us|it) go|(?:someone|somebody) else|another (?:man|woman|guy|girl|person)|any ?more|ruin${L}*|disappoint${L}*|(?<!not )(?:your|my) fault|blame (?:you|me)|liar|lied to|cheat${L}*|shut up|idiot|stupid|forget (?:me|about me|us)|ashamed|regret${L}*)(?!${L})`,
  `(?<!${L})(?:love[sd]?|miss(?:ed)?) (?:him|her|them|someone|somebody|another)(?!${L})`, `(?<!${L})(?:do|did|does|would|could|will|don't|didn't) you (?:(?:still|even|really|ever|not) )*(?:love|miss|care)(?!${L})`,
  `(?<!${L})(?:не|никогда|никто|никому|перестал${L}*|если|меньше|притвор${L}*|разве|почти)(?:\\s+(?!забы|сомнев|волну)${L}+){0,2}\\s+(?:${KIND_RU})(?!${L})`,
  `(?<!${L})(?:(?:${KIND_RU})(?!${L})|мил(?:ая|ый)|родн(?:ая|ой)|дорог(?:ая|ой)|солнышко|поздравляю)[^.!?\\n]{0,60}(?<!${L})(?:но|однако|хотя|только если)(?!${L})`,
  `(?<!${L})(?:проща(?:й|йте|юсь|ться)|расста${L}+|ухожу(?! (?:на|в|к|спать)(?!${L}))|ушл[аи] от|уш[её]л от|уйду|броса(?:ю|ет)|бросил${L}*|изменил${L}*|разлюбил${L}*|(?:надо|нужно|пора|давай|придется|придётся) (?:серь[её]зно )?поговорить|другую|другого|другая|испорти${L}*|разочаров${L}*|виноват${L}*|не верн${L}+|больше не|отпуска(?:ю|ет)|отпусти|вр[её]шь|врал${L}*|дур(?:а|ак|ы)|идиот${L}*|замолчи|отстань)(?!${L})`,
  `(?<!${L})люблю (?:е[её]|его|их|другую|другого)(?!${L})`,
];
const BACK_RE = new RegExp(BACK.join('|'), 'iu');

/** Whether a line takes back the kind word in it. */
export const takesBack = (text: string): boolean => BACK_RE.test(text.replace(/[’‘]/g, "'"));
