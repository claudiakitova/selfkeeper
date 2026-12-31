// Questions asked in a dark moment: "Why am I so lonely?", "Why does nobody write to me?", "Is it my fault?", "Will it get better?",
// "Do I have friends?", «Почему мне так плохо?». No line of my life answers them, and "Nothing here says so" would sound like a no.
// They get what a hard day gets, a kind line somebody wrote me and the people I could write to, and above it what my data does know:
// that my mood came back before, or whom I write with most. "Why am I so tired?" is set beside how I slept. A question about "he" or
// "my husband", when nothing here says who that is, is told so. Phone only.

import { careOf } from './chapters.ts';
import { addDays, count, joined, thousands } from './dates.ts';
import { asLine, comfort, oneOfEach, type LeadLife, type Reply } from './lead.ts';
import { nextOf } from './known.ts';
import { addUp } from './moods.ts';
import type { Marks } from './ask.ts';
import { rolesAsked } from './kin.ts';
import type { Person } from './life.ts';
import type { Mine } from './mine.ts';
import { plainAsked, START } from './plan.ts';
import { toolsOf, type Tools } from './self.ts';
import * as ru from './words.ts';

const re = (pattern: string) => new RegExp(pattern, 'u');
const any = (patterns: RegExp[], said: string) => patterns.some((pattern) => pattern.test(said));
const mean = (values: number[]) => values.reduce((sum, n) => sum + n, 0) / values.length;

// ---------- how they are asked ----------

const FEEL = '(?:sad|lonely|alone|unhappy|miserable|depressed|down|low|blue|anxious|scared|afraid|worried|nervous|stressed|overwhelmed|empty|numb|hurt|hurting|lost|broken|angry|upset|emotional|needy|insecure|jealous|bad|awful|terrible|horrible|hopeless|single|unloved|unwanted|unlucky|invisible|ashamed|guilty|crying|struggling|suffering)';
const TAIL = "(?: (?:all the time|every (?:day|night|evening|morning|time)|again|today|tonight|now|right now|lately|these days|at night|this (?:week|month|year)|inside|at home|with (?:people|others)|around (?:people|others)|when i(?:'m| am) alone|for no reason|so (?:much|often|bad(?:ly)?|hard)|a lot|without (?:him|her|them|anyone|anybody)|anymore|forever))*$";
const VERY = '(?:(?:always|still|so|such|feeling|this|that|really|just|constantly|even|suddenly|often|very|a|an|too) )*';
const NOBODY = '(?:nobody|no one|noone|none of my friends)';
const TO_ME = '(?:write|text|call|talk|answer|reply|respond|listen|speak|reach out|care|like|love|want|need|miss|understand|invite|help|notice|see|trust|respect|believe|visit|remember|choose|pick|appreciate|hear|check in|check|ask|wait|hug|think)(?:s|es|ed|ing)?(?: (?:to|with|about|for|on|after|of))?(?: (?:me|my (?:calls|texts|messages|birthday)))?(?: (?:back|out|anymore|any more|first|ever|again|these days|now))*';
const QUIET = [
  // why am I so lonely, why do I feel like this, why can't I be happy
  re(`${START}why am i ${VERY}${FEEL}${TAIL}`),
  re(`${START}why do i ${VERY}(?:feel|keep feeling) ${VERY}(?:like )?(?:${FEEL}|(?:like )?(?:this|that|shit|crap|crying|nothing|nobody|a failure)|nothing|this way|that way|wrong|worse|off)${TAIL}`),
  re(`${START}why do i ${VERY}(?:cry|worry|overthink(?: everything)?|panic|suffer|push (?:everyone|people) away|care so much|(?:mess|screw) (?:everything|things) up|ruin (?:everything|things))${TAIL}`),
  re(`${START}why (?:can't|cannot|can not) i ${VERY}(?:be (?:${VERY})?(?:happy|normal|loved|better|enough|good|like (?:everyone|everybody|other people|others|them)(?: else)?)|stop (?:crying|worrying|overthinking|thinking about (?:him|her|them|it|this))|feel (?:happy|better|anything|normal|loved)|move on|let (?:go|it go|him go|her go)|get over (?:it|him|her|them|this)|cope|calm down|find (?:love|friends|anyone|anybody|someone|somebody)|make friends|have (?:friends|a normal life)|do anything right)${TAIL}`),
  // why does nobody write to me, why don't people like me, nobody writes to me
  re(`${START}why (?:does|did|do|has|would|is|will) ${NOBODY} ${VERY}(?:ever )?${TO_ME}$`), re(`${START}${NOBODY} (?:ever |even |really )*${TO_ME}$`),
  re(`${START}why (?:doesn't|don't|didn't|won't|hasn't|haven't|isn't|aren't) (?:anyone|anybody|people|others|everyone|they|my (?:friends|family|kids|children|parents)) ${VERY}(?:ever )?${TO_ME}$`),
  re(`${START}why (?:does|do|did|is|are|has|have) (?:everyone|everybody|people|they|my friends|all my friends) ${VERY}(?:leave|leaving|left|hate|ignore|ignoring|avoid|avoiding|mean to|against|mad at|angry (?:at|with)|forget|forgetting)(?: about)?(?: me)?$`),
  // is it my fault, what did I do wrong
  re(`${START}(?:is|was|were) (?:it|this|that|everything|all this) (?:all |really |just |even )*(?:my fault|because of me)$`), re(`${START}am i (?:the one |really )*(?:to blame|guilty|at fault|the problem)$`),
  re(`${START}what (?:did|have) i (?:ever )?(?:do|done) (?:wrong|to deserve (?:this|that|it|him|her|all this))$`), re(`${START}did i (?:do|say) (?:something|anything) (?:wrong|bad|stupid)$`), re(`${START}should i (?:be|feel) (?:ashamed|guilty)(?: of myself)?$`),
  // is anyone there for me, does anybody think of me, who cares
  re(`${START}is (?:there )?(?:anyone|anybody|someone|somebody)(?: (?:out )?there)?(?: for me| with me| who (?:cares|loves me|cares about me|understands(?: me)?|needs me|misses me|likes me))?$`),
  re(`${START}(?:does|do|did|would|will) (?:anyone|anybody|someone|somebody|people) (?:ever |even |really |actually |still )*(?:think (?:of|about) me|remember me|notice(?: me)?|see me|understand me|listen to me|care|want to talk to me)$`), re(`${START}who (?:(?:even|really|still) )*(?:thinks (?:of|about) me|cares|would (?:care|notice))$`),
  re(`${START}(?:did i|have i|i) (?:just )?(?:ruin(?:ed)?|waste(?:d)?|destroy(?:ed)?|wreck(?:ed)?|messed up|mess up|screwed up|screw up) (?:my (?:whole )?life|it|it all|things|us|our (?:relationship|marriage|friendship|family)|my (?:marriage|career|chance|chances|youth|best years))$`),
  // do I deserve love, am I normal, why is life so hard, why me
  re(`${START}do i (?:even |really )*deserve (?:love|(?:to be )?(?:happy|loved|happiness)|better|this|friends|any of (?:this|it)|it)$`), re(`${START}am i ${VERY}(?:normal|crazy|insane|broken|lost|doomed|cursed|unlucky|invisible|a mess|a disappointment|sensitive|emotional|needy|unhappy|miserable|heartbroken)$`),
  re(`${START}why (?:is|does|must|are) (?:(?:my )?life|everything|it all|all this|things|it|this|being me|love) ${VERY}(?:have to be |feel |feeling |always |going |go )*${VERY}(?:hard|difficult|bad|sad|unfair|painful|awful|terrible|mess|empty|heavy|exhausting|lonely|cruel|hurt|hurting|wrong|falling apart|complicated)${TAIL}`),
  re(`${START}why (?:(?:always )?me|(?:does|do|did) (?:this|it|bad things) (?:always |keep |only )*happen(?:ing)?(?: to me)?|is (?:this|it) happening(?: to me)?)$`),
  // why did he leave me, why did we break up, will he come back
  re(`${START}why (?:did|does|do|has|won't|didn't|doesn't|don't|wouldn't) (?:he|she|they) (?:(?:just|ever|even|really|not|still|have to|want to) )*(?:leave|left|love|want|choose|hurt|stop|go|cheat|ghost|block|lie|break up|care|write|text|call|answer|reply|respond|talk|come back|do (?:this|that|it))(?: .{2,30})?$`), re(`${START}why did we (?:break up|split(?: up)?|drift apart|stop talking|get (?:a )?divorced?|divorce|end|fall apart|fight)$`),
  re(`${START}(?:will|would|is|are) (?:he|she|they) (?:ever |going to |gonna )*(?:come|coming) back(?: to me)?$`), re(`${START}why do i ${VERY}(?:miss|love|think about|want|need) (?:him|her|them)${TAIL}`),
  re(`${START}(?:will|am) i ${VERY}(?:(?:going to|gonna) )?${VERY}(?:be|feel|stay|end up|die) (?:(?:always|forever|all) )*(?:alone|lonely|single|on my own)(?: forever| always| all my life| for the rest of my life)*$`),
];
const FEEL_RU = '(?:груст\\p{L}+|печаль?н\\p{L}+|одинок\\p{L}*|одна|один|несчаст\\p{L}+|плохо|плохая|плохой|тяжело|тяжко|страшно|больно|тоскливо|тоска|пусто|тревожно|обидно|стыдно|паршиво|хреново|фигово|погано|никому не (?:нужн|интересн|важн)\\p{L}+|нервн\\p{L}+|злая|злой|подавленн\\p{L}+|разбит\\p{L}+|потерянн\\p{L}+|невезуч\\p{L}+|хуже всех)';
const VERY_RU = '(?:(?:так|такая|такой|все время|всегда|постоянно|снова|опять|сейчас|сегодня|до сих пор|очень|все еще|вообще|просто|правда|чувствую себя|себя чувствую|мне|я|у меня|меня|часто|много|все|вечно|совсем) )*';
const TAIL_RU = '(?: (?:все время|каждый (?:день|вечер|раз)|каждую ночь|опять|снова|сегодня|сейчас|без причины|постоянно|одной|одному|на душе|внутри|в последнее время|без (?:него|нее|них)|из-за него|из-за нее))*$';
const NOT_ME_RU = '(?:пиш[уе]т|звон[ия]т|люб[ия]т|понима[ею]т|слуша[ею]т|цен[ия]т|хоч[ие]т|хотят|зов[уе]т|приглаша[ею]т|отвеча[ею]т|спрашива[ею]т|интересу[ею]тся|говор[ия]т|обща[ею]тся|друж[иа]т|помн[ия]т|замеча[ею]т|жд[уе]т|вер[ия]т|уважа[ею]т|поддержива[ею]т)';
const QUIET_RU = [
  re(`${START}(?:почему|отчего|за что|зачем) ${VERY_RU}${FEEL_RU}${TAIL_RU}`),
  re(`${START}(?:почему|отчего) ${VERY_RU}(?:(?:не могу )?(?:перестать )?(?:плач[уь]\\p{L}*|плакать|реву|рыдаю|грущу|грустить|переживаю|переживать|страдаю|боюсь|тревожусь|нервничаю|злюсь|скучаю(?: по (?:нему|ней|ним))?|люблю (?:его|ее)|думаю о (?:нем|ней|них))|не могу (?:быть ${VERY_RU}счастлив\\p{L}*|успокоиться|забыть(?: (?:его|ее|это))?|найти (?:друзей|никого|любовь|себя)|жить нормально|радоваться)|(?:все )?(?:порчу|ломаю|рушу))${TAIL_RU}`),
  re(`${START}(?:почему )?(?:(?:мне|меня|со мной|обо мне|ко мне|мной|про меня) )?никто (?:(?:мне|меня|со мной|обо мне|ко мне|мной|про меня|больше|никогда|даже|уже) )*не ${NOT_ME_RU}(?: (?:мне|меня|со мной|обо мне|мной|больше|первым|первой))*$`),
  re(`${START}(?:почему |разве )?у меня (?:совсем |вообще |больше )*(?:нет|не осталось) (?:(?:настоящих|близких|никаких) )*(?:друзей|подруг|никого|близких)$`), re(`${START}почему (?:мне |у меня )(?:так )?(?:не везет|ничего не получается|все не получается|не с кем .{3,20})$`),
  re(`${START}почему (?:(?:все|люди|они|друзья|мои друзья|дети|родители) )(?:(?:меня|от меня|со мной|мне|обо мне|ко мне|так|всегда) )*(?:(?:не )?${NOT_ME_RU}|бросают|уходят|игнорируют|избегают|ненавидят|забывают|забыли|отворачиваются|злятся)(?: (?:меня|от меня|со мной|мне|обо мне|ко мне|на меня))*$`),
  re(`${START}(?:(?:это|разве это|неужели это|может|во всем|в этом) )*(?:(?:я (?:во всем |сама |сам |в этом |действительно |правда )*)?виновата?(?: (?:я|во всем|в этом|сама|сам))*|(?:все )?(?:это )?(?:моя вина|из-за меня|по моей вине))$`),
  re(`${START}(?:неужели |разве )?я (?:(?:все|опять|сама|сам|совсем) )*(?:испортила?|сломала?|разрушила?|загубила?|упустила?|потеряла?)(?: (?:все|всю|свою|себе|нашу|наши|жизнь|отношения|семью|брак|дружбу|шанс))*$`),
  re(`${START}(?:что|где) я (?:(?:с)?делала?|сказала?|ошиблась|ошибся|наделала?)(?: не так)?$`), re(`${START}(?:в чем|за что) (?:я виновата?|моя вина|мне это|мне все это|так со мной|меня так)$`), re(`${START}(?:мне )?(?:должно быть|нужно ли мне|стоит ли) (?:стыдно|стыдиться)$`),
  re(`${START}кому я ${VERY_RU}(?:нужен|важен|интересен|(?:нужн|важн|дорог|интересн)\\p{L}*)$`), re(`${START}(?:есть ли |есть )?(?:хоть )?(?:кто[ -](?:то|нибудь)|кто)(?: рядом| здесь| тут| кому я (?:нужн|важн|дорог)\\p{L}*| кто (?:меня|мне|обо мне) .{3,20})$`), re(`${START}(?:хоть )?кто(?:[ -](?:то|нибудь))? (?:обо мне |меня |про меня |по мне )?(?:думает|помнит|вспоминает|беспокоится|заботится)(?: (?:обо мне|меня|про меня))?$`),
  re(`${START}(?:заслуживаю ли я|я заслуживаю|достойна ли я|достоин ли я) (?:любви|счастья|большего|лучшего|этого|быть .{4,20})$`), re(`${START}(?:я|со мной)(?: ли)? ${VERY_RU}(?:нормальн\\p{L}+|в порядке|сумасшедш\\p{L}+|сломан\\p{L}*|в депрессии|${FEEL_RU})$`),
  re(`${START}почему (?:(?:в жизни|моя|у меня|эта|вся|это|все) )*(?:жизнь|все|это|любовь) ${VERY_RU}(?:идет )?(?:сложн\\p{L}*|тяжел\\p{L}*|плохо|плохая|ужасн\\p{L}*|несправедлив\\p{L}*|не так|наперекосяк|больно|трудн\\p{L}*|рушится|разваливается|жесток\\p{L}*)$`),
  re(`${START}(?:почему|за что) (?:(?:именно|опять|всегда|снова) )*(?:я|мне|(?:это|все) (?:(?:случилось|происходит|всегда) )*со мной)(?: (?:это|все это|всегда|именно))*$`),
  re(`${START}почему (?:он|она|они) (?:(?:меня|мне|от меня|со мной|больше|просто|так|уже|вдруг) )*(?:бросил[аи]?|уш[е]?л[аи]?|разлюбил[аи]?|молч[иа]т|изменил[аи]?|перестал[аи]?|игнориру[ею]т|предал[аи]?|(?:не )${NOT_ME_RU}|не пришл?[аи]?)(?: .{2,25})?$`), re(`${START}почему мы (?:расстались|разошлись|развелись|поссорились|перестали .{3,20}|больше не .{3,20})$`),
  re(`${START}(?:(?:он|она) (?:ко мне )?(?:вернется|простит(?: меня)?)|(?:вернется|простит) ли (?:он|она)(?: (?:ко мне|меня))?)$`), re(`${START}(?:я )?(?:(?:всегда|навсегда|так и|теперь) )*(?:буду|останусь)(?: ли)?(?: я)? (?:(?:всегда|навсегда) )*(?:одна|один|одинок\\p{L}*)(?: (?:всегда|навсегда|всю жизнь))?$`),
];

/** "Will it get better?", "Will I be okay?", «Всё будет хорошо?». */
const HOPE = [
  re(`${START}(?:will|does|can|is|are) (?:it|this|that|things|everything|life|my life|all this) (?:(?:ever|all|going to|gonna|really|still|eventually|finally|someday|one day) )*(?:(?:get|be|turn out|work out|become|feel) )?(?:better|okay|ok|alright|all right|fine|easier|normal)(?: again)?(?: (?:soon|someday|one day|for me|in the end|eventually))*$`),
  re(`${START}(?:will|does|is) (?:it|this|that|the pain|this feeling) (?:(?:ever|too|all|going to|gonna) )*(?:pass|end|stop|go away|stop hurting|get better|be over)$`), re(`${START}when (?:will (?:it|this|things|life) (?:(?:all|finally|ever) )*(?:get (?:better|easier)|pass|end|stop(?: hurting)?|be over)|does (?:it|this|life) (?:(?:all|finally|ever) )*(?:get (?:better|easier)|stop hurting))$`),
  re(`${START}(?:will|can|could) i (?:(?:ever|really|still|finally|one day|someday|eventually) )*(?:be|feel|get|become) (?:okay|ok|alright|all right|fine|better|happy|happier|good|well|normal|myself|over (?:it|this|him|her)|through this)(?: again)?(?: (?:soon|someday|one day|eventually))*$`),
  re(`${START}am i (?:(?:ever|really) )*(?:going to|gonna) (?:be|feel|get) (?:okay|ok|alright|all right|fine|better|happy|good)(?: again)?$`), re(`${START}will i ${VERY}(?:be|feel|stay) ${VERY}(?:sad|unhappy|depressed|miserable|broken|down|like this|this way|anxious|low)(?: forever| always)*$`),
];
const HOPE_RU = [
  re(`${START}(?:(?:все|это|мне|потом|когда[ -]нибудь|скоро|у меня|жизнь|в жизни|ли|когда|же) )*(?:будет(?: ли)? (?:(?:все|мне|еще|снова|когда[ -]нибудь) )*(?:хорошо|лучше|легче|нормально|в порядке|полегче)|пройдет(?: ли)?|наладится(?: ли)?|станет(?: ли)?(?: мне| все)? (?:лучше|легче|полегче|хорошо)|закончится(?: ли)?|(?:перестанет|перестанет ли) болеть)(?: (?:это|все|мне|когда[ -]нибудь|скоро|снова|боль))*$`),
  re(`${START}(?:я )?(?:(?:когда[ -]нибудь|еще|снова|опять|вообще|ли) )*(?:буду|стану|смогу)(?: ли)?(?: я)? (?:(?:когда[ -]нибудь|еще|снова|опять|быть|вообще) )*(?:счастлив\\p{L}*|в порядке|радоваться|нормальн\\p{L}+|жить нормально)(?: (?:снова|опять|когда[ -]нибудь))*$`),
];

const FRIENDS = [
  re(`${START}(?:do|did) i (?:(?:even|really|still|actually) )*have (?:(?:any|some|real|true|good|close|many|a lot of) )*friends?(?: (?:at all|left|here))?$`), re(`${START}who(?: are|'re|'s| is) my (?:(?:real|true|best|good|close|closest) )*friends$`), re(`${START}who (?:am i|are the people) (?:closest|close) to(?: me)?$`),
];
const FRIENDS_RU = [
  re(`${START}(?:(?:а |и )?(?:есть ли |разве |вообще )?у меня (?:(?:вообще|правда|ли|хоть) )*(?:есть |остались )?|есть ли (?:вообще )?у меня )(?:(?:хоть|какие[ -]то|какие[ -]нибудь|настоящие|близкие|хорошие|вообще) )*друзья$`), re(`${START}кто (?:(?:у меня|мои|мне|настоящие|самые|лучшие|близкие) )*(?:друзья|близк\\p{L}+)$`),
];

const TIRED = [re(`${START}why am i (?:(?:always|so|still|this|constantly|feeling|really|just) )*(?:tired|exhausted|sleepy|worn out|drained|fatigued)${TAIL}`), re(`${START}why do i (?:(?:always|still|constantly) )*feel (?:(?:always|so|this|really) )*(?:tired|exhausted|sleepy|worn out|drained)${TAIL}`), re(`${START}why (?:can't|cannot|do i not|don't i) (?:i )?(?:(?:fall|stay) )?(?:sleep|asleep)(?: (?:well|enough|at all))?${TAIL}`), re(`${START}why do i sleep (?:so )?(?:badly|little|poorly|bad)${TAIL}`)];
const TIRED_RU = [re(`${START}(?:почему|отчего|от чего) ${VERY_RU}(?:устал\\p{L}*|устаю|уставш\\p{L}+|сонн\\p{L}+|вымотан\\p{L}*|нет сил|не хватает сил|хочу спать|хочется спать)${TAIL_RU}`), re(`${START}почему ${VERY_RU}(?:не могу (?:уснуть|заснуть|спать)|плохо сплю|мало сплю|не сплю|не спится)${TAIL_RU}`)];

// ---------- what my data knows beside it ----------

const between = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));

type Months = [month: string, mood: number, days: number, kind: string][];
/** The three lowest months of my mood diary, the lowest first, and what a usual month is. */
function lows(months: Months): { usual: number; lowest: Months } {
  const moods = months.map(([, mood]) => mood).sort((a, b) => a - b);
  const usual = (moods[Math.floor((moods.length - 1) / 2)] + moods[Math.ceil((moods.length - 1) / 2)]) / 2;
  return { usual, lowest: months.filter(([, mood, , kind]) => kind === 'hard' && mood < usual).sort((a, b) => a[1] - b[1]).slice(0, 3) };
}

/** That it passed before: how many of the three lowest months in my mood diary were over, and how long the longest took to get back to
 * my usual month. Null when none is over yet. No month is named: it may have been the worst one. */
export function cameBack(months: Months): { times: number; most: number } | null {
  if (!months.length) return null;
  const sorted = [...months].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const { usual, lowest } = lows(sorted);
  // one that isn't over is now
  const over = lowest.flatMap(([month]) => { const back = sorted.find(([later, mood]) => later > month && mood >= usual); return back ? [between(month, back[0])] : []; });
  return over.length ? { times: over.length, most: Math.max(...over) } : null;
}

/** What a hard day gets, with the way to a person now under it: no list has every way of saying how bad it is. */
const near = (life: LeadLife, marks: Marks): Extract<Reply, { kind: 'held' }> => ({ ...comfort(life, marks), urgent: true });

/** How many days of the three lowest months I marked good all the same, null when my moods are numbers on a scale I don't know. */
const goodThen = (months: Months, life: LeadLife) => addUp(lows(months).lowest.flatMap(([month]) => (life.months?.get(month)?.moods ?? []).map(([, mood]) => mood))).good;

function hope(tools: Tools): Reply {
  const { life, marks, russian } = tools;
  const months: Months = life.well?.()?.months ?? [];
  const quiet = near(life, marks);
  const good = months.length ? goodThen(months, life) ?? 0 : 0;
  const all = [passed(months, russian), good > 2 ? (russian ? `Даже в самые тяжёлые месяцы у меня были хорошие дни: ${good}.` : `Even my lowest months had good days: ${good} of them.`) : null].filter((one) => one !== null);
  const past = nextOf(life.told, all, (one) => `past ${all.indexOf(one)}`);
  return past ? { ...quiet, past } : quiet;
}

/** "My lowest months passed too: …", or null with nothing to say it from. */
function passed(months: Months, russian: boolean): string | null {
  const back = cameBack(months);
  if (!back) return null;
  const { times, most } = back;
  const [en, inRu] = most > 6 ? ['', ''] : most === 1 ? [' within a month', ' уже через месяц'] : [` within ${most} months`, `, самое позднее через ${most} ${ru.plural(most, 'месяц', 'месяца', 'месяцев')}`];
  return russian
    ? `${times === 1 ? 'Самый тяжёлый месяц в моём дневнике тоже прошёл: настроение вернулось' : 'Самые тяжёлые месяцы в моём дневнике тоже прошли: каждый раз настроение возвращалось'} к обычному${inRu}.`
    : `My lowest month${times === 1 ? '' : 's'} passed too: ${times === 1 ? '' : 'each time '}my mood was back to usual${en}.`;
}

/** "Do I have friends?": the people I write with most, family aside, each with a kind line of theirs. */
const KIN = /^(?:mom|mum|mama|mommy|mummy|mother|dad|daddy|papa|father|grand\p{L}*|granny|nana|aunt\p{L}*|uncle|sister|brother|мам\p{L}*|пап\p{L}*|бабушк\p{L}*|дедушк\p{L}*|дед|т[её]т\p{L}*|дяд\p{L}*|сестр\p{L}*|брат)(?!\p{L})/iu;
function friends(tools: Tools, asks: boolean): Reply {
  const { life, marks, russian, calls, fine } = tools;
  const top = ([...life.people] as Person[]).filter(({ name, group, messages }) => !group && messages >= 20 && fine(name) && !name.startsWith('an unknown ') && !KIN.test(name)).sort((a, b) => b.messages - a.messages).slice(0, 3);
  if (!top.length) return near(life, marks);
  const each = top.map((one, i) => `${calls(one.name)} (${russian ? ru.thousandsRu(one.messages) : thousands(one.messages)}${i ? '' : russian ? ` ${ru.plural(one.messages, 'сообщение', 'сообщения', 'сообщений')}` : ' messages'})`);
  const lines = oneOfEach(life, top.map(({ name }) => name), ({ day }) => !careOf(life.mine, day)).map((quote) => asLine(quote, russian));
  const say = russian ? `Больше всего переписка с такими людьми: ${ru.inWords(each)}.` : `The ${top.length === 1 ? 'person' : 'people'} I write with most ${top.length === 1 ? 'is' : 'are'} ${joined(each)}.`;
  return { kind: 'answer', say, from: lines.length ? 'chats' : 'counted', lines, rest: [], sure: true, apart: true, ...(asks ? { open: 'hard' as const } : {}) };
}

const asleep = (minutes: number, russian: boolean) => { const all = Math.round(minutes); return russian ? `${Math.floor(all / 60)} ч ${all % 60} мин` : `${Math.floor(all / 60)} h ${all % 60} min`; };
/** "Why am I so tired?": my nights of the last two weeks beside those of the year before. Null when only older nights are here: how long
 * I sleep is said as for any question about sleep. */
function tired(tools: Tools): Reply | null {
  const { life, marks, russian } = tools;
  const nights = [...(life.months?.values() ?? [])].flatMap(({ sleep }) => [...sleep]).filter(([day, minutes]) => minutes > 0 && day <= life.today);
  const [recent, year] = [addDays(life.today, -14), addDays(life.today, -380)];
  const now = nights.filter(([day]) => day > recent).map(([, minutes]) => minutes);
  const before = nights.filter(([day]) => day <= recent && day > year).map(([, minutes]) => minutes);
  if (now.length < 5 || before.length < 28) return nights.length ? null : near(life, marks);
  const [a, b] = [mean(now), mean(before)];
  const less = b - a >= 20;
  const both = russian ? `за последние две недели в среднем ${asleep(a, true)} за ночь, а за год до этого ${asleep(b, true)}` : `${asleep(a, false)} a night in the last two weeks, and ${asleep(b, false)} in the year before`;
  return { kind: 'answer', say: russian ? `${less ? 'Может быть, от недосыпа' : 'Сон почти как обычно'}: ${both}.` : `${less ? 'Maybe because I slept less' : 'Not from less sleep, going by my data'}: ${both}.`, from: 'counted', lines: [], rest: [], sure: true, open: 'hard' };
}

// ---------- afraid of forgetting ----------

/** "I'm scared I'm forgetting things", "Am I losing my memory?", "Will I get Alzheimer's?"; never "When did I forget…" or "What did I forget?". */
const FORGETS = re(`\\b(?:los(?:e|ing) my memor(?:y|ies)|my memory (?:is |gets? |has |feels )?(?:(?:getting|become|becoming|so|really|very|always) )*(?:worse|bad|terrible|awful|going|failing|fading|gone|slipping)|(?:forget|forgetting) (?:things|everything|everyone|everybody|it all|all of it|words|names|stuff|so much|a lot|my (?:own |whole )?life|who i am|who people are)|forgetful|(?:have|got|get|getting|having) (?:dementia|alzheimer'?s?|memory (?:loss|problems)))\\b`);
const FORGETS_RU = re('(?<![а-я])(?:теряю память|потеряю память|(?:все|всех|слова|имена|многое|вещи|постоянно|часто) забываю|забываю (?:все|всех|слова|имена|многое|вещи|свою жизнь)|(?:все|всех|всю жизнь) забуду|забуду (?:все|всех|свою жизнь|кто я)|(?:плохая|ужасная|хуже) память|память (?:стала )?(?:все )?(?:плохая|хуже|ухудшается|подводит|слабеет)|(?:у меня|будет|есть) (?:ли )?(?:у меня )?(?:деменция|альцгеймер))(?![а-я])');
const OF_THE_PAST = re("^(?:when|where|who|which|what|how (?:many|often)|did|have i ever|когда|где|кто|что|сколько)(?! if )(?!\\p{L})");
function forgetting(tools: Tools): Reply {
  const { life, marks, russian } = tools;
  const months = [...(life.months ?? [])].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const add = (of: (view: (typeof months)[number][1]) => number) => months.reduce((sum, [, view]) => sum + of(view), 0);
  const [messages, photos, notes] = [life.people.reduce((sum, { messages: n }) => sum + n, 0), add((view) => view.photos), add((view) => view.notes.length + view.diary.length)];
  const all = russian
    ? [messages && `${ru.thousandsRu(messages)} ${ru.plural(messages, 'сообщение', 'сообщения', 'сообщений')}`, photos && `${ru.thousandsRu(photos)} фото`, notes && `${ru.thousandsRu(notes)} ${ru.plural(notes, 'запись', 'записи', 'записей')}`]
    : [messages && count(messages, 'message'), photos && count(photos, 'photo'), notes && count(notes, 'note')];
  const kept = all.filter((one): one is string => !!one);
  const doctor = russian ? 'Если это тревожит, проверить может врач.' : 'If it worries me, a doctor can check it.';
  const first = months[0]?.[0];
  const past = !kept.length ? doctor : russian
    ? `Моя жизнь хранится здесь: ${ru.inWords(kept)}${first ? `, начиная с ${first.slice(0, 4)} года` : ''}. ${doctor}`
    : `What I've lived is kept here: ${joined(kept)}${first ? `, back to ${first.slice(0, 4)}` : ''}. ${doctor}`;
  return { ...comfort(life, marks), past };
}

/** The answer to a question asked in a dark moment, or null. */
export function aboutDark(question: string, life: LeadLife, marks: Marks): Reply | null {
  const said = plainAsked(question);
  const russian = ru.isCyrillic(question);
  const tools = toolsOf(life, marks, russian);
  if ((russian ? FORGETS_RU : FORGETS).test(said) && !OF_THE_PAST.test(said) && said.split(' ').length <= 14) return forgetting(tools);
  if (any(russian ? FRIENDS_RU : FRIENDS, said)) return friends(tools, !/^(?:.* )?(?:who|кто) /u.test(said));
  if (any(russian ? TIRED_RU : TIRED, said)) return tired(tools);
  if (any(russian ? HOPE_RU : HOPE, said)) return hope(tools);
  return any(russian ? QUIET_RU : QUIET, said) ? near(life, marks) : null;
}

// ---------- somebody the question doesn't name ----------

const HE = /(?<![\p{L}])(?:(he|him|his)|(she|her|hers))(?![\p{L}])/iu;
const HE_RU = /(?<![\p{L}])(?:(он|его|ему|ним|нем|нём|него|нему)|(она|её|ее|ей|ней|неё|нее))(?![\p{L}])/iu;
const NAMED_RU: Record<string, string> = { husband: 'мой муж', wife: 'моя жена', boyfriend: 'мой парень', girlfriend: 'моя девушка', partner: 'мой партнёр', son: 'мой сын', daughter: 'моя дочь', cousin: 'мой кузен или кузина', nephew: 'мой племянник', niece: 'моя племянница', boss: 'мой начальник', therapist: 'мой психолог', doctor: 'мой врач', teacher: 'мой учитель', 'best friend': 'мой лучший друг' };

/** A question that is all about "he" or "she": "Does he love me?", «Она скучает?». */
const ABOUT_HE = re(`${START}(?:(?:what|when|where|why|how|who|which)(?: [\\p{L}']+)? )?(?:does|did|do|is|was|will|has|had|would|could|can) (?:he|she)(?!\\p{L})`);
const ABOUT_HE_RU = re(`${START}(?:(?:что|когда|где|почему|как|куда|зачем|сколько) )?(?:он|она)(?: .+)?$`);
/** Such a question, asked with nobody named: a line that shares a word with it is about somebody else. */
export function whoIsHe(question: string): Reply | null {
  const said = plainAsked(question);
  if (said.split(' ').length > 9 || !(ru.isCyrillic(question) ? ABOUT_HE_RU : ABOUT_HE).test(said)) return null;
  const why = unnamed(question);
  return why ? { kind: 'unknown', why, rest: [], sure: true } : null;
}

/** "What do I feed the parrot when she molts", "how old was Clover when I got her", «чем кормить кота, если он болеет»: the question says who
 * that is, though it is nobody of my people. A word alone in capitals, or the first one, is no name. */
const STANDS_BEFORE = /(?<!\p{L})(?:[Tt]he|[Mm]y|[Oo]ur|[Tt]hat|[Tt]his) (?:\p{Ll}+ )?(?:man|woman|lady|guy|girl|boy|baby|cat|dog|puppy|kitten|parrot|bird|horse|cow|hamster|rabbit|nurse|vet|plumber|driver|teacher|neighbou?r|landlord|landlady)(?!\p{L})|(?<!\p{L})(?:кот|кош|собак|щен|п[её]с|попуга|хомяк|лошад|сосед|малыш)\p{L}{0,4}(?!\p{L})|\s\p{Lu}\p{Ll}{2,}/u;

/** Why a question has no answer when it's about "he", or about "my husband" and nothing here says who that is. Null for any other. `named`:
 * the question names somebody too, and then "she" is that one: "Did Mom say when she arrives?". */
export function unnamed(question: string, mine: Mine = {}, named = false): string | null {
  const russian = ru.isCyrillic(question);
  const [one] = rolesAsked(question, mine);
  if (one && (!russian || NAMED_RU[one.role])) {
    if (one.names.length > 1) return russian ? `Здесь не один человек назван так: ${NAMED_RU[one.role]}. С именем ответ может найтись.` : `I’ve called more than one person my ${one.role}. With a name there may be an answer.`;
    if (one.names.length) return null;
    return russian ? `Здесь не сказано, кто ${NAMED_RU[one.role]}. Это можно указать на странице человека.` : `I haven’t said who my ${one.role} is. I can say it on that person’s page.`;
  }
  const he = (russian ? HE_RU : HE).exec(question);
  if (!he || named || STANDS_BEFORE.test(question.slice(0, he.index).replace(/^\S+/u, ''))) return null;
  return russian ? `Здесь не видно, кто ${he[1] ? '«он»' : '«она»'}. С именем ответ может найтись.` : `Nothing here says who “${he[1] ? 'he' : 'she'}” is. With a name there may be an answer.`;
}
