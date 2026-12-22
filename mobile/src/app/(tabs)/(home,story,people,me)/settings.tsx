// Settings: what used to sit at the bottom of Me, one tap down now that Me is the first screen I see. How the app
// looks, reading my photos again, the made-up life, the version, and starting over, which sits apart at the very
// bottom as a button that doesn't look like a row to open and asks once more before it does anything.

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { Group, Icon, IconTile, Row, Screen, T } from '../../../ui/kit';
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

export default function Settings() {
  const { startAgain, source, usesPhotos, startWithSample, startWithPhotos, canReadPhotos, readAgain, look, changePrefs, locked } = useLife();
  const [lockSaid, setLockSaid] = useState<string | null>(null);
  const setLock = async (on: boolean) => {
    if (on === locked) return;
    const no = on ? await turnOn() : (await mayTurnOff()) ? null : 'The lock is still on.';
    setLockSaid(no);
    if (!no) changePrefs({ lock: on });
  };
  const sample = source === 'sample';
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

      {!sample && usesPhotos ? (
        <>
          <Section>My photos</Section>
          <Group>
            <Row
              icon="refresh"
              tint="photo"
              title="Read my photos again"
              detail="When I have new photos, or changed which ones Selfkeeper may see"
              onPress={readAgain}
              last
            />
          </Group>
        </>
      ) : null}

      {(sample && canReadPhotos) || !sample ? (
        <>
          <Section>Trying it out</Section>
          <Group>
            {sample && canReadPhotos ? (
              <Row icon="camera" tint="photo" title="My own life" detail="Leave the made-up life and read my photos" onPress={startWithPhotos} last />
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

      <T kind="tiny" soft style={{ textAlign: 'center' }}>
        {`Selfkeeper, version ${Constants.expoConfig?.version ?? ''}. Free, and its code is open for anyone to read.`}
      </T>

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
