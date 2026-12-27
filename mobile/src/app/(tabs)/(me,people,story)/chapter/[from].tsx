// A chapter of my life as a page: its name and my lines about it (changed right here), then its years in order. A year
// I only remember is told in my own words, the year as a small label; years with photos and chats stay rows that open
// them. At the end, one gentle question about a year with nothing. `from` is the month the chapter's words are kept
// under (core/chapters.ts: chapterKey), or any month inside it.

import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { careOf, chapterAt, chapterPage, inCare, openYear, yearsToAsk, type PageYear } from '../../../../core/chapters.ts';
import { homeRuns } from '../../../../core/life.ts';
import { oftenTitled, yearCover, yearLine } from '../../../../core/story.ts';
import { goTo } from '../../../../ui/go';
import { Button, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { useChapterKeys, useStory } from '../../../../ui/story/book';
import { ChapterHead } from '../../../../ui/story/chapter';
import { Remember, RememberedYear, SayWhereILived } from '../../../../ui/story/remember';
import { PictureRow, RowCard, StepLinks } from '../../../../ui/story/rows';
import { space } from '../../../../ui/theme';

const YEARS = 10; // years shown before "Show more", so forty years are never one wall

export default function ChapterScreen() {
  const { from } = useLocalSearchParams<{ from: string }>();
  const { photos, today, mine } = useLife();
  const story = useStory();
  const life = story?.life;
  const book = story?.book;
  const keys = useChapterKeys();
  const [shown, setShown] = useState(YEARS);
  const chapter = book && from ? chapterAt(book.chapters, from) : undefined;
  const page = useMemo(() => (chapter && book ? chapterPage(chapter, book.years, book.remembered) : []), [chapter, book]);
  // never a question about a year I handle with care, or about one before I was born
  const ask = useMemo(
    () => (chapter && book && !chapter.before ? yearsToAsk(chapter, book.known, today.slice(0, 4), (year) => careOf(mine, year) !== null) : []),
    [chapter, book, today, mine],
  );
  const runs = useMemo(() => (life ? homeRuns(life.homes) : []), [life]);
  const often = useMemo(() => oftenTitled(life?.years ?? []), [life]);

  if (!life || !book || !chapter) {
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: '' }} />
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }

  // the years shown, with years that have photos or chats gathered into one card of rows between my written years
  const groups: ({ written: PageYear } | { rows: PageYear[] })[] = [];
  for (const year of page.slice(0, shown)) {
    const last = groups[groups.length - 1];
    if (year.remembered) groups.push({ written: year });
    else if (last && 'rows' in last) last.rows.push(year);
    else groups.push({ rows: [year] });
  }
  const photoOf = (id: string) => photos.get(id);

  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: '' }} />
      <ChapterHead chapter={chapter} only={book.chapters.length === 1} keys={keys} />
      {/* where I lived then isn't known: I can tell it */}
      {!chapter.place && !chapter.before ? <SayWhereILived /> : null}

      <View style={{ gap: 22, marginTop: 8, paddingHorizontal: 4 }}>
        {groups.map((group) =>
          'written' in group ? (
            <RememberedYear
              key={group.written.year}
              year={{ ...group.written, notes: group.written.notes.filter((note) => !careOf(mine, note.date)), own: group.written.own.filter((own) => !careOf(mine, own.date)) }}
              closed={careOf(mine, group.written.year)?.line ?? null}
            />
          ) : (
            <View key={group.rows[0].year} style={{ marginHorizontal: -4 }}>
              <RowCard>
                {group.rows.map((row, i) => {
                  const year = book.years.get(row.year);
                  if (!year) return null;
                  // a year I handle with care shows only my line; months I handle with care, trips that run into them and
                  // people I keep quiet give it no picture or line (core/chapters.ts: openYear)
                  const care = careOf(mine, row.year);
                  const closed = care !== null;
                  const shown = openYear(year, mine, life.homes);
                  return (
                    <PictureRow
                      key={row.year}
                      first={i === 0}
                      bare={closed}
                      cover={closed ? null : yearCover(shown, life.months, photoOf)}
                      title={row.year}
                      line={care ? care.line : yearLine(shown, runs, (month) => inCare(mine, month), often)}
                      hint={closed ? 'Opens the year. It asks me first.' : 'Opens the year'}
                      onPress={() => goTo(`/year/${row.year}`)}
                    />
                  );
                })}
              </RowCard>
            </View>
          ),
        )}
      </View>

      {page.length > shown ? <Button title="Show more years" kind="quiet" onPress={() => setShown(shown + YEARS)} /> : null}

      {page.length <= shown ? <Remember years={ask} /> : null}

      <StepLinks up={{ title: 'All my years', go: () => router.navigate('/(story)/story') }} />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
