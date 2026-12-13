// Me: who I am, not where my data came from. My name and since when, then how I think, what made me well, drafting my
// replies and one quiet row for my life so far (its numbers live there, not here). Adding to my digital self and what
// Selfkeeper keeps are one row each, then the settings: dark mode, reading my photos again and the made-up life.
// Starting over sits apart, at the very bottom, as a button that doesn't look like a row to open. The headings are
// headings for a screen reader.

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { myName, progressLine, sinceLine, topNumbers } from '../../../core/me.ts';
import { lifeSoFar } from '../../../core/moments.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { Button, Card, Group, Icon, IconTile, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Face, Section } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

/** Dark mode's three choices. */
const LOOKS: [string, 'phone' | 'dark' | 'light'][] = [
  ['Same as phone', 'phone'],
  ['On', 'dark'],
  ['Off', 'light'],
];

export default function Me() {
  const { startAgain, source, usesPhotos, startWithSample, startWithPhotos, canReadPhotos, readAgain, life, photos, files, me, checklist, look, changePrefs } =
    useLife();
  const sample = source === 'sample';
  const sofar = useMemo(() => (life ? lifeSoFar(life, photos) : null), [life, photos]);
  const numbers = topNumbers(life, sofar?.countries.length ?? 0);
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const name = sample ? SAMPLE_PERSON : myName(me, files.me);
  const c = useColors();
  const startOver = () =>
    Alert.alert(
      'Delete everything and start over?',
      'Selfkeeper forgets everything it kept: what it read from my photos and downloads, my notes, homes and plans. My photos and files stay where they are.',
      [
        { text: 'Keep everything', style: 'cancel' },
        { text: 'Forget everything', style: 'destructive', onPress: () => void startAgain() },
      ],
    );

  return (
    <Screen tab>
      <Face name={name} sub={sinceLine(life)} />

      {numbers.length ? null : (
        <Card tint="accent">
          <T kind="subheading">Nothing in yet</T>
          <T kind="small">My digital self starts with my photos. Then my chats, posts and music, a part at a time.</T>
          <Button title="Add to my digital self" onPress={() => router.push('/more')} />
        </Card>
      )}

      <Section>Who I am</Section>
      <Group>
        <Row icon="diary" tint="note" title="How I think" detail="My big choices, in my own words" onPress={() => router.push('/think')} />
        <Row icon="heart" tint="mood" title="What made me well" detail="My best and lowest months" onPress={() => router.push('/well')} />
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
        <Row icon="lock" tint="book" title="What's kept, and privacy" detail="Everything it read. Selfkeeper sends nothing" onPress={() => router.push('/kept')} last />
      </Group>

      <Section>Settings</Section>
      <Group>
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconTile name="moon" tint="time" />
            <T style={{ flex: 1 }}>Dark mode</T>
          </View>
          <Choices pick>
            {LOOKS.map(([title, value]) => (
              <Choice key={value} title={title} label={`Dark mode: ${title}`} on={look === value} onPress={() => changePrefs({ look: value })} />
            ))}
          </Choices>
        </View>
        {!sample && usesPhotos ? <Row icon="refresh" tint="photo" title="Read my photos again" onPress={readAgain} /> : null}
        {sample && canReadPhotos ? <Row icon="camera" tint="photo" title="My own life" detail="Leave the made-up life and read my photos" onPress={startWithPhotos} last /> : null}
        {!sample ? (
          <Row
            icon="ai"
            tint="music"
            title="Look at the made-up life"
            detail={`${SAMPLE_PERSON}, who doesn't exist`}
            onPress={() => startWithSample().then(() => router.navigate('/(home)'))}
            last
          />
        ) : null}
      </Group>
      <T kind="tiny" soft style={{ textAlign: 'center' }}>
        {`Selfkeeper, version ${Constants.expoConfig?.version ?? ''}. Free, and its code is open for anyone to read.`}
      </T>

      {/* apart from everything, at the very bottom: not the setting I'd touch by mistake. A button with a red outline,
          not a row with an arrow, so it doesn't look like one more page to open while scrolling */}
      <View style={{ gap: 10, marginTop: 28 }}>
        <Section>Start over</Section>
        <T kind="small" soft>
          Removes everything Selfkeeper kept on this phone. My photos and files stay where they are. It asks me once more
          first.
        </T>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Asks once more before deleting"
          onPress={startOver}
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, paddingVertical: 12 },
            { borderRadius: 999, borderWidth: 1.5, borderColor: c.bad, backgroundColor: pressed ? c.field : 'transparent' },
          ]}
        >
          <Icon name="restart" size={16} color={c.bad} />
          <T kind="subheading" style={{ color: c.bad, textAlign: 'center', flexShrink: 1 }}>Delete everything and start over</T>
        </Pressable>
      </View>
    </Screen>
  );
}
