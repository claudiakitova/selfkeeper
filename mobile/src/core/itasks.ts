// Whether a text asks anything, wherever in it the question stands: «кран течёт кому звонить», "the shed key who has it now", "I need the day we
// moved for a form", "Vera's birthday. I should know it". noanswer.ts takes what has an "I" and a verb in it for something I tell, and that is
// most of what people type and say aloud; Ask then offered to write my own question down.
//
// The sign is grammar, no list of questions. A question word that joins two sentences needs both of them: where a part of the text has no second
// verb, the word asks. The order "did I", "was it", "do we have" is only a question's. A thing named with no verb at all is looked for. And somebody
// who says they need, forgot or can't find a day, a name or a sum wants it told.
//
// In doubt a text asks: a search that finds nothing still offers to keep what I told (asked.ts). What is a feeling, bad news or a sigh put as a question
// goes by its own rules first, and only a plain question about a fact is stronger than those.
//
// In English and Russian. Phone-only.

import { danger, helpNear } from './danger.ts';
import { isGrave } from './hard.ts';
import { myNews } from './mynews.ts';
import * as ru from './words.ts';

/** `plainly`: a question by its grammar. `maybe`: by what it names only, so what is told stays easy to keep. */
export type Asks = 'plainly' | 'maybe' | null;

const small = (text: string): string =>
  text.toLowerCase().replace(/ё/gu, 'е').replace(/['’‘`´ʼ]/gu, '').replace(/(?<=\p{L})-(?=(?:то|нибудь|либо|ка|таки)(?!\p{L}))|(?<=(?<!\p{L})кое)-/gu, '~').replace(/[^\p{L}\p{N}~]+/gu, ' ').trim();
const any = (...all: string[]): RegExp => new RegExp(`(?<![\\p{L}\\p{N}~])(?:${all.join('|')})(?![\\p{L}\\p{N}~])`, 'u');
const whole = (...all: string[]): RegExp => new RegExp(`^(?:${all.join('|')})$`, 'u');

// ---------- English ----------

const I_YOU = '(?:i|he|she|we|they|u|ya)';
const ITS = "(?:it|that|this|you|my|our|his|her|their|the|a|an|your|there|any|anyone|anybody|everyone|everybody|mom|mum|mama|dad|grandma|grandpa|nana|papa)";
const WH = '(?:who|whom|whose|whos|what|whats|which|when|whens|where|wheres|why|whys|how|hows|wat|wut|wen|whn|wher)';
const HOW = 'how (?:much|many|long|often|old|far|late|early|big|tall|high|deep|heavy|soon)';
/** "Did I", "do we": only a question has this order, but after "never", "so", "nor" and in "what I did I did for her". */
const DO_EN = new RegExp(`(?:^|(?<!(?:^| )(?:i|he|she|we|they|you|it|u|who|never|neither|nor|so|only|not|hardly|rarely|seldom|as|than|could|would|to)) )(?:do|does|did|didnt|dont|doesnt) (?:${I_YOU}|(?:my|our|his|their|the) \\p{L}+ \\p{L}+)(?= )`, 'u');
/** "Was it", "have we", "is Dad coming" asks where a sentence begins, or after a question word: "the thing is he never called" doesn't. */
const BE_EN = '(?:is|isnt|are|arent|am|was|wasnt|were|werent|have|has|had|can|could|will|would|should|shall|do|does|did)';
const BEGINS_EN = new RegExp(`^(?:(?:and|but|or|so|now|also|then|ok|okay|hey|hi|hello|please|well|anyway|um|uh) )*(?:is|are|am|was|were|have|has|can|could|will|would|do|does|did) (?!i ever love|you know )\\p{L}+(?: |$)`, 'u');
const JOINED_EN = new RegExp(`(?:^| )(?:and|but|or) (?:is|was|are|were|did|do|does|have|has|can|will) (?:${I_YOU}|it|that|this|you|there)(?= )`, 'u');
const AFTER_WH = new RegExp(`(?:^| )(?:${HOW}|${WH})(?: (?!(?:i|he|she|we|they|you|it|that|if|because|and|but)(?= ))\\p{L}+){0,3} ${BE_EN} (?:${I_YOU}|${ITS})(?= |$)`, 'u');
/** "How did Leo and I meet", "what year did Vera marry": "do" right after the question word, whoever comes next. */
const DID_EN = new RegExp(`(?:^| )(?:(?!who )${WH}|${HOW}(?: \\p{L}+)?|(?:what|which) (?:day|date|time|year|month|color|size|kind|\\p{L}+s)|who(?= \\p{L}+ (?!it |this |that ))) (?:do|does|did) (?!not )\\p{L}+ \\p{L}+`, 'u');
const SAYS_WH = '(?:whats|wheres|whens|hows|whos|whose) (?:the|my|our|his|her|their|that|this|\\p{L}+s) ';
/** Nobody asks with these: "I don't care what", "guess who", "no matter how". */
const NO_ASK_EN = '(?:guess|matter|matters|care|cares|or|so|then|know|knows|knew|just|even|exactly|and|but|like|as|than|god|says|whatever|no|is|was|that)';
/** The question word stands where the answer would: "the vet cost me what", "we met her which year". */
const AT_END_EN = new RegExp(`^(?!.*(?:^| )(?:whether|no matter|dont care|who cares|who knows|guess|no idea)(?= )).+ (?:(?<!(?:^| )${NO_ASK_EN} )(?:who|whom|what|where|when|why|how)|(?:who|what|where|when)(?<= (?:is|was|and|on|for|to|from|with|at|by|in|of) \\p{L}+)|(?:how (?:much|many|long|often|old|far)|(?:what|which) (?:day|date|time|year|month|week|one|city|town|place|street|size|color|colour|number|name|floor|class|grade))(?: \\p{L}+)?|(?:what|which) (?:day|date|time|year|month) (?:was|is) (?:that|this|it)|(?:at|in|on|for|from|to|with|by|of|under|near) (?:what|which|whose) \\p{L}+(?: \\p{L}+)?)$`, 'u');
/** The same before a word that begins no sentence: "worth how much of the grade", "turned up where in the end". */
const IN_PLACE_EN = new RegExp(`^(?!${WH} )(?!.*(?:know|knew|see|saw|told|tell|remember|realize\\p{L}*|understand|matter|care|believe|say|said) (?:who|what|where|when|why|how)).+ (?:${HOW}|what|where|who|which \\p{L}+)(?: (?:of|in|at|on|for|from|with|after|before|last|this|again|then|exactly|now) .{2,40}| again| then| exactly| now)$`, 'u');
/** What only a day, a name or a sum can answer. */
const FACT_EN = '(?:days?|dates?|years?|months?|time|times|hours|names?|surname|number|numbers|address|addresses|phone|email|amount|amounts|total|totals|sum|price|prices|cost|costs|figure|figures|balance|size|sizes|password|passwords|pw|passcode|code|codes|pin|login|recipe|recipes|dose|dosage|age|birthday|birthdays|bday|anniversary|title|link|list|order|receipt|receipts|salary|wage|wages|hourly|rent|fee|score|scores|grade|grades|color|colour|brand|model|plate|weight|height|mileage|miles|distance|word|words|spelling|deadline|appointment)';
const OWN_EN = "(?:the|my|our|his|her|their|a|an|that|this|one|any|some|all|every|\\p{L}+s)";
/** Somebody wants to be told: "I need the day", "I would like to know", "please the name". */
const WANTS_EN = [
  `(?:need|want|wants|needs|missing|looking for|look for|would like|asking for|asks for|asked for) ${OWN_EN} (?:(?!(?:to|i|we|he|she|they) )\\p{L}+ ){0,3}?${FACT_EN}`,
  `^(?:(?:and|so|now|please|ok|hey|hi|hello|dear) )*(?:find|send|check|confirm|look up|get|give) (?:me )?${OWN_EN} (?:\\p{L}+ ){0,3}?${FACT_EN}`,
  'i need (?!(?:lets|its|thats|whats|gods|yes|always|less|this|his|as|us|someones|somebodys) )\\p{L}{3,}s (?!(?:help|love|support|hug|hugs|forgiveness|arms|company|attention|advice|approval|to|and|or|for|of|in|on|with|off|out|back|now|so|but) ?)\\p{L}+',
  `(?:want|need|like|love|try|trying|have|has|got|gotta|wanna|wish|asked me|wants|needs) (?:to )?(?:know|find out|look up|check|figure out|remember|recall|see|tell (?:him|her|them|\\p{L}+)|say)(?: (?:him|her|them|again|exactly))? (?:${WH}|if|${OWN_EN} (?:\\p{L}+ ){0,2}?${FACT_EN})`,
  `(?:need|have|want|got) to (?:tell|give|say|write|put|send|show) (?:\\p{L}+ ){0,4}?(?:what|which|when|where|who|${HOW})(?! (?:i|he|she) (?:feel|felt|did|love|loved|think|thought|am|really|mean|hurt|miss)(?= |$)|(?: much| long)? (?:i|he|she|it) )`,
  `(?:what|which) (?:day|date|time|year|month) (?:that|this|it) (?:was|is)$`,
  `(?:want|need|would like|like) to (?:read|hear|see|check|look up|find|look at) (?:it|that|this|them|those|the|my|what|his|her) ?(?:\\p{L}+ ){0,4}(?:again|once more|message|messages|letter|text|note|photo|photos|picture|pictures)`,
  `(?:please|kindly) (?:the|my|his|her|a) (?:\\p{L}+ ){0,2}?${FACT_EN}`, `${OWN_EN} (?:\\p{L}+ ){0,3}?${FACT_EN} (?:\\p{L}+ ){0,6}please`,
  '(?:want|wants|need|needs|like) to know', '(?:^|^(?:and|so|now|please|ok|hey|hi|hello|dear|but) |^(?:please|just) |(?:please|can you|could you|would you|will you) )(?:remind|tell|show|give) me(?! (?:he|she|they|that|to|off|a hard|nothing|im|i)(?= ))', '(?:please )?let me know', 'do you know', 'any idea', 'wondering (?:who|what|when|where|which|how|if|whether)', 'i wonder (?:who|what|when|where|which|how|if|whether)',
];
/** Somebody forgot, or lost it: "I lost count", "I put them somewhere". "I forgot to call" and "I forgot her birthday" tell. */
const LOST_EN = [
  `(?:forgot|forget|forgotten|dont remember|do not remember|cant remember|cannot remember|can not remember|dont recall|cant recall|not sure|unsure|mixed up|never sure) (?:${WH}|if|whether|exactly|the (?:\\p{L}+ )?${FACT_EN}|it now|which)(?! (?:i am|im|happy|joy|happiness|love|to be|it felt|it feels)(?= |$))`,
  'i (?:always |just )?forget$', 'i forget (?:the|his|her|its) \\p{L}+$', 'lost (?:count|track)', '(?:slipped|slips|escapes|escaped) (?:my mind|me)', '(?:cant|cannot|can not|could not|couldnt) (?:find|place|think of|make out|read) (?!(?:\\p{L}+ )?(?:myself|reason|joy|peace|love|words|happiness|strength|hope|anyone|a job|work|a way|my way|the strength|the words)(?= |$))(?:it|them|either|any|the|my|that|this|what|where|his|her)',
  '(?:put|hid|left|have|had) (?:it|them|that|those) (?:somewhere|some place|someplace)', '(?:wrote|noted|put|saved|kept|typed|sent|hid) (?:\\p{L}+ ){1,6}somewhere(?: in here)?$', 'dont trust my memory', 'i should know (?:it|this|that)', 'on the tip of my tongue', 'told (?:them|him|her) wrong',
];
/** "If I drop it, is everything gone", "say I lock myself out who do I call". */
const IF_EN = new RegExp(`^(?:(?:and|but|so|ok|say) )*(?:if|when|in case|suppose|say) .+ (?:(?:${WH}|${HOW}) (?:\\p{L}+ )?(?:do|does|can|should|will|would|is|are)|(?:is|are) (?:everything|all|it|my|the|this|that|they|there)|(?:do|does|can|will|would) (?:i|it|they|my|the|everything|all)) `, 'u');
const PICK_EN = /(?:^| )(?:or (?:no|nah|naw|nope|not yet|what)|yes or no|y or n|y n)$|(?:^| )(?:was|is|were|are) (?:it|that|this|he|she|they) (?:\p{L}+ ){1,6}or (?:\p{L}+ ?){1,4}$/u;
/** A thing named, and nothing said of it: it has none of these. */
const VERB_EN = any('is', 'isnt', 'are', 'arent', 'am', 'im', 'was', 'wasnt', 'were', 'werent', 'be', 'been', 'being', 'ive', 'ill', 'id', 'hes', 'shes', 'its', 'theyre', 'were', 'youre', 'theres', 'thats', 'has', 'have', 'had', 'do', 'does', 'did', 'dont', 'doesnt', 'didnt', 'can', 'cant', 'could', 'couldnt', 'will', 'wont', 'would', 'wouldnt', 'should', 'may', 'might', 'must', 'feels?', 'felt', 'hurts?', 'makes?', 'made', 'keeps?', 'kept', 'goes', 'went', 'gone', 'gets?', 'got', 'gives?', 'gave', 'takes?', 'took', 'comes?', 'came', 'says?', 'said', 'told', 'tells?', 'knows?', 'knew', 'thinks?', 'thought', 'left', 'lost', 'found', 'broke', 'fell', 'slept', 'ate', 'ran', 'won', 'sold', 'bought', 'paid', 'sent', 'wrote', 'read', 'saw', 'met', 'sat', 'stood', 'spent', 'began', 'grew', 'drove', 'flew', 'sang', 'swam', 'lets', 'let', 'put', 'cut', 'quit', 'cried', 'died', 'loves?', 'loved', 'hates?', 'wants?', 'needs?', 'smells?', 'sucks?', 'works', 'looks', 'seems?', 'turns', 'starts', 'ends', 'stops', '(?!(?:need|wed|red|bed|shed|bleed|seed|speed|feed|weed|sacred|hundred)(?: |$))\\p{L}{2,}ed');
/** "The day we moved" is one thing: the words after "we" say which. */
const WHICH_ONE_EN = /^(.*?\p{L}{2,}) (?:that |when |where |who |since |after |before )?(?:i|we|he|she|they|u|you|it) (?!is |was |were |are )\p{L}+(?: .*)?$/u;
const NAMED_EN = new RegExp(`^(?:(?:and|also|so|ok|now|then|hey|hello|hi) )*(?:the|that|those|my|our|his|her|their|\\p{L}{3,}s) (?!(?:one thing|thing|truth|point|worst|end|nerve|god|heart|poor|love of|life|lord)(?= |$))\\p{L}+`, 'u');
const FACT_FIRST_EN = new RegExp(`^(?:(?:and|also|so|ok|now|then|hey) )*(?:\\p{L}+ ){0,2}?${FACT_EN}(?: |$)`, 'u');
/** "My husband yells at me", "my brother beat me": what stands before these is something done. */
const DOES_EN = /(?<!(?:^| )(?:for|with|to|of|from|about|and|by|like|on|around|behind|near|than|as)) (?:me|us|him|them)(?: |$)|\p{L}{3,}s (?:my|at|it|her|his|their|our|like|about|to (?:me|us|him|her|the)|every|everywhere|everyone|all|so|up|out|around|down|through|away|back|with me|a|when|if|too)(?: |$)|(?:^| )(?:never|always|still|just|often|sometimes|only|already|not|almost|really) /u;
const FEELS_EN = any('miss(?:ed|ing)?', 'love', 'loved', 'hate', 'alone', 'lonely', 'tired', 'sad', 'afraid', 'scared', 'cry', 'cried', 'crying', 'tears', 'grief', 'sorry', 'proud', 'happy', 'happiest', 'hurts?', 'hurting', 'broken', 'broke', 'worst', 'awful', 'terrible', 'anymore', 'without (?:him|her|them|you)', 'heart', 'pain', 'fault', 'hopeless', 'worthless', 'nobody', 'no one', 'ashamed', 'guilty', 'empty', 'numb', 'die', 'dying', 'kill', 'god', 'pray', 'prayers?', 'ugh', 'omg', 'lol', 'lmao', 'yay', 'finally', 'cant believe', 'exhausted', 'depressed', 'anxious', 'angry', 'mad', 'furious', 'so (?:happy|glad|good|bad|done|tired|over|much)');
/** What nobody's data can answer, put as a question: "what did I do to deserve this", "how do I go on". */
const SIGH_EN = any('for (?:whom|what|who) (?:do|did|have|am|was)', 'stop(?:ped)? (?:talking to|loving|caring|touching|wanting|needing|missing|crying|hurting)', 'last (?:ate|eat|slept|smiled|laughed|felt|showered|cut|hurt)', '(?:voice|face|smile|laugh|touch|smell) (?:sounds?|sounded|looks?|looked|feels?|felt)', 'deserve', 'wrong with me', '(?:go|carry|move) on', 'live (?:with|without)', '(?:am|was|were|are) (?:i|we) (?:even |ever |just |such |so |really |a |an |the |too )*(?:doing|supposed|good|bad|enough|worth|crazy|stupid|wrong|selfish|terrible|horrible|problem|failure|alone|broken|happy|loved|ok|okay|normal)', 'what (?:do|should|can|will|am) i (?:do|say|going to do|gonna do|supposed)', 'what (?:have|did) i do(?:ne)?', 'why (?:me|do i|am i|cant i|did (?:he|she|they)|does (?:he|she|it|no one|nobody)|is (?:it|life|everything))', 'how (?:could|can|dare|do) (?:he|she|they|you|i|we) (?:ever |even |still |just |possibly )?(?:do|say|be|live|leave|sleep|forgive|forget|cope|stop|bear|stand|face|tell|breathe|trust|love)', 'does (?:he|she|it|anyone|anybody) (?:even |ever |still |really )?(?:care|love|matter|notice|get (?:better|easier))', 'did (?:he|she|they) (?:even |ever |really )?(?:care|love)', 'will (?:it|i|this|things) (?:ever|always)', 'whats the point', 'who (?:am i|would (?:have thought|even)|cares|needs me|wants me)', 'how (?:much|long) (?:more|can i|can a|longer)', 'can (?:i|you) (?:please )?(?:just |be |help|stop)', '(?:cant|cannot|dont|didnt) believe');

const ASKED_FOR_EN = new RegExp(WANTS_EN.map((one) => (one.startsWith('^') || one.startsWith('(?:^') ? `(?:${one})(?![\\p{L}])` : `(?<![\\p{L}])(?:${one})(?![\\p{L}])`)).join('|'), 'u');
const LOST = any(...LOST_EN);
const WHATS_EN = new RegExp(`^(?:(?:and|but|so|or|then|now) )*${SAYS_WH}`, 'u');

/** "The second time, who helped me with it": nothing is said before the comma, so "who" begins a question. */
const THEN_WHO = /^\W*(?:the|that|this|and|my|our|on|in|at|for) [^,]{2,40}(?:time|times|day|night|week|month|year|trip|one|round|part|half)\W*,\s*(?:who|what|which|where|when|how)(?!\p{L})/iu;

function partEn(said: string, part: string): Asks {
  const words = said.split(' ').length;
  if (words < 2) return null;
  if (SIGH_EN.test(said)) return null;
  if (DO_EN.test(said) || DID_EN.test(said) || AFTER_WH.test(said) || WHATS_EN.test(said) || JOINED_EN.test(said) || IF_EN.test(said) || (BEGINS_EN.test(said) && words > 2) || PICK_EN.test(said)) return 'plainly';
  if (THEN_WHO.test(part) && !VERB_EN.test(small(part.slice(0, part.indexOf(','))))) return 'plainly';
  if (AT_END_EN.test(said) || IN_PLACE_EN.test(said)) return 'plainly';
  if (ASKED_FOR_EN.test(said) || (LOST.test(said) && !FEELS_EN.test(said))) return 'plainly';
  if (/^(?:(?:and|but|so|or|then|now) )*(?:who|whose|which|how (?:much|many|old|long|often|far)) (?!knows|cares|would|needs)\p{L}+/u.test(said)) return 'plainly';
  const its = WHICH_ONE_EN.exec(said)?.[1] ?? said;
  // "the places I lived were never home", "some days I can't get up"
  if (its !== said && (/(?<!\p{L})(?:is|are|was|were|will|make|makes|made|keep|keeps|hurts?|never)(?!\p{L})/u.test(said.slice(its.length).replace(/^(?: \p{L}+){3}/u, '')) || /^(?:and |but )?(?:some|most|these|all|many|other) /u.test(said))) return null;
  if (words <= 14 && (NAMED_EN.test(its) || FACT_FIRST_EN.test(its)) && !VERB_EN.test(its) && !DOES_EN.test(its)) return 'maybe';
  return null;
}

// ---------- Russian ----------

const NOT_RU = '(?![ ~](?:то|нибудь|либо|попало|угодно|бы|ни|раз|будто|всегда|обычно|никогда|только|минимум|же|хорошо|здорово)(?!\\p{L}))';
const IN_RU = '(?:в|во|на|с|со|к|ко|о|об|у|от|до|из|за|по|под|над|перед|при|про|через|без|для|после)';
/** They ask wherever they stand, but after what is known or doesn't matter. */
const SURELY_RU = `(?:(?:${IN_RU} )?(?:скольк\\p{L}{1,3}|скок[аои]?|скольки)(?! (?:можно|раз (?:я|мы|тебе|вам|говор|прос)\\p{L}*|себя|влезет|угодно|лет сколько|всего (?:было|пережит))(?!\\p{L}))|почем|какого (?:числа|года|цвета|размера|роста|дня)|который (?:час|год)|котором (?:часу|году)|${IN_RU} как(?:ой|ом|ого|ому|их|им|ими|ую|ая|ие)|как (?:зовут|звали|называ\\p{L}+|фамилия)|как(?:ой|ая|ое) (?:у \\p{L}+ )?(?:адрес|номер|размер|пароль|телефон|рост|вес|код|цена|сумма|дата))${NOT_RU}`;
const WH_RU = `(?:${IN_RU} )?(?:к(?:то|ого|ому|ем|ом)|ч(?:то|его|ему|ем|е|о)|шо|где|куда|откуда|к[оа]гда|кода|зачем|почему|отчего|как(?:ой|ая|ое|ие|ого|ому|им|ом|ую|их|ими)?|ч(?:ей|ья|ье|ьи|ьего|ьей|ьему|ьим|ьем|ью|ьих))${NOT_RU}`;
const JOINS_RU = '(?:потому|так|такой|такая|такое|такие|то|того|тому|тем|том|та|те|тот|все|всё|всех|всем|там|туда|тогда|оттуда|столько|чем|как|не|ни|нет|есть|некому|некого|только|даже|хоть|вряд|неважно|равно|жаль|жалко|рада?|хорошо|плохо|больно|страшно|обидно|легче|лучше|хуже|раньше|больше|меньше|будто|словно|или|уже|знаю|знает|знаешь|помню|помнит|понимаю|понял|поняла|думаю|думала|думал|говорю|говорит|говорят|сказал|сказала|сказали|вижу|видел|видела|кажется|верю|надеюсь|боюсь|узнала|узнал|решила|решил|смотря|смотрю|интересно|ненавижу|люблю|устала|устал|день|дни|время|момент|место|никогда|всегда|и|но|если|чтобы|потом|вот|ну|это|просто)';
const NO_VERB_RU = '(?:дела|тела|стол|пол|угол|зал|бал|школа|скала|футбол|отдел|раздел|кола|мыло|масло|число|дело|село|тело|зеркало|одеяло|кресло|начало|весло|июл\\p{L}*|апрел\\p{L}*|журнал\\p{L}*|канал|вокзал|материал|сериал|мало|около|стул|узел|отель|модель|цель|пароль|рубль|учитель|три|пари|такси|дети|ноги|деньги|нет|лет|билет|кабинет|совет|ответ|интернет|привет|свет|цвет|портрет|паспорт|самолет|пакет|букет|конверт|рецепт|живот|кот|рот|тут|институт|маршрут|минут|если|или|всем|моем|твоем|своем|чем|затем|потом|совсем|прием|зачем|проблем|тем|этот|тот|вот|люблинский|июнь|дочь|был бы)';
const VERB_RU = new RegExp(`(?<![\\p{L}~])(?!${NO_VERB_RU}(?!\\p{L}))(?:\\p{L}+(?:[аяиеуыо]л|[аяиеуыо]ла|[аяиеуыо]ло|[аяиеуыо]ли|лся|лась|лось|лись|[аяуе]ет|[иаяю]т|[ую]т|[еи]шь|[аяуеи]ем|[аяе]ю|ется|ится|утся|ются|атся|ятся|усь|юсь)|\\p{L}*(?:ш[её]л|шла|шло|шли|нес|вез|мог(?:ла|ло|ли)?|пишу|ищу|хочу|вижу|хожу|сижу|лежу|скажу|жду|иду|еду|буду|могу|люблю|сплю|плю|рву|живу|пью|ем|ест))(?![\\p{L}~])`, 'gu');
const TO_DO_RU = /(?<![\p{L}~])(?!(?:мать|пять|шесть|семь|восемь|девять|десять|двадцать|тридцать|кровать|печать|тетрадь|память|площадь|лошадь|часть|новость|опять|хоть|есть|чуть|суть|путь|сеть|ночь|дочь|вещь|помощь|врач|ключ|мяч|луч|почти|дети|сети|гости|вести|кости|новости|пути|части|области|жить|дальше|быть|умереть)(?!\p{L}))\p{L}{2,}(?:ть|ться|чь|чься|ти|тись)(?![\p{L}~])/u;
const FACT_RU = '(?:дат[аеуы]|числ[оа]|год|день рождения|днюха|врем[яе]\\p{L}*|имя|имени|фамили[яюи]|номер\\p{L}{0,2}|телефон\\p{L}{0,2}|адрес\\p{L}{0,2}|почт[аыу]|сумм[ауы]|итог|цен[ауы]|стоимость|размер\\p{L}{0,2}|пароль|пароли|код|пин|логин|рецепт|доз[ауы]|дозировк[ауи]|возраст|названи[ея]|ссылк[ауи]|список|списка|порядок|чек|зарплат[ауы]|ставк[ауи]|аренд[ауы]|оклад|счет|счета|баллы|оценк[аиу]|цвет|марк[ауи]|рост|вес|пробег|расстояние|слово|дедлайн|срок|сроки|запись)';
const WANTS_RU = [
  '(?:напомни|подскажи|скажи|покажи|найди|посчитай|посмотри|проверь|перечисли|уточни|подскажите|скажите|напомните|покажите|назови|дай|выведи)(?:те)?(?! (?:ему|ей|им|спасибо|честно|что нибудь|маме|папе)(?!\\p{L}))',
  `(?:нуж(?:ен|на|но|ны)|надо|ищу|требуется|хочу|не хватает|нет под рукой|забыла?|потеряла?|не помню|не могу (?:найти|вспомнить)) (?:мне |найти |узнать |вспомнить |посмотреть |точн\\p{L}+ |эт\\p{L}+ |мо\\p{L}+ |его |ее |их |все |вся )*${FACT_RU}`,
  '(?:надо|нужно|хочу|хотела? бы|хотелось бы|пытаюсь|никак не могу|не могу|должна|должен) (?:бы |мне |точно |срочно |еще раз )*(?:знать|узнать|вспомнить|найти|уточнить|проверить|посмотреть|перечитать|посчитать|сверить)',
  `(?:забыла?|забываю|не помню|не вспомню|запуталась|запутался|сбилась со счета|сбился со счета|интересно|вылетело из головы|не уверен\\p{L}*)(?: (?:я|уже|опять|точно|а|уж|вот))* (?:${WH_RU}|${SURELY_RU})(?! (?:делать|быть|жить|дальше|мне делать|мне быть|я такая|я такой|говорить|поговорить|сказать|звуч|выгляд|пах|смея|улыба)\\p{L}*)`,
  'сбил(?:ась|ся) со счета', 'вылетело из головы', '(?:третий|второй|сто\\p{L}*|пятый|последний) раз спрашиваю', 'последний вопрос', 'вопрос(?: такой)?',
];
const FACT_FIRST_RU = new RegExp(`^(?:(?:а|и|ну|так|еще|теперь|слушай|привет|добрый день|алиса) )*(?:(?:последн|перв|нов|стар|точн|полн|общ|мо|наш|прошл)\\p{L}+ )*${FACT_RU}(?: |$)`, 'u');
const MAY_RU = /^(?:(?:а|и|ну|так|еще|слушай|привет) )*(?:(?:мне |тут |здесь )?(?:можно|возможно|реально)(?: ли)? (?!не )(?:\p{L}+ ){0,2}?\p{L}+(?:ть|ться|чь|ти)(?!\p{L})|(?:ты|вы) (?:можешь|можете|умеешь|умеете|понимаешь|понимаете|видишь|знаешь|читаешь|помнишь|поймешь|хранишь|записываешь)(?!\p{L}))/u;
const PICK_RU = /(?:^| )(?:или (?:нет|не|как|что|еще нет)|да или нет)$|(?:ть|ться) можно(?: или .+)?$/u;
const FEELS_RU = any('скуча\\p{L}+', 'люб(?:лю|ил\\p{L}*|имая|имый)', 'ненавижу', 'одна', 'один', 'одинок\\p{L}*', 'устал\\p{L}*', 'груст\\p{L}+', 'боюсь', 'страшно', 'плач\\p{L}+', 'плакал\\p{L}*', 'рыда\\p{L}+', 'реву', 'слез\\p{L}*', 'больно', 'боль', 'горе', 'прости', 'горжусь', 'счаст\\p{L}+', 'ужас\\p{L}*', 'кошмар', 'больше не', 'без него', 'без нее', 'без тебя', 'никому', 'никто', 'виноват\\p{L}*', 'пусто', 'сердце', 'душ[аеу]', 'господи', 'боже', 'наконец', 'ура', 'обидно', 'обидел\\p{L}*', 'тяжело', 'плохо', 'тошно', 'невыносимо', 'нет сил', 'сил нет', 'жизн\\p{L}+', 'смысл\\p{L}*', 'надоел\\p{L}*', 'достал\\p{L}*', 'бесит', 'зл(?:юсь|ая|ой)');
const SIGH_RU = any('кто (?:меня |нас |мне |нам |бы )*(?:пожале\\p{L}+|пойм\\p{L}+|обним\\p{L}+|спас\\p{L}+|люб\\p{L}+|вспомн\\p{L}+|поможет|нуж\\p{L}+)', 'последний раз (?:ела?|спала?|улыбал\\p{L}*|смеял\\p{L}*|резал\\p{L}*)', '(?:для|ради) (?:кого|чего)', 'помо(?:чь|жешь|жете|ги|гите) (?:мне|нам)', '(?:мне|нам) помо(?:чь|жешь|жете|ги|гите)', '(?:как|зачем|для чего|ради чего|чем) (?:\\p{L}+ ){0,2}?(?:жить|быть|дальше|пережить|справиться|простить|терпеть|дышать|живу)', 'что (?:\\p{L}+ ){0,2}?(?:делать|со мной|не так)', 'за что', 'почему (?:я|он|она|они|мне|меня|всегда|именно|все|никто|так|опять)', 'кому (?:я|это|мы|какое|рассказать|пожаловаться|верить|доверять)(?: нуж\\p{L}+)?(?= нуж|$)', 'сколько (?:еще|можно|раз я|терпеть|слез|боли|лет жизни)', 'как (?:же|можно|он|она|они) (?:мог\\p{L}*|посме\\p{L}*|я|мне|так|тяжело|больно)', 'какая разница', 'какое (?:счастье|дело)', 'какой (?:ужас|кошмар|смысл)', 'сколько смогу', 'заслужил\\p{L}*', 'с кем (?:мне )?(?:поговорить|поделиться)', 'не с кем', 'некому', 'кто бы', 'что если', 'когда (?:же )?(?:это|все|мне|станет|полегчает)(?: \\p{L}+)? (?:кончится|закончится|пройдет|легче|лучше)');

const WH_IN_RU = new RegExp(`(?:^|^(.*?)(\\p{L}+) )(${WH_RU})(?![\\p{L}~])(.*)$`, 'u');
/** «Как мне попасть внутрь», «кому нам звонить»: whatever stands before it, but «не знаю». */
const ME_TO_DO_RU = new RegExp(`^(?!.*(?:не знаю|не понимаю|понятия не имею|не с кем|некому|некуда|незачем)).*(?<!\\p{L})(?:как|куда|где|кому|чем|когда|во сколько|к кому|какой|какую|какие) (?:мне|нам) (?:\\p{L}+ )?\\p{L}+(?:ть|ться|чь|ти)(?!\\p{L})`, 'u');
const JOINING = whole(JOINS_RU);
const SURE_RU = new RegExp(`(?:^|(\\p{L}+) )${SURELY_RU}(?![\\p{L}~])`, 'u');
const ASKED_FOR_RU = any(...WANTS_RU);
const count = (said: string): number => [...said.matchAll(VERB_RU)].length;
/** A comma before the word: «рада, что», «помню, как». Not after a call: «слушай, где». */
const after = (part: string, asked: string): boolean => new RegExp(`\\p{L}{2,},\\s*(?:${asked})(?!\\p{L})`, 'iu').test(part.replace(/ё/gu, 'е').replace(/^\W*(?:слушай|скажи|привет|а|ну|алиса|кстати|блин|подскажи)\S*,?\s*/iu, ''));

function partRu(said: string, part: string): Asks {
  const words = said.split(' ').length;
  if (words < 2 || SIGH_RU.test(said)) return null;
  if (ME_TO_DO_RU.test(said)) return 'plainly';
  if (/(?<!(?:вряд|едва|то|мало|не знаю|чуть|навряд)) ли(?!\p{L})/u.test(said) || PICK_RU.test(said) || (MAY_RU.test(said) && !/можно/u.test(said)) || ASKED_FOR_RU.test(said)) return 'plainly';
  const sure = SURE_RU.exec(said);
  if (sure && !(sure[1] && JOINING.test(sure[1]) && !/^(?:и|но|это|ну|вот|а|потом|уже)$/u.test(sure[1]))) return 'plainly';
  const verbs = count(said);
  const wh = WH_IN_RU.exec(said);
  if (wh && wh[2] !== undefined && !FEELS_RU.test(said)) {
    const [, , word, asked, rest_] = wh;
    const rest = rest_.trim();
    const joined = JOINING.test(word) || (/[а-я]{3,}о$/u.test(word) && /^(?:что|как|когда|чего)$/u.test(asked)) || after(part, asked);
    // whom to call, where to go
    if (!joined && verbs < 2 && TO_DO_RU.test(rest || said) && !/^(?:что|чтобы)$/u.test(asked)) return 'plainly';
    // «а сколько», «а кому»: a second sentence that begins with its question
    if (word === 'а' && rest && count(rest) === 1) return 'plainly';
    // the word closes the sentence: «сосед вернул когда»
    if (!joined && !rest) return verbs === 1 && !/^(?:как|что|какая|какое|кто|такая|чего)$/u.test(asked) ? 'plainly' : null;
    // one verb for two sentences: the word joins nothing, and what stands before it is a thing or a name
    if (!joined && count(word) === 0 && verbs === 1 && count(rest) === 1 && !/^(?:как|какая|какое) (?:я|\p{L}+о)(?!\p{L})/u.test(`${asked} ${rest}`)) return 'plainly';
  }
  if (MAY_RU.test(said) || (!verbs && !TO_DO_RU.test(said) && !FEELS_RU.test(said) && /^(?:\p{L}{2,}[^ую\P{L}] (?:на|для|у|от|из|к|с|под|по) \p{L}{3,}$|(?:(?:а|и|теперь|еще) )*все (?:его|ее|их|мои|наши) \p{L}+[ыи](?: |$))/u.test(said))) return 'maybe';
  if (words <= 14 && FACT_FIRST_RU.test(said) && (verbs === 0 || /(?<!\p{L})(?:котор\p{L}+|что|когда|где) /u.test(said))) return 'maybe';
  return null;
}

// ---------- both ----------

/** «I need the date»: whatever else is said, that is wanted. */
const NEEDS_FACT = any(WANTS_EN[0], WANTS_RU[1]);
const partsOf = (text: string): string[] => text.split(/(?<=[.!?…;])\s+|\n+/u).map((part) => part.trim()).filter(Boolean);

/** The last text and what it was: one question goes through here several times on its way to an answer. */
let last: [text: string, asks: Asks] = ['', null];
/** How a text asks, or null when it only tells. */
export function itAsks(text: string): Asks {
  if (last[0] !== text) last = [text, read(text)];
  return last[1];
}
function read(text: string): Asks {
  if (danger(text)) return null;
  const parts = partsOf(text);
  const russian = ru.isCyrillic(text);
  const all = parts.map((part): Asks => {
    const said = small(part);
    const sigh = (russian ? SIGH_RU : SIGH_EN).test(said);
    if (/\?\W*$/u.test(part) && !sigh && said.includes(' ')) return 'plainly';
    return russian ? partRu(said, part) : partEn(said, part);
  });
  const best = all.includes('plainly') ? 'plainly' : all.includes('maybe') ? 'maybe' : null;
  if (!best) return null;
  const said = small(text);
  // a feeling, bad news, or a need: what only names a thing asks nothing then
  if (best === 'maybe' && ((russian ? FEELS_RU : FEELS_EN).test(said) || myNews(text) || isGrave(text) || helpNear(text))) return null;
  if (best === 'plainly' && ((myNews(text) === 'hard' && !NEEDS_FACT.test(said)) || helpNear(text))) return null;
  return best;
}
