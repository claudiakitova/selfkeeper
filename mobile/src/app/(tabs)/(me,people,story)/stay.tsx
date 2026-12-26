// How many still write a year later: how many of the people I wrote with still wrote with me twelve months on (core/stay.ts). Two counts about
// everybody and no name: whether one person stays is nothing a count can say, and the page says so.

import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';

import { yearNow } from '../../../core/ahead-people.ts';
import { inTen, oftenWords, someAlone, someWords, STAY_LIMITS, stayNote, type YearLater } from '../../../core/stay.ts';
import { HowOften } from '../../../ui/ahead/parts';
import { usePeopleAhead } from '../../../ui/ahead/waiting';
import { goTo } from '../../../ui/go';
import { Button, Screen, T } from '../../../ui/kit';
import { Loading } from '../../../ui/start';

export default function AYearLater() {
  const read = usePeopleAhead();
  const [found, setFound] = useState<YearLater | null | undefined>(undefined);
  useEffect(() => {
    if (!read) return undefined;
    const wait = setTimeout(() => setFound(yearNow(read)), 0);
    return () => clearTimeout(wait);
  }, [read]);
  const title = <Stack.Screen options={{ title: 'How many still write a year later' }} />;
  if (found === undefined) return <>{title}<Loading /></>;
  return (
    <Screen padTop={false}>
      {title}
      {found ? (
        <>
          {found.often ? <HowOften words={oftenWords(found.often)} count={inTen(found.often)} /> : null}
          {found.some ? <HowOften words={found.often ? someWords(found.some) : someAlone(found.some)} count={inTen(found.some)} /> : null}
          <T>{STAY_LIMITS}</T>
          <T kind="small" soft>
            {stayNote(found)}
          </T>
        </>
      ) : (
        <>
          <T>This needs more chats, over more than two years.</T>
          <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
        </>
      )}
    </Screen>
  );
}
