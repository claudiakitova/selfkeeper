// "How long?" after "When did I go to Japan?", "When is his birthday?" after "Who is Leo?", "Which ones?" after "How many trips did I
// take?": what is asked next in a few words, said in full with the person, the place or the day of the question before. The app
// answered "Nothing here says so" to all of them, or that it doesn't know who "he" is.
//
// Only a question that can't stand by itself: with "he", "there", "that day" in it, or nothing but "how long". What it means in full
// goes the way of any other question. "And in 2024?" and "and Anna?" are in followup.ts.
//
// In English and Russian. Phone-only.

import { placeTo } from './answers.ts';
import { addDays, when } from './dates.ts';
import * as ru from './words.ts';

export type Before = {
  /** the first name of the one person the question before is about, as my chats have it */
  person: string | null;
  /** the one place in it */
  place: string | null;
  /** the one day it is about */
  day: string | null;
};

const HARD = /(?<!\p{L})(?:di(?:e|es|ed|ing)|dead|death|kill\p{L}*|suicid\p{L}*|hurt\p{L}*|passed away|умер\p{L}*|умр\p{L}*|смерт\p{L}*|убь?\p{L}*|самоуб\p{L}*)(?!\p{L})/iu;
const START = /^(?:(?:and|so|ok|okay|but|then|also|а|и|ну|так|тогда),? )+(?=\S)/iu;
const re = (text: string) => new RegExp(`^(?:${text})$`, 'iu');

/** A time said at the end of the question before: "in 2020", "last year", "in May 2026". */
const ITS_TIME = /(?<!\p{L})(?:(?:in|during|over) )?(?:(?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|fall|autumn|winter) (?:of )?)?(?:19|20)\d\d$|(?<!\p{L})last (?:year|month|week|summer|winter|spring|fall|weekend)$/iu;
const ITS_TIME_RU = /(?<!\p{L})(?:(?:в|за|во) )?(?:\p{L}+ )?(?:19|20)\d\d(?: год[уа]?)?$|(?<!\p{L})(?:в )?прошл\p{L}+ (?:году|месяце|неделе|летом|зимой|весной|осенью)$/iu;

const THERE = [
  [re('how long(?: (?:was|were|did) (?:it|that|this|i|we|the trip)(?: (?:there|stay|last|stay there))?)?(?: for)?|how many days(?: (?:was|were) (?:it|that|i|we)(?: there)?)?|for how long'), 'How many days was I in $?'],
  [re('(?:with )?(?:who|whom)(?: (?:was|were|did) (?:i|we)(?: (?:go|travel|there))?)?(?: with)?(?: there)?|who (?:was|were) with (?:me|us)(?: there)?|who (?:came|went)(?: with (?:me|us))?'), 'Who was I with in $?'],
  [re('what did (?:i|we) (?:do|see)(?: there)?|what (?:happened|was there)(?: there)?'), 'What did I do in $?'],
  [re('when(?: (?:was|were) (?:it|that|this|i|we)(?: there)?| did (?:i|we) go(?: there)?)?|what year(?: was (?:it|that))?'), 'When was I in $?'],
  [re('how (?:did (?:i|we) feel|was i|was my mood)(?: there)?'), 'How did I feel in $?'],
  [re('how was (?:it|that|the trip)(?: there)?|(?:did i|did we) (?:like|enjoy) (?:it|that)(?: there)?|was it (?:good|nice|fun)'), 'How was my trip to $?'],
  [re('how many (?:photos|pictures|pics)(?: did (?:i|we) take)?(?: there)?'), 'How many photos did I take in $?'],
  [re('how (?:much|far|many steps) did (?:i|we) walk(?: there)?|how many steps(?: there)?'), 'How much did I walk in $?'],
  [re("how many times(?: (?:was|were|have|did) (?:i|we)(?: (?:been|go|gone))?)?(?: there)?|how often"), 'How many times was I in $?'],
  [re('(?:when (?:was )?)?(?:the )?last time(?: (?:i|we) (?:was|were|went)(?: there)?)?|when (?:was|were) (?:i|we) last there|when did (?:i|we) last go(?: there)?'), 'When was I last in $?'],
  [re('(?:when (?:was )?)?(?:the )?first time(?: (?:i|we) (?:was|were|went)(?: there)?)?'), 'When did I first go to $?'],
  [re('why(?: did (?:i|we) go(?: there)?)?'), 'Why did I go to $?'],
] as [RegExp, string][];
const THERE_RU = [
  [re('(?:на )?(?:сколько|как долго)(?: (?:дней|времени))?(?: (?:я|мы|это|там|был[аио]?|пробыл[аи]?|провел[аи]?|длил[аио]сь|длилась|поездка))*'), 'Сколько дней я @ $в?'],
  [re('(?:а )?с кем(?: (?:я|мы|там|туда|был[аи]?|ездил[аи]?|летал[аи]?))*'), 'С кем я @ $в?'],
  [re('что (?:(?:я|мы|там) )*(?:делал[аи]?|видел[аи]?|было)(?: там)?'), 'Моя поездка $на'],
  [re('когда(?: (?:это|я|мы|там|был[аио]?|ездил[аи]?))*|в каком (?:году|месяце)(?: (?:это|был[аио]?))*'), 'Когда была моя поездка $на?'],
  [re('(?:как|каково) (?:(?:мне|нам|там|это|все|всё) )*(?:был[ао]|прошл[ао]|понравил[ао]сь)(?: там)?|(?:мне|нам) (?:там )?понравил[ао]сь|понравил[ао]сь(?: мне)?(?: там)?'), 'Как прошла поездка $на?'],
  [re('сколько (?:там )?(?:фото|фотографий|фоток)(?: (?:я|там|сделал[аи]?|сняла|снял))*'), 'Сколько фото я сделала $в?'],
  [re('сколько (?:(?:я|мы|там) )*(?:прошл[аи]|прошел|прошёл|ходил[аи]?|нагулял[аи]?)(?: там)?|сколько (?:там )?шагов(?: там)?'), 'Сколько шагов я @ $в?'],
  [re('сколько раз(?: (?:я|мы|там|туда|был[аи]?|ездил[аи]?))*'), 'Сколько раз я @ $в?'],
  [re('(?:а )?(?:когда )?(?:в )?последний раз(?: (?:когда|я|там|туда|был[аи]?|ездил[аи]?))*'), 'Когда я последний раз @ $в?'],
  [re('(?:зачем|почему)(?: (?:я|мы|туда|ездил[аи]?|поехал[аи]?|летал[аи]?))*'), 'Зачем я ездила $на?'],
] as [RegExp, string][];

/** A few words that ask about the day of the question before. */
const THAT_DAY = re("(?:how|where|what|who|whom|with whom)(?: (?:else|many (?:steps|photos)|much|far))?(?:'s| did| was| were)? ?(?:i|my mood|my day|we|it|the weather)?(?: (?:feel|sleep|walk|write|do|with|write with|talk to|listen to|take|like|go|be))*(?: else)?(?: (?:then|that day|that night|the night before))?");
const THAT_DAY_RU = re('(?:а )?(?:как|где|что|кто|с кем|сколько|кому)(?: (?:еще|ещё|я|мне|мы|у|меня|шагов|фото|настроение|спал[аоси]*|был[аио]?|делал[аи]?|писал[аи]?|переписывал[аись]*|прошл[аи]|прошел|чувствовал[аи]?|себя|слушал[аи]?|в|тот|день|тогда))*');
const MY_TRIPS = /^(?:what|which) (?:were|was|are|is) my (?:(?:last|first|longest|shortest) )?trips?$|^(?:which|what) trips did (?:i|we) /iu;
const HOW_MANY = /^(?:so |and )?how many (?<what>(?!times|days|years|months|hours|steps|messages|people)[\p{L} ]+?)(?<rest> (?:did|have|do|are|were) .+)$/iu;
const ONES = {
  which: re("which(?: ones?)?(?: (?:were|are) (?:they|those|these|it|that))?|what (?:ones|are they|were they|were those)|(?:list|show|name|tell)(?: me)? (?:them|those)(?: all)?|which (?:trips|places|countries|books|shows|movies|films)|where(?: to)?"),
  last: re('(?:when|what|which|where) (?:was|is|were) (?:the |my )?(?:last|latest|most recent)(?: one| trip)?|(?:the )?(?:last|latest)(?: one)?'),
  first: re('(?:when|what|which|where) (?:was|is|were) (?:the |my )?first(?: one| trip)?|(?:the )?first(?: one)?'),
  longest: re('(?:when|what|which|where) (?:was|is|were) (?:the |my )?(?<most>longest|shortest)(?: one| trip)?|(?:the )?(?<only>longest|shortest)(?: one)?'),
};
const HOW_MANY_RU = /(?:^|[^\p{L}])(?:сколько|какие|какая|когда)(?: (?:у меня|я|мы|всего|было|была|были|был|последняя|самая|моя|мои|сделал[аи]?|совершил[аи]?|прочитал[аи]?|прочла|прочел|посмотрел[аи]?))* (?<what>поезд(?:ок|ки|ка)|путешестви[йя]|книг[аи]?|сериалов|фильмов|стран\p{L}?|городов)/iu;
const ONES_RU = {
  which: re('(?:а )?(?:какие|какие именно|какие это|куда|что именно|перечисли|покажи|назови)(?: (?:их|именно|были|они|все|это))*'),
  last: re('(?:а )?(?:какая|когда|какой|куда)?(?: была| был)? ?(?:моя |самая |мой )?последн(?:яя|ий|юю)(?: (?:была|был|поездка|раз))*'),
  longest: re('(?:а )?(?:какая|какой)?(?: была| был| из них)* ?самая (?:длинная|долгая)(?: (?:была|поездка|из них))*'),
};
/** "When did I start the cello?": what I began. */
const BEGAN = /^when did i (?:first )?(?:start|begin|take up|learn|pick up|try)(?: (?:to )?(?:playing|play|learning|learn|doing|do|taking))? (?<what>(?:the |a |my )?\p{L}[\p{L} ]{1,30})$/iu;

/** The question in full, or null when it stands by itself, or the one before doesn't say of whom or what it is. */
export function ofThat(question: string, before: string, known: Before, today: string): string | null {
  const russian = ru.isCyrillic(question);
  const q = question.replace(/[’‘`]/gu, "'").replace(/[\s?!.…]+$/u, '').replace(/,/gu, '').replace(/\s+/gu, ' ').trim().replace(START, '');
  const had = before.replace(/[’‘`]/gu, "'").replace(/[\s?!.…]+$/u, '').trim();
  if (!q || q.length > 60 || had.length > 160 || HARD.test(q) || HARD.test(had)) return null;
  const { person, place, day } = known;
  const is = (list: [RegExp, string][]) => list.find(([asked]) => asked.test(q))?.[1] ?? null;

  if (person && !place) {
    const whose = russian ? hisRu(q, person) : his(q, person);
    if (whose) return whose;
  }
  const ago = /^how long ago(?: was (?:it|that|this))?$/iu.test(q) && !russian ? /^when (did (?:i|we) .+)$/iu.exec(had)?.[1] : null;
  if (ago) return `How long ago ${ago}?`;
  if (place) {
    const full = is(russian ? THERE_RU : THERE);
    if (full && !russian) return full.replace('$', () => place);
    if (full) {
      const was = /(?<!\p{L})(был[аи]?|ездил[аи]?|летал[аи]?|делал[аи]?)(?!\p{L})/iu.exec(`${q} ${had}`)?.[1].toLowerCase();
      const he = !!was && /л$/u.test(was);
      const [at, to] = [ru.placeIn(place) ?? `в ${ru.placeRu(place)}`, placeTo(place)];
      return full.replace('@', he ? 'был' : 'была').replace('сделала', he ? 'сделал' : 'сделала').replace('ездила', he ? 'ездил' : 'ездила').replace('$в', () => at).replace('$на', () => to);
    }
    if (!russian && /(?<!\p{L})there$/iu.test(q) && !/(?<!\p{L})(?:is|are|was|were) there$/iu.test(q)) return `${q.replace(/there$/iu, `in ${place}`)}?`;
    if (russian && /(?<!\p{L})там(?!\p{L})/iu.test(q)) return `${q.replace(/(?<!\p{L})там(?!\p{L})/iu, ru.placeIn(place) ?? `в ${ru.placeRu(place)}`)}?`;
  }

  const many = !russian && MY_TRIPS.test(had) ? { what: 'trips', rest: ' did I take' } : (russian ? HOW_MANY_RU : HOW_MANY).exec(had)?.groups;
  if (many && !russian) {
    const what = many.what.trim();
    const trips = /^(?:trips?|vacations?|holidays?|travels)$/iu.test(what);
    if (ONES.which.test(q)) return trips ? `What were my trips${ITS_TIME.exec(had) ? ` ${ITS_TIME.exec(had)![0].trim()}` : ''}?` : `Which ${what}${many.rest}?`;
    const [last, first, most] = [ONES.last.test(q), ONES.first.test(q), ONES.longest.exec(q)?.groups];
    if (trips && (last || first || most)) return `What was my ${last ? 'last' : first ? 'first' : (most!.most ?? most!.only)} trip?`;
    if (last && /^books?$/iu.test(what)) return 'What did I read last?';
    if (last && /^(?:shows?|movies?|films?|series)$/iu.test(what)) return 'What did I watch last?';
    if (last && /^(?:countries|cities|places|towns)$/iu.test(what)) return 'Where did I go last?';
  }
  if (many && russian) {
    const trips = /^(?:поезд|путеш)/iu.test(many.what);
    const time = ITS_TIME_RU.exec(had)?.[0].trim();
    if (ONES_RU.which.test(q)) return trips ? `Какие у меня были поездки${time ? ` ${time}` : ''}?` : /^книг/iu.test(many.what) ? 'Какие книги я читала?' : /^стран/iu.test(many.what) ? 'В каких странах я была?' : /^город/iu.test(many.what) ? 'В каких городах я была?' : 'Что я смотрела?';
    if (trips && ONES_RU.last.test(q)) return 'Когда была последняя поездка?';
    if (trips && ONES_RU.longest.test(q)) return 'Какая поездка была самой длинной?';
  }

  const began = russian ? null : BEGAN.exec(had)?.groups?.what;
  if (began && /^do i still(?: (?:do|play|go|practice|make)(?: (?:it|that|there))?)?$/iu.test(q)) return `Do I still play ${/^(?:the|a|my) /iu.test(began) ? began : `the ${began}`}?`;
  if (began && /^(?:how(?:'s| is) (?:it|that) going|how(?:'s| is) it)$/iu.test(q)) return `How is ${/^(?:the|a|my) /iu.test(began) ? began : `the ${began}`} going?`;

  if (day) {
    const on = (one: string) => (russian ? ru.date(when(one)) : when(one));
    const beside = russian ? /^(?:что )?(?:за )?(?:(?:накануне|день раньше|за день до(?: этого)?)|(на следующий день|день спустя|на другой день|а потом|потом))(?: что)?$/iu.exec(q) : /^(?:what about |how about )?(?:on )?(?:the )?(?:(?:day before|previous day)|(day after|next day|following day))(?: that)?$/iu.exec(q);
    if (beside) {
      const other = addDays(day, beside[1] ? 1 : -1);
      return other > today ? null : russian ? `Что было ${on(other)}?` : `What did I do on ${on(other)}?`;
    }
    if (russian ? THAT_DAY_RU.test(q) : THAT_DAY.test(q)) {
      const said = q.replace(russian ? / ?(?<!\p{L})(?:в тот день|тогда)(?!\p{L})/iu : / ?(?<!\p{L})(?:then|that day|that night|the night before)$/iu, '').replace(russian ? /(?<=\p{L}) (?:еще|ещё)(?!\p{L})/iu : /(?<=^\p{L}+) else/iu, '').trim();
      return said.split(' ').length < 2 ? null : `${said} ${russian ? '' : 'on '}${on(day)}?`;
    }
  }
  // "that year", "then": only when it says so
  const time = (russian ? ITS_TIME_RU : ITS_TIME).exec(had)?.[0].trim();
  if (time) {
    const then = russian ? /(?<!\p{L})(?:в (?:тот|то|том) (?:год|году|месяц|месяце|время)|тогда)$/iu : /(?<!\p{L})(?:(?:in |during )?that (?:year|month|summer|winter|spring|fall|week|time)|(?:back )?then|at that time)$/iu;
    if (then.test(q)) return `${q.replace(then, time)}?`;
  }
  return null;
}

/** "When is his birthday", "how did we meet", with the name in it. */
function his(q: string, name: string): string | null {
  if (!/(?<!\p{L})(?:he|she|they|him|her|them|his|hers|their|we|us)(?:'s)?(?!\p{L})/iu.test(q)) return null;
  const met = /^(?:when|how|where) (?:did|have) we (?:first )?(?:meet|met)$/iu.test(q);
  if (met) return `${q.replace(/ we (?:first )?(?:meet|met)$/iu, ` I meet ${name}`)}?`;
  let said = q
    .replace(/(?<!\p{L})(?:he|she|they)'s(?!\p{L})/iu, `${name} is`).replace(/(?<!\p{L})(?:his|their)(?!\p{L})/iu, `${name}'s`)
    .replace(/(?<!\p{L})her (?=\p{L})(?!(?:in|on|at|for|to|with|about|last|first|most|this|when|yesterday|today|again|now|back|a|the)(?!\p{L}))/iu, `${name}'s `)
    .replace(/(?<!\p{L})(?:between us|with each other)(?!\p{L})/iu, `between me and ${name}`).replace(/(?<!\p{L})(?:him|her|them)(?!\p{L})/iu, name).replace(/(?<!\p{L})(?:he|she|they)(?!\p{L})/iu, name);
  if (said === q) {
    // "we" is the two of us only in what two do
    if (!/(?<!\p{L})(?:meet|talk|write|text|speak|see each other|live|move|know|together|fight|laugh|travel|go|do)(?!\p{L})/iu.test(q)) return null;
    said = q.replace(/(?<!\p{L})(did|do|have|were|are) we(?!\p{L})/iu, (_, verb: string) => `${/^are$/iu.test(verb) ? 'are' : verb} ${name} and I`).replace(/(?<!\p{L})us(?!\p{L})/iu, `me and ${name}`);
  }
  return said === q ? null : `${said}?`;
}

function hisRu(q: string, name: string): string | null {
  // of a family word two cases are known, of whom and to whom; a name is found in any
  const who = (n: number) => (n === 1 || n === 2 ? ru.personRu(name, n) : name);
  if (/^(?:когда|где|как) мы (?:впервые )?(?:познакомились|встретились)$/iu.test(q)) return `${q} с ${who(4)}?`;
  if (/^(?:когда )?(?:у (?:него|нее|неё|них) )?(?:день рождения|др)(?: у (?:него|нее|неё|них))?$|^когда (?:его|ее|её) день рождения$/iu.test(q)) return `Когда день рождения у ${who(1)}?`;
  if (/^сколько (?:сейчас )?(?:ему|ей)(?: сейчас)? лет$|^сколько лет (?:ему|ей)$/iu.test(q)) return `Сколько лет ${who(2)}?`;
  if (/^(?:как )?давно мы (?:знакомы|дружим|вместе|знаем друг друга)$|^сколько (?:лет )?мы (?:знакомы|дружим|вместе)$/iu.test(q)) return `Давно мы знакомы с ${who(4)}?`;
  if (/^как часто мы (?:пишем|переписываемся|общаемся)(?: друг другу)?$/iu.test(q)) return `Как часто я пишу ${who(2)}?`;
  const said = q
    .replace(/(?<!\p{L})(с|со) (?:ним|ней|нею|ними)(?!\p{L})/iu, `с ${who(4)}`).replace(/(?<!\p{L})у (?:него|нее|неё|них)(?!\p{L})/iu, `у ${who(1)}`).replace(/(?<!\p{L})(?:о|об|обо) (?:нем|нём|ней|них)(?!\p{L})/iu, `про ${who(3)}`)
    .replace(/(?<!\p{L})про (?:него|нее|неё|них)(?!\p{L})/iu, `про ${who(3)}`).replace(/(?<!\p{L})(?:ему|ей)(?!\p{L})/iu, who(2)).replace(/(?<!\p{L})(?:он|она|они)(?!\p{L})/iu, who(0));
  return said === q ? null : `${said}?`;
}
