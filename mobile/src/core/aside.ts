// "Why did I leave my job?" was answered with "i quit sugar until lunch", "When did I move?" with "i moved the chair again", "Was I sick?"
// with "sick beat": the line has the question's word and is about something else. A figure of speech ("the cat is out of the bag") says
// nothing about a cat, and what is asked about ("my favorite book", "my hardest year", "want to sail") has to be in the line. When such a
// line was the answer, the question is asked again without the lines of that kind.
//
// In English and Russian. Phone-only.

import { sameJobs } from './again.ts';
import { sameChats, stem, words, type Entry } from './ask.ts';
import { kinOf } from './kin.ts';
import { MEANING, OWN, type LeadLife, type Reply } from './lead.ts';
import { asksSecret, HELD, holdsSecret, tellsSecret } from './secret.ts';
import { SAYS_NOTHING } from './weakly.ts';
import { isCyrillic } from './words.ts';

const S = '(?<![\\p{L}\\p{N}])';
const E = '(?![\\p{L}\\p{N}])';
const re = (body: string) => new RegExp(`${S}(?:${body})${E}`, 'iu');
const MY = "(?:my|the|this|that|your|his|her|our|their|an?)";

/** Figures of speech, with a thing in them that isn't there. */
const FIGURES = new RegExp(`${S}(?:${[
  // English
  "cat(?:['’]s| is| was)? out of the bag|cat got (?:my|your) tongue|raining cats and dogs|curiosity killed the cat|sick as a dog|dog days|(?:hot|corn) dogs?|dog tired|dogs? ate my homework|let sleeping dogs lie",
  "piece of cake|icing on the cake|takes? the cake|bread and butter|spill(?:ed|ing)? the (?:beans|tea)|cup of tea|cry(?:ing)? over spilled milk|couch potato|big cheese|apple of my eye|bad apple|in a nutshell|food for thought",
  "sick (?:beats?|tricks?|moves?|burn|riff|solo|of|and tired)|under the weather|dead(?:ly)? (?:tired|end|line|lines|serious|wrong|weight|last|heat|sea|on my feet)|dying (?:of (?:laughter|boredom|curiosity|heat|cold|thirst|hunger)|to|for (?:a|an|some))|died (?:laughing|inside|of (?:laughter|boredom|embarrassment|cringe))|to die for|kill(?:ed|ing) (?:me|it|time|two birds)|over my dead body|a killer",
  "break a leg|cost(?:s)? an arm and a leg|cold feet|pulling (?:my|your) leg|heart ?burn|heart of (?:gold|stone|the matter)|by heart|heart to heart|head over heels|heads up|off the top of my head|butterflies in my stomach|cold shoulder|sweet tooth|by the skin of|all ears|on my mind",
  "born (?:tired|ready|yesterday|lucky|hungry|this way|to (?:be|run|shop|nap|sleep))|pregnant with (?:ideas?|meaning|possibilit\\p{L}+)|food baby|married to (?:my|the) (?:job|work|phone|desk)|(?:could|would|will|gonna|wanna|might) marry (?:this|that|the|these|a)|divorced from (?!(?:him|her|tom)(?!\\p{L}))\\p{L}+",
  `r[au]n (?:for|after) ${MY} (?:bus|tram|train|metro|subway|ferry|phone|door|bathroom|toilet)|r[au]n(?:ning)? (?:late|out|into|errands|low|over|away with|on (?:coffee|fumes|empty)|the (?:dishwasher|washer|laundry|bath|numbers|update))|(?:swim|swam|swum|swimming|drown|drowned|drowning) in (?!(?:the|a|my) (?:sea|ocean|lake|river|pool|bay|pond)|cold|warm|open|salt)\\p{L}+|(?:fly|flew|flying|sail|sailed|sailing) through (?!the (?:air|clouds|storm|bay))\\p{L}+|time flies|flying colors|flight mode|on the fly|jump(?:ed)? (?:the gun|to conclusions|ship)|walk in the park|cake ?walk|walk of shame|climbing the walls`,
  "trip hazard|(?:power|ego|guilt|head) trip|tripped over|school of (?:life|thought|hard knocks)|old school|broken record|broke the (?:ice|internet|bank)|blood orange|baby (?:brother|sister|bro|sis|carrots?|steps|blues|spinach|wipes|powder|corn|potatoes)|sister act|wedding (?:cake|crashers) (?:show|again)|elephant in the room|high pressure, low|moving on|on the move|good move|move fast|smart move|bank holiday|money comes and goes",
  "allergic to (?:stairs|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|mornings?|people|exercise|work|cleaning|meetings?|emails?|sports?|running|effort|math|nonsense|drama|adulting|the gym|cardio)|last year called|wants? its [\\p{L} ]+ back|just kidding|jk|not really lol|said no one ever|in my dreams|my alter ego",
  // Russian
  "первый блин(?: всегда)? комом|проще пареной репы|объелась груш|белены объел\\p{L}+|как сыр в масле|чайник(?:ом)? со свистком|каша в голове|заварил\\p{L}* кашу|изюминк\\p{L}+|(?:медвежья )?услуга медвежья",
  "(?:крепкого |и )?здоровья (?:тебе|вам|вашей|всем|крепкого)|крепкого здоровья|на глаз(?!\\p{L})|кот (?:уч[её]ный|наплакал|в мешке)|кота? за хвост|чёрная кошка пробежала|черная кошка пробежала|собаку съел\\p{L}*|(?:вот )?где собака зарыта|как собака (?:устал\\p{L}*|голодн\\p{L}+|на сене)|собачий холод|развелось (?:тут|здесь|их|же)?(?: ?\\p{L}+)?|развел\\p{L}+ (?:руками|костер|кост[её]р|суп|краску|болтовню|бардак)|развод(?:ы|ов|ами)? (?:мостов|на деньги|на стекле)",
  "(?:умер\\p{L}+|умира\\p{L}+|помира\\p{L}+|сдох\\p{L}*|чуть не умер\\p{L}*) (?:со|от) (?:смеху|смеха|скуки|жары|голода|любопытства|стыда|холода)|м[её]ртв\\p{L}+ (?:час|сезон|тих\\p{L}+|петл\\p{L}+)|до смерти (?:устал\\p{L}*|надоел\\p{L}*|хоч\\p{L}+)|убит\\p{L}* (?:горем|день|вечер)|убил\\p{L}* (?:время|день|вечер|час|два часа)",
  "мама дорогая|мамочки|мать честная|батюшки|каток переехал|переехал\\p{L}* (?:меня|мой|мою|день|каток|трамвай)|(?:адрес )?слон\\p{L}* в комнате|работа не волк|школа жизни|свадебный торт|замужем за работой|женат на работе|беременн\\p{L}+ (?:идеями|идеей)|рожд[её]нн\\p{L}+ (?:уставш\\p{L}+|ползать)|родил\\p{L}+ (?:уставш\\p{L}+|идею|мысль|ленив\\p{L}+|в рубашке)",
  "бег\\p{L}* (?:за|на|к) (?:трамва\\p{L}+|автобус\\p{L}*|метро|электричк\\p{L}+|маршрутк\\p{L}+|поезд\\p{L}*)|бег\\p{L}* по (?:делам|кругу|потолку)|пробежал\\p{L}* глазами|(?:плава\\p{L}+|тону|тон\\p{L}+|утону\\p{L}+) в (?!(?:море|океане|озере|реке|бассейне|пруду|холодной|т[её]плой|л[её]дяной)(?!\\p{L}))\\p{L}+|пролет\\p{L}+ (?:день|неделя|месяц|год|мимо)|время лет\\p{L}+|авиарежим",
  "сломал\\p{L}* (?:голову|язык|систему)|голова полна|разбил\\p{L}* (?:сердце|лампу)|сердце просит|болит душа|высокое давление на|давление высокое, кофе|аллергия на (?:лестниц\\p{L}+|понедельник\\p{L}*|людей|работу|глупость)|шучу|шутка юмора|прикол",
].join('|')})${E}`, 'giu');

const text_ = (text: string) => text.toLowerCase().replace(/[’‘]/gu, "'").replace(/ё/gu, 'е');
const list = (all: string) => all.split(' ');

/** What a thing is called by, and what else a line about it says. */
const GROUPS = [
  list('show shows series tv season episode netflix сериал сериалы сериала'), list('movie movies film films cinema фильм фильмы фильма кино'), list('book books novel novels read reading author книга книги книгу книг роман читаю читала читал'),
  list('song songs track music band album singer песня песни песню песен музыка группа трек'), list('food dish meal meals recipe eat eating restaurant еда блюдо блюда рецепт ем'), list('drink drinks tea coffee wine cocktail напиток чай кофе вино'),
  list('color colors colour colours shade цвет цвета'), list('place places city cities town country spot место места город города страна'), list('game games sport игра игры спорт'), list('holiday holidays christmas праздник праздники рождество'),
  list('person people friend human человек люди друг подруга'), list('animal animals cat dog pet животное кот кошка собака'),
];
const group = (word: string): Set<string> => new Set([stem(word), ...(MEANING.get(stem(word)) ?? []), ...(GROUPS.find((one) => one.includes(word)) ?? []).map((one) => stem(one))]);

const FAVORITE = /(?<!\p{L})(?:fav(?:ou?rite)?s?|любим(?:ый|ая|ое|ые|ую|ого|ой|ых))(?!\p{L})/iu;
const FAVORITE_OF = /(?<!\p{L})(?:fav(?:ou?rite)?|любим(?:ый|ая|ое|ые|ую|ого|ой|ых)) (\p{L}+)/iu;
const MOST = '(?:hardest|worst|best|happiest|saddest|busiest|easiest|toughest|craziest|longest|shortest|coldest|hottest|quietest|loneliest|richest|сам(?:ый|ая|ое|ую|ые) \\p{L}+|худш(?:ий|ая|ее|ую)|лучш(?:ий|ая|ее|ую))';
const MOST_OF = new RegExp(`(?<!\\p{L})${MOST} (year|month|week|day|trip|vacation|winter|summer|night|job|thing|год|месяц|неделя|неделю|день|поездка|поездку|отпуск|зима|зиму|лето|ночь|работа|работу)(?!\\p{L})`, 'iu');
const IS_MOST = new RegExp(`(?<!\\p{L})${MOST}(?!\\p{L})|(?<!\\p{L})(?:hard|worst?|best|трудн\\p{L}+|тяж[её]л\\p{L}+|худш\\p{L}+|лучш\\p{L}+)(?!\\p{L})`, 'iu');
const MONTHS = /(?<!\p{L})(?:january|february|march|april|may|june|july|august|september|october|november|december|январ|феврал|март|апрел|ма[йея]|июн|июл|август|сентябр|октябр|ноябр|декабр)/iu;

const LEAVE_JOB = re("(?:leave|left|leaving|quit|quitting)(?: \\p{L}+){0,4} (?:job|jobs|work|office|company)|(?:job|work) did i (?:leave|quit)|(?:уволил\\p{L}*|увольн\\p{L}+)|уш(?:[её]л|ла) (?:\\p{L}+ ){0,3}(?:работы|компании|офиса)|(?:бросил\\p{L}*|сменил\\p{L}*) (?:\\p{L}+ )?работу");
const LEFT = re('quit|quits|quitting|left|leave|leaving|бросил\\p{L}*|бросаю|уш(?:[её]л|ла)');
const A_JOB = re("jobs?|work|working|office|studio|company|firm|agency|shop|store|school|hospital|team|notice|boss|manager|colleagues?|coworkers?|career|position|role|resign\\p{L}*|contract|shift|работ\\p{L}+|офис\\p{L}*|студи\\p{L}+|компани\\p{L}+|фирм\\p{L}+|начальни\\p{L}+|коллег\\p{L}*|должност\\p{L}+|заявлени\\p{L}+");
const LEFT_THING = re(`(?:quit|quitting) (?:sugar|coffee|caffeine|smoking|drinking|alcohol|meat|gluten|dairy|bread|chess|yoga|running|dieting|trying|asking|counting|complaining|worrying|instagram|facebook|twitter|tiktok|social media|(?:the|my|this) (?:gym|app|game|diet|show|series|book|group|chat|class|course|habit))|(?:left|leaving|leave) (?:early|late|(?:${MY} )?(?:house|home|party|keys?|phone|umbrella|bag|wallet|laptop|charger|lights?|stove|oven|door|window|message|comment|note|dinner|lunch|bar|restaurant|movie|store|him|her|it|on read|town|city))|бросил\\p{L}* (?:курить|пить|сахар|кофе|чат|зал|сериал|книгу|диету)|уш(?:[её]л|ла) (?:спать|домой|гулять|рано|поздно|из (?:дома|гостей|чата|бара|кафе|магазина))`);

const MOVE = /(?<!\p{L})(?:did|have|had|do|was|were|will|when|since) (?:\p{L}+ ){0,3}(?:move|moved|moving)(?!\p{L}| (?:the|a|an|my|our|his|her|it|this|that)(?!\p{L}))/iu;
const MOVED_THING = re("mov(?:e|ed|ing) (?:(?:the|a|an|my|our|his|her|this|that|some|one|two) (?!(?:things?|stuff|boxes|books|belongings|life|lives|family|whole|entire|last|rest)(?!\\p{L}))\\p{L}+|it|this|that|closer|over|up|aside|forward|around|fast|slowly|on)");
const HOME_TOO = re('in(?:to)?|house|apartment|home|city|town|country|to \\p{Lu}\\p{L}+|rent|lease|keys');

const WANT_TO = /(?<!\p{L})(?:want|wanted|hope|hoped) to (\p{L}+)|(?<!\p{L})(?:хочу|хочет|хотел\p{L}*|мечта\p{L}+) (?:ли )?(?:я )?(?:еще |ещё |по-прежнему |все еще )?(\p{L}+ть(?:ся)?)(?!\p{L})/iu;
const WANTS = /(?<!\p{L})(?:want|wanted|wanna|wish|hope|dream\p{L}*|хочу|хочется|хотел\p{L}*|мечта\p{L}+)(?!\p{L})/iu;

const WHOM_LOST = /^(?:who|whom|кого|кто)(?!\p{L}).{0,30}(?<!\p{L})(?:lose|lost|потерял\p{L}*)(?!\p{L})/iu;
const LOST = /(?<!\p{L})(?:lost|lose|losing|потерял\p{L}*|теряю)(?!\p{L})\s*((?:\p{L}+\s*){0,3})/iu;
const SOMEBODY = re('him|her|them|friends?|friendship|bab(?:y|ies)|child|kid|cat|dog|pet|puppy|kitten|touch|someone|somebody|его|е[её]|их|друг\\p{L}*|подруг\\p{L}*|ребенк\\p{L}*|кот\\p{L}*|кошк\\p{L}*|собак\\p{L}*');

const WHEN_GOT = /^when did (?:i|we) (?:first |last |finally )?(get|buy|adopt|start|begin) (?:(?:my|our|the|a|an) )?((?:\p{L}+ ?){1,3})$/iu;
const GOT = /(?<!\p{L})(?:got|get|getting|gotten|new|bought|buy|adopt\p{L}*|brought|bring|picked up|pick up|arrived?|came home|come home|welcome|meet|rescued?|found|gave|given|gift|delivered|received?|receiving|obtain(?:ed)?|issued|approved|granted|collected|won|earned|ordered|signed|rent(?:ed|ing)?|borrowed|finally|first (?:day|time))(?!\p{L})/iu;

type Aside = (text: string) => boolean;

/** What says nothing of what is asked, for a question. `own`: the lines of mine. */

const SECRETS = new Map<string, boolean>();
/** The same as `holdsSecret`, read once for each line: a question whose answer quotes such a line reads all of mine for it. */
function hasSecret(text: string): boolean {
  let its = SECRETS.get(text);
  if (its === undefined) {
    if (SECRETS.size > 50000) SECRETS.clear();
    SECRETS.set(text, (its = holdsSecret(text)));
  }
  return its;
}

/** How many words of the thing asked about each line has, for the last thing asked about. */
let COUNTED = { of: '', n: new Map<string, number>() };

export function aside(question: string, own: () => Entry[]): Aside {
  const asked = text_(question).replace(/[^\p{L}\p{N}'\s-]+/gu, ' ').replace(/\s+/gu, ' ').trim();
  const about = [...new Set(words(asked))].filter((word) => !SAYS_NOTHING.has(word) && !/^\d+$/u.test(word));
  const rules: Aside[] = [];
  if (about.length) {
    const figures = new Set([...asked.matchAll(FIGURES)].map(([one]) => one));
    rules.push((text) => {
      if (!onlyAFigure(text)) return false; // most lines have none, and that is known from the first question on
      const said = text_(text);
      const plain = said.replace(FIGURES, (one) => (figures.has(one) ? one : ' '));
      if (plain === said) return false;
      const rest = new Set(words(plain));
      return !about.some((word) => rest.has(word) || [...(MEANING.get(word) ?? [])].some((other) => rest.has(other)));
    });
  }
  // a note with a password in it comes up only when it is asked for
  if (!asksSecret(asked)) rules.push((text) => hasSecret(text) && !words(text_(text)).some((word) => about.includes(word)));
  // "our first date" is no "due date"
  if (/(?<!\p{L})(?:first|last|next|our) dates?(?!\p{L})/u.test(asked)) rules.push((text) => /(?<!\p{L})(?:due|expiration|expiry|release|start|end|closing|court|save the) dates?(?!\p{L})/iu.test(text));
  if (LEAVE_JOB.test(asked)) rules.push((text) => LEFT.test(text) && LEFT_THING.test(text) && !A_JOB.test(text));
  if (MOVE.test(asked)) rules.push((text) => MOVED_THING.test(text) && !HOME_TOO.test(text));
  const favorite = FAVORITE_OF.exec(asked)?.[1];
  if (favorite && !['thing', 'things', 'one', 'ones', 'of', 'is'].includes(favorite)) {
    const its = group(favorite);
    rules.push((text) => FAVORITE.test(text) && !words(text).some((word) => its.has(word)));
  }
  const unit = MOST_OF.exec(asked)?.[1];
  if (unit) {
    const its = group(unit);
    const dated = /^(?:year|год)$/u.test(unit) ? /(?<!\d)(?:19|20)\d\d(?!\d)/u : /^(?:month|месяц)$/u.test(unit) ? MONTHS : null;
    rules.push((text) => (unit !== 'thing' || /(?<!\p{L})(?:always|every|is|are)(?!\p{L})/iu.test(text)) && IS_MOST.test(text) && !words(text).some((word) => its.has(word)) && !dated?.test(text));
  }
  const [, en, russian] = WANT_TO.exec(asked) ?? [];
  const verb = en ?? russian;
  if (verb && !['do', 'be', 'have', 'get', 'делать', 'быть'].includes(verb)) {
    const its = new Set(asked.slice(asked.indexOf(verb)).split(' ').flatMap((word) => words(word)).filter((word) => !SAYS_NOTHING.has(word)).flatMap((word) => [word, ...(MEANING.get(word) ?? [])]));
    if (its.size) rules.push((text) => WANTS.test(text) && !words(text).some((word) => its.has(word)));
  }
  if (WHOM_LOST.test(asked)) rules.push((text) => {
    const lost = LOST.exec(text);
    return !!lost && !SOMEBODY.test(lost[1]) && !/(?:^|\s)\p{Lu}/u.test(lost[1]) && !(lost[1].match(/\p{L}+/gu) ?? []).some((word) => kinOf(word) !== null);
  });
  const [, how, what] = WHEN_GOT.exec(asked) ?? [];
  if (what) {
    const its = [...new Set(words(what))].filter((word) => !SAYS_NOTHING.has(word));
    // each line is asked three times here, and all of it once more for the answer (quotesAside): its words are the slow part
    if (COUNTED.of !== its.join(' ')) COUNTED = { of: its.join(' '), n: new Map() };
    const counted = COUNTED.n;
    const has = (text: string): number => {
      let n = counted.get(text);
      if (n === undefined) { const said = new Set(words(text)); counted.set(text, (n = its.filter((word) => said.has(word)).length)); }
      return n;
    };
    // the line that tells of it is there: the others that only name the thing are not when it began
    const begins = (text: string) => has(text) === its.length && (/^(?:start|begin)$/iu.test(how) || GOT.test(text));
    if (its.length && (its.length > 1 || !/^(?:start|begin)$/iu.test(how)) && own().some(({ text }) => begins(text))) rules.push((text) => has(text) > 0 && !begins(text));
  }
  return (text) => rules.some((rule) => rule(text));
}

/** The lines an answer quotes. */
const quoted = (say: string): string[] => [...say.matchAll(/“([^”]+)”|«([^»]+)»|I wrote: ([^“].*)$/gu)].map(([, a, b, c]) => a ?? b ?? c);
/** What somebody said is told by any line of theirs: "what did leo say in summer". */
const WHAT_SAID = /^(?:what (?:did|does|has) .{1,40} (?:say|said|write|wrote|text|texted)|что .{0,40}(?:сказал|говорил|писал|написал)[аи]?)(?: |[?]|$)/iu;
const FROM_LINES = new Set(['note', 'diary', 'post', 'mine', 'chats', 'others']);

/** The same life without the lines that only share a word with the question, when one of them was the answer; null when none was. */
export function withoutAsides(question: string, reply: Reply, life: LeadLife): LeadLife | null {
  if (WHAT_SAID.test(question)) return null;
  if (reply.kind !== 'answer' || !FROM_LINES.has(reply.from)) return null;
  const said = quoted(reply.say);
  if (!said.length) return null;
  const isAside = aside(question, () => life.found.filter(({ kind }) => OWN.has(kind)));
  if (!said.some(isAside)) return null;
  const kept = life.found.filter((entry) => !OWN.has(entry.kind) || !isAside(entry.text));
  sameChats(life.found, kept);
  sameJobs(life.found, kept);
  return { ...life, found: kept };
}
/** What is kept of each line of mine for this, read while the page is open (readahead.ts). */
export function* readAsides(found: Entry[]): Generator<void, void> {
  let n = 0;
  for (const { kind, text } of found) {
    if (!OWN.has(kind)) continue;
    onlyAFigure(text);
    hasSecret(text);
    if (++n % 25 === 0) yield;
  }
}
/** Whether an answer still quotes such a line, from a chat. */
export const quotesAside = (question: string, reply: Reply, life: LeadLife): boolean =>
  !WHAT_SAID.test(question) && reply.kind === 'answer' && FROM_LINES.has(reply.from) && quoted(reply.say).some(aside(question, () => life.found.filter(({ kind }) => OWN.has(kind))));

/** What else a question can name that has a number of its own, and "what do I know about my apartment", which asks for all of it. */
const NAMES_ONE = /(?<!\p{L})(?:passports?|ssn|social security|tax id|licen[cs]es?|accounts?|iban|routing|keys?|combinations?|safe|seed|vpn|tokens?|numbers?|phones?|parcel|package|tracking|orders?|what do i (?:know|have) about|паспорт\p{L}*|инн|снилс|права|сч[её]т\p{L}{0,2}|ключ\p{L}{0,3}|комбинаци\p{L}+|сейф\p{L}{0,2}|впн|токен\p{L}{0,2}|номер\p{L}{0,3}|телефон\p{L}{0,2}|посылк(?:а|и|у|е|ой)|заказ\p{L}{0,2}|что я знаю о)(?!\p{L})/iu;
/** A password or a number that wasn't asked for: "what did I write about the cottage" says that the line is there, and not what stands in it.
 * The day it is from has the words, a tap further. */
export function unaskedSecret(question: string, reply: Reply): Reply {
  if ((reply.kind !== 'answer' && reply.kind !== 'unknown') || asksSecret(question) || NAMES_ONE.test(question)) return reply;
  const open = ({ text }: Entry) => !tellsSecret(text);
  const rest = reply.rest.every(open) ? reply.rest : reply.rest.filter(open);
  if (reply.kind === 'unknown') return rest === reply.rest ? reply : { ...reply, rest };
  const lines = reply.lines.every(open) ? reply.lines : reply.lines.filter(open);
  const { full, ...others } = reply;
  let { say } = reply;
  if (tellsSecret(say)) {
    const held = isCyrillic(question) ? 'что-то с паролем или кодом' : HELD;
    for (const one of quoted(say)) if (tellsSecret(one)) say = say.replace(one, () => held);
    // the word in the message and the password in the answer to it
    if (tellsSecret(say)) for (const one of quoted(say)) say = say.replace(one, () => held);
    if (tellsSecret(say)) say = held;
  }
  return say === reply.say && lines === reply.lines && rest === reply.rest && !(full && tellsSecret(full)) ? reply : { ...others, ...(full && !tellsSecret(full) ? { full } : {}), say, lines, rest };
}

/** Whether a line is only a figure of speech or a joke, for what I'd read as a good day. */
const FIGURES_IN = new Map<string, boolean>();
export function onlyAFigure(text: string): boolean {
  let its = FIGURES_IN.get(text);
  if (its === undefined) {
    if (FIGURES_IN.size > 50000) FIGURES_IN.clear();
    FIGURES.lastIndex = 0;
    FIGURES_IN.set(text, (its = FIGURES.test(text_(text))));
    FIGURES.lastIndex = 0; // or the next question would be read from the middle
  }
  return its;
}
