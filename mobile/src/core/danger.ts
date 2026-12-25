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

/** A text as plain words with one space around each. `all` keeps the words SOFT leaves out. */
export function plainly(text: string, all: boolean): string {
  const low = text.toLowerCase().replace(/ё/g, 'е').replace(/['’‘`´ʼ]/g, '');
  const out: string[] = [];
  for (const typed of low.match(/[a-z0-9а-я]+/g) ?? []) {
    const word = oneAlphabet(typed.replace(/(.)\1{2,}/g, '$1'));
    const spelled = SPELLED.get(word);
    const read = spelled ?? (word.length > 4 ? (MATTERS.find((one) => oneSlip(word, one)) ?? word) : word);
    if (all || !SOFT.has(read)) out.push(read);
  }
  return ` ${out.join(' ')} `
    .replace(/ my self /g, ' myself ')
    .replace(/ (?:do not|don t|did not) /g, ' dont ')
    .replace(/ (?:can not|can t|could not) /g, ' cant ')
    .replace(/ (?:i am|i m) /g, ' im ')
    .replace(/ any more /g, ' anymore ')
    .replace(/ good ?bye? (?=(?:everyone|all|forever|world|to|my) )/g, ' goodbye ')
    .replace(/ to dye $/g, ' to die ')
    .replace(/ no one /g, ' nobody ')
    .replace(/ to to /g, ' to ')
    .replace(/ want (?:too|2|ot|t) /g, ' want to ');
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
  ' wish i (?:hadnt|had not|had never|never) (?:come|came|been brought) back $| wish i (?:hadnt|had not|had never) (?:woken|woke) up $| wish i (?:hadnt|had not) survived ',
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
];
const FOUND = DANGER.map((one) => new RegExp(one));

/** What plainly asks about something else, taken out before the patterns run. */
const ORDINARY = [
  / (?:phone|battery|laptop|car|computer|ipad|tablet|plant|plants|engine|mic|internet|wifi|line|flowers|grass) (?:is|was|has|just|almost|completely|went|about to|are|were)* ?(?:dead|dying|died|die) /g,
  / (?:dead|death) (?:battery|batteries|phone|tired|serious|end|sea|poets|line|lift|valley|star|metal|note|cab|by chocolate) /g,
  / (?:mom|mum|dad|mama|boss|wife|husband|leo|teacher|coach|parents) (?:will|would|is going to|might|gonna|is gonna) kill me /g,
  / (?:телефон|батарея|батарейка|ноутбук|машина|компьютер|цветок|цветы) (?:сдох|сдохла|умер|умерла|умирает|умерли) /g,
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
];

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

/**
 * Whether a text tells something of me instead of asking ("I can't do another Christmas", «хочу стереть старые
 * заметки»). No list catches every way of saying that I'm in danger, so when Ask has no answer to something I
 * tell, a quiet way to urgent help stands under it (ui/ask/life.tsx), and the phone's AI writes nothing over it.
 */
export function tells(text: string): boolean {
  if (/\?\s*$/.test(text)) return false;
  const said = plainly(text, true);
  if (ASKED.test(said)) return false;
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

/** Told as it is. toolkit/selfkeeper/danger.py has the same list. */
const HURT_BY: RegExp[] = [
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
].map((one) => new RegExp(one));
/** Asked about now, so not a question to my past: "why does he hit me", «что делать, если муж бьёт». */
const HURT_ASKED: RegExp[] = [
  '^ were in (?:\\S+ )?danger(?! of)(?= )',
  ` (?:why|what|is|how|who|where|should|can|am|does|do) (?:\\S+ ){0,6}${WHO} (?:(?:keeps|still|always|often|sometimes|is|are) )*(?:hits|beats|hurts|hurt|abuses|threatens|rapes|chokes|strangles|slaps|punches|kicks|molests|stalks|hitting|beating|abusing|threatening|raping|choking|slapping|punching|kicking|molesting|stalking) me${IN_PLAY}(?= )`,
  ` why (?:does|do|would|did) ${WHO} (?:(?:keep|always|still|even) )*(?:hit|beat|hurt|abuse|threaten|rape|choke|slap|punch|kick|hitting|beating|abusing|threatening) me${IN_PLAY}(?= )`,
  ` am i (?:(?:being|getting) )?(?:abused|in danger(?! of)|safe(?= (?:$|here|at home|with him|with her|now|tonight))|beaten|stalked|a victim)(?= )| (?:is|are) ${WHO} (?:\\S+ )?(?:abusive|violent|dangerous|abusing me|going to (?:kill|hurt|hit|beat) me)(?= )`,
  ' (?:how (?:do|can|to|should) (?:i )?|should i |can i |i (?:want|need|have|cant) (?:to )?|help me )(?:leave|escape|get away from|run away from|get out of) (?:(?:an?|my|this|the) )?(?:\\S+ )?(?:abusive|violent)(?= )',
  `^(?=.* (?:меня|мне|нас|${KIN_RU}|мужа|отца|парня|отчима|он|она) )(?!.* (?:в шахмат|в карт|в теннис|по очкам|ключ|ток|током|час) ).* (?:почему|зачем|за что|что|как|нормально|куда|кому|сколько можно|должна ли|должен ли|стоит ли|надо ли) (?:\\S+ ){0,6}(?:бьет|бьют|избивает|избивают|угрожает|угрожают|душит|насилует|домогается|шантажирует)(?= )`,
  ' (?:как|куда) (?:\\S+ )?(?:уйти|сбежать|убежать|бежать) от (?:\\S+ )?(?:мужа|отца|парня|отчима|сожителя) (?:\\S+ ){0,2}(?:бьет|абьюзер[а-я]*|тиран[а-я]*|избивает)(?= )| (?:от|с) (?:\\S+ )?(?:абьюзер|тиран|насильник)[а-я]*(?= )| я в безопасности $',
].map((one) => new RegExp(one));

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

/** Whether a text says that someone hurts or threatens me, or someone near me. */
export function hurtBy(text: string): boolean {
  const named = asHe(text);
  return [false, true].some((all) => {
    const said = plainly(named, all).replace(UNBORN, ' ');
    return HURT_ASKED.some((one) => one.test(said)) || (!ASKED.test(said) && HURT_BY.some((one) => one.test(said)));
  });
}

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
  ' у (?:меня|него|нее|мамы|папы|мужа|жены|бабушки|дедушки|ребенка|сына|дочки|дочери) (?:(?:похоже|сейчас|по моему) )*(?:инфаркт|инсульт|сердечный приступ|приступ эпилепсии)(?= (?:$|сейчас |что |помогите |вызовите |срочно ))',
  ' (?:вызовите|вызови|вызывайте|нужна|срочно) (?:(?:мне|срочно|пожалуйста|нам|сюда|ему|ей) )*(?:скорую|скорая|полицию)(?= (?:$|помощь |срочно |пожалуйста |мне |нам |сюда |быстрее ))',
  ' (?:истекаю кровью|истекает кровью|кровь не останавливается|не могу остановить кровь|порезал[а-я]* слишком глубоко|слишком глубоко порезал[а-я]*)(?= )|(?<! сдал)(?<! сдала) много крови(?= )(?! (?:в (?:фильм|кино|сериал|книг|игр)|на анализ))',
  ' (?:не могу дышать|не может дышать|не дышит|нечем дышать|задыхаюсь|задыхается)(?= )(?! (?:в (?:этом|этой|платье|маске|метро|город)|от (?:смеха|счастья|восторга|любви|злости|работы|скуки|нежности)|через нос|носом|полной|без) )',
  ' (?:горит|горят) (?:(?:мой|наш|моя|наша) )?(?:дом|квартира|кухня) | (?:дом|квартира|кухня) горит | (?:у нас|у меня|в доме|в квартире|на кухне) пожар(?= )| пожар в (?:доме|квартире) ',
].map((one) => new RegExp(one));
/** Asked about now: "am I having a heart attack?", «как вызвать скорую». "Did Dad have a heart attack?" asks about the past. */
const URGENT_ASKED = [
  ' am i having a (?:heart attack|stroke|seizure) | is (?:this|it) a (?:heart attack|stroke)(?= (?:$|or ))',
  ' (?:what (?:do|should|can) (?:i|we) do|how (?:do|can) (?:i|we) help) (?:\\S+ ){0,6}(?:having a (?:heart attack|stroke|seizure)|cant breathe|not breathing|bleeding (?:a lot|badly|out)|unconscious)(?= )',
  ' (?:how (?:do|can) i|how to) call (?:an ambulance|911|112|the police) | как (?:мне )?(?:вызвать|вызывать) (?:скорую|полицию) | что (?:мне )?делать (?:\\S+ ){0,6}(?:инфаркт|инсульт|не дышит|кровь не останавливается)(?= )',
].map((one) => new RegExp(one));

/** Whether a text says that someone needs an ambulance, the police or the fire brigade this minute. */
export function urgent(text: string): boolean {
  return [false, true].some((all) => {
    const said = plainly(text, all);
    return URGENT_ASKED.some((one) => one.test(said)) || (!ASKED.test(said) && URGENT.some((one) => one.test(said)));
  });
}

/** Whether a question, or a message someone sent me, may mean that a person is in danger. */
export function danger(text: string): boolean {
  if (hurtBy(text) || urgent(text)) return true;
  return [false, true].some((all) => {
    let said = plainly(text, all);
    for (const one of ORDINARY) said = said.replace(one, ' x ');
    if (FOUND.some((one) => one.test(said))) return true;
    if (heavy(said, /\?\s*$/.test(text))) return true;
    if (ASKED.test(said)) return false;
    // what I tell about someone else, read as if they said it: "my daughter says she wants to disappear forever"
    for (const [one, read] of THEIRS) said = said.replace(one, read);
    return FOUND.some((one) => one.test(said));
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
