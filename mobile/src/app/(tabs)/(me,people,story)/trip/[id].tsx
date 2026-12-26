// A trip, opened like an album: its places and days, my own name for it, where I was day by day (each day opens its
// own page), my photos of it, what I wrote while away, who I wrote to, and the way on to the trips before and after and
// to the month. Long lists show a first part and "Show all". The page itself is built and tested in core/trip.ts.

import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { count, monthTitle, span, when } from '../../../../core/dates.ts';
import { careWithin, inCare } from '../../../../core/chapters.ts';
import { mineKey, said } from '../../../../core/mine.ts';
import { tripCover } from '../../../../core/story.ts';
import { dayName, tripPage, tripStep, type Written } from '../../../../core/trip.ts';
import { DoneLine } from '../../../../ui/ahead/parts';
import { goTo } from '../../../../ui/go';
import { Avatar, Button, Icon, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { useStory } from '../../../../ui/story/book';
import { CareGate } from '../../../../ui/story/care';
import { BigPicture, Head, PhotoButton, Section, StepLinks } from '../../../../ui/story/rows';
import { space, useColors } from '../../../../ui/theme';

const STRETCHES = 8; // stretches of days shown before "Show all days"
const PHOTOS = 6; // photos shown before "Show all"
const SHOWN = 300; // the most photos shown at once
const WROTE = 3; // things I wrote, and replies, shown before "Show more"
const COLUMNS = 3;
const GAP = 3;

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { files, photos, mine, setMine } = useLife();
  const life = useStory()?.life; // with my lines about its days
  const [open, setOpen] = useState(false);
  const page = useMemo(
    // everyone who was there, someone I keep out of Today too: I came here to look (Dec 21, 2026)
    () => (life ? tripPage(life, files, id, (p) => photos.get(p), undefined, open ? undefined : (day) => inCare(mine, day)) : null),
    [life, files, id, photos, mine, open],
  );
  const [allDays, setAllDays] = useState(false);
  const [allPhotos, setAllPhotos] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);
  const none = mineKey.notSo('trip', id);
  if (!life || !page) {
    const was = said(mine, none);
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: '' }} />
        {was ? <DoneLine title="It isn’t a trip anymore." detail={`${was}. Its days and photos stay in My story.`} onUndo={() => setMine(none, null)} /> : <T soft>Nothing here yet.</T>}
      </Screen>
    );
  }
  // a trip that touches a time I handle with care on any of its days asks first, like its year and month
  const care = careWithin(mine, page.trip.start, page.trip.end);
  if (care && !open) {
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: '' }} />
        <CareGate title={page.title} time={care.month} onOpen={() => setOpen(true)} />
      </Screen>
    );
  }
  const set = `trip:${page.trip.start}`;
  // one big picture taken away from home; the grid under it leaves it out until all are shown
  const cover = tripCover(page.trip, life.months, (p) => photos.get(p));
  const rest = page.photoIds.filter((p) => p !== cover);
  const shownPhotos = allPhotos ? page.photoIds.slice(0, SHOWN) : rest.slice(0, PHOTOS);
  const size = gridWidth ? Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS) : 0;
  const coverPhoto = cover ? photos.get(cover) : undefined;
  const days = allDays ? page.stretches : page.stretches.slice(0, STRETCHES);
  const dayCount = page.stretches.reduce((sum, s) => sum + s.days.length, 0);

  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: '' }} />
      <View style={{ gap: 6 }}>
        <Head>
          <T kind="title">{page.title}</T>
        </Head>
        <T soft>{page.line}</T>
        {page.name ? <T>{page.name}</T> : null}
      </View>

      {cover ? (
        <BigPicture id={cover} set={set} caption={[coverPhoto ? when(coverPhoto.day) : '', coverPhoto?.place ?? ''].filter(Boolean).join(' · ')} />
      ) : null}

      {page.wrote.length ? (
        <Section label="What I wrote" tint="note">
          <WrittenList items={page.wrote} />
        </Section>
      ) : null}

      <Section label="Where I was, day by day">
        {days.map((stretch) => (
          <View key={stretch.days[0]} style={{ gap: 6 }}>
            <T kind="small">{stretch.line}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {stretch.days.map((day) => (
                <DayButton key={day} day={day} />
              ))}
            </View>
          </View>
        ))}
        {page.stretches.length > STRETCHES ? (
          <Button title={allDays ? 'Show fewer days' : `Show all ${dayCount} days`} kind="quiet" onPress={() => setAllDays(!allDays)} />
        ) : null}
      </Section>

      {rest.length ? (
        <Section label="My photos">
          <View onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
            {size ? shownPhotos.map((p) => <PhotoButton key={p} id={p} set={set} size={size} radius={6} />) : null}
          </View>
          {allPhotos && page.photoIds.length > SHOWN ? (
            <T kind="small" soft>
              And {count(page.photoIds.length - SHOWN, 'more photo')}.
            </T>
          ) : null}
          {rest.length > PHOTOS ? (
            <Button
              title={allPhotos ? 'Show fewer' : `Show all ${count(page.photoIds.length, 'photo')}`}
              kind="quiet"
              onPress={() => setAllPhotos(!allPhotos)}
            />
          ) : null}
        </Section>
      ) : null}

      {page.replies.length ? (
        <Section label="My replies in chats">
          <WrittenList items={page.replies} />
        </Section>
      ) : null}

      {page.people.length ? (
        <Section label="Who I wrote to while away">
          {page.people.map((name) => (
            <PersonRow key={name} name={name} />
          ))}
        </Section>
      ) : null}

      <StepLinks
        before={page.before ? { title: tripStep(page.before, careWithin(mine, page.before.start, page.before.end) !== null), go: () => router.replace({ pathname: '/trip/[id]', params: { id: page.before?.start ?? '' } }) } : undefined}
        after={page.after ? { title: tripStep(page.after, careWithin(mine, page.after.start, page.after.end) !== null), go: () => router.replace({ pathname: '/trip/[id]', params: { id: page.after?.start ?? '' } }) } : undefined}
        up={{ title: `All of ${monthTitle(page.months[0])}`, go: () => router.navigate(`/month/${page.months[0]}`) }}
      />
      <Button title="Not a trip" label={`${page.title} was not a trip`} kind="quiet" onPress={() => setMine(mineKey.notSo('trip', page.trip.start), `${page.title}, ${span(page.trip.start, page.trip.end)}`)} />
      {page.months.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 }}>
          {page.months.slice(1).map((month) => (
            <MonthLink key={month} month={month} />
          ))}
        </View>
      ) : null}
      <View style={{ height: space.gap }} />
    </Screen>
  );
}

/** A day of the trip as a small round button with its date; it opens that day's own page. */
function DayButton({ day }: { day: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dayName(day)}
      accessibilityHint="Opens the day"
      onPress={() => goTo(`/day/${day}`)}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        paddingHorizontal: 8,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.field,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
        {String(Number(day.slice(8, 10)))}
      </T>
    </Pressable>
  );
}

/** What I wrote, a first few and "Show more"; each opens its day. */
function WrittenList({ items }: { items: Written[] }) {
  const c = useColors();
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, WROTE);
  return (
    <>
      {shown.map((item) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          accessibilityHint="Opens the day"
          onPress={() => goTo(`/day/${item.day}`)}
          style={({ pressed }) => ({ gap: 3, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
        >
          <T kind="tiny" soft>{`${when(item.day)} · ${item.from}`}</T>
          {item.person ? (
            <T kind="small" soft>{`${item.person}${item.wrote ? `, ${item.wrote}` : ''}: ${cut(item.title, 160)}`}</T>
          ) : item.title ? (
            <T kind="small" style={{ fontWeight: '600' }}>
              {item.title}
            </T>
          ) : null}
          {item.text ? <T kind="small">{item.person ? `Me: ${cut(item.text, 400)}` : cut(item.text, 400)}</T> : null}
        </Pressable>
      ))}
      {items.length > WROTE ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: all }}
          onPress={() => setAll(!all)}
          style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
        >
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {all ? 'Show fewer' : `Show ${items.length - WROTE} more`}
          </T>
        </Pressable>
      ) : null}
    </>
  );
}

function PersonRow({ name }: { name: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityHint="Opens a page about them"
      onPress={() => goTo({ pathname: '/person/[name]', params: { name } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
    >
      <Avatar name={name} size={34} />
      <T kind="small" style={{ flex: 1 }}>
        {name}
      </T>
      <Icon name="chevron" size={14} color={c.faint} />
    </Pressable>
  );
}

function MonthLink({ month }: { month: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.navigate(`/month/${month}`)}
      style={{ paddingVertical: 12, paddingHorizontal: 12, minHeight: 44 }}
    >
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>{`All of ${monthTitle(month)}`}</T>
    </Pressable>
  );
}

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length)}…` : text);
