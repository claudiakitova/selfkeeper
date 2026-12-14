// Me: the first screen, where the app opens. Who I am, not where my data came from. My name and since when, then the
// one main thing: the field where I ask myself (the only field for asking in the app). Under it one quiet line that
// changes every day, a memory from this day in another year, which opens Today. Then how I think (with a sentence of
// my own once How I think has read my words), what made me well, drafting my replies and my life so far; adding to my
// digital self, what Selfkeeper keeps, and settings, one row each. Dark mode and starting over live in Settings, one
// tap down: not on the screen I see at every open. No numbers here.

import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { bornYear, fileNotes, sinceWords } from '../../../core/about.ts';
import { myName, progressLine, topNumbers } from '../../../core/me.ts';
import { lifeSoFar } from '../../../core/moments.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { memories } from '../../../core/today.ts';
import { Button, Card, Group, Icon, IconTile, Pill, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { AboutMe } from '../../../ui/me/about';
import { Face, Section } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';
import { AskField } from '../../../ui/today/AskField';

/** The day's number, so the sentence of my own on the How I think row is another one tomorrow. */
const dayNumber = (day: string) => Math.floor(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86400000);

export default function Me() {
  const { source, usesPhotos, life, photos, files, me, checklist, today, myNameTyped, ownWords, changePrefs, mine: myWords, notes } = useLife();
  const sample = source === 'sample';
  const c = useColors();
  const sofar = useMemo(() => (life ? lifeSoFar(life, photos) : null), [life, photos]);
  const numbers = topNumbers(life, sofar?.countries.length ?? 0);
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const name = sample ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  const memory = useMemo(() => (life ? (memories(life, today, placeOf, files.replies).cards[0] ?? null) : null), [life, today, placeOf, files]);
  const mine = ownWords.length ? ownWords[dayNumber(today) % ownWords.length] : null;
  // when I said I was born (my answer, or a note of mine that says so): my notes are few, never every line of a life
  const born = useMemo(() => bornYear(myWords, [...notes, ...fileNotes(files)]), [myWords, notes, files]);
  // my name, typed right here when Selfkeeper doesn't know it
  const [naming, setNaming] = useState(false);
  const [typed, setTyped] = useState('');
  const keepName = () => {
    if (typed.trim()) changePrefs({ name: typed.trim() });
    setNaming(false);
  };

  return (
    <Screen tab>
      <Face name={name} sub={sinceWords(life?.years[0]?.year ?? null, born)} />
      {!name && !naming ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Pill title="Add my name" onPress={() => setNaming(true)} />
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

      {numbers.length ? (
        <>
          <AskField placeholder="Ask myself" />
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
                <T lines={2}>{memory.title}</T>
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

      {/* One question a day (Ada's card) goes here, between the memory of the day and the rest */}

      <Section>Who I am</Section>
      <Group>
        <Row icon="diary" tint="note" title="How I think" detail={mine ? `“${mine}”` : 'My big choices, in my own words'} onPress={() => router.push('/think')} />
        <Row icon="heart" tint="mood" title="What made me well" detail="My best and lowest months" onPress={() => router.push('/well')} />
        <Row icon="note" tint="note" title="Notes to myself" detail="Written on a good day, for a hard one" onPress={() => router.push('/self')} />
        <Row
          icon="message"
          tint="post"
          title="Draft my reply"
          detail="Drafts my replies the way I write"
          onPress={() => router.push({ pathname: '/ask', params: { reply: '' } })}
          last={!numbers.length}
        />
        {numbers.length ? (
          <Row icon="star" tint="trip" title="My life so far" detail="Firsts, mosts and my numbers" onPress={() => router.push('/sofar')} last />
        ) : null}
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
