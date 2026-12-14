// The app's one field for asking, on Me ("Ask myself"): I type right here, and sending opens Ask with the question
// already asked. It can also show one question with its answer from my own numbers and two questions about this time
// of year (today.ts: askExample, dailyQuestions), which open Ask the same way; Today no longer shows them.

import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { listenLanguage } from '../../data/speech';
import { Chip, Icon, T } from '../kit';
import { useColors } from '../theme';

export function AskField({
  questions = [],
  example = null,
  field = true,
  placeholder = 'Ask myself',
}: {
  questions?: string[];
  example?: { question: string; answer: string } | null;
  /** the app has one field for asking, on Me: Today shows only its example and its questions, which open Ask */
  field?: boolean;
  placeholder?: string;
}) {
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
      {field ? (
      <View style={[styles.field, { backgroundColor: c.card, borderColor: c.accent, boxShadow: c.shadow }]}>
        <Icon name="search" size={21} color={c.accent} />
        <TextInput
          style={[styles.input, { color: c.ink }]}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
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
      ) : null}
      {example ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${example.question} ${example.answer}`}
          accessibilityHint="Opens Ask with this question"
          onPress={() => ask(example.question)}
          style={({ pressed }) => [styles.example, { borderLeftColor: c.accent, opacity: pressed ? 0.6 : 1 }]}
        >
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {example.question}
          </T>
          <T kind="small">{example.answer}</T>
        </Pressable>
      ) : null}
      {questions.length ? (
        <View style={styles.chips}>
          {questions.map((q) => (
            // the chip's words wrap inside the screen instead of running off it
            <View key={q} style={{ maxWidth: '100%' }}>
              <Chip title={q} onPress={() => ask(q)} />
            </View>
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
  example: { gap: 2, paddingVertical: 8, paddingLeft: 12, paddingRight: 4, borderLeftWidth: 3, minHeight: 44, justifyContent: 'center' },
});
