// A month: one picture, my own words first (or, when I have none, a small link to add a note), then what happened in
// labeled parts, the photos in a calm row (all of them when asked), and the way on to the month before and after, or
// the whole year. A day with words of mine opens on its own.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { count, monthTitle, SHORT, when } from '../../../../core/dates.ts';
import { monthCover } from '../../../../core/story.ts';
import { Button, Screen, T, Thumb } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Strip } from '../../../../ui/parts';
import { MonthParts, MyWords } from '../../../../ui/story/month';
import { BigPicture, Section, StepLinks } from '../../../../ui/story/rows';
import { space, useColors } from '../../../../ui/theme';

const SHOWN = 300; // a month with more photos shows the first 300; the rest are counted
const COLUMNS = 3;
const GAP = 3;

export default function Month() {
  const { month: key } = useLocalSearchParams<{ month: string }>();
  const { life, photos, source } = useLife();
  const [all, setAll] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);
  const c = useColors();
  const month = life?.months.get(key);
  const cover = useMemo(() => (month ? monthCover(month, (id) => photos.get(id)) : null), [month, photos]);
  if (!life || !month) {
    return (
      <Screen padTop={false}>
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }
  const keys = [...life.months.keys()];
  const index = keys.indexOf(month.month);
  const before = index > 0 ? keys[index - 1] : undefined;
  const after = index >= 0 && index < keys.length - 1 ? keys[index + 1] : undefined;
  const year = month.month.slice(0, 4);
  // the month before or after on its button: "February" in the same year, "Dec 2022" in another, so it always fits
  const near = (other: string) =>
    other.startsWith(year) ? monthTitle(other).replace(` ${year}`, '') : `${SHORT[Number(other.slice(5, 7)) - 1]} ${other.slice(0, 4)}`;
  const home = life.homes.get(month.month);
  const sub = [home ? `Home: ${home}` : '', month.photos ? count(month.photos, 'photo') : ''].filter(Boolean).join(' · ');
  const coverPhoto = cover ? photos.get(cover) : undefined;
  const size = gridWidth ? Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS) : 0;
  const mine = month.notes.length > 0 || month.diary.length > 0;
  const addNote = () => router.push({ pathname: '/note', params: { date: month.month } });
  const strip = cover ? [cover, ...month.photoIds.filter((id) => id !== cover)] : month.photoIds;

  return (
    <Screen padTop={false}>
      <View style={{ gap: 2 }}>
        <T kind="title">{monthTitle(month.month)}</T>
        {sub ? <T soft>{sub}</T> : null}
      </View>

      {cover ? (
        <BigPicture
          id={cover}
          caption={[coverPhoto ? when(coverPhoto.day) : '', coverPhoto?.place ?? ''].filter(Boolean).join(' · ')}
        />
      ) : null}

      {mine ? (
        <MyWords month={month} add={<Button title="Add a note for this month" icon="note" kind="quiet" onPress={addNote} />} />
      ) : (
        <Pressable accessibilityRole="button" onPress={addNote} hitSlop={8} style={{ alignSelf: 'flex-start', paddingHorizontal: 4 }}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            Add a note for this month
          </T>
        </Pressable>
      )}

      <MonthParts month={month} />

      {month.photoIds.length > 1 ? (
        <Section label="My photos" detail={count(month.photos, 'photo')}>
          {all ? (
            <View
              onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}
            >
              {size
                ? month.photoIds.slice(0, SHOWN).map((id) => (
                    <Thumb
                      key={id}
                      id={id}
                      size={size}
                      radius={6}
                      sample={source === 'sample'}
                      place={photos.get(id)?.place}
                      onPress={() => router.push({ pathname: '/photo/[id]', params: { id } })}
                    />
                  ))
                : null}
            </View>
          ) : (
            <Strip ids={month.photoIds.length <= 4 ? strip : strip.slice(1)} n={4} onPress={(id) => router.push({ pathname: '/photo/[id]', params: { id } })} />
          )}
          {all && month.photoIds.length > SHOWN ? (
            <T kind="small" soft>
              And {count(month.photoIds.length - SHOWN, 'more photo')}.
            </T>
          ) : null}
          {month.photoIds.length > 5 ? (
            <Button
              title={all ? 'Show fewer' : `Show all ${count(month.photoIds.length, 'photo')}`}
              kind="quiet"
              onPress={() => setAll(!all)}
            />
          ) : null}
        </Section>
      ) : null}

      <StepLinks
        before={before ? { title: near(before), go: () => router.replace(`/month/${before}`) } : undefined}
        after={after ? { title: near(after), go: () => router.replace(`/month/${after}`) } : undefined}
        up={{ title: `All of ${year}`, go: () => router.navigate(`/year/${year}`) }}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
