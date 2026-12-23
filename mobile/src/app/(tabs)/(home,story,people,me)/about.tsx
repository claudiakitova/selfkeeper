// A line about me, to fix or to write. A line the app worked out says where it came from and asks if it is right; what
// I keep is mine (mineKey.about) and the app never rewrites it. I can go back to the draft, hide a drafted line for good, or remove
// a line of my own. With no line named, it is a new line of my own, and the lines I hid can be brought back here. What I
// type is kept until I save it, even if I leave the screen.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';

import { ASKS, CHOSEN, hiddenKey, hiddenSlots, isSlot, ownSlot } from '../../../core/about.ts';
import { mineKey, said } from '../../../core/mine.ts';
import { Button, Group, Row, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { useAbout } from '../../../ui/me/about';
import { Choice, Section } from '../../../ui/me/parts';
import { useTyping } from '../../../ui/me/typing';
import { useColors } from '../../../ui/theme';

export default function AboutLine() {
  const params = useLocalSearchParams<{ slot?: string }>();
  const { mine, setMine, source } = useLife();
  const { drafts } = useAbout();
  const c = useColors();
  // a new line of my own gets its slot once, when the screen opens
  const [slot] = useState(() => (typeof params.slot === 'string' && params.slot ? params.slot : ownSlot(newId())));
  const drafted = isSlot(slot);
  const draft = drafted ? drafts[slot] : undefined;
  const words = said(mine, mineKey.about(slot));
  // what I keep is said by me: "I work at ...", not "LinkedIn says I work at ..."
  const start = draft?.mine ?? draft?.text ?? '';
  const { words: text, setWords, cameBack, done } = useTyping('about-typing', slot, words ?? start, source === 'sample');
  const ask = drafted ? ASKS[slot] : { title: 'A line of my own', placeholder: "Like: I'm Pixel's person." };

  const keep = () => {
    if (!text.trim()) return;
    setMine(mineKey.about(slot), text);
    if (drafted) setMine(hiddenKey(slot), null);
    done();
    router.back();
  };
  const backToDraft = () => {
    setMine(mineKey.about(slot), null);
    done();
    router.back();
  };
  const guess = draft && !words && draft.source !== CHOSEN;
  // nothing is lost by hiding (it comes back from "Add a line about me"), so it doesn't ask first
  const hide = () => {
    setMine(hiddenKey(slot), 'yes');
    done();
    router.back();
  };
  const remove = () =>
    Alert.alert('Remove this line?', words ?? undefined, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setMine(mineKey.about(slot), null);
          done();
          router.back();
        },
      },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: ask.title }} />
      <Screen padTop={false}>
        {draft && !words ? (
          <T kind="small" soft>{`${draft.source[0].toUpperCase()}${draft.source.slice(1)}.${guess ? ' Is this right? I can keep it, or say it in my own words.' : ' I can say it in my own words.'}`}</T>
        ) : words ? (
          <T kind="small" soft>
            In my own words. The app never changes them.
          </T>
        ) : (
          <T kind="small" soft>
            A short line about me, in my own words.
          </T>
        )}
        {cameBack ? (
          <View style={[styles.kept, { backgroundColor: c.note }]}>
            <T kind="small" style={{ flex: 1, minWidth: 160 }}>
              I kept what I wrote last time, before I left this screen.
            </T>
            <Choice title="Clear" label="Clear: drop what I wrote and start again" onPress={() => setWords(words ?? start)} />
          </View>
        ) : null}
        <TextInput
          style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
          value={text}
          onChangeText={setWords}
          placeholder={ask.placeholder}
          placeholderTextColor={c.soft}
          multiline
          autoFocus={!draft && !words}
          accessibilityLabel={ask.title}
        />
        <Button title={guess && text.trim() === start ? 'Yes, this is right' : 'Save'} onPress={keep} disabled={!text.trim()} />
        <T kind="tiny" soft>
          I can leave and come back. My words will still be here.
        </T>

        {/* apart from Save, so a slip of the thumb doesn't reach them */}
        <View style={{ marginTop: 28, gap: 4 }}>
          {words && draft ? <Button title="Go back to the line from my data" kind="quiet" onPress={backToDraft} /> : null}
          {draft ? <Button title="Hide this line" kind="quiet" onPress={hide} /> : null}
          {draft ? (
            <T kind="tiny" soft>
              A hidden line doesn&apos;t show on Me. I can bring it back from &quot;Add a line about me&quot;.
            </T>
          ) : null}
          {words && !draft ? <Button title="Remove this line" kind="quiet" onPress={remove} /> : null}
        </View>

        {!words && !draft && hiddenSlots(mine).length ? <HiddenLines /> : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** The lines I hid, each with a way to bring it back. */
function HiddenLines() {
  const { mine, setMine } = useLife();
  const { drafts } = useAbout();
  const hidden = hiddenSlots(mine);
  return (
    <>
      <Section>Lines I hid</Section>
      <Group>
        {hidden.map((slot, i) => (
          <Row
            key={slot}
            title={said(mine, mineKey.about(slot)) ?? drafts[slot]?.text ?? ASKS[slot].title}
            detail="Show it on Me again"
            onPress={() => setMine(hiddenKey(slot), null)}
            last={i === hidden.length - 1}
          />
        ))}
      </Group>
    </>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 80, textAlignVertical: 'top' },
  kept: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
});
