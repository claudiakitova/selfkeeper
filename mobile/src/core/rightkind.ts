// The last question put to an answer before it is told: does it have the kind of thing that was asked for. Every rule finds a line by its words,
// and a line about the piano that says nothing of money was told for "how much was the piano", the pros and cons of leaving the choir for "when
// did I leave the choir". A wrong fact costs more trust than "I'm not sure", so such a line is only shown among the closest. Where
// another near line tells the event itself, or my calendar has the day ahead, that one is told.
//
// How much needs a sum, and one of that very thing. When is my next one needs a day still to come. When did I get, start or leave it needs a line
// that tells of that, and doesn't only name it or weigh it. How long needs both ends. The last time needs me, and a diary that goes on until now.
// What somebody said when it happened needs that event. My birthday needs to be mine.
//
// In English and Russian. Phone-only.

import { words as stemsOf, type Entry, type Marks } from './ask.ts';
import { sameName } from './again.ts';
import { contentOf, onlyOfMe } from './closest.ts';
import { addDays, dayNumber, MONTH_NAMES } from './dates.ts';
import { isFirstName } from './farewell.ts';
import { ahead } from './future.ts';
import { askedIn, clausesOf, countsOf, holdsLine, isIn, lineOf, A_SPAN, A_SUM } from './holds.ts';
import type { LeadLife, Reply } from './lead.ts';
import { nearest, toldOf, withWhom } from './nearest.ts';
import { dated } from './whenahead.ts';
import { plainly } from './whowhat.ts';
import * as ru from './words.ts';

type Answered = Extract<Reply, { kind: 'answer' }>;
const word = (source: string, flags = 'iu') => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, flags);
const START = '^(?:(?:so|and|but|ok|hey|а|и|ну) )*';
/** The turns of a line: what they wrote and what I did. A line of my own is one. */
const turnsOf = (entry: Entry): { text: string; mine: boolean }[] => {
  const told = toldOf(entry);
  return told ? [{ text: told.words, mine: told.by === null }, { text: told.mine, mine: true }].filter(({ text }) => !!text) : [{ text: entry.text, mine: true }];
};
const sentencesOf = (text: string): string[] => text.split(/(?<=[.!?…])\s+|\n+/u).filter(Boolean);

// ---------- how much ----------

const PAID_FOR = [
  new RegExp(`${START}(?:how much|what) (?:did|does|do|will|would|has|have) .*(?<!\\p{L})(?:cost|pay|paid|spend|spent|come to|charge|sell .+ for)(?!\\p{L})(?! (?:attention|back))|${START}how much did (?:i|we) get for(?!\\p{L})`, 'u'),
  new RegExp(`${START}how much (?:was|were|is|are) (?:the|my|our|that|this|a|an|his|her)(?!\\p{L})(?!.* (?:left|worth it)$)`, 'u'),
  new RegExp(`${START}what(?:'?s|s| is| was| were)? (?:my|our|the) (?:\\p{L}+ ){0,2}(?:rent|salary|wages?|price|deposit|mortgage|fee|pay|cost)(?: (?:in|at|on|for|before|when|back|then|per|a|of|as) .+| now| then)?$`, 'u'),
  new RegExp(`${START}(?:(?:за|во|по) )?(?:сколько|почем)(?!\\p{L}).*(?<!\\p{L})(?:стои\\p{L}+|обош\\p{L}+|обход\\p{L}+|плачу|плат\\p{L}+|заплат\\p{L}+|отда(?:л|ла|ли)|потрат\\p{L}+|трач\\p{L}+|трат\\p{L}+|купил\\p{L}*|продал\\p{L}*|зарабатыва\\p{L}+|вы(?:шел|шла|шло))(?!\\p{L})`, 'u'),
  new RegExp(`${START}как(?:ая|ой|ую) (?:у (?:меня|нас) |мо[йяею] |наш[аеи]? )?(?:был[аи]? )?(?:у (?:меня|нас) |мо[йяею] )?(?:\\p{L}+ )?(?:аренд|зарплат|цен|оклад|залог|ипотек)\\p{L}*`, 'u'),
];
const MONEY_WORD = /^(?:cost|pay|paid|pric|spen|earn|charg|sell|sold|bought|buy|gave|sum|total|come|dollar|buck|euro|pound|grand|usd|стои|цен|плат|плач|запла|обош|обход|отда|трат|трач|потра|зараб|получ|salar|wage|rais|зарпл|прибавк|повыш|оклад|куп|прода|выш|дал|руб|тыс|евро|долл|миллион|million|thousand|hundred|month|week|year|месяц|недел|год|сто|двест|трист|пятьсот)/u;
/** What has a sum of its own: "rent is 900" is no price of a house. */
const OWN_SUM = word(String.raw`rent|deposit|salary|wages?|mortgage|tax(?:es)?|insurance|tuition|аренд\p{L}*|залог\p{L}*|зарплат\p{L}*|оклад\p{L}*|ипотек\p{L}*|налог\p{L}*|страховк\p{L}*|кварплат\p{L}*`);
const ASKS_COST = word(String.raw`how much|what did .+ (?:cost|come to|pay)|price|сколько|почем|цена`);
const OF_THEM = word(String.raw`my|mine|i|i'?m|мо[йяеюи]|моего|моей|я|у меня|мне`);
const A_PHONE = /\+?\d[\d ()-]{8,}\d/gu;
const hasSum = (part: string): boolean => A_SUM.test(countsOf(part.replace(A_PHONE, ' ')));
/** What a part says beside its sum. */
const beside = (part: string): string[] => contentOf(part).filter((stem) => !/\d/u.test(stem) && !MONEY_WORD.test(stem));

// ---------- when is my next ----------

const AHEAD = [
  new RegExp(`${START}when(?:'?s| is| are|s) (?:my|our|the) (?!(?:\\p{L}+ )?(?:birthday|bday|anniversary|name day|period|due date)(?!\\p{L}))(?!.*(?:'s |usually|best))`, 'u'),
  new RegExp(`${START}(?:when|what (?:day|time|date)) (?:do|am|will) (?:i|we) (?:next )?(?:see|seeing|have|having|go(?:ing)? to|meet|meeting|get my)(?!\\p{L})(?!.*(?:usually|most|best|always|often|energy|headache|migraine))`, 'u'),
  new RegExp(`${START}(?:когда|во сколько|какого числа) (?:(?:у (?:меня|нас)|мне|нам|я|мы) (?:(?:снова|теперь|там) )?(?:(?:к|ко|на|в|во) |ид[уе]\\p{L}{0,2} |ед[уе]\\p{L}{0,2} |леч[уи]\\p{L}{0,2} |следующ|прием|запис)|(?:следующ|ближайш)\\p{L}+ )`, 'u'),
  new RegExp(`${START}когда (?:у (?:меня|нас)|мо[йяе]|наш[аеи]?) (?!(?:был|день рожд|др(?!\\p{L})|болит|болят|бывает|бывают|обычно|чаще|начал|начин|год))`, 'u'),
  new RegExp(`${START}(?:(?:my|our|the) )?next (?:\\p{L}+ )?(?:appointment|visit|checkup|session|class|exam|interview)(?!\\p{L})|${START}(?:(?:мой|моя|наш|наша) )?(?:следующ|ближайш)\\p{L}+ (?:прием|визит|запись|урок|занятие|экзамен|осмотр)(?!\\p{L})`, 'u'),
];
const HAS_PAST = /(?<!\p{L})\p{L}{2,}(?:л|ла|ло|ли|лся|лась|лось|лись)(?!\p{L})/u;
const NOT_PAST = /(?<!\p{L})(?:бассейн|футбол|волейбол|стол|школ\p{L}|дел\p{L}|бал|мо[ею]|анал\p{L}+)(?!\p{L})/gu;
/** "I have no date ahead for it here. ...": it says itself that what comes then is over. */
const SAYS_OVER = /^(?:I have no date ahead for it here|Впереди такой даты здесь нет)/u;
const EVERY = word(String.raw`every|each|weekly|monthly|(?:mon|tues|wednes|thurs|fri|satur|sun)days|кажд\p{L}+|по (?:понедельник|вторник|сред|четверг|пятниц|суббот|воскресень|выходн)\p{L}+|раз в (?:неделю|месяц)`);
const SOON: [RegExp, number][] = [[word('today|tonight|сегодня'), 0], [word('tomorrow|завтра'), 1], [word('послезавтра|day after tomorrow'), 2], [word('(?:on |this |next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:в|во) (?:понедельник|вторник|среду|четверг|пятницу|субботу|воскресенье)|this week(?:end)?|на этой неделе|через неделю|in a week'), 8], [word('next week(?:end)?|на следующей неделе|in two weeks|через две недели'), 14], [word('next month|in a month|в следующем месяце|через месяц'), 60]];
const DAY_EN = new RegExp(`(?<!\\p{L})(${MONTH_NAMES.map((name) => `${name}|${name.slice(0, 3)}`).join('|')})\\.? (\\d{1,2})(?!\\d)(?:(?:st|nd|rd|th)?,? (20\\d\\d))?`, 'iu');
const MONTHS_RU = ['январ', 'феврал', 'март', 'апрел', 'ма[яй]', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'];
const DAY_RU = new RegExp(`(?<!\\d)(\\d{1,2}) (${MONTHS_RU.join('|')})\\p{L}*(?: (20\\d\\d))?`, 'iu');
/** Whether a line written on `day` speaks of a day that is still to come. */
function speaksAhead(entry: Entry, today: string): boolean {
  if (entry.day > today || (entry.kind === 'calendar' && entry.day >= today)) return true;
  const { text } = entry;
  if (EVERY.test(text)) return true;
  const day = entry.day.padEnd(10, '-01');
  const en = DAY_EN.exec(text);
  const own = en ? null : DAY_RU.exec(text);
  if (en || own) {
    const month = en ? MONTH_NAMES.findIndex((name) => name.toLowerCase().startsWith(en[1].toLowerCase().slice(0, 3))) : MONTHS_RU.findIndex((stem) => new RegExp(`^${stem}`, 'iu').test((own as RegExpExecArray)[2]));
    const [n, year] = en ? [en[2], en[3]] : [(own as RegExpExecArray)[1], (own as RegExpExecArray)[3]];
    const rest = `-${String(month + 1).padStart(2, '0')}-${n.padStart(2, '0')}`;
    return `${year ?? (`${day.slice(0, 4)}${rest}` >= day ? day.slice(0, 4) : Number(day.slice(0, 4)) + 1)}${rest}` >= today;
  }
  const off = SOON.find(([is]) => is.test(text))?.[1];
  return off !== undefined && addDays(day, off) >= today;
}

// ---------- when did I get, start or leave it ----------

type Event = 'got' | 'in' | 'began' | 'left';
const NO_THING = '(?:married|divorced|engaged|sick|home|back|drunk|fired|promoted|better|worse|together|into|over|out|off|up|to|tired|pregnant|lost|hurt|robbed|there|here|a (?:call|cold|raise|message|text)|the (?:call|news|results?|offer|flu|message|text))';
const WHEN_I = `${START}(?:when|what (?:day|month|year|date)|how long ago) (?:did|have) (?:i|we) (?:(?:first|finally|actually|ever) )?`;
const WHEN_RU = `${START}(?:когда|в каком году|какого числа) (?:(?:я|мы|же|впервые|наконец) )*`;
const EVENTS: [Event, RegExp][] = [
  ['in', new RegExp(`${WHEN_I}move (?:in|here)(?!\\p{L})|${WHEN_RU}(?:въехал|заселил|заехал)\\p{L}*`, 'u')],
  ['got', new RegExp(`${WHEN_I}(?:(?:get|got)(?! ${NO_THING}(?!\\p{L}))|adopt|buy|purchase|bring home|take in)(?!\\p{L})|${WHEN_RU}(?:\\p{L}+ )?(?:взял[аи]?|купил[аи]?|зав[её]л[аи]?|приобр[её]л[аи]?|приютил[аи]?)(?!\\p{L})(?! (?:отпуск|кредит|себя|трубку))|${START}когда (?:у (?:меня|нас) )?появил(?:ся|ась|ось|ись)(?!\\p{L})`, 'u')],
  ['left', new RegExp(`${WHEN_I}(?:leave|quit|stop|give up|resign|drop out)(?!\\p{L})(?! (?:home|house|work today|by|at))|${WHEN_RU}(?:\\p{L}+ )?(?:уш[её]л|ушла|ушли|уволил(?:ся|ась)|бросил[аи]?|перестал[аи]?)(?!\\p{L})`, 'u')],
  ['began', new RegExp(`${WHEN_I}(?:start|begin|take up)(?!\\p{L})|${WHEN_RU}(?:\\p{L}+ )?(?:начал[аи]?|стал[аи]? (?=\\p{L}+(?:ть|ться|ти)(?!\\p{L})))(?!\\p{L})`, 'u')],
];
/** The words that tell of it as done, whichever verb I asked with. */
const TELLS: Record<Event, RegExp> = {
  got: word(String.raw`got|gotten|getting|adopt(?:ed|ing)|bought|buying|purchased|picked (?:\p{L}+ )?up|brought|arrived|came home|comes home|coming home|welcome|named?|names|calling (?:him|her|it)|came with|sign(?:ed|ing)|ours|mine now|is mine|closed on|keys|gave (?:me|us)|gift|rescued|shelter|found|взял[аи]?|купил[аи]?|покупа\p{L}+|зав[её]л[аи]?|приобр\p{L}+|забрал[аи]?|подарил[аи]?|подарок|прин[её]с\p{L}*|прив[её]з\p{L}*|появил\p{L}+|прибил\p{L}+|назвал[аи]?|зовут|теперь у (?:меня|нас)|приютил[аи]?|приют\p{L}*|наш[её]л|нашл[аи]|подобрал[аи]?|пополнени\p{L}+|ключи|получил[аи]?`),
  in: word(String.raw`moved|moving|move-in|new (?:apartment|place|home|house|flat|room)|keys|first night|unpack\p{L}*|boxes|settled|sign(?:ed|ing)|переех\p{L}+|переезд\p{L}*|въех\p{L}+|засел\p{L}+|заехал\p{L}*|новосель\p{L}+|ключи|перв\p{L}+ ночь|коробк\p{L}+|нов(?:ая|ую|ой) (?:квартир|комнат)\p{L}+|новый дом`),
  began: word(String.raw`start(?:ed|ing)|began|begun|begin(?:ning)?|first (?:\p{L}+ )?(?:day|class|lesson|time|shift|week|session|practice|training)|for the first time|my first|got into|joined|signed up|new|day (?:one|1)|enrolled|accepted|hired|tried|took up|taken up|from (?:today|now)|начал[аи]?|начина\p{L}+|стал[аи]?|перв\p{L}+ (?:\p{L}+ )?(?:день|дня|урок|заняти\p{L}+|раз|смен\p{L}|недел\p{L}|тренировк\p{L})|впервые|записал\p{L}*|пош[её]л|пошл[аи]|устроил\p{L}*|вступил\p{L}*|поступил\p{L}*|приняли|взяли|нов(?:ый|ая|ое|ую)|пробн\p{L}+|вышел|вышла|открыл\p{L}*`),
  left: word(String.raw`left|lost (?:my|the|our) (?:\p{L}+ )?job|laid off|fired|moved out|leaving|quit|quitting|stopped|resign(?:ed|ation)|last|notice|goodbye|good bye|bye|farewell|no more|done|over|finished|handed|turned in|without|since|day (?:one|1)|free|clean|sober|gave up|given up|dropped|anymore|never again|final(?:ly)?|threw|\d+ (?:days|weeks|months|years)|уш[её]л|ушл[аи]|ухожу|ухо\p{L}+|уволил\p{L}*|увольн\p{L}+|потерял[аи]? работу|съехал[аи]?|бросил[аи]?|бросаю|перестал[аи]?|последн\p{L}+|прощай\p{L}*|прощ\p{L}+|больше не|закончил\p{L}*|сдал[аи]?|заявлени\p{L}+|не (?:курю|пью|хожу|ем|работаю)|без|хватит|завязал[аи]?|покинул[аи]?|уехал[аи]?|конец|вс[её]`),
};
/** Words that will do for the line that was told, and are too weak to bring another one in its place. */
const RENTED = 'rent(?:ed|ing)|напрокат|арендовал[аи]?';
const TELLS_TOO: Partial<Record<Event, RegExp>> = { got: word(RENTED), began: word(`${RENTED}|now|first|теперь|перв\\p{L}+`) };
/** "Reasons to quit", "should I", «уходить ли»: it is weighed, and hasn't happened. */
const WEIGHS = word(String.raw`(?:reasons?|excuses?) (?:to|for|not|why)|pros and cons|pros:|cons:|should (?:i|we)|whether|thinking (?:of|about)|think(?:ing)? i|considering|if (?:i|we)|might|maybe|want(?:ed)? to|ready to|about to|plan(?:s|ning)? to|going to|gonna|need to|have to|dream\p{L}* (?:of|about)|wish|would|will|can'?t wait to|before (?:i|we)|(?:за|против|плюсы|минусы|доводы|причины)(?=:| )(?=.*(?::|уйти|уволит|остат|брос))|\p{L}+(?:ть|ться|ти|тись) ли|стоит ли|или (?:нет|терпеть|остаться|не)|думаю|подумыва\p{L}+|хочу|хочется|хотим|мечта\p{L}+|собира\p{L}+|планиру\p{L}+|надо|нужно|пора|если|может(?: быть)?`);
const DONE = word(String.raw`finally|at last|did it|today i|наконец(?:-то)?|вс[её]-таки`);
const weighed = (sentence: string): boolean => (WEIGHS.test(sentence) && !DONE.test(sentence)) || /\?\s*$/u.test(sentence);
const VERBS = /^(?:get|got|adopt|buy|bought|purchas|bring|brought|take|took|move|start|begin|began|leave|left|leav|quit|stop|give|gave|resign|drop|взя|куп|зав|приоб|приют|въех|засел|заех|уш|увол|брос|перест|нач|стал|появ|first|last|finall|впервы|наконец|home|дом)/u;

// ---------- how long, the last time, what they said when, and my own birthday ----------

const HOW_LONG = new RegExp(`${START}(?:how (?:long|many (?:days|weeks|months|nights)) (?:was|were|did|have) (?:i|we)|сколько (?:\\p{L}+ )?(?:я|мы) |как долго (?:я|мы) )`, 'u');
/** "Four days. On ...": worked out from two lines, the first of them the day it began. */
const TWO_ENDS = /^(?:\p{L}+|\d+)(?: \p{L}+)? (?:days?|weeks?|months?|nights?|дн\p{L}+|день|недел\p{L}+|месяц\p{L}*|сут\p{L}+)\. /iu;
/** How long it was, and not how much I weighed or spent; and an answer that knows only when I first wrote of it. */
const STAYED = new RegExp(`${START}(?:how long (?:was|were|did) (?:i|we)|сколько (?:я|мы) (?:про)?(?:лежал|был|жил|болел|работал|ходил|пробыл|провел|гостил|лечил)[аи]?(?:ся|сь)?|как долго (?:я|мы))(?!\\p{L})(?!.*(?:должен|должна|раз))`, 'u');
const ONLY_BEGUN = /^(?:The first I wrote about it|Первая запись об этом|The only line of mine|Единственная запись)/u;
const BEGINS = word(String.raw`admitted|hospitali[sz]ed|ambulance|rushed|(?:took|taken|taking|brought|drove|driving) (?:\p{L}+ ){0,2}to|went (?:in|to)|check(?:ed|ing) in|ended up|arrived|landed|first (?:day|night)|started|began|today|tonight|this morning|now|just|keeping (?:me|him|her)|heart attack|stroke|broke|fell|surgery|operation|скор\p{L}+|увез\p{L}+|забра\p{L}+|положил\p{L}*|клад[уё]т|госпитализ\p{L}+|попал\p{L}*|поступил\p{L}*|легла|л[её]г|ложусь|приехал\p{L}*|прилетел\p{L}*|привез\p{L}*|заехал\p{L}*|начал\p{L}*|перв\p{L}+|сегодня|сейчас|только что|утром|ночью|инфаркт\p{L}*|инсульт\p{L}*|сломал\p{L}*|упал\p{L}*|операци\p{L}+`);
const LAST = new RegExp(`${START}(?:when (?:was|were|did|have) (?:i|we) last|when(?:'?s| was| is|s)? (?:the |my )?last time|(?:the )?last time (?:that )?i|когда (?:(?:я|мы|мне|у меня) )?(?:был[аои]? )?(?:в )?последний раз|(?:в )?последний раз когда|когда (?:я|мне) .*последний раз)`, 'u');
const OF_MOOD = /mood|настроени/iu;
/** A diary that stopped longer ago than this says nothing of the last time. */
const LONG_OVER = 365;
const MY_BIRTH = new RegExp(`${START}(?:when(?:'?s| is|s) (?:my|our) (?:birthday|bday|b day)|(?:when|what (?:year|day)|in what year) was i born|what(?:'?s| is|s) my (?:birthday|bday|date of birth|birth date)|когда (?:у меня|мой) (?:день рождения|др|днюха)|(?:когда|в каком году|какого числа) я родил(?:ся|ась)|какой у меня день рождения)(?!\\p{L})`, 'u');
const IS_MINE = word(String.raw`my (?:\p{L}+ )?(?:birthday|bday|b-day|birth)|happy (?:\p{L}+ )?(?:birthday|bday)|hbd|i (?:was|am) born|born in \d{4}|i turn(?:ed)?|i'?m \d+|turned \d+|мо(?:й|его|ему|им) (?:\p{L}+ )?(?:день|дня|дню|дн[её]м|др)|(?:у меня|мне) .*(?:день рождения|др|\d+|лет)|я родил(?:ся|ась)|с (?:\p{L}+ )?(?:дн[её]м рождения|др)|мне (?:исполн\p{L}+|\d+)`);
const WHAT_THEY_SAID = new RegExp(`${START}(?:what (?:did|has) .+? (?:say|write|answer|reply|text|tell me) (?:when|after|the day) (?:i|we) (.+)|что (?:мне )?(?:\\p{L}+ ){0,3}?(?:сказал|написал|ответил)[аи]? .*?когда (?:я|мы) (.+))$`, 'u');
const IN_FULL = /^(?:divorced|married|engaged|pregnant|single|sick|vegan|vegetarian|sober|разведен\p{L}*|замужем|женат\p{L}*|беременна)$/u;
const HOW_THEY_ARE = new RegExp(`${START}(?:is|are|was|did|does|has) (?!i |we |my |the |it |there )`, 'u');

/** An answer that has the kind of thing the question asks for, or the closest lines in its place. */
export function rightKind(question: string, reply: Reply, life: LeadLife, marks: Marks): Reply {
  if (reply.kind !== 'answer' || reply.from === 'app') return reply;
  const q = plainly(question);
  const russian = ru.isCyrillic(question);
  const its = lineOf(reply, life) ?? reply.lines.find(({ text }) => text.length > 2 && reply.say.includes(text.slice(0, 40)));
  const shown = (why: string | null = null, first: Entry[] = []): Reply => ({ kind: 'unknown', why: why ?? (russian ? 'Прямо об этом здесь не сказано.' : 'Nothing here says so outright.'), rest: [...new Set([...first, ...(its ? [its] : []), ...reply.lines])].slice(0, 4), sure: true });

  if (PAID_FOR.some((one) => one.test(q)) && its && !saysSum(question, q, reply, its, life, marks)) return shown();
  if (AHEAD.some((one) => one.test(q)) && !HAS_PAST.test(q.replace(NOT_PAST, ' ')) && its && !SAYS_OVER.test(reply.say) && !speaksAhead(its, life.today)) {
    // "I have no date ahead" isn't said while my calendar has one
    const { things, hidden } = askedIn(question, life, marks);
    const what = things.filter(({ stem }) => !/^(?:see|meet|appoint|visit|прием|запис|встреч)/u.test(stem));
    const plan = what.length ? ahead(life).filter((line) => line.day.length === 10 && !hidden(line) && what.every((one) => isIn(one, line.text, stemsOf(line.text), 0.8))).sort((a, b) => (a.day < b.day ? -1 : 1))[0] : undefined;
    if (plan) return { kind: 'answer', sure: true, from: plan.kind === 'calendar' ? 'calendar' : 'mine', say: dated(plan, life.today, russian), lines: [its], rest: [], plan: plan.day };
    return shown(russian ? 'Впереди такой даты здесь нет.' : 'I have no date ahead for it here.');
  }

  const event = EVENTS.find(([, is]) => is.test(q))?.[0];
  // a rule for this very question knows whose cat "her" is, and what day "ten years" ago was
  const known = reply.ruled === true || reply.byRule === true;
  if (event && its && its.kind !== 'calendar' && !COUNTED_FROM.test(reply.say) && !tellsOf(event, question, its, life, marks, known ? 'known' : 'told')) {
    const near = known ? [] : nearest(question, life, marks, 25).map(({ entry }) => entry).filter((entry) => entry !== its && entry.day <= life.today);
    const telling = near.filter((one) => tellsOf(event, question, one, life, marks, 'new'));
    // it began on the first of the days that tell of it
    for (const entry of event === 'left' ? telling : telling.sort((a, b) => (a.day < b.day ? -1 : 1))) {
      const said = holdsLine(question, entry, near, life, marks, russian);
      if (said) return toCheck(said);
    }
    return shown();
  }

  if (HOW_LONG.test(q) && TWO_ENDS.test(reply.say) && reply.lines.length > 1 && !BEGINS.test(reply.lines[0].text)) return shown();
  if (STAYED.test(q) && ONLY_BEGUN.test(reply.say) && !(its && A_SPAN.test(its.text))) return shown();
  if (LAST.test(q)) {
    const over = OF_MOOD.test(reply.say) || reply.from === 'moods' ? diaryEnd(life) : null;
    if (over && dayNumber(life.today) - dayNumber(over) > LONG_OVER) return shown(russian ? `Мой дневник настроения заканчивается ${ru.inMonth(Number(over.slice(0, 4)) * 12 + Number(over.slice(5, 7)) - 1)}, и о том, что было потом, он не говорит.` : `My mood diary ends in ${MONTH_NAMES[Number(over.slice(5, 7)) - 1]} ${over.slice(0, 4)}, so it doesn’t say what came after.`);
    if (its && its.kind !== 'chat' && onlyOfMe(q) && othersDid(question, its, life, marks)) {
      const { things } = askedIn(question, life, marks);
      const near = nearest(question, life, marks, 25).map(({ entry }) => entry).filter((entry) => entry !== its && entry.day <= life.today);
      const mine = near.filter((entry) => { const stems = stemsOf(entry.text); return entry.kind !== 'chat' && things.every((one) => isIn(one, entry.text, stems, 0.8)) && !othersDid(question, entry, life, marks); }).sort((a, b) => (a.day < b.day ? 1 : -1));
      for (const entry of mine) { const said = holdsLine(question, entry, near, life, marks, russian); if (said) return toCheck(said); }
      return shown();
    }
  }
  if (MY_BIRTH.test(q) && its && !IS_MINE.test(its.text) && !(life.me?.name && its.text.toLowerCase().includes(life.me.name.split(' ')[0].toLowerCase()))) return shown();

  const then = WHAT_THEY_SAID.exec(q);
  if (then && its && !hasEvent(then[1] ?? then[2], its, reply)) return shown();
  const other = ofTheOther(question, q, reply, its, life, marks);
  if (!other) return reply;
  if (other === true || !its) return shown();
  const names = [its, other].map((entry) => { const told = toldOf(entry); return told?.by ?? told?.to ?? ''; });
  return { kind: 'unknown', why: russian ? `Здесь несколько людей с таким именем: ${names.join(' и ')}.` : `I know more than one of that name here: ${names.join(' and ')}.`, rest: [its, other], sure: true, settled: true };
}

/** Nobody chose this line but the rules, so the phone's AI or the small model may still look at it (choose.ts: mayCheck). */
function toCheck(said: Answered): Answered {
  const { chosen: _, ...plain } = said;
  return plain;
}

/** Whether a line has a sum of money for the thing asked about. */
function saysSum(question: string, q: string, reply: Answered, its: Entry, life: LeadLife, marks: Marks): boolean {
  const things = askedIn(question, life, marks).things.filter(({ stem }) => !MONEY_WORD.test(stem) && !/\d/u.test(stem) && !/^(?:old|new|first|last|стар|нов)/u.test(stem));
  const has = (text: string): number => { const stems = stemsOf(text); return things.filter((one) => isIn(one, text, stems, 0.5)).length; };
  const named = (text: string): boolean => has(text) >= Math.ceil(things.length / 2);
  const fits = (part: string): boolean => hasSum(part) && !(OWN_SUM.exec(part)?.some((one) => !q.includes(one.toLowerCase().slice(0, 4))) ?? false);
  const alone = (text: string, mine: boolean): boolean => {
    if (!mine && onlyOfMe(q) && OF_THEM.test(text)) return false; // "my rent is 900" of somebody else
    const title = /^([^:.!?\n]{3,60}): /u.exec(text)?.[1];
    if (title && named(title) && fits(text)) return true;
    const sentences = sentencesOf(text);
    return sentences.some((sentence, n) => {
      const parts = clausesOf(sentence);
      // "dreaming of a kiln. the small ones are 700"
      if (n && text.length < 120 && named(sentences[n - 1]) && parts.some((part) => fits(part) && beside(part).length < 2)) return true;
      return parts.some((part, i) => fits(part) && (named(part) || (has(part) > 0 && named(sentence)) || (beside(part).length === 0 && [parts[i - 1], parts[i - 2], parts[i + 1]].some((one) => !!one && named(one)))));
    });
  };
  const turns = turnsOf(its);
  if (turns.some(({ text, mine }) => alone(text, mine))) return true;
  // "the fence blew over. Then: 640 with the paint": a rule put the two together
  const [first, then] = reply.say.split(/(?:Then|Потом): /u);
  if (then && named(first) && clausesOf(then.replace(/^.*?[“«]/su, '')).some((part) => fits(part) && beside(part).length < 2)) return true;
  // "how much was the dress?" and "260, on sale"; or only "how much?", right after they heard of the dress
  const before = (least: number): boolean => nearest(question, life, marks, 25).some(({ entry }) => entry !== its && withWhom(entry) === withWhom(its) && entry.day <= its.day && entry.day >= addDays(its.day, -3) && has(entry.text) >= least);
  // "900 euros, all done" the day after the roof was the talk
  if (turns.length === 1 && its.kind === 'chat' && things.length && clausesOf(its.text.replace(/^.*?[“«]/su, '')).some((part) => fits(part) && beside(part).length === 0) && before(things.length)) return true;
  return turns.length === 2 && [turns, [turns[1], turns[0]]].some(([one, other]) => (named(one.text) ? ASKS_COST.test(one.text) || /\?/u.test(one.text) : ASKS_COST.test(one.text) && before(Math.ceil(things.length / 2))) && clausesOf(other.text).some((part) => fits(part) && beside(part).length < 3));
}

/** Whether a line tells of the event itself: what is asked about, and a word for its having happened, in one sentence that doesn't weigh it.
 * `how`: a rule that knows what it is about brought the line, or it was told, or it would be told in place of another one and has to be surer. */
function tellsOf(event: Event, question: string, entry: Entry, life: LeadLife, marks: Marks, how: 'known' | 'told' | 'new'): boolean {
  const things = askedIn(question, life, marks).things.filter(({ stem }) => !VERBS.test(stem));
  // the name of a dog is a somebody, and no thing
  const names = contentOf(question).filter((stem) => !VERBS.test(stem));
  // a name in the other language's letters was matched by its sound before this
  const isIt = (text: string): boolean => { const stems = stemsOf(text); if (how === 'told' && (!things.length || ru.isCyrillic(text) !== ru.isCyrillic(question))) return true; return things.length ? things.some((one) => isIn(one, text, stems, how === 'new' ? 0.8 : 0) || (event === 'left' && one.stem === 'job' && LEFT_A_JOB.test(text))) : !names.length || names.some((name) => stems.includes(name)); };
  const turns = turnsOf(entry);
  if (how === 'new' && things.length) { const all = turns.map(({ text }) => text).join(' '); const stems = stemsOf(all); if (!things.every((one) => isIn(one, all, stems, 0.8) || (one.stem === 'job' && LEFT_A_JOB.test(all)))) return false; }
  if (how !== 'known' && !isIt(turns.map(({ text }) => text).join(' '))) return false;
  // "sold the shop, moving south" in their words is what they did
  const sentences = turns.filter(({ text, mine }) => mine || (how !== 'new' && OF_US.test(text))).flatMap(({ text }) => sentencesOf(text));
  // what is weighed anywhere in a line leaves only the sentence that names it
  const only = how === 'new' || (how === 'told' && (sentences.some(weighed) || entry.text.length > 200));
  return sentences.some((sentence) => !weighed(sentence) && (!only || isIt(sentence)) && (TELLS[event].test(sentence) || DONE.test(sentence) || (how !== 'new' && !!TELLS_TOO[event]?.test(sentence)) || [...sentence.matchAll(NEW_ONE)].some(([, its]) => isIt(its))));
}
const OF_US = word(String.raw`you|your|yours|u|ur|we|us|our|ours|ты|тебя|тебе|твой|твоя|твою|вы|вас|вам|ваш\p{L}*|мы|нас|нам|у нас`);
const LEFT_A_JOB = word(String.raw`last (?:day|shift)|last night (?:at|in)|notice|resign(?:ed|ation)|fired|laid off|quit|уволил\p{L}*|увольн\p{L}+|заявлени\p{L}+|последн\p{L}+ (?:день|смена)`);
/** "Ten years of choir today. So it began around 2011.": worked out from what the line says. */
const COUNTED_FROM = /[”».] (?:So it began|That is|Значит,|Это) [^“«]*\d/u;
/** "Our new van", and not "the van needs new tires". */
const NEW_ONE = /(?<!\p{L})(?:new|нов(?:ый|ая|ое|ую|ого)) (\p{L}+(?: \p{L}+)?)/giu;

/** The last day of my mood diary. */
function diaryEnd(life: LeadLife): string | null {
  let last = '';
  for (const [, { moods }] of life.months ?? []) for (const [day] of moods) if (day.length === 10 && day <= life.today && day > last) last = day;
  return last || null;
}

/** «Лидия чихнула»: a sentence that begins with a name and what they did, and says nothing of me before it. */
function othersDid(question: string, entry: Entry, life: LeadLife, marks: Marks): boolean {
  const { things } = askedIn(question, life, marks);
  let others = 0;
  for (const sentence of entry.text.split(/(?<=[.!?:;])\s+|\n+/u)) for (const part of sentence.split(/,\s*| (?:и|а|but|while) /u)) {
    const words = part.trim().split(/\s+/u);
    const at = words.findIndex((one) => things.some((thing) => isIn(thing, one, stemsOf(one), 0.8)));
    if (at < 0) continue;
    const [first] = words;
    if (at > 0 && at < 3 && /^\p{Lu}\p{Ll}+$/u.test(first) && (isFirstName(first) || life.people.some(({ name, group }) => !group && sameName(name.split(' ')[0], first))) && !words.slice(0, at + 1).some((one) => /^(?:я|мы|i|we)$/iu.test(one))) others += 1;
    else return false;
  }
  return others > 0;
}

const SAME_EVENT: [RegExp, RegExp][] = [[/^(?:got|get|bought|buy|получил|купил|взял)/u, TELLS.got], [/^(?:left|leave|quit|уш|уволил|бросил)/u, TELLS.left], [/^(?:moved|move|переех)/u, TELLS.in], [/^(?:started|start|began|начал)/u, TELLS.began]];
/** Whether a line speaks of what the question says had happened: "got the job". */
function hasEvent(happened: string, entry: Entry, reply: Answered): boolean {
  const [verb, ...rest] = happened.split(' ');
  const text = `${entry.text} ${reply.say}`; // what I wrote and what they answered may be two lines
  const stems = stemsOf(text);
  const things = contentOf(rest.join(' ')).filter((stem) => !/^(?:when|когда|\d)/u.test(stem));
  const numbers = rest.filter((one) => /^\d+$/u.test(one));
  if (numbers.length) return numbers.every((n) => new RegExp(`(?<!\\d)${n}(?!\\d)`, 'u').test(text));
  // "I bought a tent too" is what they did
  const [theirs, mine] = [toldOf(entry)?.words ?? '', toldOf(entry)?.mine ?? ''];
  const tells = (of: string): boolean => { const its = stemsOf(of); return !!SAME_EVENT.find(([is]) => is.test(verb))?.[1].test(of) || stemsOf(verb).some((stem) => its.some((one) => one === stem || (stem.length > 4 && one.startsWith(stem.slice(0, 5))))); };
  if (tells(theirs) && !tells(mine) && OF_THEM.test(theirs) && !/(?<!\p{L})(?:you|your|u|ты|тебя|тебе|вы|вас|вам)(?!\p{L})/iu.test(theirs)) return false;
  // "when I told her about the offer": the telling is the line itself
  return (/^(?:told|said|asked|wrote|texted|called|сказал|рассказал|спросил|написал)/u.test(verb) || (things.length > 0 && !SAME_EVENT.some(([is]) => is.test(verb))) || tells(text)) && things.every((stem) => stems.some((one) => one === stem || (stem.length > 4 && one.startsWith(stem.slice(0, 5)))));
}

/** Two people of one name: true when the answer is of the one who wasn't asked about, and the other one's line where both have one that fits. */
function ofTheOther(question: string, q: string, reply: Answered, its: Entry | undefined, life: LeadLife, marks: Marks): Entry | boolean {
  const words = q.split(' ');
  const told = its && toldOf(its);
  const whose = reply.person ?? told?.by ?? told?.to ?? /^(.{2,40}?) and I have written/u.exec(reply.say)?.[1] ?? null;
  // "is Tess vegan" and "Tess: what's for lunch", "beans, I went vegan": there I speak of myself
  if (told?.by && told.mine && HOW_THEY_ARE.test(q) && !onlyOfMe(q) && /(?<!\p{L})(?:i|i['’]?ve|i['’]?m|ive|im|my|me|я|мне|у меня)(?!\p{L})/iu.test(told.mine) && !/(?<!\p{L})(?:you|u|your|she|he|they|ты|вы|тебя|она|он)(?!\p{L})/iu.test(told.mine)) {
    const asked = words.filter((one) => IN_FULL.test(one)).flatMap((one) => stemsOf(one));
    const has = (text: string) => { const stems = stemsOf(text); return asked.some((stem) => stems.some((one) => one.slice(0, 6) === stem.slice(0, 6))); };
    if (asked.length && has(told.mine) && !has(told.words)) return true;
  }
  if (!whose || told?.group) return false;
  const same = life.people.filter(({ name, group }) => !group && sameName(name.split(' ')[0], whose.split(' ')[0]));
  if (same.length < 2) return false;
  const at = words.findIndex((one) => sameName(one, whose.split(' ')[0]));
  if (at < 0) return false;
  const next = words[at + 1] ?? '';
  const meant = next ? same.filter(({ name }) => { const last = (name.split(' ')[1] ?? '').toLowerCase(); return !!last && (last === next || (next.length === 1 && last.startsWith(next) && !/^[aiiия]$/u.test(next))); }) : [];
  if (meant.length) return !meant.some(({ name }) => name === whose);
  // not said which: another one of them has a line with all of it too
  const { things } = askedIn(question, life, marks);
  const fits = (entry: Entry): boolean => { const stems = stemsOf(entry.text); return things.every((one) => isIn(one, entry.text, stems, 0.5)); };
  if (!its || !told || !things.length || !fits(its)) return false;
  return nearest(question, life, marks, 25).find(({ entry }) => { const by = toldOf(entry); return entry !== its && !!by && !by.group && (by.by ?? by.to) !== whose && same.some(({ name }) => name === (by.by ?? by.to)) && fits(entry); })?.entry ?? false;
}
