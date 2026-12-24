// The countries I've been to, counted once for My life so far and for Ask: the ones of my trips, and the ones I lived in.
// Ask's own sentence counts my trips, as the computer's does (answers.py), so what home adds is said after it and both
// give one number. Phone-only.

import { joined } from './dates.ts';
import type { Reply } from './lead.ts';
import { homeRuns, type Life } from './life.ts';
import * as ru from './words.ts';

export type Countries = { home: string[]; trips: string[]; /** each once, home first */ all: string[] };

export function countriesOf(life: Pick<Life, 'homes' | 'trips' | 'countryOf'>): Countries {
  const each = (names: string[]) => [...new Set(names.filter(Boolean))];
  const home = each(homeRuns(life.homes).map((run) => life.countryOf(run.place)));
  const trips = each(life.trips.flatMap((trip) => trip.countries));
  return { home, trips, all: each([...home, ...trips]) };
}

/** All my trips, with no year or month asked; a longer list ("at least 9") has no exact count to add to. */
const ON_TRIPS = /^I went to (\d+) countr(?:y|ies) on my trips: .+\.$|^В моих поездках (\d+) стран[аы]?: .+\.$/u;

/** "I went to 4 countries on my trips: Poland, Portugal, Turkey and Japan. With home, in Germany, that makes 5." */
export function withHome(reply: Reply, counted?: () => Countries): Reply {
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
