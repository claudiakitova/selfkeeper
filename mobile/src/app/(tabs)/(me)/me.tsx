// Me: who I am, not where my data came from. My name and three numbers from my life so far, then how I think, what
// made me well and my twin. Adding to my digital self and what Selfkeeper keeps are one row each at the bottom, then
// the settings: dark mode, reading my photos again, the made-up life, and starting again.

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { myName, progressLine, sinceLine, topNumbers } from '../../../core/me.ts';
import { lifeSoFar } from '../../../core/moments.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { Button, Card, Group, IconTile, Label, Row, Screen, Segmented, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Face, Figures } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

export default function Me() {
  const { startAgain, source, usesPhotos, startWithSample, startWithPhotos, canReadPhotos, readAgain, life, photos, files, me, checklist, look, changePrefs } =
    useLife();
  const c = useColors();
  const sample = source === 'sample';
  const sofar = useMemo(() => (life ? lifeSoFar(life, photos) : null), [life, photos]);
  const numbers = topNumbers(life, sofar?.countries.length ?? 0);
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const name = sample ? SAMPLE_PERSON : myName(me, files.me);

  return (
    <Screen tab>
      <Face name={name} sub={sinceLine(life)} />

      {numbers.length ? (
        <View style={{ gap: 8 }}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/sofar')} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Label>My life so far</Label>
            </View>
            <T kind="tiny" style={{ color: c.accent, fontWeight: '600' }}>
              All numbers
            </T>
          </Pressable>
          <Figures items={numbers} onPress={() => router.push('/sofar')} />
        </View>
      ) : (
        <Card tint="accent">
          <T kind="subheading">Nothing in yet</T>
          <T kind="small">My digital self starts with my photos. Then my chats, posts and music, a part at a time.</T>
          <Button title="Add to my digital self" onPress={() => router.push('/more')} />
        </Card>
      )}

      <Label>Who I am</Label>
      <Group>
        <Row icon="diary" tint="note" title="How I think" detail="My big choices, in my own words" onPress={() => router.push('/think')} />
        <Row icon="heart" tint="mood" title="What made me well" detail="My good and hard months" onPress={() => router.push('/well')} />
        <Row
          icon="message"
          tint="post"
          title="My twin"
          detail="Drafts my reply to a message, the way I write"
          onPress={() => router.push({ pathname: '/ask', params: { reply: '' } })}
          last
        />
      </Group>

      <Label>My data</Label>
      <Group>
        <Row icon="plus" tint="watch" title="Add to my digital self" detail={progressLine(built)} onPress={() => router.push('/more')} />
        <Row icon="lock" tint="book" title="What's kept, and privacy" detail="Nothing leaves this phone" onPress={() => router.push('/kept')} last />
      </Group>

      <Label>Settings</Label>
      <Group>
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconTile name="moon" tint="time" />
            <T style={{ flex: 1 }}>Dark mode</T>
          </View>
          <Segmented
            value={look}
            onChange={(value) => changePrefs({ look: value })}
            options={[
              { title: 'Same as phone', value: 'phone' },
              { title: 'On', value: 'dark' },
              { title: 'Off', value: 'light' },
            ]}
          />
        </View>
        {!sample && usesPhotos ? <Row icon="refresh" tint="photo" title="Read my photos again" onPress={readAgain} /> : null}
        {sample && canReadPhotos ? <Row icon="camera" tint="photo" title="My own life" detail="Leave the made-up life and read my photos" onPress={startWithPhotos} /> : null}
        {!sample ? (
          <Row
            icon="ai"
            tint="music"
            title="Look at the made-up life"
            detail={`${SAMPLE_PERSON}, who doesn't exist`}
            onPress={() => startWithSample().then(() => router.navigate('/(home)'))}
          />
        ) : null}
        <Row
          icon="restart"
          tint="calendar"
          title="Delete everything and start over"
          danger
          onPress={() =>
            Alert.alert(
              'Delete everything and start over?',
              'Selfkeeper forgets everything it kept: what it read from your photos and downloads, your notes, homes and plans. Your photos and files stay as they are.',
              [
                { text: 'Keep everything', style: 'cancel' },
                { text: 'Forget everything', style: 'destructive', onPress: () => void startAgain() },
              ],
            )
          }
          last
        />
      </Group>
      <T kind="tiny" soft style={{ textAlign: 'center' }}>
        Selfkeeper {Constants.expoConfig?.version ?? ''} · Free and open source (MIT)
      </T>
    </Screen>
  );
}
