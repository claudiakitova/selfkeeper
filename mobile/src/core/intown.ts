// How long I was in a town that a trip only passed through: "How many days was I in Kyoto?" is the one day my photos show me there, and not
// the two weeks of the trip to Tokyo and Kyoto. The trip's page has the same towns by the day (trip.ts: townsOf). Phone-only.

import { placeAsked, trips, type TripTold } from './again.ts';
import { addDays, count, joined, SHORT } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

/** A town with this much of a trip's known days is where I stayed: the whole trip counts for it, as for the first one of its name. */
const STAYED = 0.6;
const SAID = /^I was in .+? (?:for [\d,]+ days?|from|once|twice|[\d,]+ times)(?!\p{L})/u;
const SAID_RU = /^Во? .+ [\d\s]+(?:день|дня|дней)[:.]/u;

const md = (day: string) => `${SHORT[Number(day.slice(5, 7)) - 1]} ${Number(day.slice(8))}`;
/** "Apr 12, 2025", "Apr 12 to 14, 2025", or, with gaps, "Apr 6, 9 and 12, 2025" for a few and "between" for more. */
function daysSaid(days: string[]): string {
  const [first, last] = [days[0], days[days.length - 1]];
  const year = last.slice(0, 4);
  if (days.length === 1) return `${md(first)}, ${year}`;
  const next = days.every((day, i) => i === 0 || day === addDays(days[i - 1], 1));
  const span = first.slice(0, 7) === last.slice(0, 7) ? `${md(first)} to ${Number(last.slice(8))}, ${year}` : `${md(first)} to ${md(last)}, ${year}`;
  return next ? span : `between ${md(first)} and ${md(last)}, ${year}`;
}

/** The same as words.ts reads a span: "Apr 12–14, 2025". */
function daysSaidRu(days: string[]): string {
  const [first, last] = [days[0], days[days.length - 1]];
  const year = last.slice(0, 4);
  if (days.length === 1) return ru.date(`${md(first)}, ${year}`);
  const span = first.slice(0, 7) === last.slice(0, 7) ? `${md(first)}–${Number(last.slice(8))}, ${year}` : `${md(first)} – ${md(last)}, ${year}`;
  return `${ru.date(span)}${days.every((day, i) => i === 0 || day === addDays(days[i - 1], 1)) ? '' : ' (не каждый день)'}`;
}

/** The days of a trip in the towns asked about, or null when they are the whole trip or my data can't tell. */
function daysIn(trip: TripTold, is: (place: string) => boolean, townsOn: (day: string) => string[]): string[] | null {
  const asked = trip.places.filter(is);
  if (!asked.length || asked.includes(trip.places[0])) return null;
  const known: string[][] = [];
  const there: string[] = [];
  for (let day = trip.start; day <= trip.end; day = addDays(day, 1)) {
    const towns = townsOn(day);
    if (!towns.length) continue;
    known.push(towns);
    if (towns.some((town) => asked.includes(town))) there.push(day);
  }
  return !there.length || there.length >= known.length * STAYED ? null : there;
}

/** The answer about my days in a place, with only the days I was in that town, or null when it stands as it is. */
export function inTown(question: string, reply: Reply, at: LeadLife): Reply | null {
  if (!at.townsOn || reply.kind !== 'answer' || reply.from !== 'counted') return null;
  const russian = ru.isCyrillic(question);
  if (!(russian ? SAID_RU : SAID).test(reply.say)) return null;
  const said = [...reply.lines, ...reply.rest].filter(({ kind }) => kind === 'trip');
  const { is } = placeAsked(question);
  // the lines behind an answer can be of other trips too
  const told = trips(at).filter(({ entry, places }) => said.includes(entry) && places.some(is)).reverse();
  if (!told.length) return null;
  const { townsOn } = at;
  const parts = told.map((trip) => ({ trip, days: daysIn(trip, is, townsOn) }));
  if (!parts.some(({ days }) => days)) return null;
  const towns = [...new Set(told.flatMap((trip) => trip.places.filter(is)))];
  const all = parts.reduce((sum, { trip, days }) => sum + (days?.length ?? trip.days), 0);
  const whole = (trip: TripTold) => Array.from({ length: trip.days }, (_, i) => addDays(trip.start, i));
  const spans = parts.map(({ trip, days }) => (russian ? daysSaidRu : daysSaid)(days ?? whole(trip)));
  const [{ trip }] = parts;
  const during = parts.length === 1 ? daysSaid(whole(trip)).replace(/, \d{4}$/u, '') : '';
  if (russian) {
    const at_ = towns.map((town) => ru.placeIn(town) ?? `в ${ru.placeRu(town)}`).join(' и ');
    return { ...reply, say: `По моим данным, ${at_} ${ru.thousandsRu(all)} ${ru.plural(all, 'день', 'дня', 'дней')}: ${spans.join(' и ')}.` };
  }
  return { ...reply, say: `My data shows ${count(all, 'day')} in ${joined(towns)}${parts.length > 1 ? ` on ${count(parts.length, 'trip')}` : ''}: ${joined(spans)}${during ? `, on a trip from ${during}` : ''}.` };
}
