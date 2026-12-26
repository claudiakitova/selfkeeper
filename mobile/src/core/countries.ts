// The countries I've been to, counted once for My life so far and for Ask: the ones of my trips, and the ones I lived in.
// Ask's own sentence counts my trips, as the computer's does (answers.py), so what home adds is said after it and both
// give one number. Phone-only.

import { asksBeen, landsOn, listChanged, saidBeen, type BeenLife } from './been.ts';
import { count, joined } from './dates.ts';
import type { Reply } from './lead.ts';
import { homeRuns } from './life.ts';
import { mineKey, saidUnder, type Mine } from './mine.ts';
import * as ru from './words.ts';

export type Countries = { home: string[]; trips: string[]; /** each once, home first */ all: string[]; /** I changed the list on My story (been.ts), and `all` is that list */ changed?: boolean; /** what my list says to "Have I been to France?" */ been?: (question: string) => string | null };

export function countriesOf(life: BeenLife, mine: Mine = {}): Countries {
  const each = (names: string[]) => [...new Set(names.filter(Boolean))];
  const home = each(homeRuns(life.homes).map((run) => life.countryOf(run.place)));
  const trips = each(life.trips.flatMap((trip) => trip.countries));
  // a trip I said was none still leaves its country on my list: the number is the list's then
  return listChanged(mine) || saidUnder(mine, mineKey.notSo('trip', '')).length ? { home, trips, all: landsOn(life, mine), changed: true, been: (question) => saidBeen(question, life, mine) } : { home, trips, all: each([...home, ...trips]) };
}

/** My own list, once I changed it: Ask says that one, not only the countries of my trips. */
const myList = (all: string[], russian: boolean): string =>
  russian ? `В моём списке ${all.length} ${ru.plural(all.length, 'страна', 'страны', 'стран')}${all.length ? `: ${ru.inWords(all.map(ru.placeRu))}` : ''}.` : `I've been to ${count(all.length, 'country', 'countries')}${all.length ? `: ${joined(all)}` : ''}.`;

const HOW_MANY = new RegExp(
  '^\\s*(?:(?:how many|which|what) countries (?:have i (?:ever )?(?:been (?:to|in)|visited|seen)|did i (?:visit|see|go to)|i(?:[’\']ve| have) (?:been (?:to|in)|visited|seen))(?: so far| in my life| ever)?' +
    '|(?:сколько|какие) стран[ы]? я (?:посети|виде|повида)[а-яё]*|в (?:скольких|каких) странах я (?:был|была|побывала?))\\s*[?.!]*$',
  'iu',
);
/** "How many countries have I been to?" once I changed the list, also when none of them comes from a trip, and whether I've been to a place only
 * I wrote down. Null when I changed nothing. */
export function aboutMyCountries(question: string, counted?: () => Countries): Reply | null {
  const number = HOW_MANY.test(question);
  if (!number && !asksBeen(question)) return null;
  const { all, changed, been } = counted?.() ?? { all: [] };
  const say = changed ? (number ? myList(all, ru.isCyrillic(question)) : been?.(question)) : null;
  return say ? { kind: 'answer', say, from: 'counted', lines: [], rest: [], sure: true, apart: true } : null;
}

/** All my trips, with no year or month asked; a longer list ("at least 9") has no exact count to add to. */
const ON_TRIPS = /^I went to (\d+) countr(?:y|ies) on my trips: .+\.$|^В моих поездках (\d+) стран[аы]?: .+\.$/u;

const EVERY_TRIP = /^I went to (?:at least )?\d+ countr(?:y|ies) on my trips: |^В моих поездках (?:не меньше )?\d+ стран[аы]?: /u;

/** "I went to 4 countries on my trips: Poland, Portugal, Turkey and Japan. With home, in Germany, that makes 5." */
export function withHome(reply: Reply, counted?: () => Countries): Reply {
  if (reply.kind === 'answer' && EVERY_TRIP.test(reply.say)) {
    const { all, changed } = counted?.() ?? { all: [] };
    if (changed) return { ...reply, say: myList(all, ru.isCyrillic(reply.say)) };
  }
  const said = reply.kind === 'answer' && counted ? ON_TRIPS.exec(reply.say) : null;
  if (reply.kind !== 'answer' || !said || !counted) return reply;
  const { home, trips, all } = counted();
  const more = home.filter((country) => !trips.includes(country));
  if (!more.length || Number(said[1] ?? said[2]) !== trips.length) return reply;
  const words = said[2]
    ? `${more.length > 1 ? 'Вместе с моими домами' : 'Вместе с домом'} (${ru.inWords(more.map(ru.placeRu))}) их ${all.length}.`
    : `With ${more.length > 1 ? 'my homes' : 'home'}, in ${joined(more)}, that makes ${all.length}.`;
  return { ...reply, say: `${reply.say} ${words}` };
}
