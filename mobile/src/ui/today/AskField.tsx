// The main thing on Today: a big field to ask my digital self about my life, and two questions this life can answer.

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { listenLanguage } from '../../data/speech';
import { Chip, Icon, T } from '../kit';
import { useColors } from '../theme';

export function AskField({ questions }: { questions: string[] }) {
  const c = useColors();
  const [canListen] = useState(() => listenLanguage() !== null); // no microphone in Expo Go or a browser
  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.field, { backgroundColor: c.card, borderColor: c.accent, boxShadow: c.shadow }]}>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Ask me about your life"
          accessibilityHint="Opens a screen to ask a question about my life"
          onPress={() => router.push('/ask')}
          style={({ pressed }) => [styles.tap, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Icon name="search" size={21} color={c.accent} />
          <T soft style={{ flex: 1 }} lines={1}>
            Ask me about your life
          </T>
        </Pressable>
        {canListen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ask out loud"
            onPress={() => router.push({ pathname: '/ask', params: { listen: '1' } })}
            hitSlop={8}
            style={({ pressed }) => [styles.mic, { backgroundColor: c.accent, opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name="mic" size={18} color={c.onAccent} />
          </Pressable>
        ) : null}
      </View>
      {questions.length ? (
        <View style={styles.chips}>
          {questions.map((q) => (
            <Chip key={q} title={q} onPress={() => router.push({ pathname: '/ask', params: { q } })} />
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
    borderWidth: 2,
    borderRadius: 20,
    borderCurve: 'continuous',
    paddingRight: 12,
    minHeight: 64,
  },
  tap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 18, paddingRight: 8, paddingVertical: 18 },
  mic: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
