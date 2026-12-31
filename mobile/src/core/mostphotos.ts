// "Where did I take the most photos?", «Где у меня больше всего фото?»: my photos counted by the town they are from. The search found
// one photo's caption for it.
//
// In English and Russian. Phone-only.

import { tidy } from './again.ts';
import { careOf } from './chapters.ts';
import { thousands } from './dates.ts';
import type { LeadLife, Reply } from './lead.ts';
import * as ru from './words.ts';

const re = (text: string) => new RegExp(`^(?:${text})$`, 'u');
const PHOTOS = '(?:photos|pictures|pics|photographs)';
const IN = '(?: (?:in|during) (?<year>(?:19|20)\\d\\d|this year|last year))?';
const AWAY = '(?<away> (?:away from home|outside (?:of )?home|on (?:my )?(?:trips?|travels|vacation)|when (?:i )?travel(?:l?ing)?|abroad))?';
const ASKED = [
  re(`where (?:did|do|have) i (?:usually )?(?:take|taken|took|make|have) (?:the most|most(?: of my)?|most of my) ${PHOTOS}${AWAY}${IN}`),
  re(`where (?:are|were) (?:most of my|the most of my|most) ${PHOTOS}(?: from| taken)?${AWAY}${IN}`),
  re(`(?:what|which) (?:place|city|town|country) (?:do|did|have) i (?:have |take |taken |took |photograph(?:ed)? )*(?:the )?most(?: ${PHOTOS})?(?: (?:in|of|from))?${AWAY}${IN}`),
  re(`(?:my )?most photographed (?:place|city|town)${AWAY}${IN}`),
];
const IN_RU = '(?: (?:в|за) (?<year>(?:19|20)\\d\\d|этом году|прошлом году)(?: году| год)?)?';
const AWAY_RU = '(?<away> (?:не дома|вне дома|в поездк\\p{L}+|в путешестви\\p{L}+|за границей))?';
const ASKED_RU = [
  re(`(?:где|в каком (?:городе|месте)) (?:я )?(?:(?:сделал[аи]?|снял[аи]?|сняла|снимал[аи]?|фотографировал[аи]?|у меня) )?(?:больше всего|большинство)(?: (?:моих )?(?:фото|фотографий|фоток|снимков))?(?: (?:сделал[аи]?|снимал[аи]?|фотографировал[аи]?|сделано))?${AWAY_RU}${IN_RU}`),
  re(`(?:где|откуда) (?:сделано |сделана )?больш\\p{L}+(?: часть| всего| из)? (?:моих )?(?:фото|фотографий|фоток)${AWAY_RU}${IN_RU}`),
];

export function aboutMostPhotos(question: string, life: LeadLife): Reply | null {
  const q = tidy(question);
  const russian = ru.isCyrillic(question);
  const found = (russian ? ASKED_RU : ASKED).map((one) => one.exec(q)).find(Boolean)?.groups;
  if (!found || !life.months || (russian && !/фото|сня|снима|снимк/u.test(q)) || (!russian && !/photo|pic/u.test(q))) return null;
  const now = Number(life.today.slice(0, 4));
  const year = !found.year ? null : /^\d/u.test(found.year) ? found.year : String(/last|прошл/u.test(found.year) ? now - 1 : now);
  const homes = new Set(life.homes?.values() ?? []);
  const country = !russian && /which country|what country/u.test(q);
  const by = new Map<string, number>();
  for (const [month, { places }] of life.months) {
    if ((year && !month.startsWith(year)) || careOf(life.mine, month)) continue;
    for (const [place, n] of places) {
      if (found.away && homes.has(place)) continue;
      const name = country ? life.countryOf?.(place) ?? '' : place;
      if (name) by.set(name, (by.get(name) ?? 0) + n);
    }
  }
  const most = [...by].sort((a, b) => b[1] - a[1]);
  if (!most.length) return { kind: 'unknown', why: russian ? 'Фотографий с местом здесь нет.' : 'There are no photos with a place here.', rest: [], sure: true };
  const [[first, n], ...others] = most;
  const more = others.slice(0, 2);
  const when = year ? (russian ? ` в ${year} году` : ` in ${year}`) : '';
  if (russian) {
    const list = more.map(([place, m]) => `${ru.placeRu(place)} (${ru.thousandsRu(m)})`);
    const where = ru.placeIn(first) ?? `в ${ru.placeRu(first)}`;
    return { kind: 'answer', say: `Больше всего${when} фото ${where}: ${ru.thousandsRu(n)}.${list.length ? ` Дальше ${ru.inWords(list)}.` : ''}`, from: 'counted', lines: [], rest: [], sure: true };
  }
  const list = more.map(([place, m]) => `${place} (${thousands(m)})`);
  return { kind: 'answer', say: `In ${first}: ${thousands(n)} ${n === 1 ? 'photo' : 'photos'}${when}.${list.length ? ` Then ${list.join(' and ')}.` : ''}`, from: 'counted', lines: [], rest: [], sure: true };
}
