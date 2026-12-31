// Planning with what is here already: "What should I do this weekend?", "Where should I go next?", "When should I take a
// vacation?", "How can 2027 be better?", "What are my goals?", "What should I give Anna?", «Куда поехать летом?». What to
// do is mine to decide, so nothing here advises. It says what I wrote down for that time, and what in my own past helps to
// choose: the places I went back to, the months I travel in, what went with my good months, what I wrote that I want, what
// someone wrote they'd like. Under it is the button to write the plan down.
//
// Nothing from a time I handle with care, nothing hard, and nobody who has died or whom I keep out of Today. Phone only.

import { noHint } from './nohint.ts';
import { onlyAFigure } from './aside.ts';
import { DONE_THEN, titled } from './telling.ts';
import { notUnasked, outOfTouch, type Entry, type Marks } from './ask.ts';
import { careOf } from './chapters.ts';
import { saidDates } from './coming.ts';
import { addDays, count, joined, MONTH_NAMES, monthsNamed, monthTitle, thousands, when } from './dates.ts';
import { planned, soonAsked, surely, yearAsked, type Soon } from './future.ts';
import { hurts } from './gentle.ts';
import { glad } from './good.ts';
import { goesWith, type Goes } from './helps.ts';
import { CHAT, OWN, phrase, type LeadLife, type Reply } from './lead.ts';
import type { Person } from './life.ts';
import { moodNumber } from './moods.ts';
import { mentions, names, shortName } from './person.ts';
import type { Trip } from './places.ts';
import { readSaid } from './said.ts';
import { casefold, squash } from './text.ts';
import { aboutDayToCome, dayAsked, timeSlept, upper } from './theday.ts';
import { HEAVY, mayMention, namesGone } from './thisday.ts';
import { addMonths } from './today.ts';
import { clearest, plainly as plainlyWell, type Clearest } from './well.ts';
import * as ru from './words.ts';

// ---------- how each is asked ----------

/** The end of a Russian word is Russian letters: any letter at all makes a pattern this long slow to build. */
const re = (pattern: string) => new RegExp(pattern.replace(/(?<=[а-я)])\\p\{L\}/gu, '[а-я]'), 'u');
export const START = "^(?:(?:so|and|but|well|ok|okay|hey|please|now|then|а|и|ну|так|пожалуйста|слушай) )*";
/** The words a time is said with, after what is asked: "for the long weekend", "on New Year's Eve", "in 2027". */
const TIME = `(?:today|tonight|tomorrow|this|next|the|coming|upcoming|my|our|on|in|for|over|during|at|after|before|of|a|long|free|days?|off|weekends?|weeks?|months?|years?|evening|morning|afternoon|night|holidays?|vacation|break|new|year's|eve|christmas|easter|halloween|thanksgiving|valentine's|birthday|spring|summer|autumn|fall|winter|${MONTH_NAMES.join('|').toLowerCase()}|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|\\d{1,4}(?:st|nd|rd|th)?)`;
const TIME_RU = `(?:сегодня|завтра|послезавтра|вечер(?:ом)?|утром|днем|ночь(?:ю)?|на|в|во|за|после|до|этой|этих|эти|этот|этом|эту|следующ\\p{L}+|ближайш\\p{L}+|предстоящ\\p{L}+|выходн\\p{L}+|недел\\p{L}+|месяц\\p{L}*|год(?:а|у)?|праздник\\p{L}*|каникул\\p{L}*|отпуск\\p{L}*|нов\\p{L}+|рождеств\\p{L}+|пасх\\p{L}+|мой|мою|моем|моего|мои|день|дня|рождения|весн\\p{L}+|лето|летом|лета|осень\\p{L}*|осени|зим\\p{L}+|${[...ru.MONTHS, ...ru.OF_MONTHS, ...ru.IN_MONTHS].join('|')}|понедельник\\p{L}*|вторник\\p{L}*|сред[ауы]|четверг\\p{L}*|пятниц\\p{L}+|суббот\\p{L}+|воскресень\\p{L}+|\\d{1,4}(?:-?го)?)`;
const THEN = `(?<time>(?: ${TIME})*)$`;
const THEN_RU = `(?<time>(?: ${TIME_RU})*)$`;
/** «На выходных чем заняться?»: in Russian the time may come first. */
const FIRST_RU = `(?<first>(?:${TIME_RU} )*)`;
const WITH = "(?: with (?!(?:my life|myself|it|this|that|him|her|them)(?!\\p{L}))(?:my |the )?[\\p{L}'-]+(?: [\\p{L}'-]+)??)?";
const WITH_RU = '(?: со? (?!(?:собой|этим|ним|ней|ними|жизнью|этой)(?!\\p{L}))(?:мо\\p{L}+ )?[\\p{L}-]+)?';
const ASKED_FOR = "(?:(?:can|could|would|will) you (?:please )?)?(?:(?:give|suggest|recommend|tell|get|find|show)(?: me| us)? |i need |i want |do you have |have you got |got |any )?(?:(?:an?|some|any|good|new|fun|other|another|more) )*";
const ASKED_FOR_RU = '(?:(?:дай|подкинь|предложи|посоветуй|придумай|подскажи|нужна|нужны|есть) (?:мне |нам )?)?(?:(?:какая-нибудь|какую-нибудь|какие-нибудь|хорош\\p{L}+|нов\\p{L}+|интересн\\p{L}+) )*';

/** What to do at a time that is near: never without the time, since "What should I do?" alone may be about anything. */
const DO = re(`${START}(?:what (?:should|shall|could|can|might) (?:i|we) do|what to do|what(?: is|'s) there to do|how (?:should|shall|could|can) (?:i|we) spend)${WITH}${THEN}`);
const DO_RU = re(`${START}${FIRST_RU}(?:что|чем|как) (?:(?:мне|нам|бы|можно|лучше|стоит|такого|интересного|я|мы) )*(?:(?:по)?делать|(?:с|по)делаем|заняться|займемся|провести|устроить)${WITH_RU}${THEN_RU}`);
const IDEA = [
  re(`${START}${ASKED_FOR}(?:ideas?|suggestions?|something (?:fun )?to do|things to do|something fun)(?: to do)?${WITH}${THEN}`),
  re(`${START}(?:(?:i'm|i am|im|feeling|getting|we're|we are) )?(?:(?:so|very|really|just|kind of|a bit) )*bored(?: (?:now|right now|again|at home|here))*${THEN}`),
  re(`${START}(?:(?:there is|there's|i have|i've got|got) )?nothing to do(?: (?:now|right now|again|at home|here))*${THEN}`),
  re(`${START}(?:(?:can|could|would|will) you (?:please )?)?(?:help (?:me|us) (?:to )?|let's |(?:i|we) (?:want|need|have) to )?(?:plan|make (?:an? |some |my |new )*plans?)(?: for)?${THEN}`),
];
const IDEA_RU = [
  re(`${START}${FIRST_RU}${ASKED_FOR_RU}(?:иде[яюи]|идей|занятие|чем(?: мне| нам)? заняться|что поделать)${THEN_RU}`),
  re(`${START}${FIRST_RU}(?:мне |нам )?(?:(?:так|очень|что-то|просто|ужасно) )*(?:скучно|нечего делать|нечем заняться)(?: (?:сейчас|дома|опять))*${THEN_RU}`),
  re(`${START}(?:помоги(?:те)? (?:мне |нам )?|давай )?(?:спланируй|спланировать|запланировать|распланировать|спланируем|составь план|составить план|сделай план)${THEN_RU}`),
];

const AWAY = '(?: (?:next|again|abroad|first|for an? (?:trip|vacation|weekend|break|holiday)|on (?:an? |my |our )?(?:trip|vacation|holiday|honeymoon)|for (?:my|our) (?:trip|vacation|holiday|honeymoon)))';
const JOURNEY = '(?:trip|vacation|holidays?|getaway|journey)';
const WHERE = [
  // "Where can I go?" with nothing after it may not be about a trip at all
  re(`${START}(?:(?:where|what (?:place|country|city|town)s?|which (?:place|country|city|town)s?) (?:should|shall|might) (?:i|we) (?:go|travel|fly|drive|visit|explore)(?: to)?|where to (?:go|travel|fly))${AWAY}*${WITH}${AWAY}*${THEN}`),
  re(`${START}(?:where|what (?:place|country|city|town)s?|which (?:place|country|city|town)s?) (?:can|could) (?:i|we) (?:go|travel|fly|drive|visit|explore)(?: to)?(?=.)${AWAY}*${WITH}${AWAY}*${THEN}`),
  re(`${START}(?:(?:can|could|would|will) you (?:please )?)?(?:plan|help(?: me| us)?(?: to)? plan|let's plan)(?: (?:me|us|my|our|an?|the|next|another|new))* ${JOURNEY}${WITH}${THEN}`),
  re(`${START}${ASKED_FOR}(?:(?:${JOURNEY}|travel) (?:ideas?|suggestions?)|(?:ideas?|suggestions?|places?|somewhere)(?: (?:for|to|where))(?: (?:an?|my|our|the|next|go|travel|visit))*(?: ${JOURNEY})?)(?<=${JOURNEY}|go|travel|visit|ideas?|suggestions?)${WITH}${THEN}`),
];
const GO_RU = '(?:поехать|съездить|слетать|отправиться|полететь|податься|поедем|съездим|махнуть|рвануть|уехать)';
const WHERE_RU = [
  re(`${START}${FIRST_RU}куда (?:(?:мне|нам|бы|лучше|еще|можно|стоит|дальше|потом) )*${GO_RU}(?: (?:в следующий раз|еще|отдыхать|отдохнуть|путешествовать|в путешествие|в поездку|в отпуск))*${WITH_RU}${THEN_RU}`),
  re(`${START}${FIRST_RU}(?:дай|подкинь|предложи|посоветуй|придумай|подскажи|спланируй|помоги спланировать|давай спланируем) (?:(?:мне|нам|мою|нашу|новую|следующую|мой|идею|идеи|место|места|куда|для|на) )*(?:поездк\\p{L}+|путешестви\\p{L}+|отпуск\\p{L}*|${GO_RU})${THEN_RU}`),
];
const VACATION = `(?:(?:an?|my|our|some|the|next|another) )*(?:${JOURNEY}|break|time off|days? off)`;
const WHEN = [
  re(`${START}when (?:(?:should|could|can|shall|do|would) (?:i|we) (?:(?:usually|normally|mostly|often|typically|best) )?|(?:is|would be) (?:it |the |a )?(?:best|good|better|right)(?: time)?(?: for (?:me|us))? to )(?:(?:go on|go for|take|plan|book|have|get) ${VACATION}|travel|go (?:away|somewhere|traveling|travelling))${THEN}`),
  re(`${START}(?:when|what)(?: is|'s) (?:the |a )?(?:best|good|right) (?:time|month|season)(?: of (?:the )?year)?(?: for (?:me|us))? (?:to (?:travel|go away|(?:go on|take|plan|book) ${VACATION})|for ${VACATION})${THEN}`),
];
const WHEN_RU = [re(`${START}когда (?:(?:мне|нам|лучше|бы|стоит|обычно|я|мы) )*(?:поехать|взять|брать|пойти|уйти|уехать|съездить|запланировать|планировать|путешествовать|езжу|ездим|путешествую|отдохнуть)(?: (?:в|на|мне|себе))*(?: (?:отпуск\\p{L}*|поездк\\p{L}+|путешестви\\p{L}+|куда-нибудь|отдых|отдыхать))+${THEN_RU}`)];

const GOOD = '(?:better|happier|happy|good|great|well|best|nicer|calmer|healthier|easier|less (?:sad|stressed|tired|anxious|lonely|hard))';
const MINE = '(?:(?:an?|my|the|this|next|it|that|much|even|more|bit|new|coming|feel|be|myself|life|days?|weeks?|months?|years?|mood|20\\d\\d) )*';
const BETTER = [
  re(`${START}how (?:(?:can|could|do|should|might|would) (?:i|we)|to) (?:be|feel|get|become|stay|live|have|make|spend) ${MINE}${GOOD}(?: (?:life|days?|weeks?|months?|years?|mood|20\\d\\d))?${THEN}`),
  re(`${START}how (?:(?:can|could|do|should) (?:i|we)|to) improve (?:(?:my|the|this|next) )*(?:life|mood|days?|weeks?|months?|years?|20\\d\\d)${THEN}`),
  re(`${START}how (?:can|could) (?:(?:my|next|this|the|new) )*(?:life|years?|months?|weeks?|20\\d\\d) (?:be|get|become|go) ${MINE}${GOOD}${THEN}`),
  re(`${START}what (?:should|could|can|would|might) (?:i|we) (?:do )?(?:to (?:be|feel|get) ${GOOD}|change|differently|improve|more(?: of| often)?|less(?: of| often)?|stop(?: doing)?|start(?: doing)?|keep(?: doing)?)(?: (?:about|in) my life)?${THEN}`),
  re(`${START}what (?:(?:usually|always|really|normally|else) )*(?:makes|made|helps|helped|keeps|kept) (?:me|us)(?: to)?(?: (?:feel|be|get|stay))?(?: (?:happy|happier|better|well|good|calm|sane|okay|ok))?$`),
  re(`${START}what (?:(?:usually|always|really) )*helps(?: me)? (?:when|if|on)(?: (?:i'm|i am|i feel|i get|an?|my))? (?:sad|down|low|tired|stressed|anxious|unhappy|upset|lonely|angry|bad|hard|blue)(?: days?)?$`),
  re(`${START}what do (?:my )?(?:good|best|happy|happiest) (?:days|months|years|weeks) have in common$`),
  re(`${START}what makes (?:my |a |the )?(?:days?|weeks?|months?|years?|life) ${GOOD}(?: for me)?$`),
  re(`${START}what(?: is|'s| was) (?:good|best) for me${THEN}`),
];
const SAD_RU = '(?: (?:когда|если)(?: мне)? (?:грустно|плохо|тяжело|одиноко|тревожно|тоскливо|трудно))?';
const BETTER_RU = [
  re(`${START}как (?:(?:мне|нам|я|бы|можно|лучше) )*(?:стать|быть|чувствовать себя|почувствовать себя|жить|прожить|провести|сделать)(?: (?:мою|мой|свою|свой|этот|следующий|новый|год|жизнь|20\\d\\d|день|месяц|неделю|еще|немного|более|чуть|чтобы|было|был))* (?:счастлив\\p{L}*|лучше|хорошо|спокойнее|здоровее|легче)(?: (?:жизнь|год|20\\d\\d|месяц|неделю))?${THEN_RU}`),
  re(`${START}как (?:(?:мне|нам|можно) )*(?:улучшить|наладить) (?:(?:мою|мой|мое|свою|свой|свое) )?(?:жизнь|настроение|год|20\\d\\d)${THEN_RU}`),
  re(`${START}(?:что|от чего|после чего|когда) (?:(?:мне|меня|обычно|всегда|еще) )*(?:помогает|помогло|помогало|радует|радовало|делает (?:меня )?счастлив\\p{L}+|лучше|хорошо|(?:становится|стало) (?:лучше|легче))(?: мне)?${SAD_RU}$`),
  re(`${START}что (?:(?:мне|нам|бы|стоит|лучше|нужно|надо) )*(?:изменить|поменять|менять|улучшить|делать (?:иначе|по-другому|чаще|реже|больше|меньше)|перестать делать|начать делать)(?: в (?:моей |своей )?жизни)?${THEN_RU}`),
];

const SOUNDLY = '(?:better|more|longer|well|earlier|faster|best|deeper|at night|every night|again)';
const HOW_I = "how (?:(?:can|could|do|should|might) (?:i|we)|to)";
const GOES: [Goes, RegExp[], RegExp[]][] = [
  ['sleep', [
    re(`${START}what (?:(?:usually|always|really|else) )*(?:helps|helped|makes|made|lets) me (?:to )?(?:(?:fall )?asleep|sleep|rest)(?: ${SOUNDLY})*$`),
    re(`${START}${HOW_I} (?:sleep|fall asleep)(?: ${SOUNDLY})*$`),
    re(`${START}${HOW_I} (?:get|have) (?:better|more|enough|good) sleep(?: ${SOUNDLY})*$`),
    re(`${START}${HOW_I} (?:improve|fix) my sleep$`),
    re(`${START}what (?:affects|influences|changes|improves|ruins|helps|is good for|is bad for) my sleep$`),
  ], [
    re(`${START}как (?:(?:мне|можно|лучше|больше|крепче|дольше|быстрее|раньше|хорошо) )*(?:спать|высыпаться|выспаться|засыпать|заснуть|уснуть)(?: (?:лучше|больше|крепче|дольше|быстрее|раньше|ночью))*$`),
    re(`${START}что (?:(?:мне|обычно|лучше|всегда) )*помогает(?: (?:мне|лучше|хорошо|быстрее|крепче))* (?:спать|высыпаться|засыпать|заснуть|уснуть)(?: (?:лучше|ночью|быстрее))?$`),
    re(`${START}как (?:(?:мне|можно) )*(?:улучшить|наладить) (?:(?:мой|свой) )?сон$`),
    re(`${START}(?:от чего зависит|что влияет на|что улучшает|что портит) (?:(?:мой|свой) )?сон$`),
  ]],
  ['steps', [
    re(`${START}${HOW_I} (?:walk (?:more|a lot)|move more|be more active|get more (?:steps|exercise)|take more steps|get (?:more )?active)(?: (?:every|a|each) day)?$`),
    re(`${START}what (?:(?:usually|always|really) )*(?:helps|helped|makes|made|gets) me (?:to )?(?:walk|move)(?: (?:more|a lot))?$`),
    re(`${START}when do i (?:usually )?(?:walk|move) more$`),
  ], [
    re(`${START}как (?:(?:мне|можно|больше|чаще) )*(?:ходить|гулять|двигаться)(?: (?:больше|чаще))?$`),
    re(`${START}что (?:(?:мне|обычно) )*помогает(?: (?:мне|больше))* (?:ходить|гулять|двигаться)(?: больше)?$`),
  ]],
];

const GOAL = "(?:goals?|resolutions?|aims?|dreams?|ambitions?|wishes|wish ?list|bucket list|intentions?|priorities|objectives?)";
const WHICH = "(?:(?:new year's|new years|new year|main|biggest|current|personal|big|life|old|next|latest) )*";
const GOALS = [
  re(`${START}(?:what (?:are|were|was|is|have been)|what're|what's|(?:show|list|tell|remind)(?: me)?(?: of| about)?|do i have|did i have|have i got)? ?(?:(?:my|any|some) )?${WHICH}${GOAL}(?: (?:in|for) (?:my )?life)?${THEN}`),
  re(`${START}what (?:do|did|would) i (?:(?:really|actually|even|still|most|always|truly) )*(?:want|hope|dream|wish)(?: (?:to (?:do|achieve|become|be|change|learn|try|see|accomplish|get done|have)|for|from|of|out of|most))*(?: (?:my )?(?:life|future|myself))?${THEN}`),
  re(`${START}what (?:did|do) i plan(?: to do)?${THEN}`),
  re(`${START}(?:what's|what is) on my (?:bucket list|wish ?list|list of (?:goals|dreams|wishes))$`),
  re(`${START}did i (?:keep|reach|achieve|meet|stick to|hit|do) (?:my|what i) ${WHICH}(?:${GOAL}|planned|wanted)(?: to(?: do)?)?${THEN}`),
];
const GOALS_RU = [
  re(`${START}(?:(?:какие|какая|каковы|покажи|напомни)(?: мне)? )?(?:(?:у меня|мои|моя|были|есть|главные|новогодние|большие) )*(?:цел[иь]|мечт[аы]|желания|обещания(?: себе)?|планы на жизнь)${THEN_RU}`),
  re(`${START}(?:чего|что) я (?:(?:на самом деле|правда|действительно|больше всего|вообще) )*(?:хочу|хотел[аи]?|планировал[аи]?|собирал(?:ась|ся|ись)|задумал[аи]?)(?: (?:от жизни|от|сделать|успеть|изменить|попробовать|выучить|достичь|добиться))*${THEN_RU}`),
  re(`${START}о чем я (?:мечтаю|мечтал[аи]?)${THEN_RU}`),
];

const WHO = "(?:my )?[\\p{L}][\\p{L}'-]*(?: [\\p{L}][\\p{L}'-]*)?";
const FOR_WHAT = '(?: (?:for|on|as|this) .+)?$';
const PRESENT = [
  re(`${START}what (?:(?:should|could|can|do|would|shall) (?:i|we) |to )(?:give|get|buy|gift) (?:to |for )?${WHO}${FOR_WHAT}`),
  re(`${START}${ASKED_FOR}(?:(?:birthday|christmas|new year|anniversary|wedding|holiday) )?(?:gift|present)s?(?: ideas?| suggestions?)? for ${WHO}${FOR_WHAT}`),
  re(`${START}${ASKED_FOR}ideas? for (?:an? |the )?(?:(?:birthday|christmas) )?(?:gift|present)s? for ${WHO}${FOR_WHAT}`),
];
const LIKES = re(`${START}what (?:does|would|did) (?!i |we )${WHO} (?:(?:really|actually|still|most) )?(?:want|like|love|enjoy|wish for)(?: for .+| as a .+| to get| most)?$`);
const PRESENT_RU = [
  re(`${START}что (?:(?:мне|нам|бы|можно|лучше|стоит|такого) )*(?:подарить|подарим|дарить|купить в подарок) ${WHO}(?: (?:на|к) .+)?$`),
  re(`${START}(?:(?:какой|идея|идеи|идею|дай|придумай|посоветуй|подскажи|нужен) )*подар(?:ок|ка|ки|ков) (?:для )?${WHO}(?: (?:на|к) .+)?$`),
];
const LIKES_RU = re(`${START}(?:что|чего) (?:(?:сейчас|больше всего|обычно) )*(?:хочет|хочется|любит|нравится) ${WHO}(?: (?:на|к) .+)?$`);

const WHOM = re(`${START}who(?:m)? (?:should|could|can|shall|might) (?:i|we) (?:see|meet(?: up)?(?: with)?|invite|visit|catch up with|hang out with|spend (?:more |some )?time with|reconnect with|get back in touch with|check in (?:on|with)|(?:have|get|grab|drink) (?:a |some )?(?:coffee|tea|lunch|dinner|brunch|breakfast|drinks?|beer|wine) with|go (?:out|for a walk|to the (?:movies|cinema|theater)) with)(?: to (?:my|our|the|a) [\\p{L}'-]+(?: [\\p{L}'-]+)?)?${THEN}`);
const WHOM_RU = re(`${START}${FIRST_RU}(?:кого|с кем|к кому) (?:(?:мне|нам|бы|стоит|лучше|можно) )*(?:увидеть|увидеться|встретиться|пригласить|позвать|навестить|повидать|повидаться|съездить|сходить в (?:гости|кино|театр|кафе)|погулять|пообедать|поужинать|(?:выпить|попить) (?:кофе|чаю?|вина|пива)|провести (?:больше )?(?:время|времени))${THEN_RU}`);

const NEXT_ONE = re(`${START}(?:(?:what|which)(?: (?:books?|shows?|series|movies?|films?))? (?:should|shall|could|can) (?:i|we) (?<verb>read|watch)|what to (?<to>read|watch)|(?:recommend|suggest)(?: me)? (?:an? |some )?(?:good )?(?<noun>books?|shows?|series|movies?|films?))(?: next| now| again| tonight| today| tomorrow| this weekend| on (?:my |a )?(?:vacation|trip|weekend|flight))*$`);
const NEXT_ONE_RU = re(`${START}(?:что (?:(?:мне|нам|бы|такого|еще|дальше|можно) )*(?<verb>почитать|прочитать|посмотреть)|(?:посоветуй|предложи|подскажи)(?: мне)? (?:(?:хорош\\p{L}+|интересн\\p{L}+|какую-нибудь|какой-нибудь) )*(?<noun>книг\\p{L}|сериал\\p{L}*|фильм\\p{L}*))(?: (?:дальше|сегодня|вечером|на выходных|в отпуске|еще))*$`);

/** A question as the patterns read it: small letters, one kind of apostrophe, no other marks. */
export const plainAsked = (question: string) => squash(casefold(question).replace(/[’‘`]/g, "'").replace(/[?!.,"“”«»;:…()]/g, ' ').replace(/ё/g, 'е')).trim();
const first = (patterns: RegExp[], said: string): RegExpExecArray | null => {
  for (const pattern of patterns) {
    const found = pattern.exec(said);
    if (found) return found;
  }
  return null;
};
const timeOf = (found: RegExpExecArray | null) => squash(`${found?.groups?.first ?? ''} ${found?.groups?.time ?? ''}`).trim();

// ---------- what there is to choose from ----------

const LONG = 160; // letters: a longer line is told by the sentence that says it
type Tools = { life: LeadLife; marks: Marks; russian: boolean };

/** My own lines that say something, the latest first: nothing hard, nothing from a time in care, nobody I keep out. */
function linesOf({ life }: Tools, says: (entry: Entry) => boolean): Entry[] {
  return life.found
    .filter((entry) => OWN.has(entry.kind) && entry.day.length === 10 && entry.day <= life.today && says(entry))
    .filter(({ day, text }) => !hurts(text) && !HEAVY.test(text) && !careOf(life.mine, day) && mayMention(life.mine, text) && !namesGone(life.mine, text))
    .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
}

/** A long line by the sentence in it that says so. */
function byIts(says: RegExp, entry: Entry): Entry {
  if (entry.text.length <= LONG) return entry;
  const one = entry.text.split(/(?<=[.!?…])\s+|\n+/u).find((sentence) => says.test(sentence));
  return one ? { ...entry, text: one.trim() } : entry;
}

export const tripsOf = ({ life }: Pick<Tools, 'life'>): Trip[] => [...(life.months?.values() ?? [])].flatMap(({ trips }) => trips)
  .filter((trip) => trip.places.length && trip.start <= life.today && !careOf(life.mine, trip.start) && !careOf(life.mine, trip.end)).sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));

/** "Lisbon (2021 and 2022)", "Moscow (12 times)". */
export function byYear(place: string, trips: Trip[], russian: boolean): string {
  const years = [...new Set(trips.map(({ start }) => start.slice(0, 4)))];
  const called = russian ? ru.placeRu(place) : place;
  if (years.length > 3) return `${called} (${russian ? `${trips.length} ${ru.plural(trips.length, 'раз', 'раза', 'раз')}` : count(trips.length, 'time')})`;
  return `${called} (${russian ? ru.inWords(years) : joined(years)})`;
}

const weekend = (day: string) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
const monthOf = (day: string) => Number(day.slice(5, 7));
/** Whether two months are next to each other in a year, or the same one. */
const near = (a: number, b: number) => [0, 1, 11].includes(Math.abs(a - b));

/** A line of mine from a good day: one I marked as good, or glad words. A day like the ones asked about comes first (a weekend
 * for a weekend, then this time of the year), and another one each time I ask. */
function goodDay(tools: Tools, ends: boolean, month: number): Entry | null {
  const { life } = tools;
  const good = new Set([...(life.months?.values() ?? [])].flatMap(({ moods }) => moods).filter(([, mood]) => (moodNumber(mood) ?? 0) >= 4).map(([day]) => day));
  const latest = addDays(life.today, -30);
  const all = linesOf(tools, ({ day, text }) => day < latest && !/^\W*(?:happy (?:new|birthday|holidays|monday|friday|weekend)|good (?:morning|night)|с (?:новым|днем|днём|праздник)|добр\p{L}+ (?:утро|день|вечер))|\?\s*$/iu.test(text) && !onlyAFigure(text) && !/^(?:Done from my list|On my list|A worry of mine|A wish of mine|A story I tell|My note for a hard day): /u.test(text) && (glad(text) || good.has(day)));
  // "my best friend is coffee today" from a good day is no idea for one: a line about a place, somebody or something done comes first
  const far = ({ day, text }: Entry) => (DONE_THEN.test(text) ? 0 : 4) + (ends && !weekend(day) ? 2 : 0) + (near(monthOf(day), month) ? 0 : 1);
  const heard = life.told?.lines;
  const key = ({ day, text }: Entry) => `idea ${day} ${text.length}`;
  const some = all.filter((entry) => !heard?.has(key(entry)));
  const from = some.length ? some : all;
  if (!some.length && heard) for (const entry of all) heard.delete(key(entry));
  const best = Math.min(...from.map(far));
  const pick = from.find((entry) => far(entry) === best) ?? null;
  if (pick) heard?.add(key(pick));
  return pick;
}

const quoted = (text: string, russian: boolean) => (russian ? `«${text.trim().replace(/[.]+$/u, '')}»` : `“${text.trim()}”`);
const short = (text: string) => (text.length <= LONG ? text : (/^.{40,}?[.!?…](?=\s)/su.exec(text)?.[0] ?? `${text.slice(0, LONG).replace(/\s+\S*$/u, '')}…`));

// ---------- the answers ----------

const answered = (say: string, from: Extract<Reply, { kind: 'answer' }>['from'], more: Partial<Extract<Reply, { kind: 'answer' }>> = {}): Reply => ({ kind: 'answer', say: say.trim(), from, lines: [], rest: [], sure: true, apart: true, ...more });
const said_ = (parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/** "What should I do this weekend?", "I'm bored", «Чем заняться на выходных?»: what is written down for then, or how that day
 * usually goes, or else a good day of mine to take the idea from. */
function whatToDo(said: string, tools: Tools): Reply | null {
  const { life, marks, russian } = tools;
  const asks = (russian ? DO_RU : DO).exec(said);
  const found = asks ?? first(russian ? IDEA_RU : IDEA, said);
  if (!found) return null;
  const time = timeOf(found) || (asks ? '' : russian ? 'сегодня' : 'today');
  if (!time) return null;
  const told = aboutDayToCome(russian ? `Что я буду делать ${time}?` : `What will I do ${time}?`, life, marks, () => null, true);
  if (told?.kind === 'answer') return told; // what I wrote down for that day, or how it usually goes
  const day = told?.kind === 'unknown' ? told.plan : undefined; // "on Friday": a day with nothing on it yet
  const soon = soonAsked(russian ? `что буду делать ${time}` : `what will i do ${time}`, life.today) ?? (day ? { from: day, until: day, en: when(day), ru: ru.date(when(day)), month: null } : null);
  if (!soon) return told ?? wholeYear(said, time, tools);
  const lines = planned(life, null, soon);
  if (lines.length) return answered(russian ? `Вот что записано на ${soon.ru}.` : `This is what I wrote down for ${soon.en}.`, 'mine', { lines });
  const none = russian ? `На ${soon.ru} пока ничего не записано.` : `Nothing is written down for ${soon.en} yet.`;
  const sure = saidDates(life.coming?.(soon.from, soon.until) ?? [], russian, { most: 2, more: false });
  const idea = soon.month ? thisTimeBefore(soon, tools) : fromAGoodDay(soon, tools);
  if (!idea) return { kind: 'unknown', why: said_([none, sure]), rest: [], sure: true, plan: soon.from };
  return answered(said_([none, sure, idea]), 'mine', { plan: soon.from });
}

/** "What should I do in 2027?", "Plan my year": what is written down for it, or else what I want, or what went with my good months. */
function wholeYear(said: string, time: string, tools: Tools): Reply | null {
  const { life, russian } = tools;
  const now = Number(life.today.slice(0, 4));
  // "my year" in November and December is the one that comes, as on its own page
  const year = (/\bthis year\b|эт\p{L}+ год/u.test(time) ? null : yearAsked(time, life.today)) ?? (/(?<!\p{L})(?:year|год)(?!\p{L})/u.test(time) && !/(?:this|last)|эт\p{L}+|прошл/u.test(time) ? (monthOf(life.today) >= 11 ? now + 1 : now) : null);
  if (year === null || year < now) return null;
  const plan = year > now ? `${year}-01-01` : addDays(life.today, 1);
  const lines = planned(life, year);
  if (lines.length) return answered(russian ? `Вот что записано на ${year} год.` : `This is what I wrote down for ${year}.`, 'mine', { lines, plan });
  const told = goals(said, tools, String(year)) ?? better(said, tools, true);
  return told?.kind === 'answer' ? { ...told, say: `${russian ? `На ${year} год пока ничего не записано.` : `Nothing is written down for ${year} yet.`} ${told.say}`, plan } : null;
}

/** "A good weekend day from before, Oct 13, 2019: “Krakow in the fall is unreal.”", or a short trip around a weekend. */
function fromAGoodDay(soon: Soon, tools: Tools): string | null {
  const { life, russian } = tools;
  const ends = soon.from === soon.until ? weekend(soon.from) : /weekend/u.test(soon.en);
  const good = goodDay(tools, ends, monthOf(soon.from));
  if (good) {
    const day = russian ? ru.date(when(good.day)) : when(good.day);
    const alike = ends && weekend(good.day);
    return russian ? `${alike ? 'Из хороших выходных' : 'Из хорошего дня'}, ${day}, мои слова: ${quoted(short(titled(good).text), true)}.`
      : `A good ${alike ? 'weekend day' : 'day'} from before, ${day}: ${quoted(short(titled(good).text), false)}`;
  }
  const trip = ends ? tripsOf(tools).filter((one) => one.days <= 4 && one.start < addDays(life.today, -30)).at(-1) : null;
  if (!trip) return null;
  const at = `${russian ? ru.placeRu(trip.places[0]) : trip.places[0]}`;
  return russian ? `Короткая поездка раньше: ${at}, ${ru.monthLabel(Number(trip.start.slice(0, 4)) * 12 + monthOf(trip.start) - 1)}.` : `A short trip from before: ${at}, ${count(trip.days, 'day')} in ${monthTitle(trip.start.slice(0, 7))}.`;
}

/** For a month or a season: where I went then in other years, or a good line of mine from that time of the year. */
function thisTimeBefore(soon: Soon, tools: Tools): string | null {
  const { russian } = tools;
  const months = new Set<number>();
  for (let day = soon.from; day <= soon.until; day = addMonths(`${day.slice(0, 7)}-01`, 1)) months.add(monthOf(day));
  const season = /^(?:the )?(spring|summer|fall|winter)/u.exec(soon.en)?.[1];
  const trips = tripsOf(tools).filter((trip) => months.has(monthOf(trip.start)) && trip.start < soon.from).slice(-3);
  if (trips.length) {
    const to = trips.reverse().map((trip) => (russian ? `${ru.inWords(trip.places.slice(0, 2).map(ru.placeRu))} (${trip.start.slice(0, 4)})` : `${joined(trip.places.slice(0, 2))} (${trip.start.slice(0, 4)})`));
    if (russian) return `Поездки в это время в другие годы: ${to.join('; ')}.`;
    return `${season ? `In other ${season === 'fall' ? 'falls' : `${season}s`}` : soon.part ? 'In these months of other years' : `In other ${monthsNamed(MONTH_NAMES[monthOf(soon.from) - 1])}`} I went to ${joined(to)}.`;
  }
  const good = goodDay(tools, false, monthOf(soon.from));
  if (!good || !months.has(monthOf(good.day))) return null;
  return russian ? `Из хорошего дня, ${ru.date(when(good.day))}, мои слова: ${quoted(short(titled(good).text), true)}.` : `A good day from before, ${when(good.day)}: ${quoted(short(titled(good).text), false)}`;
}

/** Words of a place I want to be in again. */
const LONGED = /(?<!\p{L})(?:want(?:ed)? to (?:stay|come back|go back|return|live here|see it again)|have my heart|(?:come|coming|go|be|will be) back|until next time|next time|some ?day|one day|dream(?:ing|ed)? of|хочу (?:вернуться|остаться|обратно|сюда)|вернусь|верн[её]мся|мечтаю|мечта (?!л))(?!\p{L})/iu;

/** "Where should I go next?", «Куда поехать летом?»: the places I went back to, the ones I saw once, and what I wrote about wanting
 * to be there. */
function whereTo(said: string, tools: Tools): Reply | null {
  const { life, russian } = tools;
  const found = first(russian ? WHERE_RU : WHERE, said);
  if (!found) return null;
  const time = timeOf(found);
  const soon = time ? soonAsked(russian ? `что буду делать ${time}` : `what will i do ${time}`, life.today) : null;
  const year = yearAsked(time, life.today);
  const plan = soon?.from ?? (year && String(year) > life.today.slice(0, 4) ? `${year}-01-01` : addDays(life.today, 1));
  const lines = soon || year ? planned(life, year, soon).filter((e) => surely(e, life.today) && /(?<!\p{L})(?:trip|flight|train|fly|travel|vacation|hotel|visit|поездк|рейс|поезд|отпуск|билет|лечу|едем|еду)/iu.test(e.text)) : [];
  if (lines.length) return answered(russian ? 'Вот что уже записано.' : 'This is what I wrote down already.', 'mine', { lines });
  const trips = tripsOf(tools);
  if (!trips.length) return { kind: 'unknown', why: russian ? 'Поездок здесь пока нет, так что выбрать мне нечем помочь.' : 'There are no trips here yet, so nothing in my past helps me choose.', rest: [], sure: true, more: true, plan };
  const by = new Map<string, Trip[]>();
  for (const trip of trips) for (const place of new Set(trip.places)) by.set(place, [...(by.get(place) ?? []), trip]);
  const again = [...by].filter(([, all]) => all.length > 1).sort((a, b) => b[1].length - a[1].length || (a[1].at(-1)!.start < b[1].at(-1)!.start ? 1 : -1)).slice(0, 3);
  const once = trips.filter((trip) => trip.places.every((place) => by.get(place)!.length === 1)).slice(-3).reverse();
  const said_again = again.map(([place, all]) => byYear(place, all, russian));
  const said_once = once.map((trip) => byYear(trip.places[0], [trip], russian));
  const words = linesOf(tools, ({ text, day }) => LONGED.test(text) && (trips.some((trip) => day >= trip.start && day <= addDays(trip.end, 7)) || trips.some((trip) => trip.places.some((place) => names(text, place)))))[0];
  const then = soon?.month ? thisTimeBefore(soon, tools) : null;
  // for a month or a season its own trips are the answer
  if (then) said_again.length = said_once.length = 0;
  const say = russian
    ? said_([then, said_again.length > 0 && `Не один раз: ${ru.inWords(said_again)}.`, said_once.length > 0 && `Пока только раз: ${ru.inWords(said_once)}.`, words && `${phrase(byIts(LONGED, words), true)}.`])
    : said_([then, said_again.length > 0 && `I went back to ${joined(said_again)}.`, said_once.length > 0 && `Only once so far: ${joined(said_once)}.`, words && phrase(byIts(LONGED, words))]);
  return answered(say, 'trips', { plan });
}

/** "When should I take a vacation?", "When do I usually travel?": the months my trips began in, and the last one. */
function whenTo(said: string, tools: Tools): Reply | null {
  const { life, russian } = tools;
  if (!first(russian ? WHEN_RU : WHEN, said)) return null;
  const trips = tripsOf(tools);
  if (!trips.length) return null;
  const by = new Map<number, number>();
  for (const { start } of trips) by.set(monthOf(start), (by.get(monthOf(start)) ?? 0) + 1);
  const most = [...by].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const last = trips[trips.length - 1];
  const n = trips.length;
  const top = most.filter(([, k]) => k > 1).slice(0, 3);
  const others = most.filter(([month]) => !top.some(([one]) => one === month)).map(([month]) => month).sort((a, b) => a - b);
  const lastOne = russian ? `Последняя: ${ru.placeRu(last.places[0])}, ${ru.monthLabel(Number(last.start.slice(0, 4)) * 12 + monthOf(last.start) - 1)}.` : `The last one was to ${last.places[0]}, in ${monthTitle(last.start.slice(0, 7))}.`;
  let say: string;
  if (russian) {
    const name = (month: number) => ru.IN_MONTHS[month - 1];
    say = !top.length ? `Мои поездки начинались ${ru.inWords(others.map((month) => `в ${name(month)}`))}.`
      : `Чаще всего мои поездки начинались ${ru.inWords(top.map(([month, k], i) => `в ${name(month)} (${k}${i ? '' : ` из ${n}`})`))}.${top.length < 3 && others.length ? ` Другие: ${ru.inWords(others.map((month) => ru.MONTHS[month - 1]))}.` : ''}`;
  } else {
    const name = (month: number) => MONTH_NAMES[month - 1];
    say = !top.length ? `My ${n === 1 ? 'one trip' : `${n} trips`} began in ${joined(others.map(name))}.`
      : `I set out most often in ${joined(top.map(([month, k], i) => `${name(month)} (${i ? k : `${k} of my ${n} trips`})`))}.${top.length < 3 && others.length ? ` The others began in ${joined(others.map(name))}.` : ''}`;
  }
  return answered(`${say} ${lastOne}`, 'trips', { plan: addDays(life.today, 1) });
}

/** What I wrote that did me good. */
const HELPED = /(?<!\p{L})(?:(?:felt|feel|feeling|feels) (?:so |much |a (?:bit|lot|little) )?(?:better|calmer|lighter|alive|good again|at peace)|(?:that|it|this|which|really|always) help(?:s|ed)|helps me|helped me|cheered me up|calm(?:s|ed) me|made my (?:day|week|month|year)|made me (?:so |really )?(?:happy|smile|laugh)|makes me (?:so |really )?(?:happy|smile|laugh)|(?:стало|становится) (?:(?:намного|гораздо|сильно|чуть|мне) )?(?:лучше|легче|спокойн\p{L}+|хорошо)|полегчало|отпустило|помогл[аои]|помогает|успокаива\p{L}+|успокоил\p{L}*|подн(?:ял|има)\p{L}* настроение|отвлекл\p{L}+|радует|порадовал\p{L}*)(?!\p{L})/iu;
/** Asked for a low moment: the page for a hard day helps more then than months side by side. */
const LOW = /(?:when|if|on) .*(?:sad|down|low|tired|stressed|anxious|unhappy|upset|lonely|angry|bad|hard|blue)(?: days?)?$|(?:когда|если) .*(?:грустно|плохо|тяжело|одиноко|тревожно|тоскливо|трудно)$/u;
const LABELS_RU: [RegExp, (rest: string) => string][] = [
  [/^Months with a trip$/u, () => 'месяцы с поездкой'],
  [/^Months without (?:one|a trip)$/u, () => 'месяцы без поездок'],
  [/^Months I slept more$/u, () => 'месяцы, когда сна было больше'],
  [/^Months I slept less$/u, () => 'месяцы, когда сна было меньше'],
  [/^Months I walked more$/u, () => 'месяцы, когда шагов было больше'],
  [/^Months I walked less$/u, () => 'месяцы, когда шагов было меньше'],
  [/^Months I wrote most with (.+)$/u, (who) => `месяцы, когда больше всего сообщений (${ru.personRu(who)})`],
  [/^Months at (.+)$/u, (where) => `месяцы на работе (${where})`],
  [/^Months in (.+)$/u, (where) => `месяцы, когда мой дом ${ru.placeRu(where)}`],
];
function labelRu(label: string): string {
  for (const [pattern, words] of LABELS_RU) {
    const found = pattern.exec(upper(label));
    if (found) return words(found[1] ?? '');
  }
  return 'остальные месяцы';
}
const clearRu = (one: Clearest) =>
  `${upper(labelRu(one.label))}, чаще оказывались среди ${one.kind === 'good' ? 'самых хороших' : 'самых трудных'}: ${one.count} из ${one.months}. Для сравнения, ${one.against === 'my other months' ? 'остальные месяцы' : labelRu(one.against)}: ${one.others} из ${one.of}.`;

/** "What helps me sleep?", "How can I walk more?": how much it is on average, and which days had clearly more of it. */
function goes(said: string, { life, russian }: Tools): Reply | null {
  const kind = GOES.find(([, english, inRussian]) => (russian ? inRussian : english).some((one) => one.test(said)))?.[0];
  const found = kind && goesWith(kind, life, russian);
  if (!kind || !found) return null;
  const average = kind === 'sleep' ? (russian ? `В среднем мой сон длится ${timeSlept(found.average, true)}.` : `I slept ${timeSlept(found.average, false)} a night on average.`)
    : russian ? `В среднем у меня ${ru.thousandsRu(found.average)} ${ru.plural(found.average, 'шаг', 'шага', 'шагов')} в день.` : `I walked ${thousands(found.average)} steps a day on average.`;
  return answered(`${average} ${found.clear.length ? found.clear.join(' ') : found.none}`, 'counted');
}

/** "How can 2027 be better?", "What helps me when I'm sad?", «Что мне помогает?»: what my good days had beside them, or else my good or my hard
 * months, counted, and what I wrote that did me good. Null when neither is here: the search may still know. `asked`: it was, in other words. */
function better(said: string, tools: Tools, asked = false): Reply | null {
  const { life, russian } = tools;
  if (!asked && !first(russian ? BETTER_RU : BETTER, said)) return null;
  const found = life.well?.() ?? null;
  const days = found && goesWith('mood', life, russian);
  // "what makes me happy" isn't told by what my hard months had
  const only = /(?<!\p{L})(?:mak(?:es?|ing)|made) me (?:\p{L}+ )?(?:happy|happier|smile|feel (?:good|better|great))(?!\p{L})|(?<!\p{L})радует(?!\p{L})|делает меня (?:\p{L}+ )?счастлив/u.test(said) ? 'good' as const : undefined;
  const clear = found && clearest(found.sides, only);
  const counted = days?.clear.length ? days.clear.join(' ') : !clear ? '' : russian ? clearRu(clear) : plainlyWell(found.sides, only)[0];
  const words = linesOf(tools, ({ text }) => HELPED.test(text)).slice(0, 1).map((entry) => byIts(HELPED, entry));
  if (!counted && !words.length) return null;
  return answered(said_([counted, words.length > 0 && `${phrase(words[0], russian)}${russian ? '.' : ''}`]), counted ? 'counted' : 'mine', LOW.test(said) ? { open: 'hard' } : found ? { open: 'well' } : {});
}

/** Where I say what I want, hope or promise myself. */
const WANTS = /(?<!\p{L})(?:my (?:\p{L}+ )?(?:goals?|resolutions?|dreams?|plan)(?= (?:is|are|was|for|to|:))|(?:i|i'd|i would)(?: (?:really|still|just|also|so|always|finally|do))? (?:want|like|love|hope|plan|dream|wish|intend|promise myself)(?:ed)? (?:to|of)(?! (?:sleep|cry|go home|scream|eat|thank|say|die|wish|congratulate|share))|i(?:'m| am) (?:planning|hoping|determined) to|bucket list|new year's resolution|(?:this|next) year i(?:'ll| will|'m going)|(?:some ?day|one day) i(?:'ll| will)|мо[яи] (?:главн\p{L}+ )?(?:цел[ьи]|мечт[аы])|(?:я )?(?:(?:очень|так|давно|правда|все еще|всё ещё) )*хочу (?!спать|есть(?!\p{L})|домой|плакать|умереть|сказать|пожелать|поздрав|поблагодар|верить)|мечтаю|планирую|собираюсь|обещаю себе|в (?:этом|следующем|новом) году я|надеюсь (?!ты|вы))/iu;

/** "What are my goals?", "What did I want for 2026?", «Чего я хочу?»: my own words for it, the latest first. For a year still to come, only
 * what was written toward it. */
function goals(said: string, tools: Tools, asked: string | null = null): Reply | null {
  const { life, russian } = tools;
  const found = asked === null ? first(russian ? GOALS_RU : GOALS, said) : null;
  if (asked === null && !found) return null;
  const time = asked ?? timeOf(found);
  const now = Number(life.today.slice(0, 4));
  const fresh = /new year|новогодн|нов\p{L}+ год/u.test(said) && monthOf(life.today) >= 11 ? now + 1 : null;
  const year = yearAsked(time, life.today) ?? (/(?:this|the) year|эт\p{L}+ год/u.test(time) ? now : /last year|прошл\p{L}+ год/u.test(said) ? now - 1 : fresh);
  const all = linesOf(tools, ({ text }) => WANTS.test(text)).map((entry) => byIts(WANTS, entry));
  // what is meant for a year is often written in the last weeks before it, and what names a later year is meant for that one
  const later = (text: string) => { const years = (text.match(/(?<!\d)20\d\d(?!\d)/gu) ?? []).map(Number); return years.length > 0 && Math.min(...years) > year!; };
  const of = year === null ? all : all.filter(({ text }) => !later(text)).filter(({ day, text }) => (day >= `${year - 1}-12-15` && day <= `${year}-12-31`) || (day >= `${year - 1}-10-01` && day < `${year}-01-01` && new RegExp(`(?<!\\d)${year}(?!\\d)|next year|new year|следующ\\p{L}+ год|нов\\p{L}+ год`, 'iu').test(text)));
  const plan = year !== null && year > now ? `${year}-01-01` : addDays(life.today, 1);
  if (of.length === 1) return answered(`${phrase(of[0], russian)}${russian ? '.' : ''}`, 'mine', { rest: all.filter((entry) => entry !== of[0]).slice(0, 5), ...(year === null || year > now ? { plan } : {}) });
  if (of.length) return answered(russian ? 'Вот мои слова о том, чего я хочу, сначала последние.' : 'This is what I wrote about what I want, the latest first.', 'mine', { lines: of.slice(0, 3), rest: of.slice(3, 8), ...(year === null || year > now ? { plan } : {}) });
  if (asked !== null) return null;
  const why = year === null ? (russian ? 'Чего я хочу, здесь пока не записано. Можно записать.' : 'I haven’t written down what I want yet.')
    : year > now || (year === now && monthOf(life.today) <= 10) ? (russian ? `Чего я хочу от ${year} года, пока не записано.` : `I haven’t written down what I want from ${year} yet.`)
    : russian ? `Здесь нет моих слов из ${year} года о том, чего я хочу.` : `Nothing here from ${year} says what I wanted.`;
  return { kind: 'unknown', why, rest: all.slice(0, 3), sure: true, ...(year === null || year >= now ? { plan } : {}) };
}

/** Where someone says what they'd like: "I want a new kettle", "my favorite tea", «мне нравится», not "I want to go home" or "I love you". */
const WISHES = /(?<!\p{L})(?:i(?:'d| would)? (?:(?:really|so|always|just|still|also|would) )*(?:want|need|love|like|adore|wish for|wish i had)(?! (?:to|you|it|this|that|him|her|them|us|how|when|what|your|if|u|ya|sleep|some sleep|a break|a hug|a nap|help)(?!\p{L}))(?= \p{L})|i(?:'m| am) (?:out of|saving (?:up )?for|dreaming of|obsessed with)|my (?:new )?favou?rite|my \p{L}+ (?:broke|died|is broken|stopped working)|i (?:broke|lost) my|(?:(?:я|мне) )?(?:(?:очень|так|давно|всегда|правда) )*(?:хочу|люблю|обожаю|мечтаю об?|хотел[аи]? бы)(?! (?:тебя|вас|тя|спать|есть|домой|чтобы|чтоб|сказать|когда|как|это|его|ее|её|их|что|в|на|с)(?!\p{L}))(?= \p{L})|мне (?:очень )?(?:нрав(?:ится|ятся)|не хватает|нуж(?:ен|на|ны))(?= \p{L})|любим(?:ый|ая|ое|ые) \p{L}+|(?:сломал|порвал|закончил)(?:ся|ась|ось|ись))/iu;
const GAVE = /(?<!\p{L})(?:gifts?|presents?|gave|bought|подар\p{L}+|купил\p{L}*)(?!\p{L})/iu;

/** "What should I give Anna for her birthday?", «Что подарить маме?»: what they wrote that may help, what I wrote about presents
 * before, and when the birthday is. */
function present(said: string, tools: Tools, named: () => string | null): Reply | null {
  const { life, marks, russian } = tools;
  const likes = (russian ? LIKES_RU : LIKES).test(said); // "What does Anna like?" asks the same, with nothing to give in it
  if (!likes && !first(russian ? PRESENT_RU : PRESENT, said)) return null;
  const who = named();
  const person = who ? life.people.find(({ name, group }) => name === who && !group) : null;
  if (!who || !person || outOfTouch(marks, who)) return null;
  const called = shortName({ name: who, group: false }, life.people as Person[]);
  const wishes = life.found.filter((entry) => {
    if (entry.kind !== 'chat' || !entry.text.startsWith(who) || careOf(life.mine, entry.day)) return false;
    const alone = readSaid(entry.text);
    const words = CHAT.exec(entry.text)?.[2] ?? (alone && alone.by === who ? alone.words : null);
    return !!words && words.length <= 300 && WISHES.test(words) && !hurts(words) && !HEAVY.test(words) && !noHint(words);
  }).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
  const seen = new Set<string>();
  const each = wishes.filter(({ text }) => { const key = casefold(text); const had = seen.has(key); seen.add(key); return !had; });
  const before = mentions(linesOf(tools, ({ text }) => GAVE.test(text)), { name: who, group: false, also: called === who ? [] : [called] });
  const born = life.birthday?.(who) ?? null;
  const day = born && `${born >= life.today.slice(5) ? life.today.slice(0, 4) : Number(life.today.slice(0, 4)) + 1}-${born}`;
  const birth = born && (russian ? `День рождения: ${Number(born.slice(3))} ${ru.OF_MONTHS[Number(born.slice(0, 2)) - 1]}.` : `${called}’s birthday is on ${MONTH_NAMES[Number(born.slice(0, 2)) - 1]} ${Number(born.slice(3))}.`);
  const lines = [...each.slice(0, 3), ...before.slice(0, 3)].slice(0, 3);
  // "for Christmas": that day, and their birthday isn't what I asked about
  const other = /(?<!\p{L})(?:birthday|рожден\p{L}+)(?!\p{L})/u.test(said) ? null : dayAsked(said, life.today)?.next ?? null;
  const on = other ? null : birth;
  const plan = other ?? day ? { plan: other ?? day! } : {};
  if (lines.length) {
    const theirs = each.length > 0;
    return answered(said_([theirs ? (russian ? 'Вот слова, которые могут подсказать.' : `${called} wrote this${likes ? '' : ', and it may help'}.`) : russian ? 'Вот мои слова о подарках раньше.' : 'This is what I wrote about presents before.', on]), theirs ? 'chats' : 'mine', { lines, rest: each.slice(3, 8), ...plan });
  }
  return { kind: 'unknown', why: said_([russian ? `${upper(ru.personRu(called))}: о желаниях в наших сообщениях ничего нет.` : `Nothing ${called} wrote here says ${likes ? 'so' : 'what to give'}.`, on]), rest: [], sure: true, ...plan };
}

/** "Who should I see?", «С кем встретиться?»: whom I write with most now, and who I haven't written with for long. Nobody whose last
 * words with me were a quarrel (lastwords.ts), and after a long silence only who Today and People would bring up (silence.ts). */
function whom(said: string, tools: Tools): Reply | null {
  const { life, marks, russian } = tools;
  const found = (russian ? WHOM_RU : WHOM).exec(said);
  if (!found) return null;
  const fine = (name: string) => !notUnasked(marks, name) && !life.cut?.(name) && !life.parted?.(name) && !name.startsWith('an unknown ') && !!life.people.find((one) => one.name === name && !one.group);
  const latest = [...(life.months?.keys() ?? [])].filter((month) => month <= life.today.slice(0, 7) && life.months!.get(month)!.talk.length).sort().slice(-3);
  const sums = new Map<string, number>();
  for (const month of latest) for (const [name, n] of life.months!.get(month)!.talk) if (fine(name)) sums.set(name, (sums.get(name) ?? 0) + n);
  const close = [...sums].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name]) => name);
  const far = life.silent?.().find(({ name }) => fine(name) && !close.includes(name));
  if (!close.length && !far) return null;
  const calls = (name: string) => (russian ? ru.personRu(shortName({ name, group: false }, life.people as Person[])) : shortName({ name, group: false }, life.people as Person[]));
  const say = russian
    ? said_([close.length > 0 && `Больше всего сообщений в последнее время: ${ru.inWords(close.map(calls))}.`, far && `Давно не было сообщений: ${calls(far.name)}, последнее ${ru.dayLabel(far.last)}.`])
    : said_([close.length > 0 && `Lately I write most with ${joined(close.map(calls))}.`, far && `${calls(far.name)} and I last wrote on ${when(far.last)}, after ${count(far.messages, 'message')}.`]);
  const soon = timeOf(found) ? soonAsked(russian ? `что буду делать ${timeOf(found)}` : `what will i do ${timeOf(found)}`, life.today) : null;
  return answered(say, 'counted', { plan: soon?.from ?? addDays(life.today, 1) });
}

/** "What should I read next?", «Что посмотреть?»: the last ones I read or watched. New ones nothing here can know. */
function nextOne(said: string, { life, russian }: Tools): Reply | null {
  const found = (russian ? NEXT_ONE_RU : NEXT_ONE).exec(said)?.groups;
  if (!found || !life.titles) return null;
  const shows = /watch|show|series|movie|film|смотр|сериал|фильм/u.test(found.verb ?? found.to ?? found.noun ?? '');
  const seen = new Map<string, string>();
  for (const { title, day } of life.titles.dated.filter((one) => one.shows === shows).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0))) if (!seen.has(title)) seen.set(title, day);
  const last = [...seen].slice(0, 3);
  if (!last.length) return null;
  if (russian) return answered(`${shows ? 'Новых сериалов и фильмов' : 'Новых книг'} здесь никто не знает. Последние у меня: ${last.map(([title, day]) => `${title} (${ru.monthLabel(Number(day.slice(0, 4)) * 12 + monthOf(day) - 1)})`).join(', ')}.`, 'counted');
  const of = ([title, day]: [string, string]) => `${title} (${monthTitle(day.slice(0, 7))})`;
  return answered(`Nothing here knows ${shows ? 'what I haven’t watched' : 'a book I haven’t read'}. The last ${last.length === 1 ? 'one was' : 'ones were'} ${joined(last.map(of))}.`, 'counted');
}

/** The answer to a question that plans something, from what I wrote down and what my past has, or null when it asks something else.
 * `named` is the one person it names. */
export function aboutPlans(question: string, life: LeadLife, marks: Marks, named: () => string | null = () => null): Reply | null {
  const russian = ru.isCyrillic(question);
  const said = plainAsked(question);
  const tools: Tools = { life, marks, russian };
  return present(said, tools, named) ?? goes(said, tools) ?? whereTo(said, tools) ?? whenTo(said, tools) ?? better(said, tools) ?? goals(said, tools) ?? whom(said, tools) ?? nextOne(said, tools) ?? whatToDo(said, tools);
}
