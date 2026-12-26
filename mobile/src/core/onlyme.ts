// What only I can say: which of my photos is the best, which trip was. "What's my best photo?" got a list of months with how
// many photos each has, and "What was my best trip?" the oldest one. Now it says that this is mine to tell, and what is
// known: how many photos there are, the longest trip and the one with the most photos. A line of mine that calls a trip my
// best or my favorite is the answer. In English and Russian.
//
// Phone-only.

import { onDay, quote, tellable, tidy, trips, wrote, type TripTold } from './again.ts';
import { careHidden, timesIn, type Entry, type Marks } from './ask.ts';
import { count, joined, monthTitle, thousands } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const START = '^(?:(?:and|so|but|а|и|ну) )*';
const re = (text: string) => new RegExp(`${START}(?:${text})$`, 'u');
const BEST = '(?:(?:very|absolute|single|all time|самая|самое|самые|самую) )?(?:best|favou?rite|nicest|prettiest|greatest|most beautiful|loveliest|coolest|top|worst|лучш(?:ее|ие|ая|ую|ий|им|ей)|худш(?:ее|ая|ий|ую|ей)|любим(?:ое|ые|ая|ую|ый)|красив(?:ое|ая|ую|ые))';
const PHOTO = '(?:photos?|pictures?|pics?|shots?|images?|selfies?|фото|фотк[аиу]|фотографи[яию]|снимок|снимки|селфи)';
const TRIP = '(?:trips?|vacations?|holidays?|travels?|journeys?|getaway|поездк[аиу]|поездкой|путешестви(?:е|я|ем)|отпуск(?:ом)?)';
/** "ever", "of my life", or a time, which is read by itself. */
const EVER = '(?: (?:ever|of all time|of my life|so far|i ever (?:took|had|made)|i (?:took|had|made)|i have|here|в (?:моей )?жизни|за вс[её] время|(?:last|this) \\p{L}+|(?:19|20)\\d\\d|прошл\\p{L}+ \\p{L}+|(?:of|from|in|за|в) .+))?';
const OPENS = "(?:(?:what|which)(?:'s| is| are| was| were)? |show(?: me)? |(?:какая|какое|какой|какие)(?: (?:из моих|у меня|был[аои]?))* |покажи(?: мне)? )?(?:one of )?(?:my |the |our |мо[йяеию] |мою |наша |наш )?";
const ASKS = (thing: string) => [
  re(`${OPENS}${BEST} (?:мо[йяеи] |наша |наш )?${thing}${EVER}`),
  re(`(?:which|what)(?: of my| of the)? ${thing} (?:is|was|are|were|do i like|did i like|did i love|did i enjoy|i liked)(?: (?:my|the))? (?:${BEST}|(?:the )?most)${EVER}`),
  re(`как(?:ая|ое|ой|ие) (?:из моих )?${thing}(?: (?:у меня|был[аои]?|мо[яей]|сам\\p{L}+))* ${BEST}${EVER}`),
];
const [BEST_PHOTO, BEST_TRIP] = [ASKS(PHOTO), ASKS(TRIP)];
const MY_PHOTOS = re('(?:(?:can|could) i see|show(?: me)?|i want to see|let me see|open|see|where are|где|покажи(?: мне)?|открой) (?:all )?(?:my|the|мои|все мои|все)? ?(?:photos|pictures|pics|фото|фотки|фотографии)');
const CALLED_SO = /\b(?:best|favou?rite) (?:\p{L}+ )?(?:trip|vacation|holiday|journey)\b|\b(?:trip|vacation|holiday|journey) of my life\b|(?<!\p{L})(?:лучш|любим)\p{L}+ (?:\p{L}+ )?(?:поездк|путешестви|отпуск)/iu;
const WORST = /\bworst\b|худш/u;

export function onlyMine(question: string, life: LeadLife, marks: Marks): Reply | null {
  const q = tidy(question);
  const photo = BEST_PHOTO.some((one) => one.test(q));
  const all = !photo && MY_PHOTOS.test(q);
  if (!photo && !all && !BEST_TRIP.some((one) => one.test(q))) return null;
  const russian = ru.isCyrillic(question);
  const { times, vague } = timesIn(question, life.today);
  if (times.length > 1 || vague) return null;
  const [label, first, last] = times[0] ?? [null, 0, 9999 * 12];
  const in_ = (day: string) => { const month = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1; return month >= first && month <= last; };
  // "the best photo of Leo", "my best trip to Japan": something else is asked than all of them
  if (!label && / (?:of|from|in|за|в) (?!all time|my life|моей жизни|жизни|вс[её] время)/u.test(q.replace(/^.*?(?:one of|which of|what of) (?:my|the)/u, ''))) return null;
  const upper = (text: string) => `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;
  const within = label && (russian ? ` ${ru.during(first, last)}` : ` ${/^\p{L}+ to |^(?:19|20)\d\d to /u.test(label) ? 'from' : 'in'} ${label}`);
  const time = within || '';

  if (photo || all) {
    const n = [...(life.months ?? [])].reduce((sum, [month, view]) => sum + (in_(month) ? view.photos : 0), 0);
    if (!n) return null;
    const many = russian ? `${ru.thousandsRu(n)} фото` : count(n, 'photo');
    const since = label ? ` from ${label}` : ''; // "from June to August 2026", "from 2023"
    const where = russian ? `${n === 1 ? 'Здесь' : 'Всего здесь'}${time} ${many}, по месяцам ${n === 1 ? 'оно' : 'они'} в «Моей истории».` : n === 1 ? `The one photo${since} is in My story.` : `My ${thousands(n)} photos${since || ' here'} are in My story, month by month.`;
    const own = russian ? 'Какое фото лучшее, могу сказать только я.' : 'Which photo is the best, only I can say.';
    return { kind: 'answer', say: photo ? `${own} ${where}` : where, from: 'photos', lines: [], rest: [], sure: true, apart: photo ? true : undefined, open: 'story' } as Reply;
  }

  const hide = careHidden(marks, question, life.today) as ((entry: Entry) => boolean) | null;
  const own = russian ? (WORST.test(q) ? 'Какая поездка худшая, могу сказать только я.' : 'Какая поездка лучшая, могу сказать только я.') : `Which trip was the ${WORST.test(q) ? 'worst' : 'best'}, only I can say.`;
  const been = trips(life).filter(({ start, entry }) => in_(start) && !hide?.(entry));
  if (!been.length) return null;
  if (WORST.test(q)) return { kind: 'unknown', why: own, rest: [], sure: true };
  const said = life.found.find((entry) => wrote(entry) && in_(entry.day) && CALLED_SO.test(entry.text) && !hide?.(entry) && tellable(life, entry.text));
  if (said) return { kind: 'answer', say: russian ? `${upper(onDay(said.day, true))}, мои слова: ${quote(said.text, true, 25)}` : `${upper(onDay(said.day, false))} I wrote: ${quote(said.text, false, 25)}`, from: 'mine', lines: [], rest: [], sure: true, day: said.day };
  const named = (trip: TripTold) => (russian ? ru.inWords(trip.places.slice(0, 2).map(ru.placeRu)) : joined(trip.places.slice(0, 2)));
  const month = ({ start }: TripTold) => (russian ? ru.monthLabel(Number(start.slice(0, 4)) * 12 + Number(start.slice(5, 7)) - 1) : monthTitle(start.slice(0, 7)));
  const daysOf = ({ days }: TripTold) => (russian ? `${days} ${ru.plural(days, 'день', 'дня', 'дней')}` : count(days, 'day'));
  if (been.length === 1) {
    return { kind: 'answer', say: russian ? `${own} Здесь${time} она одна: ${named(been[0])}, ${month(been[0])}, ${daysOf(been[0])}.` : `${own} There is one here${time}: ${named(been[0])}, ${month(been[0])}, ${daysOf(been[0])}.`, from: 'trips', lines: [been[0].entry], rest: [], sure: true, apart: true } as Reply;
  }
  const photos = ({ entry }: TripTold) => Number(/, ([\d,]+) photos?(?=:|$)/u.exec(entry.text)?.[1].replace(/,/g, '') ?? 0);
  const most = (of: (trip: TripTold) => number) => [...been].sort((a, b) => of(b) - of(a))[0];
  const [longest, seen] = [most(({ days }) => days), most(photos)];
  const pictured = photos(seen) > 0;
  const same = seen === longest;
  const say = russian
    ? `Самая длинная${time}: ${named(longest)}, ${month(longest)}, ${daysOf(longest)}.${!pictured ? '' : same ? ` Из неё же больше всего фото: ${ru.thousandsRu(photos(seen))}.` : ` Больше всего фото из поездки ${named(seen)}, ${month(seen)}: ${ru.thousandsRu(photos(seen))}.`}`
    : `My longest${time} was ${named(longest)} in ${month(longest)}, ${daysOf(longest)}${!pictured ? '.' : same ? `, and I took the most photos there, ${thousands(photos(seen))}.` : `. I took the most photos in ${named(seen)} in ${month(seen)}, ${thousands(photos(seen))}.`}`;
  return { kind: 'answer', say: `${own} ${say}`, from: 'trips', lines: (same || !pictured ? [longest] : [longest, seen]).map(({ entry }) => entry), rest: [], sure: true, apart: true } as Reply;
}
