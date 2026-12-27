// My years on My story, the newest first: one line each, the year as a number made of its own photos, the year ahead hollow.
// Between them, one quiet line for each place I lived. It opens the page of those years, where my name for them, my words
// and the people of that time are.
import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { careOf, chapterKey, chapterParts, chapterWords, inCare, openYear, ownOf, turned, yearsSpan } from '../../core/chapters.ts';
import { yearComing } from '../../core/coming.ts';
import { homeRuns, type Life } from '../../core/life.ts';
import { homesNotAsked } from '../../core/questions.ts';
import { chapterLine, chapterTitle, mayStand, oftenTitled, ownSaid, shorten, yearPictures, yearSaid, type Chapter } from '../../core/story.ts';
import { undatedLine } from '../../core/undated.ts';
import { goTo } from '../go';
import { Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';
import { useChapterKeys, useStory } from './book';
import { YearDigits } from './digits';
import { BornRow } from './own';
import { PictureRow, RowCard, useNarrow } from './rows';
import { DateUnknownRow } from './views';

/** Four digits, about a third of the page: the year is seen at once, and what happened stands beside it. */
const DIGITS = 140;

type Row = { pictures: string[]; say: string; moved: string | null; closed: boolean };

export function YearNumbers({ life }: { life: Life }) {
  const { photos, files, mine, today } = useLife();
  const undated = useMemo(() => undatedLine(files, mine), [files, mine]);
  const told = useStory();
  const book = told?.book;
  const keys = useChapterKeys();
  const runs = useMemo(() => homeRuns(life.homes), [life]);
  const often = useMemo(() => oftenTitled(life.years), [life]);
  const story = useMemo(() => (book ? turned(book.chapters) : []), [book]);
  // worked out once per life; only the few years touched by a care mark are worked out again when my words change
  const photoOf = useMemo(() => (id: string) => photos.get(id), [photos]);
  const plain = useMemo(
    () => new Map<string, Row>(life.years.map((year) => [year.year, { pictures: yearPictures(year, life.months, photoOf), ...yearSaid(year, runs, undefined, often), closed: false }])),
    [life, photoOf, runs, often],
  );
  const rows = useMemo(() => {
    const out = new Map(plain);
    for (const year of life.years) {
      const care = careOf(mine, year.year);
      if (care?.time === year.year) {
        out.set(year.year, { pictures: [], say: care.line, moved: null, closed: true });
        continue;
      }
      // the months, trips and people I asked to keep out are left out of the pictures and the line
      const shown = openYear(year, mine, life.homes);
      const hidden = (month: string) => inCare(mine, month);
      if (shown === year && !runs.some((run) => run.from.startsWith(year.year) && hidden(run.from))) continue;
      out.set(year.year, { pictures: yearPictures(shown, life.months, photoOf), ...yearSaid(shown, runs, hidden, often), closed: false });
    }
    return out;
  }, [plain, life, mine, photoOf, runs, often]);
  /** The first thing I wrote in a run of years I remember, in my words. Never a line from a time I handle with care, nor one
   * about something hard: that stays on the page of these years. */
  const firstNote = (years: string[]) => {
    for (const key of [...years].sort()) {
      if (careOf(mine, key)) continue;
      const year = book?.years.get(key);
      if (!year) continue;
      const notes = [...year.yearNotes, ...year.months.filter((month) => !careOf(mine, month.month)).flatMap((month) => month.notes)].map((note) => note.title);
      const own = ownOf(year).filter((one) => !careOf(mine, one.date)).map(ownSaid);
      const say = [...notes, ...own].find((one) => one.trim() && mayStand(one));
      if (say) return shorten(say);
    }
    return null;
  };
  const only = story.length === 1;
  const notAsked = homesNotAsked(mine); // "I'd rather not say" to where I lived then
  const next = yearComing(today); // the year its page opens on: this one, and from November the next
  // that I was born, said once at the end, when its year has nothing else; never when I handle that year with care
  const born = told?.born && !life.years.some((year) => year.year === told.born?.year) && !careOf(mine, told.born.year || '0000') ? told.born : null;
  const place = (chapter: Chapter) => {
    const words = chapterWords(chapter, mine, keys);
    return { ...words, title: words.name ?? chapterTitle(chapter, only), at: { pathname: '/chapter/[from]' as const, params: { from: words.key } } };
  };
  // one home and no words of mine about it: a heading would say nothing new, so its page is a row at the end
  const alone = only && story[0].place && !place(story[0]).name && !place(story[0]).text ? story[0] : null;

  return (
    <View style={{ gap: 18 }}>
      <View>
        <YearRow label={`${next}. The dates I already know`} hint="Opens the year ahead" onPress={() => goTo('/ahead')} left={<YearDigits year={next} pictures={[]} width={DIGITS} ahead />} say="The dates I already know" />
        {story.map((chapter) => {
          const { title, text, at } = place(chapter);
          return (
            <View key={`${chapter.place}${chapter.from}`}>
              {alone ? null : <PlaceLine title={title} years={chapterLine(chapter)} text={text} onPress={() => goTo(at)} />}
              {chapterParts(chapter.years, book?.remembered ?? new Set()).map((part) => {
                if ('remembered' in part) {
                  const span = yearsSpan(part.remembered);
                  const say = firstNote(part.remembered) ?? 'The years I remember';
                  return <YearRow key={span} label={`${span}. ${say}`} hint="Opens what I wrote about these years" onPress={() => goTo({ pathname: '/chapter/[from]', params: { from: chapterKey(chapter, keys) } })} left={<T kind="heading" soft>{span}</T>} say={say} />;
                }
                const row = rows.get(part.year);
                if (!row) return null;
                return (
                  <YearRow
                    key={part.year}
                    label={[part.year, row.say, row.moved].filter(Boolean).join('. ')}
                    hint={row.closed ? 'Opens the year. It asks me first.' : 'Opens the year'}
                    onPress={() => goTo(`/year/${part.year}`)}
                    left={<YearDigits year={part.year} pictures={row.pictures} width={DIGITS} />}
                    say={row.say}
                    also={row.moved}
                  />
                );
              })}
              {!chapter.place && !chapter.before && !notAsked.some(([from, until]) => from <= Number(chapter.years[0]) && until >= Number(chapter.years[chapter.years.length - 1])) ? <SayWhere only={only} /> : null}
            </View>
          );
        })}
      </View>
      {born ? (
        <RowCard>
          <BornRow born={born} next={life.years.find((year) => year.year > born.year)?.year ?? ''} />
        </RowCard>
      ) : null}
      <RowCard>
        {alone ? <PictureRow first quiet cover={null} icon="home" title={place(alone).title} line={chapterLine(alone)} hint="Opens these years, to give them a name or a few words" onPress={() => goTo(place(alone).at)} /> : null}
        <PictureRow first={!alone} quiet cover={null} icon="star" title="My life so far" line="Firsts and numbers" hint="Opens my firsts and numbers" onPress={() => goTo('/sofar')} />
        {undated ? <DateUnknownRow line={undated} /> : null}
      </RowCard>
    </View>
  );
}

/** One line of the list: the year on the left, what it was on the right. On a narrow phone or with large text, one under the other. */
function YearRow({ label, hint, onPress, left, say, also }: { label: string; hint: string; onPress: () => void; left: ReactNode; say: string; also?: string | null }) {
  const c = useColors();
  const narrow = useNarrow();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, narrow ? styles.under : null, { borderBottomColor: c.line, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={narrow ? null : { width: DIGITS }}>{left}</View>
      <View style={[styles.words, narrow ? { alignSelf: 'stretch' } : { flex: 1 }]}>
        <View style={{ flex: 1 }}>
          {say ? <T>{say}</T> : null}
          {also ? <T kind="small" soft>{also}</T> : null}
        </View>
        <Icon name="chevron" size={14} color={c.accent} />
      </View>
    </Pressable>
  );
}

/** Where I lived in the years under it, or my own name for them, and the first of my words about them. */
function PlaceLine({ title, years, text, onPress }: { title: string; years: string; text: string | null; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, years, text].filter(Boolean).join('. ')} accessibilityHint="Opens these years, to give them a name or a few words" onPress={onPress} style={({ pressed }) => [styles.place, { minHeight: 44, opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ flex: 1 }}>
        <T kind="small" soft>
          <T kind="small" style={{ fontWeight: '600' }}>{title}</T>
          {`  ${years}`}
        </T>
        {text ? <T kind="small" soft lines={2}>{text}</T> : null}
      </View>
      <Icon name="chevron" size={14} color={c.accent} />
    </Pressable>
  );
}

function SayWhere({ only }: { only: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={() => goTo('/homes?say=1')} style={{ paddingVertical: 12, minHeight: 44 }}>
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>{only ? 'Say where I lived' : 'Say where I lived then'}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9, borderBottomWidth: 1 },
  under: { flexDirection: 'column', alignItems: 'flex-start', gap: 8, paddingVertical: 16 },
  words: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 18, paddingBottom: 6 },
});
