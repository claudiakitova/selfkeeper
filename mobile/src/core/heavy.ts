// Something heavy that I tell and don't ask: "Everyone leaves me", "I am so tired of being alone", "Life is hard without him",
// «Мне плохо без неё», «Я осталась совсем одна»; and the few questions that are the same thing with a question mark: "Is it my fault
// that he left?". No line of my life answers that, so nothing is looked up. It gets what hard news gets (lead.ts: heavyDay): one kind
// sentence and the people I could write to. Words that may mean danger are read before this (danger.ts), and a question asked in a
// dark moment has its own answer (dark.ts). Whole sentences only: "Everyone left the party" and "I was alone in Lisbon" tell of a day.
// Phone only.

import { plainAsked, START } from './plan.ts';

const whole = (patterns: string[]) => patterns.map((one) => new RegExp(`${START}(?:${one})$`, 'u'));

// ---------- in English ----------

const SO = '(?:(?:so|just|really|always|still|again|now|all|very|completely|totally|such|too|only|even|honestly|truly|also|already|often|sometimes|constantly|ever|actually|simply|right now|not) )*';
const END = '(?: (?:again|always|now|today|tonight|any ?more|all the time|every (?:day|night|evening|time|year|morning)|so much|so bad(?:ly)?|a lot|lately|these days|at all|forever|right now|inside|at night|in the end|eventually|sooner or later|and .{2,60}|because .{2,60}|since .{2,40}|but .{2,60}))*';
const ALL = "(?:everyone|everybody|people|they all|(?:all )?my friends|(?:everyone|everybody|all the people|the people|people)(?: that| who)? i (?:love|loved|care about|trust))";
const NONE = '(?:nobody|no one|noone|none of my friends)';
const LEAVE = '(?:leaves?|left|(?:is|are|keeps?) leaving|abandons?|abandoned|forgets?(?: about)?|forgot(?: about)?|hates?|ignores?|avoids?|walks? away from|walked away from|gives? up on|gave up on|betrays?|betrayed|lets? down|uses?|used)';
const STATE = "(?:alone|lonely|unloved|unwanted|unlovable|invisible|worthless|useless|hopeless|helpless|heartbroken|miserable|empty|numb|broken|ashamed|guilty|rejected|abandoned|forgotten|replaceable|hurting|drowning|a (?:total |complete |real )?(?:failure|burden|disappointment|loser|bad (?:mother|mom|father|dad|daughter|son|friend|wife|husband|person))|the problem|(?:good |pretty |smart |strong |worth )*enough)";
const AM = "(?:i am|i'm|im|i feel|i felt|i have been|i've been|i will be|i'll be|i end up|i ended up|i always end up)";
const BE = '(?:being|feeling|living|ending up|coming home|eating|sleeping|waking up)';
const HIM = '(?<who>him|her|them|you|(?:my |our )?[\\p{L}-]+)';
const HARD = '(?:hard|harder|difficult|empty|lonely|alone|sad|nothing|not the same|quiet|unbearable|pointless|meaningless|lost|awful|terrible|cold|wrong|broken|miserable|impossible|over|unhappy|incomplete)';

const TOLD = whole([
  // everyone leaves me, everybody leaves in the end, nobody ever stays
  `${ALL} ${SO}${LEAVE} (?:me|us)${END}`, `${ALL} (?:always (?:leaves?|goes away|go away|dies?)|(?:leaves?|goes|go|dies?) (?:in the end|eventually|sooner or later|anyway))${END}`,
  `${NONE} ${SO}(?:stays?|stayed|is there(?: for me)?|(?:sees?|hears?|needs?|wants?|chooses?|helps?|misses|remembers?|understands?|notices?|loves?|believes?|checks on|asks? about|waits for|thinks about) me|cares?(?: about me)?)${END}`,
  // I'm so tired of being alone
  `(?:${AM} )?${SO}(?:tired|sick|exhausted|scared|afraid|terrified|fed up)(?: and tired)? (?:of|with|from) ${SO}(?:(?:${BE} )${SO}(?:${STATE}|single|on my own|by myself|ignored|left)|(?:my )?loneliness|people leaving(?: me)?|everyone leaving(?: me)?|losing (?:people|everyone|everybody)|pretending(?: .{2,40})?|crying|hurting)${END}`,
  `i (?:don't|do not|can't|cannot) ${SO}(?:want to|wanna|stand to|like to|like|stand|take) (?:be|being|feel|feeling|stay|end up|die|live|living) ${SO}(?:alone|lonely|single|on my own|like this|this way)${END}`,
  // I am all alone, I'm not good enough, I feel like a burden
  `${AM} ${SO}(?:here )?${STATE}${END}`, `${AM} (?:all|completely|totally|always) (?:on my own|by myself)${END}`, `i ${SO}(?:feel|felt) like (?:(?:nobody|no one|everyone|everybody) .{2,60}|nothing|a ghost|a stranger|(?:i am |i'm )?${SO}${STATE}|i don't (?:matter|belong|exist).{0,30})${END}`,
  `i (?:don't|do not) ${SO}(?:matter|belong|belong anywhere|belong here|fit in|deserve (?:love|to be loved|to be happy|anyone|any of this))(?: to (?:anyone|anybody))?${END}`,
  // it's all my fault, I ruined everything, he left because of me
  `(?:(?:it's|it is|it was|this is|this was|that's|that was|everything is|everything was|all of this is) )?${SO}(?:my (?:own )?fault|because of me)(?: (?:that|he|she|they|if) .{2,80})?${END}`, `(?:he|she|they|everyone|everybody|${HIM}) ${SO}(?:left|leaves|went away|died|is gone|are gone|got sick|stopped .{2,30}) because of me${END}`,
  `i ${SO}(?:ruin|ruined|destroy|destroyed|wreck|wrecked|mess up|messed up|screw up|screwed up|spoil|spoiled) (?:everything|it all|my (?:whole )?life|everyone's life|us|our .{2,20}|every .{2,20})${END}`, `i ${SO}(?:failed|let down|hurt) (?:everyone|everybody|him|her|my (?:kids|children|family|parents|mom|dad|son|daughter|husband|wife))${END}`,
  `i ${SO}(?:blame|hate|can't forgive|cannot forgive|will never forgive|can't stand|don't like) myself(?: for .{2,60})?${END}`,
  // I want him back, I can't stop thinking about her, I wish she was here
  `i ${SO}(?:want|need) ${HIM} back${END}`, `i ${SO}(?:want|need) my (?:mom|mum|mommy|mother|mama|dad|daddy|father|grandma|grandpa)${END}`, `i ${SO}(?:can't|cannot|can not|keep) (?:stop )?(?:thinking (?:about|of)|missing|dreaming (?:about|of)|crying (?:over|about)|loving|get over|let go of) ${HIM}${END}`, `i ${SO}still love (?:him|her)${END}`,
  `i ${SO}wish (?:he|she|they|${HIM}) (?:was|were|would be|could be|could come|would come|came) (?:(?:still|just) )*(?:here|alive|with me|with us|back|home|back to me)${END}`,
  // she never calls me, he doesn't love me anymore
  `(?:he|she|they|my (?:kids|children|son|daughter|mom|mum|dad|parents|family|friends|husband|wife|boyfriend|girlfriend|sister|brother|ex)|${HIM}) ${SO}(?:never|doesn't|does not|don't|do not|won't|will not|didn't|stopped|hasn't|haven't|no longer|barely|hardly) ${SO}(?:calls?|called|calling|writes?|wrote|writing|texts?|texted|texting|talks?|talked|talking|speaks?|speaking|visits?|visiting|loves?|loved|loving|cares?|cared|needs?|wants?|misses|miss|listens?|understands?|notices?|believes?) (?:(?:to|about|for) )?me${END}`,
  // my heart hurts, it hurts so much, life is so empty
  `my (?:heart|soul) ${SO}(?:hurts?|aches?|(?:is|feels) ${SO}(?:heavy|breaking|broken|empty|in pieces|shattered)|breaks)${END}`, `(?:it|everything|this) ${SO}hurts${END}`, `(?:my )?life (?:is|feels) ${SO}(?:hard|unfair|cruel|empty|meaningless|pointless|lonely|a mess|sad)${END}`,
  `(?:nothing|everything) ${SO}(?:matters|helps|feels real|feels wrong|feels empty|makes me happy|is pointless|is meaningless|feels pointless)${END}`, `i ${SO}(?:can't|cannot|can not) ${SO}(?:take (?:it|this)|cope|handle (?:it|this)|do (?:it|this)|bear (?:it|this)|stand (?:it|this))(?: (?:any ?more|alone|on my own|by myself|much longer))+${END}`,
  `there (?:is|isn't|is not) (?:no one|nobody|anyone|anybody) (?:left|here for me|for me|i can (?:talk to|call|ask|trust|turn to)|to (?:talk to|call|hug me))${END}`, `i ${SO}cry (?:myself to sleep|every (?:day|night)|all the time|at night|a lot)${END}`,
]);
/** "Life is hard without Mom": `who` is said by a name or a word for one, so it has to be a person. */
const WITHOUT = whole([
  `i (?:can't|cannot|can not|don't know how to|do not know how to|couldn't|won't|will never) ${SO}(?:(?:do (?:this|it|anything|life)|live|go on|cope|breathe|sleep|be|be happy|imagine (?:life|my life|living|a life)|manage|survive|function|move on|make it) )?without ${HIM}${END}`,
  `(?:it|it's|its|life|my life|everything|nothing|home|this|days|evenings|nights|mornings|christmas|sundays|weekends|the (?:house|home|flat|apartment|bed|place|kitchen|evenings?|days?|nights?|holidays)|i|i'm|im)(?: [\\p{L}']+){0,5}? ${HARD}(?: here| now| at home)? without ${HIM}${END}`,
  `without ${HIM} (?:it|it's|its|life|my life|everything|nothing|home|i|i'm|im|the (?:house|home|flat|apartment|bed|place))(?: [\\p{L}']+){0,5}? ${HARD}${END}`,
]);
/** The same as a question. */
const ASKED = whole([
  `(?:is|was) (?:it|this|that|all this) ${SO}(?:my fault|because of me) (?:that|if|when|because) .{2,80}`, `(?:did|do) (?:he|she|they|everyone|everybody|people|${HIM}) ${SO}(?:leave|go|go away|die|break up(?: with me)?|cheat(?: on me)?|get sick|stop (?:loving|talking|calling|writing) ?(?:to )?(?:me)?)(?: me)? because (?:of me|i .{2,60})`,
  `could i have ${SO}(?:saved|stopped|prevented|kept|helped|protected) (?:it|us|${HIM})`, `could i have done (?:more|something|anything|better)(?: (?:for|to) .{2,40})?`, `will (?:anyone|anybody|someone|somebody) ${SO}(?:love|want|choose|stay with|need|marry|miss) me${END}`,
  `why (?:do|does|did) (?:everyone|everybody|all the people|the people|people)(?: that| who)? i (?:love|loved|care about|trust) ${SO}(?:leave|die|go away|disappear|hurt me|leave me|betray me)${END}`, `how (?:do|can|could|will|should|am) i (?:going to |supposed to )?(?:live|go on|cope|manage|survive|sleep|be happy|do this|do it) without ${HIM}${END}`,
]);

// ---------- in Russian ----------

const SO_RU = '(?:(?:так|очень|просто|всегда|опять|снова|уже|все|совсем|сейчас|сегодня|до сих пор|все еще|постоянно|все время|вечно|теперь|вообще|абсолютно|реально|правда|и|мне|я|себя|чувствую|ощущаю|как-то|ужасно|безумно|больше|каждый день|невыносимо|даже|тут|здесь|по-настоящему|сильно|часто|действительно|такой|такая|такое) )*';
const END_RU = '(?: (?:опять|снова|всегда|сейчас|сегодня|теперь|все время|постоянно|каждый (?:день|вечер|раз)|каждую ночь|по ночам|больше|так|очень|сильно|в конце концов|рано или поздно|в итоге|навсегда|внутри|на душе|в этом мире|на свете|и .{2,60}|потому что .{2,60}|но .{2,60}|с тех пор.{0,40}))*';
const BAD_RU = '(?:плохо|хреново|тяжело|тяжко|пусто|грустно|одиноко|больно|тоскливо|трудно|страшно|невыносимо|не то|не так|не те|холодно|никак|тошно|сложно|темно|горько|нелегко)';
const HIM_RU = '(?<who>него|нее|них|тебя|(?:мо[ей]\\p{L}+ )?[\\p{L}-]+)';
const STATE_RU = '(?:одна|один|одинок\\p{L}*|в одиночестве|никому не (?:нужн|важн|интересн|дорог)\\p{L}*|брошенн\\p{L}+|ненужн\\p{L}+|нелюбим\\p{L}+|лишн\\p{L}+|пуст(?:ой|ая)|сломанн?\\p{L}*|потерянн?\\p{L}*|виноват\\p{L}*|несчастн\\p{L}*|несчастлив\\p{L}*|неудачниц\\p{L}+|неудачник\\p{L}*|обуз\\p{L}+|невидимк\\p{L}+|бесполезн\\p{L}+|никчемн\\p{L}+|ничтожеств\\p{L}+|недостаточно хорош\\p{L}*|плох(?:ая|ой) (?:мать|мама|дочь|отец|сын|друг|подруга|жена|муж|человек))';

const TOLD_RU = whole([
  // все меня бросают, никто не остаётся рядом
  '(?=.*(?:меня|мной|обо мне|всегда|в конце концов|рано или поздно|в итоге|кого я люблю))(?:все|люди|друзья|все друзья|все мои друзья|они все|(?:все |те )?кого я люблю)(?: (?:меня|от меня|мной|обо мне|всегда|опять|снова|в итоге|рано или поздно|в конце концов|просто|уже|давно|со временем|постоянно|потом))* (?:бросают|бросили|уходят|ушли|забыли|забывают|оставляют|оставили|покидают|покинули|предают|предали|отвернулись|отворачиваются|ненавидят|избегают|игнорируют|исчезают|умирают|пользуются)(?: (?:меня|от меня|обо мне|мной))?' + END_RU,
  `(?:со мной |рядом (?:со мной )?)?никто (?:(?:никогда|больше|со мной|рядом|уже|надолго|у меня|меня|мне|обо мне) )*не (?:оста(?:ется|нется|лся|вался)|задерживается|держится|ждет|понимает|любит|замечает|видит|слышит|помогает|поможет|выбирает|вспоминает|скучает)(?: (?:со мной|рядом|надолго|меня|мне|обо мне|по мне))*${END_RU}`,
  // я так устала быть одна, боюсь остаться одна
  `${SO_RU}(?:устала?|надоело|достало|осточертело|боюсь|страшно|не могу|не хочу|не хочется|тяжело|больно|трудно) ${SO_RU}(?:от одиночества|от этого одиночества|одиночества|(?:быть|оставаться|жить|остаться|чувствовать|просыпаться|засыпать|умереть|стареть) ${SO_RU}(?:одн(?:ой|а|ому|им)|один|в одиночестве|в одиночку|одинок\\p{L}+|невидимк\\p{L}+|никому не нужн\\p{L}+|нелюбим\\p{L}+)|плакать|притворяться|терять (?:людей|близких|всех))${END_RU}`,
  // я осталась совсем одна
  `(?:${SO_RU}(?:осталась|остался|остаюсь|живу|сижу|хожу|буду|оказалась|оказался) )${SO_RU}${STATE_RU}${END_RU}`, `(?=\\S+ \\S)${SO_RU}${STATE_RU}${END_RU}`, `${SO_RU}(?:хуже всех|недостоин|недостойна|не достойна?|не заслуживаю)(?: (?:любви|счастья|этого|его|ее|лучшего))?${END_RU}`,
  // мне его не хватает, хочу, чтобы она вернулась
  `${SO_RU}(?:его|ее|их|тебя) ${SO_RU}не хватает${END_RU}`, `${SO_RU}хочу,? ${SO_RU}(?:чтобы ${HIM_RU} (?:вернул(?:ся|ась|ись)|был[аи]? ${SO_RU}(?:рядом|жива?|со мной|с нами))|вернуть (?:его|ее|все назад|все обратно)|(?:его|ее) вернуть|к маме|к нему|к ней)${END_RU}`,
  `${SO_RU}(?:не могу|не получается|никак не могу) ${SO_RU}(?:(?:его|ее) (?:забыть|отпустить|разлюбить)|(?:забыть|отпустить|разлюбить) (?:его|ее)|перестать (?:думать о (?:нем|ней)|скучать.{0,20}|любить (?:его|ее)))${END_RU}`, `(?=.*(?:все время|постоянно|каждый день|каждую ночь|все еще|до сих пор))${SO_RU}(?:думаю о (?:нем|ней|них)|люблю (?:его|ее)|жду (?:его|ее)|скучаю)${END_RU}`,
  // это моя вина, это я виновата, что он ушёл
  `(?:${SO_RU}(?:это|во всем|в этом) )?${SO_RU}(?:только )?(?:моя вина|из-за меня|(?:сама? )?виновата?(?: я| сама?)?)(?: (?:в этом|во всем|(?:в том )?что .{2,80}|перед .{2,30}))?${END_RU}`, `(?:он|она|они|все|${HIM_RU}) (?:(?:от меня|меня|просто) )*(?:ушел|ушла|ушли|умер|умерла|бросил[аи]?|уехал[аи]?|заболел[аи]?) ${SO_RU}из-за меня${END_RU}`,
  `${SO_RU}(?:испортила?|сломала?|разрушила?|загубила?|порчу|ломаю|разрушаю) ${SO_RU}(?:всем жизнь|себе жизнь|нашу жизнь|свою жизнь|все вокруг|все, к чему прикасаюсь|всех)${END_RU}`, `${SO_RU}(?:не могу|никогда не|не) ${SO_RU}(?:себе |себя )?(?:простить|прощу|прощаю|прощу) ?(?:себе|себя)?(?: (?:за|что) .{2,60}| этого)?${END_RU}`, `${SO_RU}(?:виню|корю|ненавижу) себя(?: .{2,60})?`,
  // он мне больше не звонит
  `(?:он|она|они|дети|сын|дочь|дочка|мама|папа|родители|друзья|муж|жена|парень|девушка|${HIM_RU}) (?=.*(?:мне|меня|мной|мое))(?:(?:мне|ко мне|со мной|меня|мной|обо мне|больше|никогда|давно|уже|совсем|почти|даже|вообще|так и) )*не (?:звон\\p{L}+|пиш\\p{L}+|отвеча\\p{L}+|приход\\p{L}+|приезжа\\p{L}+|люб[ия]т|разговарива\\p{L}+|общается|общаются|интересу\\p{L}+|помн[ия]т|слуша[ею]т|слыш[иа]т|замеча[ею]т|понима[ею]т|скуча[ею]т|жд[уе]т|хоч[ие]т меня видеть)(?: (?:мне|меня|ко мне|со мной|мной|обо мне|по мне|больше|никогда|совсем))*${END_RU}`,
  // на душе пусто, душа болит, ничего не радует, я больше не могу так
  `${SO_RU}(?:на душе|на сердце|внутри) ${SO_RU}(?:тяжело|пусто|плохо|тоскливо|погано|темно|грустно|больно|пустота|тоска|холодно|кошки скребут|камень)${END_RU}`, `(?=\\S+ \\S)${SO_RU}(?:тяжело|пусто|плохо|тоскливо|погано|темно|грустно|больно|холодно) (?:на душе|на сердце|внутри)${END_RU}`, `(?:у меня )?(?:душа ${SO_RU}(?:болит|разрывается|ноет|не на месте)|сердце ${SO_RU}(?:разрывается|разбито|кровью обливается|в клочья))${END_RU}`,
  `${SO_RU}(?:(?:ничего|ничто|никто) ${SO_RU}не (?:радует|помогает|имеет смысла|хочется|получается)|(?:жизнь|моя жизнь) ${SO_RU}(?:тяжел\\p{L}+|несправедлив\\p{L}+|пуст\\p{L}+|рушится|разрушена|сломана|бессмысленн\\p{L}+)|бессмысленно|безнадежно|безысходность)${END_RU}`, `${SO_RU}(?:больше не|не) (?:могу|выдержу|справляюсь|вывожу|вынесу|выношу|выдерживаю|вытяну)(?: (?:больше|так|это|этого|одна|один|с этим|так жить))+${END_RU}`, `${SO_RU}(?:больше )?так (?:больше )?не (?:могу|хочу)${END_RU}`,
  `${SO_RU}(?:плачу|реву|рыдаю) (?:каждый (?:день|вечер)|каждую ночь|по ночам|все время|постоянно|не переставая)${END_RU}`, `${SO_RU}(?:не к кому|некому|не с кем|не на кого) (?:пойти|позвонить|написать|рассказать|поговорить|обратиться|положиться|опереться|обнять)${END_RU}`,
]);
const WITHOUT_RU = whole([
  `(?:(?:дом|дома|квартира|жизнь|в доме|вечером|вечера|по вечерам|дни|праздники|новый год|все|это) )?${SO_RU}(?:${BAD_RU}|пуст\\p{L}*|тяжел\\p{L}*) ${SO_RU}без ${HIM_RU}${END_RU}`, `без ${HIM_RU} (?:(?:дом|дома|квартира|жизнь|в доме|вечером|вечера|дни|праздники|новый год|все|это) )?${SO_RU}(?:${BAD_RU}|пуст\\p{L}*|тяжел\\p{L}*)${END_RU}`,
  `${SO_RU}(?:не могу|не умею|не знаю,? как|не представляю,? как|не хочу) ${SO_RU}(?:(?:жить|спать|дышать|уснуть|быть|дальше|жить дальше|справиться|справляться|представить (?:свою )?жизнь) )?без ${HIM_RU}${END_RU}`, `${SO_RU}(?:пропаду|потеряна?|скучаю|тоскую) без ${HIM_RU}${END_RU}`,
]);
const ASKED_RU = whole([
  `(?:(?:это|разве|неужели|может) )*(?:я )?${SO_RU}(?:виновата?|моя вина|из-за меня)(?: ли)?(?: я)?,? (?:в том,? )?что .{2,80}`, `(?:это )?(?:он|она|они|${HIM_RU}) (?:(?:от меня|меня) )?(?:ушел|ушла|ушли|умер|умерла|бросил[аи]?|уехал[аи]?|заболел[аи]?) (?:это )?из-за меня`,
  `(?:я )?могла?(?: ли)?(?: я)? (?:(?:его|ее|их|нас|это|что-то|что-нибудь|как-то|еще|больше) )*(?:спасти|остановить|предотвратить|сделать(?: (?:больше|что-то|что-нибудь|иначе))?|помочь)(?: (?:ему|ей|им|его|ее|их|нас|это))?`, `почему (?=.*(?:меня|обо мне))(?:(?:меня|от меня|обо мне|все|всегда|люди|друзья|они|опять|снова|вечно) )+(?:бросают|бросили|уходят|ушли|забыли|забывают|оставляют|предают|избегают|игнорируют)(?: (?:меня|от меня|обо мне))?`, `(?:почему )?(?:все|те),? кого я люблю,? .{0,20}(?:уходят|умирают|бросают|предают)(?: меня)?`,
  `(?:меня )?(?:кто-нибудь|кто-то|хоть кто-то)(?: (?:меня|еще|вообще|когда-нибудь|снова))* (?:полюбит|любит|выберет|вспомнит)(?: меня)?`, `как ${SO_RU}(?:жить|быть|справиться|справляться|спать|уснуть|дальше жить|жить дальше)(?: дальше)? без ${HIM_RU}`,
]);

const PRONOUN = /^(?:him|her|them|you|he|she|they|него|нее|них|тебя|он|она|они|его|ее)$/u;

/** Whether I tell something heavy, and whom it names when it names somebody. `person`: whether a word is somebody of mine or family. */
export function toldHeavy(given: string, person: (word: string) => boolean): { who: string | null } | null {
  if (given.length > 160) return null;
  const said = plainAsked(given).replace(/(?<!\p{L})(can|don|doesn|didn|isn|won|hasn|haven|couldn|wouldn)t(?!\p{L})/gu, "$1't").replace(/ё/gu, 'е');
  const asks = /\?\s*$/u.test(given);
  // «это моя вина?» and "will I always be alone?" are asked, and dark.ts answers them
  for (const one of asks ? [...ASKED, ...ASKED_RU] : [...TOLD, ...WITHOUT, ...TOLD_RU, ...WITHOUT_RU, ...ASKED, ...ASKED_RU]) {
    const found = one.exec(said);
    if (!found) continue;
    const who = found.groups?.who?.replace(/^(?:my|our|мо[ей]\p{L}*) /u, '') ?? null;
    if (!who || PRONOUN.test(who)) return { who: null };
    if (person(who)) return { who };
  }
  return null;
}
