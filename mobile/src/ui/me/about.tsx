// About me on Me: a few short lines under my name that say who I am, each on its own line. A drafted line shows where
// it came from ("from my homes") and a tap opens it to fix; a line I wrote is mine and shows plainly. With nothing to
// say yet, one sentence and one way to tell it. The lines come from core/about.ts; nothing here reads every line of a
// life (homes by month, last year's talk, a few job lines and the sentences How I think already kept).

import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { aboutLines, canAdd, draftAbout, firstEmpty, ownWordsShown, readOwnWords, type AboutLine, type Drafts, type OwnWord } from '../../core/about.ts';
import { Button, Card, Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';

/** The sentences of my own How I think kept, each with its day; `shown` leaves out those from a time I keep with care. */
export function useOwnWords(): { all: OwnWord[]; shown: OwnWord[] } {
  const { ownWords, mine } = useLife();
  const all = useMemo(() => readOwnWords(ownWords), [ownWords]);
  const shown = useMemo(() => ownWordsShown(all, mine), [all, mine]);
  return { all, shown };
}

/** The drafts and the lines for the life that's open, worked out once per change. */
export function useAbout(hardDay = false): { drafts: Drafts; lines: AboutLine[] } {
  const { life, files, mine, today } = useLife();
  const { all: ownWords } = useOwnWords();
  const drafts = useMemo(() => draftAbout({ life, work: files.work, ownWords, mine, today, hardDay }), [life, files, ownWords, mine, today, hardDay]);
  const lines = useMemo(() => aboutLines(drafts, mine), [drafts, mine]);
  return { drafts, lines };
}

const openLine = (slot?: string) => router.push(slot ? { pathname: '/about', params: { slot } } : '/about');

/** The lines under my name, or, with none yet, the sentence that says so and the way to tell it. */
export function AboutMe() {
  const c = useColors();
  const { mine } = useLife();
  const { drafts, lines } = useAbout();
  if (!lines.length) {
    const first = firstEmpty(drafts, mine);
    return (
      <Card>
        <T kind="subheading">I don&apos;t know much about me yet</T>
        <T kind="small" soft>
          A few lines in my own words: where I live, my people, what I do, what matters to me.
        </T>
        <Button title="Tell it who I am" kind="quiet" icon="note" onPress={() => openLine(first ?? undefined)} />
      </Card>
    );
  }
  return (
    <View style={{ gap: 2 }} accessibilityLabel="About me">
      {lines.map((line) => (
        <Pressable
          key={line.slot}
          accessibilityRole="button"
          accessibilityLabel={line.mine ? `${line.text} In my words.` : `${line.text} A draft, ${line.source}.`}
          accessibilityHint={line.mine ? 'Opens it to change or remove' : 'Opens it to fix it in my own words'}
          onPress={() => openLine(line.slot)}
          style={({ pressed }) => [styles.line, { backgroundColor: pressed ? c.field : 'transparent' }]}
        >
          <T kind="body">{line.text}</T>
          {line.source ? (
            <T kind="tiny" soft style={{ fontStyle: 'italic' }}>
              {`Draft, ${line.source}`}
            </T>
          ) : null}
        </Pressable>
      ))}
      {canAdd(lines) ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a line about me"
          onPress={() => openLine()}
          hitSlop={6}
          style={({ pressed }) => [styles.add, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Icon name="plus" size={13} color={c.accent} />
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            Add a line about me
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: 44, justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 12 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
});
