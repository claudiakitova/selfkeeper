// Notes to myself: written on a good day, for a hard one ("If I feel lost, I ask Leo. He is kind."). Only my words, kept
// with mineKey.self(id); they show on the hard-day page. I can add one, change one, or remove one (it asks once). What
// I type is kept until I save it, even if I leave the screen.

import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { mineKey, saidUnder } from '../../../core/mine.ts';
import { HelpAfter, useNeedsHelp } from '../../../ui/ask/HelpAfter';
import { Button, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice } from '../../../ui/me/parts';
import { useTyping } from '../../../ui/me/typing';
import { useColors } from '../../../ui/theme';

export default function NotesToMyself() {
  const { mine } = useLife();
  const c = useColors();
  const notes = saidUnder(mine, 'self:');
  const [changing, setChanging] = useState<string | null>(null);

  return (
    <>
      <Stack.Screen options={{ title: 'Notes to myself' }} />
      <Screen padTop={false}>
        <T kind="small" soft>
          Written on a good day, for a hard one. My newest note shows first on a hard day. If a note names someone I can
          call, that one shows instead.
        </T>
        {changing === null ? <Editor key="new" id={null} onDone={() => setChanging(null)} /> : null}
        {notes.map(([id, words]) =>
          changing === id ? (
            <Editor key={id} id={id} saved={words} onDone={() => setChanging(null)} />
          ) : (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityLabel={words}
              accessibilityHint="Opens it to change or remove"
              onPress={() => setChanging(id)}
              style={({ pressed }) => [styles.note, { backgroundColor: c.note, opacity: pressed ? 0.75 : 1 }]}
            >
              <T>{words}</T>
            </Pressable>
          ),
        )}
      </Screen>
    </>
  );
}

/** The field for a new note, or for changing one (`id`), with what I typed kept until I save it. */
function Editor({ id, saved = '', onDone }: { id: string | null; saved?: string; onDone: () => void }) {
  const { setMine, source } = useLife();
  const c = useColors();
  const { words, setWords, cameBack, done } = useTyping('self-typing', id ?? 'new', saved, source === 'sample');
  // a note for a hard day is what I read first then, so words that may mean I'm in danger bring the help before they are kept
  const heavy = useNeedsHelp(words);
  const [help, setHelp] = useState(false);
  const save = (anyway = false) => {
    if (!words.trim()) return;
    if (heavy && !anyway) return setHelp(true);
    setMine(mineKey.self(id ?? newId()), words);
    done();
    setWords('');
    onDone();
  };
  const remove = () =>
    Alert.alert('Remove this note?', saved, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          if (id) setMine(mineKey.self(id), null);
          done();
          onDone();
        },
      },
    ]);
  return (
    <View style={{ gap: 10 }}>
      {cameBack ? (
        <View style={[styles.kept, { backgroundColor: c.note }]}>
          <T kind="small" style={{ flex: 1, minWidth: 160 }}>
            I kept what I wrote last time, before I left this screen.
          </T>
          <Choice title="Clear" label="Clear: drop what I wrote and start again" onPress={() => setWords(saved)} />
        </View>
      ) : null}
      <TextInput
        style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
        value={words}
        onChangeText={(now) => (setWords(now), setHelp(false))}
        placeholder="Like: If I feel lost, I call my sister. She is kind."
        placeholderTextColor={c.soft}
        multiline
        autoFocus={id !== null}
        accessibilityLabel={id ? 'My note to myself' : 'A new note to myself'}
      />
      {help ? (
        <>
          <HelpAfter words={words} />
          <T kind="small" soft>
            If I keep it, it stays on this page, and A hard day doesn’t show it.
          </T>
          <Button title="Keep it all the same" kind="quiet" onPress={() => save(true)} />
        </>
      ) : (
        <Button title="Save" onPress={() => save()} disabled={!words.trim()} />
      )}
      {id ? (
        <>
          <Button
            title="Leave it as it was"
            kind="plain"
            onPress={() => {
              done();
              onDone();
            }}
          />
          {/* apart from the two above, and in its own words, so a slip of the thumb doesn't reach it */}
          <View style={{ marginTop: 14 }}>
            <Button title="Remove this note" kind="quiet" icon="close" onPress={remove} />
          </View>
        </>
      ) : (
        <T kind="tiny" soft>
          I can leave and come back. My words will still be here.
        </T>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 80, textAlignVertical: 'top' },
  kept: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
  note: { borderRadius: 18, borderCurve: 'continuous', padding: 16, minHeight: 44 },
});
