// The main thing on Today: the field where I ask about my life, and two questions this life can answer. I type right
// here; sending opens Ask with the question already asked, so the field at the bottom there is only for the next one.

import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { listenLanguage } from '../../data/speech';
import { Chip, Icon } from '../kit';
import { useColors } from '../theme';

export function AskField({ questions }: { questions: string[] }) {
  const c = useColors();
  const [canListen] = useState(() => listenLanguage() !== null); // no microphone in Expo Go or a browser
  const [text, setText] = useState('');
  const ready = !!text.trim();
  const ask = (q: string) => {
    if (!q.trim()) return;
    Keyboard.dismiss();
    setText('');
    router.push({ pathname: '/ask', params: { q: q.trim() } });
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.field, { backgroundColor: c.card, borderColor: c.accent, boxShadow: c.shadow }]}>
        <Icon name="search" size={21} color={c.accent} />
        <TextInput
          style={[styles.input, { color: c.ink }]}
          value={text}
          onChangeText={setText}
          placeholder="Ask about my life"
          placeholderTextColor={c.soft}
          returnKeyType="send"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={() => ask(text)}
          accessibilityLabel="My question about my life"
        />
        {ready ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ask"
            onPress={() => ask(text)}
            hitSlop={8}
            style={({ pressed }) => [styles.round, { backgroundColor: c.accent, opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name="send" size={18} color={c.onAccent} />
          </Pressable>
        ) : canListen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ask out loud"
            onPress={() => router.push({ pathname: '/ask', params: { listen: '1' } })}
            hitSlop={8}
            style={({ pressed }) => [styles.round, { backgroundColor: c.accent, opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name="mic" size={18} color={c.onAccent} />
          </Pressable>
        ) : null}
      </View>
      {questions.length ? (
        <View style={styles.chips}>
          {questions.map((q) => (
            <Chip key={q} title={q} onPress={() => ask(q)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 20,
    borderCurve: 'continuous',
    paddingLeft: 18,
    paddingRight: 12,
    minHeight: 64,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: 18 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
