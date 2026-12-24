// My 2027: the dates of the year I already know (src/core/coming.ts). First how long it is until the nearest one, then all of
// them by month: birthdays, how long it has been since I met someone or moved, trips, what I planned and what is in my
// calendar. Nothing on this page is a guess. A tap on a date says where it comes from and starts a plan for that day.
// Worked out a moment after the page opens, so it opens at once.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { bornYear, fileNotes } from '../../../core/about.ts';
import { byMonth, countdown, onDay, sureDates, untilWords, yearComing, type Sure } from '../../../core/coming.ts';
import { count, MONTH_NAMES } from '../../../core/dates.ts';
import { goTo } from '../../../ui/go';
import { Avatar, Button, Card, IconTile, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Dates } from '../../../ui/me/dates';
import { Choice, Choices, Section } from '../../../ui/me/parts';
import { Loading } from '../../../ui/start';
import { useColors } from '../../../ui/theme';

export default function MyYear() {
  const { life, files, ends, mine, notes, homes, source, today, phone } = useLife();
  const c = useColors();
  const asked = useLocalSearchParams<{ year?: string }>().year;
  const years = [today.slice(0, 4), String(Number(today.slice(0, 4)) + 1)];
  const [chosen, setChosen] = useState<string | null>(null);
  const year = chosen ?? (asked && years.includes(asked) ? asked : yearComing(today));
  const born = useMemo(() => bornYear(mine, [...notes, ...fileNotes(files)]), [mine, notes, files]);
  const [found, setFound] = useState<{ for: string; dates: Sure[] } | null>(null);
  const events = source === 'sample' ? undefined : phone.ahead;
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => {
      setFound({ for: year, dates: sureDates({ life, files, mine, today, ends, homes, events }, `${year}-01-01`, `${year}-12-31`, born) });
    }, 0);
    return () => clearTimeout(wait);
  }, [life, files, mine, today, ends, homes, events, year, born]);
  const title = <Stack.Screen options={{ title: `My ${year}` }} />;
  if (!life || !found) return <>{title}<Loading /></>;
  const dates = found.for === year ? found.dates : [];
  const next = countdown(dates, today);
  const soon = next && (next.days === 1 ? 'Tomorrow' : count(next.days, 'day'));
  const what = next && (next.days === 1 ? next.date.text : untilWords(next.date));
  const plan = () => goTo({ pathname: '/note', params: { date: year === years[0] ? today : year } });
  return (
    <Screen padTop={false}>
      {title}
      <Choices pick>
        {years.map((each) => (
          <Choice key={each} title={each} on={each === year} onPress={() => setChosen(each)} />
        ))}
      </Choices>
      <T kind="display">Dates I already know</T>
      <T soft>From my own photos, chats, notes and calendar.</T>
      {next && soon && what ? (
        <Card tint="accent">
          <View accessible accessibilityLabel={`${soon}${next.days === 1 ? ':' : ''} ${what}. ${onDay(next.date, year)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T kind="display" style={{ color: c.accent }}>{soon}</T>
              <T kind="subheading">{what}</T>
              <T kind="small" soft>{onDay(next.date, year)}</T>
            </View>
            {next.date.birthday && next.date.person ? <Avatar name={next.date.person} size={64} /> : <IconTile name={next.date.birthday ? 'cake' : next.date.kind === 'trip' ? 'trip' : 'heart'} tint={next.date.kind === 'trip' ? 'trip' : 'people'} size={64} />}
          </View>
        </Card>
      ) : null}
      {byMonth(dates).map(({ month, dates: some }) => {
        const name = month ? MONTH_NAMES[Number(month.slice(5, 7)) - 1] : year;
        return (
          <View key={`${year} ${month ?? ''}`} style={{ gap: 10 }}>
            <Section>{month ? name : `Some time in ${year}`}</Section>
            <Dates dates={some} year={year} name={name} />
          </View>
        );
      })}
      {dates.length ? null : (
        <Card>
          <T kind="subheading">{year === years[0] ? `Nothing more with a date in ${year}` : 'No dates here yet'}</T>
          <T kind="small" soft>
            Birthdays come from my contacts, my calendar and my notes. The rest comes from my chats, photos and what I write down.
          </T>
          <Button title="Add to my digital self" icon="download" kind="outline" onPress={() => goTo('/more')} />
        </Card>
      )}
      <Button title="Write down a plan" icon="note" onPress={plan} />
    </Screen>
  );
}
