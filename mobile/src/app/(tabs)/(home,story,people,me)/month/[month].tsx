// A month: one picture, my own words first (or, when I have none, a small link to add a note), then what happened in
// labeled parts, the other photos in a calm row (all of them when asked), and the way on to the month before and after,
// or the whole year. A day with words of mine opens on its own; a trip opens its own page. The photo count is said
// once, on the button that shows them all.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { count, monthTitle, SHORT, when } from '../../../../core/dates.ts';
import { careOf, openMonth } from '../../../../core/chapters.ts';
import { monthCover } from '../../../../core/story.ts';
import { goTo } from '../../../../ui/go';
import { Button, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Strip } from '../../../../ui/parts';
import { useStory } from '../../../../ui/story/book';
import { MonthParts, MyWords } from '../../../../ui/story/month';
import { CareGate, CareMark } from '../../../../ui/story/care';
import { BigPicture, Head, PhotoButton, Section, StepLinks } from '../../../../ui/story/rows';
import { space, useColors } from '../../../../ui/theme';

const SHOWN = 300; // a month with more photos shows the first 300; the rest are counted
const COLUMNS = 3;
const GAP = 3;

export default function Month() {
  const { month: key } = useLocalSearchParams<{ month: string }>();
  const { life, photos, mine: myWords } = useLife();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);
  const c = useColors();
  // the month as My story has it, with what I typed; a month to come, which holds only plans, isn't in my story yet but
  // still opens from its note
  const story = useStory()?.life;
  const month = story?.months.get(key) ?? life?.months.get(key);
  const cover = useMemo(() => (month ? monthCover(month, (id) => photos.get(id)) : null), [month, photos]);
  if (!life || !story || !month) {
    return (
      <Screen padTop={false}>
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }
  const keys = [...story.months.keys()];
  const before = keys.filter((other) => other < month.month).pop();
  const after = keys.find((other) => other > month.month);
  const year = month.month.slice(0, 4);
  // the month before or after on its button: "February" in the same year, "Dec 2022" in another, so it always fits
  const near = (other: string) =>
    other.startsWith(year) ? monthTitle(other).replace(` ${year}`, '') : `${SHORT[Number(other.slice(5, 7)) - 1]} ${other.slice(0, 4)}`;
  const home = story.homes.get(month.month);
  const sub = home ? `Home: ${home}` : '';
  const set = `month:${month.month}`;
  const coverPhoto = cover ? photos.get(cover) : undefined;
  const size = gridWidth ? Math.floor((gridWidth - GAP * (COLUMNS - 1)) / COLUMNS) : 0;
  const mine = month.notes.length > 0 || month.diary.length > 0 || !!month.own?.some((own) => own.kind === 'line');
  const addNote = () => goTo({ pathname: '/note', params: { date: month.month } });
  // the big picture isn't shown again in the row under it
  const rest = cover ? month.photoIds.filter((id) => id !== cover) : month.photoIds;

  // a month I handle with care, or a month of a year I do, asks first
  if (careOf(myWords, month.month) && !open) {
    return (
      <Screen padTop={false}>
        <CareGate title={monthTitle(month.month)} time={month.month} onOpen={() => setOpen(true)} />
      </Screen>
    );
  }

  return (
    <Screen padTop={false}>
      <View style={{ gap: 2 }}>
        <Head>
          <T kind="title">{monthTitle(month.month)}</T>
        </Head>
        {sub ? <T soft>{sub}</T> : null}
      </View>

      {cover ? (
        <BigPicture
          id={cover}
          set={set}
          caption={[coverPhoto ? when(coverPhoto.day) : '', coverPhoto?.place ?? ''].filter(Boolean).join(' · ')}
        />
      ) : null}

      {mine ? (
        <MyWords month={month} add={<Button title="Add a note for this month" icon="note" kind="quiet" onPress={addNote} />} />
      ) : (
        <Pressable accessibilityRole="button" onPress={addNote} style={{ alignSelf: 'flex-start', paddingHorizontal: 4, paddingVertical: 12, minHeight: 44 }}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            Add a note for this month
          </T>
        </Pressable>
      )}

      {/* who I talked to leaves out the people I keep quiet */}
      <MonthParts month={openMonth(month, myWords)} opened={careOf(myWords, month.month)?.time} />

      {rest.length ? (
        <Section label="My photos">
          {all ? (
            <View
              onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}
            >
              {size ? month.photoIds.slice(0, SHOWN).map((id) => <PhotoButton key={id} id={id} set={set} size={size} radius={6} />) : null}
            </View>
          ) : (
            <Strip ids={rest} n={4} set={set} />
          )}
          {all && month.photoIds.length > SHOWN ? (
            <T kind="small" soft>
              And {count(month.photoIds.length - SHOWN, 'more photo')}.
            </T>
          ) : null}
          {rest.length > 4 ? (
            <Button
              title={all ? 'Show fewer' : `Show all ${count(month.photoIds.length, 'photo')}`}
              kind="quiet"
              onPress={() => setAll(!all)}
            />
          ) : null}
        </Section>
      ) : null}

      <View style={{ marginTop: 12 }}>
        <CareMark time={month.month} onMarked={() => setOpen(true)} />
      </View>

      <StepLinks
        before={before ? { title: near(before), go: () => router.replace(`/month/${before}`) } : undefined}
        after={after ? { title: near(after), go: () => router.replace(`/month/${after}`) } : undefined}
        up={{ title: `All of ${year}`, go: () => router.navigate(`/year/${year}`) }}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
