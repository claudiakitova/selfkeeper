// My 2027: the dates of the year I already know (src/core/coming.ts). First how long it is until the nearest one, then all of
// them by month: birthdays, how long it has been since I met someone or moved, trips, what I planned and what is in my
// calendar. Under each stands what my own data has from the last time (src/core/lasttime.ts), and a month with no date has one
// line from the same month of an earlier year. Nothing on this page is a guess. A tap on a date shows those times, with my
// words and photos of them, starts a plan for that day, and lets my phone remind me before it (src/core/remind.ts).
// Worked out a moment after the page opens, so it opens at once.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { bornYear, fileNotes } from '../../../core/about.ts';
import { dateKey, datesOff, setDateOff } from '../../../core/comesup.ts';
import { allMonths, countdown, hiddenDates, onDay, untilWords, yearComing, type Sure } from '../../../core/coming.ts';
import { count, MONTH_NAMES } from '../../../core/dates.ts';
import { memories, timesBefore, type KnownThen } from '../../../core/lasttime.ts';
import type { Mine } from '../../../core/mine.ts';
import { datesAhead, remindId } from '../../../core/remind.ts';
import { BackRow } from '../../../ui/ahead/parts';
import { goTo } from '../../../ui/go';
import { Avatar, Button, Card, Group, IconTile, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Dates, Once } from '../../../ui/me/dates';
import { Choice, Choices, Fold, Section } from '../../../ui/me/parts';
import { MyReminders } from '../../../ui/me/remind';
import { Loading } from '../../../ui/start';
import { useColors } from '../../../ui/theme';

type Found = { years: [year: string, dates: Sure[]][]; /** those I hid before, as the page says them */ hidden: Map<string, string> };
const FAR = 200; // days: a date further away than this isn't counted down to
/** What is left of this year and all of the next one. */
function find(known: KnownThen, born: string | null): Found {
  const now = Number(known.today.slice(0, 4));
  const years = [now, now + 1].map((year): [string, Sure[]] => [String(year), datesAhead(known, `${year}-01-01`, `${year}-12-31`, born)]);
  return { years, hidden: hiddenDates(known, born) };
}

/** One year of it, with its lines: the first of the `wanted` that has any dates, else the one the row in My story names, also when it
 * has none yet. Another year with nothing left in it isn't offered: in December that is this one, most of the time. */
function pageOf(known: KnownThen, { years: all }: Found, wanted: (string | null | undefined)[], isOff: (date: Sure) => boolean) {
  const coming = yearComing(known.today);
  const years = all.filter(([year, dates]) => dates.length || year === coming).map(([year]) => year);
  const year = wanted.find((each) => !!each && years.includes(each)) ?? coming;
  const dates = all.find(([each]) => each === year)?.[1] ?? [];
  const months = allMonths(dates, year, known.today);
  // the nearest date of the year on the page: over 2028 it can't be a day of 2027
  const first = countdown(dates.filter((date) => !isOff(date)), known.today, true);
  const near = first && first.days <= FAR ? first : null;
  const empty = months.flatMap(({ month, dates: some }) => (month && !some.length ? [month] : []));
  return { years, year, months, near, told: memories(known, dates, near?.date ?? null, empty) };
}

export default function MyYear() {
  const { life, files, ends, mine: allMine, setMine, notes, homes, source, today, phone, photos } = useLife();
  const c = useColors();
  const { year: askedYear, date: reminded } = useLocalSearchParams<{ year?: string; /** a tap on a reminder: the mark of its date */ date?: string }>();
  const [chosen, setChosen] = useState<string | null>(null);
  // what I took off just now keeps its row, with Undo, until I leave: the page is worked out as if I hadn't
  const [off, setOff] = useState<Mine>({});
  const mine = useMemo(() => Object.fromEntries(Object.entries(allMine).filter(([key]) => !Object.hasOwn(off, key))), [allMine, off]);
  const born = useMemo(() => bornYear(mine, [...notes, ...fileNotes(files)]), [mine, notes, files]);
  const [found, setFound] = useState<Found | null>(null);
  const events = source === 'sample' ? undefined : phone.ahead;
  const known = useMemo((): KnownThen | null => life && { life, files, mine, today, ends, homes, events, placeOf: (id) => photos.get(id)?.place }, [life, files, mine, today, ends, homes, events, photos]);
  useEffect(() => {
    if (!known) return undefined;
    const wait = setTimeout(() => setFound(find(known, born)), 0);
    return () => clearTimeout(wait);
  }, [known, born]);
  const isOff = useCallback((date: Sure) => Object.hasOwn(off, dateKey(date.key)), [off]);
  const asked = useMemo(() => (reminded ? found?.years.find(([, dates]) => dates.some(({ key }) => remindId(key) === reminded))?.[0] : undefined) ?? askedYear, [found, reminded, askedYear]);
  const page = useMemo(() => (known && found ? pageOf(known, found, [chosen, asked], isOff) : null), [known, found, chosen, asked, isOff]);
  const before = useMemo(() => datesOff(mine, found?.hidden), [mine, found]);
  const takeOff = (date: Sure, yes: boolean) => {
    const [key, words] = setDateOff(date, yes);
    setOff(yes ? { ...off, [key]: 'yes' } : Object.fromEntries(Object.entries(off).filter(([each]) => each !== key)));
    setMine(key, words);
  };
  const title = <Stack.Screen options={{ title: `My ${page?.year ?? yearComing(today)}` }} />;
  if (!known || !found || !page) return <>{title}<Loading /></>;
  const { years, year, months, told, near } = page;
  const soon = near && (near.days === 0 ? 'Today' : near.days === 1 ? 'Tomorrow' : count(near.days, 'day'));
  const what = near && (near.days < 2 ? near.date.text : untilWords(near.date));
  // the name goes before what is there already, and the day after the year: birthdays.ts reads "Leo's birthday" as his
  const birthday = () => goTo({ pathname: '/note', params: { birthday: '1', date: today.slice(0, 4) } });
  const plan = () => goTo({ pathname: '/note', params: { date: year === today.slice(0, 4) ? today : year } });
  return (
    <Screen padTop={false}>
      {title}
      {years.length > 1 ? (
        <Choices pick>
          {years.map((each) => (
            <Choice key={each} title={each} on={each === year} onPress={() => setChosen(each)} />
          ))}
        </Choices>
      ) : null}
      <T kind="display">Dates I already know</T>
      <T soft>From my own photos, chats, notes and calendar</T>
      <Button title="Write down a plan" icon="note" kind="outline" onPress={plan} />
      {near && soon && what ? (
        <Card tint="accent">
          <View accessible accessibilityLabel={`${soon}${near.days < 2 ? ':' : ''} ${what}. ${onDay(near.date, year)}${told.top ? `. ${told.top.whole}` : ''}`} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T kind="display" style={{ color: c.accent }}>{soon}</T>
                <T kind="subheading">{what}</T>
                <T kind="small" soft>{onDay(near.date, year)}</T>
              </View>
              {near.date.birthday && near.date.person ? <Avatar name={near.date.person} size={64} /> : <IconTile name={near.date.birthday ? 'cake' : near.date.kind === 'trip' ? 'trip' : ['plan', 'calendar'].includes(near.date.kind) ? 'calendar' : 'heart'} tint={near.date.kind === 'trip' ? 'trip' : ['plan', 'calendar'].includes(near.date.kind) ? 'place' : 'people'} size={64} />}
            </View>
            {told.top ? <T kind="small">{told.top.short}</T> : null}
          </View>
        </Card>
      ) : null}
      {years.length ? null : (
        <Card>
          <T kind="subheading">No dates here yet</T>
          <T kind="small" soft>
            Birthdays come from my contacts, my calendar and my notes. The rest comes from my chats, photos and what I write down.
          </T>
          <Button title="Add to my digital self" icon="download" kind="outline" onPress={() => goTo('/more')} />
        </Card>
      )}
      {months.map(({ month, dates }) => {
        const name = month ? MONTH_NAMES[Number(month.slice(5, 7)) - 1] : year;
        const once = month && !dates.length ? told.months.get(month) : null;
        if (!dates.length && !once) return null;
        return (
          <View key={`${year} ${month ?? ''}`} style={{ gap: 10 }}>
            <Section>{month ? name : `Some time in ${year}`}</Section>
            {once ? <Once line={once} /> : <Dates dates={dates} year={year} name={name} memories={told.rows} before={(date) => timesBefore(known, date)} isOff={isOff} onOff={takeOff} first={reminded} />}
          </View>
        );
      })}
      <View style={{ marginTop: 14, gap: 12 }}>
        <Button title="Add a birthday" icon="cake" kind="quiet" onPress={birthday} />
      </View>
      <MyReminders dates={found.years.flatMap(([, dates]) => dates)} />
      {before.length ? (
        <Fold title="Dates I hid" detail={count(before.length, 'date')} icon="archive" tint="plain">
          <Group>
            {before.map(([key, text], i) => (
              <BackRow key={key} title={text} last={i === before.length - 1} onPress={() => setMine(key, null)} />
            ))}
          </Group>
        </Fold>
      ) : null}
    </Screen>
  );
}
