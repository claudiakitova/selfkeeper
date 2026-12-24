// Me: the first screen, where the app opens. Who I am, not where my data came from. My name and since when (or when I
// was born, if I said), then a few lines about me in my own words (drafted from my life until I fix them), then the
// one main thing: the field where I ask myself (the only field for asking in the app). Under it one quiet line that
// changes every day, a memory from this day in another year, which opens Today, and under it my
// year ahead. Before them a quiet way in for a hard day (my notes to myself are written there, where they are read), and
// something good to look at. Then how I think and what made me well; adding to my digital self, what Selfkeeper keeps, and settings, one row each. On the made-up life the
// first thing under the name says that it is made up.
// My life so far lives in My story and Draft my reply on a person's page: Me stays one calm screen. Dark mode and
// starting over live in Settings, one tap down. No numbers here. Nothing on Me reads every line of a life: it is the
// first screen at every start. On a day that belongs to someone I marked gone, Me is quiet like Today: no memory, no
// question, one calm line that opens Today (core/me.ts: meToday). The memory and that day's check are worked out a
// moment after Me shows. Their card is there from the start, always one height, and says so when there is nothing: so
// the first paint is quick and no row moves under my thumb.

import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, TextInput, useWindowDimensions, View } from 'react-native';

import { bornYear, fileNotes, sinceWords } from '../../../core/about.ts';
import { guessingDay, yearShown } from '../../../core/ahead.ts';
import { hasSteps } from '../../../core/bets.ts';
import type { Life } from '../../../core/life.ts';
import { chatEnds } from '../../../core/newer.ts';
import { meToday, myName, progressLine, quietLine, topNumbers } from '../../../core/me.ts';
import type { Mine } from '../../../core/mine.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON, SAMPLE_WORDS } from '../../../core/sample.ts';
import { anyoneGone, marksOf, quietDays } from '../../../core/thisday.ts';
import { myMessages } from '../../../core/said.ts';
import { memories, yearlyDates, type Coming, type MemoryCard } from '../../../core/today.ts';
import { undatedLine } from '../../../core/undated.ts';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Icon, Pill, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { AboutMe } from '../../../ui/me/about';
import { useTyping } from '../../../ui/me/typing';
import { Face, Section } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';
import { AskField } from '../../../ui/today/AskField';

/** The birthdays, which read every line: worked out once per life and day, and kept. */
const yearly = new WeakMap<Life, { for: string; dates: Coming[] }>();
function datesOf(life: Life, today: string, files: Parameters<typeof myMessages>[0] & { me: Set<string> }) {
  const kept = yearly.get(life);
  if (kept?.for === today) return kept;
  const next = { for: today, dates: yearlyDates(life, today, myMessages(files), files.me) };
  yearly.set(life, next);
  return next;
}

export default function Me() {
  const { source, usesPhotos, life, photos, files, downloads, me, checklist, today, myNameTyped, changePrefs, mine: myWords, notes, canReadPhotos, startWithPhotos } = useLife();
  const sample = source === 'sample';
  const c = useColors();
  // a list of books or shows without a date is something to ask about too, also once I've dated every one of them
  const hasData = topNumbers(life, 0).length > 0 || !!undatedLine(files);
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const name = sample ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  // who is gone or quiet, as one string: typing my line about today doesn't set the quiet-day check off again
  const marksKey = marksOf(myWords);
  const gone = anyoneGone(myWords);
  // the steps bet has a row once there are steps to guess from
  const walks = useMemo(() => !!life && hasSteps(life, today), [life, today]);
  // the memory and whether today is a quiet day, a moment after Me shows: the memory builds the index of moments, and
  // the quiet day needs the birthdays, which read every line (only when anyone is marked gone)
  const [later, setLater] = useState<{ key: string; memory: MemoryCard | null; quiet: string[] | null } | null>(null);
  const laterKey = life ? `${today}\n${marksKey}` : '';
  useEffect(() => {
    if (!life) return undefined;
    let on = true;
    const wait = setTimeout(() => {
      const memory = memories(life, today, placeOf, files.replies, myWords).cards[0] ?? null;
      let quiet: string[] = [];
      if (gone) {
        const { dates } = datesOf(life, today, files);
        quiet = quietDays(life, today, JSON.parse(marksKey) as Mine, [], dates, sample ? null : chatEnds(files, downloads)).map((day) => day.name);
      }
      if (on) setLater({ key: laterKey, memory, quiet });
    }, 0);
    return () => {
      on = false;
      clearTimeout(wait);
    };
  }, [life, today, placeOf, files, downloads, sample, myWords, gone, marksKey, laterKey]);
  const ready = later?.key === laterKey ? later : null;
  const shows = meToday(gone, ready ? ready.quiet : null, ready ? ready.memory : undefined);
  const memory = shows.row === 'memory' ? ready?.memory ?? null : null;
  // when I said I was born (my answer, or a note of mine that says so): my notes are few, never every line of a life
  const born = useMemo(() => bornYear(myWords, [...notes, ...fileNotes(files)]), [myWords, notes, files]);
  // my name, typed right here when Selfkeeper doesn't know it; what I typed is kept if I leave before Save
  const [open, setOpen] = useState(false);
  const { words: typed, setWords: setTyped, cameBack, done } = useTyping('me-typing', 'name', '', sample);
  const naming = open || (cameBack && !name);
  const keepName = () => {
    if (typed.trim()) changePrefs({ name: typed.trim() });
    done();
    setOpen(false);
  };

  // a quiet way in for a day when memory or energy is low: right under Ask, before anything else asks for my eyes
  const hardDay = (
    <Group>
      <Row
        icon="heart"
        tint="people"
        title="I'm having a hard day"
        detail="Who I am, who to call, my notes to myself"
        onPress={() => goTo('/hard')}
      />
      <Row icon="photo" tint="photo" title="Something good" detail="Kind words, a photo or a trip, one at a time" onPress={() => goTo('/good')} last />
    </Group>
  );

  return (
    <Screen tab>
      <Face name={name} sub={sinceWords(life?.years[0]?.year ?? null, born)} />
      {!name && !naming ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Pill title="Add my name" onPress={() => setOpen(true)} />
        </View>
      ) : null}
      {naming ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TextInput
            autoFocus
            value={typed}
            onChangeText={setTyped}
            placeholder="My name"
            placeholderTextColor={c.soft}
            accessibilityLabel="My name"
            returnKeyType="done"
            onSubmitEditing={keepName}
            style={{ flex: 1, minHeight: 48, borderRadius: 14, paddingHorizontal: 14, fontSize: 17, color: c.ink, backgroundColor: c.field, borderWidth: 1, borderColor: c.soft }}
          />
          <Pill title="Save" onPress={keepName} />
        </View>
      ) : null}
      {sample ? (
        <Card tint="note" style={{ gap: 2, paddingVertical: 12 }}>
          <T kind="small">{SAMPLE_WORDS}</T>
          {canReadPhotos ? <Button title="Start with my own data" kind="quiet" onPress={startWithPhotos} /> : null}
        </Card>
      ) : null}
      <AboutMe />

      {hasData ? (
        <>
          <AskField placeholder="Ask myself" />
          {hardDay}
          <DayCard
            label={shows.row === 'quiet' && ready?.quiet ? quietLine(ready.quiet) : memory ? `${memory.over}. ${memory.title}. ${memory.detail}` : shows.row === 'none' ? NO_MEMORY : 'This day in other years'}
          >
            {shows.row === 'quiet' && ready?.quiet ? (
              <T lines={3}>{quietLine(ready.quiet)}</T>
            ) : memory ? (
              <>
                <T kind="tiny" soft style={{ fontWeight: '700', letterSpacing: 0.6 }}>
                  {memory.over.toUpperCase()}
                </T>
                <T lines={3}>{memory.title}</T>
                {memory.detail ? (
                  <T kind="tiny" soft>
                    {memory.detail}
                  </T>
                ) : null}
              </>
            ) : shows.row === 'none' ? (
              <T kind="small" soft lines={3}>
                {NO_MEMORY}
              </T>
            ) : null}
          </DayCard>
          <Group>
            <Row
              icon="star"
              tint="trip"
              title={`My ${yearShown(myWords, guessingDay(today, sample, life?.people ?? []))}, before it happens`}
              detail="Who I'll still be writing to, and what I'll probably do"
              onPress={() => goTo('/ahead')}
              last={!walks}
            />
            {walks ? <Row icon="visited" tint="book" title="My steps bet" detail="Will I walk more today than yesterday?" onPress={() => goTo('/bet')} last /> : null}
          </Group>
        </>
      ) : (
        <Card tint="accent">
          <T kind="subheading">Nothing in yet</T>
          <T kind="small">My digital self starts with my photos. Then my chats, posts and music, a part at a time.</T>
          <Button title="Add to my digital self" onPress={() => goTo('/more')} />
        </Card>
      )}
      {hasData ? null : hardDay}

      <Section>More about me</Section>
      <Group>
        <Row icon="diary" tint="note" title="How I think" detail="My big choices, in my own words" onPress={() => goTo('/think')} />
        <Row icon="heart" tint="mood" title="What made me well" detail="My best and lowest months" onPress={() => goTo('/well')} last />
      </Group>

      <Section>My data</Section>
      <Group>
        <Row icon="plus" tint="watch" title="Add to my digital self" detail={progressLine(built)} onPress={() => goTo('/more')} />
        <Row icon="lock" tint="book" title="What's kept, and privacy" detail="Everything it read. Selfkeeper sends nothing" onPress={() => goTo('/kept')} />
        <Row icon="moon" tint="plain" title="Settings" detail={!sample && usesPhotos ? 'Dark mode, my photos, starting over' : 'Dark mode, a lock, starting over'} onPress={() => goTo('/settings')} last />
      </Group>
    </Screen>
  );
}

const NO_MEMORY = 'Nothing from other years near this day.';

/** The card under Ask that leads to Today: a memory, a quiet line, or that there is none. It is there from the first
 * moment with room for the usual memory, so what is under it seldom moves when the memory comes. The whole
 * words are on Today, one tap away, and a screen reader says them here. */
function DayCard({ label, children }: { label: string; children: ReactNode }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Opens Today"
      onPress={() => router.navigate('/today')}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        // its small line, two lines of words and the small line under them, with room around; more when they need it
        minHeight: Math.ceil((19 + 2 * 24 + 19) * fontScale) + 28,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
        borderCurve: 'continuous',
        backgroundColor: c.note,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ flex: 1, gap: 1 }}>{children}</View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
        <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
          Today
        </T>
        <Icon name="chevron" size={13} color={c.accent} />
      </View>
    </Pressable>
  );
}
