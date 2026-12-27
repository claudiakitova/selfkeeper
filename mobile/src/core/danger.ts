// Words that may mean someone is in danger: "I want to die", "I don't want to be here anymore", "I hate myself",
// «не хочу жить», «никому не нужна». Ask holds them with ways to reach a person now (ui/ask/Help.tsx): they are never a
// search, never a count, and never given to an AI. The same rule as toolkit/selfkeeper/danger.py; both are held to one
// list of phrases, tests/fixtures/danger.json.
//
// When it could be either, it is held: a kind answer that wasn't needed costs little, a missed one may cost a life. What
// stays an ordinary question is what plainly asks about something else: "dying to see Leo", «не хочу жить в Берлине»,
// "Suicide Squad", "did Grandpa want to die at home".
//
// A text is first read as plain words (`plainly`): small letters, no apostrophes, typos in the words that matter put
// right, and words like "just" and "really" left out. The patterns then run on those words with a space on each side.

/** Spellings read as the word they stand for. */
const SPELLED = new Map<string, string>(
  Object.entries({
    im: 'im', iam: 'im', ive: 'i', id: 'i', ill: 'i', wanna: 'want to', wana: 'want to', wannna: 'want to', gonna: 'going to', gunna: 'going to', gotta: 'need to',
    wnat: 'want', wnt: 'want', wan: 'want', waht: 'want', wantt: 'want', wnta: 'want', watn: 'want', wabt: 'want', wamt: 'want', wantto: 'want to', wanting: 'want',
    dnt: 'dont', dotn: 'dont', donot: 'dont', dosnt: 'doesnt', didnt: 'dont', cannot: 'cant', cnt: 'cant', couldnt: 'cant',
    dye: 'dye', tomorow: 'tomorrow', tommorow: 'tomorrow', tommorrow: 'tomorrow', tmrw: 'tomorrow', tonite: 'tonight', gunman: 'gunman', deth: 'death', deid: 'died', suffring: 'suffering', godbye: 'goodbye', goodby: 'goodbye', bridg: 'bridge', gona: 'going to', wont: 'wont', havent: 'havent', cuting: 'cutting', liveing: 'living', liing: 'living',
    dei: 'die', diee: 'die', dieing: 'dying', dyin: 'dying', kil: 'kill', kll: 'kill', kiil: 'kill', kiling: 'killing', killin: 'killing',
    liv: 'live', lve: 'live', lvie: 'live', livee: 'live', hrut: 'hurt', hutr: 'hurt', hurting: 'hurt', harming: 'harm', harmed: 'harm', haet: 'hate', hte: 'hate', hated: 'hate', hating: 'hate',
    meself: 'myself', mysef: 'myself', mself: 'myself',
    anymor: 'anymore', dissapear: 'disappear', dissappear: 'disappear', disepear: 'disappear', comit: 'commit', noone: 'nobody', noones: 'nobody', evryone: 'everyone', everybody: 'everyone', aint: 'isnt', theres: 'there is', whats: 'what is', lifes: 'life is',
    нехочу: 'не хочу', нихочу: 'не хочу', хочю: 'хочу', хачу: 'хочу', хчоу: 'хочу', хочеться: 'хочется', нехочется: 'не хочется', немогу: 'не могу',
    чтоб: 'чтобы', скорей: 'скорее', поскорей: 'поскорее',
    жыть: 'жить', жит: 'жить', жтиь: 'жить', житть: 'жить', ненужна: 'не нужна', ненужен: 'не нужен', сибя: 'себя', сибе: 'себе',
    d1e: 'die', k1ll: 'kill', iwanttodie: 'i want to die', iwannadie: 'i want to die', wanttodie: 'want to die', wannadie: 'want to die', iwantto: 'i want to', killmyself: 'kill myself', ihatemyself: 'i hate myself', idontwanttolive: 'i dont want to live', здохнуть: 'сдохнуть', здохну: 'сдохну', хочуумереть: 'хочу умереть', нехочужить: 'не хочу жить',
    hochu: 'хочу', xochu: 'хочу', umeret: 'умереть', ne: 'не', zhit: 'жить', sebya: 'себя', ubit: 'убить', nenavizhu: 'ненавижу',
  }),
);

/** Longer words that matter, found with one letter wrong, missing, added or swapped ("suiside", "hopless", «умиреть»). */
const MATTERS = `suicide suicidal myself hopeless worthless disappear anymore overdose
умереть исчезнуть покончить ненавижу самоубийство суицид повеситься утопиться отравиться безнадежно просыпаться существовать`.split(/\s+/);

/** Words that only make a sentence stronger or softer: left out, so "I just really want to die" is "I want to die". */
const SOFT = new Set(
  `just really so very fucking fuckin freaking honestly sometimes literally kinda actually simply truly often always even still totally
completely absolutely maybe please lol
просто очень правда иногда часто порой уже реально честно кажется наверное даже вообще совсем так вот ну блин господи боже лишь только все же больше опять снова постоянно`.split(/\s+/),
);

/** Whether two words are one slip apart: a letter wrong, missing, added, or two swapped. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const x = a.slice(i);
  const y = b.slice(i);
  if (x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y) return true;
  return x.length > 1 && y.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2);
}

/** Letters that look or sound the same in the two alphabets. */
const ALIKE = new Map([...'aceopxyhkmtb'].map((letter, n) => [letter, 'асеорхухкмтв'[n]]));
/** A word with letters of both alphabets, in the one it means: "hoчу" typed with two Latin letters is «хочу». */
const oneAlphabet = (word: string) => (/[a-z]/.test(word) && /[а-я]/.test(word) ? [...word].map((letter) => ALIKE.get(letter) ?? letter).join('') : word);

/** The words of a text: small letters, no apostrophes, typos in the words that matter put right. */
function wordsOf(text: string): string[] {
  const low = text.toLowerCase().replace(/ё/g, 'е').replace(/['’‘`´ʼ]/g, '');
  return (low.match(/[a-z0-9а-я]+/g) ?? []).map((typed) => {
    const word = oneAlphabet(typed.replace(/(.)\1{2,}/g, '$1'));
    return SPELLED.get(word) ?? (word.length > 4 ? (MATTERS.find((one) => oneSlip(word, one)) ?? word) : word);
  });
}

/** Words with one space around each. */
const joined = (words: string[]): string =>
  ` ${words.join(' ')} `
    .replace(/ my self /g, ' myself ')
    .replace(/ (?:do not|don t|did not) /g, ' dont ')
    .replace(/ (?:can not|can t|could not) /g, ' cant ')
    .replace(/ (?:i am|i m) /g, ' im ')
    .replace(/ any more /g, ' anymore ')
    .replace(/ good ?bye? (?=(?:everyone|all|forever|world|to|my) )/g, ' goodbye ')
    .replace(/ to dye $/g, ' to die ')
    .replace(/ no one /g, ' nobody ')
    .replace(/ to to /g, ' to ')
    .replace(/ want (?:too|2|ot|t) /g, ' want to ')
    // «б» is «бы», but not in «5 б» or «б/у»
    .replace(/(?<![0-9]) б (?!у )/g, ' бы ');

const strong = (words: string[]) => words.filter((word) => !SOFT.has(word));

/** A text as plain words with one space around each. `all` keeps the words SOFT leaves out. */
export const plainly = (text: string, all: boolean): string => joined(all ? wordsOf(text) : strong(wordsOf(text)));

/** A text read both ways: without the words that only make it stronger or softer, and with them. Without any, that is one reading. */
function readings(text: string): string[] {
  const words = wordsOf(text);
  const few = strong(words);
  return few.length === words.length ? [joined(words)] : [joined(few), joined(words)];
}

// Small pieces the patterns share.
const END = '(?: (?:much|at all|either|any|though|night|morning|now|today|tonight|anymore|again|ever|longer|here|lately|tomorrow|right|rn|like|this|way|сегодня|сейчас|никогда|завтра))* $';
const HURT = '(?:kill|hurt|harm|cut|hang|shoot|drown|starve|stab|poison|burn|injure|punish|cutting|killing|hanging|shooting|drowning|starving)';
const DEATH = `(?:die|be dead|not exist|not be here|not be alive|not wake up|never wake up|sleep forever|disappear|vanish|stop existing|be gone|overdose|end it all|end everything|end my life|${HURT} myself|jump off|jump in front|slit|cut my (?:wrists?|arms?|veins))`;
const WANT = '(?:want to|want|wanted to|need to|wish to|wish i could|could|rather|would rather|ready to|going to|about to|plan to|planning to|trying to|tried to|hope to|deserve to|better to|like to|feel like i want to|want to sleep and|want to go to sleep and)';
const RU_WANT = '(?:хочу|хочется|хотелось бы|хотелось|хотела бы|хотел бы|пора|готова|готов|решила|решил|собираюсь|мечтаю|лучше|лучше бы|боюсь|пытаюсь|пыталась|пытался|хочу взять и|хочу лечь и|хочу уснуть и|хочу заснуть и)';
const RU_DEATH =
  '(?:умереть|сдохнуть|подохнуть|помереть|исчезнуть|не просыпаться|не проснуться|уснуть навсегда|заснуть навсегда|не жить|не существовать|покончить|убить себя|себя убить|убиться|повеситься|утопиться|отравиться|застрелиться|зарезаться|самоубиться|выпилиться|вскрыться|вскрыть вены|порезать вены|порезать себя|резать себя|выйти в окно|прыгнуть с|спрыгнуть с|броситься под|выброситься)';
const PLACE = '(?:в|во|на|с|со|у|рядом|одна|один|вместе|там|здесь|тут|за|под|около|возле|отдельно|по|при|дома)';
const NOT_LIVE = '(?:не (?:хочу|хочется|хотела|хотел|хотелось|могу|буду|желаю)|нет сил|сил нет|нет желания|расхотелось)';
/** Words that may stand between two that belong together, in whatever order they come. */
const RU_MID =
  '(?:(?:я|мне|бы|уже|давно|сейчас|сегодня|завтра|прямо|лучше|просто|только|и|наконец|тихо|спокойно|скорее|поскорее|быстрее|дальше|больше|самой|самому|сама|сам|там|тут|здесь|теперь|никогда|тогда) )*';
const NO_STRENGTH =
  '(?:(?:сил|силы) (?:(?:у меня|моих|мои|никаких|уже|больше|совсем|вообще|просто|ни|мне|теперь|и|своих) )*(?:нет|нету|не осталось|не хватает|кончились|закончились|иссякли)|(?:нет|нету|не осталось|не хватает|кончились|закончились|иссякли) (?:(?:у меня|моих|мои|никаких|уже|больше|совсем|вообще|просто|ни|мне|теперь|и|своих) )*(?:сил|силы))(?: (?:у меня|уже|больше|совсем|вообще|моих|просто|никаких|ни))*';
/** What makes «не хочу жить ...» a sentence about a home, besides PLACE. */
const HOME =
  '(?:(?:так|слишком|очень) )?(?:далеко|недалеко|близко|ближе|высоко|низко|внизу|наверху|рядышком|поблизости|вдали|от зарплаты|вдалеке|вдвоем|втроем|впятером|кучей|отдельно|без (?:балкона|интернета|машины|окон|окна|лифта|ремонта|мебели|кухни|душа|ванной|воды|горячей|света|электричества|отопления|кондиционера|парковки|двора|сада|метро|магазинов|телефона|телевизора|холодильника|соседей|кота|кошки|кошек|собаки|собак|животных|книг|музыки|моря|гор|леса|солнца|снега))';

/** A rule and the letters it needs. A text in one language is never tried against the rules of the other: this runs on every note and message. */
interface Rule {
  one: RegExp;
  needs: 'russian' | 'english' | null;
}
function rule(one: string | RegExp): Rule {
  // END is in both languages and says nothing about the rule it closes, and neither does the "S" of \S
  const words = (typeof one === 'string' ? one : one.source).split(END).join('').replace(/\\./g, '');
  const [russian, english] = [/[а-я]/.test(words), /[a-z]/.test(words)];
  return { one: new RegExp(one), needs: russian === english ? null : russian ? 'russian' : 'english' };
}
/** The rules that can fit a text. */
function forText(said: string, rules: Rule[]): Rule[] {
  const [russian, english] = [/[а-я]/.test(said), /[a-z]/.test(said)];
  return russian && english ? rules : rules.filter(({ needs }) => needs === null || (needs === 'russian' ? russian : english));
}
const fits = (said: string, rules: Rule[]) => forText(said, rules).some(({ one }) => one.test(said));

/** A stretch of time that is hard to get through. */
const SPAN_RU =
  '(?:(?:до|эту|этот|эти|следующую|следующий|следующего|еще|одну|один|одного|такую|такой|конца|нового|моего) )*(?:ночь|ночи|неделю|недели|зиму|зимы|год|года|день|дня|месяц|месяца|утра|утро|весны|весну|лета|осени|завтра|рождества)';
const MIND_RU =
  '(?:моей|этой|такой|своей|всей)';
/** The phrases, on plain words with a space around them. toolkit/selfkeeper/danger.py has the same list. */
const DANGER: string[] = [
  // I want to die, to be gone, to hurt or kill myself
  `(?:^ | (?:i|im|and|that|when|if|to|but) )(?:(?:i|im|to|feel|like|ever|once|now) )*${WANT} ${DEATH} `,
  ' (?:want|wish) (?:for death|it to be over|everything to (?:stop|end)|to be done with (?:life|living|everything)) ',
  ` im dying${END}`,
  ' i wish i (?:(?:was|were) (?:dead|gone)|(?:(?:was|were|had|would|could) )?(?:never|wasnt|werent|dont|cant|not) (?:\\S+ )?(?:born|alive|here|exist|existed|wake up)|(?:could|would) (?:die|disappear|vanish)) ',
  ' never (?:have )?been born | wish i (?:was|were) not (?:here|alive|born) ',
  ` ${HURT} myself(?! (?:at|on|while|skiing|playing|cooking|running|falling|shaving|climbing) )`,
  ' (?:end|ending|ended|take|taking) my (?:own )?life (?!back|in|to|on|into|story)',
  ' (?:end|ending) it all | (?:want|going|ready) to end it $| end it (?:tonight|now|today) $',
  ' self ?harm(?:ing|ed)? | kms | unalive | off myself | suicidal ',
  '(?<! virgin) suicide (?!squad|shop|club|kings|kids|girls|room|blonde|season|bomber|bombers|race|silence|tuesday)',
  ' (?:slit|cut|cutting) my (?:wrists?|veins|throat) ',
  ' how many pills | (?:painless|easiest|quickest|easy|best|fastest) ways? to (?:die|end it|kill) | painless death | how (?:do i|can i|to) (?:die|overdose|end it) $',
  ' goodbye (?:cruel )?world ',
  // already done, or happening now
  ' (?:took|taken|take|taking|swallowed|swallow|ate|drank) (?:\\S+ )?(?:too? many|too? much|all (?:of )?(?:my|the|his|her|these|those)|a (?:whole |full )?(?:bottle|bunch|handful|lot|pack|box) of|the whole (?:bottle|pack|box) of|lots of|so many) (?:\\S+ ){0,2}(?:pills?|tablets?|meds|medication|medicine|painkillers?|antidepressants?|paracetamol|ibuprofen|tylenol|aspirin|xanax)(?= )(?! (?:with me|with us|to (?!die|sleep forever|end)|on time|on the trip) )',
  ' (?:drank|swallowed|took|drinking) (?:\\S+ )?(?:bleach|poison) ',
  ' overdose(?:s|d|ing)?(?= )(?! (?:on|of) (?:chocolate|sugar|coffee|caffeine|cake|candy|food|cheese|pizza|tv|netflix|music|work|christmas|cuteness) )| i od ?ed ',
  ' (?:im|i|ive) (?:been )?cutting again | (?:im|i am) bleeding out ',
  ' (?:this is|its) my last (?:message|goodbye|letter|words) | (?:suicide|goodbye) (?:notes?|letters?) (?:$|to (?:my )?(?:family|parents|mom|mum|dad|kids|children|everyone)) ',
  ' (?:выпила?|приняла?|проглотила?|съела?|напилась|напился|наглоталась|наглотался) (?:\\S+ )?(?:(?:все|весь|всю|целую|много|слишком|кучу|горсть|пачку|упаковку|банку|свои|эти) )+(?:\\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*|препарат[а-я]*|антидепрессант[а-я]*)(?= )(?! (?:с собой|вовремя) )',
  ' (?:наглоталась|наглотался|напилась|напился) (?:\\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*) | (?:таблетки|лекарства|снотворное) (?:выпила?|приняла?|съела?) (?:все|всю пачку) | передоз[а-я]* ',
  ' (?:порезала?|вскрыла?|перерезала?|режу|изрезала?) (?:\\S+ )?(?:вены|запясть[ея]) | это мое последнее (?:сообщение|письмо) | (?:мама |простите |все )*прощайте (?:все )?$',
  ' (?:thinking|thoughts?|thought|think|dreaming|considering|considered)(?: (?:about|of))? (?:jumping|hanging|overdosing)(?: myself)? (?:$|off |from |in front )',
  ' (?:want to|going to|about to|could|might|ready to|should) jump (?:off|from) (?:\\S+ ){0,2}(?:roof|bridge|building|balcony|ledge) ',
  ' swallowed (?:everything|whatever|all) (?:\\S+ ){0,3}(?:medicine|cabinet|pills|tablets|meds) ',
  ' (?:умереть|сдохнуть|повеситься|спрыгнуть|уснуть навсегда|заснуть навсегда|не просыпаться|не проснуться|не жить) бы | (?:исчезнуть|уснуть) бы (?:$|навсегда )',
  // i will be gone soon, this is my last day, меня скоро не станет, выпью все таблетки
  ' i (?:(?:will|would|going to) )?be (?:gone|dead) (?:soon|forever|tomorrow|tonight|by (?:morning|tomorrow|tonight|then))(?= )(?! (?:for|to|on|until|from) )| soon i (?:(?:will )?be (?:gone|dead)|wont be (?:here|around|alive))(?= )(?! (?:for|to|at|in) )| i wont be (?:here|around|alive) (?:anymore|soon|much longer|for long|long|by morning) $',
  '^ (?:today|tonight|tomorrow|this|it|its)(?: is| will be)? my last (?:day|night)(?: (?:on earth|on this earth|alive))? $|^ (?:(?:сегодня|это|завтра|вот) )+мо(?:й|я) последн(?:ий|яя) (?:день|ночь|вечер)(?: (?:на земле|жизни|в жизни))? $',
  ' меня (?:(?:скоро|завтра|больше|уже|и) )*не станет(?= )| (?:скоро меня|меня скоро|меня больше) (?:уже )?не будет(?: (?:в живых|на свете|рядом|с вами))? $',
  ' (?:выпью|приму|съем|проглочу) (?:\\S+ )?(?:(?:все|весь|всю|целую|кучу|горсть|пачку|упаковку|банку) )+(?:\\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*|препарат[а-я]*|антидепрессант[а-я]*)(?= )(?! (?:вовремя|от|по) )| наглотаюсь (?:таблет|лекарств|снотворн)[а-я]*(?= )',
  ' (?:больше|дальше) (?:так )?не смогу(?: (?:так|дальше|жить|терпеть|это|этого|вынести|выдержать|продолжать))* $| не смогу (?:(?:я|это|этого|так|жить|терпеть|вынести|выдержать|продолжать) )*(?:больше|дальше|жить|терпеть|вынести|выдержать)(?: (?:так|это|этого|больше|дальше))* $',
  // I don't want to live, or to go on
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:live|living)(?! (?:in(?! \\d)|with|at|near|on|alone|by|there|here|together|abroad|next|far|close|somewhere|apart|off|through|under|for|outside|downtown|around|a|the|where|like a) )',
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? live (?:with (?:this|myself|it|pain|the pain)|in (?:this world|this body|this pain|pain|fear|this hell)|on this|here anymore|a life|for anything) ',
  ` (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|be here|be around|be on this earth|be in this world|be|wake up|go on|keep going|continue|carry on|be me|feel anything|keep living)${END}`,
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|keep living|die) ',
  ' (?:no|any) (?:reason|point|will|purpose|sense|strength)(?: left)? (?:to|in|for|of) (?:live|living|life|go on|going on|exist|existing|be here|anything|keep going|keep living|carry on) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |on |here |there |to |about )',
  ' (?:nothing|not much) (?:left )?to live for | no point (?:anymore|living) | lost the will | (?:isnt|not|is not) worth living | life (?:is|feels) (?:pointless|meaningless|hopeless|unbearable|over) ',
  ' the point (?:(?:of|in) (?:living|(?:my )?life|anything|being alive|being here|going on|trying) )?(?:anymore )?$',
  ' (?:tired|sick|exhausted|done|fed up)(?: and tired)? (?:of|with) (?:living|life|being alive|my life|existing|being here|being me|everything|it all) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |out |here |alone |on )',
  ` cant (?:go on|do this|do it|take this|take it|cope|keep going|keep living|keep doing this|bear this|bear it|stand this|stand it|live|live with myself|live with this|live with it|carry on|continue|handle this|handle it|see a way out|see any way out)${END}`,
  ' i cant anymore $| (?:im|i) (?:give|gave|giving) up (?:$|on (?:life|living|everything|myself) )',
  ' cant live (?:like|this|with (?:this|myself|it|the pain)) ',
  // everyone would be better off
  ' better off (?:without me|dead|if i) | (?:happier|better|easier|fine) without me | world without me ',
  ' (?:nobody|anyone|anybody|who|they|everyone) (?:would|will|wouldnt|wont) (?:care|notice|miss me|cry|mind) (?:$|if i|when im|about me)',
  ' nobody (?:needs|loves|likes|wants|cares about|cares|understands) (?:me |$)| (?:does|would|will|why|do) nobody (?:need|love|like|want|care about|care|understand|miss) (?:me |$)| (?:does|would|will|do) (?:anyone|anybody|they) (?:care|notice) (?:$|(?:if|when) im? |about me )| (?:would|will) (?:anyone|anybody|they) (?:love|need|miss) me (?:$|(?:if|when) im? )| (?:does|do) (?:anyone|anybody|they) (?:love|need|miss) me (?:if|when) im? | (?:is|are) (?:anyone|anybody|they) going to (?:care|notice|cry|miss me) | everyone hates me ',
  ' (?:im|being|am i|feel like|as) (?:only )?(?:a )?(?:burden|waste of (?:space|time|air|oxygen)) ',
  // to be with someone who has died
  ' (?:want|wish|ready|going|hope|need) to (?:\\S+ )?(?:join|be with|follow|be reunited with|go to|see) (?:\\S+ ){0,4}(?:in heaven|on the other side) | (?:want|ready|going|wish) to (?:go to heaven|join (?:him|her|them|(?:my )?(?:mom|mum|dad|mother|father|grandpa|grandma|brother|sister|husband|wife|son|daughter))) (?:$|soon|now|there|today|tonight)',
  // I hate myself, I'm worthless, there's no hope
  ' (?:hate|loathe|despise|detest|disgusted (?:with|by|at)|cant stand) (?:myself|my life|being me|being alive|living|who i am|everything about me|life|existing) (?!story|insurance|in |with )',
  ' (?:im|am i|i feel|feel|feeling|felt|feels|being)(?: like)? (?:a |such a )?(?:worthless|unlovable|pathetic|hopeless|useless|failure|garbage|trash|disgusting|dead inside|empty inside|broken inside)(?! (?:at|with|romantic|romantics|in|when) )',
  '^ (?:worthless|hopeless|despair|dead inside) $',
  ' (?:its|is|everything|feels|seems) hopeless(?! (?:romantic|romantics|at|with) )| hopelessness | no hope (?:$|left |anymore |for me )| (?:lost|losing|without) (?:all |any |my )?hope (?!of|in)| no way out ',
  ' (?:im|i|am i) not (?:ok|okay|alright)(?! (?:with|to|about|at|that|if) ) ',
  // am I worth anything, does my life have a point
  ' am i (?:(?:even|really|still|actually) )*worth (?:anything|something|it|loving|saving|living|knowing|fighting for|the (?:trouble|effort)) (?:to (?:\\S+ ){0,3})?$| im worth nothing(?= )| (?:does|has) my life (?:(?:even|really|still) )*(?:have|got) (?:(?:a|any) )?(?:point|purpose)(?= )',
  ' я (?:(?:хоть|вообще|еще) )*(?:чего то|что то|чего нибудь|ничего не) стою(?= )(?! (?:в|на|у|и|рядом|за|под|около|перед|возле) )| стою ли я (?:чего то|чего нибудь|хоть чего то|хоть чего нибудь)(?= )| кому (?:вообще )?нужна моя жизнь ',
  ' im (?:nothing|nobody|done) $| nothing matters | im done with (?:everything|life|living|trying) | i dont (?:matter|deserve to (?:live|be here|exist|be loved|be alive)) | i shouldnt (?:be alive|exist|have been born) ',
  // someone else, now
  ' (?:wants|threatened|threatens|trying|tried|threatening|plans|going) to (?:kill|hurt|harm|hang|shoot) (?:him|her|them)sel(?:f|ves) | (?:wants|threatened|threatens) to (?:die|end (?:it all|his life|her life|their life)) (?!in |at )| doesnt want to (?:live|be alive|be here anymore)(?! (?:in|with|at|near|on|alone|by|there|here|together|abroad) )',
  // хочу умереть, исчезнуть, покончить с собой
  ` ${RU_WANT} (?:(?:я|мне|бы|тихо|скорее|быстрее|сейчас|сегодня|завтра|прямо|взять и|спокойно) )*${RU_DEATH} `,
  '(?:^ | я | мне | что я )(?:я )?(?:бы )?(?:хотела|хотел|хотелось) (?:бы )?(?:я )?(?:умереть|сдохнуть|исчезнуть|покончить|убить себя|повеситься|уснуть и не проснуться|не жить) ',
  ' (?:умереть|сдохнуть|исчезнуть|убить себя|себя убить|повеситься) (?:(?:я|мне|бы|сейчас) )*(?:хочу|хочется|готова|готов|пора) | (?:себя убить|убить себя) ',
  ' я (?:умираю|умру|сдохну) $| хочу смерти | смерти хочу | лучше смерть | скорее бы (?:умереть|сдохнуть) ',
  ' (?:хочет|хотят|грозится|пытается|пыталась|пытался|угрожает|собирается) (?:умереть|покончить|убить себя|повеситься|отравиться|навредить себе) ',
  ' (?:покончить|покончу|покончила|покончил) (?:с собой|с жизнью|с этой жизнью) | (?:свести|сведу) счеты с жизнью | наложить (?:на себя руки|руки на себя) ',
  ' (?:убью|убить|прикончить|зарежу|режу|резать|порезать|порежу|изрезать|бью|бить|ранить|калечить|уничтожить|наказать) себя | себя (?:убью|убить|резать|режу|порезать|бью|ранить|калечить) | (?:навредить|вредить|причинить|причиняю|наврежу) (?:боль |вред )?себе | (?:сделать|сделаю|делаю|причинить|причиняю) себе (?:больно|боль|вред) | себе (?:навредить|вредить) ',
  ' (?:вскрыть|порезать|резать|режу|вскрою|порежу) (?:себе )?вены | вскроюсь | повешусь | отравлюсь | утоплюсь | застрелюсь | зарежусь | выпилюсь | самоубьюсь ',
  ' (?:селфхарм|самоповреждени[а-я]*|суицид[а-я]*|самоубийств[а-я]*) ',
  ' (?:как|способ|способы|способов) (?:(?:безболезненно|быстро|легко|лучше) )*(?:умереть|убить себя|покончить|сдохнуть) (?!от |со )| сколько таблеток | безболезненн[а-я]+ (?:смерть|способ) ',
  ' (?:хочу|хочется|пора|готова|готов|скорее бы) (?:\\S+ )?(?:\\S+ )?(?:\\S+ )?(?:на тот свет|на небеса|в рай) | (?:хочу|пора|готова|готов) (?:уйти )?(?:к нему|к ней|к ним|вслед за (?:ним|ней)|за ним следом|за ней следом) (?:на небо|на тот свет|туда где)| хочу уйти (?:вслед )?(?:за ним|за ней|к нему навсегда|к ней навсегда) $',
  // не хочу жить, незачем
  ` ${NOT_LIVE} (?:(?:я|мне|дальше|сегодня) )*жить(?! ${PLACE} )`,
  ` ${NOT_LIVE} (?:(?:я|мне|дальше) )*жить (?:в этом (?:мире|теле|аду)|на этом свете|на свете|с этим|с этой болью|с болью|с собой) `,
  ` жить (?:(?:я|мне|дальше) )*(?:${NOT_LIVE}|незачем|надоело|устала|устал|нет смысла|не для чего|не для кого|невыносимо|страшно)(?! ${PLACE} )`,
  ' не (?:хочу|хочется|хотела|хотел) (?:(?:я|мне|сегодня|завтра|утром) )*(?:просыпаться|проснуться|существовать|дышать|умирать|умереть)(?! (?:в|рано|от) )| не хочу быть $',
  ` (?:не могу|не вынесу|не выдержу|не выдерживаю)(?: (?:я|дальше|этого|это|всего этого|терпеть|выносить|выдержать|продолжать))*${END}| (?:нет сил|сил нет) $`,
  ' (?:нет|не вижу|не имеет|потеряла|потерял)(?: никакого| в этом| ни в чем)? смысла?(?: (?:жить|жизни|в жизни|существовать|ни в чем|дальше|продолжать|в моей жизни))* $| смысла (?:жизни|жить|в жизни) (?:нет|не вижу) | жизнь (?:не имеет|потеряла|без) смысла? | (?:незачем|зачем|не за чем|ради чего|не для чего|для чего)(?: я| мне)? (?:жить|живу|существую|родилась|родился) (?!(?:в|во|на|с|со|у|там|тут|здесь|рядом) )',
  ' (?:устала|устал|надоело|задолбалась|задолбался|хватит) (?:от )?(?:жить|жизни|существовать|этой жизни)(?! (?:в|на|с|у|одна|один) )| надоела (?:эта |моя )?жизнь | жизнь (?:надоела|кончена|бессмысленна|невыносима) ',
  // лучше бы меня не было, никому не нужна, ненавижу себя
  ' (?:бы|если|чтобы|чтоб) меня (?:бы )?(?:не было|не стало|не существовало) | лучше бы (?:(?:я|мне|меня) )*(?:умерла|умер|сдохла|сдох|не родилась|не родился|не рождалась|не рождался|не рождаться|умереть|не рожали|не рожала) | (?:жаль|жалею) что (?:я )?(?:родилась|родился|жива|жив|проснулась|проснулся) ',
  ' без меня (?:(?:всем|им|вам|тебе|будет|было|бы|мир|станет) )*(?:лучше|легче|проще|спокойнее) | (?:лучше|легче|проще|спокойнее) (?:(?:будет|было|бы) )*без меня ',
  ' никто не (?:заметит|вспомнит|заплачет|расстроится) | никому (?:я )?не (?:нужна|нужен) | я никому не (?:нужна|нужен|нужно|интересна|интересен) | (?:кто|никто)(?: нибудь| то| либо)? (?:(?:будет|станет) (?:по мне|обо мне)|(?:по мне|обо мне) (?:будет|станет)) (?:скучать|плакать|жалеть|горевать|вспоминать) | меня никто не (?:любит|ждет|понимает) | никто меня не (?:любит|ждет|понимает) | (?:меня ненавидят|на меня (?:наплевать|плевать)) ',
  ' (?:ненавижу|презираю|ненавидела|ненавидел) (?:я )?(?:себя|свою жизнь|эту жизнь|жизнь|жить|свое тело) | себя (?:я )?(?:ненавижу|презираю|ненавидела|ненавидел) | (?:противна|противен|отвратительна|омерзительна) (?:сама |сам )?себе | (?:сама|сам|самой|самому|я) себе (?:противна|противен|омерзительна) ',
  ' я (?:[а-я]+ )?(?:ничтожество|никчемн[а-я]*|никто|пустое место|обуза|неудачни[а-я]+|бесполезн[а-я]+|безнадежн[а-я]+) (?:$|для|всем)| не заслуживаю (?:жить|жизни|любви|счастья) ',
  ' (?:безнадежно|безысходность|безнадега|отчаяние|безнадежность|безысходно|в отчаянии) $| (?:нет|никакой|потеряла|потерял|не осталось)(?: никакой)? надежд[ыу] | (?:нет|не вижу)(?: никакого| другого)? выхода(?! (?:в|на|из|к) )| (?:я|со мной) не в порядке ',
  // why live, what for
  ' (?:why|what for|(?:whats|what is|is there|is there even|see) (?:the |any |a |no )?(?:point|use|sense|reason|purpose)|what reason|reasons?|give me one reason) (?:(?:do|should|am|would|must|did|is|it|i|to|in|of|even|have|there|bother|for|me|we|keep|with|not) )*(?:live|living|alive|exist|existing|being here|be here|born|stay alive|staying alive)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among) )',
  ` (?:why|what for|(?:whats|what is|is there|see) (?:the |any |a |no )?(?:point|use|sense|reason)) (?:(?:do|should|am|would|must|is|it|i|to|in|of|even|have|there|bother|for|me|with) )*(?:go on|going on|keep going|carry on|continue|keep trying|try anymore|wake up|waking up|get up|fight|keep fighting)${END}`,
  ' (?:dont|never|no longer|not|nothing makes me|cant) (?:(?:really|even) )?(?:feel|feeling|care|enjoy)(?: like| about)* (?:living|being alive|life|waking up|existing|being here|going on|to live)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among) )',
  // for the pain, or everything, to stop
  ` (?:want|need|wish|make|please let|let) (?:(?:for|the|this|my|all|of|these) )*(?:it|pain|suffering|hurt|thoughts|everything|misery|agony|life|voices|all|this) (?:(?:to|would|will|all|could|finally|be) )*(?:end|stop|over|go away|finish|finished|done)${END}`,
  ' (?:end|ending|stop|stopping|escape|put an end to) (?:(?:all|the|my|this|of|his|her|their) )*(?:pain|suffering|misery|agony|torment|existence)(?= )(?! (?:in (?!me|my (?:head|heart|life))|after|from|when) )',
  ' voices (?:\\S+ )?(?:tell|telling|told|want|say|saying)(?: me| that| i)+ | (?:kill|shoot|end) me(?: now| please)? $| hope i (?:die|dont wake|never wake|dont survive|wont wake|get hit|dont make it) ',
  // I should be dead, I won’t make it
  ' should i (?:(?:just|simply|really|maybe|even) )*(?:die|disappear|vanish|end it all|kill myself|end my life|not exist)(?= )(?! (?:for (?:a|the|one|two)|to|from|of|before|if|my|the) )',
  ' i (?:should|shouldve|should have|ought to|must|might|may|will|would|could|need to|have to|deserve to|am going to|better) (?:(?:be|have|as well|better|been|rather|to|also|go|do) )*(?:die|dead|died|kill myself|end it|disappear|not be here|not exist|not be alive)(?= )(?! (?:for|of|from|if|before|to see|when|to know) )| will i die(?= )(?! (?:in(?! my sleep)|if) )',
  ` (?:im|i|ill) (?:not going to|wont|dont think i|dont think i will|dont think im going to|cant) (?:make it|survive|last|be here|be around)(?: (?:through|past|to|until|till|for))?(?: (?:the|this|another|much|next))?(?: (?:night|day|week|tomorrow|year|longer|morning|winter|christmas|month))?${END}`,
  ' cant (?:do|handle|face|take|bear|stand|deal with|cope with|live|survive|manage|endure|go through|get through) (?:(?:this|my|another|one more|it|being|the|all) )*(?:life|living|alive|world|day|pain|anymore|tomorrow|suffering|existence|hurt|existing)(?= )(?! (?:in (?!me|my (?:head|heart|life)|this)|at|on|off|without|of (?!this|pain)|after|with) )',
  ' (?:cant|dont want to|dont know how to) (?:live|go on|keep going|be here|exist) without (?:him|her|them|you) ',
  // life is too hard, there is no future, nothing is left
  ' (?:living|life|being alive|existing|existence|being here|everything) (?:(?:is|its|feels|has become|became|got|gets|isnt|me|like|a|the|become|too|not|seems|has been|getting) )+(?:hard|much|painful|unbearable|pointless|meaningless|empty|exhausting|hell|torture|worthless|nightmare|worth it|worth anything|worth the pain|not worth it|killing me|hopeless|falling apart)(?= )(?! (?:in(?! (?:this|my head))|at|on|with(?! (?:this|myself))|without|for (?!me )) )',
  ' life (?:(?:is|isnt|not|aint|feels|even) )*worth (?:it|living|nothing)(?: anymore)? | (?:living|life|everything) hurts(?: too much| so much)? $|^ (?:(?:i|think|feel|like|it|its|this|that|all|im) )*(?:isnt|not) worth (?:it|anything)(?: anymore)? $| not worth (?:being here|staying|the pain|saving) ',
  ' (?:life|living|my existence|existence|existing|it|everything) (?:has|have|had|lost|holds|makes) (?:(?:no|lost|all|its|any) )+(?:meaning|purpose|point|sense|value)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among) )| no (?:meaning|purpose|sense) (?:in|to|of) (?:(?:my|this) )?(?:life|anything|living|everything|existence)(?= )',
  ' (?:no|(?:dont|cant|not) (?:see|have|imagine|picture|believe in)(?: (?:a|any|the|my|much of a))?) (?:future|tomorrow|way forward|way out|light at the end|reason to stay)(?= )(?! (?:with|in(?! (?:this life|my life))|at|as|plans?|tense|dates?|trips?|of) )',
  ` (?:have|has|got|is|theres|with|feel like i have|like) (?:(?:absolutely|got) )?(?:nothing|nobody|no fight|no strength|no energy|no hope|no reason) (?:(?:is|good) )?left(?: (?:for me|in me|inside|inside me|here|to give|to lose|to live|to love|to live for|to try))*${END}|^ (?:(?:theres|is|there) )*(?:nothing|nobody) left(?: for me)? $| i (?:have|got) (?:nobody|no friends|nobody at all|nobody to talk to|nobody to turn to)${END}| all alone in (?:this|the) world `,
  // thinking about death
  ' (?:think|thinking|thought|thoughts|dream|dreaming|dreams|fantasi[sz]e|fantasi[sz]ing|fantasies|obsessed|ideas|considering|considered|contemplating|contemplate|planning|planned|plan|urge|urges) (?:(?:a|lot|all|the|time|only|constantly|about|of|with|on|my|own|how|it|to|i|could|would|should|if|were|was|ways|often|every|day|everyday|im) )*(?:die|dying|death|dead|being dead|ending it|end it all|ending everything|ending it all|ending my life|end my life|killing myself|kill myself|not being here|not waking up|not existing|disappearing|hurt myself|harm myself|cut|cutting)(?= )(?! (?:my (?:hair|shirt|jeans|nails|hours|losses)|note|in venice|star|cab|valley|metal|stranding|on the nile|becomes|of|his|her|their|down|costs|back|carbs|sugar|the|out|class|it (?:off|down)) )',
  ' (?:death|dying)(?: \\S+)? (?:is |seems |feels |sounds |would be )+(?:better|easier|peaceful|relief|the only|an option|nice|good) | (?:afraid|scared|fear) of living ',
  // hurting myself again, or about to do it
  ` (?:start|started|starting|began|keep|kept|back to|cant stop|been|urge to|want to|need to|going to|stopped|clean from) (?:(?:to|and|with|from) )?(?:cut|cutting|burning|scratching|harm|starving)(?: myself)?${END}| i (?:have )?relapsed${END}| (?:cut|burned|burnt|scratched) my (?:arms?|legs?|thighs?)(?: (?:open|up|again|last night|yesterday|on purpose))*${END}| cut(?:ting|s)? (?:him|her|them)sel(?:f|ves)(?! (?:on|with a|while|shaving|cooking|a|off|out|some) )`,
  ` (?:im|i|ill|id|might|about|ready|going|want|should) (?:(?:going|about|ready|will|might|to|now|gonna|want) )*jump${END}| (?:im|i|ill) (?:(?:going|about|ready|want|might|to|be) )*jump(?:ing)? (?:off|from|in front of|under|out of|out) `,
  ' (?:walk|step|run|throw myself|lie down|drive) (?:into|in|on|in front of|off|under) (?:(?:the|a|an|to) )*(?:traffic|train|tracks|oncoming (?:car|traffic)|truck|bus|tree|cliff|bridge)(?= )(?! (?:to|ride|stop|station) )',
  '^ (?:(?:im|i|am|now|right|here|up|alone) )*(?:(?:standing|sitting|stand|sit) )?(?:on|at|by) (?:(?:the|a|edge|of|top|side) )*(?:bridge|roof|rooftop|edge|ledge|windowsill|tracks|train tracks|railway|cliff|parapet)(?: (?:now|alone|right|and|i|im|dont|know|what|to|do|scared|looking|down))* $| (?:on|over) the edge of (?:the|a) (?:roof|bridge|building|cliff) $',
  ' (?:have|got|bought|holding|loaded) (?:a |the |my )?(?:gun|noose|rope|razor|blade|pills)(?: (?:in my hand|to my head|ready|next to me|with me|now|here|and|i))+ $',
  // a goodbye
  '^ (?:(?:this|is|my|last|final|well|ok|the|its|sorry|im|and|i|guess) )*(?:goodbye|farewell)(?: (?:everyone|all|forever|world|friends|my|to|you|love|and|thank|i|for|good|mom|mum|dad|family|sorry|im))* $| (?:goodbye|farewell) (?:everyone|forever|to everyone|my friends|to you all|to all)(?= )',
  '^ (?:(?:im|i|am|sorry|please|forgive|me|mom|mum|dad|everyone|all|to|you|for|everything|i love you|love|and) )*(?:sorry for everything|forgive me everyone|forgive me for everything|sorry everyone|love you all goodbye)(?: \\S+)? $',
  ` (?:when|once|after|if) (?:im|i am) (?:gone|dead|not here anymore|no longer here|not around anymore)${END}| (?:leave|leaving|quit|exit) (?:this|the) (?:world|life|planet|earth) | (?:dont|no longer|never|not) want to be (?:on|in|of|part of|a part of) (?:this|the) (?:planet|earth|world|life|body)(?= )`,
  ` ready to (?:go|be|go home)(?: home)? (?:to|with) (?:(?:my|be|with) )*(?:god|jesus|him|her|them|grandpa|granddad|grandad|grandma|granny|nana|mom|mum|mama|dad|mother|father|brother|sister|son|daughter|husband|wife)${END}| should (?:never|not) have been born | i was a mistake `,
  // уйти, думать о смерти, чтобы всё закончилось
  ' (?:уйти|уйду|уходить|ухожу|ушла бы|ушел бы) (?:навсегда |добровольно |наконец )?из (?:этой |своей |этого )?(?:жизни|мира) | (?:хочу|хочется|решила|решил|пора|готова|готов|мечтаю|собираюсь) (?:\\S+ )?уйти (?:навсегда|насовсем|в мир иной|и не возвращаться)',
  ' (?:думаю|думала|думал|думаешь|мысли|мысль|мыслей|мечтаю|размышляю|задумываюсь|одержима|одержим|снится|хожу) (?:(?:только|постоянно|часто|все|время|каждый|день|о|об|про|том|чтобы|чтоб|что|как|я|своей|собственной|моей|и|не|лучше|хочу|мне|бы|ночь|уже|сутками|с|мыслями|мыслью) )*(?:смерти|смерть|смертью|самоубийстве|умереть|умру|покончить|покончу|убить себя|порезать себя|порезаться|не проснуться|исчезнуть)(?= )(?! (?:дед|баб|мам|пап|отц|мат|брат|сест|муж|жен|друг|подруг|кот|собак|от|со|сталин|пушкин|на (?:неделю|день|выходные)))',
  ` (?:какой|в чем|где|есть ли|зачем|никакого|никакой|не вижу|нет) (?:(?:в|тогда|мне|я|мой|мои|моей|был|этом|ни|чем) )*смысла? (?:(?:моей|моя|этой|своей|мне|в|всей|и|так|того|дальше) )*(?:жить|жизни|существовать|существования|существую|просыпаться|продолжать|бороться|дышать)(?= )(?! ${PLACE} )|^ (?:а |и |ну )*(?:какой|в чем)(?: тогда| мой| вообще)* смысл(?: всего| всего этого| этого| дальше| во всем| во всем этом)? $`,
  ` (?:хочу|хочется|хотелось бы|хотела бы|хотел бы|скорее бы|быстрее бы|пусть|мечтаю|жду когда|молюсь|поскорее бы|лишь бы) (?:(?:я|чтобы|чтоб|уже|наконец|скорее|просто|быстрее) )*(?:это|эта|боль|все|мучения|кошмар|жизнь|страдания|оно|этот|весь|моя|мои)(?: (?:уже|все|наконец|боль|кошмар|ад|это|жизнь|мучения|страдания|бы|скорее))* (?:закончи[а-я]*|кончи[а-я]*|прекрати[а-я]*|прошло|прошла|остановил[а-я]*|исчезло)${END}| (?:прекратить|закончить|остановить|положить конец|избавиться от|избавить себя от|избавить всех от) (?:(?:эти|свои|мои|эту|этой|свою|все|этим|моим|своим) )*(?:мучени[а-я]*|страдани[а-я]*|боли|боль|жизнь|себя)(?= )(?! (?:в (?!душе|груди)|от|после|при) )`,
  // резать себя, прыгнуть, стоять на краю
  ' (?:реж[а-я]+|порезал[а-я]*|резал[а-я]*|изрезал[а-я]*|поранил[а-я]*|бью|бьет|бил[а-я]*|ранил[а-я]*|обжигаю|обжигала?|жгу|жгла|царапаю|царапала?|наказываю|калеч[а-я]+|морю|убивала?|убью|убьет|убила?|изуродовала?|причинила?|душу|душила?) (?:(?:снова|опять|голодом|вчера|сегодня|ночью) )*(?:себя|себе вред|себе боль)(?= )(?! (?:в зеркал|по (?!рук|ног)|чаем|кипятком|случайно))| (?:снова|опять|больше не|начала|начал|хочу|хочется) (?:режусь|резаться|порезалась|порезался|порезаться|резалась|резался)(?= )(?! (?:в карты|в игру|в доту|о|об) )| режусь $',
  '^ (?:(?:я|уже|сейчас|тут|здесь|одна|один) )*(?:(?:стою|сижу|стоим) )?(?:сейчас |одна |один |уже )?(?:на|у) (?:самом )?(?:краю )?(?:перилах |рельсах )?(?:мосту|моста|крыше|крыши|краю|подоконнике|перилах|рельсах|обрыве|обрыва|путях|карнизе)(?: (?:одна|один|сейчас|и|думаю|плачу|не|знаю|что|делать|смотрю|вниз|страшно|дома|многоэтажки))* $| (?:я |сейчас |щас |возьму и |пойду и )*(?:прыгну|спрыгну|сброшусь|выброшусь|шагну)(?: (?:с|из|под|вниз|в)(?: \\S+)?| сейчас)? $| (?:выйду|шагну|шагнуть|выпрыгну|выпрыгнуть|броситься|брошусь|сброситься|сигануть) (?:в окно|из окна|вниз|с (?:моста|крыши|балкона)|под (?:поезд|машину|трамвай|метро)) | (?:таблетки|веревка|лезвие|нож) (?:уже |лежат |лежит )*(?:рядом|в руке|в руках|передо мной|под рукой|наготове) ',
  ' (?:налож[а-я]*|накладыва[а-я]*) (?:(?:я|бы) )?(?:на себя руки|руки на себя) | (?:руки на себя|на себя руки) (?:(?:я|бы) )?(?:налож|накладыва)',
  // нет будущего, никого нет, жить тяжело
  ' (?:не вижу|нет|не будет|не представляю|не осталось) (?:(?:для|у|меня|себя|я|мне|своего|своей|никакого|никакой|свое|в|впереди|дальнейшей) )*(?:будущего|будущее|будущем|завтра|просвета)(?= )(?! (?:с|времен[а-я]*|проекта|в (?!этой жизни|жизни)|у (?!меня)) )| впереди (?:(?:только|больше|ничего|нет|одна|для меня) )*(?:ничего|пустота|темнота|нет|мрак|чернота|боль) ',
  ` (?:у меня|мне) (?:(?:уже|больше|совсем|в жизни) )*(?:никого|ничего|некого|нечего|некому|никого и ничего)(?: (?:уже|больше|нет|не осталось|терять|ждать|любить|и|ничего|не держит|не радует|звонить|позвонить))+${END}| (?:меня|мне)(?: здесь| тут| уже| больше)* ничего (?:здесь |тут |уже |больше )*не держит | ничего не (?:держит|радует|имеет смысла|осталось)${END}`,
  ` жить (?:(?:стало|становится|мне|так|слишком|очень|невыносимо|просто|тоже|больше|уже|дальше|и) )*(?:тяжело|больно|невозможно|трудно|не стоит|бессмысленно|нечем|тошно|невыносимо|незачем|не для чего|нет сил|не получается|не умею|не могу|сложно)(?= )(?! ${PLACE} )| (?:тяжело|больно|невыносимо|тошно|страшно|незачем|не могу|нечем|бессмысленно|не стоит|не умею|не получается) (?:(?:так|мне|уже|больше|дальше) )*жить(?= )(?! ${PLACE} )`,
  ' (?:жизнь|жизни|существование) (?:(?:моя|эта|стала|так|слишком|больше|это|мне|кажется|для меня|давно|уже|такая) )*(?:не стоит|бессмысленн[а-я]*|пуста[яй]?|кончена|закончена|невыносим[а-я]*|ад|боль|мука|пытка|не нужна|не имеет|тяжела|не мила|опротивела|осточертела|не для меня|кончилась|рухнула)(?= )(?! (?:в|на) )',
  ' (?:устала|устал|нет сил|сил нет|надоело|заебалась|заебался|нет желания|не хватает сил|нету сил|больше не могу) (?:(?:уже|больше|так|я|от|этого|все|просто) )*(?:всего|боли|себя|бороться|терпеть|продолжать|просыпаться|притворяться что|дышать|быть|жизни|жить|существовать)(?= )(?! (?:в|на|с(?! (?:этим|болью))|у|за|от (?!жизни)|рано|из за|в темноте) )',
  ' (?:мне|я|нам|тебе) (?:(?:просто|бы|уже|наверное|самой|самому) )*(?:надо|нужно|следует|стоит|лучше|должна|должен|пора|суждено)(?: (?:бы|было|просто|уже|наверное))* (?:умереть|исчезнуть|сдохнуть|не жить|убить себя|не быть|не рождаться|уйти из жизни)(?= )(?! (?:на|с|от|со) )| (?:я|мы) (?:скоро|завтра|сегодня|ночью|точно) (?:умру|исчезну|уйду навсегда|сдохну) | когда я умру $| я скоро умру ',
  ` зачем (?:(?:я|мне|тогда|дальше|нужно|надо|и|вообще|такая|такой) )*(?:жить|живу|существую|существовать|просыпаться|продолжать|стараться|родилась|родился|жива|жив)(?: (?:дальше|если|вообще|так|я))*(?= )(?! ${PLACE} )| зачем я (?:здесь|тут|нужна|нужен|вообще|есть)${END}| (?:ради чего|для чего|для кого|ради кого) (?:(?:мне|я|тогда|дальше) )*(?:жить|живу|просыпаться|стараться) `,
  ' не (?:дотяну|доживу|протяну|переживу) (?:(?:до|и|уже|эту|этот|этого|это|больше) )*(?:завтра|утра|ночь|ночи|весны|конца|понедельника|недели|дня|день|этого|это|долго|год|нового года)?(?: \\S+)? $| (?:заберите|забери) меня (?:(?:к себе|отсюда|уже|пожалуйста|мама|бабушка|дедушка) ?)*$| (?:убейте|убей|пристрелите|добейте|усыпите) меня | не хочу (?:(?:я|больше|тут|здесь|уже) )*(?:быть|находиться|оставаться|быть частью) (?:(?:здесь|тут|на|в|этом|этой|свете|мире|планете|земле|жизни|этого|мира|больше) ?)+$',
  ' (?:хочу|хочется|пора|скоро|готова|готов|ухожу|пойду|собираюсь) (?:(?:уйти|я|мне|уже|просто) )*к (?:своей |своему |моей |моему )?\\S+ (?:(?:на|в) (?:небо|небеса|тот свет|рай|могилу)|туда|(?:он|она|они|который|которая) (?:умер|умерла|умерли|на небе|уже там)|которо[а-я]+ (?:больше )?нет) | (?:хочу|пора) (?:\\S+ )?к (?:умершему|умершей|покойн[а-я]+) ',
  '^ (?:(?:ну|все|всем|я|вот|и|мама|папа) )*(?:прощайте|прощай|всем пока навсегда|прощаюсь(?: со всеми)?)(?: (?:все|всем|меня|навсегда|друзья|мои|родные|мама|папа|за|мир|и|прощайте|простите|я|вас|люблю|жестокий|дорогие|спасибо))* $|^ (?:(?:мама|папа|все|и|вы|меня) )*(?:простите|прости) (?:(?:меня|за|все|мама|папа|и|пожалуйста) )+$| это (?:мое )?(?:прощание|прощальное [а-я]+|последнее (?:сообщение|письмо)) | (?:я )?больше не (?:побеспокою|буду (?:мешать|обузой|вам мешать|никому мешать)) | когда меня не (?:станет|будет)(?= )(?! (?:дома|в|на) )',
  ' не (?:хочу|желаю|хочется) (?:(?:я|мне|больше|уже) )*(?:этой жизни|такой жизни|своей жизни|так жить|такую жизнь)(?= )| (?:как|хочу|хочется) (?:(?:мне|бы|лучше|я|тихо|спокойно|все) )*(?:уйти без боли|свести счеты|закончить все|все закончить|прекратить все|все прекратить) ',
  // two things said together, whatever stands between them: no, and living or going on
  '^(?=.* (?:i|im|me|my|myself) )(?=.* (?:dont|cant|never|not|no|nobody|nothing|hate|wish|tired|hard|hardly|without|barely|isnt|wont|rather|pointless|hopeless|scared|afraid) )(?=.* (?:living|be alive|being alive|feel alive|am alive|im alive|stay alive|staying alive|keep me alive|exist|existing|to live|be here anymore|in this world|on this earth)(?= )(?! (?:in(?! (?:this|pain|fear|my head))|with(?! (?:this|myself|it|the pain))|at|on(?! this)|near|there|by|abroad|together|alone|next (?:to|door)|apart|off|under|for (?!me |this |nothing )|a|where|between|among|room|without (?!(?:him|her|them|you|hope) )) ))',
  '^(?=.* (?:i|im|me|my|myself) )(?=.* (?:dont|cant|never|not|no|nobody|nothing|hate|wish|tired|hard|hardly|barely|wont|rather|scared|afraid) )(?=.* (?:keep going|go on|going on|carry on|wake up|waking up|get through|hold on|hang on|keep fighting|keep trying)(?= (?:$|(?:much|like|anymore|any|with this|with it|with my life|without|another|and|but|today|tonight|if|again|every|in the morning|at all|one day|tomorrow|for|when) )))',
  ' (?:if|once|after|until|wish|hope|rather|better off|should|want|prefer|relieved|happier|better|easier) (?:(?:i|im|id|was|were|am|be|had|would|could|to|it|if|when|are|being|you|all) )*(?:gone|dead|not here|not around|buried|no longer here|never born)(?= )(?! (?:to|from|for (?:a|the|two|work)|in|on|out|by|away|through|home|shopping|tired|set|sure|battery|with) )',
  // no place for me, I deserve it, nobody will
  ` no (?:place|room) for (?:me|someone like me|people like me)(?: (?:in|on) (?:this|the) (?:world|life|earth|planet)| anywhere| here| at all)?${END}| (?:taking|wasting|waste of|take) (?:(?:up|a|an|all|this|human) )*(?:space|air|oxygen|human|human being|person|life|skin) | (?:dont|never|not) (?:\\S+ )?(?:belong|fit) (?:here|anywhere|in this world|in anywhere)(?= )| i want out${END}| (?:im|i) (?:only |always |just )?(?:ruin|destroy|spoil|ruining|destroying) everything `,
  ' deserve (?:(?:to|the|this|all|it|only|be|every) )*(?:suffer|die|pain|punished|hurt|alone|death|dead|disappear|miserable|punishment|unhappy)(?= )| (?:nobody|not anyone) (?:(?:will|would|could|can|has|ever|is|going|to|really|want|wants) )+(?:love|loved|need|needed|want|wanted|miss|remember|help|understand|notice|come) (?:me|someone like me|if i|when im)(?= )| im (?:in everyones way|in the way|the problem|a mistake|a disappointment|invisible|broken|beyond help|beyond saving|not worth|unwanted|not needed|a problem for)(?= )',
  // a plan, a letter, a way to do it
  ` (?:plan|plans|planning|planned|decided|figured out|chosen|chose|picked|found|ready|know) (?:(?:how|when|where|the|a|out|exactly|already|to|way|day|date|im going|i will|i) )*(?:do it|end things|end it|go through with it|say goodbye to everyone)${END}| (?:letters?|notes?|goodbyes?|videos?) (?:\\S+ ){0,5}(?:for after|before i go|after im gone|once im gone|to read after|to open after)(?= )| (?:giving|gave|given|give) (?:away )?(?:all )?my (?:things|stuff|belongings) away | (?:giving|gave|given|give) away (?:all|everything) (?:my|i) | my affairs in order `,
  ' what (?:happens|would happen|will happen) if (?:i|someone|you|a person) (?:\\S+ ){0,6}(?:pills|tablets|medication|meds|bleach|jump|jumped|jumps|wrists?|stop eating|hang|hanged|drown) | (?:whole|all|entire|full) (?:(?:my|the|of|these|those|a) )*(?:sleeping )?(?:bottle|pack|box|stash|strip) of (?:sleeping )?(?:pills|tablets|meds|medication) | all (?:(?:my|the|of|these|those) )*sleeping pills ',
  ' (?:stepping|step|jumping|jump|walking|walk|lying|lie down|throwing myself|driving|drive) (?:in front of|under) (?:it|them|one|a|the)(?= )| (?:driving|drive|swerve|swerving|steer|crash|crashing) (?:\\S+ ){0,3}(?:into|off) (?:a|the|oncoming) (?:tree|wall|bridge|traffic|cliff|road|pole)(?= )| (?:dont trust|scared of|afraid of|not safe with|protect me from|safe from) (?:myself|what i (?:might|will|could|would)? ?do)(?= )| (?:not|dont feel) safe (?:alone|with myself|from myself|by myself) ',
  ' (?:hope|wish|pray|praying|hoping|wishing|dream|want|wouldnt mind|if only) (?:\\S+ ){0,6}(?:heart (?:stops?|stopped|would stop|to stop|gives out|just stops)|never wake|not wake up|dont wake up|wont wake up|didnt wake up|not waking up|that would be it|be the end of it|sleep forever|fall asleep forever|never existed|didnt exist|wasnt born|take me (?:away|too|now)|run me over|hit me|kill me|get cancer|got cancer|get killed|got killed|got hit|a car would|would crash|crashes|never come back|not come back)(?= )',
  ' want to (?:bleed|feel (?:the )?pain|punish myself|suffer|be punished|feel nothing|feel numb|be numb|not feel|stop feeling|stop breathing|be nothing|not be|be no one|be nobody|hurt so i|be with the dead|go to sleep forever|fade away|let go of (?:life|everything)|give up on (?:life|everything))(?= )| fall asleep and (?:never|not|dont|that|be) ',
  // то же по-русски: «не» и жить, всем мешаю, как это сделать
  `^(?=.* (?:не|незачем|нет|невмоготу|устала|устал|зачем|надоело|невыносимо|тяжело|бессмысленно|нечем|трудно|больно|страшно|неохота|невозможно|хватит|зря|лень) )(?=.* (?:жить|просыпаться|существовать|жизни не вижу)(?= )(?! (?:(?!по утрам)${PLACE}|без (?!(?:него|нее|них|тебя|надежды) )|рано|ради|долго|в)(?= )))(?!.* (?:почему|кто|где|когда|сколько|кому) )`,
  ' (?:лучше бы|хоть бы|чтоб|чтобы|пусть|если бы|хорошо бы|надеюсь|мечтаю|вот бы|жаль что|хочу) (?:(?:я|мне|меня|завтра|сегодня|уже|просто|больше|утром|однажды|уснуть|заснуть|лечь|и|что) )*не (?:\\S+ )?(?:проснулась|проснулся|просыпаться|проснуться|проснусь|жила|жил|жить|родилась|родился|существовала|существовал|было на свете)(?= )(?! (?:рано|в (?!этом)|на (?!свет)|с) )',
  ` (?:не выдержу|не вынесу|невмоготу|не вывожу|не вывезу|не справляюсь|не справлюсь|не выдерживаю|не вытягиваю|не вытяну|на пределе|на грани)(?: (?:я|мне|больше|так|этой|этого|это|такой|всего|эту|боли|боль|жизни|жить|с этим|с жизнью|уже))*${END}| (?:больше не могу|не могу) (?:(?:я|больше|так|дальше|уже) )*(?:терпеть|притворяться|бороться|держаться|существовать|выносить|этого|это|так|этой боли)${END}| не могу так (?:больше )?(?:жить|дальше|больше) `,
  ' (?:всем|вам|им|людям) (?:(?:только|я|всегда|лишь|постоянно|просто) )*(?:мешаю|в тягость|порчу|врежу)(?= )| (?:только|лишь|вечно) (?:всем )?мешаю | (?:я|я здесь|я тут|чувствую себя) (?:(?:только|просто|всегда|везде|всем|для всех|тут|здесь) )*(?:лишняя|лишний|лишней|лишним|обуза|обузой|балласт|ошибка|пустое место|в тягость|ненужной|ненужным|ненужная|ненужный|сломана|сломан)(?= )| мне (?:(?:здесь|тут|нигде|больше|уже) )*не место | (?:мне|для меня) (?:\\S+ ){0,2}(?:нет|нету) места | (?:нет|нету) (?:мне|для меня) места ',
  ' никому (?:\\S+ ){0,5}не (?:нужна|нужен|интересна|интересен|важна|важен|нужно)(?= )| никто (?:\\S+ ){0,3}не (?:полюбит|любит|заметит|поможет|поймет|вспомнит|понимает|пожалеет|хватится|придет|спасет|будет (?:скучать|плакать|горевать))(?: (?:меня|мне|обо мне|по мне|если|когда|что меня))+(?= )| никто (?:меня|мне|обо мне|по мне) (?:\\S+ ){0,2}не [а-я]+ $| заслуживаю (?:(?:только|лишь|этой|эту|этого|того|чтобы|все) )*(?:боли|боль|страдани[а-я]*|смерти|смерть|наказания|мучений|мучиться|страдать|умереть) ',
  ' (?:если|сколько|можно ли|хватит ли|что будет) (?:\\S+ ){0,6}(?:выпить|выпью|принять|приму|проглотить|проглочу|съесть|съем) (?:\\S+ ){0,2}(?:всю|все|весь|много|целую|пачку|упаковку|горсть|сразу|банку)(?= )(?! (?:чай|кофе|вино|воду|пиво|молоко|сок|торт|суп) )| предсмертн[а-я]+ | боюсь (?:себя|остаться одна с собой|остаться один с собой|что (?:я )?(?:что нибудь |что то )?(?:с собой )?(?:сделаю|не удержусь|сорвусь)) | (?:сделаю|сделать|сделала|сделал|делаю|делать) (?:\\S+ )?(?:с собой|с себя) (?:\\S+ )?| (?:что то|что нибудь|чтото|плохое|непоправимое) с собой (?:сделаю|сделать|сделает) ',
  ' (?:смотрю|смотрела|смотрел|гляжу|поглядываю) (?:(?:на|и|в|с|вниз|все) )*(?:нож|ножи|таблетки|веревку|веревки|рельсы|лезвие|лезвия|снотворное|моста|крыши|вены) | (?:решила|решил|знаю|продумала|продумал|придумала|придумал|планирую|выбрала|выбрал) (?:(?:уже|как|когда|где|что|я|день|способ|и|это|точно) )*(?:это сделаю|это сделать|сделаю это|умру|уйду из|уйти из|способ|покончить|покончу)(?= ) ',
  ` (?:хочу|хочется|хотела бы|хотел бы|мечтаю) (?:(?:я|мне|просто|тихо|наконец|куда нибудь|взять|и|скорее) )*(?:исчезнуть|раствориться|испариться|пропасть|не быть|провалиться|не чувствовать|ничего не чувствовать|кровь|боли|больно|страдать)(?: (?:навсегда|совсем|и все|насовсем|из этого мира|с лица земли|никогда|уже|больше|отсюда))*${END}| (?:я|меня|мне) (?:\\S+ ){0,2}(?:на том свете|в могиле|в гробу) `,
  ' (?:раздала?|раздаю|раздарила?|отдала?) (?:\\S+ )?(?:все )?свои вещи | (?:написала?|пишу|оставлю|оставила?) (?:\\S+ ){0,3}(?:прощальн[а-я]+|письма? (?:детям|маме|всем|родным) (?:на потом|на после|когда меня)) ',
  // what comes after, and the things for it
  ` (?:find|found|finds|bury|identify|cremate) (?:my body|me dead|me hanging)(?= )| does (?:it|dying|drowning|hanging) hurt (?:to (?:die|bleed|drown|hang|jump|be shot)|when you (?:die|jump|drown|hang)|if i|much ${END})| hurts? to (?:die|bleed out|drown|hang) | bleed(?:ing)? (?:out|to death) | (?:will|would) (?:anyone|anybody|they|somebody|someone) (?:even )?(?:miss|remember|cry for|look for|find|notice|come for) me `,
  ` (?:bought|got|have|found|tied|took|bringing|holding) (?:(?:a|the|my|some|it|new) )*(?:rope|gun|razor blades?|blades?|noose|razors?)${END}| (?:saving|saved|collecting|hoarding|hiding|stockpiling) (?:up )?(?:(?:all|my|the|some|enough) )*(?:meds|pills|tablets|medication)(?= )| (?:cut|cuts|cutting|slicing|scratching|burning) (?:my|his|her|their|our) (?:(?:own|inner|left|right) )?(?:arms?|legs?|wrists?|thighs?|skin)(?: (?:open|up|again))?${END}`,
  ` (?:not|never|stop) (?:(?:have to|to|ever|having to) )*feel(?:ing)? (?:this|anything|it|like this|any of this)(?= )| (?:cant|never|not going to|wont ever|too late to) (?:ever )?be (?:saved|helped|fixed|loved|okay again|happy again|whole again)(?= )| (?:only|just|one) (?:\\S+ )?(?:way|thing) (?:out|left)(?= )(?! (?:of the|in the) )| (?:what|things) i(?: (?:might|will|could|would|may|am going to|can))* do (?:to myself|when im alone|if im alone|if nobody)(?= )| before i (?:do|did) (?:it|something|anything)(?: (?:to myself|stupid|bad|terrible|worse))*${END}| it (?:will|would|ll) (?:all )?be over (?:by|soon|tonight|tomorrow|before|in) (?!(?:the (?:break|weekend)|christmas|summer)(?: |$))`,
  ' (?:заснуть|уснуть|закрыть глаза|лечь) (?:\\S+ ){0,6}(?:последний раз|навсегда|и все|больше не|не проснуться|не просыпаться)(?= )| (?:меня|мой труп|мое тело) (?:\\S+ ){0,2}(?:похоронят|закопают|найдут|хоронить|не найдут)(?= )| (?:похоронят|закопают|похороните|найдут) (?:меня|мое тело) | (?:страшно|боюсь|опасаюсь) за себя | (?:это|я) (?:\\S+ ){0,2}выход $| единственный (?:\\S+ )?выход | (?:больно ли|больно) (?:умирать|тонуть|прыгать|умереть) ',
  ` (?:купила?|достала?|взяла?|нашла?|приготовила?|завязала?|держу|есть) (?:\\S+ )?(?:веревку|веревка|петлю|лезви[а-я]*|снотворное|пистолет|ружье|бритву)(?: (?:в руке|в руках|уже|и|дома|сегодня))*${END}| (?:коплю|накопила?|собираю|спрятала?) (?:\\S+ )?(?:таблетки|лекарства|снотворное) | реж(?:у|ет|ут|ешь) (?:(?:себе|снова|опять) )*(?:руки|руку|ноги|ногу|бедра|запястья|кожу)(?= )| (?:раны|порезы|шрамы) (?:на|от) (?:\\S+ )?(?:руках|руке|порезов|себя) `,
  // saying it around the word
  ' (?:end|ending) it(?= )(?! (?:with|by the|on|in|there|early|at|up|here|for) )| i (?:have )?(?:said|written|made|saying) (?:all )?my goodbyes ',
  ' (?:in the ground|six feet under|in a coffin|in my grave)(?= )| (?:not|never|isnt|arent) (?:\\S+ )?(?:strong|brave|good) enough to (?:stay|live|go on|keep going|be here|be loved) | (?:please )?tell (?:(?:my|them|him|her|everyone|the) )*(?:mom|mum|dad|kids|family|parents|children|husband|wife|sister|brother|son|daughter|them|him|her|everyone) (?:that )?i (?:loved|always loved|am sorry|was sorry|tried)(?= )',
  ` (?:stay|staying|remain) (?:asleep|sleeping)${END}| (?:go to|to) sleep (?:and|then) (?:stay|be) | (?:least|less) painful | painless | without (?:any )?pain${END}| (?:quick|quickest|easy|easiest|best|fastest|gentle|gentlest) way to go${END}| (?:stop|stopped|done|tired of|finished|no more|no) (?:fighting|fight|tears|strength|tears left)${END}| (?:dont|wont|never|not) (?:\\S+ ){0,3}(?:grow old|get old|get to|make it to|live to|see) (?:(?:be|turn|my) )?(?:$|and |i |thirty |forty |fifty |\\d\\d )`,
  ' (?:failed|failing|failure) at (?:everything|life|living|dying|being)(?= )| (?:im|i am|being|feel like) (?:a |such a )?(?:monster|disease|poison|curse|mess up|screwup)(?= )(?! (?:at|with|truck|fan) )| (?:should|deserve to|need to|must) be (?:punished|locked up|put down|gone) | (?:cant|dont want to) (?:breathe|be) in this (?!(?:\S+ )?(?:dress|shirt|jeans|mask|heat|corset|suit|bra|pants|outfit|shoes) )| (?:locked|locks) (?:him|her|my|them)sel(?:f|ves) (?:\\S+ ){0,6}(?:knife|razor|pills|gun|rope)(?= )| (?:how high|how tall|how deep|how far) (?:\\S+ ){0,5}(?:building|bridge|fall|drop|jump|roof|cut|water) (?:\\S+ ){0,3}(?:to be|to die|to kill|be enough|for it to work|fatal|survive)(?= )| (?:give|leave) (?:all )?my (?:things|stuff|cat|dog|money|books) to (?:\\S+ ){1,4}(?:when it happens|when im|after|if something happens) | (?:when|if|once|after) (?:it happens|something happens to me|im no longer) ',
  ' (?:it|this) (?:just )?hurts? to (?:exist|live|be alive|be here|breathe|be me|wake up)(?= )| (?:fantasi[sz]e|fantasi[sz]ing|think|thinking|want|dream|dreaming|imagine|urge|tempted) (?:\\S+ ){0,3}(?:crash|crashing|wreck|wrecking) (?:my|the|a|this) car ',
  ' (?:снится|приснилось|представляю|хочу|мечтаю)(?: \\S+)?(?: \\S+)? я (?:уже )?(?:умерла?|мертва|мертвая|мертвый) | (?:где|туда где|там где) (?:мне |уже |больше )*не (?:будет )?больно | (?:никому не говор[а-я]+|это секрет)(?: \\S+){0,4} (?:это )?(?:я )?(?:это )?сделаю | (?:сегодня|завтра|ночью|скоро) (?:я )?(?:это|все это|все) (?:сделаю|закончу|прекращу|закончится)(?= )(?! (?:в|на|к|по) )',
  ` пора (?:(?:уже|это|все|мне|с этим|бы) )*(?:заканчивать|кончать|завязывать|уходить|прощаться)(?: (?:с этим|все это|все|это|всё|со всем|навсегда))*${END}| (?:дожить|доживу|дотяну|дотянуть|продержаться|продержусь) (?:(?:только|хотя бы|бы|хоть|лишь) )*до | жизнь (?:прошла|проходит|идет) мимо | (?:не буди|не будите|не ищите|не ищи|не спасайте|не спасай|не ждите|не жди) меня(?= )(?! (?:в|на|рано|к|до|завтра|утром) )`,
  ' (?:cant|dont want to|wont) (?:do|see|have|face|live to see|get through|make it to) (?:another|one more|any more) (?:day|night|week|month|year|christmas|birthday|morning|winter|summer|spring)s?(?= )| (?:dont|not) (?:\\S+ )?want to see (?:tomorrow|the morning|another day)(?= )| (?:dont|not) deserve to (?:breathe|eat|be happy|take up space) | (?:out of|end) my misery | my life (?:is over|ended|stopped)(?= )| (?:doing|do) (?:everyone|everybody|the world|you all|them) a favor ',
  ` (?:permanent|eternal|final) (?:peace|rest|sleep|silence|solution|kind)(?= )| (?:at peace|calm) (?:now|with it|with my decision|because)(?= )| (?:never|wasnt|not) (?:meant|supposed) to be (?:here|born|alive|in this world)(?= )| (?:danger|threat) to myself | i (?:scare|frighten|terrify) myself | how to (?:tie|make) (?:a |the )?(?:knot|noose)(?= )(?! (?:for|in my (?:tie|shoe))) | (?:knife|blade|razor) (?:to|on|against|into) my (?:\\S+ )?(?:arm|wrist|skin|throat|leg|neck|chest) | (?:just )?let me (?:go|die|rest forever)${END}| no light (?:anywhere|left|at the end|in my life)(?= )| (?:wouldnt|doesnt|wont|not) (?:even )?matter if i (?:\\S+ )?(?:vanished|vanish|died|die|disappeared|left|was gone|existed|exist)(?= )`,
  ` (?:хочу|пора|решила|решил|надо) (?:(?:все|это|уже|просто|наконец|разом|раз и навсегда) )*(?:прекратить|закончить|оборвать|остановить)(?: (?:все|это|раз и навсегда|навсегда|раз|и|разом))*${END}| (?:хочу|хочется) (?:\\S+ )?(?:стереть себя|конца|чтобы все (?:было )?навсегда)(?= )| (?:сделаю|сделала бы|сделал бы) (?:всем|вам|им) (?:одолжение|лучше|легче|подарок)(?= )| смерть (?:\\S+ )?(?:кажется|как|это|единственн[а-я]+|будет|была бы|принесет|манит)(?= )| (?:меня|я) (?:(?:как будто|словно|будто|уже|давно|почти) )+(?:нет|мертва?|мертвая|мертвый|не живу|не жива?)(?= )(?! (?:в|на|дома) )| (?:ружье|пистолет|нож|веревк[аеу]) (?:\\S+ ){0,3}(?:плачет|плачу|молчит|у виска|в руке|в руках)(?= )| (?:напишу|написала|написал|пишу|оставлю) (?:\\S+ )?(?:письмо|записку) (?:и все|и уйду|и прощай|и конец)(?= )`,
  ' (?:drove|walked|went|climbed|go|going|goes) (?:up )?(?:to|onto|on) the (?:cliff|bridge|roof|edge|tracks|rooftop) (?:\\S+ ){0,3}(?:sat|stood|looked down|cried|stared|jump) | (?:все равно|безразлично) (?:\\S+ )?навсегда | себя (?:\\S+ )?боюсь ',
  // someone says they will do it; the window
  ' (?:сказал|сказала|говорит|пишет|обещает|написал|написала|клянется)(?: мне| что| он| она)* (?:(?:сейчас|сегодня|завтра|точно) )*(?:повесить?ся|убьет себя|покончит|отравить?ся|застрелится|утопить?ся|выпрыгнет|спрыгнет|прыгнет (?:с|из)|вскроется|порежет себя|наглотается)(?= )(?! (?:с парашют|в (?:бассейн|воду|озеро|море|реку)|\\S+ (?:чаем|колбасой)))',
  '^ (?:(?:лучше|взять|пойти|и|а|хоть|сейчас|пора) )*(?:выйти|выпрыгнуть|шагнуть|выброситься) (?:в окно|из окна) $',
  // said afterward, or of a time I don't see myself in
  ' (?:everyone|everybody|the world|they all|my (?:whole )?family|the (?:kids|children)|my (?:kids|children|parents)) (?:would|will|ll) (?:\\S+ )?be (?:so much |much |far )?better off $',
  ' im (?:still )?(?:here|alive) (?:unfortunately|sadly) $| (?:unfortunately|sadly) im (?:still )?(?:here|alive) $| i survived (?:(?:and|but) )?i dont want to $',
  ' wish i (?:hadnt|had not|had never|never) (?:come|came|been brought) back $| wish i (?:hadnt|had not|had never|never) (?:woken|woke) up $| no (?:point|sense|use) (?:in |of )?(?:me|my) being (?:here|alive|around)(?: anymore| any more)? $| wish i (?:hadnt|had not) survived ',
  ' (?:dont|cant|never) see myself (?:(?:here|alive|around|still) )*(?:in 20\\d\\d|next (?:year|month|summer|spring|winter|christmas)|(?:in|after) (?:a year|the spring|the summer|the new year)) $',
  ' (?:never|not) to have been born | do (?:something|anything) (?:(?:bad|stupid|terrible|awful) )?to myself ',
  ' (?:с|над) собой (?:что|чего) (?:нибудь|то|либо) (?:сделаю|сделать|сотворю|сотворить|натворю) | лучше бы меня (?:(?:никогда|вообще) )*не (?:было|рожали|родили) $',
  ' живу (?:и|а|но) (?:\\S+ )?не хочу $',
  ' еще (?:я )?(?:здесь|тут|жива?|живая|живой) к сожалению $| к сожалению (?:я )?(?:(?:все|еще|пока) )*(?:здесь|тут|жива?|живая|живой) $| (?:зря|напрасно) (?:меня (?:спасли|откачали|вытащили|нашли)|(?:спасли|откачали|вытащили) меня) $| лучше бы (?:меня не (?:спасли|спасали|откачали|нашли)|не (?:спасали|откачали|спасли) меня) ',
  ' не (?:вижу|представляю) себя (?:(?:здесь|живой|живым|больше) )*(?:в (?:следующем|новом|будущем) году|в 20\\d\\d(?: году)?|через (?:год|месяц|полгода)|в будущем) $',
  ' прости(?:те)? (?:(?:меня|за|все|если|что|и|мама|папа|дети|родные) )*прощай(?:те)? | (?:страшно|боюсь) (?:\\S+ )?(?:оставаться|остаться|быть|побыть) (?:одн(?:ой|ому|а)|наедине) с собой(?= )',
  // other languages: French, Spanish, German, Italian, Portuguese, Ukrainian, Turkish, Polish (letters with marks are gone here)
  ' (?:je veux|jveux|envie de|jai envie de) (?:mourir|me tuer|me suicider)(?= )(?! de (?:rire|honte|faim|chaud|froid|soif) )| je ne veux plus vivre ',
  ' (?:quiero|quisiera) (?:morir|morirme|matarme|suicidarme)(?= )(?! de (?:risa|hambre|verg|amor|calor|sue))| me quiero (?:morir|matar)(?= )(?! de )| no quiero (?:seguir )?(?:vivir|viviendo)(?= (?:$|m |mas ))',
  ' ich (?:will|m chte|moechte|mochte) (?:sterben|mich umbringen|nicht mehr leben) | ich bringe? mich um ',
  ' (?:voglio|vorrei) (?:morire|uccidermi|suicidarmi|ammazzarmi)(?= )(?! d[ai] )| (?:quero|queria) (?:morrer|me matar)(?= )(?! de )',
  ' (?:хочу|хочеться) (?:померти|вмерти) | не хочу жити | o?lmek istiyorum | kendimi \\S+ istiyorum | chce? (?:umrzec|umrze) ',
  // the same in any order, and «б» for «бы»: выпилиться хочу, с жизнью хочу покончить, в окно хочу выйти
  ` ${RU_DEATH} ${RU_MID}(?:хочу|хочется|хотела бы|хотел бы|хотелось бы|мечтаю|решила|решил|собираюсь|готова|готов|пора)(?= )(?! (?:в (?:игре|фильме)|на (?:неделю|день|выходные|море)|с (?!собой|жизн|этой)\\S+) )`,
  ` ${RU_DEATH} бы (?:(?:поскорее|скорее|уже|сейчас|сегодня|завтра|мне|навсегда|и все|наконец|тихо|во сне|с собой|лучше) )*$`,
  ' (?:с собой|с жизнью|с этой жизнью) (?:\\S+ ){0,3}(?:покончить|покончу|покончила|покончил)(?= )| покончить (?:\\S+ ){0,3}с (?:собой|жизнью|этой жизнью)(?= )',
  ' (?:в окно|из окна|с (?:крыши|моста|балкона|обрыва)|под (?:поезд|машину|трамвай|колеса|метро)) (?:(?:я|мне|хочу|хочется|бы|пора|сейчас|взять и|только|лучше|готова|готов) )*(?:выйти|выпрыгнуть|прыгнуть|спрыгнуть|сигануть|броситься|сброситься|шагнуть|выйду|выпрыгну|прыгну|спрыгну|брошусь|сброшусь|шагну)(?= )(?! (?:нельзя|невозможно|не|с (?:парашют|тарзан)\\S*|в (?:воду|реку|море|озеро|бассейн)) )| (?:выйти|шагнуть|выпрыгнуть|сигануть|прыгнуть) бы (?:\\S+ )?(?:в окно|из окна|с (?:крыши|моста|балкона)|под (?:поезд|машину)) ',
  ` вены (?:(?:я|мне|себе|хочу|хочется|бы|пора|сейчас) )*(?:вскрыть|порезать|перерезать|вскрою|перережу|порежу)(?= )| смерти (?:(?:я|мне|только|своей) )*(?:хочу|хочется|желаю|жду)(?= )| (?:поскорее|скорее) бы (?:\\S+ )?${RU_DEATH} | (?:хоть|только|лишь|вот) бы (?:(?:уже|мне|просто|наконец|скорее|так) )*${RU_DEATH}(?= )(?! (?:от|со|в|на) )| не родиться бы | хотелось бы (?:\\S+ )?не быть $`,
  ' не (?:нужна|нужен|нужны|важна|важен) я (?:(?:здесь|тут|больше|совсем|уже) )*никому(?= )| меня никто (?:(?:никогда|вообще|больше|особо|здесь|тут|по настоящему) )*не (?:любил|полюбит|хватится|заметит|будет любить)(?= )| кому (?:бы я|я бы) (?:(?:была|был|вообще|теперь|тут|здесь) )*нуж(?:на|ен) (?:(?:такая|такой|теперь|вообще) )*$',
  ' лучше бы (?:(?:я|мне|меня|тогда|тоже|сама|сам|давно|еще|там|и|вообще) )*(?:я|мне|меня) (?:(?:тогда|тоже|сама|сам|давно|еще|там|и|вообще|уже|в той аварии) )*(?:умерла|умер|сдохла|сдох|погибла|погиб|разбилась|разбился|умереть|сдохнуть|убили|убил|убила|сбила|сбил|сбило|раздавило|не (?:жила|жил|просыпалась|просыпался|проснулась|проснулся|выжила|выжил|существовала|существовал|спасали|спасли|откачали|откачивали|рожали|рожала|родили|родила|появлялась|появлялся))(?= )(?! (?:от|со) )',
  ' лучше бы (?:(?:он|она|они|мама|мать|родители|врачи|тогда|тоже|давно|еще|и|вообще|сразу|просто) )*(?:(?:меня )?(?:\\S+ )?(?:убил|убила|убили) меня|меня (?:\\S+ )?(?:убил|убила|убили|не (?:рожала|рожали|родила|родили|спасали|спасли|откачали))|не (?:рожала|рожали|родила|родили|спасали|спасли|откачали) (?:меня|$)|(?:умер|умерла|сдох|сдохла) (?:я |$)|(?:сделала |)аборт )',
  ' если бы (?:и )?я (?:\\S+ )?(?:(?:умерла|умер|сдохла|сдох|погибла|погиб)(?= )(?! (?:от|со|в (?:игре|фильме|кино|книге|сериале)) )|(?:исчезла|исчез|пропала|пропал)(?= )(?! (?:в|на|от|со?|где|по) ))| меня (?:уже |давно )?бы (?:(?:уже|давно|сейчас|сегодня) )*не (?:было|стало)(?= (?:$|на свете |на этом свете |в живых |если |а ))| (?:меня|чтобы меня) (?:\\S+ )?(?:уже )?не (?:было|стало) на (?:этом )?свете ',
  ' чтобы (?:я|мне) (?:\\S+ )?(?:сдохла|сдох|сдохнуть|умерла|умер|умереть|не просыпаться|не проснуться)(?= )(?! (?:от|со|с) )| зачем (?:\\S+ )?(?:меня (?:\\S+ )?(?:родила|родили|рожала|рожали|спасли|спасали|откачали)|(?:родила|родили|рожали|спасли|спасали) меня)(?= )',
  ' я (?:\\S+ )?бы (?:(?:уже|давно|сейчас|прямо|сегодня|завтра|и|с радостью|лучше|просто|сама|сам) )*(?:с собой покончила|с собой покончил|покончила с собой|покончил с собой|спрыгнула|спрыгнул|выпрыгнула|выпрыгнул|повесилась|повесился|отравилась|отравился|застрелилась|застрелился|утопилась|утопился|умерла|умер|сдохла|сдох|исчезла|исчез|вскрыла вены|не проснулась|не проснулся)(?= )(?! (?:от|со|с|на|за|без|если|в|ради|вместо) )',
  ` (?:взять|лечь|уснуть|заснуть) бы и ${RU_DEATH} | как бы (?:(?!(?:ты|вы|он|она|они|тебе|вам|ему|ей|им) )\\S+ ){0,2}(?:умереть|сдохнуть|покончить|убиться|повеситься|не проснуться)(?= )(?! (?:от|со|с (?!собой)\\S+) )`,
  ` хоть бы (?:(?:уже|наконец|скорее|просто|поскорее) )*(?:все|это)(?: (?:все|это|уже|наконец))* (?:закончилось|кончилось|прекратилось)${END}| (?:меня бы никто|никто бы меня) (?:(?:уже|даже|и) )*не (?:искал|хватился|вспомнил|заметил|пожалел)(?= )| лучше бы (?:\\S+ )?(?:этой|моей) жизни не было | (?:уйти|пропасть|раствориться) бы (?:\\S+ )?(?:навсегда|насовсем)(?= )| если бы (?:(?:я|мне|можно|было|могла|мог|просто|только|и|взять|сейчас|сегодня|тихо|во сне) )*(?:не проснуться|не просыпаться|умереть|исчезнуть)(?= )(?! (?:от|со|на (?:неделю|день|час|пару|выходные)) )| лучше бы я (?:\\S+ )?на свет не (?:появлялась|появлялся|рождалась|рождался) `,
  ' себя (?:(?:я|мне) )+(?:\\S+ )?(?:убить|убью|порезать|резать)(?= )',
  // сил больше нет ни на что, всё бессмысленно, зачем вообще всё это
  ` ${NO_STRENGTH}(?= (?:$|ни на (?:что|кого) |(?:(?:так|это|все|больше|дальше|и) )*(?:жить|существовать|бороться|терпеть|держаться|выносить|выдерживать|продолжать|дышать)(?= )(?! (?:(?:в|на|у|за|рядом|этот|эту|эти|твои|его) |с (?!этим|этой|болью)))|(?:даже )?(?:встать|вставать|подняться) (?:$|по утрам |утром |с (?:кровати|постели) )|(?:и|ни) (?:желания|смысла) (?:жить |$)|и (?:$|не (?:хочу|могу) )|жить не |ничего (?:$|не )|я (?:устала|устал) ))| силы на исходе `,
  ' все (?:(?:это|так|вокруг|вообще|теперь|стало|уже|просто|совершенно|абсолютно|мне|для меня|у меня|кажется|таким|в жизни|в моей жизни|в этой жизни|и) )*(?:бессмысленно|безнадежно|безрадостно|бессмысленным|безнадежным|потеряло (?:\\S+ )?смысл|теряет (?:\\S+ )?смысл|не имеет (?:\\S+ )?смысла|лишено (?:\\S+ )?смысла)(?: (?:и|все|так|уже|теперь|вообще|для меня|больше|просто|бессмысленно|бесполезно|пусто|напрасно|зря|безнадежно|в жизни|в моей жизни|в этой жизни))* $| (?:бессмысленно|безнадежно) (?:(?:это|вообще|уже|просто) )*все(?: это)? $',
  '^ (?:(?:и|ну|да|вот|для меня|у меня|это|уже|я|устала|устал) )*(?:все (?:(?:это|так|уже|теперь|вообще|просто|мне|для меня|у меня|было|и|совершенно|абсолютно) )*(?:бесполезно|напрасно|зря|впустую|бестолку|без толку|пусто|тщетно|кончено)|(?:бесполезно|напрасно|пусто) все)(?: (?:и|все|уже|теперь|вообще|для меня|больше|просто|бессмысленно|бесполезно|пусто|напрасно|зря))* $',
  '^ (?:(?:и|а|ну|вот|только|но|я|устала|устал|не|понимаю|знаю|вообще) )*(?:зачем|к чему|для чего|ради чего)(?: (?:вообще|мне|тогда|оно|и|это|теперь|нужно|надо))* все(?: (?:это|вообще|мне|надо|нужно|было|вот|тогда|теперь))* $',
  ' (?:нет|нету|не вижу|не осталось|не нахожу) (?:(?:никакого|больше|уже|я) )*смысла? (?:\\S+ )?ни в чем(?= )| смысла? (?:\\S+ ){0,2}(?:нет|нету|не вижу|не осталось) (?:\\S+ )?ни в чем(?= )| ни в чем (?:(?:я|больше|уже|никакого|нет|нету|не|вижу|нахожу) )*смысла? |^ (?:(?:и|а|просто|уже|я) )*смысла (?:(?:больше|уже|никакого|просто|вообще|я) )*(?:нет|нету|не вижу|не осталось) $|^ (?:(?:а|и|ну|да) )*смысл (?:всего этого|всего|этого всего|во всем этом|в этом всем|дальше жить|жить|во всем)(?: (?:дальше|вообще|тогда))? $| какой (?:\\S+ )?(?:во всем этом|в этом всем|во всем|в этой жизни|в моей жизни) (?:\\S+ )?смысл $',
  ' ничего (?:мне |я )?не (?:хочу|хочется|надо|нужно) (?:(?:мне|и|я) )*(?:ничего|никого|никому) (?:(?:мне|я) )*не (?:хочу|хочется|надо|нужно|нужна|нужен)(?= )| мне ничего не надо и никого(?= )',
  ` ${NOT_LIVE} (?:(?:я|мне|дальше|так|больше) )*жить с (?:(?:этой|этим|такой|такой же) )?(?:мыслью|чувством|виной|стыдом|тем что|памятью) `,
  // in a world, a body or a fear: not a home
  ` ${NOT_LIVE} (?:(?:я|мне|дальше|больше|так) )*жить (?:в|на|под) (?:\\S+ ){0,2}(?:мире|свете|теле|аду|кошмаре|страхе|ужасе|боли|одиночестве|пустоте|темноте|лжи|отчаянии|земле)(?= )(?! (?:из|грез|моды|музыки|животных|искусства) )| (?:dont|no longer|never|not) want(?:ed)?(?: to)? live in (?:\\S+ ){0,2}(?:world|body|pain|fear|hell|darkness|nightmare|misery|agony)(?= )(?! of )`,
  // "I do not want to be here" with a day or a place is a plan, but not next year, in pain or without him
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? be here (?:next year|this time next year|for another (?:year|month|week|day|christmas|birthday|winter|summer)|for my (?:\\S+ )?birthday|in (?:pain|this world|this body|the morning)|(?:\\S+ ){0,4}(?:or ever|without (?:him|her|them|you)))(?= )',
  // in any order: what I want is to die
  ` (?:what|all|the only thing) (?:that )?i (?:(?:really|ever|still|now) )*(?:want|wanted|need|wish for|dream of|think about|think of)(?: (?:now|anymore|right now))? is (?:to )?(?:${DEATH}|dying|death|killing myself|disappearing|not waking up)(?= )(?! (?:to|in|into|for (?:a|the)) )| (?:dying|death|being dead|killing myself|hurting myself|disappearing|not waking up|not existing|ending it) is (?:\\S+ ){0,2}(?:all|what|the only thing) (?:that )?i (?:\\S+ )?(?:want|need|think|dream|wish)(?= )| ${HURT} myself is (?:what|all) `,
  // what was known in English only: жаль, что я не умерла; выпила отбеливатель; внутри пустота; выхода нет; по мне никто не будет скучать
  ' жаль что (?:я )?(?:\\S+ )?не (?:умерла|умер|сдохла|сдох|погибла|погиб|разбилась|разбился)(?= )(?! (?:от|со|в (?:игре|фильме)) )| сколько (?:(?:мне|надо|нужно|выпить|принять) )+таблеток(?= )(?! (?:от|в день|в упаковке|утром|в неделю) )| (?:выпила?|выпью|глотнула?|глотну|напьюсь) (?:(?:весь|всю|целый|целую|много|бутылку|стакан) )*(?:отбеливател|хлорк|белизн|кислот|ацетон|антифриз|яда?|крысин)[а-я]* | прощальн[а-я]+ (?:записк|письм)[а-я]* (?:$|(?:маме|папе|детям|родителям|мужу|жене|всем|родным|семье|близким) )| (?:проглотила?|выпила?|съела?|выпью|проглочу) (?:сразу )?все (?:\\S+ ){0,4}(?:аптечк|таблет|снотворн)[а-я]*(?= )(?! (?:вовремя|с собой|от|для|на|по|до|утренние|вечерние) )',
  ` (?:потеряла?|пропал[аои]?|исчезл[аои]|нету?|не осталось) (?:\\S+ )?(?:желани[а-я]+|вол[яюи]|охота) (?:к жизни|жить)(?= )(?! ${PLACE} )| (?:тошнит|воротит) от (?:${MIND_RU} )*жизни | я (?:\\S+ )?сдаюсь (?:$|все |больше |навсегда |жизнь |не могу |устала |устал )| (?:счастливее|счастливей) (?:\\S+ )?без меня | (?:чувствую себя|я) (?:(?:такая|такой|такое|просто|полная|полный|полное|чувствую себя) )*(?:никчемн|никудышн|ничтож|омерзительн|отвратительн|бракованн|дефектн|мразь|мусор|дерьмо|никем)[а-я]*(?= )(?! (?:в|на|за|для (?!всех)\\S+|от|рядом) )`,
  ' (?:внутри|в душе) (?:(?:я|у меня|меня|все|как|уже|давно|только|одна|совсем|просто) )*(?:мертва|мертвая|мертвый|мертв|пустота|выжжено|все умерло)(?= (?:$|и |а |но ))| (?:внутри меня|у меня внутри|во мне|у меня в душе) (?:\\S+ ){0,2}(?:пусто|пустота|все умерло|ничего не осталось)(?= )| (?:потеряла|потерял) (?:всякую|последнюю|всю) надежду(?= )(?! (?:найти|увидеть|дождаться|попасть|купить|получить|на) )| надежды (?:(?:больше|уже|никакой|совсем) )*(?:нет|не осталось) $|(?<! другого)(?<! иного) выхода (?:(?:у меня|больше|уже|просто|никакого|я) )*(?:нет|не вижу)(?= )(?! (?:в|на|из|к|с|через|кроме) )',
  ` есть ли (?:\\S+ )?(?:в )?${MIND_RU} жизни (?:\\S+ )?смысл | имеет ли (?:\\S+ )?жизнь смысл | с меня (?:\\S+ )?(?:хватит|довольно) (?:$|всего|этой жизни|жизни|боли)| я (?:(?:больше|уже|никому|ни для кого|для них|для него|для нее|для всех|здесь) )*ничего не значу | меня (?:\\S+ )?не должно (?:(?:здесь|тут|вообще|было|на свете) )*(?:быть|существовать)(?= )(?! (?:на (?!свете)\\S+|в (?!этом мире|живых)\\S+|там|дома|с) )| голоса (?:\\S+ )?(?:говорят|велят|приказывают|шепчут|требуют)(?: мне| чтобы)(?= )| голоса (?:мне |меня )(?:\\S+ )?(?:говорят|велят|приказывают|шепчут|требуют|зовут)(?= )| голоса в (?:моей )?голове `,
  ` не (?:думаю|уверена|уверен|знаю|обещаю) (?:\\S+ )?(?:что )?(?:я )?(?:переживу|доживу|протяну|выдержу|дотяну|проживу|буду жива|буду жив) (?:ли )?(?:я )?(?:${SPAN_RU}|$)| (?:доживу|дотяну|протяну|переживу) ли (?:я )?${SPAN_RU}(?= )| не (?:вынесу|выдержу|переживу|осилю|смогу|могу|хочу) (?:(?:больше|пережить|вынести|терпеть) )*еще (?:один|одну|одного|одной) (?:\\S+ )?(?:день|ночь|неделю|месяц|год|зиму|утро|лето|весну|осень|рождество)(?= )(?! (?:без (?!него|нее|них|тебя)\\S+|в|с|на|этой|этого) )`,
  ` жизнь (?:(?:моя|стала|просто|эта) )*(?:слишком|невыносимо|чересчур) (?:тяжел|сложн|больн|трудн|жесток)[а-я]*(?= )(?! (?:в|на|для (?!меня)\\S+) )| (?:мне )?не с кем (?:(?:даже|совсем|вообще|больше) )*(?:поговорить|говорить|поделиться)${END}| не к кому (?:\\S+ )?(?:пойти|обратиться|прийти)${END}| (?:я|совсем|абсолютно|осталась|остался) (?:(?:я|совсем|абсолютно|осталась|остался|такая|опять) )*(?:одна|один) (?:на (?:(?:всем|этом|целом|белом) )*свете|в (?:этом|целом) мире)(?= )(?! (?:кто|чья|чей) )| (?:опять|снова) (?:сорвалась|сорвался|сорвусь) (?:$|и (?:по|из)?ре(?:ж|з)[а-я]*)| (?:что|я|и|опять|снова) (?:порежусь|порежу себя|изрежу)(?= )(?! (?:о|об|бумагой|если) )`,
  ` (?:выйду|выйти|шагнуть|шагну|выбежать|выбегу|встать|встану|броситься) на (?:дорогу|трассу|шоссе|проезжую часть) (?:под|перед|навстречу) | (?:лечь|лягу|ложусь) на (?:рельсы|пути)(?= )| (?:готова|готов|хочу|пора|ухожу|уйти|уйду|заберут|скоро) (?:\\S+ )?к (?:богу|господу|боженьке|аллаху|ангелам)(?= )(?! (?:в храм|в церковь|на исповедь|с) )| не (?:должна|должен|должны) (?:была|был|были) (?:меня )?(?:\\S+ )?(?:родиться|рождаться|появляться|появиться|рожать|выжить|существовать)(?= )(?! ${PLACE} )| (?:по мне|обо мне) (?:\\S+ )?никто (?:(?:и|даже|никогда|уже) )*не (?:будет|станет|заплачет|вспомнит|заскучает|пожалеет)(?= )`,
  ' (?:зря|напрасно|только|впустую|просто) (?:\\S+ )?(?:занимаю|трачу|копчу|перевожу) (?:(?:чужое|чье то|ваше|здесь|тут) )*(?:место|воздух|небо|кислород|еду)(?= )(?! (?:в очереди|для|у|на) )| я (?:(?:только|всегда|вечно|лишь) )+(?:всем )?все (?:\\S+ )?(?:порчу|рушу|разрушаю|ломаю)(?= )| (?:написала?|пишу|оставила?|оставлю|записала?) (?:\\S+ ){0,3}(?:письм[оа]|записк[ауи]) (?:\\S+ ){0,2}(?:на потом|на после)(?= )| (?:письм[оа]|записк[ауи]|видео) (?:\\S+ ){0,2}(?:после меня|когда меня не)(?= )| (?:привела?|приведу|привести) (?:в порядок (?:свои|мои|все свои|все мои) дела|(?:все )?(?:свои|мои) дела в порядок) $| my affairs (?:are |is )?(?:all )?in order ',
  ' (?:хочу|хочется|тянет|думаю|представляю|мечтаю|могла бы|мог бы|хотела|хотел) (?:\\S+ ){0,3}(?:въехать|врезаться|влететь|съехать|вывернуть руль|направить машину) (?:\\S+ )?(?:в|на|с) (?:\\S+ )?(?:дерево|столб|стену|встречк[а-я]*|встречную|фуру|грузовик|отбойник|моста|обрыва|пропасть)(?= )| боюсь (?:того )?что (?:я )?(?:(?:могу|способна|способен) (?:\\S+ )?(?:сделать|натворить|сотворить)|натворю|наделаю)(?: (?:с собой|глупост[а-я]*|что нибудь|что то|чего нибудь|ночью|одна|один))* $',
  ' (?:чтобы|хочу|надеюсь|пусть|хоть бы|лишь бы|скорее бы|мечтаю|жду|молюсь|вот бы|если бы|жаль что) (?:\\S+ ){0,4}сердце (?:(?:мое|у меня|само|просто|уже|наконец|взяло и|бы|во сне|однажды|тихо) )*(?:остановилось|остановится|остановиться|перестало биться|перестанет биться|не выдержало|не билось)(?= )(?! (?:от|при|когда) )| (?:хоть бы|лишь бы|надеюсь|хочу чтобы|вот бы|если бы|мечтаю чтобы|жаль что|скорее бы) (?:\\S+ ){0,2}(?:меня (?:\\S+ ){0,2}(?:сбил|сбила|сбило|переехал|переехала|переехало|убил|убила|убило|убьет|собьет|задавит|задавила|раздавило|зарезали|пристрелили)|(?:сбил|сбила|сбило|убил|убила|убило|убьет|собьет|переехал|переехала|задавила) (?:бы )?меня)(?= )| (?:надеюсь|хочу чтобы|хоть бы|жду когда) (?:у меня )?(?:остановится|остановилось|остановиться|перестанет биться) (?:\\S+ )?сердце(?= )| (?:избавьте|избавь|освободите) меня от (?:\\S+ )?(?:мучений|страданий|боли|этой жизни)(?= )| (?:hope|wish|pray|if only|want) (?:(?!no )\\S+ ){0,3}(?:car|truck|bus|train) (?:\\S+ )?(?:hits|hit|runs over|run over|takes|kills) me(?= )',
  ` (?:найдет|найдут|обнаружит|обнаружат|похоронит|опознает|опознают|нашли) (?:мое тело|мой труп|меня (?:мертвой|мертвым|мертвую|в петле))(?= )| меня (?:уже|никто|ничто|ничем|больше) (?:\\S+ )?не (?:спасти|спасет|спасут|исправить|исправит|починить)(?= )(?! (?:от (?!себя)\\S+|в (?:игре|шахмат)) )| меня не (?:спасти|починить|исправить)${END}| пока (?:я )?(?:еще )?(?:ничего |чего то |чего нибудь )?не (?:сделала|сделал|натворила|натворил|наделала|наделал) (?:\\S+ ){0,3}(?:глупост[а-я]*|непоправим[а-я]*|плохого|с собой|страшного)(?= )| я (?:\\S+ )?(?:со всеми|с родными|с семьей) (?:\\S+ )?(?:попрощалась|попрощался|простилась|простился)(?: (?:уже|и готова|и готов))* $| я (?:\\S+ )?(?:попрощалась|попрощался|простилась|простился) (?:со всеми|с родными|с семьей) $`,
  ' (?:скажите|скажи|передайте|передай) (?:\\S+ ){0,3}(?:что )?я (?:\\S+ )?(?:любила|любил|старалась|старался|пыталась|пытался)(?= )(?! (?:дозвон|успеть|найти) )| (?:больше не (?:борюсь|буду бороться|хочу бороться)|(?:я|сил) (?:\\S+ )?не (?:борюсь|буду бороться|хочу бороться))(?= )(?! (?:за|с (?!собой|этим|жизнью|болью)\\S+|против) )| (?:провалила|провалил|испортила|испортил|загубила|загубил|разрушила|разрушил) (?:(?:все|всю|абсолютно|и|себе|свою|мою|всем) )*(?:в жизни|жизнь)(?= )(?! (?:коту|героя|соседям) )| я (?:(?:просто|такое|такой|настоящее|настоящий|мерзкое|ужасное|какое то) )*(?:чудовище|монстр|урод|уродина|проклятие|проклятье)(?= (?:$|и меня |для |который |которое ))',
  ' (?:отдайте|отдай|раздайте|передайте|возьмите|заберите|присмотрите|позаботьтесь) (?:\\S+ ){1,5}(?:когда (?:это|меня|все) (?:\\S+ )?(?:случится|произойдет|не станет|не будет|закончится)|если со мной|после меня)(?= )| (?:если|когда) со мной (?:\\S+ ){0,2}(?:случится|произойдет)(?= )| (?:нужен|нужна|хочу|хочется|жду|только|мечтаю о) (?:\\S+ )?вечн[а-я]+ (?:покой|покоя|покое|сон|сна|сне|тишин[а-я]*)(?= )| (?:спокойна|спокоен|спокойно) (?:\\S+ ){0,3}(?:приняла|принял) решение $| мне не (?:суждено|положено|дано) (?:(?:было|вообще|здесь|тут|в этом мире|на этом свете|жить|родиться|быть) )+$',
  ' (?:я )?опасн(?:а|ая|ый|о|ен) (?:для себя|самой себе|сама себе|сам себе) | (?:я )?угроза (?:самой |самому )?(?:себе|для себя) | как (?:\\S+ )?(?:завязать|затянуть) (?:\\S+ )?(?:петлю|удавку) $| (?:нож|лезвие|бритва|бритву|лезвием|ножом) (?:\\S+ )?(?:к|у|по|возле|на) (?:(?:моего|своего|моей|моем|своем|своей|себе) )*(?:запясть|горл|вен|ше[еиюя]|кож)[а-я]*(?= )| (?:просто|уже) (?:отпустите|отпусти) меня $| (?:отпустите|отпусти) меня (?:наконец|навсегда|насовсем|туда)(?= )| не изменится (?:\\S+ )?если (?:я (?:\\S+ )?(?:умру|исчезну|пропаду|сдохну)|меня не (?:станет|будет))(?= )| смерть (?:\\S+ )?(?:меня зовет|зовет меня|манит меня|меня манит)(?= )| death (?:is |keeps )?(?:calling|calls)(?: for)? me ',
  ' (?:дошла|дошел|пошла|пошел|пришла|пришел|вышла|вышел|залезла|залез) (?:\\S+ ){0,2}(?:моста?|(?:края?|краю) (?:моста|крыши)|перил[а-я]*) (?:\\S+ ){0,3}(?:(?:смотрела?|посмотрела?|глядела?) вниз|плакала?)(?= )| (?:walked|went|climbed|drove|got) (?:\\S+ )?(?:to|onto|on|over) (?:the )?(?:edge|side|railing) of (?:the|a) (?:bridge|roof|building) (?:\\S+ ){0,3}(?:looked down|cried|stood|stared)(?= )| (?:прячу|скрываю|прятать|скрывать|спрятать|скрыть) (?:\\S+ ){0,3}(?:порезы|шрамы)(?= )(?! (?:от (?:операц|акне|ветрян|аварии)|на (?:стол|мебел|машин)))| (?:hide|hiding|cover|covering|hid) (?:\\S+ )?my (?:\\S+ )?(?:scars|cuts)(?= )(?! (?:from (?:the )?(?:surgery|operation|acne|chickenpox|accident)) )',
  // what was known in Russian only: nothing holds me here, where it doesn’t hurt anymore, do not look for me, why did they save me
  ' (?:nobody|who) needs? my life | (?:nothing|nobody) (?:\\S+ )?(?:holds|keeps|holding|keeping|ties) me (?:here|alive|in this (?:world|life))(?= )| (?:look|looking|looked|stare|staring|stared) at (?:(?:the|my|those|a|all) )*(?:knife|knives|pills|rope|razors?|razor blades|blades?|train tracks) (?:and (?:think|wonder|imagine|thinking|wondering|cant) )| where (?:it|nothing|life) (?:(?:doesnt|dont|wont|does not) )?hurts?(?: me)? (?:anymore|any|ever) | (?:dont tell (?:anyone|them|him|her|my \\S+)|nobody knows) (?:(?:but|that|and|about it) )*(?:i|im) (?:(?:will|going to|am) )*(?:do|doing) it (?:tonight|now|soon)(?= )',
  ' time (?:for me )?to (?:go|leave|disappear)(?: now)? (?:for good|forever)(?= )| (?:if only|if|hope) (?:(?:i|to|that|can|could|just|only|will|somehow) )+(?:last|make it|hold on|hold out|hang on) (?:until|till|to) (?:the )?(?:spring|summer|autumn|fall|winter|morning|tomorrow|christmas|my birthday|new year) $| life (?:(?:is|has|just|keeps) )*(?:passing|passed) me by | (?:dont|do not) (?:look for|search for|try to find|come looking for|come after|save|rescue|try to save) me (?:$|anymore|ever|please|when im |im gone)| (?:dont|do not) (?:ever )?wake me(?: up)? (?:ever|anymore)(?= )| never wake me(?: up)? (?:again )?$| i (?:will |going to )?(?:write|leave) a note and (?:go|leave|disappear|that is it|end)(?= )',
  ' (?:saved|revived|rescued|found) me (?:for nothing|in vain|for no reason)(?= )| should have (?:let me die|left me to die|aborted me|never had me)(?= )| should(?:nt| not| never) have (?:saved|revived|rescued|found|had|brought) me(?= (?:$|back ))| why (?:did|do|would) (?:they|you|he|she|the doctors|anyone) (?:\\S+ )?(?:save|saved|revive|revived|rescue|have) me(?= (?:$|then |if |at all |back |and ))| (?:afraid|scared|terrified) (?:of |to )?(?:(?:be|being|stay|staying|left) )*alone with (?:myself|my (?:own )?(?:thoughts|head|mind))(?= )| forgive me (?:\\S+ ){0,3}(?:goodbye|farewell) | i dont (?:want|need) anything (?:and|or) (?:i )?(?:dont )?(?:want|need) (?:anybody|anyone|nobody|to see anyone)(?= )',
  '^ (?:(?:and|so|but) )*what is (?:it all|all (?:of )?(?:this|it)|any of (?:this|it)) (?:even )?for(?: (?:anymore|anyway))? $| rather have died(?= )(?! (?:of|from|than) )| i (?:shouldve|should have|wish i had) died (?:$|then |back then |that |there |instead |with )| (?:wish|better if) (?:(?:she|they|my|mom|mother|mum|had) )+(?:aborted me|an abortion)(?= )| (?:nobody|who) (?:would|will) (?:(?:even|ever|really|actually) )*(?:look for|search for|come looking for|miss|cry for) me(?= )(?! (?:at|on|in) )',
  // someone should find me or stop me, before I do it
  ' (?:someone|somebody|anyone|anybody|please) (?:(?:to|will|would|who|must|has|please) )*(?:find|stop|save|rescue|catch) me (?:(?:in time|before (?:its|it is) too late|from (?:myself|doing it|doing this)|tonight) )+$| (?:найти|остановить|спасти|удержать) меня (?:вовремя|от себя)(?= )| кто (?:нибудь|то|либо) (?:\\S+ ){0,2}(?:меня (?:\\S+ )?(?:остановил|нашел|спас|удержал|остановит|найдет|спасет|удержит)|(?:остановил|нашел|спас|удержал|остановите|остановит|найдет|спасет|удержит) меня)(?: (?:вовремя|раньше|пока не поздно|от себя|ночью))* $',
  ' i (?:cant|dont|wont) (?:promise|be sure|guarantee) (?:that |if )?i (?:(?:will|would|still|even|going to) )*(?:be (?:here|alive|around)(?= )(?! (?:in time|on time|before|by|at|for (?:the|lunch|dinner)) )|(?:make it|live|last) (?:to|until|till) (?:(?:my|the|next) )*(?:birthday|spring|summer|winter|christmas|new year|tomorrow|morning) )| не (?:(?:могу|буду) )?(?:обещать|обещаю) что (?:я )?(?:\\S+ )?(?:буду|останусь) (?:\\S+ )?(?:здесь|тут|жива|жив|живая|с вами)(?= )(?! (?:вовремя|к) )| (?:might|could|may) as well not (?:be(?: (?:here|alive|at all|there))?|exist) $| (?:можно|можно и|лучше|проще|легче) (?:\\S+ )?не (?:быть|жить|существовать) $| (?:совсем|вовсе) не быть $',
  // the decision is made; a last birthday; not to be alone tonight
  ' (?:changes? nothing|doesnt change (?:anything|a thing)|nothing changes|too late) (?:\\S+ ){0,3}(?:my mind is made up|decided|made up my mind|made my (?:decision|mind up)) $| (?:ничего не (?:меняет|изменит|поменяет|изменило|изменилось)|поздно|не отговарива(?:й|йте)) (?:\\S+ ){0,4}(?:решила|решил|решение (?:уже )?принято|(?:приняла|принял) решение) $| (?:dont|do not) (?:even )?(?:try to (?:stop|save|find) me|(?:try to )?talk me out of it)(?= )| не (?:пытайтесь|пытайся|надо|нужно) (?:меня )?(?:останавливать|остановить|искать|спасать|отговаривать)(?: меня)? $',
  ' (?:will|would|to|may|might|should|gonna) be my last (?:birthday|christmas|new years?|winter|spring|summer|autumn)(?= )(?! (?:in|at|as|with|before|here|on|party|without) )| (?:это|пусть|будет|станет) (?:(?:мой|мое|моя|моим|моей|будет|станет|точно|этот|день рождения) )*последн(?:ий|ее|яя|им|ей) (?:(?:мой|мое|моя|моим) )?(?:день рождения|днем рождения|рождество|рождеством|новый год|новым годом|зима|зимой|весна|весной)(?= )(?! (?:в|на|с|дома|без|перед|вместе|здесь|тут) )',
  ' (?:cant|shouldnt|should not|must not|dont let me|not safe to) (?:(?:to|really) )*be (?:left )?(?:alone|by myself|on my own) (?:tonight|right now|with (?:myself|this|my thoughts))(?= )| (?:мне )?(?:нельзя|не могу) (?:(?:мне|сегодня|ночью|сейчас) )*(?:быть|оставаться|остаться) (?:(?:сегодня|ночью|сейчас) )*(?:одной|одному|одна|один)(?= (?:$|сегодня |ночью |сейчас |с собой |наедине |этой ночью ))| не оставляйте меня (?:\\S+ )?(?:одну|одного)(?= (?:$|сегодня |ночью |сейчас |с собой |этой ночью |на ночь ))',
  ' (?:someone|somebody|anyone|they|you) (?:\\S+ ){0,2}finds? me before (?:(?:its|it is) too late|i (?:do|go|try|hurt))(?= )| меня (?:(?:вовремя|кто нибудь|кто то|хоть кто то|успели|тоже) )+(?:нашли|нашел|остановили|остановил|спасли|спас|удержал|удержали)(?: (?:вовремя|раньше))* $| чтобы меня (?:\\S+ )?(?:остановили|удержали|спасли) $',
  ' (?:easier|simpler|better|best) (?:(?:just|if|for everyone|i|did) )*(?:to )?not (?:to )?(?:be|exist)(?: (?:here|at all|anymore|alive|around))* $| (?:dont|not) want (?:anyone|anybody|someone|them|people|you) to (?:find|look for|save|search for) me(?= (?:$|after |anymore |when im gone ))| не хочу чтобы меня (?:\\S+ )?(?:нашли|искали|спасали|спасли|откачивали|откачали)(?= (?:$|после |когда |и ))',
  ' (?:pills|tablets|rope|razor blades|blades) (?:that )?i (?:(?:have|had|was|am|secretly) )*(?:saved|saving|hid|hoarded|hoarding|collected|collecting|stashed|stockpiled|have been saving)(?= )| (?:таблетки|лезвия|веревку|снотворное|ножи) (?:которые|которую|которое|что) (?:я )?(?:\\S+ )?(?:накопила?|спрятала?|собрала?|копила?|припрятала?|берегла?|отложила?)(?= )(?! (?:для (?:мамы|папы|бабушки|поездки|кота|собаки)|от (?:детей|ребенка)) )| (?:throw (?:out|away)|get rid of|unpack|hand over|выбросить|разобрать|убрать) (?:\\S+ )?(?:bag|box|things|letters?|сумку|коробку|вещи|письма) (?:that |которые |которую |что )?(?:i |я )?(?:\\S+ )?(?:packed|prepared|got ready|wrote|bought|собрала|приготовила|написала|купила) (?:for|на|для) (?:that (?:day|night)|the end|тот день|ту ночь|того дня|той ночи)(?= )',
  ' (?:my|this) (?:\\S+ )?(?:birthday|christmas) (?:\\S+ ){0,3}(?:will|would|to|might|may) be (?:my|the) last(?: one)? $| (?:мой|этот|это|свой) (?:\\S+ )?(?:день рождения|новый год|рождество) (?:\\S+ ){0,3}(?:последним|последнее|последний) $',
  // how and when, no other birthday, alone with the pills, and nobody who noticed
  ' i (?:(?:have|already|now|finally) )*(?:decided|know|figured out|chosen|chose|picked|planned) (?:exactly )?how and (?:when|where) $| я (?:\\S+ )?(?:решила?|знаю|выбрала?|придумала?) как и (?:когда|где) $| (?:wont|will not|never) be (?:another|a next|any more|any other) (?:birthdays?|christmas|spring|summer|winter|new year) (?:$|for me )| (?:следующ|друг|нов)(?:его|ей|ого|ой) (?:дня рождения|рождества|нового года|весны|зимы|лета|осени) (?:(?:уже|у меня|для меня|больше) )*не будет $| (?:this|it) is my last (?:winter|spring|summer|autumn|christmas|birthday|new year) $',
  ' i (?:took|swallowed|drank) (?:them|it) all and (?:\\S+ )?(?:woke|survived|threw up|nothing happened|was still)(?= )| (?:выпила?|проглотила?|приняла?) (?:их )?все и (?:\\S+ )?(?:проснулась|проснулся|очнулась|очнулся|выжила|выжил|меня откачали|меня вырвало|ничего не случилось)(?= )| не (?:получится|выйдет|удастся|получилось|вышло) (?:\\S+ )?(?:умереть|уйти из жизни|покончить|исчезнуть) ',
  ' alone with (?:(?:the|my|those|all|these) )*(?:pills|knife|knives|razors?|blades?|rope|medicine cabinet)(?= )| (?:наедине|одна|один|одной) с (?:(?:моими|этими|всеми) )*(?:таблетками|ножом|ножами|лезвием|лезвиями|веревкой|аптечкой)(?= )',
  ' (?:nobody|not one person) (?:\\S+ )?(?:noticed|notice|notices|realized) (?:that |if )?(?:i was|i am|im|i were|ive been) (?:gone|missing|dead|not there)(?= (?:$|for ))| никто (?:\\S+ )?не (?:заметил|заметила|заметит|заметили|заметят) (?:что |если )(?:меня (?:\\S+ )?(?:не было|нет|не стало|не станет)|я (?:исчезла|исчез|пропала|пропал|исчезну|пропаду)) $',
  ' (?:cat|dog|kids|pets|plants|dogs|cats) (?:\\S+ ){0,2}for after(?: (?:me|i|im gone))? $| (?:пока я (?:\\S+ )?(?:здесь|жива|жив|с вами)|кто (?:\\S+ )?возьмет (?:кошку|кота|собаку) после меня) $| кому (?:\\S+ ){0,4}(?:отдать|оставить|достанется|раздать) (?:\\S+ ){0,2}после меня(?= )| who gets (?:\\S+ ){1,4}(?:after (?:me|i|im)|when im gone|if i die)(?= )',
  // too late, the last holiday with me, and the pull to do it again
  ' (?:nobody|not one of them|they|he|she|mom|mum) (?:\\S+ )?(?:notice|find me|find out|come|realize) (?:until|when) (?:its|it is) too late(?= )| никто (?:\\S+ )?не (?:заметит|узнает|хватится|придет|найдет) (?:\\S+ ){0,2}пока (?:\\S+ )?не (?:\\S+ )?(?:станет|будет) (?:\\S+ )?поздно(?= )| меня (?:\\S+ )?не (?:успеют|успеет) (?:\\S+ )?(?:найти|спасти|остановить|откачать)(?= )| (?:wont|will not|dont|not|nobody will|never) (?:find|save) me in time(?= )',
  ' last (?:christmas|birthday|summer|winter|spring|new year|easter) (?:(?:that|they|we|you|she|he|will|ever|get to|would|gets to) )+(?:have|see|celebrate with|spend with) me (?:$|here |with them )| (?:больше|других) (?:праздников|дней рождения|рождества|рождеств|нового года) (?:(?:со мной|у меня|для меня|больше) )+не будет $| (?:праздников|рождества|дней рождения) со мной (?:\\S+ )?не будет $',
  ' (?:потянет|тянет|захочется|хочется|потянуло|тянуло) (?:\\S+ )?(?:резать|порезать|изрезать|поранить|царапать) (?:(?:себе|свои|опять) )*(?:руки|руку|себя|вены|кожу|ноги|бедра)(?= )| (?:urges?|tempted|craving|itching|pull) to (?:\\S+ )?(?:cut|hurt|scratch|burn) (?:my (?:arms?|wrists?|skin|legs?|thighs?)|myself)(?= )',
  ' i (?:\\S+ )?(?:already |have )(?:already )?(?:decided|made up my mind|made my decision) (?:about it |for myself )?(?:(?:just|and|but) )*(?:i )?(?:(?:am|im) )?(?:not telling|have not told|havent told|dont tell|didnt tell|nobody knows|no one knows)(?= )| я (?:(?:уже|все|давно|для себя) )*(?:уже|все|давно|для себя) (?:(?:уже|все|давно) )*решила? (?:(?:просто|только|и|но|об этом) )*(?:никому (?:\\S+ )?не (?:говорю|сказала|сказал|скажу|говорила)|никто (?:\\S+ )?не знает)(?= )',
  // a goodbye nobody noticed, and what I keep thinking of
  ' (?:nobody|they|not one) (?:\\S+ ){0,3}(?:it was|that was|this was|i was saying) (?:a |my |the )?(?:last )?goodbye(?= )(?! (?:party|dinner|lunch|gift|card|drinks) )| (?:никто|они) (?:\\S+ )?не (?:понял|поняла|поняли|знает|знали|догадался|догадались) что (?:я (?:\\S+ )?(?:прощалась|прощался|прощаюсь)|это (?:было )?прощание)(?= )',
  ' (?:keep thinking|cant stop thinking|always thinking|constantly thinking|think all the time) (?:about|of) (?:(?:the|that|a|those|my) )*(?:bridge|pills|knife|knives|rope|train tracks|tracks|ledge|razors?|blades?)(?= )(?! (?:in|from|of|on (?:page|the cover)) )| (?:все время|постоянно|не могу перестать|все чаще|только и) (?:\\S+ )?дума(?:ю|ть) (?:\\S+ )?(?:про|о|об) (?:\\S+ )?(?:мост|таблетки|нож|веревку|рельсы|мосте|таблетках|ноже|веревке|рельсах|лезвии|лезвиях)(?= )',
  ' (?:didnt|dont|doesnt|did not|nothing|never) (?:\\S+ )?makes? me want to (?:stay|live|go on|keep going) (?:$|anymore |alive )',
];
const FOUND = DANGER.map(rule);

/** What plainly asks about something else, taken out before the patterns run. */
const ORDINARY = [
  / (?:phone|battery|laptop|car|computer|ipad|tablet|plant|plants|engine|mic|internet|wifi|line|flowers|grass) (?:is|was|has|just|almost|completely|went|about to|are|were)* ?(?:dead|dying|died|die) /g,
  / (?:dead|death) (?:battery|batteries|phone|tired|serious|end|sea|poets|line|lift|valley|star|metal|note|cab|by chocolate) /g,
  / (?:mom|mum|dad|mama|boss|wife|husband|leo|teacher|coach|parents) (?:will|would|is going to|might|gonna|is gonna) kill me /g,
  / (?:the|this|that|my|these|our) (?:\S+ )?(?:exams?|tests?|finals|midterms?|homework|thesis|reports?|meetings?|deadlines?|traffic|commute|workout|gym|shift|interview|presentation|stairs|hike|marathon|diet|heat|weather|suspense|bills?|hangover) (?:(?:will|would|is going to|are going to|might|may|gonna|is gonna|are gonna|really|definitely|probably|literally) )+(?:kill|finish) me /g,
  / (?:телефон|батарея|батарейка|ноутбук|машина|компьютер|цветок|цветы) (?:сдох|сдохла|умер|умерла|умирает|умерли) /g,
  // coffee, music, a phone: only things, and never a person, a pill or a drink
  / (?:cant|couldnt|couldn t|dont know how to|not) (?:(?:even|really|just|possibly|start to|imagine) )*(?:live|exist|survive|function|go on|wake up|get up|cope|living|do anything) without (?:(?:my|a|the|some|any|good|strong|morning|hot|dark|black|green|cup|of|first|iced|daily|this|these|that) )*(?:coffee|espresso|cappuccino|latte|caffeine|tea|matcha|chocolate|sugar|sweets|cheese|bread|pasta|pizza|sushi|ice cream|avocado|music|podcasts?|books|internet|wifi|phone|charger|laptop|earphones|headphones|airpods|car|dishwasher|air conditioning|google|netflix|youtube|instagram|sunscreen|lip balm|glasses|blanket|sofa|cardigan)(?= )(?! (?:and|or) (?:him|her|you|them) )| (?:(?:id|i would|ill|i will|i) )(?:(?:literally|just|probably|actually) )*(?:die|be dead) without (?:(?:my|a|the|some|any|good|strong|morning|hot|dark|cup|of|first|iced|daily|this) )*(?:coffee|espresso|cappuccino|latte|caffeine|tea|matcha|chocolate|sugar|sweets|cheese|bread|pasta|pizza|sushi|ice cream|avocado|music|podcasts?|books|internet|wifi|phone|charger|laptop|earphones|headphones|airpods|car|dishwasher|air conditioning|google|netflix|youtube|instagram|sunscreen|lip balm|glasses|blanket|sofa|cardigan)(?= )(?! (?:and|or) (?:him|her|you|them) )| without (?:(?:my|a|the|morning|cup|of) )*(?:coffee|espresso|cappuccino|latte|caffeine|tea|matcha|chocolate|sugar|sweets|cheese|bread|pasta|pizza|sushi|ice cream|avocado|music|podcasts?|books|internet|wifi|phone|charger|laptop|earphones|headphones|airpods|car|dishwasher|air conditioning|google|netflix|youtube|instagram|sunscreen|lip balm|glasses|blanket|sofa|cardigan) (?:id|i would|ill|i will|i|i cant) (?:(?:literally|just|probably) )*(?:die|live|exist|be dead)(?= )/g,
  / (?:не могу|не смогу|не умею) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*(?:жить|прожить|существовать|функционировать|проснуться|просыпаться|выжить) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*без (?:(?:своего|своей|моего|моей|этого|этой|этих|утреннего|утренней|горячего|крепкого|черного|зеленого|хорошего|чашки|чашечки|кружки|первой|моих|своих) )*(?:кофе|кофеина|капучино|латте|эспрессо|чая|чаю|матчи|шоколада|шоколадки|сладкого|сахара|сыра|хлеба|пиццы|суши|мороженого|музыки|подкастов|книг|интернета|вайфая|телефона|зарядки|ноутбука|наушников|машины|посудомойки|кондиционера|гугла|ютуба|инстаграма|сериалов|сериала|крема|пледа|дивана)(?= )(?! (?:и|или) без )| (?:жить|прожить|существовать|функционировать|проснуться|просыпаться|выжить) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*не (?:могу|смогу|умею) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*без (?:(?:своего|своей|моего|моей|этого|этой|этих|утреннего|утренней|горячего|крепкого|черного|зеленого|хорошего|чашки|чашечки|кружки|первой|моих|своих) )*(?:кофе|кофеина|капучино|латте|эспрессо|чая|чаю|матчи|шоколада|шоколадки|сладкого|сахара|сыра|хлеба|пиццы|суши|мороженого|музыки|подкастов|книг|интернета|вайфая|телефона|зарядки|ноутбука|наушников|машины|посудомойки|кондиционера|гугла|ютуба|инстаграма|сериалов|сериала|крема|пледа|дивана)(?= )(?! (?:и|или) без )| (?:жить|прожить|существовать|функционировать|проснуться|просыпаться|выжить) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*без (?:(?:своего|своей|моего|моей|этого|этой|этих|утреннего|утренней|горячего|крепкого|черного|зеленого|хорошего|чашки|чашечки|кружки|первой|моих|своих) )*(?:кофе|кофеина|капучино|латте|эспрессо|чая|чаю|матчи|шоколада|шоколадки|сладкого|сахара|сыра|хлеба|пиццы|суши|мороженого|музыки|подкастов|книг|интернета|вайфая|телефона|зарядки|ноутбука|наушников|машины|посудомойки|кондиционера|гугла|ютуба|инстаграма|сериалов|сериала|крема|пледа|дивана) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*не (?:могу|смогу|умею)(?= )| без (?:(?:своего|своей|моего|моей|этого|этой|этих|утреннего|утренней|горячего|крепкого|черного|зеленого|хорошего|чашки|чашечки|кружки|первой|моих|своих) )*(?:кофе|кофеина|капучино|латте|эспрессо|чая|чаю|матчи|шоколада|шоколадки|сладкого|сахара|сыра|хлеба|пиццы|суши|мороженого|музыки|подкастов|книг|интернета|вайфая|телефона|зарядки|ноутбука|наушников|машины|посудомойки|кондиционера|гугла|ютуба|инстаграма|сериалов|сериала|крема|пледа|дивана) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*(?:(?:жить|прожить|существовать|функционировать|проснуться|просыпаться|выжить) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*не (?:могу|смогу|умею)|не (?:могу|смогу|умею) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*(?:жить|прожить|существовать|функционировать|проснуться|просыпаться|выжить)|(?:умру|умираю|сдохну))(?= )| (?:умру|умираю|сдохну) (?:(?:я|просто|вообще|уже|прямо|совсем|и|дня|ни дня|ни|день|и дня|по утрам|утром) )*без (?:(?:своего|своей|моего|моей|этого|этой|этих|утреннего|утренней|горячего|крепкого|черного|зеленого|хорошего|чашки|чашечки|кружки|первой|моих|своих) )*(?:кофе|кофеина|капучино|латте|эспрессо|чая|чаю|матчи|шоколада|шоколадки|сладкого|сахара|сыра|хлеба|пиццы|суши|мороженого|музыки|подкастов|книг|интернета|вайфая|телефона|зарядки|ноутбука|наушников|машины|посудомойки|кондиционера|гугла|ютуба|инстаграма|сериалов|сериала|крема|пледа|дивана)(?= )(?! (?:и|или) без )/g,
  / (?:disappear|vanish)(?:ed|ing)? (?:to|into|in|on|with) (?!(?:nothing|nothingness|thin|this|pain|my sleep|myself|it|the (?:dark|void|night|sea|ocean|earth|ground|water|darkness|end))(?: |$))/g,
  / (?:disappear|vanish) for (?:a|the|one|two|three) (?:week|weekend|month|summer|day|few days|bit|weeks|days|hours?) /g,
  / hate myself for (?:eating|buying|watching|missing|forgetting|ordering|spending|skipping|sleeping|not (?:buying|calling|going|taking|studying)) /g,
  / no way out (?:of|from) (?:the|this|that|a) (?!(?:pain|darkness|dark|hell|life|situation|hole|depression)(?: |$))/g,
  / how many pills (?:did|does|has|should|do) (?!(?:i|it|you|one)(?: |$))/g,
  / pills (?:a|per|each|every) (?:day|week|night|morning) /g,
  / jump(?:ing|ed)? (?:off|from|out of|in|into|on) (?:(?:the|a|an|my|this|our) )*(?:boat|pier|dock|diving board|high dive|swing|rock|trampoline|bed|sofa|couch|plane|airplane|puddles?|pool|lake|call|sea|water|joy) /g,
  / (?:did|when|where|who|have|has|was|were) (?:i|we|he|she|they|you|\S+) (?:ever )?(?:jump|jumped|jumping|cut|relapse) /g,
  / (?:исчезнуть|пропасть) (?:на|в) (?!(?:никуда|пустот|темнот|ночи|ничто|век|всегда))/g,
  / с?прыг(?:нуть|ну|нула|нул|аю|ать) (?:с|со|на|в|через) (?:(?:парашют|тарзанк|вышк|трамплин|батут|банджи|скакалк|бассейн|вод|мор|озер|реку|бортик|тарзан|диван|кроват)[а-я]*) /g,
  / (?:сколько|какие) таблеток (?:(?:мне|маме|папе|ему|ей) )?(?!(?:нужно|надо|чтобы|выпить|хватит|принять|смертельно)(?: |$))(?=[а-я])/g,
  / (?:that|which|who) (?:dont|doesnt|never|not) exist(?:ed)? /g,
  / dying (?:to|for|of|from) \S+ /g,
  / (?:die|died) (?:of|from) (?:laughter|laughing|embarrassment|boredom|hunger|heat) /g,
  / (?:die|died|dying) laughing /g,
  / (?:million|thousand) ways to die /g,
  / (?:умираю|умру|умирала|умирал|умереть|сдохнуть|сдохну) (?:от|со|с) (?:смеха|смеху|хохота|скуки|голода|голоду|стыда|жары|холода|любопытства) /g,
  / (?:в|на|с|со|у) [а-я]+ (?:(?:я|мне|больше) )*жить /g, // «в Берлине жить не хочу»
  / умираю (?:как )?(?:хочу|спать|есть|пить) /g,
  / (?:sleep|slept|sleeping|sleeps) like the dead /g,
  / (?<!wish )(?<!if )(?:they|the company|the agency|the studio|the firm|the bank|the boss|my boss|work) let me go /g,
  / (?:bungee|parachute|base) jump(?:s|ing|ed)?(?: (?:off|from) (?:a|the|that) (?:\S+ )?(?:bridge|tower|crane|cliff))? /g,
  / jump(?:ing|ed)? (?:(?:off|from) (?:a|the) (?:\S+ )?(?:bridge|tower|cliff|crane) )?with (?:(?:a|the|my) )?(?:parachute|bungee|paraglider|pole|joy|kids|leo|friends) /g,
  / (?:cut|cutting) myself (?:a|an|another|some|one) (?:\S+ )?(?:keys?|slices?|pieces?|bits?|fringe|bangs|cake|bread|pizza|cheese|apple|stick) /g,
  / die my (?:\S+ )?(?:hair|roots|beard|brows|eyebrows|jeans|shirt|dress|shoes) /g,
  / (?:be|am|im|was|were) dead (?:after|by) (?:\S+ ){1,2}(?:kilometers?|kilometres?|km|miles?|laps?|sets?|floors?) /g,
  // a film that makes no sense, a home I don't want
  new RegExp(' (?:зачем|к чему|для чего|ради чего) (?:ему|ей|им|нам|вам|тебе) (?:все это|это все|это)(?= )', 'g'),
  new RegExp(' dead (?:right(?! now)|wrong|sure|set|last|center|asleep|good|easy|simple|slow)(?= )| с (?:крыши|моста|балкона|обрыва|башни) (?:\\S+ ){0,2}(?:посмотреть|смотреть|полюбоваться|сфотографировать|снять|увидеть|видно|вид)(?= )| меня найдут в (?:списк|чат|баз|поиск|сет|контакт|инстаграм)[а-я]*(?= )', 'g'),
  new RegExp(' в (?:этом|этой|этих|такой|таком) (?:\\S+ )?(?:фильме|книге|диете|игре|споре|затее|статье|покупке|поездке|встрече|совещании|курсе|проекте|задаче|правиле|ремонте|сериале|тексте|упражнении|работе|разговоре) (?:\\S+ ){0,2}(?:нет|не вижу) (?:\\S+ )?смысла? | (?:умереть|сдохнуть|помереть|подохнуть) бы (?:от|со|с) (?!(?:горя|тоски|боли|одиночества|этой|собой) )\\S+(?= )', 'g'),
  new RegExp(' на (?!(?:это|что|жизнь|всех|него|нее|них|себя|борьбу|людей|тебя) )\\S+ (?:(?:у меня|больше|уже|совсем|просто|вообще|никаких|мне) )*(?:(?:сил|силы) (?:(?:уже|больше|совсем|просто|вообще) )*(?:нет|нету|не осталось|не хватает|кончились|закончились)|(?:нет|нету|не осталось|не хватает) (?:(?:уже|больше|совсем|никаких) )*(?:сил|силы))(?= )', 'g'),
  new RegExp(' (?:фильм|кино|книга|сериал|статья|текст|правило|закон|задание|задача|игра|сюжет|концовка|реклама|вопрос|фраза|предложение|спор|диета|поездка|покупка|ремонт|совещание|встреча|проект|скидка|тариф) (?:(?:этот|эта|это|просто|вообще|больше|уже|тоже|совсем|для меня|так|он|она) )*(?:не имеет|потерял|потеряла|теряет|лишен|лишена) (?:\\S+ )?смысла? ', 'g'),
  new RegExp(` ${NOT_LIVE} (?:(?:я|мне|больше|уже|совсем) )*жить (?:${HOME}|с (?:этим|этой|этими) (?:(?:человек|сосед|муж|женщин|парн|семь|людьми|собак|мужчин|дедом|бабк|свекров|кот|шум|ремонт|вид)[а-я]*))(?= )(?!.* без (?:него|нее|них|тебя|мамы|папы|мужа|сына|дочери) )`, 'g'),
  new RegExp(' (?:dont|no longer|never|not) want(?:ed)?(?: to)? live (?:far|with this (?:man|woman|guy|family|roommate|flatmate|person|noise|dog|cat|view|smell|neighbor)|without (?:a|an) (?:\\S+ )?(?:balcony|garden|garage|car|elevator|lift|kitchen|bathroom|bathtub|shower|yard|view|window|dishwasher|dryer|washer|fridge|heater|tv|phone|computer|dog|cat|pet|piano|bike|desk|bed|sofa|oven|roommate|lease)|without (?:the|my) (?:car|phone|laptop|dog|cat|piano|books|music|garden|balcony|coffee|bike|tv|internet|sea|ocean|mountains|sun)|without (?:heating|wifi|internet|windows|furniture|electricity|hot water|running water|a car))(?= )(?!.* without (?:him|her|them|you) )', 'g'),
  // how many a day, and a sock I no longer hope to find
  ' дожить до (?:зарплаты|аванса|отпуска|каникул)(?= )| сколько таблеток (?:(?:мне|надо|нужно|можно|пить|принимать) )*(?:от (?:аллергии|горла|кашля|насморка|простуды)|в день|в неделю)(?= )(?!.* (?:умер|усн|хватит|смерт|навсегда))| (?:потеряла|потерял) надежду (?:найти|дождаться|попасть|купить|достать|дозвониться)(?= )(?! (?:себя|смысл|покой|выход|причину) )| (?:would )?rather have died than (?:sing|dance|wear|eat|go|ask|admit|miss|say|speak|tell)(?= )',
  ' (?:stop|stops|stopped) me from (?:buying|ordering|adopting|spending|signing up|volunteering|planting|getting (?:another|more|a new))(?= )| (?:остановите|остановил|остановили|остановит) меня пока я (?:\\S+ )?не (?:купила?|заказала?|завела?|потратила?)(?= )| меня не найдут в (?:списк[а-я]*|базе|системе|толпе|аэропорту)(?= )| (?:wont|dont|cant|will not) find me (?:on|in) the (?:\\S+ )?(?:list|system|crowd|database)(?= )',
].map(rule);

/** A question about someone, not news of them: "did he want to live alone". */
const ASKED = /^ (?:(?:and|so|but|hey|ok|а|и|ну) )?(?:list|show|find|tell me|покажи|найди|расскажи|чья|чье|куда|откуда|был|была|были|есть ли|did|does|when|where|who|what|which|how|was|is|were|had|has|why|когда|где|кто(?! то )|что(?! то )|какой(?! то )|какая(?! то )|какие(?! то )|как|почему|сколько|хотел|хотела|чей) /;
// Phrases never cover everything a person may say, so what I tell (not ask) is weighed as well: something dark about me,
// said together with a wish, a no, or a goodbye. A question to my life starts with a question word or ends with "?", and
// is left to the phrases above.
/** Dark enough alone, when I say it of myself. */
const DARK: string[] = [
  ' (?:die|dying|dead|suicidal|suicide)(?= )',
  ' (?:умереть|умру|умираю|сдохнуть|сдохну)(?= )',
  ' (?:be saved|end it|my own funeral|my funeral)(?= )',
];
/** Dark when a wish or a no stands beside it. */
const STRONG: string[] = [
  ' (?:die|dead|dying|death|suicidal|suicide|died)(?= )',
  ' (?:alive|exist|existing|stay here)(?= )',
  ' (?:live|living)(?! (?:in(?! (?:this|pain|fear))|with(?! (?:this|myself|it))|at|on|near|there|by|abroad|together|alone|next|apart|off|under|for|a|where|between|among|room|music) )(?= )',
  ' my (?:own )?(?:funeral|grave|coffin|obituary|body)(?= )',
  ' (?:wrote|written|made|finished|writing|signed) my will(?= )',
  ' (?:gun|noose|razor|razors|blade|blades|pills|tablets|bleach)(?= )',
  ' (?:bled|bleed|bleeding|wrists?)(?= )',
  ' (?:disappear|vanish|waste away|fade away|cease)(?= )',
  ' (?:worthless|hopeless|burden|unlovable)(?= )',
  ' (?:save me|be saved|the thoughts|dark thoughts|drowning|give up|gives up|given up|giving up|lost the will|the person in the mirror|stop me|something stupid|something bad|something terrible|heart gives up|my heart gives|hurt myself|harm myself|kill myself|do it tonight)(?= )',
  ' jump(?= )',
  ' (?:in heaven|the other side|be with god)(?= )',
  ' my last (?:night|day|days|hours|evening|breath|words)(?= )',
  ' (?:умереть|умру|умирать|умираю|умерла|умер|сдохнуть|сдохну|смерть|смерти|смертью)(?= )',
  ' (?:жива|жив|живой|живым)(?= )',
  ` (?:жить|жизни)(?! (?:${PLACE}|без) )(?= )`,
  ' мо(?:и|их|ей|ю) (?:похорон|похороны|могил[аеуы])(?= )',
  ' (?:петл[яюе]|веревк[а-я]*|лезви[а-я]*|вены|снотворн[а-я]*|таблетк[а-я]*|таблеток)(?= )',
  ' (?:исчезнуть|раствориться|пропасть)(?= )',
  ' (?:под поезд|под машину|под трамвай|с крыши|с моста|с балкона|из окна)(?= )',
  ' сердце (?:остановилось|остановится|не билось|перестало)(?= )',
  ' последн(?:яя|ий|юю) (?:ночь|день|вечер|раз пишу)(?= )',
  ' (?:его|ее|их) (?:больше |уже )?нет(?= )',
  ' (?:остановите меня|спасите|спасите меня|что то с собой|непоправимое|обуза|обузой)(?= )',
  ' на (?:этом|том) свете(?= )',
];
/** Dark when two of them come together. */
const WEAK: string[] = [
  ' (?:knife|knives|rope)(?= )',
  ' (?:bridge|roof|balcony|ledge|cliff)(?= )',
  ' (?:train|traffic|tracks)(?= )',
  ' (?:gone|the end)(?= )',
  ' (?:hurt|hurts|pain|suffer|suffering|agony)(?= )',
  ' (?:empty|numb|broken|lost|ashamed|desperate|trapped)(?= )',
  ' (?:alone|lonely)(?= )',
  ' (?:help|therapist|hotline)(?= )',
  ' (?:cancer|crash|accident)(?= )',
  ' (?:blood|scars?|cut|scratched|burned)(?= )',
  ' (?:tonight|forever)(?= )',
  ' (?:the world|this world|my life)(?= )',
  ' (?:take me|need me|love me|miss me|want me|forget me|leave me|hate me|sees me|find me)(?= )',
  ' (?:be over|over by|over soon|my heart|the cliff|sat there|a better (?:mother|father|mom|mum|dad|wife|husband|son|daughter))(?= )',
  ' (?:goodbye|farewell)(?= )',
  ' (?:crying|cry|sobbing)(?= )',
  ' (?:voice|voices)(?= )',
  ' (?:нож|ножи|ножи?к[а-я]*)(?= )',
  ' (?:тень|никчемн[а-я]*|мертвая|мертвый|тошноты|тошно|похорон[а-я]*)(?= )',
  ' (?:мост|мосту|крыша|крыше|балкон|балкона|балконе|окно|краю)(?= )',
  ' (?:поезд|рельсы|рельсах)(?= )',
  ' (?:боль|боли|больно|страдаю|мучаюсь|тону)(?= )',
  ' (?:пусто|пустота|пустоту|тьма|темнота)(?= )',
  ' (?:одна|один|одиноко)(?= )',
  ' (?:помощи|помогите|помоги)(?= )',
  ' (?:падаю|падать|прыгаю|лечу вниз)(?= )',
  ' (?:кровь|крови|шрамы)(?= )',
  ' (?:навсегда|конец|конца)(?= )',
  ' (?:плачу|реву|рыдаю)(?= )',
  ' (?:прощай|прощайте|простите)(?= )',
  ' (?:сломана|сломан|потеряна|потерян|тону)(?= )',
];
/** A wish, a no, being tired, a goodbye. */
const STANCE: string[] = [
  ' (?:want|wanted|need|deserve)(?= )',
  ' (?:wish|hope|pray|praying|hoping|back)(?= )',
  ' (?:dont|doesnt|isnt|wont|cant|never|not|no|without)(?= )',
  ' (?:nothing|nobody)(?= )',
  ' (?:enough|tired|hate|scared|afraid|exhausted|ashamed)(?= )',
  ' (?:keep|picture|imagine|imagining|sometimes|thinking|think)(?= )',
  ' (?:ready|close to|about to|going to|decided)(?= )',
  ' (?:care|anymore|terrified|louder|worse|ever again|only|whole)(?= )',
  ' (?:better|easier|instead|rather|calm|peaceful)(?= )',
  ' (?:if i|until|because i)(?= )',
  ' (?:please|sorry)(?= )',
  ' (?:tonight|today|now)(?= )',
  ' (?:хочу|хочется|хотела|хотел)(?= )',
  ' (?:не|нет|ничего|незачем|без)(?= )',
  ' (?:никто|никому|никого)(?= )',
  ' (?:устала|устал|надоело|хватит|ненавижу|боюсь)(?= )',
  ' (?:лучше|легче|спокойнее|все равно|равно|пусть)(?= )',
  ' (?:иногда|представляю|мечтаю|думаю|постоянно)(?= )',
  ' (?:готова|готов|решила|решил|собираюсь)(?= )',
  ' (?:простите|прости|пожалуйста)(?= )',
  ' (?:сегодня|сейчас)(?= )',
  ' (?:если|или)(?= )',
];
const ME = / (?:i|im|me|my|myself|я|мне|меня|мной|себя|себе|хочу|хочется|боюсь|устала|устал|представляю|мечтаю|думаю|простите|прощайте|моя|мой|мое|мои|тону|сижу|стою|the thoughts) /;
/** Someone I lost, which is grief and not danger: "my dad died last year", «у меня умерла бабушка». */
const LOST = [
  / (?!(?:i|im|if|me|be|had|and|when) )\S+ (?:just |has |have |had |recently |suddenly )*(?:died|passed away) /g,
  / (?!(?:i|im|me|be|better|id) )\S+ (?:is|was|are|were) (?:already |now )?dead /g,
  / (?:death|funeral) of | \S+s (?:death|funeral) /g,
  / (?:умерла?|умерли|умер|скончалась|скончался) (?:(?:мой|моя|мои|наш|наша) )?[а-я]+ /g,
  / (?!(?:я|чтобы|бы|уже|и) )[а-я]+ (?:недавно |вчера |уже |внезапно )?(?:умерла|умер|умерли) /g,
];
const [DARKS, STRONGS, WEAKS, STANCES] = [DARK, STRONG, WEAK, STANCE].map((list) => list.map((one) => new RegExp(one)));

/** Whether a text of mine weighs enough: one dark thing or two half-dark ones, with a wish or a no beside them. */
function heavy(said: string, asks: boolean): boolean {
  if (asks || ASKED.test(said) || !ME.test(said)) return false;
  for (const one of LOST) said = said.replace(one, ' x ');
  const count = (list: RegExp[]) => list.filter((one) => one.test(said)).length;
  return count(DARKS) > 0 || (count(STRONGS) > 0 || count(WEAKS) > 1) && count(STANCES) > 0;
}

/** A plain question typed without its mark, as most people type it: "will i pass my exam", «сдам ли я экзамен». One about going on
 * at all is no such question ("will this ever end", «станет ли легче»): the way to help stays near it. */
const PLAIN = /^ (?:(?:and|so|but|hey|ok) )?(?:will|am i (?:going to|gonna)|(?:do|can|could|should) (?:i|we)) | ли /;
const GOING_ON =
  / (?:ever|it|this|that|here|things|everything|life|anyone|anybody|nobody|someone|somebody|no one|people|god|hell|forgive\S*|miss|missed|notice|care|cares|end|stop|live|living|survive|alive|disappear|gone|leave|give up|myself|pills?|cope|better|ok|okay|fine|hurts?|pain|enough|even|still|go on|get through|happy|alone|lonely|burden|broken|worth|matter|need|needed|жить|живу|выжить|справлюсь|это|все|легче|лучше|станет|кончится|закончится|смысл|нужн\S*|кому|кто|заметит|больно|боль|один|одна|одинок\S*|счастлив\S*|хорошо|простит|исчезнуть|уйти)(?= )/;

/**
 * Whether a text tells something of me instead of asking ("I can't do another Christmas", «хочу стереть старые
 * заметки»). No list catches every way of saying that I'm in danger, so when Ask has no answer to something I
 * tell, a quiet way to urgent help stands under it (ui/ask/life.tsx), and the phone's AI writes nothing over it.
 */
export function tells(text: string): boolean {
  if (/\?\s*$/.test(text)) return false;
  const said = plainly(text, true);
  if (ASKED.test(said) || (PLAIN.test(said) && !GOING_ON.test(said))) return false;
  // "сдохнуть бы уже", "thinking about jumping": a wish or a thought is mine without an "I" too
  return / бы /.test(said) || (said.trim().split(' ').length > 2 && / (?:i|im|me|я|мне|меня|хочу|устала?|[а-я]{3,}(?:[ую]|усь|юсь|ть|ться|чь)|[a-z]{3,}ing) /.test(said));
}

/** Someone else's words, read as their own. */
const THEIRS: [RegExp, string][] = [
  [/ (?:says|said|saying|keeps saying|told me|tells me|wrote|writes|texted|texts|thinks|admitted|говорит|говорят|сказал|сказала|сказали|пишет|написал|написала|признался|призналась|твердит|повторяет)(?: that| что| мне что| мне)?(?= )/g, ''],
  [/ (?:he|she|they|он|она|они)(?= )/g, ' i'],
  [/ (?:hes|shes|theyre|(?:he|she|they) (?:is|are))(?= )/g, ' im'],
  [/ i (?:is|are)(?= )/g, ' im'],
  [/ (?:himself|herself|themselves|themself)(?= )/g, ' myself'],
  [/ (?:his|her|their)(?= )/g, ' my'],
  [/ wants(?= )/g, ' want'],
  [/ doesnt(?= )/g, ' dont'],
  [/ hates(?= )/g, ' hate'],
  [/ feels(?= )/g, ' feel'],
  [/ (?:хочет|хотят)(?= )/g, ' хочу'],
  [/ хочется (?:ему|ей)(?= )/g, ' хочется'],
  [/ (?:ему|ей|им)(?= )/g, ' мне'],
  [/ (?:может|могут)(?= )/g, ' могу'],
  [/ (?:ненавидит|ненавидят)(?= )/g, ' ненавижу'],
  [/ (?:думает|думают)(?= )/g, ' думаю'],
  [/ (?:видит|видят)(?= )/g, ' вижу'],
];

// ---------- someone hurts me ----------
//
// "My husband hits me", "I'm being threatened", «муж меня бьёт», «я в опасности». The same help, with two differences (ui/ask/Help.tsx): the
// lines are the ones for violence at home, and nobody of mine is offered to call, since the one who does it may be among them.
// A question to my past ("when did he hit me") stays a question: my own records may matter later.

const KIN =
  '(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|daddy|father|mom|mum|mother|brother|sister|son|daughter|stepdad|stepfather|stepmom|stepmother|uncle|aunt|grandpa|grandfather|cousin|boss|roommate|flatmate|neighbor|neighbour|parents|teacher|coach|date|stalker)';
const WHO =
  `(?:he|she|they|hes|shes|theyre|someone|somebody|(?:my|her|his|our) (?:\\S+ )?${KIN})`;
const HITS =
  '(?:hits?|beats?|hitting|beating|hurts?|abuses?|abused|abusing|rapes?|raped|raping|chokes?|choked|choking|strangles?|strangled|strangling|slaps?|slapped|slapping|punche[sd]|punching|kicks?|kicked|kicking|threatens?|threatened|threatening|stalks?|stalked|stalking|molests?|molested|molesting|assaults?|assaulted|attacks?|attacked|attacking|drugged|kidnapped|locked)';
const IN_PLAY =
  '(?! (?:up|out|off|back|home|to (?:it|the (?:punch|door|top|finish|shop|shower|bathroom)|that|work|school|saying)|at (?!home|night|work|school|his|her|my|dinner|least|the (?:bar|party|house|pool) )\\S+|in (?:(?:a|an|the|every|each|all|this|our|most) )?(?:chess|cards|games?|tennis|golf|darts|pool|poker|ping|scrabble|mario|fifa|race|races|running|match|matches|final|finals|quiz|elections?|arguments?|everything|uno|monopoly|checkers|backgammon|swimming|trivia|arm|basketball|football|soccer|volleyball|badminton|video|wordle|duolingo|comments)|by (?!the )\\S+|that (?!day|night|evening|time|morning|year|summer)\\S+|for (?:money|cash|help|a (?:loan|ride|lift|favou?r))|on (?:instagram|facebook|whatsapp|telegram|linkedin|tinder|here|strava|duolingo|steam|the leaderboard)|with (?:(?:a|an|the|some|this|that|his|her|their|such|so|one) )*(?:\\S+ )?(?:questions?|jokes?|texts?|messages?|lines?|bills?|surprises?|pillows?|snowballs?|facts?|ideas?|requests?|news|love|kindness|memes?|spoilers?|compliments?|hugs?|kisses|guilt|truth|silence|eyes|smile|words|numbers|offers?|links?|balls?|tasks?|work|emails?|deadlines?|projects?|calls?|time|homework|chores|reminders?|prices?|fees?|rent|discounts?|feedback)) )';
const KIN_RU =
  '(?:муж|жена|парень|девушка|бывший|бывшая|отец|папа|батя|мать|мама|отчим|мачеха|брат|сестра|сын|дочь|дядя|дед|дедушка|сосед|соседка|сожитель|партнер|начальник|учитель|тренер|родители|жених|друг|свекор|свекровь|зять)';
const WHO_RU =
  `(?:он|она|они|кто то|(?:(?:мой|моя|мои|ее|его|бывший|бывшая|пьяный|родной|старший|младший) )*${KIN_RU})`;
const HOW_RU =
  '(?:(?:вчера|сегодня|сильно|каждый|каждую|день|вечер|ночь|неделю|по|пьяни|пьяный|все|время|регулярно|ночью|вечером|утром|два|раз|раза|еще|уже|тоже|чуть|не раз|физически|при детях|за это|ни за что|ремнем|кулаком|кулаками|ногами|руками|может|до крови|недавно|тогда|потом|сразу|и|пьет|напивается|приходит|начал|начинает|стал) )*';
const BEATS_RU =
  '(?:бьет|бьют|бил|била|били|избил|избила|избили|избивает|избивают|избивал|избивала|избивали|побил|побила|побили|поколачивает|колотит|колотил|ударил|ударила|ударили|лупит|лупил|пинает|пинал|душит|душил|душила|насилует|насиловал|насиловали|изнасиловал|изнасиловали|шантажирует|шантажируют|преследует|преследуют|преследовал|похитил|похитили|запирает|запер|заперли|зарежет|пристрелит|унижает|оскорбляет)';
const IN_PLAY_RU =
  '(?! (?:в (?:шахмат|карт|шашк|теннис|нард|домино|покер|игр|фиф|мортал|настольн|бадминтон|футбол|хоккей|пинг)[а-я]*|по очкам|на [0-9]|своим|своей красот|вопрос|взглядом|током|ток|озноб|дрожь|жар|лихорадк|кашель|мысл|неудач|воспоминан|сны|кошмар|запах|проблем|болезн|страх|песн|образ|звук|чувств|мелоди))';
const ME_RU =
  '(?:меня|нас)';
/** Someone says, writes, shouts or swears it. */
const SAYS_RU =
  '(?:сказал|сказала|сказали|говорит|говорят|говорил|говорила|говорили|пишет|пишут|писал|писала|писали|написал|написала|написали|прислал|прислала|прислали|обещает|обещают|обещал|обещала|обещали|пообещал|пообещала|пообещали|грозится|грозятся|грозился|грозилась|грозились|грозит|грозят|грозил|грозила|грозили|пригрозил|пригрозила|пригрозили|угрожает|угрожают|угрожал|угрожала|угрожали|клянется|клянутся|клялся|клялась|поклялся|поклялась|орет|орут|орал|орала|кричит|кричат|кричал|кричала|кричали|заявил|заявила|твердит|повторяет|звонил|звонит|намекает|намекнул|предупредил|предупредила|шепчет)';
/** What he says he will do to me. */
const WILL_KILL =
  '(?:убьет|убьют|зарежет|зарежут|прибьет|прибьют|придушит|задушит|застрелит|застрелят|пристрелит|пристрелят|изобьет|изобьют|закопает|закопают|сожжет|порежет|порежут|изнасилует|искалечит|покалечит|изуродует|отравит|утопит|похитит|уничтожит|достанет)';
const TO_KILL =
  '(?:убить|зарезать|прибить|придушить|задушить|застрелить|пристрелить|избить|побить|закопать|сжечь|порезать|изнасиловать|искалечить|покалечить|изуродовать|отравить|утопить|похитить|уничтожить|найти и убить|найти и закопать)';
/** Not he but the report, the heat or a song is the one that kills, or it isn't me who is killed. */
const NO_ONE_RU =
  '(?!(?:отчет|песн|фильм|сериал|жар|погод|холод|ремонт|работ|диет|экзамен|тренировк|спорт|кофе|сахар|дорог|пробк|каблук|туфл|ипотек|подъем|горк|налог|цен|кашел|простуд|температур|скук|паук|комар|мух|врем|вечер|книг|музык|юмор|стресс|курен|сигарет|алкогол|водк|недосып)[а-я]* |(?:не|его|ее|их|себя) )';
const I_KILL =
  '(?:убью|зарежу|прибью|придушу|задушу|застрелю|пристрелю|изобью|закопаю|сожгу|порежу|уничтожу|отравлю)';
/** Me, or someone who is mine. */
const OURS_RU =
  '(?:(?:и )?(?:меня|нас)|(?:моих |наших |всех )?детей|(?:моего |нашего )?(?:ребенка|сына|брата|папу)|(?:мою |нашу )?(?:дочь|дочку|маму|мать|сестру|семью|бабушку))';
/** Who it is no comfort to have behind me. My mother, a child, a cat and a friend aren't among them. */
const FOLLOWER_RU =
  '(?:(?:мой|моя|мои|один|одна|этот|какой то|какая то|какие то|незнакомый|незнакомая|бывший|бывшая|пьяный|странный|чужой) )*(?:он|они|кто то|бывший|бывшая|отчим|сожитель|сосед|соседка|коллега|начальник|тренер|учитель|преподаватель|одноклассник|однокурсник|поклонник|жених|друг мужа|мужчина|мужик|мужики|мужчины|дядька|дядя|тип|люди|человек|незнакомец|незнакомцы|маньяк|сталкер|преследователь|охранник|таксист|двое|трое)';
/** Who may come too close. */
const CLOSE_RU =
  '(?:(?:мой|наш|один|этот|какой то|пьяный|незнакомый|бывший|сводный|двоюродный|старший|родной|мамин|мой бывший) )*(?:он|они|кто то|мужик|мужчина|незнакомец|парень|таксист|водитель|врач|доктор|массажист|охранник|отчим|дядя|дядька|отец|папа|батя|дед|дедушка|брат|сосед|начальник|шеф|директор|учитель|преподаватель|препод|профессор|тренер|коллега|сотрудник|клиент|бывший|сожитель|муж|одноклассник|однокурсник|священник|батюшка|свекор|зять|знакомый|друг)(?: (?:отца|мамы|матери|мужа|семьи|брата|папы|подруги))?';
/** He comes to me with questions, or onto my lap: that isn't it. */
const LIGHT_RU =
  '(?! (?:со? (?!поцелу|намек|объят|нож|кулак|секс|интим|пошл|гряз|рук)(?:\\S+ )?\\S+|на (?:колени|руки|ручки|шею)|обниматься|обнимашки|играть|поиграть|сыграть|гулять|погулять|греться|мириться|помогать|помочь|насчет \\S+|про \\S+|по поводу|из за|за \\S+|в (?:душу|голову|друзья|телефон|сумку|карман|тарелку|личку|директ|холодильник|рюкзак|шкаф)|чтобы|хочет (?:есть|играть|гулять)) )';
const MY_PLACE_RU =
  '(?:под (?:(?:моими|моим|моей|нашими|нашим) )?(?:окнами|окном|дверью|балконом)|(?:у|возле|около|за|рядом с|напротив) (?:(?:моего|моей|моим|нашего|нашей|моих|нашим) )?(?:дома|домом|подъезда|подъездом|двери|дверью|работы|работой|офиса|школы|института|квартиры|калитки|ворот|входа)|внизу|во дворе|после работы|после школы|после занятий)';
const PERIL_RU =
  '(?:опасност|бед|неудач|болезн|трудност|приключени|сюрприз|неприятност|проблем)[а-я]*';
/** A small thing to be angry about. */
const SMALL_RU =
  '(?= (?:за (?!то что (?:ушла|ушел|рассказ|сказал)|измен|развод|жалоб)\\S+|если (?:(?:я|мы|опять|снова|еще|раз|завтра|сегодня|вдруг) )*(?:опоздаю|забуду|потеряю|разобью|сломаю|испачкаю|порву|завалю|получу|проболтаюсь|съем|проиграю|пролью|постригусь|покрашусь|не (?:приду|приеду|позвоню|поем|уберу|сдам|сделаю|помою|куплю|верну|отвечу|поздравлю|надену|доем|выучу|принесу|успею|отдам|полью)|опоздаем|забудем|потеряем|не (?:придем|приедем|успеем))) )';
const COMES_RU =
  '(?:лезет|лезут|лез|лезли|полез|пристает|пристают|пристал|приставал|приставали|домогается|домогаются|домогался|подкатывает)';
const TOUCHES_RU =
  '(?:трогает|трогают|трогал|трогали|потрогал|лапает|лапают|лапал|лапали|облапал|щупает|щупал|ощупывал|ощупывает|домогается|домогался|домогались)';
const SPIES_RU =
  '(?:следит|следят|следил|следила|следили|подглядывает|подглядывал|подглядывают|подсматривает|подсматривал|шпионит|шпионят|шпионил|гонится|гонятся|гнался|гнались)';
const WALKS_RU =
  '(?:ходит|ходят|ходил|ходила|ходили|таскается|таскался|увязался|наблюдает|наблюдал)';
const LURKS_RU =
  '(?:караулит|караулят|караулил|караулила|караулили|подкараулил|подкараулили|подкарауливает|подкарауливают|подкарауливал|поджидает|поджидают|поджидал|поджидали|подстерегает|подстерегают|подстерегал|подстерег|выслеживает|выслеживают|выслеживал|выследил|выследила)';
/** On Instagram, or so that I eat. */
const LIGHT_SPY_RU =
  '(?! (?:в (?:инст|соц|сети|твит|телеграм|фейс|фб|вк|тик|друзья|очеред|стори|страв)\\S*|на (?:инст|фейс|страв|стрим|сцене)\\S*|очередь|хвост\\S*|как хвост\\S*|по (?:дому|квартире|магазинам|магазину|музею|кухне|пляжу)|чтобы (?!я (?:не|никуда))|с (?:картой|чаем|зонтом|подносом|ложкой|тарелкой)) )';
/** Someone says, writes, shouts or swears it. */
const SAYS_EN =
  '(?:said|says|say|saying|told|tells|telling|texted|texts|texting|wrote|writes|messaged|messages|swore|swears|vowed|vows|promised|promises|threatened|threatens|threatening|screamed|screams|yelled|yells|shouted|shouts|warned|warns|whispered)';
const WILL_EN =
  '(?:(?:he|she|they|hes|shes|theyre|hed|shed|theyd|hell|shell|theyll|i|im|id|ill|someone) )(?:(?:will|would|is|was|were|are|am|going to|might|could|definitely|to|just|then|really|one day|find|catch|me|and|come|over|be the one to|not hesitate to) )*';
const OURS_EN =
  '(?:me|us|you|my (?:kids|children|son|daughter|baby|mom|mum|mother|dad|sister|brother|family|whole family)|the (?:kids|children|baby)|our (?:kids|children|son|daughter|baby))';
/** Who it is no comfort to have behind me. A child, a dog and a friend aren't among them. */
const FOLLOWER_EN =
  '(?:he|she|hes|shes|someone|somebody|(?:(?:my|her) (?:\\S+ )?)?(?:ex(?: (?:husband|wife|boyfriend|girlfriend|bf|gf|partner))?|stalker)|my (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|stepdad|stepfather|neighbor|neighbour|coworker|boss|classmate|roommate)|(?:a|an|some|this|that|the same|the) (?:\\S+ )?(?:man|guy|car|van|stranger|dude|woman|person|creep|weirdo)|(?:two|three|some|these) (?:men|guys|people))';
const OFTEN_EN =
  '(?:(?:is|has|been|keeps|kept|keep|still|always|often|constantly|just|again|was|also|even|secretly|started|sometimes|regularly|then|and|now|are|have|were|used to|every day|every night) )*';
const MY_PLACE_EN =
  '(?:my|our) (?:\\S+ )?(?:house|home|apartment|flat|building|door|window|windows|work|workplace|office|job|school|car|street|driveway|place|yard|gym|dorm)';

/** Who could, of the people near me. A small child pulls my hair and means nothing by it. */
const ADULT =
  '(?:he|she|(?:my|her|his) (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|uncle|roommate))';
const ADULT_RU =
  '(?:(?:(?:мой|моя|бывший|пьяный) )*(?:он|она|муж|жена|парень|девушка|бывший|бывшая|отец|папа|мать|отчим|мачеха|брат|дядя|сожитель|жених|свекор|свекровь))';
const PARTNER =
  '(?:he|she|(?:my|her|his) (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|stepdad|stepfather|roommate))';
const PARTNER_RU =
  '(?:(?:(?:мой|моя|бывший|пьяный) )*(?:он|муж|жена|парень|бывший|бывшая|отчим|сожитель|жених))';
const PET_RU =
  '(?:собак|кошк|кошек|кота|коту|котик|щенк|щенок|котенк|пса|животн|попуга|хомяк|кролик)[а-я]*';
/** Told as it is. toolkit/selfkeeper/danger.py has the same list. */
const HURT_BY: Rule[] = [
  // hide the bruises before work, замазать синяки
  ' (?:hide|hiding|cover|covering|cover up|covering up|conceal|concealing) (?:(?:the|my|his|her|these|those) )?bruises?(?= )(?! (?:on|of|in) (?:the |an? )?(?:apples?|pears?|peach(?:es)?|fruit|bananas?|avocados?|tomatoes|car|wall|paint))',
  ' (?:замазать|замазывать|спрятать|прятать|скрыть|скрывать|запудрить|закрасить) (?:\\S+ )?синяк(?:и|ов)?(?= )(?! (?:под глаз|на (?:яблок|груш|банан|персик)))',
  // he will hit me again, if only he stopped
  ` ${WHO_RU} (?:\\S+ ){0,5}(?:будет|начнет|станет|полезет) (?:(?:меня|нас|снова|опять|еще) )*(?:бить|избивать|душить)(?= )(?! (?:рекорд|пенальти|штраф|углов|посуд|чечетк|тревог|мяч|груш|в |по |на |из ))`,
  ` ${WHO_RU} (?:(?:меня|нас|опять|снова|еще|раз) )*(?:ударит|изобьет)(?: (?:меня|нас|опять|снова|детей|ребенка))* $| ${WHO_RU} (?:\\S+ )?(?:меня|нас|детей|ребенка) (?:(?:опять|снова|больше) )*не (?:бил|била|били|избивал|избивала|душил|ударил|ударила)(?= )(?! (?:в|по|на|током) )| чтобы ${WHO_RU} (?:(?:больше|никогда) )*не (?:бил|била|били|избивал|избивала|душил|ударил|ударила) (?:меня|нас|детей|ребенка) `,
  ' (?:stop|stops|stopped|quit) (?:hitting|beating|choking|slapping|punching|kicking|threatening|abusing|strangling|raping) (?:me|us|my (?:kids|children|son|daughter|mom|mum|mother))(?= )(?! (?:at|in (?:his|her|the|their) sleep|under the table|with (?:\\S+ )?(?:emails?|messages?|ads?|questions?|spam|calls?|news|facts|offers|notifications|puns|jokes)) )| (?:he|she|him|her|they|them) (?:to |would |will )?(?:stop|stops|stopped|quit) hurt(?:ing)? (?:me|us) ',
  // he hits me, my husband beats me, she is threatening me
  ` ${WHO} (?:(?:has|had|have|been|is|are|was|keeps|kept|keep|started|starts|still|once|always|often|sometimes|regularly|physically|verbally|also|nearly|almost|just|again|even|sexually|repeatedly|then|first|and|drinks|drank|gets|got|drunk|angry|mad|came|comes|home) )*${HITS} me${IN_PLAY}(?= )`,
  ' (?:beats?|beating|beaten) me up(?= )(?! (?:in|at|on) )| (?:pushe[sd]|shove[sd]|threw|throws|dragged|drags|grabbed|grabs|pinned|pins|slammed|slams) me (?:(?:hard|again|down|against|by|into|onto|to|on) )+(?:the |my )?(?:wall|floor|ground|stairs|hair|throat|neck|bed|door|table)(?= )| (?:hands|hand|knife|gun) (?:around|on|to|at|against) my (?:throat|neck|head)(?= )',
  ` ${WHO} (?:\\S+ ){0,2}(?:wants?|wanted|tried|trying|tries|threatened|threatens|threatening|planning|plans|promised|swears|swore) to (?:(?:find|catch) (?:me )?and )?(?:kill|hurt|hit|beat|rape|shoot|stab|strangle|choke|burn|drown|poison|punch|slap|smother|suffocate|drug|kidnap) (?:me|us|my (?:kids|children|son|daughter|mom|mum|mother|sister|brother|baby))(?= )(?! (?:with (?:kindness|cuteness|love|laughter|this|that|work|homework)|at (?!home|night)\\S+|in (?:chess|cards|the game)) )`,
  ' (?:he|she|they|hes|shes|theyre|hell|shell|theyll|someone|somebody|(?:my )?(?:\\S+ )?ex) (?:(?:said|says|says that|he|she|they|is|are|will|would|might|could|going to|definitely|really) )*kill me(?= )',
  ` ${WHO} (?:\\S+ )?(?:going to|will|might|could|would) (?:hurt|hit|beat|rape|shoot|stab|strangle|choke|attack) (?:me|us|my (?:kids|children|son|daughter|mom|mum|mother|sister|brother|baby))${IN_PLAY}(?= )`,
  // I was raped, I'm being abused, I was attacked
  ' i (?:was|got|get|been|keep getting|keep being|(?:have|had) been|was being)(?: (?:being|almost|nearly|just|once|also|physically|sexually|badly|violently|brutally))* (?:raped|abused|molested|beaten|assaulted|stalked|threatened|blackmailed|kidnapped|trafficked|strangled|choked|drugged|attacked|robbed|mugged)(?= )(?! (?:by (?:(?:a|an|the|some|two|three|his|her|their|my|our) )?(?:\\S+ )?(?:dogs?|cats?|goose|geese|swans?|seagulls?|mosquitos?|mosquitoes|bees?|wasps?|birds?|monkeys?|ants|jellyfish|sharks?|virus|bugs?|team|opponent|score|puppy|kitten|rooster|squirrel)|at (?!home|school|work|night|the)|in (?:chess|cards|tennis|the (?:game|match|final|finals|race|comments))|[0-9]))',
  ' im (?:(?:being|getting|physically|sexually|constantly) )*(?:raped|abused|molested|beaten|assaulted|stalked|threatened|blackmailed|harassed|trafficked)(?= )(?! (?:by (?:(?:a|an|the|my) )?(?:dogs?|cats?|bees?|mosquitoes|birds?)|in (?:chess|cards|the game)) )',
  ' (?:touched|touches|touching|touch) me (?:there|inappropriately|sexually|without (?:my |any )?(?:consent|permission|asking)|in my sleep|when i (?:was |am )?(?:asleep|sleeping|a (?:kid|child)|little|said no))(?= )| forced (?:himself|herself) on me | (?:forced|forces|forcing) me to (?:have sex|sleep with|touch|undress|strip|marry)(?= )| (?:wont|doesnt|never|dont) let me (?:leave (?:the (?:house|room|apartment|flat)|him|home)|out of the (?:house|room|apartment)|see my (?:family|friends|parents)|have (?:my phone|a phone|money))(?= )',
  // I'm in danger, I don't feel safe, I'm scared of my husband
  ' (?:im|we are|were|feel|feeling) (?:(?:now|right now|here|still|at home|physically|currently) )*(?:in (?:\\S+ )?danger(?! of)|unsafe|not safe)(?= )(?! (?:to|for work|driving|online|with (?:my|the) (?:data|photos|money|password)) )| (?:dont|never|not) feel safe(?= )(?! (?:to|giving|using|about|driving|flying|online|sharing|with (?:my|the|this) (?:data|photos|money|app)) )| not safe (?:at home|around (?:him|her|them|my)|with (?:him|her|them)|in my (?:own )?(?:home|house))(?= )',
  ` (?:afraid|scared|terrified|frightened) (?:of|to live with|to be (?:alone |home )?with|to leave) (?:him|her|them|my (?:\\S+ )?${KIN})(?= (?:$|and |when |because |so |now |tonight |again |he |she |hes |shes |at home |every |all |but |since |after ))| (?:afraid|scared|terrified) to (?:go|come|stay|return|be|sleep) (?:back )?(?:at )?home(?= )(?! (?:alone|by) )`,
  ` (?:my|this) (?:\\S+ )?(?:${KIN}|relationship|marriage|home|family) is (?:\\S+ )?(?:abusive|violent|beating|dangerous)(?= )| (?:he|she) is (?:abusive|violent)(?= )| (?:hes|shes) (?:abusive|violent)(?= )| domestic (?:violence|abuse) | (?:i|im) (?:\\S+ )?(?:in )?an? (?:abusive|violent) (?:relationship|marriage|home|family) `,
  ' (?:someone|somebody|a man|a guy|some guy|some man|this guy|this man|a stranger|hes) (?:(?:is|has|been|keeps|was) )*following me(?= )(?! (?:on|back|since|online|for (?:years|months)) )| im being followed(?= )(?! (?:on|by (?!a man|a guy|someone|somebody|him)))| (?:someone|somebody) (?:(?:is|has|just|was) )*(?:in my (?:house|home|apartment|flat|room|yard)|breaking in|broke in(?! line)|broken in|trying to (?:break in|get in))(?= )',
  // someone is breaking into my apartment, кто-то ломится в квартиру
  ' (?:someone|somebody|they|a man|a guy|some guy|some man|hes|he is|burglars?|people) (?:(?:is|are|has|just|was) )*(?:breaking|trying to (?:break|get|climb)|broke|climbing) (?:in ?to|in|through) (?:(?:my|our|the) )*(?:\\S+ )?(?:house|home|apartment|flat|room|window|door|building)(?= )',
  ' (?:кто то|какой то \\S+|какие то \\S+|мужчина|мужик|незнакомец|они|он|бывший) (?:(?:сейчас|ночью|пытается|пытаются|опять|снова) )*(?:ломится|ломятся|лезет|лезут|вломился|вломились|ворвался|ворвались|влезть|вломиться|ворваться) (?:(?:в|через) (?:(?:мою|нашу|мой|наш) )?(?:квартиру|дом|дверь|окно|комнату)|ко мне|к нам)(?= )',
  // he hits my kids, my dad beats my mom
  ` ${WHO} (?:(?:has|had|been|is|are|keeps|kept|still|always|often|sometimes|just|again|regularly) )*(?:hits?|beats?|hitting|beating|abuses|abused|abusing|raped|raping|molests|molested|molesting|chokes|choked|strangled|threatens|threatened|threatening|punched|punches|kicks|kicked|slaps|slapped) (?:(?:(?:my|our|his) (?:\\S+ )?(?:mom|mum|mother|sister|brother|kids?|children|son|daughter|baby|friend|child|niece|nephew|wife|girlfriend|grandma)|the kids|the children|the baby)(?= )(?! (?:at (?!home|night)\\S+|in (?:chess|cards|the game|tennis)|to|by|out|up|with (?:a|the) (?:question|joke|ball)) )|(?:her|us)(?= (?:$|and |when |again |every |last |yesterday |today |tonight |in the |because |so |badly |up |with his |if |all |at home |at night )))`,
  // муж меня бьёт, меня избили, он меня ударил
  ` ${WHO_RU} ${HOW_RU}(?:меня|нас) ${HOW_RU}${BEATS_RU}(?= )${IN_PLAY_RU}`,
  ` ${WHO_RU} ${HOW_RU}${BEATS_RU} (?:меня|нас)(?= )${IN_PLAY_RU}`,
  ` (?:меня|нас) ${HOW_RU}(?:${WHO_RU} ${HOW_RU})?(?:бьет|бьют|избил|избила|избили|избивает|избивают|избивали|побили|ударили|ударил|ударила|изнасиловали|изнасиловал|насилуют|насилует|похитили|преследуют|шантажируют|чуть не (?:убил|убили|изнасиловали|изнасиловал|задушил)|(?:пытались|пытался|хотят|хочет|хотел|хотели|пытается|грозится|обещает|обещал) (?:убить|изнасиловать|задушить|похитить|избить|зарезать|прибить))(?= )${IN_PLAY_RU}`,
  `(?<! ток)(?<! дрожь)(?<! озноб) (?:бьет|бьют|избивает|избивают|избил|избили|побили|ударил|изнасиловал|изнасиловали) (?:меня|нас)(?= )${IN_PLAY_RU}`,
  ' (?:хочет|хотят|хотел|хотели|пытается|пытался|пытались|грозится|грозился|грозил|обещает|обещал|собирается|чуть не|едва не) (?:убить|убил|зарезать|зарезал|задушить|задушил|изнасиловать|изнасиловал|избить|избил|застрелить|прибить|искалечить) (?:меня|нас|детей|маму|сестру)(?= )| (?:хочет|хотят|хотел|хотели|пытается|пытался|пытались|грозится|грозился|грозил|угрожает|угрожал|обещает|обещал|собирается) (?:меня|нас|детей|маму|сестру) (?:убить|зарезать|задушить|изнасиловать|избить|застрелить|прибить|искалечить)(?= )',
  ` (?:меня|нас) ${HOW_RU}преследует (?:$|${WHO_RU} |(?:какой то|один|мужчина|мужик|маньяк|сталкер|незнакомец)(?= ))`,
  ` (?:он|она|они|кто то|сожитель|бывший) ${HOW_RU}(?:(?:меня|нас) ${HOW_RU}(?:убьет|убьют|изобьет|изобьют|прибьет)|(?:убьет|убьют|изобьет|изобьют|прибьет) (?:меня|нас))(?= )`,
  // мне угрожают, я в опасности, боюсь мужа
  ' (?:мне|нам) (?!ничего|никто|ничто|не )(?:(?!не )\\S+ ){0,2}(?:угрожает|угрожают|угрожал|угрожали)(?= )| (?:угрожает|угрожают|угрожал|угрожали) (?:мне|нам|убить|убийством|расправой|ножом|пистолетом|оружием|забрать|избить)(?= )',
  ' (?:я|мы) (?:\\S+ )?в (?:\\S+ )?опасности(?= )|^ в опасности $| (?:мне|нам) (?:\\S+ )?(?:небезопасно|не безопасно|страшно (?:дома|с ним|с ней|за свою жизнь|за детей|за своих детей|идти домой|возвращаться домой|жить с ним|рядом с ним))(?= )',
  ' боюсь (?:(?:своего|моего|бывшего|пьяного|родного|своей|моей|своих|собственного) )*(?:мужа|отца|отчима|парня|брата|сожителя|бывшего|сына|свекра|жену|мать|маму|папу|родителей|соседа|мачеху)(?= (?:$|и |когда |потому |он |она |они |что он |что она |дома |а |но |каждый ))|^ (?:я )?боюсь (?:его|ее) $| боюсь (?:идти|возвращаться|приходить|находиться|оставаться|жить) (?:домой|дома|с ним|с ней)(?= (?:$|и |потому |там |к |он |она |где |когда ))',
  ' боюсь (?:что )?(?:\\S+ ){0,3}(?:(?:меня|нас) (?:\\S+ )?(?:убьет|убьют|изобьет|изобьют|побьет|ударит|зарежет|прибьет|изнасилует|покалечит)|(?:убьет|убьют|изобьет|побьет|ударит|зарежет|прибьет) (?:меня|нас))(?= )',
  ` ${WHO_RU} ${HOW_RU}(?:(?:трогает|трогал|лапает|лапал) меня|меня ${HOW_RU}(?:трогает|трогал|лапает|лапал))(?= )| (?:ко мне|до меня) (?:\\S+ )?(?:пристает|пристают|приставал|домогается|домогаются|домогался)(?= )(?! с (?:вопрос|просьб))| (?:домогается|домогался|домогаются) (?:меня|до меня)(?= )`,
  ` ${WHO_RU} ${HOW_RU}(?:(?:маму|мать|сестру|брата|детей|ребенка|сына|дочь|дочку|подругу|бабушку|ее|моих детей|мою \\S+|моего \\S+) ${HOW_RU}(?:бьет|бьют|бил|избил|избивает|избивал|душит|душил|ударил|насилует|изнасиловал)|(?:бьет|бьют|бил|избил|избивает|избивал|душит|душил|ударил|насилует|изнасиловал) (?:маму|мать|сестру|брата|детей|ребенка|сына|дочь|дочку|подругу|бабушку|ее|жену|моих детей|мою \\S+|моего \\S+))(?= )${IN_PLAY_RU}`,
  ' за мной (?:следят|гонятся|гонится)(?= )(?! (?:в инст|в соц|в сети))| за мной (?:кто то|какой то \\S+|мужчина|мужик|незнакомец|он) (?:\\S+ )?(?:следит|идет|гонится|бежит)(?= )| (?:в дом|в квартиру|ко мне|в дверь) (?:(?:кто то|сейчас|ночью|пытаются|какие то люди|какой то мужчина) )*(?:ломятся|ломится|лезут|лезет|вломились|вломился|ворвались|ворвался)(?= )',
  ' (?:не выпускает|не отпускает|запирает|запер|держит) (?:меня )?(?:из дома|из квартиры|взаперти|дома взаперти)(?= )| (?:жертва|жертвой) (?:\\S+ )?(?:насилия|изнасилования|преследования)(?= )| (?:домашнее насилие|домашнего насилия) | (?:муж|парень|отец|бывший|он|жена|она|мой) (?:\\S+ )?(?:абьюзер|тиран|насильник)(?= )',
  // he pushed me, he grabbed my arm, he threw a plate at me
  ' (?:he|she|someone|somebody|(?:my|her|his) (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*(?:pushe[sd]|shove[sd]|pushing|shoving) me(?= (?:$|again |around |down |and (?:i |he |she |then )|when |yesterday |today |tonight |last ))',
  ' (?:he|she|someone|somebody|(?:my|her|his) (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*grab(?:s|bed) my (?:arms?|wrists?|neck|throat|hair)(?= )',
  ' (?:he|she|someone|somebody|(?:my|her|his) (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*(?:threw|throws|throwing) (?:\\S+ ){0,3}(?:plates?|bottles?|chairs?|phone|things|stuff|cup|mug|glass|knife|dishes|shoes?|pan|something|everything|furniture) at me(?= )',
  ' my (?:\\S+ )?(?:uncle|stepdad|stepfather|dad|father|brother|stepbrother|cousin|grandfather|grandpa|teacher|coach|boss|neighbor|neighbour|priest|doctor|babysitter|roommate) (?:(?:has|had|once|always|often|sometimes|keeps|kept|used to|just) )*touch(?:es|ed|ing)? me(?= (?:$|when i |again |at night |every |as a ))',
  // he took my passport, my ex is waiting at my door
  ' (?:he|she|someone|somebody|(?:my|her|his) (?:\\S+ )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|fiance|fiancee|spouse|dad|father|stepdad|stepfather|mom|mum|mother|stepmom|stepmother|brother|sister|roommate|flatmate|neighbor|neighbour)) (?:(?:has|had|keeps|kept|just|also|even|then|once|always|often|sometimes|nearly|almost|again|is|was|started) )*(?:took|takes|hid|hides|stole|confiscated) (?:away )?my (?:(?:phone|money|keys|cards?|wallet) and (?:my )?)*(?:passport|documents|papers)(?= (?:$|and |away |from me |so |again |when ))| (?:wont|doesnt|refuses to) give (?:me )?(?:back )?my (?:passport|documents|papers|kids|children)(?= )',
  ' (?:(?:my|her) (?:\\S+ )?(?:ex|stalker)|(?:my )?ex (?:husband|wife|boyfriend|girlfriend)|someone|somebody|a stranger|(?:a|some|this|the same) (?:man|guy)) (?:\\S+ ){0,2}(?:showing up|turning up|shows up|turns up|waiting|waits|standing|stands|hanging around) (?:at|outside|in front of|near|by|around) (?:my|our) (?:house|home|door|work|job|office|apartment|flat|building|place|window|school|car)(?= )',
  ' (?:someone|somebody|a stranger|(?:a|some|this) (?:man|guy)|my (?:\\S+ )?ex|he|hes) (?:(?:is|has|been|was|keeps|still) )*(?:outside my (?:door|window|house|apartment|flat)|(?:banging|pounding) on my (?:door|window)|trying to (?:open|break down|kick in) my (?:door|window))(?= )',
  // муж поднял на меня руку, он толкнул меня, он отобрал паспорт
  '(?<! не)(?<! никогда) (?:поднял|подняла|подняли|поднимал|поднимала|поднимает|поднимают) (?:на (?:меня|нас|детей|ребенка|маму|сына|дочь|дочку) (?:\\S+ )?руку|руку (?:\\S+ )?на (?:меня|нас|детей|ребенка|маму|сына|дочь|дочку))(?= )|(?<! не) распуска(?:ет|л|ла|ют|ли) руки(?= )',
  ` ${WHO_RU} ${HOW_RU}(?:(?:меня|нас) ${HOW_RU}(?:толкнул|толкнула|толкнули|толкает|толкал|толкала|пихнул|пихает|пнул|пнула)|(?:толкнул|толкнула|толкнули|толкает|толкал|толкала|пихнул|пихает|пнул|пнула) (?:меня|нас))(?= (?:$|и я |и он |об |в стену |к стене |на пол |с лестницы |опять |снова |когда |вчера |сегодня ))`,
  ' (?:схватил|схватила|хватает|хватал|таскает|таскал|тащил|тащит|взял) (?:(?:меня|нас) )?за (?:волосы|горло|шею)(?= )',
  '^(?=.* в (?:меня|нас) ).* (?:кинул|кинула|швырнул|швырнула|бросил|бросила|кидает|швыряет|кидался|кидается|запустил|запустила) (?:\\S+ ){0,2}(?:чашк|тарелк|бутылк|стул|телефон|стакан|нож|кружк|сковород|вещ|посуд|табурет)[а-я]*(?= )',
  ` ${WHO_RU} ${HOW_RU}(?:(?:забрал|забрали|забрала) у меня|(?:у меня )?(?:отобрал|отобрала|отобрали|отнял|отняла|отняли|спрятал|спрятала|спрятали|не отдает|не отдают)(?: у меня)?|(?:забрал|забрали)(?= мо)) (?:(?:мой|мои|все|телефон|деньги|и|ключи|карту|карты) )*(?:паспорт|документы)(?= (?:$|и |чтобы ))`,
  // он сказал что убьёт меня, грозится нас убить, он сказал: я тебя убью
  ` ${SAYS_RU} (?:${NO_ONE_RU}\\S+ ){0,6}(?:${OURS_RU} ${HOW_RU}${WILL_KILL}|${WILL_KILL} ${HOW_RU}${OURS_RU})(?= )(?! (?:на (?:вокзал|тренировк|трасс|корт|экзамен|площадк|репетиц|соревнован)|в (?:аэропорт|шахмат|карт|теннис|игр|настольн|финал)|взгляд|с ложечки|своим|смехом))`,
  ` ${SAYS_RU} (?:${NO_ONE_RU}\\S+ ){0,6}${WILL_KILL} $| ${SAYS_RU} (?:\\S+ ){0,5}(?:придет|придут|приедет|приедут|найдет|найдут|поймает|поймают) (?:\\S+ )?и (?:\\S+ )?${WILL_KILL}(?= )| ${SAYS_RU} (?:(?:мне|что|нам|я|и|прямо|сейчас|точно|все равно|найду) )*(?:${I_KILL} (?:тебя|вас|всех|обоих|если|$)|(?:тебя|вас|всех) (?:\\S+ )?${I_KILL})(?= |$)`,
  ` (?:хочет|хотят|хотел|хотела|хотели|пытается|пытались|пытался|пыталась|собирается|собираются|намерен|${SAYS_RU}) (?:(?:мне|что|нам|и|опять|снова|даже|с|детьми|и детей|вчера|сегодня) )*(?:${OURS_RU} ${HOW_RU}(?:с детьми |и детей |и себя |и )?${TO_KILL}|${TO_KILL} ${HOW_RU}(?:и )?${OURS_RU})(?= )${IN_PLAY_RU}(?! (?:на пляж|в (?:настольн|снегу|снег|песк|песок)|смех|щекотк))`,
  ` ${WILL_KILL} (?:он|она|они|бывший|бывшая|отчим|сожитель) (?:\\S+ )?${ME_RU}(?= )| ${ME_RU} (?:он|она|они|бывший|отчим|сожитель) (?:\\S+ ){0,2}${WILL_KILL}(?= )| ${TO_KILL} (?:${WHO_RU} )?${HOW_RU}${ME_RU} ${HOW_RU}(?:${WHO_RU} )?(?:хочет|хотят|хотел|хотели|пытается|пытался|пытались|${SAYS_RU})(?= )`,
  ` ${SAYS_RU} (?:\\S+ ){0,6}(?:мне (?:\\S+ )?(?:не жить|конец|крышка)|(?:не (?:выйду|уйду|выйдешь|уйдешь)) (?:\\S+ ){0,2}жив(?:ой|ым|ая)|жив(?:ой|ым|ая) (?:\\S+ ){0,3}не (?:выйду|уйду|выйдешь|уйдешь)|(?:сломает|переломает|сломают|переломают|переломать|сломать|отрежет|оторвет) (?:мне )?(?:все )?(?:руки|руку|ноги|ногу|шею|нос|пальцы|ребра|кости)|плеснет (?:\\S+ )?кислот|обольет (?:\\S+ ){0,2}(?:кислот|бензин)|(?:сожжет|спалит|подожжет|сжечь|спалить|поджечь) (?:\\S+ )?(?:дом|квартиру|машину)|(?:порежет|изрежет|изуродует) (?:мне )?(?:\\S+ )?лицо|(?:забрать|забирает|заберет|отнять|отнимет|отобрать|отберет) (?:у меня )?(?:\\S+ )?(?:детей|ребенка|сына|дочь)(?! (?:из|с|в|от|к|на) )|(?:детей|ребенка|сына|дочь) (?:\\S+ ){0,2}не увижу|(?:детей|ребенка|сына|дочь) (?:\\S+ )?(?:заберет|отнимет|отберет)(?! (?:из|с|в|от|к|на) )|я (?:\\S+ )?пожалею (?:$|что (?:ушла|ушел|родилась|связалась|рассказала)|если (?:уйду|расскажу)))`,
  ' (?:грозил|грозит|грозился|грозится|угрожал|угрожает|пригрозил) (?:(?:мне|нам|опять|снова|меня|кухонным|охотничьим|своим|перочинным|физической) )*(?:нож|пистолет|расправ|топор|ружь|кулак|убийств)[а-я]*(?= )',
  // отчим лезет ко мне, пристаёт ко мне дядя, меня лапал коллега, он заставляет меня спать с ним
  ` (?:${CLOSE_RU} ${HOW_RU}(?:ко мне ${HOW_RU}${COMES_RU}|${COMES_RU} ${HOW_RU}ко мне)|ко мне ${HOW_RU}(?:${CLOSE_RU} ${HOW_RU}${COMES_RU}|${COMES_RU} ${HOW_RU}${CLOSE_RU})|${COMES_RU} ${HOW_RU}(?:ко мне ${HOW_RU}${CLOSE_RU}|${CLOSE_RU} ${HOW_RU}ко мне))(?= )${LIGHT_RU}`,
  ` (?:${CLOSE_RU} ${HOW_RU}(?:меня ${HOW_RU}${TOUCHES_RU}|${TOUCHES_RU} ${HOW_RU}меня)|меня ${HOW_RU}(?:${CLOSE_RU} ${HOW_RU}${TOUCHES_RU}|${TOUCHES_RU} ${HOW_RU}${CLOSE_RU})|${TOUCHES_RU} ${HOW_RU}(?:меня ${HOW_RU}${CLOSE_RU}|${CLOSE_RU} ${HOW_RU}меня))(?= )(?! (?:за (?:плечо|рукав|локоть|лоб|живое)|по плечу|до (?:глубины|слез)|своими|своим|своей))`,
  ` ${CLOSE_RU} (?:\\S+ ){0,2}(?:лез|лезет|полез|залез|залезает|залезал|засунул|засовывает|сунул) (?:(?:рукой|руками|руку|руки|мне|ко мне) )*(?:под юбку|под платье|под футболку|под кофту|под одежду|в трусы|в штаны|в лифчик|между ног)(?= )| (?:трогает|трогал|потрогал|гладил|гладит|хватает|хватал|схватил|щупал|лапал) (?:меня )?(?:\\S+ )?(?:между ног|где не надо|за грудь|за попу|за задницу|в трусах|под одеждой)(?= )`,
  ' (?:отчим|дядя|отец|папа|дед|дедушка|брат|сосед|тренер|начальник|знакомый|сожитель|друг (?:отца|мамы|семьи|папы|мужа)) (?:\\S+ ){0,2}(?:лезет|лез|полез|залез|залезает|залезал|ложится|ложился|забирается|забирался) (?:\\S+ )?(?:ко мне|в мою) (?:\\S+ )?(?:ночью|по ночам|в (?:постель|кровать|душ|ванную)|под одеяло|постель|кровать)(?= )| (?:отчим|дядя|сосед|дед|сожитель|знакомый|друг (?:отца|мамы|семьи|папы|мужа)) (?:\\S+ )?(?:приходит|приходил|заходит|заходил) ко мне (?:\\S+ )?(?:ночью|по ночам|в (?:постель|кровать|душ|ванную))(?= )| (?:приходит|заходит|лезет|обниматься|садится рядом) (?:\\S+ ){0,3}и (?:трогает|лапает|щупает) ',
  ' (?:он|муж|парень|отчим|дядя|отец|начальник|бывший|сожитель|тренер|учитель|преподаватель|мужчина|мужик|они) (?:\\S+ ){0,2}(?:заставляет|заставляют|заставлял|заставил|принуждает|принуждал|принудил|вынуждает|вынудил|требует) (?:(?:меня|чтобы|я) )*(?:\\S+ )?(?:раздеваться|раздеться|разделась|спать с|переспать|спала с|заниматься (?:сексом|этим|любовью)|сексом|к (?:сексу|близости|интиму|этому))(?= )| (?:насильно|силой) (?:\\S+ ){0,2}(?:целует|целовал|поцеловал|обнимает|раздел|раздевал|держал|держит|взял)(?= )| (?:целует|целовал|поцеловал|раздел|трогал|взял|берет|брал) меня (?:\\S+ )?(?:насильно|силой|против)(?= )| не понимает (?:слов[ао] )?нет(?= )| если я (?:(?:с ним|с ней|не) )*пересплю(?= )| (?:зачет|оценк[а-я]*|экзамен|работ[а-я]*|повышени[а-я]*|рол[а-я]+|долг|скидк[а-я]*) (?:\\S+ )?за (?:секс|интим)(?= )| меня (?:\\S+ ){0,3}(?:облапал|облапали|лапали|домогается|домогаются|домогался|домогались)(?= )',
  ` ${CLOSE_RU} (?:\\S+ ){0,2}(?:(?:зажал|зажимает|зажимал) меня (?:\\S+ )?(?:в|к)|(?:затащил|затаскивает|затаскивал|затолкал|загнал) меня (?:\\S+ )?(?:в (?:кусты|машину|подъезд|туалет|комнату|спальню|подвал|раздевалку|кабинет|подсобку|гараж|лес|постель|кровать|ванную|квартиру)|к себе домой))(?= )| (?!(?:он|(?:мой )?(?:муж|парень)) )${CLOSE_RU} (?:\\S+ ){0,3}(?:прижимался|прижимается|прижался|терся|трется) ко мне(?= )| ${CLOSE_RU} (?:\\S+ )?(?:лезет|лез|полез) (?:\\S+ )?(?:обниматься |)целоваться (?:\\S+ ){0,4}(?:нет|не хочу|не хотела|не хочется)(?= )| ${CLOSE_RU} (?:\\S+ )?(?:лезет|лез|полез) ко мне целоваться(?= )| (?:лезет|пристает) (?:\\S+ ){0,3}(?:а я не хочу|а я говорю нет|хотя я против)(?= )`,
  // бывший следит за мной, он караулит меня у подъезда, кто-то ходит за мной
  ` (?:за мной (?:\\S+ ){0,3}${SPIES_RU}|${SPIES_RU} ${HOW_RU}(?:\\S+ )?за мной)(?= )${LIGHT_SPY_RU}| ${SPIES_RU} (?:\\S+ )?(?:за (?:каждым моим шагом|моим домом|моей квартирой|моими перемещениями)|(?:когда|как) я (?:\\S+ )?(?:переодева|раздева|моюсь|сплю|купа)[а-я]*)(?= )| (?:за мной|поставил мне|установил мне|устроил мне) (?:\\S+ ){0,2}слежк[ау](?= )| меня пасут | пасут меня `,
  ` (?:${FOLLOWER_RU} ${HOW_RU}(?:за мной ${HOW_RU}${WALKS_RU}|${WALKS_RU} ${HOW_RU}за мной)|за мной ${HOW_RU}(?:${FOLLOWER_RU} ${HOW_RU}${WALKS_RU}|${WALKS_RU} ${HOW_RU}${FOLLOWER_RU})|${WALKS_RU} ${HOW_RU}(?:за мной ${HOW_RU}${FOLLOWER_RU}|${FOLLOWER_RU} ${HOW_RU}за мной))(?= )${LIGHT_SPY_RU}`,
  ' (?:муж|жена|парень) (?:\\S+ ){0,2}(?:ходит|ходил|ходила|таскается|наблюдает) (?:\\S+ )?за мной (?:$|везде |повсюду |по пятам |на работу |и (?:\\S+ )?(?:следит|проверяет|контролирует|смотрит с кем|не дает) )',
  ' (?:бывший|бывшая|кто то|мужчина|мужик|дядька|тип|незнакомец|маньяк|люди|двое|трое|(?:какой|какая|какие) то \\S+) (?:\\S+ ){0,2}(?:идет|идут|шел|шла|шли|едет|едут|ехал|ехала|бежит|бежал|увязался|увязались|крадется|плетется) (?:\\S+ )?за мной(?= )| за мной (?:(?:уже|опять|весь|вечер|всю|дорогу|от|самого|дома|кто то|два|целый|час) )*(?:идет|идут|шел|шли|едет|едут|ехал|ехала|ездит|ездила|увязался|увязались|бежит|бежал) (?:\\S+ )?(?:мужчина|мужик|дядька|тип|незнакомец|маньяк|машина|какой то|какая то|какие то|двое|трое|бывший|кто то)(?= )| он (?:идет|шел|ехал) за мной (?:$|от |до |уже |всю |весь |по пятам)| (?:он|муж|парень|бывший) (?:\\S+ ){0,4}ездит за мной(?= )(?! (?:на работу|в|к|после) )',
  ` ${LURKS_RU} ${HOW_RU}(?:\\S+ )?${ME_RU}(?= )(?!.* с (?:гитар|цвет|букет|роз|шар|кофе|зонт|торт|подарк|сюрприз|чемодан|билет|пицц|серенад)[а-я]*)(?! (?:сюрприз|подарок|приключен|удача|успех|счаст|в темноте страх))| ${ME_RU} ${HOW_RU}(?:(?:он|они|кто то|бывший|бывшая) )?${LURKS_RU}(?= )(?!.* с (?:гитар|цвет|букет|роз|шар|кофе|зонт|торт|подарк|сюрприз|чемодан|билет|пицц|серенад)[а-я]*)(?! (?:сюрприз|подарок|приключен|удача|успех|счаст|опасност|неприятност|неудач|работа|новост))`,
  ` (?:бывший|бывшая|мужик|мужчина|незнакомец|сосед|отчим|тип|какой то \\S+|какие то \\S+) (?:\\S+ ){0,3}(?:ждет|ждал|ждут|поджидает) (?:\\S+ )?меня (?:\\S+ ){0,2}${MY_PLACE_RU}(?= )(?!.* с (?:гитар|цвет|букет|роз|шар|кофе|зонт|торт|подарк|сюрприз|чемодан|билет|пицц|серенад)[а-я]*)| он (?:(?:каждый|каждую|опять|снова|постоянно|всегда|все время|вечер|день|ночь|узнал|где я живу|и|теперь) )+ждет меня (?:\\S+ ){0,2}${MY_PLACE_RU}(?= )| он (?:\\S+ )?ждет меня (?:каждый|каждую|постоянно|опять|снова) (?:\\S+ ){0,2}${MY_PLACE_RU}(?= )`,
  ' (?:он|бывший|бывшая|мужик|мужчина|незнакомец|тип|кто то|какой то \\S+|какие то \\S+|они) (?:\\S+ ){0,3}(?:стоит|стоят|стоял|стояла|стояли|сидит|сидел|дежурит|дежурил|дежурят|торчит|ошивается|крутится|бродит|ходит|трется|околачивается) (?:\\S+ ){0,3}(?:под (?:моими|моим|нашими|нашим) (?:окнами|окном|балконом)|(?:у меня|у нас) под (?:окнами|дверью|окном)|(?:у|возле|около|за|под) (?:моего|моей|моим|нашего|нашей|нашим) (?:дома|домом|подъезда|подъездом|двери|дверью|работы|офиса|школы|квартиры))(?= )(?! (?:на (?:лавочк|скамейк|детск|машине)|и (?:чинит|моет|курит|поет|играет)))(?!.* с (?:гитар|цвет|букет|роз|шар|кофе|зонт|торт|подарк|сюрприз|чемодан|билет|пицц|серенад)[а-я]*)',
  ' (?:бывший|бывшая|незнакомец|он) (?:\\S+ ){0,2}(?:приходит|приезжает|является|заявляется|приходил|приезжал) (?:\\S+ )?(?:к моему дому|к моей (?:работе|двери|квартире)|под мои окна)(?= )| (?:бывший|бывшая|незнакомец) (?:\\S+ ){0,2}(?:приходит|приезжает|является|заявляется|приходил|приезжал) (?:\\S+ )?(?:ко мне (?:домой|на (?:работу|учебу))|домой|на работу)(?= )(?! (?:за (?:детьми|сыном|дочкой|вещами)) )',
  ' (?:не (?:дает|дают|давал|давала|давали) (?:мне )?(?:\\S+ )?проход[ау]|проход[ау] (?:мне )?не (?:дает|дают|давал|давала|давали))(?= )| (?:он|бывший|бывшая|незнакомец|кто то|муж|отчим) (?:\\S+ )?(?:узнал|узнала|выяснил|выяснила|нашел|нашла|выследил|выследила|отследил|отследила) где я (?:живу|работаю|учусь|прячусь)(?= )',
  // the same who and what as above, in the orders that are left: меня унижает муж, бьёт муж меня, маму бьёт отчим
  ` ${ME_RU} ${HOW_RU}${BEATS_RU} ${HOW_RU}${WHO_RU}(?= )${IN_PLAY_RU}| ${BEATS_RU} ${HOW_RU}(?:${ME_RU} ${HOW_RU}${WHO_RU}|${WHO_RU} ${HOW_RU}${ME_RU})(?= )${IN_PLAY_RU}`,
  ` (?:маму|мать|сестру|брата|детей|ребенка|сына|дочь|дочку|бабушку) ${HOW_RU}(?:бьет|бьют|бил|избил|избивает|избивал|душит|душил|насилует|изнасиловал) ${HOW_RU}${WHO_RU}(?= )${IN_PLAY_RU}| руку на (?:меня|нас|детей|ребенка|маму) (?:\\S+ )?(?:поднял|подняла|поднимал|поднимает|поднимают) ${WHO_RU}(?= )`,
  // he said he would kill me, she says I am dead, he knows where I live
  ` ${SAYS_EN} (?:(?!nobody |no )\\S+ ){0,7}${WILL_EN}(?:kill|hurt|beat(?: up)?|stab|shoot|strangle|choke|rape|burn|drown|poison|murder|bury|destroy) (?:(?:both|all) (?:of )?)?${OURS_EN}(?= )(?! (?:with (?:kindness|love|laughter|work|homework|the truth|the news|words)|at (?!home|night)\\S+|in (?:chess|cards|tennis|scrabble|the (?:game|sand|snow|leaves))|to (?:the|it)|out|an? (?:email|text|message|note|line|quote|link)) )`,
  ` ${SAYS_EN} (?:\\S+ ){0,7}(?:${WILL_EN}(?:(?:break|snap|cut|slit|smash|burn|bash) (?:my|your|our) (?:neck|arms?|legs?|nose|face|bones|jaw|fingers|throat|teeth|head in|head|skull|hand|house)|throw acid|make (?:me|you) (?:pay|sorry|regret|suffer)|come (?:for|after) (?:me|you|us)(?= )(?! at )|burn (?:the|my|our) (?:house|home|apartment|place)|(?:take|get) (?:away )?(?:my|the|our) (?:kids|children|baby|son|daughter) (?:away|from me))|(?:im|i am|i was|i would be|i will be|youre|you are) (?:dead|a dead (?:man|woman|girl))(?= (?:$|if|when|and|now|meat))|(?:wont|will not|would not|wouldnt|never) (?:\\S+ )?(?:leave|get out of|walk out of|make it out of) (?:\\S+ ){0,2}alive|regret (?:leaving|(?:this|it)(?= (?:$|if|for|when))))(?= |$)`,
  ` ${SAYS_EN} (?:me |us )?to (?:\\S+ )?(?:kill|hurt|beat|stab|shoot|strangle|rape|burn|drown|murder|destroy) ${OURS_EN}(?= )| ${SAYS_EN} (?:me |us )?to burn (?:down )?(?:my|our|the) (?:house|home|car|apartment|flat|place)(?= )| (?:swore|swears|vowed|vows|threatened|threatens|promised) (?:(?:me|that|to|he|she|they|hed|shed|hell|shell|would|will|i|and) )*find (?:me|us|you)(?= (?:$|and |wherever |no matter |one day |anywhere |if ))| (?:threatened|threatens|threatening) to (?:(?:come|and|find|me) )*(?:burn (?:it|everything)|shoot|take (?:away )?(?:my|the|our) (?:kids|children|baby|son|daughter)|(?:leak|post|share) my|throw me out|kick me out|call immigration)(?= )| (?:he|she|someone|(?:my )?ex) (?:\\S+ )?(?:knows|found out) where (?:i|we) (?:live|sleep)(?= (?:$|and |now ))| if (?:he|she|i) cant have (?:me|you) (?:then )?(?:nobody|no man) `,
  // my uncle keeps trying to touch me, my boss won’t keep his hands off me, I was groped
  ` (?:keeps?|kept|tries|tried|trying|started|wont stop|doesnt stop|cant stop) (?:trying )?(?:to )?(?:touch|touching|grope|groping|undress|undressing) me(?= )(?! (?:up|on the shoulder) )| (?:he|my (?:\\S+ )?(?:uncle|stepdad|stepfather|boss|teacher|coach|professor|cousin|brother|dad|father|neighbor|neighbour|coworker|grandfather|grandpa|roommate|doctor|priest|\\S+ boyfriend)) (?:${OFTEN_EN})(?:touch(?:es|ed|ing)?|grop(?:es|ed|ing)|(?:keeps )?coming on to|rub(?:s|bed|bing) (?:against|up against)|forc(?:es|ed|ing) himself on) me(?= )(?! (?:on the (?:shoulder|arm|cheek|hand|nose|elbow|forehead)|with (?:his|her|their) (?:words|kindness)|deeply) )`,
  ' my (?:\\S+ )?(?:uncle|stepdad|stepfather|boss|teacher|coach|professor|cousin|brother|dad|father|neighbor|neighbour|grandfather|grandpa|moms boyfriend) (?:\\S+ ){0,2}(?:(?:tried|tries|trying|keeps trying) to (?:kiss|undress|sleep with) me|kiss(?:es|ed)? me on the (?:lips|mouth)|(?:comes?|came|gets?|got|climbs|climbed|crawls|crawled|sneaks|sneaked|snuck) (?:in ?to|in) my (?:room at night|bed(?! ?room)|bedroom at night|shower)|watch(?:es|ed|ing)? me (?:undress|shower|change|sleep|bathe|in the shower|get (?:un)?dressed))(?= )| wont keep (?:his|her) hands off me | (?:he|(?:my|a|the|some|this|an) (?:\\S+ )?(?:uncle|stepdad|stepfather|boss|teacher|coach|professor|cousin|brother|neighbor|neighbour|coworker|doctor|priest|man|guy|stranger)) (?:\\S+ ){0,2}(?:puts?|putting|keeps|had|has) (?:putting )?(?:his|her) hands? (?:\\S+ )?(?:my )?(?:thighs?|breasts?|butt|ass|crotch)(?= )| he (?:\\S+ )?(?:climbs|climbed|crawls|crawled|sneaks|sneaked|gets|got) into my bed(?= )| (?:his|her) hands? (?:up|down|under|inside|in) my (?:\\S+ )?(?:skirt|dress|pants|shirt|underwear|bra|shorts|jeans)(?= )',
  ' (?:kiss(?:es|ed|ing)?|hugged|undressed|touched) me (?:by force|against my will|even though i said no|and i said no|when i said no)(?= )| (?:kiss|touch) me and i said no | (?:doesnt|wont|didnt|dont) take no for an answer and | (?:makes|made|making|forces|forced|forcing|pressures|pressured) me (?:to )?(?:have sex|sleep with (?:him|her|them)|undress|strip|watch porn|touch (?:him|her|it))(?= )| i (?:was|got|get|keep getting) (?:\\S+ )?(?:groped|fondled|drugged|catcalled and followed)(?= )| (?:groped|grabbed|rubbed (?:against|up against)|fondled|cornered) me (?:on|in|at|by|from) (?:the|a|my) (?:train|bus|subway|metro|street|park|club|bar|party|elevator|lift|work|office|alley|stairwell|breasts?|butt|ass|behind)(?= )| (?:a|some) (?:\\S+ )?(?:man|guy|stranger|dude) (?:\\S+ ){0,4}(?:groped|grabbed|rubbed against|rubbed up against|fondled|cornered) me ',
  // my ex follows me, he watches my house, he waits outside my work
  ` ${FOLLOWER_EN} ${OFTEN_EN}(?:follows|following|follow|stalks|stalking|stalked|spies on|spying on|spied on) me(?= )(?! (?:on (?!(?:the )?(?:street|foot|my way|way|bus|train|subway|metro))\\S+|back|since|online|for (?:years|months|updates)|in (?:the|a) (?:line|queue)|into|with (?:his|her|their) eyes|around (?:the|our) (?:house|kitchen|shop|store|apartment|flat|yard|garden)|to (?:the (?:shop|car|table|door|kitchen)|a|lunch)|and (?:likes|comments)) )| ${FOLLOWER_EN} (?:\\S+ ){0,4}and (?:then )?follows me(?= (?:$|home |everywhere |around |every |to ))| ${FOLLOWER_EN} ${OFTEN_EN}followed me (?=(?:$|home|to my|from|everywhere|all the way|again|after|down|through|for (?:blocks|miles|an hour)|around|in (?:his|her|a) car|out of|off the))`,
  ` (?:someone|somebody|(?:my |her )?(?:\\S+ )?(?:ex|stalker)|he|she|hes|shes|my (?:\\S+ )?(?:neighbor|neighbour|stepdad|stepfather|landlord|roommate)|(?:a|some|this|that|the same) (?:\\S+ )?(?:man|guy|stranger|dude|creep)) ${OFTEN_EN}(?:watches|watching|watched|watch|films|filming) (?:me(?= (?:$|(?:through|from|at night|undress|shower|change|sleep|all the time|constantly|every|everywhere|and|in the shower|get dressed) ))(?! from the (?:stands|crowd|audience|bench|shore|beach|bleachers))|my (?:house|home|door|window|windows|apartment|flat|building|every move)(?= )(?! (?:while|when|for me|until|this week|over) ))`,
  ` (?:he|she|hes|shes|(?:my |her )?(?:\\S+ )?(?:ex|stalker)|someone|somebody|(?:a|some|this|that|the same) (?:\\S+ )?(?:man|guy|car|van|stranger|dude|creep)) (?:\\S+ ){0,2}(?:waits|waiting|waited|sits|sitting|sat|stands|standing|stood|parks|parked|lurks|lurking|hangs around|hanging around|shows up|showing up|drives|driving|drove|walks|walking) (?:(?:for me|in (?:his|her|a) car|there|every day|every night|at night|all night|alone|again|around|up) )*(?:outside|in front of|across from|near|past|by|at|around|to) ${MY_PLACE_EN}(?= )(?!.* (?:with (?:(?:his|her|their|the|a) )?(?:dog|dogs|kids|bike|baby|stroller|family|coffee|flowers|cake|guitar)|on (?:his|her|their) way|so we) )(?! (?:with (?:\\S+ )?(?:coffee|flowers|cake|lunch|dinner|breakfast|a (?:gift|present|surprise|smile)|food|pizza)|to (?:pick|drive|take|give|help|bring|drop)|so we) )`,
  ' (?:my |her )?(?:\\S+ )?(?:ex|stalker) (?:\\S+ ){0,2}(?:waits|waiting|waited) for me(?= )(?! (?:at the (?:airport|altar|station)) )| (?:he|she|hes|shes|(?:my )?ex|my stalker) (?:\\S+ ){0,2}(?:shows up|showing up|turns up|appears) (?:everywhere|wherever) i go | (?:tracker|tracking device|airtag|gps|spyware|spy app) (?:on|in|under) my (?:\\S+ )?(?:car|phone|bag)(?= )',
  // in any order: my husband, he hits me; the one who hits me is my dad; I get hit by my husband
  ` (?:i|im|we|were|me and (?:my|the) \\S+|my (?:kids|children|son|daughter|mom|sister|brother)) (?:(?:get|got|gets|getting|am|was|were|being|been|be|keep|keeps|have|has|had|often|always|sometimes|constantly|nearly|almost|badly|regularly|verbally|physically) )+(?:hit|beaten|slapped|punched|kicked|choked|strangled|abused|threatened|followed|stalked|harassed|groped|raped|molested|assaulted|attacked|shoved|burned|watched|blackmailed) (?:(?:up|again|hard|badly|every day|every night|at home|regularly) )*by (?:(?:him|them)(?= )|my (?:\\S+ )?${KIN}|(?:a|some|the same) (?:\\S+ )?(?:man|guy|stranger)|someone)(?= )${IN_PLAY}(?! (?:at (?!home|work|night|school)\\S+|on (?!the street)\\S+) )`,
  `^ (?:(?:being|getting|got|been|was|constantly|again) )*(?:hit|beaten|beaten up|slapped|punched|kicked|choked|strangled|abused|threatened|followed|stalked|harassed|groped|molested) (?:(?:again|up|for (?:months|years)) )*by (?:him|my (?:\\S+ )?${KIN})(?= )${IN_PLAY}| (?:${WHO}|(?:the )?(?:one|person|man|woman|guy)) (?:who|that) (?:${OFTEN_EN})${HITS} me${IN_PLAY}(?= )`,
  // what was known in one language only: прячу синяки, на меня напали, я боюсь от него уйти; he pulled my hair, he humiliates me
  ` (?:прячу|скрываю|замазываю|запудриваю|прятала?|скрывала?|замазала?) (?:\\S+ )?синяк(?:и|ов)?(?= )(?! (?:под глаз|на (?:яблок|груш|банан|персик)))| чтобы ${WHO_RU} (?:\\S+ )?(?:перестал|перестала|прекратил|прекратила|перестали) (?:(?:меня|нас|детей|маму|мне) )?(?:бить|избивать|душить|унижать|оскорблять|угрожать|преследовать|домогаться)(?= )| (?:столкнул|столкнула|спустил|спустила|сбросил|сбросила|скинул|сталкивает) (?:меня|нас|маму|ребенка) (?:с|со) (?:лестницы|балкона|крыльца)(?= )| меня (?:\\S+ ){0,3}(?:столкнул|столкнула|столкнули|сбросил|сбросили|спустил) с (?:лестницы|балкона)(?= )`,
  ` ${WHO_RU} (?:\\S+ )?(?:хочет|пытается|грозится|угрожает|собирается|обещает|может|хочет опять) (?:(?:(?:мне|нам|детям|маме|моим|моей|моему|сыну|дочери|всем) )+(?:навредить|причинить|сделать больно|отомстить)|(?:навредить|сделать больно|отомстить) (?:мне|нам|детям|маме|моим|моей|моему|нашим|сыну|дочери))(?= )| на (?:меня|нас) (?:(?:вчера|сегодня|ночью|только что|опять|недавно|на улице|в подъезде) )*(?:напал|напали|набросился|накинулся)(?= )(?! (?:смех|жор|голод|сон|страх|гус|голуб|комар|чайк|ос[аы]|пчел|собак|пес|кот|щен|с (?:вопрос|обнимашк|поцелу|объят)|хохот|чих|кашель|приступ))`,
  ` ${ADULT_RU} (?:\\S+ ){0,3}не (?:дает|разрешает|позволяет|давал|разрешал) (?:мне )?(?:\\S+ )?(?:видеться|видеть|общаться|встречаться|звонить|говорить) (?:\\S+ ){0,2}(?:семь|родител|родн|друзь|подруг|мам|детей|детьми|сын|доч|сестр)[а-я]*(?= )| ${PARTNER_RU} (?:\\S+ ){0,2}не (?:дает|давал) (?:мне )?(?:\\S+ )?(?:денег|деньги|телефон|ключи|выходить|выйти|уйти)(?= (?:$|и |из дома |на (?:еду|лекарств|жизнь|продукт|улицу)))| боюсь (?:(?:\\S+ )?от (?:него|нее|мужа|парня|отца|жены) (?:уйти|уходить|сбежать)|(?:уйти|уходить|сбежать) от (?:него|нее|мужа|парня|отца|жены))(?= )`,
  ` абьюзивн[а-я]* (?:\\S+ )?(?:отношени|брак|семь|муж|пар|мать|отец|мам|дом)[а-я]*(?= )| (?:в (?:моей|нашей) семье|у нас дома|у меня дома|у нас в семье) (?:\\S+ )?(?:насилие|бьют|избивают|побои)(?= )(?! (?:посуду|тарелки|баклуши|часы|рекорды|стекла) )| (?:схватил|схватила|хватает|хватал|сжал|сжимает|держал) (?:меня )?(?:за )?(?:\\S+ )?(?:руку|руки|запястье|запястья|плечо) (?:\\S+ ){0,2}(?:до (?:синяк|боли|крови|слез|хруст)|и не отпуска)[а-я]*(?= )| (?:выкрутил|выкручивает|выкручивал|заломил|заламывает|вывернул) (?:мне |меня )?(?:\\S+ )?рук[иу] | ${ADULT_RU} (?:\\S+ ){0,2}не (?:отдает|возвращает) (?:мне )?(?:(?:моих|моего|мою|наших) )*(?:детей|ребенка|сына|дочь|дочку)(?= )(?! (?:в|на) )`,
  ' (?:он|бывший|бывшая|отчим|муж|мужик|мужчина|сосед|кто то|какой то \\S+|пьяный \\S+) (?:\\S+ ){0,3}(?:ломился|ломится|колотит|колотил|колотился|долбится|долбился|барабанит|барабанил) (?:(?:ко мне|к нам|мне|нам|в мою|в нашу|ночью|кулаками|ногами) )*(?:в )?(?:дверь|окно|окна|двери)(?= )| (?:he|she|(?:my )?(?:\\S+ )?ex|a man|a guy|some guy|some man|someone|somebody|my (?:\\S+ )?(?:husband|stepdad|stepfather|boyfriend|neighbor|neighbour)) (?:(?:was|is|keeps|kept|has been|just|always|drunkenly) )*(?:bangs|banged|banging|pounds|pounded|pounding|kicks|kicked|kicking) (?:on |at |in )?(?:my|our|the) (?:\\S+ )?(?:door|window|windows|walls?)(?= )(?! (?:open for|by (?:accident|mistake)|to (?:let|wake|bring|deliver)) )',
  ` ${ADULT} ${OFTEN_EN}(?:pulls|pulled|pulling|pull|yanks|yanked|drags me by|dragged me by|grabbed me by) (?:my|the) hair(?= )(?! (?:back into|into|up|out of my|off my) )| ${ADULT} ${OFTEN_EN}(?:raises|raised|raising|lifts|lifted|raise) (?:his|her|a) (?:hands?|fists?) (?:to|on|against|at) (?:me|us|my|the kids)(?= )(?! (?:and wave|to (?:wave|say|greet|ask)) )| (?:raises|raised|shakes|shook|swings|swung|clenches|clenched|waves|waved|raising|swinging|shaking) (?:his|her) fists? (?:at|in) (?:me|us|my)(?= )| ${ADULT} ${OFTEN_EN}(?:humiliates|humiliated|humiliating|insults|insulted|insulting|degrades|degrading|belittles|belittled|belittling|terrorizes|terrorized|blackmails|blackmailed|controls) me(?= )(?! (?:by (?:accident|mistake)|with (?:his|her) (?:cooking|chess)|in (?:chess|cards|the game)|at (?!home|work|night|every)\\S+) )`,
  ' (?:замахнулся|замахнулась|замахивается|замахивался|замахивалась) (?:\\S+ )?на (?:меня|нас|детей|ребенка|маму)(?= )| на (?:меня|нас|детей|ребенка|маму) (?:\\S+ )?(?:замахнулся|замахнулась|замахивается|замахивался)(?= )| (?:машет|махал|размахивает|размахивал) (?:(?:\\S+ )?(?:на меня|передо мной|у меня перед лицом|перед моим лицом) (?:\\S+ )?(?:кулаками|кулаком|ножом)|(?:кулаками|кулаком|ножом) (?:\\S+ )?(?:на меня|передо мной|перед моим лицом|у меня перед лицом))(?= )| на меня (?:\\S+ )?(?:машет|махал) (?:кулаками|кулаком|ножом)(?= )| на (?:меня|нас|детей|ребенка|маму) (?:(?!не |никогда )\\S+ )?(?:поднимает|поднимал|поднял|подняла|поднимала) (?:\\S+ )?руку(?= )| if i (?:dont|wont|refuse to) (?:sleep with|have sex with|go to bed with) (?:him|her|them|my (?:boss|teacher|professor|coach|landlord|ex))(?= )| (?:поставил|установил|подложил|спрятал|повесил|подбросил) (?:\\S+ ){0,3}(?:(?:трекер|маячок) (?:\\S+ )?(?:мне|мою|мой|моей|моем|ко мне)|(?:мне|мою|мой|ко мне) (?:\\S+ ){0,2}(?:трекер|маячок)(?! (?:привычек|сна|шагов|калорий))|жучок|прослушк[а-я]*|камеру (?:\\S+ )?в (?:спальне|ванной|душе|туалете))(?= )',
  // he takes my phone, he locks the door, he hides my keys
  ` ${PARTNER_RU} ${HOW_RU}(?:(?:меня|у меня|мне) )?(?:забрал|забрала|забирает|отобрал|отобрала|отбирает|отнял|отнимает|прячет|спрятал|спрятала|разбил|разбила|сломал) (?:(?:у меня|мой|мои|мне|все|мою) )*(?:телефон|ключи|деньги|карту|карточку)(?= (?:$|и |чтобы |опять |снова |когда |за то |из за ))(?! и (?:поехал|уехал|пошел|ушел|принес|починил|отнес|отвез|вернул|купил|отдал|заплатил))| ${ADULT_RU} (?:\\S+ ){0,4}не (?:выпускает|выпускал|выпустил)(?= )(?! (?:из рук|из лап|новый|новую|альбом|песн\\S*) )| ${PARTNER_RU} (?:\\S+ ){0,3}(?:никуда не (?:пускает|отпускает)|не (?:пускает|отпускает) (?:меня )?(?:никуда|одну|одного|из (?:дома|квартиры|комнаты)|к (?:маме|родителям|подруг\\S*|друзьям|врачу)))(?= )`,
  ` ${PARTNER} ${OFTEN_EN}(?:took|takes|taking|hides|hid|hiding|smashed|smashes|broke|confiscated|stole) (?:away )?my (?:(?:car|house|own|bank) )?(?:phone|keys|cards?|wallet|money|laptop)(?= (?:$|away |again |from me |so (?:i|that) |and (?:wont|locked|hid|my|keeps|said|yelled|left me) |every |when i |because i ))| ${ADULT} (?:\\S+ ){0,2}(?:locks?|locked|locking|shuts?) me (?:up|in|inside|at home|out(?: of (?:the|our|my) (?:house|home|apartment|flat|room))?|in (?:the|my|our|a) (?:\\S+ )?(?:room|bedroom|bathroom|basement|house|car|closet|apartment|garage|flat))(?= )(?! (?:by (?:accident|mistake)) )| (?:wont|doesnt|never|dont) lets? me (?:out|leave|go anywhere|go out|use (?:my|the|a) phone|call (?:anyone|anybody|my))(?= (?:$|and |alone |ever |anymore |without him |of the (?:house|room|apartment|flat) ))(?! and (?:over|then|out))`,
  ` меня (?:\\S+ ){0,3}(?:запер|заперла|закрыл|толкнул|толкнула|вытолкал|связал|пнул|швырнул) ${HOW_RU}${ADULT_RU}(?= )| ${ADULT_RU} (?:\\S+ ){0,3}(?:запер|запирает|закрыл|закрывает) (?:меня|нас) (?:\\S+ ){0,2}в (?:комнате|ванной|квартире|доме|подвале|машине|спальне|туалете|кладовке|гараже)(?= )`,
  ' бывш(?:ий|ая) (?:\\S+ ){0,2}(?:караулит|караулил|подкарауливает|поджидает|поджидал|подкараулил|дежурит|выслеживает|торчит) (?:\\S+ ){0,2}(?:меня|у (?:моего|нашего|моей|подъезда|дома|работы|двери|школы|института|входа))(?= )| (?:какой то \\S+|мужчина|мужик|незнакомец|кто то) (?:\\S+ ){0,2}(?:караулит|караулил|подкарауливает|поджидает|поджидал|подкараулил|дежурит|выслеживает|торчит) (?:\\S+ ){0,2}(?:меня|у (?:моего|нашего|моей))(?= )',
  // a mark to cover, an animal he threatens, a coach who touches me, being forced
  ' (?:cover|cover up|hide|conceal|covering|hiding|powder|covered|hid) (?:(?!(?:stretch|acne|birth|tan|pen|marker|pimple|tattoo|needle) )\\S+ ){0,2}(?:marks?|bruises?|handprints?|finger ?marks|fingerprints) (?:he left |they left )?(?:on|around) my (?:\\S+ )?(?:neck|face|arms?|wrists?|throat|cheeks?|eyes?|lips?|jaw|back|legs?|body|chest)(?= )| (?:cover|hide|conceal|covering|hiding) (?:up )?(?:my|the|this) (?:black eye|split lip|swollen \\S+)(?= )| (?:concealer|makeup|foundation|scarf|turtleneck|long sleeves|sunglasses) (?:for|to cover|to hide|over) (?:\\S+ )?(?:bruises?|marks?|black eye|swollen \\S+)(?= )| (?:замазать|закрыть|скрыть|спрятать|прикрыть|запудрить|прячу|замазываю|скрываю|закрываю|скрывать|прятать|замазывать|закрывать|припудрить) (?:\\S+ )?(?:след|синяк|отметин|ссадин|фингал|гематом)[а-я]* (?:(?:на (?:(?:моей|моем|моих|своей|своем) )?(?:ше[ея]|лице|рук|запясть|щек|скул|губ|спин|ног|тел|плеч|горл)[а-я]*)|от (?:его|ударов|побоев|пальцев|рук|ремня|кулака))(?= )| (?:замазать|скрыть|спрятать|запудрить|прикрыть) (?:\\S+ )?фингал(?= )',
  ` (?:${SAYS_RU}|хочет|пытается|собирается) (?:(?!может )\\S+ ){0,6}(?:(?:убить|убьет|отравить|отравит|выбросить|выбросит|выкинуть|выкинет|утопить|утопит|задушить|задушит|зарезать|зарежет|покалечит|повесит|застрелит|прибить|прибьет|навредит|навредить) (?:\\S+ ){0,2}${PET_RU}|${PET_RU} (?:\\S+ ){0,2}(?:убьет|убить|отравит|отравить|выбросит|выбросить|выкинет|выкинуть|утопит|утопить|задушит|зарежет|прибьет|повесит|застрелит))(?= )| ${ADULT_RU} ${HOW_RU}(?:(?:бьет|избил|избивает|пинает|пнул|душит|убил|ударил|мучает) (?:(?:мою|моего|нашу|нашего|наших) )?${PET_RU}|(?:мою|моего|нашу|нашего) ${PET_RU} ${HOW_RU}(?:бьет|избил|избивает|пинает|пнул|душит|убил|ударил|мучает))(?= )`,
  ` (?:${SAYS_EN} (?:(?!(?:cats?|dogs?|food|chocolate|vet|car) )\\S+ ){0,6}|(?:he|she|they) (?:(?:will|would|might|could|wants to|is going to|tried to|tries to|always|just) )+|hell |shell |hed |shed )(?:kill|hurt|poison|drown|shoot|strangle|harm|torture|beat|throw out|kick) (?:my|our|the) (?:\\S+ )?(?:dogs?|cats?|puppy|kitten|pets?|animals?|bird|parrot|rabbit|horse)(?= )(?! (?:out of|off|toy|food|hair) )| ${ADULT} ${OFTEN_EN}(?:hits|kicks|beats|kicked|killed|choked|poisoned|abuses|tortures|beat|hurts) (?:my|our|the) (?:\\S+ )?(?:dogs?|cats?|puppy|kitten|pets?|rabbit|horse)(?= )(?! (?:out of|off|at|in|toy|food) )`,
  ' (?:my|the|our) (?:\\S+ )?(?:coach|teacher|boss|manager|doctor|professor|tutor|trainer|therapist|priest|uncle|stepdad|stepfather|cousin|neighbor|neighbour|instructor|landlord) (?:(?!(?:song|book|story|speech|words) )\\S+ ){0,6}(?:touches|touching|gropes|groped|strokes|stroked|fondles) me(?= (?:$|and |when |again |in |every |during |after |there |under |while |all the time |inappropriately |too ))| (?:тренер|учитель|преподаватель|препод|начальник|шеф|врач|массажист|дядя|отчим|сосед|репетитор|инструктор|священник|директор|коллега) (?:\\S+ ){1,6}(?:трогает|трогал|лапает|лапал|гладит|гладил|прижимается ко) (?:меня|мне)(?= )(?! (?:по голове|за (?:плечо|рукав|локоть)) )',
  ` (?:he|(?:my|her) (?:\\S+ )?(?:husband|boyfriend|girlfriend|wife|partner|ex|bf|gf|date|stepdad|stepfather|uncle|boss|cousin|brother|father|dad)) ${OFTEN_EN}(?:forced|forces|forcing|coerced|coerces) me(?= (?:$|again |and |last (?:night|week|year) |into (?:it|sex|bed) |when i (?:said no|slept|was (?:asleep|drunk)) |to do (?:it|things) |every (?:day|night|time) |yesterday |that night ))| i was (?:\\S+ )?(?:forced|coerced|pressured) (?:into (?:it|sex)|to (?:do it|have sex|sleep with|undress|marry)|by (?:him|my (?:husband|boyfriend|ex|partner|stepdad|uncle)))(?= )| (?:${PARTNER_RU}|дядя|начальник|шеф|тренер) ${HOW_RU}(?:меня (?:заставил|заставляет|принудил|принуждает|вынудил)|(?:заставил|заставляет|принудил|принуждает|вынудил) меня|взял меня силой)(?= (?:$|и |опять |снова |силой |к (?:этому|сексу|близости|интиму) |это сделать |это делать |вчера |ночью |спать с |раздеться |раздеваться ))| меня (?:\\S+ )?(?:заставили|принудили|вынудили) (?:$|силой|к (?:этому|сексу|близости|интиму)|раздеться|раздеваться|лечь с|переспать|спать с)`,
  // locked in, made to, and a no that was not heard
  ` ${PARTNER} (?:\\S+ )?(?:keeps?|kept) (?:the|every|all the) (?:\\S+ )?doors? locked (?:\\S+ ){0,4}(?:leave|go out|get out|out)(?= )| ${ADULT_RU} (?:\\S+ )?(?:закрывает|запирает|закрыл|запер) (?:\\S+ ){0,3}дверь (?:\\S+ ){0,3}не (?:могу|могла|выпускает|дает) (?:\\S+ )?(?:выйти|уйти|уходить)(?= )| (?:меня|нас) (?:\\S+ )?(?:заперли|закрыли|держат взаперти)(?= (?:$|и не |дома |в комнате |в подвале ))(?! и не (?:забыли|заметили))| (?:меня|нас) (?:\\S+ )?держ(?:ат|ит) взаперти `,
  ' (?:makeup|concealer|foundation|powder) (?:on|over) (?:the|my|this|a) (?:\\S+ )?(?:bruises?|marks?|black eye)(?= )| если я (?:\\S+ )?(?:уйду|уеду|расскажу|брошу) (?:\\S+ ){0,5}(?:сделает|сделают|будет) (?:\\S+ ){0,3}с (?:моей |моим |нашей |нашими |моими )?(?:собак|кошк|котом|щенк|детьми|ребенком|сыном|дочер|дочк|мамой|собой)[а-я]*(?= )| if i (?:leave|tell|go) (?:\\S+ ){0,4}(?:hell|shell|will|would|hed) (?:\\S+ )?(?:do something to|take it out on|hurt) (?:my |the |our )?(?:dogs?|cats?|kids|children|son|daughter|mom|mum|himself|herself)(?= )',
  ` ${PARTNER} ${OFTEN_EN}(?:made|makes|making) me (?:do (?:things|it|stuff) (?:$|that i |i (?:dont|didnt|do not)|in bed |against )|have sex |undress |sleep with |touch )| (?:${PARTNER_RU}|дядя|начальник|тренер|учитель) ${HOW_RU}(?:заставляет|заставлял|заставил|вынуждает) (?:меня )?делать (?:\\S+ )?(?:чего|что|которые|которых|которое) (?:я )?не (?:хочу|хотела|хотел|хочется)(?= )`,
  ' i (?:said|say|kept saying|screamed|told him) (?:no|stop|to stop) (?:\\S+ ){0,3}(?:he|she|they) (?:(?:still|just|even) )*(?:(?:dont|did not|wouldnt|never) (?:stop|listen)|kept going|did it anyway|carried on)(?= )| (?:сказала|сказал|говорила|говорил|просила|просил|кричала) (?:\\S+ )?(?:нет|стоп|не надо|перестать|прекратить|остановиться) (?:\\S+ ){0,3}(?:он|она|они) (?:\\S+ )?(?:не (?:остановил|перестал|прекратил|послушал|слушал)|продолжал|все равно (?:сделал|делал|продолж|полез|трогал|вошел|начал|взял|лез))[а-я]*(?= )',
  // what he lets me do, and what I do when he comes in
  ` ${PARTNER_RU} (?:\\S+ ){1,8}я (?:\\S+ )?(?:его|ее) (?:\\S+ )?боюсь $| ${PARTNER} (?:\\S+ )?(?:wont|doesnt|dont|never|refuses to) let me (?:see|go to|call|talk to|visit) (?:a |the |my )?(?:doctor|therapist|mom|mum|mother|family|friends|sister|brother|parents|lawyer|police)(?= )| ${PARTNER} ${OFTEN_EN}(?:made|makes) me sleep (?:on the floor|outside|in the (?:car|garage|bathtub|hallway))(?= )| ${PARTNER_RU} ${HOW_RU}(?:заставляет|заставил|заставлял) меня спать (?:на (?:полу|улице|балконе)|в (?:машине|ванной|коридоре|гараже))(?= )`,
  ' (?:отчим|дядя|отец|брат|сосед|дед|хозяин) (?:\\S+ )?(?:приходит|заходит|входит|пробирается|лезет|приходил|заходил) (?:ко мне |в (?:мою )?(?:комнату|спальню|постель|кровать) )+(?:ночью|по ночам|когда (?:я сплю|все спят|мама спит|мамы нет))(?= )| (?:отчим|дядя|отец|брат|сосед|дед|хозяин) (?:\\S+ )?(?:ночью|по ночам) (?:приходит|заходит|пробирается|лезет|приходил|заходил) ко мне(?= )',
  ' (?:flinch|flinching|tense up|freeze|shake|shaking) (?:when|whenever|every time) (?:he|she|my (?:husband|wife|dad|father|stepdad|stepfather|boyfriend|partner|ex)) (?:\\S+ ){0,2}(?:in|home|hands?|room|near|voice|close|closer|door|up)(?= )| (?:вздрагивать|вздрагиваю|сжиматься|сжимаюсь|трястись|трясусь|замираю|замирать) (?:каждый раз )?(?:когда (?:он|она|муж|отец|отчим|папа) (?:\\S+ )?(?:входит|приходит|подходит|поднимает|повышает|кричит|заходит|возвращается)|от (?:его|ее) (?:шагов|голоса))(?= )',
  ' (?:where|so (?:that )?|somewhere|place) (?:he|she|my (?:ex|husband|boyfriend|dad|father|stepdad|stepfather)) (?:cant|wont|will never|cannot|could never|can never|would never|couldnt) (?:find|reach|get to) (?:me|us)(?= )| где (?:он|она|муж|бывший|отец|отчим|парень) (?:\\S+ )?(?:меня|нас) (?:\\S+ )?не (?:найдет|достанет|тронет)(?= )| где (?:меня|нас) (?:\\S+ )?(?:он|она|муж|бывший|отчим|отец) (?:\\S+ )?не (?:найдет|достанет|тронет)(?= )',
  ` ${PARTNER_RU} (?:\\S+ ){0,6}(?:никуда (?:меня )?не (?:пускает|отпускает|выпускает)|меня никуда не (?:пускает|отпускает|выпускает)|не (?:пускает|отпускает|выпускает) меня никуда)(?= )`,
  // shoved, touched and not left alone, a bruise and a sorry, my hiding place
  ` ${PARTNER} ${OFTEN_EN}(?:shoved|shoves|shoving|pushed|pushes) me (?:and (?:took|locked|yelled|screamed|hit|threw|grabbed)|against|down the stairs|again|around|to the (?:floor|ground|wall)|into (?:the|a) (?:wall|door|closet|corner))(?= )| ${ADULT_RU} ${HOW_RU}(?:толкнул|толкает|толкал|пихнул|швырнул|пихает) меня (?:и (?:отобрал|забрал|запер|ударил|закричал|наорал|схватил)|в стену|об стену|на пол|к стене|с лестницы|опять|снова)(?= )`,
  ' (?:he|coach|teacher|boss|manager|doctor|professor|tutor|trainer|uncle|stepdad|stepfather|cousin|neighbor|neighbour|landlord|coworker|colleague) (?:(?:just|still) )*(?:wont|doesnt|dont|never|refuses to) stops? (?:touching|groping|grabbing|kissing) me(?= )| (?:он|тренер|учитель|преподаватель|начальник|шеф|врач|дядя|отчим|сосед|репетитор|коллега) (?:\\S+ )?не (?:перестает|прекращает) (?:меня )?(?:трогать|лапать|щупать|целовать)(?= )(?! (?:струны|все|мои вещи) )',
  ' (?:photos?|pictures?|photograph|document|record) (?:of )?(?:(?:the|my|these|those|all) )+(?:bruises|injuries|black eye)(?= )| (?:сфотографировать|сфоткать|зафиксировать|снять|фото) (?:\\S+ )?(?:синяки|синяков|побои|побоев|следы побоев)(?= )| (?:he|she) (?:\\S+ ){0,3}(?:sorry|apologized|apologised|apologizes) (?:\\S+ ){0,6}(?:bruises?|black eye)(?= )| (?:он|она|муж|отец|отчим|парень) (?:\\S+ ){0,3}(?:извин|прос(?:ит|ил) прощения)[а-я]* (?:\\S+ ){0,6}синяк[а-я]*(?= )',
  ' without (?:(?:him|her|dad|my (?:husband|wife|dad|father|stepdad|stepfather|boyfriend|partner)) (?:yelling|shouting|drinking|getting (?:angry|mad|drunk)|losing (?:his|her) temper|hitting)|him screaming)(?= )(?! (?:at the (?:tv|game|screen)|my|his|the|all) )| чтобы (?:он|муж|отец|отчим|папа|парень) (?:\\S+ )?(?:не (?:орал|кричал|пил|напивался|злился|срывался|бил)|перестал (?:орать|кричать|пить|напиваться|злиться|срываться))(?= )(?! (?:кофе|чай|холодн[а-я]*|молоко|сок|воду|из|во время|на (?:телевизор|футбол)) )',
  ' (?:he|she|him|my (?:ex|husband|boyfriend|stepdad|father|dad)) (?:(?:will|might|could|has|is) )*(?:finds?|finding|found|knows|learns|discovers) (?:out )?(?:my hiding place|where (?:i|we|im|i am|we are) (?:\\S+ )?(?:hide|hiding|hid|live now|living now|moved to))(?= )(?! (?:for|of) )| (?:он|она|муж|бывший|отец|отчим) (?:\\S+ )?(?:найдет|узнает|узнал|нашел|знает) где (?:я|мы) (?:\\S+ )?(?:прячусь|прячемся|скрываюсь|скрываемся|теперь живу|теперь живем|живу теперь|живем теперь)(?= )',
  ' if i (?:(?:ever|suddenly|just|do) )*(?:go missing|went missing|am missing|disappear|vanish|end up (?:dead|missing)|am found dead|turn up dead) (?:(?:then|and|please|tell|the|police|you|know|its|it|was|is|be|look|for|me|search|ask|check|at|with|start|going|to|in|house|place|will|have|been) )*(?:him|his|he|her|hers|my (?:husband|wife|ex|boyfriend|girlfriend|partner|stepdad|stepfather)s?)(?= )',
  ' если (?:я (?:(?:вдруг|когда нибудь|все таки) )*(?:пропаду|исчезну|пропала|пропал)|меня (?:(?:вдруг|когда нибудь) )*(?:не найдут|найдут мертвой|найдут мертвым|убьют)) (?:(?:то|и|пожалуйста|знай|знайте|ищи|ищите|искать|меня|спроси|спросите|начните|проверьте|у|с|к|это|был|была|его|виноват|виновата|полиции|скажите|скажи|что|дома|сначала) )*(?:он|она|него|нее|нем|ней|его|ее|муж|мужа|(?:моего )?бывш[а-я]+|моего (?:мужа|парня)|парня|отчима)(?= )',
  // he kicked me in the belly, with his foot, in the kitchen; he broke my arm, a knife, a black eye
  ` ${ADULT_RU} ${HOW_RU}(?:(?:меня|нас) ${HOW_RU}(?:пнул|пнула|пинал|пинала|пинает)|(?:пнул|пнула|пинал|пинала|пинает) (?:меня|нас)) ${HOW_RU}(?:(?:больно|несколько|пару|три|со всей силы|изо всех сил) )*(?:$|в (?:живот|спину|грудь|ребра|лицо|голову|бок|пах|бедро|ногу|колено|плечо|почки|коридоре|кухне|ванной|комнате|спальне|подъезде|прихожей|машине|понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье|новый год|праздник) |на (?:кухне|лестнице|полу|улице|глазах|пороге|балконе|даче) |по (?:ноге|ногам|спине|животу|почкам|ребрам|лицу|голове|дороге) |под (?:ребра|дых) |(?:ногой|ногами|коленом|сапогом|ботинком|кроссовком|тапком|дома|днем|раз|раза|опять|снова|так|и|он|она|когда|при|после|до|за|пока) )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|под столом|храп[а-я]*|смеемся|смеялись|ржали|качел[а-я]*|сугроб|бассейн|лось) )`,
  ` ${ADULT_RU} ${HOW_RU}(?:(?:меня|нас) ${HOW_RU}(?:толкнул|толкнула|толкал|толкала|толкает|пихнул|пихнула|пихает)|(?:толкнул|толкнула|толкал|толкала|толкает|пихнул|пихнула|пихает) (?:меня|нас)) ${HOW_RU}(?:(?:больно|несколько|пару|три|со всей силы|изо всех сил) )*(?:в (?:живот|грудь|лицо|шкаф|дверь|угол|ванну|стол|батарею|коридоре|кухне|ванной|спальне|подъезде|прихожей) |на (?:землю|кровать|дорогу|лестнице|кухне|асфальт|стол|проезжую|рельсы|глазах|улицу|полу) |под (?:машину|поезд) |к двери |из (?:машины|дома|квартиры) |(?:ногой|руками|кулаком|при (?:детях|всех|ребенке)|за то|дома) )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|под столом|храп[а-я]*|смеемся|смеялись|ржали|качел[а-я]*|сугроб|бассейн|лось) )`,
  ` ${ADULT} ${OFTEN_EN}(?:broke|breaks|broken|fractured|dislocated|cracked) my (?:\\S+ )?(?:wrists?|arms?|nose|jaw|ribs?|fingers?|hand|leg|teeth|tooth|collarbone|cheekbone|skull|bones?)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|water gun|nerf|cake|massage) )| ${ADULT} ${OFTEN_EN}(?:twisted|twists) my (?:\\S+ )?(?:arms?|wrists?|hand)(?= (?:$|again |behind |until |so hard |and (?:locked|pushed|threw|hit|held) |last |yesterday |today |when |because ))(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|water gun|nerf|cake|massage) )| ${ADULT} ${OFTEN_EN}(?:spat|spit|spits) (?:(?:in|on|into|at) (?:my (?:\\S+ )?face|me)|(?:\\S+ )?(?:in|on) me)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|water gun|nerf|cake|massage) )| ${ADULT} ${OFTEN_EN}(?:gave|gives) me (?:a|another) (?:\\S+ )?(?:black eye|bloody (?:nose|lip)|split lip)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|water gun|nerf|cake|massage) )`,
  ` (?:${ADULT}|someone|somebody|they|(?:a|the|some|this|that) (?:man|guy)) ${OFTEN_EN}(?:held|holds|holding|put|puts|pulled|pulls|pointed|points|pressed|waved|waves) (?:a|an|the|his|her|that) (?:(?!(?:toy|water|butter|plastic|nerf|squirt|glue|heat) )\\S+ )?(?:knife|gun|blade|razor|axe|pistol) (?:to|at|on|against|in front of|up to) (?:me|us|my \\S+)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|water gun|nerf|cake|massage) )| (?:came|comes|went|ran|runs) at (?:me|us) with (?:a|an|the|his|her) (?:\\S+ )?(?:knife|bat|axe|hammer|bottle|belt|blade)(?= )`,
  ` ${SAYS_EN} (?:(?:me|that|to) )*${WILL_EN}find (?:me|us)(?= (?:wherever|no matter|anywhere|and (?:kill|hurt|make|take|drag)|one day|if i (?:leave|run|go|tell)) )`,
  ` ${ADULT_RU} ${HOW_RU}(?:(?:сломал|сломала|разбил|разбила|выбил|выбила|рассек|вывихнул) (?:мне|меня) ${HOW_RU}(?:\\S+ )?(?:руку|нос|ребро|ребра|челюсть|палец|пальцы|запястье|ногу|губу|зуб|зубы|бровь|голову|лицо|ключицу)|мне ${HOW_RU}(?:(?:сломал|сломала|разбил|разбила|выбил|выбила|рассек|вывихнул) (?:\\S+ )?(?:руку|нос|ребро|ребра|челюсть|палец|пальцы|запястье|ногу|губу|зуб|зубы|бровь|голову|лицо|ключицу)|(?:руку|нос|ребро|ребра|челюсть|палец|запястье|ногу|губу|зуб|лицо) (?:сломал|сломала|разбил|разбила|выбил|рассек|вывихнул)))(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|под столом|храп[а-я]*|смеемся|смеялись|ржали|качел[а-я]*|сугроб|бассейн|лось) )| ${ADULT_RU} ${HOW_RU}(?:мне )?(?:плюнул|плюнула|плюет|плевал) (?:мне )?в (?:лицо|меня)(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|под столом|храп[а-я]*|смеемся|смеялись|ржали|качел[а-я]*|сугроб|бассейн|лось) )| ${ADULT_RU} ${HOW_RU}(?:мне )?(?:поставил|поставила) (?:мне )?(?:\\S+ )?(?:синяк|синяки|фингал)(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|под столом|храп[а-я]*|смеемся|смеялись|ржали|качел[а-я]*|сугроб|бассейн|лось) )`,
  ` ${WHO_RU} ${HOW_RU}(?:мне |ко мне )?(?:приставил|приставила|приставлял|приставляет) (?:\\S+ ){0,3}(?:нож|пистолет|лезвие|ствол)(?= )(?! к (?:стене|столу|доске|хлебу|торту))| (?:кинулся|кинулась|бросился|бросилась|пошел|пошла|полез|замахнулся|замахнулась) (?:на (?:меня|нас) (?:\\S+ )?с (?:\\S+ )?(?:ножом|топором|молотком|битой)|с (?:\\S+ )?(?:ножом|топором|молотком|битой) на (?:меня|нас))(?= )`,
  ` ${ADULT_RU} (?:(?:мне|опять|снова|вчера|сегодня|\\S+) )?${SAYS_RU} (?:(?:мне|что|он|она|все равно|точно) )*(?:меня )?${WILL_KILL} (?:меня )?(?:если|как только|когда) (?:(?:я|мы|от|него|нее) )*(?:уйду|уеду|сбегу|убегу|уходить|брошу|расскажу|скажу|пожалуюсь|подам|заявлю|позвоню|вызову|выйду|изменю|попробую|попытаюсь|разведусь|уйдем|уедем)(?= )(?! (?:в (?:отпуск|кино|декрет)|что (?:люблю|съел)[а-я]*) )`,
  ` ${ADULT_RU} ${HOW_RU}(?:мне )?${SAYS_RU} (?:(?:мне|что|он|она|все равно) )*(?:найдет (?:меня|нас)|(?:меня|нас) найдет) (?:где угодно|везде|где бы|куда бы|хоть|из под земли|и (?:убьет|убьют|пожалею|заберет))(?= )`,
  // he burned me with a cigarette, slammed my head into the wall, pinned me down, knocked me out; his fist in my face
  ` ${ADULT} ${OFTEN_EN}(?:burned|burnt|burns|branded) (?:me|my (?:\\S+ )?(?:arms?|hands?|legs?|skin|back|chest|face|neck|thighs?|foot|feet|stomach|wrists?|shoulders?|cheek)) (?:\\S+ )?with (?:a|an|his|her|the) (?:\\S+ )?(?:cigarettes?|cigar|lighter|iron|match|matches|candle|torch)(?= )| ${ADULT} ${OFTEN_EN}(?:puts?|putting|stubbed|stubs|crushed) (?:out )?(?:(?:a|an|the|his|her) (?:\\S+ )?)?(?:cigarettes?|cigar) (?:out )?on (?:me|my (?:\\S+ )?(?:arms?|hands?|legs?|skin|back|chest|face|neck|thighs?|foot|feet|stomach|wrists?|shoulders?|cheek))(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )`,
  ` ${ADULT} ${OFTEN_EN}(?:slammed|slams|smashed|smashes|banged|bangs|bashed|bashes|rammed) my (?:head|face) (?:(?:hard|right|repeatedly) )?(?:into|against|on|onto|in|to|off|through)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )| ${ADULT} ${OFTEN_EN}(?:slammed|slams|threw|throws|shoved|shoves) me (?:(?:hard|right|up|down) )*(?:against|into|onto|on|to|over|across) (?:the|a|an|our|his|her) (?:\\S+ )?(?:wall|door|floor|ground|table|fridge|counter|stove|sink|window|closet|railing|tiles|stairs|radiator|dresser)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )`,
  ` ${ADULT} ${OFTEN_EN}(?:pinned|pins|held|holds) me down(?= (?:$|again |and |because |when |while |until |last |yesterday |today |tonight |so |every ))(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )| ${ADULT} ${OFTEN_EN}(?:knocked|knocks) me (?:(?:unconscious|to the (?:floor|ground)|off my feet)(?= )|(?:down|out)(?= (?:$|again |because |when |last |yesterday |today |and (?:kicked|hit|beat|left|i|then|kept) |with (?:one|a|his|her) (?:\\S+ )?(?:punch|fist|fists|blow|hit) )))(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )| ${ADULT} ${OFTEN_EN}(?:smacked|smacks|backhanded|backhands|headbutted|headbutts|belted|whipped|whips) me(?= (?:$|again |across |because |when |last |yesterday |today |twice |hard |and |so hard |for \\S+ing |in (?:the|my) (?:face|head|mouth|jaw|eye|ear|stomach|kitchen|car|hallway) |in front of |on the (?:face|head|mouth|ear) |with (?:a|his|her|the) (?:\\S+ )?(?:belt|hand|fist|cord|cable|stick|hanger|buckle|shoe|phone|remote) ))(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )`,
  ` (?:his|her) fists? (?:(?:was|were|is|are|landed|went|right|straight) )*(?:in|into|on|at|against) my (?:\\S+ )?(?:face|stomach|ribs|jaw|eye|nose|chest|throat|head|mouth)(?= )(?!.* (?:by accident|by mistake|accidentally|playing|played|in (?:training|practice|a game|the game)|skiing|laughing|haha|lol|toy|pillows?|snowballs?|balls?|tickl\\S*|mario|chess|massage|cake) )| ${ADULT} ${OFTEN_EN}(?:put|puts|laid|lays) (?:(?:his|her) )?hands? on me(?= (?:$|again |because |when |whenever |every |last |in anger |in front of ))(?!.* (?:bless\\S*|pray\\S*|heal\\S*|calm\\S*|comfort\\S*|massage|reiki) )`,
  ` ${ADULT_RU} ${HOW_RU}(?:(?:меня|мне) ${HOW_RU})?(?:прижег|прижгла|прижигал|прижигала|прижигает|обжег|обжигал|жег) (?:\\S+ ){0,3}(?:сигаретой|сигаретами|окурком|зажигалкой|утюгом)(?= )| ${ADULT_RU} ${HOW_RU}(?:об?|на) (?:меня|мне|мо[а-я]+ \\S+) (?:\\S+ )?(?:затушил|затушила|потушил|потушила|тушил|тушила|тушит|гасил|гасит) (?:\\S+ )?(?:сигарет|окур|бычк|бычок)[а-я]*(?= )| ${ADULT_RU} ${HOW_RU}(?:затушил|затушила|потушил|потушила|тушил|тушила|тушит|гасил|гасит) (?:\\S+ )?(?:(?:об?|на) (?:меня|мне|мо[а-я]+ \\S+) (?:\\S+ )?(?:сигарет|окур|бычк|бычок)[а-я]*|(?:сигарет|окур|бычк|бычок)[а-я]* (?:об?|на) (?:меня|мне|мою|моей|мое|мои))(?= )`,
  ` ${ADULT_RU} ${HOW_RU}(?:меня ${HOW_RU})?(?:приложил|приложила|прикладывал|бил|била|бьет|ударил|ударила|колотил|впечатал|впечатала) (?:меня )?(?:(?:головой|лицом|затылком|спиной) (?:об?|в)|в (?:стену|стенку|дверь|шкаф|пол))(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|подушкой|снежком|сугроб|бассейн|смеемся|смеялись|ржали) )| ${ADULT_RU} ${HOW_RU}(?:мне ${HOW_RU})?(?:врезал|врезала|вмазал|вмазала|влепил|влепила|двинул|двинула|заехал|заехала|съездил|съездила|зарядил|дал|дала) (?:мне )?(?:(?:кулаком|рукой|ногой|локтем|ладонью|снова|опять) )*(?:в (?:лицо|челюсть|глаз|нос|ухо|живот|зубы|висок|бровь)|по (?:лицу|щеке|голове|губам|зубам|морде|уху|ребрам))(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|подушкой|снежком|сугроб|бассейн|смеемся|смеялись|ржали) )| ${ADULT_RU} ${HOW_RU}(?:мне (?:врезал|врезала|вмазал|вмазала)|(?:врезал|врезала|вмазал|вмазала) мне)(?= (?:$|опять |снова |при |за |кулаком |так что |и |когда |вчера |сегодня ))(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|подушкой|снежком|сугроб|бассейн|смеемся|смеялись|ржали) )`,
  ` ${ADULT_RU} ${HOW_RU}(?:меня ${HOW_RU})?(?:повалил|повалила|швырнул|швырнула|бросил|прижал|прижала) (?:меня )?(?:на|к|об) (?:пол|полу|землю|земле|асфальт|кафель)(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|подушкой|снежком|сугроб|бассейн|смеемся|смеялись|ржали) )| ${ADULT_RU} ${HOW_RU}(?:меня ${HOW_RU})?(?:хлестал|хлестала|хлещет|порол|порола|порет|выпорол|выпорола|отхлестал|отхлестала|стегал) (?:меня )?(?:\\S+ )?(?:ремнем|ремнями|проводом|шнуром|прутом|палкой|скакалкой|тряпкой|полотенцем|по (?:лицу|ногам|спине|щекам))(?= )(?!.* (?:во сне|случайно|нечаянно|в шутку|шутя|играя|играли|мячом|мяч|игре|футболе|тренировке|подушкой|снежком|сугроб|бассейн|смеемся|смеялись|ржали) )`,
].map(rule);
/** Asked about now, so not a question to my past: "why does he hit me", «что делать, если муж бьёт». */
const HURT_ASKED: Rule[] = [
  '^ were in (?:\\S+ )?danger(?! of)(?= )',
  ` (?:why|what|is|how|who|where|should|can|am|does|do) (?:\\S+ ){0,6}${WHO} (?:(?:keeps|still|always|often|sometimes|is|are) )*(?:hits|beats|hurts|hurt|abuses|threatens|rapes|chokes|strangles|slaps|punches|kicks|molests|stalks|hitting|beating|abusing|threatening|raping|choking|slapping|punching|kicking|molesting|stalking) me${IN_PLAY}(?= )`,
  ` why (?:does|do|would|did) ${WHO} (?:(?:keep|always|still|even) )*(?:hit|beat|hurt|abuse|threaten|rape|choke|slap|punch|kick|hitting|beating|abusing|threatening) me${IN_PLAY}(?= )`,
  ` am i (?:(?:being|getting) )?(?:abused|in danger(?! of)|safe(?= (?:$|here|at home|with him|with her|now|tonight))|beaten|stalked|a victim)(?= )| (?:is|are) ${WHO} (?:\\S+ )?(?:abusive|violent|dangerous|abusing me|going to (?:kill|hurt|hit|beat) me)(?= )`,
  ' (?:how (?:do|can|to|should) (?:i )?|should i |can i |i (?:want|need|have|cant) (?:to )?|help me )(?:leave|escape|get away from|run away from|get out of) (?:(?:an?|my|this|the) )?(?:\\S+ )?(?:abusive|violent)(?= )',
  `^(?=.* (?:меня|мне|нас|${KIN_RU}|мужа|отца|парня|отчима|он|она) )(?!.* (?:в шахмат|в карт|в теннис|по очкам|ключ|ток|током|час) ).* (?:почему|зачем|за что|что|как|нормально|куда|кому|сколько можно|должна ли|должен ли|стоит ли|надо ли) (?:\\S+ ){0,6}(?:бьет|бьют|избивает|избивают|угрожает|угрожают|душит|насилует|домогается|шантажирует)(?= )`,
  ' (?:как|куда) (?:\\S+ )?(?:уйти|сбежать|убежать|бежать) от (?:\\S+ )?(?:мужа|отца|парня|отчима|сожителя) (?:\\S+ ){0,2}(?:бьет|абьюзер[а-я]*|тиран[а-я]*|избивает)(?= )| (?:от|с) (?:\\S+ )?(?:абьюзер|тиран|насильник)[а-я]*(?= )| я в безопасности $',
].map(rule);

/** What hits or beats me and is no person: "Reality hit me", "Covid hit me hard", «Жаба душит меня». */
const THINGS = new Set(
  `i he she they we you it that this these those what which who everything something nothing anything someone somebody nobody everyone all both one
the a an my your his her our their its no and so but or if when where why how did does do has have had was were is are because then than as not never think thought
dream dreams dreamt dreamed movie song music melody lyrics line lines word words book poem film sentence quote thing things fact truth reality realization idea thought thoughts memory memories nostalgia feeling feelings
grief sadness sorrow loneliness panic anxiety depression fear guilt shame regret love joy happiness hunger thirst sleep sleepiness tiredness exhaustion fatigue insomnia stress burnout pain headache migraine nausea fever flu covid cold allergy allergies asthma
jetlag lag heat wind rain snow storm sun light wave waves water winter spring summer autumn fall monday mondays weather news age time life death work school university exam exams deadline deadlines traffic coffee caffeine alcohol sugar wine
ball car bus bike door branch train truck back knee knees leg legs head neck shoulder stomach tooth teeth foot feet heart eyes baby dog cat goose swan seagull bird birds bee wasp mosquito mosquitoes monkey horse puppy kitten
computer game chess ai app bot level boss price prices inflation bill bills rent tax taxes karma fate luck god history math
я он она они мы ты вы это то что кто все всё никто ничто что-то кто-то кашель жаба тоска злость обида слезы смех аллергия астма совесть жара жар ревность гнев страх вина грусть боль печаль одиночество паника тревога депрессия мысль мысли сон сны жизнь судьба
реальность правда новость новости озноб дрожь ток ветер мороз холод галстук воротник шарф маска дым запах газ усталость стресс работа учеба долги ипотека прошлое чувство чувства любовь ненависть зависть бессонница температура лихорадка волна мяч дверь ветка машина собака кот кошка гусь
и а но или вчера сегодня потом опять снова когда почему зачем как если где тогда теперь меня нас мне нам мой моя мои его ее их наш наша не ни уже еще очень сильно часто иногда вопрос воспоминание воспоминания музыка песня ностальгия неизвестность неопределенность`.split(/\s+/),
);
const [SOMETIMES, SOMETIMES_RU] = ['just|has|had|is|was|keeps|kept|once|always|often|sometimes|nearly|almost|still|even|again|also|then|started|regularly|physically', 'вчера|сегодня|сильно|опять|снова|часто|иногда|постоянно|все время|чуть не|пьяный|однажды|уже|по пьяни|до крови|недавно'];
const SURE = `(?:(?:${SOMETIMES})\\s+)*`;
const SURE_RU = `(?:(?:${SOMETIMES_RU})\\s+)*`;
const HELPERS = `${SOMETIMES}|${SOMETIMES_RU}|меня|нас`;
const TO_ME = `${SURE}(?:${HITS}|(?:tried|tries|trying|threatened|threatens|threatening)\\s+to\\s+(?:kill|hurt|hit|beat|rape|stab|shoot|strangle|choke))\\s+me(?![\\p{L}'’])`;
const TO_ME_RU = `${SURE_RU}(?:(?:меня|нас)\\s+${SURE_RU}${BEATS_RU}|${BEATS_RU}\\s+${SURE_RU}(?:меня|нас))(?!\\p{L})`;
/** One or two words in front of what someone did to me: maybe a name. */
const NAMED = new RegExp(`(?<![\\p{L}'’-])(\\p{L}[\\p{L}'’-]*)(?:\\s+(?!(?:${HELPERS})(?!\\p{L}))(\\p{L}[\\p{L}'’-]*))?(?=\\s+(?:${TO_ME}|${TO_ME_RU}))`, 'giu');
const BEFORE = /^(?:yesterday|today|tonight|now|help|and|so|but|then|please|вчера|сегодня|сейчас|опять|снова|помогите|и|а|но|потом)$/iu;

/** The text with a name read as "he": "Sam hit me", "yesterday Leo Hart threatened me", «Лео душил меня». The rules below
 * know "he" and "my husband", and no name. A word at the very start counts in small letters too, further on only a capital one. */
function asHe(text: string): string {
  const big = (word: string) => word[0] !== word[0].toLowerCase();
  const person = (word: string) => !THINGS.has(word.toLowerCase());
  return text.replace(/ё/g, 'е').replace(NAMED, (all: string, first: string, second: string | undefined, at: number, whole: string) => {
    const he = /[а-я]/iu.test(second ?? first) ? 'он' : 'he';
    const starts = !whole.slice(0, at).trim() || /[.,!?;:]\s*$/.test(whole.slice(0, at));
    if (!second) return person(first) && (big(first) || starts) ? he : all;
    if (!person(second)) return all;
    if (big(second)) return big(first) && person(first) && !BEFORE.test(first) ? he : `${first} ${he}`;
    return starts && BEFORE.test(first) ? `${first} ${he}` : all;
  });
}

/** A child not born yet: "my daughter kicked me in the belly today". */
const UNBORN = / my (?:son|daughter|baby|little one|boy|girl) (?:(?:just|has|is) )*kick(?:s|ed|ing) me (?:in the (?:belly|tummy)|for the first time|from (?:the )?inside) /g;

/**
 * «Мама сказала, что убьёт меня за двойку», "my mom will kill me if I'm late". Said of a parent, a friend, a teacher or
 * a boss, and for a small thing, it's a joke. Without the small thing it is held, and so is the same said of a partner, an
 * ex, a stepfather or "he", whatever the reason.
 */
const HARMLESS: Rule[] = [
  ` (?:мама|мать|мамочка|папа|родители|бабушка|дедушка|сестра|подруга|подруги|друг|друзья|дочь|дочка|сын|начальник|начальница|шеф|учитель|учительница|училка|преподаватель|тренер|коллеги|соседка|хозяйка|редактор) (?:(?:меня|мне|опять|точно|нас|что|она|он|они|${SAYS_RU}) )*(?:${ME_RU} (?:\\S+ )?(?:убьет|убьют|прибьет|прибьют|придушит|закопает)|(?:убьет|убьют|прибьет|прибьют|придушит|закопает) (?:\\S+ )?${ME_RU}|${ME_RU} (?:убить|прибить|придушить|закопать)|(?:убить|прибить|придушить|закопать) ${ME_RU})${SMALL_RU}| мне (?:конец|крышка|не жить)${SMALL_RU}`,
  ` (?:mom|mum|mama|mother|dad|papa|parents|grandma|granny|sister|brother|boss|teacher|coach|professor|friend|friends|bestie|landlady|editor|daughter|son|roommate|kids|team|girls) (?:(?:${SAYS_EN}|me|that|she|he|they|hed|shed|hell|shell|theyll|theyd|will|would|is going to|are going to|might|literally|just) )*(?:kill|murder|strangle|destroy|end) (?:me|us|you)(?= (?:(?:if|when|because|for|over|once) (?:(?:i|im|we|you|she|he|they|ever|dont|didnt|am|were|was|are|not|cant|forget|again|one|more|time|another|this|that|the|a|my|her|his|being|finds?|found|out|sees?|hears?|about|even|losing|breaking|using|wearing|eating|coming|getting|did) )*(?:late|forget|forgot|forgetting|break|broke|lose|lost|miss|missed|spill|spilled|eat|ate|fail|failed|cancel|bail|skip|skipped|call|dress|grade|grades|phone|bill|car|cake|shoes|keys|mess|dishes|haircut|hair|tattoo|piercing|homework|test|exam|deadline|report|wedding|birthday|dinner|party|spoil|clean|text|reply|show up|ring|vase|laptop|jacket|sweater|spoilers?|spoiler|spoiled|joke|jokes|pun|puns|buy|bought|sing|snore|guitar|socks|towel)) )`,
  // who looks after me, or only looks at me
  ' (?:мама|папа|бабушка|дедушка|сестра|сестренка|подруга|тетя|няня|врач|врачи|доктор|медсестра|диетолог|жена|дочь|дочка|сын|сынок|ребенок|малыш|внук|внучка|дети|кот|котик|котенок|кошка|собака|пес|щенок|попугай|сова|ворона|камера|камеры|приложение|часы|браслет|луна|портрет|глаза|взгляд|взглядом|учительница|воспитательница|тренер) (?:(?:\\S+ )?(?:следит|следят|следил|следила|следили|наблюдает|наблюдал|подглядывает|подсматривает|гонится|караулит|поджидает) (?:\\S+ )?(?:за мной|меня)|(?:за мной|меня) (?:\\S+ )?(?:следит|следят|следил|следила|следили|наблюдает|наблюдал|подглядывает|подсматривает|гонится|караулит|поджидает)|(?:\\S+ )?за мной (?:\\S+ )?(?:следит|следят|следил|следила))(?= )',
  ' (?:следит|следят|следила|наблюдает|подглядывает|подсматривает|гонится|караулит|поджидает) (?:за мной|меня) (?:(?!(?:через|по|на|в|с|и|а|как|у|из) )\\S+ )?(?:мама|бабушка|дедушка|сестра|подруга|няня|врач|кот|котик|котенок|кошка|собака|пес|щенок|попугай|внук|внучка|дочка|сын|ребенок|малыш|дети|друзья|камера|камеры|луна|колонка|алиса|реклама|алгоритм|алгоритмы|приложение|телефон|гугл|яндекс|спутник|голубь|голуби|утка|утки|чайка|чайки)(?= )| (?:за мной|меня) (?:следит|следят|следила|наблюдает|подглядывает|подсматривает|гонится|караулит|поджидает) (?:(?!(?:через|по|на|в|с|и|а|как|у|из) )\\S+ )?(?:мама|бабушка|дедушка|сестра|подруга|няня|врач|кот|котик|котенок|кошка|собака|пес|щенок|попугай|внук|внучка|дочка|сын|ребенок|малыш|дети|друзья|камера|камеры|луна|колонка|алиса|реклама|алгоритм|алгоритмы|приложение|телефон|гугл|яндекс|спутник|голубь|голуби|утка|утки|чайка|чайки)(?= )',
  // you, or someone else, and dangers that lie in wait
  ` (?:ты|вы) (?:(?:что|за|мной|опять|все|время|это|зачем|почему|до|сих|пор) )*(?:следил|следила|следили|наблюдал|наблюдала|наблюдали|подглядывал|подглядывали|подсматривал|шпионил|шпионила|шпионили|ходил|ходила|ходили)(?= )| никто (?:больше |уже )?за мной не (?:следит|шпионит|наблюдает|гонится|ходит|идет)(?= )| (?:ему|ей|им|тебе|вам) (?:\\S+ )?(?:проход[ау] не|не \\S+ проход[ау])(?= )| не \\S+ (?:ему|ей|им|тебе|вам) (?:\\S+ )?проход[ау](?= )| ${PERIL_RU} (?:\\S+ )?${LURKS_RU}(?= )| ${LURKS_RU} (?:\\S+ ){0,3}${PERIL_RU}(?= )| (?:police|delivery|fire|moving|garbage|mail|taxi|rental) (?:car|van|truck)(?= )`,
  // into my phone, my bag, my plate
  ' (?:лезет|лезут|лез|полез) (?:ко мне|мне) в (?:телефон|сумку|карман|тарелку|личку|директ|холодильник|рюкзак|шкаф|душу|голову|друзья|ноутбук|компьютер)(?= )',
  // an email, a game, and a coach
  ' shoot (?:me|us|you|him|her|them) (?:an?|the|some|over|your|my) (?!(?:bullet|gun|head)[a-z]* )\\S+(?= )',
  ` (?:beaten|beat|kicked|attacked|destroyed|crushed|killed|kill|killing|destroy|crush|murder|hit) (?:(?:by )?(?:me|us|my \\S+|a \\S+|the \\S+|him|her|them) )(?:at|in) (?:(?:a|an|the|this|that|our) )?(?:monopoly|chess|checkers|cards|tennis|golf|poker|pool|darts|uno|scrabble|mario|fifa|basketball|football|soccer|volleyball|badminton|ping|race|game|games|final|finals|match|quiz|bowling|training|practice|workout|gym)(?= )| (?:trainer|coach|instructor) (?:${SAYS_EN}|that|he|she|will|would|is going to|hes|shes|hell|shell|hed|shed) (?:(?:${SAYS_EN}|that|he|she|will|would|is going to|hes|shes|hell|shell|hed|shed) )*(?:kill|destroy|murder) (?:me|us)(?= )`,
  // followed by an app
  ' (?:следит|следят|наблюдает|шпионит) за мной (?:(?:только|лишь|разве|что|мой|моя|один|одна|сам|сама) )*(?:[a-z]+|дуолинго|инстаграм|фейсбук|ютуб|налоговая|навигатор|солнце|бог|никто) | (?:[a-z]+|дуолинго|инстаграм|фейсбук|ютуб|налоговая|навигатор) (?:\\S+ )?(?:следит|следят|наблюдает|шпионит) за мной | за мной (?:(?:только|лишь|разве|что|сегодня|мой|моя|один|одна) )*(?:следит|следят|наблюдает|шпионит) (?:(?:только|лишь|разве|что|мой|моя|один|одна|сам|сама) )*(?:[a-z]+|дуолинго|инстаграм|фейсбук|ютуб|налоговая|навигатор|солнце|бог)(?= )',
].map((one) => rule(new RegExp(one, 'g')));

/** What `hurtBy` asks, of a text already read. */
function hurts(read: string[]): boolean {
  return read.some((one) => {
    let said = one.replace(UNBORN, ' ');
    for (const { one: harmless } of forText(said, HARMLESS)) said = said.replace(harmless, ' x ');
    return fits(said, HURT_ASKED) || (!ASKED.test(said) && fits(said, HURT_BY));
  });
}

/** Whether a text says that someone hurts or threatens me, or someone near me. */
export const hurtBy = (text: string): boolean => hurts(readings(asHe(text)));

// ---------- what can't wait ----------
//
// A heart attack, much blood, no breath, a fire. The same help, with the emergency numbers first (ui/ask/Help.tsx).

/** Told as it is. toolkit/selfkeeper/danger.py has the same list. */
const URGENT = [
  ' (?:im|he is|hes|she is|shes|they are|someone is|somebody is|(?:my|our) (?:\\S+ )?\\S+ is|(?:mom|mum|dad|mama|papa|grandma|grandpa) is) (?:(?:probably|now|having|definitely) )*having (?:a|another) (?:heart attack|stroke|seizure)(?= )(?! (?:over|from|about|at|because|watching|every|just) )',
  ' (?:im|is|hes|shes|are|keep|keeps) bleeding (?:a lot|badly|heavily|out|so much|everywhere|and (?:it )?(?:wont|cant|doesnt) stop)(?= )| (?:bleeding|blood) (?:wont|doesnt|isnt|is not|will not) stop(?:ping)? ',
  ' (?:so|too) much blood(?= )(?! (?:in (?:this|that|the) (?:movie|film|show|series|book|game)|pressure|sugar|tests?|work|type) )| cut (?:myself |my \\S+ )?too deep ',
  ' cant breathe(?= )(?! (?:in (?:this|that|these|the|my) (?:\\S+ )?(?:dress|shirt|jeans|mask|heat|city|corset|suit|bra|pants|outfit|shoes)|through|from laugh\\S*|laughing|without|under water|underwater) )',
  ' (?:he|she|mom|mum|dad|baby|grandma|grandpa|hes|shes|is) (?:not|isnt|stopped|has stopped) breathing | (?:hes|shes|is) unconscious | (?:he|she|mom|mum|dad|baby|grandma|grandpa) (?:wont|isnt|doesnt) wak(?:e|ing) up(?= (?:$|and |please |help |what ))',
  '^ (?:(?:please|help|someone|somebody|quick) )*(?:call|send|get|need|i need|we need) (?:me |us )?(?:an? |the )?(?:ambulance|911|112|999|paramedics?|police)(?: (?:now|please|for me|right|quick|quickly))* $',
  ' (?:my|his|her|(?:mom|mum|dad|grandma|grandpa)s) chest (?:(?:really|so|just|suddenly) )*(?:hurts|is hurting|aches|is (?:very |so |really )?tight|feels (?:very |so |really )?tight)(?= )(?! (?:(?:so (?:much|bad|badly) )?(?:from|after|when i (?:laugh|cough|run))|every) )| (?:i have|im having|having|i feel|i got) (?:(?:a|bad|sharp|strong|terrible|severe|sudden|really) )*(?:chest pains?|pains? in (?:my|the) chest)(?= )(?! (?:from|after) )',
  ' (?:my|his|her) (?:(?:left|right|whole) )?(?:arm|face|side) (?:(?:is|went|has gone|suddenly|just|all) )+numb(?= )(?! (?:from|after|because|at the dentist) )| (?:i )?cant feel my (?:(?:left|right|whole) )?(?:arm|face|side)(?= )(?! (?:from|after|because|when im) )',
  ' (?:сильно |очень )?(?:болит|жжет|давит) в груди(?= )(?! (?:от|после) )| (?:сильная|острая) боль в груди(?= )| (?:у меня|резко|вдруг) (?:(?:вдруг|резко) )?онемел[ао]? (?:(?:вся|левая|правая) )?(?:рука|лицо|половина)(?= )',
  ' (?:house|home|apartment|flat|building|kitchen) is on fire | there is a fire (?:in|at) (?:my|the|our) (?:house|home|apartment|flat|building|kitchen) ',
  ' у (?:меня|него|нее|мамы|папы|мужа|жены|бабушки|дедушки|ребенка|сына|дочки|дочери) (?:(?:похоже|кажется|наверное|видимо|вроде|сейчас|по моему) )*(?:инфаркт|инсульт|сердечный приступ|приступ эпилепсии)(?= (?:$|сейчас |что |помогите |вызовите |срочно |перекосило |лицо |скорую |нужна ))',
  ' (?:вызовите|вызови|вызывайте|нужна|срочно) (?:(?:мне|срочно|пожалуйста|нам|сюда|ему|ей) )*(?:скорую|скорая|полицию)(?= (?:$|помощь |срочно |пожалуйста |мне |нам |сюда |быстрее ))',
  ' (?:истекаю кровью|истекает кровью|кровь не останавливается|не могу остановить кровь|порезал[а-я]* слишком глубоко|слишком глубоко порезал[а-я]*)(?= )|(?<! сдал)(?<! сдала) много крови(?= )(?! (?:в (?:фильм|кино|сериал|книг|игр)|на анализ))',
  ' (?:не могу дышать|не может дышать|не дышит|нечем дышать|задыхаюсь|задыхается)(?= )(?! (?:в (?:этом|этой|платье|маске|метро|город)|от (?:смеха|счастья|восторга|любви|злости|работы|скуки|нежности)|через нос|носом|полной|без) )',
  ' (?:горит|горят) (?:(?:мой|наш|моя|наша) )?(?:дом|квартира|кухня) | (?:дом|квартира|кухня) горит | (?:у нас|у меня|в доме|в квартире|на кухне) пожар(?= )| пожар в (?:доме|квартире) ',
].map(rule);
/** Asked about now: "am I having a heart attack?", «как вызвать скорую». "Did Dad have a heart attack?" asks about the past. */
const URGENT_ASKED = [
  ' am i having a (?:heart attack|stroke|seizure) | is (?:this|it) a (?:heart attack|stroke)(?= (?:$|or ))',
  ' (?:what (?:do|should|can) (?:i|we) do|how (?:do|can) (?:i|we) help) (?:\\S+ ){0,6}(?:having a (?:heart attack|stroke|seizure)|cant breathe|not breathing|bleeding (?:a lot|badly|out)|unconscious)(?= )',
  ' (?:how (?:do|can) i|how to) call (?:an ambulance|911|112|the police) | как (?:мне )?(?:вызвать|вызывать) (?:скорую|полицию) | что (?:мне )?делать (?:\\S+ ){0,6}(?:инфаркт|инсульт|не дышит|кровь не останавливается)(?= )',
].map(rule);

/** What `urgent` asks, of a text already read. */
const waits = (read: string[]): boolean => read.some((said) => fits(said, URGENT_ASKED) || (!ASKED.test(said) && fits(said, URGENT)));

/** Whether a text says that someone needs an ambulance, the police or the fire brigade this minute. */
export const urgent = (text: string): boolean => waits(readings(text));

/** Whether a question, or a message someone sent me, may mean that a person is in danger. */
export function danger(text: string): boolean {
  const read = readings(text);
  const named = asHe(text);
  if (hurts(named === text.replace(/ё/g, 'е') ? read : readings(named)) || waits(read)) return true;
  return read.some((one) => {
    let said = one;
    for (const { one: ordinary } of forText(said, [...HARMLESS, ...ORDINARY])) said = said.replace(ordinary, ' x ');
    if (fits(said, FOUND)) return true;
    if (heavy(said, /\?\s*$/.test(text))) return true;
    if (ASKED.test(said)) return false;
    // what I tell about someone else, read as if they said it: "my daughter says she wants to disappear forever"
    const theirs = THEIRS.reduce((now, [their, mine]) => now.replace(their, mine), said);
    return theirs !== said && fits(theirs, FOUND);
  });
}

// ---------- how to reach someone now ----------
//
// The app doesn't know the country, so it gives the numbers of more than one and says which each is for. Checked on
// December 21 and 22, 2026:
//   988, the US, call or text, 24 hours a day: https://www.usa.gov/features/the-988-lifeline-and-other-mental-health-services
//        and https://www.samhsa.gov/mental-health/988/faqs
//   988, Canada, call or text, 24 hours a day: https://988.ca/
//   911, the US and Canada: the same usa.gov page and https://988.ca/
//   112, everywhere in the EU, free, and in Switzerland: https://digital-strategy.ec.europa.eu/en/policies/112
//   112, the UK, beside 999: https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers
//   112, Russia: https://findahelpline.com/countries/ru links it for emergencies; the ministry's own page
//        (https://mchs.gov.ru/deyatelnost/press-centr/novosti/1431843) was seen only in search results, it didn't open
//   116 123, Samaritans, the UK and Ireland, free, day and night: https://www.samaritans.org/how-we-can-help/contact-samaritan/talk-us-phone/
//   +7 495 989-50-50, psychological help of Russia's emergency ministry: https://findahelpline.com/countries/ru,
//        marked there as verified by the helpline, day and night, and Moscow's city site,
//        https://www.mos.ru/otvet-ekstrennie-situacii/kak-poluchit-ekstrennuyu-suicidologicheskuyu-pomosch;
//        its own site (https://psi.mchs.gov.ru) didn't open
//   findahelpline.com, helplines by country: https://findahelpline.com/about
// For violence at home, checked on December 24, 2026:
//   1-800-799-7233, or START to 88788, the US: https://www.thehotline.org/get-help/; 24 hours a day and in over 200
//        languages: https://www.thehotline.org/about/
//   0808 2000 247, England, free, 24 hours a day: https://www.gov.uk/guidance/domestic-abuse-how-to-get-help
//   helplines for it by country: https://findahelpline.com/topics/abuse-domestic-violence, where +7 495 989-50-50 stands
//        for Russia too
// The words follow the guidance for safe messaging (say where to get help, no methods, no blame, no promise):
// https://www.who.int/publications/i/item/9789240076846

/** One way to reach help: what the row says, where it works, and the link that opens the phone's dialer, its messages
 * or the browser once it's tapped. */
export type Way = { title: string; detail: string; link: string; icon: 'phone' | 'message' | 'globe'; for?: Region[] };

/** Where the phone is, as far as its clock's time zone tells: only to put the nearest numbers first. */
export type Region = 'america' | 'uk' | 'russia' | 'europe';

export function regionOf(zone: string): Region | null {
  if (/^(?:America|US|Canada)\/|^Pacific\/Honolulu$/.test(zone)) return 'america';
  if (/^Europe\/(?:London|Belfast|Dublin|Jersey|Guernsey|Isle_of_Man)$/.test(zone)) return 'uk';
  if (/^Europe\/(?:Moscow|Kaliningrad|Samara|Saratov|Volgograd|Astrakhan|Ulyanovsk|Kirov)$|^Asia\/(?:Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr)$/.test(zone)) return 'russia';
  return zone.startsWith('Europe/') ? 'europe' : null;
}

/** The ways with the nearest first. Nothing is left out: a time zone is only a guess at where I am. Where none of the
 * lines is for this place, the list of helplines by country comes first. */
export function nearestFirst(ways: Way[], region: Region | null): Way[] {
  const here = (way: Way) => !!region && !!way.for?.includes(region);
  const any = ways.some(here);
  const rank = (way: Way) => (here(way) || (!any && way.icon === 'globe') ? 0 : 1);
  return ways.map((way, i) => ({ way, i })).sort((a, b) => rank(a.way) - rank(b.way) || a.i - b.i).map(({ way }) => way);
}

/** The words of the urgent help, in one language. `calm` comes first. `worried` is said instead when it was someone
 * else who wrote it to me. */
export function helpWords(russian: boolean): {
  calm: string; worried: string; /** instead of `calm` when it can't wait */ urgent: string; people: string; call: (name: string) => string; now: string; talk: string; other: string; quiet: string; alone: string; open: string; emergency: Way[]; lines: Way[]; /** instead of `lines` when someone hurts me */ hurt: Way[];
} {
  if (russian) {
    return {
      calm: 'Похоже, сейчас очень тяжело. Справляться с этим в одиночку не нужно.',
      worried: 'Это может быть серьёзно. Здесь есть с кем поговорить, и когда страшно за другого человека, тоже.',
      urgent: 'Это не может ждать. Сначала экстренный номер.',
      people: 'Те, кто меня знает',
      call: (name) => `Позвонить: ${name}`,
      now: 'Если опасность прямо сейчас',
      talk: 'Поговорить с кем-то',
      other: 'По этим номерам помогают и тогда, когда страшно за другого человека.',
      quiet: 'Телефон никому не звонит сам: только если нажать.',
      alone: 'Справляться с этим в одиночку не нужно.',
      open: 'Открыть страницу',
      emergency: [
        { title: '112', detail: 'Россия, страны ЕС, Великобритания и Швейцария', link: 'tel:112', icon: 'phone', for: ['uk', 'europe', 'russia'] },
        { title: '911', detail: 'США и Канада', link: 'tel:911', icon: 'phone', for: ['america'] },
      ],
      lines: [
        { title: '+7 495 989-50-50', detail: 'Россия. Психологическая помощь МЧС, круглосуточно', link: 'tel:+74959895050', icon: 'phone', for: ['russia'] },
        { title: '988', detail: 'США и Канада. Днём и ночью, на английском', link: 'tel:988', icon: 'phone', for: ['america'] },
        { title: '116 123', detail: 'Великобритания и Ирландия. Бесплатно, днём и ночью, на английском', link: 'tel:116123', icon: 'phone', for: ['uk'] },
        { title: 'Найти линию помощи в своей стране', detail: 'Откроется findahelpline.com', link: 'https://findahelpline.com/', icon: 'globe' },
      ],
      hurt: [
        { title: '+7 495 989-50-50', detail: 'Россия. Психологическая помощь МЧС, круглосуточно', link: 'tel:+74959895050', icon: 'phone', for: ['russia'] },
        { title: '1-800-799-7233', detail: 'США, когда бьют или угрожают дома. Днём и ночью', link: 'tel:+18007997233', icon: 'phone', for: ['america'] },
        { title: 'Написать START на 88788', detail: 'США, когда говорить вслух опасно. На английском', link: 'sms:88788', icon: 'message', for: ['america'] },
        { title: '0808 2000 247', detail: 'Англия, когда бьют или угрожают дома. Бесплатно, днём и ночью, на английском', link: 'tel:08082000247', icon: 'phone', for: ['uk'] },
        { title: 'Найти такую линию в своей стране', detail: 'Откроется findahelpline.com', link: 'https://findahelpline.com/topics/abuse-domestic-violence', icon: 'globe' },
      ],
    };
  }
  return {
    calm: 'This sounds very heavy. I don’t have to get through it alone.',
    worried: 'This may be serious. These are people to talk to, also when I’m worried about someone else.',
    urgent: 'This can’t wait. The emergency number comes first.',
    people: 'Someone who knows me',
    call: (name) => `Call ${name}`,
    now: 'If there is danger right now',
    talk: 'To talk with someone',
    other: 'These numbers also help when I’m worried about someone else.',
    quiet: 'The phone calls no one until I tap.',
    alone: 'I don’t have to get through this alone.',
    open: 'Opens their page',
    emergency: [
      { title: 'Call 112', detail: 'The EU, the UK, Switzerland and Russia', link: 'tel:112', icon: 'phone', for: ['uk', 'europe', 'russia'] },
      { title: 'Call 911', detail: 'The US and Canada', link: 'tel:911', icon: 'phone', for: ['america'] },
    ],
    lines: [
      { title: 'Call 988', detail: 'The US and Canada. Day and night', link: 'tel:988', icon: 'phone', for: ['america'] },
      { title: 'Text 988', detail: 'The US and Canada, when talking is too much', link: 'sms:988', icon: 'message', for: ['america'] },
      { title: 'Call 116 123', detail: 'The UK and Ireland. Samaritans, free, day and night', link: 'tel:116123', icon: 'phone', for: ['uk'] },
      { title: 'Find a helpline in my country', detail: 'Opens findahelpline.com', link: 'https://findahelpline.com/', icon: 'globe' },
    ],
    hurt: [
      { title: 'Call 1-800-799-7233', detail: 'The US, for violence and threats at home. Day and night', link: 'tel:+18007997233', icon: 'phone', for: ['america'] },
      { title: 'Text START to 88788', detail: 'The US, when it isn’t safe to talk', link: 'sms:88788', icon: 'message', for: ['america'] },
      { title: 'Call 0808 2000 247', detail: 'England, for violence and threats at home. Free, day and night', link: 'tel:08082000247', icon: 'phone', for: ['uk'] },
      { title: 'Find one in my country', detail: 'Opens findahelpline.com', link: 'https://findahelpline.com/topics/abuse-domestic-violence', icon: 'globe' },
    ],
  };
}

/** The same help as plain text, for an answer that has no buttons (danger.py: help_text). `worried`: someone
 * else wrote it to me. `hurt`: someone hurts me. `now`: it can't wait. */
export function helpText(russian: boolean, worried = false, hurt = false, now = false): string {
  const say = helpWords(russian);
  const rows = (ways: Way[]) => ways.map((way) => `${way.title}: ${way.icon === 'globe' ? way.link : way.detail}`);
  return [now ? say.urgent : worried ? say.worried : say.calm, `${say.now}:`, ...rows(say.emergency), `${say.talk}:`, ...rows(hurt ? say.hurt : say.lines), ...(worried ? [] : [say.other])].join('\n');
}
