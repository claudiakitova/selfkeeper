// Me: the first screen, where the app opens. Who I am, not where my data came from. My name and since when (or when I
// was born, if I said), then a few lines about me in my own words (drafted from my life until I fix them), then the
// one main thing: the field where I ask myself (the only field for asking in the app). Under it one quiet line that
// changes every day, a memory from this day in another year, which opens Today. Then a quiet way in for a hard day,
// and something good to look at. Then how I think (with a sentence of my own once How I think has read my words), what
// made me well and my notes to myself; adding to my digital self, what Selfkeeper keeps, and settings, one row each.
// My life so far lives in My story and Draft my reply on a person's page: Me stays one calm screen. Dark mode and
// starting over live in Settings, one tap down. No numbers here. Nothing on Me reads every line of a life: it is the
// first screen at every start. On a day that belongs to someone I marked gone, Me is quiet like Today: no memory, no
// question, one calm line that opens Today (core/me.ts: meToday). The memory and that day's check are worked out a
// moment after Me shows, with their place kept, so the first paint is quick and nothing jumps.

import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { bornYear, fileNotes, recentWords, sinceWords } from '../../../core/about.ts';
import type { Life } from '../../../core/life.ts';
import { meToday, myName, progressLine, quietLine, topNumbers } from '../../../core/me.ts';
import type { Mine } from '../../../core/mine.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { anyoneGone, marksOf, quietDays } from '../../../core/thisday.ts';
import { dataEnd, memories, yearlyDates, type Coming, type MemoryCard } from '../../../core/today.ts';
import { Button, Card, Group, Icon, IconTile, Pill, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { AboutMe, useOwnWords } from '../../../ui/me/about';
import { useTyping } from '../../../ui/me/typing';
import { Face, Section } from '../../../ui/me/parts';
import { QuestionCard } from '../../../ui/questions/QuestionCard';
import { useColors } from '../../../ui/theme';
import { AskField } from '../../../ui/today/AskField';

/** The birthdays and where my data ends, which read every line: worked out once per life and day, and kept. */
const yearly = new WeakMap<Life, { for: string; dates: Coming[]; end: string | null }>();
function datesOf(life: Life, today: string, files: { replies: Parameters<typeof yearlyDates>[2]; me: Set<string> }) {
  const kept = yearly.get(life);
  if (kept?.for === today) return kept;
  const next = { for: today, dates: yearlyDates(life, today, files.replies, files.me), end: dataEnd(life, today) };
  yearly.set(life, next);
  return next;
}

/** The day's number, so the sentence of my own on the How I think row is another one tomorrow. */
const dayNumber = (day: string) => Math.floor(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86400000);

export default function Me() {
  const { source, usesPhotos, life, photos, files, me, checklist, today, myNameTyped, changePrefs, mine: myWords, notes } = useLife();
  // my own sentences, none from a time I keep with care
  const { shown } = useOwnWords();
  // and only from the last few years of what I wrote: an old line may no longer be true of me (core/about.ts)
  const ownWords = useMemo(() => recentWords(shown), [shown]);
  const sample = source === 'sample';
  const c = useColors();
  const hasData = topNumbers(life, 0).length > 0;
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const name = sample ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  // who is gone or quiet, as one string: typing my line about today doesn't set the quiet-day check off again
  const marksKey = marksOf(myWords);
  const gone = anyoneGone(myWords);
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
        const { dates, end } = datesOf(life, today, files);
        quiet = quietDays(life, today, JSON.parse(marksKey) as Mine, [], dates, end).map((day) => day.name);
      }
      if (on) setLater({ key: laterKey, memory, quiet });
    }, 0);
    return () => {
      on = false;
      clearTimeout(wait);
    };
  }, [life, today, placeOf, files, myWords, gone, marksKey, laterKey]);
  const ready = later?.key === laterKey ? later : null;
  const shows = meToday(gone, ready ? ready.quiet : null, ready ? ready.memory : undefined);
  const memory = shows.row === 'memory' ? ready?.memory ?? null : null;
  const ownLine = ownWords.length ? ownWords[dayNumber(today) % ownWords.length].text : null;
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
            style={{ flex: 1, minHeight: 48, borderRadius: 14, paddingHorizontal: 14, fontSize: 17, color: c.ink, backgroundColor: c.field }}
          />
          <Pill title="Save" onPress={keepName} />
        </View>
      ) : null}
      <AboutMe />

      {hasData ? (
        <>
          <AskField placeholder="Ask myself" />
          {shows.row === 'wait' ? <View style={{ minHeight: 64 }} accessible={false} /> : null}
          {shows.row === 'quiet' && ready?.quiet ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={quietLine(ready.quiet)}
              accessibilityHint="Opens Today"
              onPress={() => router.navigate('/today')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 64,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: 18,
                borderCurve: 'continuous',
                backgroundColor: c.note,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <View style={{ flex: 1 }}>
                <T>{quietLine(ready.quiet)}</T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                  Today
                </T>
                <Icon name="chevron" size={13} color={c.accent} />
              </View>
            </Pressable>
          ) : null}
          {memory ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${memory.ago}. ${memory.title}. ${memory.detail}`}
              accessibilityHint="Opens Today"
              onPress={() => router.navigate('/today')}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 64,
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderRadius: 18,
                borderCurve: 'continuous',
                backgroundColor: c.note,
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <IconTile name={memory.photoId ? 'photo' : 'message'} tint="note" size={40} />
              <View style={{ flex: 1, gap: 1 }}>
                <T kind="tiny" soft style={{ fontWeight: '700', letterSpacing: 0.6 }}>
                  {memory.ago.toUpperCase()}
                </T>
                <T>{memory.title}</T>
                {memory.detail ? (
                  <T kind="tiny" soft>
                    {memory.detail}
                  </T>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                  Today
                </T>
                <Icon name="chevron" size={13} color={c.accent} />
              </View>
            </Pressable>
          ) : null}
        </>
      ) : (
        <Card tint="accent">
          <T kind="subheading">Nothing in yet</T>
          <T kind="small">My digital self starts with my photos. Then my chats, posts and music, a part at a time.</T>
          <Button title="Add to my digital self" onPress={() => router.push('/more')} />
        </Card>
      )}

      {/* a quiet way in for a day when memory or energy is low: one calm page, nothing to type */}
      <Group>
        <Row
          icon="heart"
          tint="people"
          title="I'm having a hard day"
          detail="Who I am, my people, my notes to myself"
          onPress={() => router.push('/hard')}
        />
        <Row icon="photo" tint="photo" title="Something good" detail="A photo or kind words, one at a time" onPress={() => router.push('/good')} last />
      </Group>

      {/* one question a day about what my phone never saw: its answer lands in My story or on a person's page */}
      {shows.question ? <QuestionCard /> : null}

      <Section>More about me</Section>
      <Group>
        <Row icon="diary" tint="note" title="How I think" detail={ownLine ? `“${ownLine}”` : 'My big choices, in my own words'} onPress={() => router.push('/think')} />
        <Row icon="heart" tint="mood" title="What made me well" detail="My best and lowest months" onPress={() => router.push('/well')} />
        <Row icon="note" tint="note" title="Notes to myself" detail="Written on a good day, for a hard one" onPress={() => router.push('/self')} last />
      </Group>

      <Section>My data</Section>
      <Group>
        <Row icon="plus" tint="watch" title="Add to my digital self" detail={progressLine(built)} onPress={() => router.push('/more')} />
        <Row icon="lock" tint="book" title="What's kept, and privacy" detail="Everything it read. Selfkeeper sends nothing" onPress={() => router.push('/kept')} />
        <Row icon="moon" tint="plain" title="Settings" detail="Dark mode, my photos, starting over" onPress={() => router.push('/settings')} last />
      </Group>
    </Screen>
  );
}
