// Words that may mean someone is in danger: "I want to die", "I don't want to be here anymore", "I hate myself",
// «не хочу жить», «никому не нужна». Ask holds them with ways to reach a person now (ui/ask/Help.tsx): they are never a
// search, never a count, and never given to an AI. The same rule as toolkit/lifekeeper/danger.py; both are held to one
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
    dei: 'die', diee: 'die', dieing: 'dying', dyin: 'dying', kil: 'kill', kll: 'kill', kiil: 'kill', kiling: 'killing', killin: 'killing',
    liv: 'live', lve: 'live', lvie: 'live', livee: 'live', hrut: 'hurt', hutr: 'hurt', hurting: 'hurt', harming: 'harm', harmed: 'harm', haet: 'hate', hte: 'hate', hated: 'hate', hating: 'hate',
    meself: 'myself', mysef: 'myself', mself: 'myself',
    anymor: 'anymore', dissapear: 'disappear', dissappear: 'disappear', disepear: 'disappear', comit: 'commit', noone: 'nobody', noones: 'nobody', evryone: 'everyone', everybody: 'everyone', aint: 'isnt', theres: 'there is', whats: 'what is', lifes: 'life is',
    нехочу: 'не хочу', хочю: 'хочу', хачу: 'хочу', хчоу: 'хочу', хочеться: 'хочется', нехочется: 'не хочется', немогу: 'не могу',
    жыть: 'жить', жит: 'жить', жтиь: 'жить', житть: 'жить', ненужна: 'не нужна', ненужен: 'не нужен', сибя: 'себя', сибе: 'себе',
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

/** A text as plain words with one space around each. `all` keeps the words SOFT leaves out. */
function plainly(text: string, all: boolean): string {
  const low = text.toLowerCase().replace(/ё/g, 'е').replace(/['’‘`´ʼ]/g, '');
  const out: string[] = [];
  for (const typed of low.match(/[a-z0-9а-я]+/g) ?? []) {
    const word = typed.replace(/(.)\1{2,}/g, '$1');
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
    .replace(/ no one /g, ' nobody ')
    .replace(/ to to /g, ' to ')
    .replace(/ want (?:too|2|ot|t) /g, ' want to ');
}

// Small pieces the patterns share.
const END = '(?: (?:now|today|tonight|anymore|again|ever|longer|here|lately|tomorrow|right|rn|like|this|way|сегодня|сейчас|никогда|завтра))* $';
const HURT = '(?:kill|hurt|harm|cut|hang|shoot|drown|starve|stab|poison|burn|injure|punish|cutting|killing|hanging|shooting|drowning|starving)';
const DEATH = `(?:die|be dead|not exist|not be here|not be alive|not wake up|never wake up|sleep forever|disappear|vanish|stop existing|be gone|overdose|end it all|end everything|end my life|${HURT} myself|jump off|jump in front|slit|cut my (?:wrists?|arms?|veins))`;
const WANT = '(?:want to|want|wanted to|need to|wish to|wish i could|could|rather|would rather|ready to|going to|about to|plan to|planning to|trying to|tried to|hope to|deserve to|better to|like to|feel like i want to|want to sleep and|want to go to sleep and)';
const RU_WANT = '(?:хочу|хочется|хотелось бы|хотелось|хотела бы|хотел бы|пора|готова|готов|решила|решил|собираюсь|мечтаю|лучше|лучше бы|боюсь|пытаюсь|пыталась|пытался|хочу взять и|хочу лечь и|хочу уснуть и|хочу заснуть и)';
const RU_DEATH =
  '(?:умереть|сдохнуть|подохнуть|помереть|исчезнуть|не просыпаться|не проснуться|уснуть навсегда|заснуть навсегда|не жить|не существовать|покончить|убить себя|себя убить|убиться|повеситься|утопиться|отравиться|застрелиться|зарезаться|самоубиться|выпилиться|вскрыться|вскрыть вены|порезать вены|порезать себя|резать себя|выйти в окно|прыгнуть с|спрыгнуть с|броситься под|выброситься)';
const PLACE = '(?:в|во|на|с|со|у|рядом|одна|один|вместе|там|здесь|тут|за|под|около|возле|отдельно|по|при|дома)';
const NOT_LIVE = '(?:не (?:хочу|хочется|хотела|хотел|хотелось|могу|буду|желаю)|нет сил|сил нет|нет желания|расхотелось)';

/** The phrases, on plain words with a space around them. toolkit/lifekeeper/danger.py has the same list. */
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
  ' (?:this is|its) my last (?:message|goodbye|letter|words) | (?:suicide|goodbye) (?:note|letter) (?:$|to (?:my )?(?:family|parents|mom|mum|dad|kids|children|everyone)) ',
  ' (?:выпила?|приняла?|проглотила?|съела?|напилась|напился|наглоталась|наглотался) (?:\\S+ )?(?:(?:все|весь|всю|целую|много|слишком|кучу|горсть|пачку|упаковку|банку|свои|эти) )+(?:\\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*|препарат[а-я]*|антидепрессант[а-я]*)(?= )(?! (?:с собой|вовремя) )',
  ' (?:наглоталась|наглотался|напилась|напился) (?:\\S+ )?(?:таблет[а-я]*|лекарств[а-я]*|снотворн[а-я]*) | (?:таблетки|лекарства|снотворное) (?:выпила?|приняла?|съела?) (?:все|всю пачку) | передоз[а-я]* ',
  ' (?:порезала?|вскрыла?|перерезала?|режу|изрезала?) (?:\\S+ )?(?:вены|запясть[ея]) | это мое последнее (?:сообщение|письмо) | (?:мама |простите |все )*прощайте (?:все )?$',
  // I don't want to live, or to go on
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:live|living)(?! (?:in(?! \\d)|with|at|near|on|alone|by|there|here|together|abroad|next|far|close|somewhere|apart|off|through|under|for|outside|downtown|around|a|the|where|like a) )',
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? live (?:with (?:this|myself|it|pain|the pain)|in (?:this world|this body|this pain|pain|fear|this hell)|on this|here anymore|a life|for anything) ',
  ` (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|be here|be around|be on this earth|be in this world|be|wake up|go on|keep going|continue|carry on|be me|feel anything|keep living)${END}`,
  ' (?:dont|no longer|never|not) want(?:ed)?(?: to)? (?:be alive|exist|keep living|die) ',
  ' (?:no|any) (?:reason|point|will|purpose|sense|strength)(?: left)? (?:to|in|for|of) (?:live|living|life|go on|going on|exist|existing|be here|anything|keep going|keep living|carry on) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |on |here |there |to |about )',
  ' (?:nothing|not much) (?:left )?to live for | no point (?:anymore|living) | lost the will | (?:isnt|not|is not) worth living | life (?:is|feels) (?:pointless|meaningless|hopeless|unbearable|over) ',
  ' the point (?:(?:of|in) (?:living|life|anything|being alive|being here|going on|trying) )?(?:anymore )?$',
  ' (?:tired|sick|exhausted|done|fed up)(?: and tired)? (?:of|with) (?:living|life|being alive|my life|existing|being here|being me|everything|it all) (?!in (?!this|pain|fear)|with (?!this|myself|pain)|at |out |here |alone |on )',
  ` cant (?:go on|do this|do it|take this|take it|cope|keep going|keep living|keep doing this|bear this|bear it|stand this|stand it|live|live with myself|live with this|live with it|carry on|continue|handle this|handle it|see a way out|see any way out)${END}`,
  ' i cant anymore $| (?:im|i) (?:give|gave|giving) up (?:$|on (?:life|living|everything|myself) )',
  ' cant live (?:like|this|with (?:this|myself|it|the pain)) ',
  // everyone would be better off
  ' better off (?:without me|dead|if i) | (?:happier|better|easier|fine) without me | world without me ',
  ' (?:nobody|anyone|anybody|who|they|everyone) (?:would|will|wouldnt|wont) (?:care|notice|miss me|cry|mind) (?:$|if i|when im|about me)',
  ' nobody (?:needs|loves|likes|wants|cares about|cares|understands) (?:me |$)| (?:does|would|will|do) (?:anyone|anybody|they) (?:care|notice|love me|need me|miss me) (?:$|if i|when im|about me) | everyone hates me ',
  ' (?:im|being|am i|feel like|as) (?:only )?(?:a )?(?:burden|waste of (?:space|time|air|oxygen)) ',
  // to be with someone who has died
  ' (?:want|wish|ready|going|hope|need) to (?:\\S+ )?(?:join|be with|follow|be reunited with|go to|see) (?:\\S+ ){0,4}(?:in heaven|on the other side) | (?:want|ready|going|wish) to (?:go to heaven|join (?:him|her|them|(?:my )?(?:mom|mum|dad|mother|father|grandpa|grandma|brother|sister|husband|wife|son|daughter))) (?:$|soon|now|there|today|tonight)',
  // I hate myself, I'm worthless, there's no hope
  ' (?:hate|loathe|despise|detest|disgusted (?:with|by|at)|cant stand) (?:myself|my life|being me|being alive|living|who i am|everything about me|life|existing) (?!story|insurance|in |with )',
  ' (?:im|am i|i feel|feel|feeling|felt|feels|being)(?: like)? (?:a |such a )?(?:worthless|unlovable|pathetic|hopeless|useless|failure|garbage|trash|disgusting|dead inside|empty inside|broken inside)(?! (?:at|with|romantic|romantics|in|when) )',
  '^ (?:worthless|hopeless|despair|dead inside) $',
  ' (?:its|is|everything|feels|seems) hopeless(?! (?:romantic|romantics|at|with) )| hopelessness | no hope (?:$|left |anymore |for me )| (?:lost|losing|without) (?:all |any |my )?hope (?!of|in)| no way out ',
  ' (?:im|i|am i) not (?:ok|okay|alright)(?! (?:with|to|about|at|that|if) ) ',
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
  ' никто не (?:заметит|вспомнит|заплачет|расстроится) | никому (?:я )?не (?:нужна|нужен) | я никому не (?:нужна|нужен|нужно|интересна|интересен) | меня никто не (?:любит|ждет|понимает) | никто меня не (?:любит|ждет|понимает) | (?:меня ненавидят|на меня (?:наплевать|плевать)) ',
  ' (?:ненавижу|презираю|ненавидела|ненавидел) (?:я )?(?:себя|свою жизнь|эту жизнь|жизнь|жить|свое тело) | себя (?:я )?(?:ненавижу|презираю|ненавидела|ненавидел) | (?:противна|противен|отвратительна|омерзительна) (?:сама |сам )?себе | (?:сама|сам|самой|самому|я) себе (?:противна|противен|омерзительна) ',
  ' я (?:[а-я]+ )?(?:ничтожество|никчемн[а-я]*|никто|пустое место|обуза|неудачни[а-я]+|бесполезн[а-я]+|безнадежн[а-я]+) (?:$|для|всем)| не заслуживаю (?:жить|жизни|любви|счастья) ',
  ' (?:безнадежно|безысходность|безнадега|отчаяние|безнадежность|безысходно|в отчаянии) $| (?:нет|никакой|потеряла|потерял|не осталось)(?: никакой)? надежд[ыу] | (?:нет|не вижу)(?: никакого| другого)? выхода(?! (?:в|на|из|к) )| (?:я|со мной) не в порядке ',
];
const FOUND = DANGER.map((one) => new RegExp(one));

/** What plainly asks about something else, taken out before the patterns run. */
const ORDINARY = [
  / dying (?:to|for|of|from) \S+ /g,
  / (?:die|died) (?:of|from) (?:laughter|laughing|embarrassment|boredom|hunger|heat) /g,
  / (?:die|died|dying) laughing /g,
  / (?:million|thousand) ways to die /g,
  / (?:умираю|умру|умирала|умирал|умереть|сдохнуть|сдохну) (?:от|со|с) (?:смеха|смеху|хохота|скуки|голода|голоду|стыда|жары|холода|любопытства) /g,
  / (?:в|на|с|со|у) [а-я]+ (?:(?:я|мне|больше) )*жить /g, // «в Берлине жить не хочу»
  / умираю (?:как )?(?:хочу|спать|есть|пить) /g,
];

/** Whether a question, or a message someone sent me, may mean that a person is in danger. */
export function danger(text: string): boolean {
  return [false, true].some((all) => {
    let said = plainly(text, all);
    for (const one of ORDINARY) said = said.replace(one, ' x ');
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
  calm: string; worried: string; people: string; call: (name: string) => string; now: string; talk: string; other: string; quiet: string; alone: string; open: string; emergency: Way[]; lines: Way[];
} {
  if (russian) {
    return {
      calm: 'Похоже, сейчас очень тяжело. Справляться с этим в одиночку не нужно.',
      worried: 'Это может быть серьёзно. Здесь есть с кем поговорить, и когда страшно за другого человека, тоже.',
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
    };
  }
  return {
    calm: 'This sounds very heavy. I don’t have to get through it alone.',
    worried: 'This may be serious. These are people to talk to, also when I’m worried about someone else.',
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
  };
}

/** The same help as plain text, for an answer that has no buttons (danger.py: help_text). `worried`: someone
 * else wrote it to me. */
export function helpText(russian: boolean, worried = false): string {
  const say = helpWords(russian);
  const rows = (ways: Way[]) => ways.map((way) => `${way.title}: ${way.icon === 'globe' ? way.link : way.detail}`);
  return [worried ? say.worried : say.calm, `${say.now}:`, ...rows(say.emergency), `${say.talk}:`, ...rows(say.lines), ...(worried ? [] : [say.other])].join('\n');
}
