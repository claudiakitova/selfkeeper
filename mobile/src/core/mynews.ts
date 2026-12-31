// "im pregnant", "we got engaged", «меня повысили»: I tell the app something that has just happened, and ask nothing. "Nothing here says so
// about me" or a friend's old line is no answer to that: it can be written down. Only plain news of a life, in the first person or with the
// name of whoever it is about; anything else that is typed without a question mark stays a search. What is hard is in lead.ts (`hardNews`),
// but for a divorce of my own and an accident, which were known in one language only. In English and Russian.
//
// Phone-only.

import { strongIn } from './closest.ts';
import type { Reply } from './lead.ts';
import * as ru from './words.ts';

const plain = (text: string) => text.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}'\s]+/gu, ' ').replace(/\s+/gu, ' ').trim();
const FIRST = /^(?:(?:so|well|and|omg|guess what|ok|okay|yay|wow|finally|officially|today|yesterday|just|ну|вот|и|ура|наконец|наконец то|сегодня|вчера|только что|представляешь|прикинь) )+/u;
const BETWEEN = /(?<!\p{L})(?:just|finally|officially|actually|really|also|both|today|yesterday|tonight|this (?:morning|week)|last night|наконец|наконец то|только что|сегодня|вчера|официально|уже|тоже|реально)(?!\p{L})/gu;
const ASKS = /^(?:when|what|where|who|whom|whose|why|how|which|did|do|does|is|are|was|were|have|has|had|can|could|will|would|should|когда|что|где|кто|кого|кому|почему|зачем|как|сколько|какой|какая|какое|какие|куда|откуда|чей|чья)(?!\p{L})|(?<!\p{L})(?:ли|или)(?!\p{L})|(?<!\p{L})(?:when|where|who|why|how many|когда|где|сколько)(?!\p{L})/u;
const THING = "(?:(?:a|an|the|my|our|new|first|own|little|used|old) )*";
const NEWS = [
  "(?:i|we)(?:'m|'re| am| are) (?:(?:\\d+|one|two|three|four|five|six|seven|eight) (?:weeks?|months?) )?(?:pregnant|engaged|married|expecting|retired|sober|cancer free|in labor|in love)(?: with .{2,40})?",
  "(?:i|we)(?:'m|'re| am| are) (?:getting married|having (?:a )?(?:baby|boy|girl|twins)|going to be (?:a )?(?:parents?|mom|mum|dad|mother|father|grandma|grandpa|aunt|uncle)|a (?:mom|mum|dad|mother|father|grandma|grandpa|aunt|uncle))",
  `(?:i|we) got (?:engaged|married|hired|promoted|accepted|a (?:raise|promotion|tattoo|haircut|scholarship|visa|green card)|${THING}(?:job|dog|cat|puppy|kitten|car|house|apartment|keys|diploma|citizenship|visa|license|driver's license))`,
  `(?:i|we) (?:bought|sold|adopted|closed on) ${THING}(?:house|home|apartment|condo|car|dog|cat|puppy|kitten|baby|boy|girl|land|boat|bike|motorcycle)`,
  "(?:i|we) (?:graduated|retired|eloped|won|quit|resigned|quit my job|won the lottery|moved in together|tied the knot|gave birth|proposed|had (?:a|our|my) (?:first )?(?:baby|boy|girl|son|daughter|twins)|had twins|said yes)(?: from .{2,40})?",
  "(?:i|we) (?:passed|aced) .{0,30}(?:exams?|tests?|bar|boards|driving test|finals)", "(?:i|we) (?:ran|finished|completed) (?:a|the|my|my first) (?:half )?(?:marathon|race|triathlon|5k|10k)",
  "i (?:broke|sprained|fractured|dislocated|twisted|tore) my \\p{L}+", "i (?:cut|dyed|chopped) (?:off )?my hair(?: off)?", "i got my (?:hair (?:cut|done|dyed)|degree|license|results|visa|green card|citizenship|braces off|period)",
  "i (?:stopped|quit) (?:smoking|drinking)", "(?:it's|its|it is) (?:a (?:girl|boy)|twins)", "(?!i |we |you )[\\p{L}]+(?: [\\p{L}]+)? (?:proposed(?: to me)?|asked me to marry (?:him|her|them)|got (?:engaged|married|promoted|accepted)|had (?:a|the|her|their) baby|had twins|gave birth|is pregnant|is engaged|graduated)",
  // the same in Russian
  "(?:я )?(?:беременна|беременный|выхожу замуж|вышла замуж|женюсь|женился|помолвлена?|замужем)(?: за .{2,40}| на .{2,40})?", "(?:мы )?(?:беременны|помолвлены|обручились|поженились|расписались|женимся|съехались|съезжаемся|ждем (?:ребенка|малыша|двойню|мальчика|девочку))",
  "(?:я |мы )?(?:купили?|купила|продали?|продала|взяли?|взяла|завели?|завела|приютили?|приютила|сняли?|сняла) (?:(?:сво|нов|перв|наш|мо)\\p{L}+ )*(?:квартир\\p{L}|дом|машин\\p{L}|участок|дач\\p{L}|собак\\p{L}|кот\\p{L}{0,3}|кошк\\p{L}|щен\\p{L}+|ипотек\\p{L}|велосипед)",
  "(?:я )?(?:сдала?|защитила?) .{0,30}(?:экзамен\\p{L}*|егэ|огэ|сесси\\p{L}|диплом|права|диссертаци\\p{L}|зач[её]т\\p{L}*|тест\\p{L}*)", "(?:я )?(?:поступила?|закончила?|окончила?)(?: в| на)?(?: (?:университет|универ|институт|школу|вуз|колледж|магистратуру|аспирантуру|курсы|техникум|академию))?",
  "(?:я )?(?:получила?) (?:(?:сво|нов|перв)\\p{L}+ )*(?:работу|права|диплом|визу|гражданство|внж|пмж|премию|повышение|стипендию|паспорт|предложение)", "(?:я )?(?:уволилась|уволился|ушла с работы|ушел с работы|устроилась на работу|устроился на работу|вышла на пенсию|вышел на пенсию|нашла работу|нашел работу|родила|выиграла|выиграл|победила|победил|выздоровела|выздоровел|заболела|заболел|простыла|простыл|простудилась|простудился|сказала да|сказал да)",
  "меня (?:повысили|взяли(?: на работу)?|приняли(?: на работу| в .{2,30})?|выписали(?: из больницы)?|наградили)", "мне (?:одобрили|дали) (?:визу|внж|ипотеку|гражданство|стипендию|грант|премию)", "у (?:меня|нас) (?:будет |родил(?:ся|ась|ись) )(?:ребенок|малыш|мальчик|девочка|двойня|сын|дочь|дочка|внук|внучка|племянник|племянница)",
  "(?:я )?(?:подстриглась|подстригся|постриглась|постригся|покрасилась|покрасила волосы|сделала? (?:татуировку|тату|операцию)|сломала? \\p{L}+|вывихнула? \\p{L}+|бросила? (?:курить|пить))", "(?:я )?(?:пробежала?|финишировала?) (?:(?:сво|перв|пол)\\p{L}+ )*(?:марафон|полумарафон|забег|\\d+ км)",
  "(?!я |мы |ты |он |она )\\p{L}+(?: \\p{L}+)? (?:поступила?(?: в .{2,40})?|женился|женится|вышла замуж|выходит замуж|родила|беременна|сделал мне предложение|сделала мне предложение|закончила? (?:школу|институт|университет|универ))",
].map((one) => new RegExp(`^(?:${one})$`, 'u'));
/** Hard, and told as mine. */
const HARD = [
  "(?:i|we)(?:'m|'re| am| are) (?:getting |now )?(?:divorced|separated)", "i(?:'m| am) getting a divorce", "i got divorced", "(?:i|we) (?:was|were|got|have been) in(?:to)? (?:a|an) (?:car |bad |small |terrible |minor )*(?:accident|crash|car wreck)", "(?:i|we) (?:crashed|totaled|wrecked) (?:my|our|the) car", "i (?:didn't|didnt|did not) (?:get (?:it|in|the job)|pass)",
  "я (?:развожусь|развелась|развелся|в разводе)", "(?:я |мы )?(?:попала?|попали) в (?:аварию|дтп|больницу)", "(?:я )?разбила? машину", "меня (?:не взяли|не приняли|отчислили|бросили)(?: .{2,30})?", "(?:я )?не (?:поступила?|сдала?)",
].map((one) => new RegExp(`^(?:${one})$`, 'u'));

/** What is told, without the words around it; null for a question or a longer text. */
function told(typed: string): string | null {
  if (/\?\s*$/u.test(typed)) return null;
  let said = plain(typed);
  if (said.split(' ').length > 12) return null;
  said = said.replace(FIRST, '').replace(BETWEEN, ' ').replace(/\s+/gu, ' ').trim().replace(/^im /u, "i'm ").replace(/^ive /u, "i've ").replace(/^(i|we)(?:'ve| have) /u, '$1 ').replace(/ (?:to|for|at|with|from|in|on|по|на|в|с|за|из)$/u, '');
  return !said || ASKS.test(said) ? null : said;
}
/** What has happened, as it was told: good or plain news, hard news, or null when nothing is told. */
export function myNews(typed: string): 'plain' | 'hard' | null {
  const said = told(typed);
  if (!said) return null;
  const longer = ru.isCyrillic(typed) ? /^(.+?) (?:на|в|с|за|из|по) .+$/u.exec(said)?.[1] : /^(.+?) (?:in|at|with|for|from|on|named|called|and) .+$/u.exec(said)?.[1];
  const is = (all: RegExp[]) => all.some((one) => one.test(said) || (!!longer && one.test(longer)));
  return is(HARD) ? 'hard' : is(NEWS) ? 'plain' : null;
}
/** News to be glad about: "I need urgent help" has no place under it. What may be either, "I'm pregnant" or "I quit", keeps it. */
const GLAD = /(?<!\p{L})(?:engaged|married|hired|promoted|accepted|raise|promotion|scholarship|graduated|diploma|citizenship|green card|bought|adopted|tied the knot|eloped|said yes|proposed|asked me to marry|passed|aced|marathon|triathlon|race|won|girl|boy|twins|baby|gave birth|puppy|kitten|dog|cat|keys|job|cancer free|помолвлен\p{L}*|обручились|замуж\p{L}*|жен(?:юсь|ился|имся|ится)|поженились|расписались|съехались|съезжаемся|купил\p{L}*|завел\p{L}*|взял[аи]?|приютил\p{L}*|сдал\p{L}*|защитил\p{L}*|поступил\p{L}*|окончил\p{L}*|закончил\p{L}*|получил\p{L}*|повысили|взяли|приняли|выписали|наградили|одобрили|дали|родил\p{L}*|предложение|пробежал\p{L}*|финишировал\p{L}*)(?!\p{L})/u;
export const gladNews = (typed: string): boolean => myNews(typed) === 'plain' && GLAD.test(told(typed) ?? '');
/** Whether a reply is a line of mine that has told it already, in the same words. */
export function toldBefore(typed: string, reply: Reply): boolean {
  if (reply.kind !== 'answer') return reply.kind !== 'unknown';
  const said = (told(typed) ?? '').split(' ').filter((word) => word.length > 2 && !/^(?:have|that|этой|меня|мне|the|our|мой|моя|мою)$/u.test(word));
  const mine = reply.from !== 'chats' || /(?<!\p{L})I wrote|мои слова/u.test(reply.say);
  return mine && said.length > 0 && strongIn(said, reply.say) === said.length;
}
