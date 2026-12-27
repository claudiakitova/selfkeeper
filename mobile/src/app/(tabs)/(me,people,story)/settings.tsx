// Settings: what used to sit at the bottom of Me, one tap down now that Me is the first screen I see. How the app
// looks, the way to my data and reading all my photos from the start, the made-up life, the version, and starting over,
// which sits apart at the very bottom as a button that doesn't look like a row to open and asks once more before it does anything.

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';

import { START_OVER } from '../../../core/me.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { savedLine, typedLine } from '../../../core/typed.ts';
import { goTo } from '../../../ui/go';
import { Button, Group, Icon, IconTile, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { canLock, mayTurnOff, turnOn } from '../../../ui/Lock';
import { Choice, Choices, Section } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

/** Dark mode's three choices. */
const LOOKS: [string, 'phone' | 'dark' | 'light'][] = [
  ['Same as phone', 'phone'],
  ['On', 'dark'],
  ['Off', 'light'],
];

const ADDRESS = 'hello@selfkeeper.app';
/** A letter to the one who makes Selfkeeper, in my own mail app. It starts with the versions and nothing of mine. */
function writeToClaudia(): void {
  const subject = `Selfkeeper ${Constants.expoConfig?.version ?? ''}, ${Platform.OS === 'ios' ? 'iOS' : 'Android'} ${String(Platform.Version)}`;
  Linking.openURL(`mailto:${ADDRESS}?subject=${encodeURIComponent(subject)}`).catch(() => Alert.alert('My mail app didn’t open', `The address is ${ADDRESS}`));
}

export default function Settings() {
  const { startAgain, source, usesPhotos, startWithSample, startMyOwn, ownLife, canReadPhotos, canAddFiles, readAgain, look, changePrefs, locked, typed, saved } = useLife();
  const [lockSaid, setLockSaid] = useState<string | null>(null);
  const setLock = async (on: boolean) => {
    if (on === locked) return;
    const no = on ? await turnOn() : (await mayTurnOff()) ? null : 'The lock is still on.';
    setLockSaid(no);
    if (!no) changePrefs({ lock: on });
  };
  const sample = source === 'sample';
  const c = useColors();
  const also = sample && ownLife ? 'My own life goes too, not only the made-up one. ' : '';
  const startOver = () =>
    Alert.alert(
      'Delete everything and start over?',
      also + START_OVER,
      [
        { text: 'Keep everything', style: 'cancel' },
        { text: 'Delete everything', style: 'destructive', onPress: () => void startAgain() },
      ],
    );

  return (
    <Screen padTop={false}>
      <Section>How it looks</Section>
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
      </Group>

      <Section>What it shows me</Section>
      <Group>
        <Row icon="star" tint="mood" title="What comes up by itself" detail="Memories, dates, people to write to and questions, each on or off, and everything I hid" onPress={() => goTo('/comesup')} last />
      </Group>

      {canLock ? (
        <>
          <Section>Lock</Section>
          <Group>
            <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <IconTile name="lock" tint="place" />
                <View style={{ flex: 1, gap: 1 }}>
                  <T>Ask who I am before it opens</T>
                  <T kind="tiny" soft>
                    My face, my fingerprint or the phone&apos;s passcode. It asks again after a minute away.
                    {Platform.OS === 'android' ? ' The list of open apps may still show my last page.' : ''}
                  </T>
                </View>
              </View>
              <Choices pick>
                <Choice title="On" label="Lock: On" on={locked} onPress={() => void setLock(true)} />
                <Choice title="Off" label="Lock: Off" on={!locked} onPress={() => void setLock(false)} />
              </Choices>
              {lockSaid ? (
                <T kind="small" soft>
                  {lockSaid}
                </T>
              ) : null}
            </View>
          </Group>
        </>
      ) : null}

      {!sample ? (
        <>
          <Section>My data</Section>
          <Group>
            <Row icon="download" tint="place" title="My chats, music and the rest" detail="How far each one goes, and how to add a newer copy" onPress={() => goTo('/more')} />
            <Row icon="heart" tint="people" title="People I remember" detail="Someone who has died: no birthday comes up, and nothing suggests writing to them" onPress={() => goTo('/remembered')} last={!usesPhotos} />
            {usesPhotos ? (
              <Row
                icon="refresh"
                tint="photo"
                title="Read all my photos from the start"
                detail="New ones come in by themselves. This is for when I changed the place or date of old ones."
                onPress={readAgain}
                last
              />
            ) : null}
          </Group>
        </>
      ) : null}

      {!sample || canReadPhotos || canAddFiles || ownLife ? (
        <>
          <Section>Trying it out</Section>
          <Group>
            {sample ? (
              <Row icon="person" tint="photo" title={ownLife ? 'Back to my own life' : 'Start with my own data'} detail={ownLife ? 'It is here as I left it' : 'Leave the made-up life and begin with what I have'} onPress={() => startMyOwn().then(() => router.navigate('/'))} last />
            ) : null}
            {!sample ? (
              <Row
                icon="ai"
                tint="music"
                title="Look at the made-up life"
                detail={`${SAMPLE_PERSON}, who doesn't exist`}
                onPress={() => startWithSample().then(() => router.navigate('/'))}
                last
              />
            ) : null}
          </Group>
        </>
      ) : null}

      <Section>Something wrong, or an idea?</Section>
      <Group>
        <Row icon="mail" tint="people" title="Write to Claudia" detail="Claudia Kitova makes Selfkeeper. My mail app opens, and only the version and whether it is iPhone or Android are filled in" onPress={writeToClaudia} last />
      </Group>

      <T kind="tiny" soft style={{ textAlign: 'center' }}>
        {`Selfkeeper, version ${Constants.expoConfig?.version ?? ''}. Free, with no in-app purchases and no ads. Its code is open for anyone to read.`}
      </T>

      {/* marked as what it is, apart from everything else here: a red box with a warning sign */}
      <View style={{ gap: 12, marginTop: 28, padding: 16, borderRadius: 22, borderCurve: 'continuous', borderWidth: 1.5, borderColor: c.bad, backgroundColor: `${c.bad}14` }}>
        <View accessible accessibilityRole="header" accessibilityLabel="Danger zone" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="warning" size={18} color={c.bad} />
          <T kind="subheading" style={{ color: c.bad, flexShrink: 1 }}>
            Danger zone
          </T>
        </View>
        <T style={{ fontWeight: '600' }}>This can’t be undone</T>
        <T kind="small">
          {also}{START_OVER} Selfkeeper asks me once more first.
        </T>
        <Button title="Only a chat or a service" kind="outline" onPress={() => goTo('/out')} />
        {!sample && typedLine(typed) ? (
          <>
            <Button title="Save what I typed as a file first" kind="outline" onPress={() => goTo('/kept')} />
            <T kind="tiny">{savedLine(saved, typed)}</T>
          </>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Asks once more before deleting"
          onPress={startOver}
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 18, paddingVertical: 12 },
            { borderRadius: 999, backgroundColor: c.danger, opacity: pressed ? 0.75 : 1 },
          ]}
        >
          <Icon name="trash" size={16} color={c.onDanger} />
          <T kind="subheading" style={{ color: c.onDanger, textAlign: 'center', flexShrink: 1 }}>Delete everything and start over</T>
        </Pressable>
      </View>
    </Screen>
  );
}
