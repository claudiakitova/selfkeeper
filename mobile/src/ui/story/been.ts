// My list of countries and towns as My story shows it, for the list itself and the page that changes it.

import { useMemo } from 'react';

import { myCountries } from '../../core/been.ts';
import { townsOutOfCare, tripsOutOfCare } from '../../core/chapters.ts';
import { homeRuns, type Life } from '../../core/life.ts';
import { useLife } from '../LifeContext';

/** What stands in the address of the towns whose country isn't known ("Other places"). */
export const NO_COUNTRY = '-';

/** The list, and the places it is made of. A trip in a time I handle with care gives no "first Aug 2021" and no count here: its page asks
 * first; a town I was in only during such a time isn't named. */
export function useBeen(life: Life) {
  const { mine } = useLife();
  return useMemo(() => {
    const runs = homeRuns(life.homes);
    const places = { trips: tripsOutOfCare(life.trips, mine), towns: townsOutOfCare(life.towns, life.townMonths, mine), countryOf: life.countryOf };
    return { places, runs, list: myCountries(places, runs, mine) };
  }, [life, mine]);
}
