// My list of countries and towns as My story shows it, for the list itself and the page that changes it.

import { useMemo } from 'react';

import { myCountries, placesOf } from '../../core/been.ts';
import type { Life } from '../../core/life.ts';
import { useLife } from '../LifeContext';

/** What stands in the address of the towns whose country isn't known ("Other places"). */
export const NO_COUNTRY = '-';

/** The list, and the places it is made of. */
export function useBeen(life: Life) {
  const { mine } = useLife();
  return useMemo(() => {
    const places = placesOf(life, mine);
    return { places, list: myCountries(places, mine) };
  }, [life, mine]);
}
