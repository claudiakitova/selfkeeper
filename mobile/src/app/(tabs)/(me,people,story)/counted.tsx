// The list behind a number on My life so far (?what=photos, posts or notes), a year to a row. A year of photos opens its page; a year
// of posts or notes opens here, a part at a time, and when there are only a few they are all here at once. The lists are made in
// core/counted.ts.

import { Stack, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';

import { countedYears, isListed, LISTED_TITLES, type Counted, type CountedYear } from '../../../core/counted.ts';
import { thousands } from '../../../core/dates.ts';
import { goTo } from '../../../ui/go';
import { Button, Group, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Fold } from '../../../ui/me/parts';
import { Loading } from '../../../ui/start';
import type { Hue } from '../../../ui/theme';

const STEP = 30;
const LOOKS: Record<string, [IconName, Hue]> = { photos: ['photo', 'photo'], posts: ['post', 'post'], notes: ['note', 'note'] };

export default function CountedPage() {
  const { what: asked } = useLocalSearchParams<{ what?: string }>();
  const { life, mine } = useLife();
  const what = isListed(asked) ? asked : 'photos';
  const years = useMemo(() => (life ? countedYears(life, what, mine) : []), [life, what, mine]);
  if (!life) return <Loading />;
  const [icon, tint] = LOOKS[what];
  const all = years.reduce((sum, { n }) => sum + n, 0);
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: LISTED_TITLES[what] }} />
      <T soft>{years.length ? `${thousands(all)} in ${years.length === 1 ? 'one year' : `${years.length} years`}` : `No ${what} here yet`}</T>
      {what === 'photos' && years.length ? (
        <Group>
          {years.map(({ year, line }, i) => (
            <Row key={year} icon={icon} tint={tint} title={year} detail={line} last={i === years.length - 1} onPress={() => goTo(`/year/${year}` as Href)} />
          ))}
        </Group>
      ) : all <= STEP ? (
        <Few of={years.flatMap((one) => one.all())} />
      ) : (
        years.map((one) => (
          <Fold key={one.year} icon={icon} tint={tint} title={one.year} detail={one.line}>
            <OneYear one={one} />
          </Fold>
        ))
      )}
    </Screen>
  );
}

function Few({ of }: { of: Counted[] }) {
  return of.length ? (
    <Group>
      {of.map(({ id, words, under, to }, i) => (
        <Row key={id} title={words} detail={under} last={i === of.length - 1} onPress={() => goTo(to as Href)} />
      ))}
    </Group>
  ) : null;
}

function OneYear({ one }: { one: CountedYear }) {
  const [shown, setShown] = useState(STEP);
  const all = useMemo(() => one.all(), [one]);
  const more = Math.min(STEP, all.length - shown);
  return (
    <>
      <Few of={all.slice(0, shown)} />
      {more > 0 ? <Button title={`Show ${more} more`} kind="quiet" onPress={() => setShown(shown + STEP)} /> : null}
    </>
  );
}
