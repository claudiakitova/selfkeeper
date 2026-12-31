// How it went last time: "How will a new job go?" is answered by how the last one went, from my own lines of that time and
// my moods in the months after it, never by a guess about this one. "How did it go last time I moved?", "What was it like
// last time in Lisbon?" and "What happened last time I changed jobs?" get the same answer. In English and Russian.
//
// What happened comes from what the app reads already: my notes, diary and posts, LinkedIn, the homes I typed, trips and
// the calendar. A parting, an illness or a loss is never told as "last time". A time I handle with care stays closed unless
// the question names its year, and nobody who has died or whom I keep out is brought up. A thing that isn't here gets no
// answer from this file: the question goes on to the others. Birthdays are in party.ts, and "How long have I had Pixel?"
// in since.ts.
//
// Phone-only.

import { asking, careHidden, linesWith, timesIn, words, type Entry, type Marks, type Time } from './ask.ts';
import { fine } from './coming.ts';
import { addDays, joined, MONTH_NAMES, monthTitle, when } from './dates.ts';
import { everyTime } from './events.ts';
import { NEVER } from './future.ts';
import { daysBetween, FIRST_DAY, firstDay, from1, JOB_BEGAN, namesIt } from './jobday.ts';
import { kindsOf } from './kinds.ts';
import { NOT_YET } from './known.ts';
import { clip, type LeadLife, type Reply } from './lead.ts';
import { casefold } from './text.ts';
import { formsOf, them } from './whose.ts';
import { kinOf } from './kin.ts';
import { itself } from './names.ts';
import * as ru from './words.ts';

// ---------- what is asked ----------

/** `next`: about the one still to come, and `yesNo` when it asks for a yes or a no; else about the last one. `loose`: it
 * asks how one thing went without saying "last time", so only an event that is surely meant answers it. */
export type Asked = { next: boolean; yesNo: boolean; loose: boolean; /** only a job, a move, a pet or a trip may answer it: "How was Japan?" */ known?: boolean; about: string };

/** The question in small letters, with plain apostrophes, "ё" as "е", and no end mark or small talk around it. */
export const tidy = (question: string): string => question.toLowerCase().replace(/[’‘`´]/g, "'").replace(/ё/g, 'е').replace(/[\s?!.…]+$/u, '').replace(/\s*(?:\.{2,}|…|[?!;:]| [-–—]|\.(?= ))\s*/gu, ', ').replace(/(?<!\p{L})(what|how|that)s(?!\p{L})/gu, "$1's").replace(/ w\/? /gu, ' with ').replace(/\s+/g, ' ').trim()
  .replace(/^(?:(?:so|and|but|well|ok|okay|hey|hi|also|now|please|tell me|i wonder|а|и|ну|так|слушай|скажи|интересно),? )+/u, '')
  .replace(/(?:,? (?:do you think|you think|think|for me|then|please|this time|next time|again|как думаешь|думаешь|для меня|в этот раз|опять|снова))+$/u, '');

const GOES = '(?:go|be like|be|turn out|work out|play out|feel like|feel|look like|end)';
const HARD = '(?:(?:so|very|really|too|that|super|as) )*(?:hard|tough|difficult|easy|easier|harder|good|great|bad|ok|okay|fine|alright|all right|fun|stressful|scary|weird|strange|awkward|boring|exciting|exhausting|tiring|nice|terrible|awful|horrible|rough|painful|worth it|a mistake|a good idea|a bad idea|a disaster|a success|a mess|a nightmare|hell|better|worse|different|the same|like last time)';
const WHEN = "(?:when|if|once|after|before|while|to|for|with|at|in|on|during|from|of|about|by)";
/** Each reads the thing asked about in its first group. A pattern with `yes` asks for a yes or a no. */
const NEXT: { re: RegExp; yes?: true }[] = [
  { re: new RegExp(`^how(?:'ll| will| would) (?:it|things|that|everything|stuff|life|all) (?:all )?${GOES} (?:${WHEN} )+(?:(?:i|we|me|us) )?(.+)$`, 'u') },
  { re: new RegExp(`^how(?:'s| is| are|s) (?:it|things|everything|life) (?:going to|gonna) ${GOES} (?:${WHEN} )+(?:(?:i|we) )?(.+)$`, 'u') },
  { re: new RegExp(`^how(?:'ll| will| would) (.+?) ${GOES}$`, 'u') },
  { re: new RegExp(`^how(?:'s| is| are|s) (.+?) (?:going to|gonna) ${GOES}$`, 'u') },
  { re: new RegExp(`^how (?:(?:'ll|will|would) i|am i (?:going to|gonna)) (?:feel|do|manage|cope|handle|deal|survive|be|like) (?:${WHEN} )*(?:(?:i|we) )?(.+)$`, 'u') },
  { re: new RegExp(`^what(?:'ll| will| would|'s| is) (?:it|things|life) (?:going to |gonna )?(?:be|feel|look) like (?:${WHEN} )*(?:(?:i|we) )?(.+)$`, 'u') },
  { re: /^what(?:'ll| will| would) (.+?) (?:be|feel|look) like$/u },
  { re: /^what(?:'s| is) (.+?) (?:going to|gonna) (?:be|feel|look) like$/u },
  { re: new RegExp(`^(?:will|would|is|'ll) it (?:going to be |gonna be |be )?${HARD} (?:${WHEN} )+(?:(?:i|we|me) )?(?:to )?(.+)$`, 'u'), yes: true },
  { re: new RegExp(`^(?:will|would) (.+?) (?:be|go|turn out|work out|feel) (?:${HARD}|well|smoothly|wrong|badly)$`, 'u'), yes: true },
  { re: new RegExp(`^(?:is|are) (.+?) (?:going to|gonna) (?:be|go|turn out|work out|feel) (?:${HARD}|well|smoothly|wrong|badly)$`, 'u'), yes: true },
  { re: /^will (.+?) (?:work out|go well|be alright)$/u, yes: true },
  { re: /^what (?:should|do|can|could|shall|must) (?:i|we) (?:expect|be ready for|prepare for|look out for|watch out for|be prepared for)(?: (?:from|with|when|at|in|on|of|after|before|about|if|for|during|once))* (?:(?:i|we) )?(.+)$/u },
  { re: /^what (?:to|should i) (?:expect|know)(?: (?:from|with|when|at|in|on|of|after|before|if|for|during|once))+ (?:(?:i|we) )?(.+)$/u },
  { re: new RegExp(`^how ${HARD} (?:will|would|is) it (?:going to |gonna )?(?:be )?(?:${WHEN} )+(?:(?:i|we|me) )?(?:to )?(.+)$`, 'u') },
  { re: new RegExp(`^how ${HARD} (?:will|would|is) (.+?) (?:(?:going to|gonna) )?be$`, 'u') },
  { re: /^will i (?:(?:even|really|ever|actually) )?(?:like|enjoy|hate|regret|manage|cope with|handle|survive|get used to|get through|struggle with|struggle at|do well at|do well in|do well on|do ok at|do okay at|be ok at|be okay at|be ok with|be ok after|be okay after|fit in at|settle in at|adapt to) (.+)$/u, yes: true },
  { re: new RegExp(`^is (\\p{L}{2,}ing(?: .+?)?) ${HARD}$`, 'u'), yes: true },
  { re: /^what (?:happens|will happen|is going to happen|could happen) (?:when|if|once|after) (?:i|we) (.+)$/u },
  { re: /^should i (?:be|feel) (?:worried|nervous|scared|excited|afraid) (?:about|of|for) (.+)$/u, yes: true },
  { re: /^am i ready (?:for|to) (.+)$/u, yes: true },
  { re: /^(.+?),? (?:(?:so|and) )?(?:how will (?:it|that|this) (?:go|be|feel)|how(?:'s| is) (?:it|that|this) (?:going to|gonna) (?:go|be)|what (?:to|can i|should i|do i) expect|what(?:'ll| will) (?:it|that) be like|what(?:'s| is) it (?:going to|gonna) be like)$/u },
  { re: new RegExp(`^(.+?),? will (?:it|that|this) (?:be|go) (?:${HARD}|well|smoothly)$`, 'u'), yes: true },
  { re: /^как (?:все|это|оно|всё) (?:пройдет|пойдет|сложится|будет)[, ]+(?:(?:когда|если|с|со|на|в|во|после|при) )+(?:(?:я|мы) )?(.+)$/u },
  { re: /^как (?:(?:у меня|там) )?(?:пройдет|пройдут|пойдет|пойдут|сложится|сложатся|будет|будут) (.+)$/u },
  { re: /^как (.+?) (?:пройдет|пройдут|пойдет|сложится|будет)$/u },
  { re: /^каково (?:(?:мне|это) )*(?:будет)?[, ]+(.+)$/u },
  { re: /^как(?:им|ой|ая|ое|ие|ими) (?:будет|будут|окажется) (.+)$/u },
  { re: /^чего (?:(?:мне|стоит|нам) )*(?:ждать|ожидать) (?:(?:от|на|в|во|после|при|когда|если|с) )*(?:(?:я|мы) )?(.+)$/u },
  { re: /^что (?:меня|нас) (?:ждет|ожидает) (?:(?:от|на|в|во|после|при|когда|если|с|со) )+(?:(?:я|мы) )?(.+)$/u },
  { re: /^что (?:будет|случится|произойдет)[, ]+(?:когда|если|после) (?:(?:я|мы) )?(.+)$/u },
  { re: /^будет ли (?:мне )?(?:(?:очень|слишком|так) )?(?:тяжело|трудно|сложно|легко|страшно|хорошо|плохо|нормально|весело|скучно) (?:(?:в|на|с|во|после|при) )*(.+)$/u, yes: true },
  { re: /^(?:(?:очень|слишком) )?(?:тяжело|трудно|сложно|легко|страшно|хорошо|плохо|весело|скучно) (?:ли )?(?:(?:мне|это) )*будет (?:(?:в|на|с|во|после|при) )*(.+)$/u, yes: true },
  { re: /^(?:будет ли )?(.+?) (?:будет )?(?:(?:очень|таким|такой) )?(?:тяжел|трудн|сложн|легк|удачн|хорош|плох|веселы?|скучн)(?:ым|ой|им|ей|ыми|ими)$/u, yes: true },
  { re: /^(.+?) (?:пройдет|пойдет) (?:хорошо|нормально|гладко|легко|удачно|тяжело|плохо)$/u, yes: true },
  { re: /^(?:хорошо|нормально|гладко|легко|удачно|тяжело) (?:ли )?(?:пройдет|пойдет) (.+)$/u, yes: true },
  { re: /^(?:мне )?понравится (?:ли )?(?:мне )?(?:(?:на|в|во) )?(.+)$/u, yes: true },
  { re: /^(?:как )?(?:я )?(?:справлюсь|привыкну)(?: ли)?(?: я)? (?:с|со|к|на|в) (.+)$/u, yes: true },
  { re: /^как я (?:перенесу|переживу) (.+)$/u },
  { re: /^(.+?),? (?:как (?:это|все|оно) (?:пройдет|будет)|чего (?:мне )?ждать)$/u },
];
/** The last one, asked in so many words. */
const LAST_TIME = "(?:the |my |our )?(?:very )?last time(?: that)?";
const LAST: { re: RegExp; loose?: true; last?: true; known?: true }[] = [
  { re: new RegExp(`^${LAST_TIME} (?:(?:i|we|i'd|i had|in|at|on|with) )*(.+?),? (?:how (?:did it go|was it|did that go)|what (?:happened|was it like))$`, 'u') },
  { re: new RegExp(`^(?:how|what) (?:did|was|were|is) (?:it|that|things|everything|i|we|life) (?:(?:go|be|like|feel|do|happen|manage|cope|write|say|think|post|note|end) )*(?:for me )?${LAST_TIME},? (?:(?:i|we|i'd|i had|in|at|on|with|when) )*(.+)$`, 'u') },
  { re: new RegExp(`^(?:what|how) (?:happened|went)(?: (?:to me|down))? ${LAST_TIME},? (?:(?:i|we|i'd|in|at|on|with|when) )*(.+)$`, 'u') },
  { re: new RegExp(`^(.+?),? (?:(?:so|and) )?(?:how (?:did (?:it|that) go|was (?:it|that))|what (?:happened|was it like)|was (?:it|that) ${HARD}) ${LAST_TIME}$`, 'u') },
  { re: new RegExp(`^when (?:was|is) ${LAST_TIME} (?:i|we) (.+)$`, 'u'), loose: true, known: true },
  { re: new RegExp(`^(?:(?:what|how) about |about )?${LAST_TIME} (?:i|we|in|at|with) (.+)$`, 'u') },
  { re: new RegExp(`^how (?:did|was|were) (.+?)(?: go| like)? ${LAST_TIME}$`, 'u') },
  { re: /^what (?:was|were) (?:my|the|our) (?:last|previous|latest) (.+?) like$/u, last: true },
  { re: /^how (?:did|was|were) (?:my|the|our) (?:last|previous|latest) (.+?)(?: go| turn out| work out)?$/u, last: true },
  { re: /^how did (.+?) (?:go|turn out|work out|feel)$/u, loose: true },
  { re: new RegExp(`^(?:was|were) it ${HARD} (?:to|when i|when we|after i|at|in|with) (.+)$`, 'u'), loose: true, known: true },
  { re: new RegExp(`^(?:was|were|did) (.+?) (?:${HARD}|go well|go ok|go okay|go badly|get better|get easier)$`, 'u'), loose: true, known: true },
  { re: /^did (?:it|things|life) (?:get|become|go) (?:better|easier|worse|harder|well) (?:after|when|once) (?:i|we) (.+)$/u, loose: true, known: true },
  { re: /^how long did it take (?:me |us )?(?:to|until|till|before) (?:(?:i|we) )?(?:feel|felt|get|got|settle|settled|adjust|adjusted|adapt|adapted|be|was|were|like|liked|calm|recover)(?!\p{L}).*? (?:in|into|at|to|after|with) (.+)$/u, loose: true, known: true },
  { re: /^((?:my |the )?first (?:day|days|week|weeks|month|months) (?:at|in|with|of|on) .+)$/u, loose: true, known: true },
  { re: /^how (?:was|were) (.+)$/u, loose: true, known: true },
  { re: /^what (?:was|were) (.+?) like$/u, loose: true, known: true },
  { re: /^(?:how|what) (?:was it|did (?:it|things|that) go|were things)(?: like)? (?:when (?:i|we)|to|after (?:i|we)) (.+)$/u, loose: true },
  { re: /^как (?:(?:все|это|оно|у меня) )*(?:было|прошло|пошло|сложилось|получилось|прошел|прошла|прошли) в прошлый раз[, ]+(?:(?:когда|я|мы|в|во|на|с|со|при) )*(.+)$/u },
  { re: /^что (?:(?:со мной|у меня|там) )*(?:было|случилось|произошло|вышло) в прошлый раз[, ]+(?:(?:когда|я|мы|в|во|на|с|со|при) )*(.+)$/u },
  { re: /^(?:как (?:(?:все|это) )?было )?(?:в |за )?(?:прошлый|последний) раз[, ]+когда (?:(?:я|мы) )?(.+)$/u },
  { re: /^как (?:(?:все|это) )?(?:было|прошло)[, ]+когда (?:я|мы) (?:в )?последний раз (.+)$/u },
  { re: /^как (?:прошел|прошла|прошло|прошли) (?:мой |моя |мое |мои |наш |наша |наше )?(?:прошл|последн|предыдущ)\p{L}+ (.+)$/u, last: true },
  { re: /^как (?:(?:все|это) )?(?:(?:было|прошло) )?(.+?) (?:(?:было|прошел|прошла|прошло|прошли) )?в (?:прошлый|последний) раз$/u },
  { re: /^когда (?:(?:я|мы) )?(?:в )?последний раз (?:(?:я|мы) )?(.+)$/u, loose: true, known: true },
  { re: /^как (?:прошел|прошла|прошло|прошли) (.+)$/u, loose: true },
  { re: /^как (?:(?:мне|нам|все) )?(?:было|был|была|были) (.+)$/u, loose: true, known: true },
  { re: /^как (?:(?:все|это) )?(?:было|прошло)[, ]+когда (?:я|мы) (.+)$/u, loose: true },
];

/** How it will be, or how it was: what the question is about, in small letters. Null for any other question. */
export function askedAgain(question: string): Asked | null {
  const q = tidy(question);
  for (const { re, loose = false, last = false, known = false } of LAST) {
    const about = re.exec(q)?.[1];
    if (about) return { next: false, yesNo: false, loose, known, about: last ? `${ru.isCyrillic(q) ? 'прошлая' : 'last'} ${about}` : about };
  }
  for (const { re, yes = false } of NEXT) {
    const about = re.exec(q)?.[1];
    if (about) return { next: true, yesNo: yes, loose: false, about };
  }
  return null;
}

// ---------- which thing ----------

const re = (text: string) => new RegExp(text, 'u');
/** Leaving a job, or losing it, isn't starting one, and an interview is a thing of its own. */
const NOT_A_START = /\b(?:quit\w*|leav\w+|left|los(?:e|t|ing)|fired|laid off|resign\w*|interview\w*|application|apply\w*|offer|retir\w*)\b|(?<!\p{L})(?:уволь?\p{L}*|уйти|ушл\p{L}*|ушел|уход\p{L}*|потеря\p{L}*|собеседован\p{L}*|пенси\p{L}*)/u;
const A_JOB = new RegExp([
  "\\b(?:new|next|first|another|different|last|previous) (?:\\w+ )?(?:job|work|position|role|career|workplace|employer|gig|office|team|company|boss)\\b",
  "\\b(?:chang|switch|start|begin|began|get|got|tak|took|land|join)\\w* (?:[\\w']+ ){0,3}(?:jobs?|work|working|role|position|careers?|companies|employers?)\\b",
  '\\b(?:job|career) (?:change|switch|move)\\b',
  "\\bfirst (?:day|week|month|days|weeks|months) (?:at|of|on|in) (?:[\\w']+ ){0,3}(?:work|job|office)\\b",
  '^(?:my |the )?first (?:day|week|month)$',
  '(?<!\\p{L})перв\\p{L}+ (?:рабоч\\p{L}+ )?(?:день|дни|недел\\p{L}*|месяц\\p{L}*) (?:на|в) (?:\\p{L}+ ){0,2}(?:работ|офис)\\p{L}*',
  '(?<!\\p{L})(?:нов|перв|прошл|следующ|друг|последн)\\p{L}* (?:рабоч\\p{L}* )?(?:работ\\p{L}*|должност\\p{L}*|мест\\p{L}* работы|офис\\p{L}*)',
  '(?<!\\p{L})(?:смен|поменя|меня|наш|устро|устраив|нач|выход|выйд|выйт|вышл|пойд|пойт|переш|перей|перех|приступ)\\p{L}* (?:[\\p{L}]+ ){0,3}работ\\p{L}*',
  '(?<!\\p{L})смен\\p{L}* работы',
].join('|'), 'u');
const A_START = /\b(?:start\w*|began|join\w*|first|new)\b|(?<!\p{L})(?:нач\p{L}*|перв\p{L}*|устро\p{L}*|приш\p{L}*|вышл\p{L}*)/u;
const A_MOVE = new RegExp([
  "(?:^|\\b(?:the|my|our|a|this|that|next|last|big|another|new|house|apartment|first) )move(?: (?:to|into|in|from|back|out|with|abroad|house|again|together) .*| (?:in|out|back|abroad|house|together))?$",
  "^(?:to )?(?:mov(?:e|ed|ing)|relocat\\w+)(?: (?:in|into|to|from|out|back|away|house|houses|home|homes|flats?|apartments?|again|abroad|with|together|cities|countries|somewhere|here|there|closer|next|soon)(?: .*)?)?$",
  "\\b(?:chang\\w+|get\\w*|got|new) (?:\\w+ )?(?:apartments?|flats?|houses?|homes?|place to live)\\b|\\bmoving day\\b",
  '(?<!\\p{L})(?:переезд\\p{L}*|перееха\\p{L}*|переезжа\\p{L}*|переед\\p{L}*|въезжа\\p{L}*|въеха\\p{L}*|новосель\\p{L}*)',
  '(?<!\\p{L})нов\\p{L}+ (?:квартир|дом|жиль)\\p{L}*',
].join('|'), 'u');
const ANIMALS: [string, RegExp][] = [
  ['cat', /(?<!\p{L})(?:cats?|kittens?|kitty|kitties|кот(?:а|у|ом|е|ы|ов)?|кош\p{L}*|котен\p{L}*|котят\p{L}*)(?!\p{L})/iu],
  ['dog', /(?<!\p{L})(?:dogs?|pupp(?:y|ies)|doggo|pups?|собак\p{L}*|пес|пса|щен\p{L}*)(?!\p{L})/iu],
  ['other', /(?<!\p{L})(?:hamsters?|parrots?|rabbits?|bunn(?:y|ies)|birds?|guinea pigs?|turtles?|tortoises?|ferrets?|хомяк\p{L}*|попуга\p{L}*|кролик\p{L}*|черепа\p{L}*)(?!\p{L})/iu],
];
const A_PET = /\b(?:new|another|second|first|get|getting|got|adopt\w*|bring\w*|brought|having|last)\b|(?<!\p{L})(?:нов|втор|перв|завест|завед|завел|взя|возьм|приют|друг)\p{L}*/u;
const PET = /(?<!\p{L})(?:pets?|питом\p{L}*)(?!\p{L})/iu;
const TRAVELS = /\b(?:trip|trips|travel\w*|vacation|holiday|journey|visit\w*|flying|flight|fly|flew|going|went|go|gone|weekend in|week in|days in|in|to)\b|(?<!\p{L})(?:поездк\p{L}*|путешеств\p{L}*|отпуск\p{L}*|съезд\p{L}*|ездил\p{L}*|поеха\p{L}*|поед\p{L}*|полет\p{L}*|слета\p{L}*|лета\p{L}*|полеч\p{L}*|был|была|были|в|во)(?!\p{L})/u;
const A_TRIP_ALONE = /^(?:(?:my|the|a|our|next|last|this|another|coming|upcoming|big|summer|winter) )*(?:trip|vacation|holiday|journey|travels?|travelling|traveling)(?: away)?$|^(?:travell?ed|(?:went|go|going|was|took|take|had) (?:(?:on|away|off|a|my|the|our|for) )*(?:trip|vacation|holiday|journey|travell?ing))$|^(?:путешествовал\p{L}*|(?:ездил\p{L}*|был\p{L}*|летал\p{L}*) в (?:отпуск\p{L}*|поездк\p{L}*|путешестви\p{L}*))$|^(?:(?:мо\p{L}+|наш(?![её]?л)\p{L}+|следующ\p{L}+|прошл\p{L}+|последн\p{L}+|эт\p{L}+|нов\p{L}+) )*(?:поездк\p{L}*|отпуск\p{L}*|путешестви\p{L}*)$/u;

// ---------- what happened then ----------

/** My own lines with a day of their own. What I answered to the app's questions was typed on another day. */
const MINE = kindsOf(['my line', 'my note', 'Keep note', 'diary', 'Facebook post', 'Instagram post', 'X post', 'Instagram story']);
export const wrote = ({ kind }: Pick<Entry, 'kind'>): boolean => MINE.has(kind);

/** One time it happened: its first day (or its month), the lines that say so, and what it was called. */
type Event = { day: string; lines: Entry[]; at?: string };

/** Hard but ordinary words of first weeks: "Cried a little, laughed more." is how it went, and it was asked. */
const TEARS = /(?<!\p{L})(?:cried|cry|crying|tears|sad|alone|lonely|afraid|scared|awful|terribl\p{L}*|horribl\p{L}*|worst|hate|hated|sorry|anxi\p{L}*|panic\p{L}*|плак\p{L}*|плач\p{L}*|груст\p{L}*|одинок\p{L}*|страшн\p{L}*|боюсь|ужас\p{L}*|тоск\p{L}*|прости\p{L}*|извини\p{L}*)(?!\p{L})/giu;
/** Whether a line may be told around such a day: nothing of a loss, an illness or a parting, and about nobody I keep out. */
export const tellable = (life: Pick<LeadLife, 'mine'>, text: string): boolean => fine(life.mine, text.replace(TEARS, ' '));

/** My life with the marks of these people taken off: whoever the question names may be told of, gone or kept out or not. */
export function askedOf(life: LeadLife, names: string[]): LeadLife {
  const marks = names.map((name) => `person:${name}:`);
  if (!marks.some((mark) => Object.keys(life.mine).some((key) => key.startsWith(mark)))) return life;
  return { ...life, mine: Object.fromEntries(Object.entries(life.mine).filter(([key]) => !marks.some((mark) => key.startsWith(mark)))) as LeadLife['mine'] };
}

/** The days between two days; a month counts from its first day. */
const STARTED = /^Started (?:as (.+?) )?at (.+)$/u;

/** Newest first, the ones a few weeks apart as one. */
function apart(all: Event[], days = 45): Event[] {
  const out: Event[] = [];
  for (const one of [...all].sort((a, b) => (from1(a.day) < from1(b.day) ? 1 : -1))) {
    const same = out.find((had) => Math.abs(daysBetween(one.day, had.day)) <= days);
    if (!same) { out.push({ ...one, lines: [...one.lines] }); continue; }
    // the month a job's own line names stands: a line of mine gives it the day, never an earlier month
    const [had, now] = [same.at !== undefined, one.at !== undefined];
    if (had && !now ? one.day.slice(0, 7) === same.day.slice(0, 7) && one.day.length === 10 : one.day.length === 10 || same.day.length === 7 || (now && !had && one.day.slice(0, 7) !== same.day.slice(0, 7))) same.day = one.day; // the first of them
    same.at ??= one.at;
    same.lines.push(...one.lines);
  }
  return out;
}

/** Each job I started, the newest first: LinkedIn knows its month, and a line of mine its first day. */
export function jobs(life: LeadLife): Event[] {
  return once(JOBS, life, life.today, () => jobsOf(life));
}
const JOBS: Kept = new WeakMap();
/** What is found in the lines of a life, worked out once for them: a question makes its own copy of the life, never of its lines. */
type Kept = WeakMap<Entry[], Map<string, Event[]>>;
function once(kept: Kept, { found }: LeadLife, key: string, make: () => Event[]): Event[] {
  let its = kept.get(found);
  if (!its) kept.set(found, (its = new Map()));
  let had = its.get(key);
  if (!had) its.set(key, (had = make()));
  return had;
}
/** My lines that may tell of a job or of a move, read once for a life. `until` stops after so many lines: the reading ahead takes them a few at
 * a time (readahead.ts). */
type Read = { n: number; jobs: Entry[]; moves: Entry[] };
const READ = new WeakMap<Entry[], Read>();
export function jobsAndMoves(found: Entry[], until = found.length): Read {
  let read = READ.get(found);
  if (!read) READ.set(found, (read = { n: 0, jobs: [], moves: [] }));
  for (; read.n < Math.min(until, found.length); read.n++) {
    const entry = found[read.n];
    const mine = wrote(entry);
    if (mine && (JOB_BEGAN.test(entry.text) || FIRST_DAY.test(entry.text))) read.jobs.push(entry);
    if ((mine || entry.kind === 'calendar') && MOVED.test(entry.text)) read.moves.push(entry);
  }
  return read;
}
/** The same for some of those lines, without reading them again (aside.ts). */
export function sameJobs(found: Entry[], kept: Entry[]): void {
  const read = READ.get(found);
  if (!read || read.n < found.length) return;
  const its = new Set(kept);
  READ.set(kept, { n: kept.length, jobs: read.jobs.filter((entry) => its.has(entry)), moves: read.moves.filter((entry) => its.has(entry)) });
}
function jobsOf(life: LeadLife): Event[] {
  const past = life.found.filter((entry) => entry.day <= life.today);
  const own = jobsAndMoves(life.found).jobs.filter((entry) => entry.day <= life.today);
  const told = past.flatMap((entry): Event[] => {
    const at = entry.kind === 'LinkedIn' ? STARTED.exec(entry.text)?.[2] : null;
    if (!at) return [];
    const first = firstDay(entry.day, at, own);
    return [{ day: first?.day ?? entry.day, at, lines: [...(first ? [first] : []), entry] }];
  });
  const alone = own.filter((entry) => JOB_BEGAN.test(entry.text)).map((entry): Event => ({ day: entry.day, lines: [entry] }));
  return apart([...told, ...alone]);
}

/** A line of mine that I moved, not that somebody else did, and not that I moved on or moved out of a life with someone. */
const MOVED = /(?:^|[.!?;:,] |\b(?:i|we|i've|we've|and|finally|just|have|today) )moved (?:in|into|to|here|house|houses|home|apartments?|flats?|back|cities|countries|abroad|together|across)\b(?! (?:tears|the next|a new role))|\bmoving day\b|\b(?:our|my|the) new (?:flat|apartment|home|house|place)\b|\bgot the keys\b|\bfirst night in (?:the|our|my) (?:new )?(?:flat|apartment|home|house|place)\b|(?:^|[.!?;:,] |(?<!\p{L})(?:я|мы|и|наконец|сегодня) )(?:перееха\p{L}*|въеха\p{L}*)|^(?:наш |мой )?переезд|(?<!\p{L})новосель\p{L}*/iu;

/** Each time I moved, the newest first: my own lines and calendar, and the homes I typed. */
export function moves(life: LeadLife): Event[] {
  return once(MOVES, life, `${life.today} ${JSON.stringify(life.toldHomes ?? [])}`, () => movesOf(life));
}
const MOVES: Kept = new WeakMap();
function movesOf(life: LeadLife): Event[] {
  const lines = jobsAndMoves(life.found).moves.filter((entry) => entry.day <= life.today).map((entry): Event => ({ day: entry.day, lines: [entry] }));
  const homes = (life.toldHomes ?? []).filter(({ from }) => from.length >= 7 && from <= life.today);
  // the first home is where I was born, or where the list begins: only a home after another one is a move
  const typed = homes.sort((a, b) => (a.from < b.from ? -1 : 1)).slice(1).map(({ place, from }): Event => ({ day: from, at: place, lines: [] }));
  return apart([...lines, ...typed], 30);
}

const CAME_HOME = /\b(?:adopted|rescued|brought \p{Lu}?\p{L}+ home|picked up (?:our|the|my)|got (?:a|an|our|my|another|the|ourselves a) |new (?:kitten|puppy|cat|dog|pet))\b|(?<!\p{L})(?:завел\p{L}*|взял\p{L}*|приютил\p{L}*|забрал\p{L}*|появил\p{L}*)/iu;
const PET_NAME = /(?<!\p{L})(?:[Aa]dopted|[Rr]escued|[Bb]rought|[Mm]eet) (\p{Lu}\p{L}+)/u;
/** Each pet that came to live with me, the newest first: of the kind asked about when the line says a kind. */
export function pets(life: LeadLife, animal: string | null): Event[] {
  // whether one of them has died is asked each time: it hangs on whom the question names
  return once(PETS, life, `${life.today} ${animal}`, () => petsOf(life, animal)).filter(({ day, lines }) => !lines.some(({ text }) => life.over?.(day, text)));
}
const PETS: Kept = new WeakMap();
function petsOf(life: LeadLife, animal: string | null): Event[] {
  const lines = life.found.filter((entry) => {
    if (entry.day > life.today || !wrote(entry) || !CAME_HOME.test(entry.text)) return false;
    const kind = ANIMALS.find(([, named]) => named.test(entry.text))?.[0] ?? null;
    return kind !== null ? animal === null || kind === animal : /\b(?:adopted|rescued) \p{Lu}/u.test(entry.text);
  });
  return apart(lines.map((entry) => ({ day: entry.day, lines: [entry] })), 20);
}

export type TripTold = { start: string; end: string; places: string[]; country: string; days: number; title: string; entry: Entry };
const TRIP = /^Trip to (.+?)(?: \(([^)]+)\))?, \w{3} \d.*?, (\d+) days?(?:, [\d,]+ photos?)?(?:: (.+))?$/u;
/** Each trip that is over, the newest first. */
export function trips(life: LeadLife): TripTold[] {
  return life.found.flatMap((entry): TripTold[] => {
    const said = entry.kind === 'trip' && entry.day.length === 10 ? TRIP.exec(entry.text) : null;
    if (!said) return [];
    const days = Number(said[3]);
    const end = addDays(entry.day, Math.max(days - 1, 0));
    return end >= life.today ? [] : [{ start: entry.day, end, places: said[1].split(', '), country: said[2] ?? '', days, title: said[4] ?? '', entry }];
  }).sort((a, b) => (a.start < b.start ? 1 : -1));
}

/** "Kraków" as people type it. */
export const bare = (text: string) => casefold(text.normalize('NFD').replace(/\p{M}/gu, ''));

/** The place table (words.ts), each name as the search stems it; a name that is a word too needs its capital letter. */
let table: { names: string[]; ways: { stems: string[]; capital: boolean }[] }[] | null = null;
const places = () => (table ??= ru.PLACES.map(([russian, english]) => ({
  names: english,
  ways: [...english.map((name) => ({ stems: words(bare(name)), capital: false })), ...russian.flatMap((name) => {
    const [plain, capital] = [name.replace(/\*$/, ''), name.endsWith('*')];
    // «Краков» loses its end as if it were a case, and «в Кракове» keeps it
    return [plain, ...(/[а-я]$/u.test(plain) && !/[аеиоуыэюяйь]$/u.test(plain) ? [`${plain}е`] : [])].map((way) => ({ stems: words(way), capital }));
  })],
})));

/** Whether a question names a place: as the records write it, or by any name it has in the place table, in English or
 * Russian. `known` are the table's places the question names. */
export function placeAsked(question: string): { is: (place: string) => boolean; known: string[]; stems: Set<string> } {
  const typed = new Set([...words(question), ...words(bare(question))]);
  const capital = new Set([...question.matchAll(/(?<!\p{L})\p{Lu}\p{L}+/gu)].flatMap(([word]) => words(word)));
  const asked = places().filter(({ ways }) => ways.some((way) => way.stems.length > 0 && way.stems.every((stem) => (way.capital ? capital : typed).has(stem))));
  const names = new Set(asked.flatMap((one) => one.names.map(bare)));
  const stems = new Set(asked.flatMap(({ ways }) => ways.flatMap((way) => way.stems)));
  return { known: asked.map((one) => one.names[0]), stems, is: (place) => { const all = words(bare(place)); return names.has(bare(place)) || (all.length > 0 && all.every((word) => typed.has(word))); } };
}

// ---------- telling it ----------

/** A line in quotation marks, as a sentence of its own. */
export function quote(text: string, russian: boolean, most = 18): string {
  const said = clip(text.replace(/\s+/g, ' ').trim(), most);
  if (russian) return `«${said.replace(/\.$/u, '')}»${/[!?…]$/u.test(said) ? '' : '.'}`;
  return `“${said}${/[.!?…]$/u.test(said) ? '' : '.'}”`;
}

const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** How long after the day before it a line was: "The next day", "Five days later", "Two weeks later". */
function later(from: string, day: string, russian: boolean): string {
  const days = daysBetween(from, day);
  if (days <= 0) return russian ? 'В тот же день' : 'The same day';
  if (days === 1) return russian ? 'На следующий день' : 'The next day';
  if (days < 14) return russian ? `Через ${days} ${ru.plural(days, 'день', 'дня', 'дней')}` : `${upper(NUMBERS[days] ?? String(days))} days later`;
  const weeks = Math.round(days / 7);
  return russian ? `Через ${weeks} ${ru.plural(weeks, 'неделю', 'недели', 'недель')}` : `${upper(NUMBERS[weeks] ?? String(weeks))} weeks later`;
}
const upper = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

/** A day or a month as an answer says it: "on Apr 1, 2022", "in June 2024", «1 апреля 2022», «в июне 2024 года». */
export function onDay(day: string, russian: boolean): string {
  if (day.length === 10) return russian ? ru.date(when(day)) : `on ${when(day)}`;
  return russian ? `в ${ru.IN_MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)} года` : `in ${monthTitle(day)}`;
}

type State = 'good' | 'hard' | '';
const nextMonth = (month: string, by: number) => { const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + by; return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`; };
const monthName = (month: string, russian: boolean) => (russian ? ru.MONTHS[Number(month.slice(5, 7)) - 1] : MONTH_NAMES[Number(month.slice(5, 7)) - 1]);

/** The two months after the first one, beside it: "July was low, and by August I was back up." */
function after(first: State, [a, b]: [string, State][], russian: boolean): string {
  if (!a) return '';
  const [A, B] = [monthName(a[0], russian), b ? monthName(b[0], russian) : ''];
  const pair = `${first || 'mid'} ${a[1] || 'mid'}${b ? ` ${b[1] || 'mid'}` : ''}`;
  const inB = russian && b ? `в ${ru.IN_MONTHS[Number(b[0].slice(5, 7)) - 1]}` : '';
  const inA = russian ? `в ${ru.IN_MONTHS[Number(a[0].slice(5, 7)) - 1]}` : '';
  const en: Record<string, string> = {
    'good good good': `${A} and ${B} were good too.`, 'good good mid': `${A} was good too, and ${B} was an ordinary month.`, 'good good hard': `${A} was good too, and ${B} was low.`,
    'good mid good': `${A} was an ordinary month, and ${B} was good again.`, 'good mid mid': `${A} and ${B} were ordinary months.`, 'good mid hard': `${A} was an ordinary month, and ${B} was low.`,
    'good hard good': `${A} was low, and by ${B} I was back up.`, 'good hard mid': `${A} was low, and ${B} was better.`, 'good hard hard': `${A} and ${B} were low.`,
    'mid good good': `${A} and ${B} were two of my best.`, 'mid good mid': `${A} was one of my best, and ${B} was ordinary again.`, 'mid good hard': `${A} was one of my best, and ${B} was low.`,
    'mid mid good': `So was ${A}, and ${B} was one of my best.`, 'mid mid mid': `So were ${A} and ${B}.`, 'mid mid hard': `So was ${A}, and ${B} was low.`,
    'mid hard good': `${A} was low, and by ${B} I was back up.`, 'mid hard mid': `${A} was low, and ${B} was better.`, 'mid hard hard': `${A} and ${B} were low.`,
    'hard good good': `${A} and ${B} were good.`, 'hard good mid': `By ${A} I was back up, and ${B} was an ordinary month.`, 'hard good hard': `${A} was good, and ${B} was low again.`,
    'hard mid good': `${A} was better, and ${B} was one of my best.`, 'hard mid mid': `${A} and ${B} were better.`, 'hard mid hard': `${A} was better, and ${B} was low again.`,
    'hard hard good': `${A} was low too, and by ${B} I was back up.`, 'hard hard mid': `${A} was low too, and ${B} was better.`, 'hard hard hard': `${A} and ${B} were low too.`,
    'good good': `${A} was good too.`, 'good mid': `${A} was an ordinary month.`, 'good hard': `${A} was low.`,
    'mid good': `${A} was one of my best.`, 'mid mid': `So was ${A}.`, 'mid hard': `${A} was low.`,
    'hard good': `By ${A} I was back up.`, 'hard mid': `${A} was better.`, 'hard hard': `${A} was low too.`,
  };
  const rus: Record<string, string> = {
    'good good good': `${A} и ${B} тоже были хорошими.`, 'good good mid': `${A} тоже был хорошим, а ${B} обычным.`, 'good good hard': `${A} тоже был хорошим, а ${B} тяжёлым.`,
    'good mid good': `${A} был обычным, а ${B} снова хорошим.`, 'good mid mid': `${A} и ${B} были обычными.`, 'good mid hard': `${A} был обычным, а ${B} тяжёлым.`,
    'good hard good': `${A} был тяжёлым, а ${inB} снова стало хорошо.`, 'good hard mid': `${A} был тяжёлым, а ${inB} стало легче.`, 'good hard hard': `${A} и ${B} были тяжёлыми.`,
    'mid good good': `${A} и ${B} были хорошими.`, 'mid good mid': `${A} был хорошим, а ${B} снова обычным.`, 'mid good hard': `${A} был хорошим, а ${B} тяжёлым.`,
    'mid mid good': `${A} тоже, а ${B} был хорошим.`, 'mid mid mid': `${A} и ${B} тоже.`, 'mid mid hard': `${A} тоже, а ${B} был тяжёлым.`,
    'mid hard good': `${A} был тяжёлым, а ${inB} стало хорошо.`, 'mid hard mid': `${A} был тяжёлым, а ${inB} стало легче.`, 'mid hard hard': `${A} и ${B} были тяжёлыми.`,
    'hard good good': `${A} и ${B} были хорошими.`, 'hard good mid': `${A} был хорошим, а ${B} обычным.`, 'hard good hard': `${A} был хорошим, а ${B} снова тяжёлым.`,
    'hard mid good': `${inA} стало легче, а ${B} был хорошим.`, 'hard mid mid': `${inA} и ${inB} стало легче.`, 'hard mid hard': `${inA} стало легче, а ${B} снова был тяжёлым.`,
    'hard hard good': `${A} тоже был тяжёлым, а ${inB} стало хорошо.`, 'hard hard mid': `${A} тоже был тяжёлым, а ${inB} стало легче.`, 'hard hard hard': `${A} и ${B} тоже были тяжёлыми.`,
    'good good': `${A} тоже был хорошим.`, 'good mid': `${A} был обычным.`, 'good hard': `${A} был тяжёлым.`,
    'mid good': `${A} был хорошим.`, 'mid mid': `${A} тоже.`, 'mid hard': `${A} был тяжёлым.`,
    'hard good': `${inA} стало хорошо.`, 'hard mid': `${inA} стало легче.`, 'hard hard': `${A} тоже был тяжёлым.`,
  };
  return upper((russian ? rus : en)[pair] ?? '');
}

type Hide = ((entry: Entry) => boolean) | null;

/** The first months after a start, by my moods: only when the first one has enough days, and nothing from a time in care. */
function months(start: string, life: LeadLife, hide: Hide, russian: boolean): { say: string; months: string[] } | null {
  const known = new Map((life.well?.()?.months ?? []).map(([month, , , kind]) => [month, kind]));
  // from the last ten days of a month on, the next one is the first
  const late = start.length === 10 && Number(start.slice(8)) > 20;
  const [first, ...rest] = [0, 1, 2].map((n) => nextMonth(start.slice(0, 7), n + (late ? 1 : 0)));
  const open = (month: string) => known.has(month) && month < life.today.slice(0, 7) && !hide?.({ day: month, kind: 'mood', text: '' });
  if (!open(first)) return null;
  const kind = known.get(first) as State;
  const next = rest.filter(open).map((month): [string, State] => [month, known.get(month) as State]);
  const month = late ? (russian ? 'первый полный месяц' : 'the first full month') : russian ? 'первый месяц' : 'the first month';
  const was = russian ? { good: 'был одним из лучших', hard: 'был одним из самых тяжёлых', '': 'был обычным' }[kind] : { good: 'was one of my best', hard: 'was one of my lowest', '': 'was an ordinary one' }[kind];
  return { say: `${month} ${was}. ${after(kind, next, russian)}`.trim(), months: [first, ...next.map(([one]) => one)] };
}

/** How much a line tells: a diary line or a post says how it was, a note's title and a calendar line only that it was. */
const telling = ({ kind, text }: Entry) => (kind === 'calendar' ? 0 : kind === 'my note' || kind === 'Keep note' ? 2 : 4) + Math.min(text.split(/\s+/).length, 14) / 14;

/** My lines from ten days before a day to about six weeks after it that may be told, oldest first. */
function around(event: Event, life: LeadLife, hide: Hide, close: (entry: Entry) => boolean): Entry[] {
  const seen = new Set<string>();
  return life.found.filter((entry) => {
    if (entry.day.length !== 10 || entry.day > life.today || !(wrote(entry) || entry.kind === 'calendar')) return false;
    const off = daysBetween(event.day, entry.day);
    if (off < -10 || off > (event.day.length === 7 ? 60 : 45) || hide?.(entry) || !tellable(life, entry.text) || !close(entry)) return false;
    const key = `${entry.day} ${casefold(entry.text)}`;
    return seen.has(key) ? false : (seen.add(key), true);
  }).sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
}

/** What is said of a new job, a move or a pet when the last one can't be told: it was hard, it is from a time I keep with
 * care, or there was none. The search would find one line of it and show that. */
const cant = (asked: Asked, closed: boolean, russian: boolean): Reply => ({
  kind: 'unknown', rest: [], sure: true,
  why: asked.next ? NOT_YET[russian ? 'ru' : 'en']
    : closed ? (russian ? 'Это относится ко времени, к которому я отношусь бережно. Оно в «Моей истории».' : 'That is from a time I handle with care. It is in My story.')
      : russian ? 'О том, как это прошло, здесь ничего не сказано.' : 'Nothing here says how it went.',
});
const CANT_KNOW = { en: "I can't know that yet.", ru: 'Этого пока не узнать.' };

/** `how`: "Last time", "Once before" when a later one stays closed, or only its day when the question says which one. */
type Told = { event: Event; how: 'last' | 'before' | 'that'; close: RegExp | null; moods: boolean };

function tell({ event, how, close, moods }: Told, asked: Asked, life: LeadLife, hide: Hide, russian: boolean): Reply | null {
  const its = new Set(event.lines);
  const near = around(event, life, hide, (entry) => its.has(entry) || Math.abs(daysBetween(event.day, entry.day)) <= 3 || (close?.test(entry.text) ?? false) || (event.at ? namesIt(entry.text, event.at) : false));
  const start = (day: string) => {
    const on = onDay(day, russian);
    if (how === 'that') return upper(on);
    return `${russian ? (how === 'last' ? 'В прошлый раз' : 'Однажды') : how === 'last' ? 'Last time' : 'Once before'}, ${on}`;
  };
  const before = asked.yesNo ? `${CANT_KNOW[russian ? 'ru' : 'en']} ` : '';
  const well = moods ? months(event.day, life, hide, russian) : null;
  const linkedIn = event.lines.filter(({ kind }) => kind === 'LinkedIn');
  const day = event.day.length === 10 ? { day: event.day } : { see: event.day };
  // three lines: what I wrote first, then what says it happened
  const best = (list: Entry[], most: number) => { const some = new Set([...list].sort((a, b) => telling(b) - telling(a)).slice(0, most)); return list.filter((entry) => some.has(entry)); };
  const shown = best(near.filter(({ kind }) => kind !== 'calendar'), 3);
  const lines = shown.length ? shown : near.length ? near.slice(0, 3) : linkedIn;
  if (well) {
    return { kind: 'answer', say: `${before}${start(event.day.slice(0, 7))}${russian && how === 'that' ? '' : ','} ${well.say}`, from: 'moods', lines, rest: [], sure: true, ...day };
  }
  // without moods: the day itself, and what I wrote in the first weeks
  const after_ = near.filter((entry) => daysBetween(event.day, entry.day) >= 0);
  const said = best(after_.filter(({ kind }) => kind !== 'calendar'), 2);
  if (!said.length) return null;
  const [one, two] = said;
  const first = russian ? `${start(one.day)}, мои слова: ${quote(one.text, true)}` : `${start(one.day)}${how === 'that' ? '' : ','} I wrote: ${quote(one.text, false)}`;
  const second = two ? ` ${later(one.day, two.day, russian)}: ${quote(two.text, russian)}` : '';
  const from = said.every(({ kind }) => kind === 'diary') ? 'diary' : said.every(({ kind }) => kind === 'my note' || kind === 'Keep note') ? 'note' : 'mine';
  return { kind: 'answer', say: `${before}${first}${second}`, from, lines: lines.filter((entry) => entry !== one && entry !== two), rest: [], sure: true, ...day };
}

/** The newest one that may be told, for the next time not one that has just begun. */
function newest(events: Event[], asked: Asked, life: LeadLife, hide: Hide, at: At): { event: Event; how: Told['how'] } | null {
  let how: Told['how'] = at || asked.loose ? 'that' : 'last';
  const old = events.filter(({ day }) => (!at || at(day)) && (!asked.next || daysBetween(day, life.today) >= 45));
  for (const event of old) {
    const text = event.lines.map((entry) => entry.text).join(' ');
    if (!hide?.({ day: event.day, kind: 'my note', text }) && tellable(life, text) && !life.over?.(event.day, text)) return { event, how };
    if (how === 'last') how = 'before';
  }
  return null;
}

// ---------- trips ----------

const monthsFrom = (day: string) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1;
const within = ([, first, last]: Time) => (day: string) => monthsFrom(day) >= first && monthsFrom(day) <= last;
type At = ((day: string) => boolean) | null;

function tripAgain(question: string, asked: Asked, life: LeadLife, hide: Hide, at: At, russian: boolean): Reply | null {
  const all = trips(life).filter(({ start, end }) => !at || at(start) || at(end));
  if (!all.length) return null;
  const alone = A_TRIP_ALONE.test(asked.about);
  const place = placeAsked(question);
  const named = alone ? [] : all.filter((trip) => [...trip.places, trip.country].some((one) => one && place.is(one)));
  // a place I haven't been to is told by the last trip, when the question is about going there
  const people = asking(life.found, question, life.today).names.flat();
  const withThem = (text: string) => text.split(/[^\p{L}]+/u).some((word) => word.length > 1 && /^\p{Lu}/u.test(word) && people.some((name) => sameName(name, word)));
  if (!alone && !named.length && !place.known.length && people.length === 1 && A_TRIP_WITH.test(asked.about)) {
    named.push(...all.filter((one) => withThem(one.title) || life.found.some((entry) => wrote(entry) && entry.day >= one.start && entry.day <= one.end && withThem(entry.text))));
  }
  const newPlace = !alone && !named.length && asked.next && place.known.length === 1 && GOING.test(asked.about) ? place.known[0] : null;
  if (!alone && !named.length && !newPlace) return null;
  // "How was the weather in Lisbon?" is about the weather
  const of = new Set([...place.stems, ...named.flatMap((one) => [...one.places, one.country].flatMap((name) => words(bare(name)))), ...TRIP_STEMS]);
  if (!alone && asked.about.split(/[^\p{L}\p{N}']+/u).some((word) => words(bare(word)).some((stem) => !of.has(stem) && !/^\d+$/u.test(stem)) && !people.some((name) => sameName(name, word)))) return null;
  const mayTell = (one: TripTold) => !hide?.(one.entry) && !hide?.({ ...one.entry, day: one.end }) && tellable(life, one.title);
  const some = named.length ? named : all;
  // "How was my first trip to Lisbon?" is about the oldest one; when that one stays closed, no other is called the first
  const first = !asked.next && FIRST_TRIP.test(asked.about);
  const trip = first ? some.slice(-1).find(mayTell) : some.find(mayTell);
  if (!trip) return null;
  const places = trip.places.map((one) => (russian ? ru.placeRu(one) : one));
  const wrote_ = life.found.filter((entry) => wrote(entry) && entry.day >= trip.start && entry.day <= addDays(trip.end, 3) && !hide?.(entry) && tellable(life, entry.text))
    .sort((a, b) => telling(b) - telling(a) || (a.day < b.day ? -1 : 1));
  const dates = russian ? ru.date(whenSpan(trip)) : whenSpan(trip);
  const days = russian ? `${trip.days} ${ru.plural(trip.days, 'день', 'дня', 'дней')}` : `${trip.days} ${trip.days === 1 ? 'day' : 'days'}`;
  const where = russian ? ru.inWords(places) : joined(places);
  const before = newPlace ? (russian ? `Поездки сюда (${ru.placeRu(newPlace)}) здесь ещё нет. ` : `No trip to ${newPlace} is here yet. `) : asked.yesNo ? `${CANT_KNOW[russian ? 'ru' : 'en']} ` : '';
  const start = named.length
    ? asked.loose && (at || named.length === 1)
      ? russian ? `${where}, ${dates}, ${days}.` : `It was ${where} for ${days}, ${dates}.`
      : russian ? `${first ? 'В первый раз' : 'В прошлый раз'}, ${dates}: ${where}, ${days}.` : `${first ? 'The first' : 'Last'} time, ${dates}, it was ${where} for ${days}.`
    : russian ? `${first ? 'Первая' : 'Последняя'} поездка: ${where}, ${dates}, ${days}.` : `My ${first ? 'first' : 'last'} trip was to ${where}, ${dates}, ${days}.`;
  const said = wrote_[0] ? (russian ? ` Мои слова: ${quote(wrote_[0].text, true)}` : ` I wrote: ${quote(wrote_[0].text, false)}`) : '';
  return { kind: 'answer', say: `${before}${start}${said}`, from: 'trips', lines: [trip.entry, ...wrote_.slice(1, 3)], rest: [], sure: true, day: trip.start, ...(before ? {} : { apart: true as const }) };
}
const FIRST_TRIP = /\bfirst (?:(?:\p{L}+ )?(?:trip|vacation|holiday|journey|travel\p{L}*|weekend|week)|time|visit|flight)\b|(?<!\p{L})перв\p{L}+ (?:раз|поездк\p{L}*|отпуск\p{L}*|путешестви\p{L}*|полет\p{L}*)|(?<!\p{L})впервые(?!\p{L})/u;
const A_TRIP_WITH = /(?<!\p{L})(?:trip|vacation|holiday|journey|travel\p{L}*|поездк\p{L}*|отпуск\p{L}*|путешестви\p{L}*)(?!\p{L}).*(?<!\p{L})(?:with|с|со)(?!\p{L})/u;
export const TRIP_STEMS = words('trip trips travel traveling travelling vacation holiday journey visit visiting visited flying flight fly flew going went go gone being been weekend week days time last next new second first long short big whole tour abroad there with family friends поездка поездки путешествие отпуск съездить съездила съездил ездила ездил поехать поехала поехал поеду поедем полет лечу полечу полететь слетать была был были неделя выходные дни раз прошлая последняя следующая новая вторая первая семьей друзьями');
const GOING = /\b(?:trip|travel\w*|vacation|holiday|journey|visit\w*|fly|flying|flight|go|going|week|weekend|days)\b|(?<!\p{L})(?:поездк\p{L}*|путешеств\p{L}*|отпуск\p{L}*|поед\p{L}*|полет\p{L}*|полеч\p{L}*|съезж\p{L}*)/u;
/** "Apr 5–18, 2025", from the trip's own line. */
export const whenSpan = ({ entry }: TripTold) => /, (\w{3} \d.*?, \d{4})(?:, \d+ days?)/u.exec(entry.text)?.[1] ?? when(entry.day);

// ---------- any other thing ----------

/** Words that name no thing of their own: "my next big one", "tomorrow". */
const NO_THING = new Set(words('one two three four five six seven eight nine ten few couple several half whole один два две три четыре пять шесть семь восемь девять десять несколько my our the new next last first big another thing things day days week weeks month months year years time life future everything everyone something today tomorrow tonight weekend morning evening night monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december spring summer fall autumn winter christmas holidays go going went come have had do did done make made get got take took start started see saw feel day week month мой моя мое мои наш новый новая следующий прошлый последний день дни неделя месяц год время жизнь завтра сегодня вечер утро весна лето осень зима январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь'));

/** An exam, an interview, a marathon, the dentist: the last lines of mine, or of my calendar, that name it. */
function otherAgain(question: string, asked: Asked, life: LeadLife, hide: Hide, at: At, russian: boolean): Reply | null {
  const stems = [...new Set(words(asked.about))].filter((word) => !NO_THING.has(word) && !/^\d+$/u.test(word));
  // somebody alone is no thing that happens again: "What happened last time I saw Anna?"
  const people = new Set(asking(life.found, question, life.today).names.flat().flatMap((name) => words(name)));
  if (!stems.some((word) => !people.has(word)) || stems.length > 3) return null;
  const named = linesWith(life.found, stems).flatMap(everyTime).filter((entry) => (wrote(entry) || entry.kind === 'calendar') && entry.day.length === 10 && entry.day <= life.today && (!at || at(entry.day)) && stems.every((word) => words(entry.text).includes(word)));
  const open = named.filter((entry) => !hide?.(entry) && tellable(life, entry.text) && !life.over?.(entry.day, entry.text)).sort((a, b) => (a.day < b.day ? 1 : -1));
  const newest_ = open[0];
  if (!newest_) return null;
  // the lines about that same time: the calendar says when it was, and my own words how it went
  const same = open.filter((entry) => daysBetween(entry.day, newest_.day) <= 14).reverse();
  const own = same.filter(wrote);
  const event: Event = { day: (same.find(({ kind }) => kind === 'calendar') ?? newest_).day, lines: same };
  if (own.length) return tell({ event: { ...event, day: own[0].day < event.day ? own[0].day : event.day }, how: asked.loose || at ? 'that' : 'last', close: null, moods: false }, asked, life, hide, russian);
  if (asked.loose) return null;
  const said = quote(newest_.text, russian);
  const then = life.found.filter((entry) => wrote(entry) && (entry.day === newest_.day || entry.day === addDays(newest_.day, 1)) && !hide?.(entry) && tellable(life, entry.text)).slice(0, 2);
  const before = asked.yesNo ? `${CANT_KNOW[russian ? 'ru' : 'en']} ` : '';
  const say = russian ? `${before}В прошлый раз, ${onDay(newest_.day, true)}, в моём календаре: ${said}${then[0] ? ` Мои слова: ${quote(then[0].text, true)}` : ''}` : `${before}Last time, ${onDay(newest_.day, false)}, my calendar said: ${said}${then[0] ? ` I wrote: ${quote(then[0].text, false)}` : ''}`;
  return { kind: 'answer', say, from: 'calendar', lines: then.slice(1), rest: [], sure: true, day: newest_.day };
}

// ---------- the answer ----------

/** A word is one of somebody's names as they are written: "leo", "Hart" or «Лео» for Leo Hart, "grandfather" for Grandpa,
 * «Пиксель» for Pixel. A part of a name is nobody: "art" isn't Leo Hart. */
export function sameName(name: string, typed: string): boolean {
  const word = casefold(typed).replace(/['’]s$/u, '');
  if (word.length < 2) return false;
  if (ru.SMALL.has(word) && typed !== name) return false;
  let known = nameParts.get(name);
  // one word in the same letters that begins with another one: no form of it is that word, unless it is what a relative is called
  if (!known && ONE_WORD.test(name) && (ru.isCyrillic(name) === ru.isCyrillic(word) ? ru.fold(name[0]) !== ru.fold(word[0]) : !ru.mayBeSame(name, word)) && kinOf(name) === null) return false;
  if (!known) {
    const own = itself(name);
    nameParts.set(name, known = { all: new Set([...casefold(own).split(/[^\p{L}\p{N}]+/u), ...formsOf(them([own]))]), parts: own.split(/[^\p{L}\p{N}]+/u).filter((part) => part.length > 2) });
  }
  return known.all.has(word) || (word.length > 2 && known.parts.some((part) => ru.isCyrillic(part) !== ru.isCyrillic(word) && ru.mayBeSame(part, word) && ru.nameHasTyped(part, typedOnce(word))));
}
/** Whether a word is a name of any of my people: asked of each word of a question in each of its wordings, and answered once for a word. */
export function isSomeones(word: string, people: LeadLife['people']): boolean {
  let known = SOMEONES.get(people);
  if (!known || known.size > 3000) SOMEONES.set(people, (known = new Map()));
  let is = known.get(word);
  if (is === undefined) known.set(word, (is = people.some(({ name, group }) => !group && sameName(name, word))));
  return is;
}
const SOMEONES = new WeakMap<LeadLife['people'], Map<string, boolean>>();
/** What a typed word is compared by: made once, and not for each of a thousand names. */
function typedOnce(word: string): ru.TypedName {
  let typed = typedWords.get(word);
  if (!typed) {
    if (typedWords.size > 3000) typedWords.clear();
    typedWords.set(word, typed = ru.typedName(word));
  }
  return typed;
}
const ONE_WORD = /^\p{L}+$/u;
const typedWords = new Map<string, ru.TypedName>();
const nameParts = new Map<string, { all: Set<string>; parts: string[] }>();

/** Somebody else's: "Leo's trip to Oslo", "her new job", «переезд Лео». "Moving in with Leo" is mine. */
function somebodyElses(question: string, about: string, life: LeadLife): boolean {
  if (/(?<!\p{L})(?:his|her|their|your|its|его|ее|их|твой|твоя|твое|твои|ваш\p{L}*)(?!\p{L})|\p{L}'s? (?!going|gonna)\p{L}/u.test(about)) return true;
  const people = asking(life.found, question, life.today).names.flat();
  if (!people.length || !ru.isCyrillic(about)) return false;
  return about.split(' ').some((word, n, all) => n > 0 && word.length > 1 && people.some((name) => sameName(name, word)) && !/^(?:с|со|к|ко|у|от|и|на|в|для|про|о|об)$/u.test(all[n - 1]));
}

/** "scared to move, how did it go last time", "new job nerves, was it hard last time". */
const FEELING = /^(?:(?:i'm|im|i am|i|we're|we) )?(?:(?:so|really|very|kinda|a bit|a little) )*(?:scared|nervous|anxious|worried|excited|afraid|stressed|thinking|planning|about|going)(?: (?:to|of|about|for))? |,? (?:nerves|jitters|anxiety|stress)$|^(?:(?:я|мне) )?(?:(?:очень|так) )?(?:страшно|боюсь|волнуюсь|нервничаю)(?: (?:перед|за|из-за))? /gu;
const JOB_WORDS = /\b(?:job|work|office|team|boss|studio|company|colleagues?|coworkers?|designer|role|promot\w*)\b|(?<!\p{L})(?:работ\p{L}*|офис\p{L}*|команд\p{L}*|начальни\p{L}*|коллег\p{L}*|должност\p{L}*)/iu;
const HOME_WORDS = /\b(?:mov(?:ed|ing)|boxes|box|unpack\w*|pack(?:ed|ing)|keys|flat|apartment|home|house|neighbou?rs?|landlord|furniture|kitchen)\b|(?<!\p{L})(?:перее\p{L}*|короб\p{L}*|ключ\p{L}*|квартир\p{L}*|дом(?:а|е|ой)?|сосед\p{L}*|мебел\p{L}*|кухн\p{L}*)(?!\p{L})/iu;

export function aboutAgain(question: string, all: LeadLife, marks: Marks): Reply | null {
  const asked = askedAgain(question);
  if (!asked || NEVER.test(asked.about)) return null;
  if (asked.next && /(?<!\p{L})(?:был|была|было|были)(?!\p{L})/u.test(tidy(question))) return null; // «какой год был самым тяжёлым» is over
  asked.about = asked.about.replace(FEELING, '') || asked.about;
  const life = askedOf(all, asking(all.found, question, all.today).names.flat());
  const { about } = asked;
  const russian = ru.isCyrillic(question);
  const hide: Hide = careHidden(marks, question, life.today) as Hide;
  // "How was Lisbon in 2021?": only what is from that time
  const { times } = timesIn(question, life.today);
  if (times.length > 1 || (times.length && asked.next)) return null;
  const at = times[0] ? within(times[0]) : null;
  if (/birthday|\bbday\b|\bb-day\b|рожден/u.test(about) || somebodyElses(question, about, life)) return null; // birthdays are in party.ts
  // a past one that isn't here at all is left to the search, which may know it by other words
  const cantTell = (some: Event[]) => (asked.next || some.length ? cant(asked, some.some(({ day }) => (!at || at(day)) && hide?.({ day, kind: 'my note', text: '' })), russian) : null);
  if (!NOT_A_START.test(about)) {
    // a job named by its company: "How did my first day at Lumen go?"
    const that = asked.next || !A_START.test(about) ? null : jobs(life).find(({ at }) => at !== undefined && namesIt(about, at));
    if (that) return hide?.({ day: that.day, kind: 'LinkedIn', text: '' }) ? null : tell({ event: that, how: 'that', close: JOB_WORDS, moods: !/\bday\b|(?<!\p{L})день/u.test(about) }, asked, life, hide, russian);
    if (A_JOB.test(about)) {
      const found = newest(jobs(life), asked, life, hide, at);
      return (found && tell({ ...found, close: JOB_WORDS, moods: true }, asked, life, hide, russian)) ?? cantTell(jobs(life));
    }
  }
  if (A_MOVE.test(about)) {
    const found = newest(moves(life), asked, life, hide, at);
    return (found && tell({ ...found, close: HOME_WORDS, moods: true }, asked, life, hide, russian)) ?? cantTell(moves(life));
  }
  const called = asked.next ? null : pets(life, null).find(({ day, lines }) => (!at || at(day)) && lines.some(({ text }) => { const name = PET_NAME.exec(text)?.[1]; return name !== undefined && about.split(/[^\p{L}]+/u).some((word) => word.length > 1 && sameName(name, word)); }));
  if (called && /(?<!\p{L})(?:first|new|adopt\p{L}*|got|get\p{L}*|brought|bring\p{L}*|came|home|beginning|перв\p{L}*|нов\p{L}*|взя\p{L}*|завел\p{L}*|появил\p{L}*)(?!\p{L})/u.test(about)) {
    const name = called.lines.map(({ text }) => PET_NAME.exec(text)?.[1]).find(Boolean) as string;
    if (!hide?.({ day: called.day, kind: 'my note', text: '' })) return tell({ event: called, how: 'that', close: re(`(?<!\\p{L})${name}(?!\\p{L})`), moods: false }, asked, life, hide, russian);
  }
  const animal = ANIMALS.find(([, named]) => named.test(about))?.[0] ?? (PET.test(about) ? null : undefined);
  if (animal !== undefined && A_PET.test(about)) {
    const pet = pets(life, animal).find(({ day }) => !at || at(day));
    if (!pet || hide?.({ day: pet.day, kind: 'my note', text: '' })) return asked.next || pet ? cantTell(pet ? [pet] : []) : null;
    const name = pet.lines.map(({ text }) => PET_NAME.exec(text)?.[1]).find(Boolean);
    return tell({ event: pet, how: at || asked.loose ? 'that' : 'last', close: name ? re(`(?<!\\p{L})${name}(?!\\p{L})`) : null, moods: false }, asked, life, hide, russian);
  }
  if (TRAVELS.test(about) || !asked.loose || asked.known) {
    const trip = tripAgain(question, asked, life, hide, at, russian);
    if (trip) return trip;
  }
  return asked.known ? null : otherAgain(question, asked, life, hide, at, russian);
}
