// "How long have I lived in Germany?" and "When did I leave Lisbon?": my homes are kept by town and by the month I came. A country is
// asked by the town I live or lived in there, and leaving one town is moving to the next. Only a place that was my home is changed;
// a trip there stays the question it was.
//
// It comes before the rest of what Ask reads (asked.ts). Phone-only.

import { placeAsked } from './again.ts';
import { isCyrillic, placeIn } from './words.ts';

type Run = { place: string; from: string; until?: string };

const cleaned = (question: string) => question.toLowerCase().replace(/[’‘`]/gu, "'").replace(/ё/gu, 'е').replace(/[^\p{L}\p{N}'\s-]+/gu, ' ').replace(/\s+/gu, ' ').trim();

const FOR_LONG = /^(?:so |and )?how (?:long|many years|many months) (?:have|has|did) (?:i|we) (?:already |now )?(?:lived?|been living|been|living|stay(?:ed)?) (?:here )?in (?:[\p{L}' -]+?)(?: (?:now|already|so far|for))?$/u;
const CAME = /^(?:so |and )?(?:when|what year|which year|in what year|in which year) (?:did|have) (?:i|we) (?:first |last )?(?:move|moved|come|relocate|emigrate|immigrate|settle) (?:to|in) (?:live in )?(?:[\p{L}' -]+)$/u;
const LEFT = /^(?:so |and )?(?:when|what year|which year|in what year|in which year) (?:did|have) (?:i|we) (?:leave|left|move (?:away |out )?(?:from|of)|move out of|emigrate from) (?:[\p{L}' -]+)$/u;
const FOR_LONG_RU = /^(?:а |и )?(?:(?:сколько|как долго)(?: (?:лет|времени|месяцев))?|давно(?: ли)?) (?:я |мы )?(?:уже )?(?:(?:живу|живем|прожила?|прожили|жила?|жили) )?(?:я |мы )?(?:уже )?(?:здесь )?(?:(?:в|на|во) [\p{L} -]+?)(?: (?:живу|живем|прожила?|прожили|жила?|жили|уже|сейчас))?$/u;
const CAME_RU = /^(?:а |и )?(?:когда|в каком году) (?:я |мы )?(?:переехал[аи]?|приехал[аи]?|перебрал(?:ась|ся|ись)) (?:я |мы )?(?:жить )?(?:(?:в|на|во) [\p{L} -]+?)(?: жить)?$/u;
const LEFT_RU = /^(?:а |и )?(?:когда|в каком году) (?:я |мы )?(?:уехал[аи]?|переехал[аи]?|съехал[аи]?|эмигрировал[аи]?) (?:я |мы )?(?:из|с|со) (?:[\p{L} -]+)$/u;

/** The question about the town that was my home, or as it was. `homes` are the places I lived in, one after another. */
export function byMyHomes(question: string, homes: Run[], countryOf: (town: string) => string): string {
  if (!homes.length) return question;
  const russian = isCyrillic(question);
  const said = cleaned(question);
  const read = (en: RegExp, ru: RegExp) => (russian ? ru : en).test(said);
  // the question as it was typed: "Nice" and "nice" are not the same word
  const asked = placeAsked(question);
  const at = () => {
    if (!asked.known.length && !homes.some(({ place }) => asked.is(place))) return null;
    const town = homes.some(({ place }) => asked.is(place));
    return { town, is: ({ place }: Run) => (town ? asked.is(place) : asked.is(countryOf(place))) };
  };
  if (read(FOR_LONG, FOR_LONG_RU)) {
    const there = at();
    const mine = there ? homes.filter(there.is) : [];
    if (there?.town && /(?<!\p{L})(?:liv|жи[влт]|прожи)/u.test(said)) return question; // it is read as it is (since.ts)
    // two towns in one country are two answers, and what I left is told by "When did I live in"
    if (!mine.length || mine.some(({ place }) => place !== mine[0].place) || !there?.is(homes[homes.length - 1])) return question;
    return russian ? `Сколько я живу ${placeIn(mine[0].place) ?? `в ${mine[0].place}`}?` : `How long have I lived in ${mine[0].place}?`;
  }
  if (read(CAME, CAME_RU)) {
    const there = at();
    if (!there || (there.town && !russian)) return question;
    const first = homes.findIndex(there.is);
    return first < 0 ? question : russian ? `Когда я переехала в ${homes[first].place}?` : `When did I move to ${homes[first].place}?`;
  }
  if (!read(LEFT, LEFT_RU)) return question;
  const there = at();
  const last = there ? homes.findLastIndex(there.is) : -1;
  if (last < 0 || last === homes.length - 1) return question;
  return russian ? `Когда я переехала в ${homes[last + 1].place}?` : `When did I move to ${homes[last + 1].place}?`;
}
