// The app's one field for asking, on Me ("Ask myself"): I type right here, and sending opens Ask with the question
// already asked. Under it three questions to tap, other ones every day (core/offer.ts), the last of them about what comes
// next and is already known (core/future.ts), made a moment after the screen shows, so Me opens as fast as without them.

import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { guessingDay } from '../../core/ahead.ts';
import { toCome } from '../../core/asked.ts';
import { localDay } from '../../core/dates.ts';
import { futureQuestion } from '../../core/future.ts';
import type { Life } from '../../core/life.ts';
import type { Mine } from '../../core/mine.ts';
import { todaysQuestions } from '../../core/offer.ts';
import { marksOf } from '../../core/thisday.ts';
import { listenLanguage } from '../../data/speech';
import { goTo } from '../go';
import { Chip, Icon } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';

/** Today's questions for the life on the phone, kept while the app is open: coming back to Me makes nothing again. */
let kept: { life: Life; day: string; mine: Mine; opens: number; questions: string[] } | null = null;

function useQuestions(): string[] {
  const { life, files, ends, notes, mine, homes, source, opens, phone } = useLife();
  const events = source === 'sample' ? undefined : phone.ahead;
  const [questions, setQuestions] = useState<string[]>(() => (kept && kept.life === life ? kept.questions : []));
  useEffect(() => {
    if (!life) return undefined;
    const day = localDay(Date.now());
    const wait = setTimeout(() => {
      // a line typed on Me changes `mine`; the questions stay as they are unless a mark of mine changed
      const same = kept && kept.life === life && kept.day === day && kept.opens === opens && marksOf(kept.mine) === marksOf(mine);
      if (!kept || !same) {
        const next = futureQuestion(toCome({ life, files, mine, today: day, ends, homes, events }, guessingDay(day, source === 'sample', life.people)), opens);
        const all = todaysQuestions({ life, files, notes, mine, today: day });
        kept = { life, day, mine, opens, questions: next ? [...all.slice(0, 2), next] : all };
      }
      setQuestions(kept.questions);
    }, 0);
    return () => clearTimeout(wait);
  }, [life, files, ends, notes, mine, homes, events, source, opens]);
  return questions;
}

export function AskField({ placeholder = 'Ask myself' }: { placeholder?: string }) {
  const questions = useQuestions();
  const c = useColors();
  const [canListen] = useState(() => listenLanguage() !== null); // no microphone in Expo Go or a browser
  const [text, setText] = useState('');
  const ready = !!text.trim();
  const ask = (q: string) => {
    if (!q.trim()) return;
    Keyboard.dismiss();
    setText('');
    goTo({ pathname: '/ask', params: { q: q.trim() } });
  };
  return (
    <View style={{ gap: 10 }}>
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
            onPress={() => goTo({ pathname: '/ask', params: { listen: '1' } })}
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
});
