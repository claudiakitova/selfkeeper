// One day: the date and how long ago, the line I wrote about it on Today, where I was (and the trip it was part of), that day's photos, what I wrote, what
// was in my calendar, a first message or a book, and my replies in chats that day. Each part only when it has
// something. Then the day before and the day after that have something, and the whole month. Each part's name is a
// heading for a screen reader; a reply opens that person's page.

import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { count, monthTitle, SHORT, when } from '../../../../core/dates.ts';
import { dayHeading, daysWithSomething, dayView, neighbors, realDay } from '../../../../core/day.ts';
import { mineKey, said } from '../../../../core/mine.ts';
import { DayPhotos, DaySection, DaySteps, ReplyLine, WroteLine } from '../../../../ui/day/parts';
import { Icon, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Fact } from '../../../../ui/parts';
import { space, useColors } from '../../../../ui/theme';
import { SectionLabel } from '../../../../ui/today/SectionLabel';

export default function DayScreen() {
  const { day: given } = useLocalSearchParams<{ day: string }>();
  const { life, files, photos, today, mine } = useLife();
  const c = useColors();
  const day = realDay(given);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  const view = useMemo(() => (life && day ? dayView(life, files, day, today, placeOf) : null), [life, files, day, today, placeOf]);
  const days = useMemo(() => (life ? daysWithSomething(life, files, today) : []), [life, files, today]);
  if (!life || !day || !view) {
    return (
      <Screen padTop={false}>
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }
  const { before, after } = neighbors(days, day);
  const month = day.slice(0, 7);
  const hasMonth = life.months.has(month);
  // the day before or after on its button: "Dec 10" in the same year, "Dec 10, 2022" in another
  const near = (other: string) => (other.startsWith(day.slice(0, 4)) ? `${SHORT[Number(other.slice(5, 7)) - 1]} ${Number(other.slice(8, 10))}` : when(other));
  const heading = dayHeading(day, today);
  const trip = view.trip;
  const line = said(mine, mineKey.day(day));

  return (
    <Screen padTop={false}>
      <View style={{ gap: 2 }} accessible accessibilityRole="header" accessibilityLabel={heading.spoken}>
        <T kind="title">{heading.title}</T>
        <T soft>{heading.under}</T>
      </View>

      {view.empty && !line ? <T soft>Nothing in my records for this day.</T> : null}

      {line ? (
        <DaySection label="My line that day" tint="note">
          <T>{line}</T>
        </DaySection>
      ) : null}

      {view.places.length || trip ? (
        <DaySection label="Where I was">
          {view.places.length ? (
            <Fact label="where" icon="place" tint="place">
              {view.places.map(([name]) => name).join(', ')}
            </Fact>
          ) : null}
          {trip ? (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Opens the trip"
              onPress={() => router.push(`/trip/${trip.start}`)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 20, alignItems: 'center' }}>
                <Icon name="trip" size={15} color={c.accent} />
              </View>
              <T kind="small" style={{ flex: 1 }}>
                {view.tripLine}
              </T>
              <Icon name="chevron" size={14} color={c.faint} />
            </Pressable>
          ) : null}
        </DaySection>
      ) : null}

      {view.photoIds.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <View style={{ paddingHorizontal: 4 }}>
            <SectionLabel>{view.photoIds.length === 1 ? 'My photo that day' : `My ${count(view.photoIds.length, 'photo')} that day`}</SectionLabel>
          </View>
          <DayPhotos ids={view.photoIds} />
        </View>
      ) : null}

      {view.wrote.length ? (
        <DaySection label="What I wrote" tint="note">
          {view.wrote.map((line) => (
            <WroteLine key={line.key} from={line.from} title={line.title} text={line.text} note={line.note} />
          ))}
        </DaySection>
      ) : null}

      {view.calendar.length ? (
        <DaySection label="In my calendar">
          {view.calendar.map((text, i) => (
            <Fact key={`${i}${text}`} label="calendar" icon="calendar" tint="calendar">
              {text}
            </Fact>
          ))}
        </DaySection>
      ) : null}

      {view.also.length ? (
        <DaySection label="Also that day">
          {view.also.map((item) =>
            item.person ? (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityHint={`Opens my page about ${item.person}`}
                onPress={() => router.push({ pathname: '/person/[name]', params: { name: item.person as string } })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
              >
                <View style={{ width: 20, alignItems: 'center' }}>
                  <Icon name="message" size={15} color={c.accent} />
                </View>
                <T kind="small" style={{ flex: 1 }}>
                  {item.text}
                </T>
                <Icon name="chevron" size={14} color={c.faint} />
              </Pressable>
            ) : (
              <Fact key={item.key} label="book" icon="book" tint="book">
                {item.text}
              </Fact>
            ),
          )}
        </DaySection>
      ) : null}

      {view.replies.length ? (
        <DaySection label="My replies in chats">
          {view.replies.map((reply) => (
            <ReplyLine key={reply.key} name={reply.name} person={reply.person} said={reply.said} reply={reply.reply} />
          ))}
        </DaySection>
      ) : null}

      <DaySteps
        before={before ? { title: near(before), go: () => router.replace({ pathname: '/day/[day]', params: { day: before } }) } : undefined}
        after={after ? { title: near(after), go: () => router.replace({ pathname: '/day/[day]', params: { day: after } }) } : undefined}
        up={hasMonth ? { title: `All of ${monthTitle(month)}`, go: () => router.navigate(`/month/${month}`) } : undefined}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
