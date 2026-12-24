// The short group under the memory: how many guesses about the month that is over came true, until I've looked; someone to
// write to (their page, where I can draft the first message); and one question for me, which opens its own page.

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Href } from 'expo-router';

import type { BackInTouch } from '../../core/today.ts';
import { QUESTION_LABEL } from '../../core/today.ts';
import { goTo } from '../go';
import { Avatar, Group, Icon, T } from '../kit';
import { hue, useColors } from '../theme';

export function Rows({ over = null, person, question }: { over?: { title: string; detail: string; onPress: () => void } | null; person: BackInTouch | null; question: string | null }) {
  const c = useColors();
  if (!over && !person && !question) return null;
  return (
    <Group>
      {over ? (
        <Row title={over.title} detail={over.detail} hint="Opens my year ahead at that month" onPress={over.onPress} last={!person && !question}>
          <View accessible={false} style={[styles.ask, { backgroundColor: c.accent }]}>
            <Icon name="star" size={18} color={c.onAccent} />
          </View>
        </Row>
      ) : null}
      {person ? (
        <Row
          title={person.title}
          detail={person.detail}
          hint={`Opens my page about ${person.name}`}
          onPress={() => goTo({ pathname: '/person/[name]', params: { name: person.name } })}
          last={!question}
        >
          <Avatar name={person.name} size={40} />
        </Row>
      ) : null}
      {question ? (
        <Row title={question} detail={QUESTION_LABEL} hint="Opens the question, to answer it" onPress={() => goTo('/question' as Href)} last>
          <View accessible={false} style={styles.ask}>
            <T style={styles.mark}>?</T>
          </View>
        </Row>
      ) : null}
    </Group>
  );
}

function Row({ title, detail, hint, onPress, last, children }: { title: string; detail: string; hint: string; onPress: () => void; last: boolean; children: ReactNode }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line, backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      {children}
      {/* beside the picture, or under it when the words are large: never squeezed to a letter a line */}
      <View style={[styles.words, { flexBasis: 190 * Math.max(1, fontScale) }]}>
        <View style={{ flex: 1, gap: 1 }}>
          <T>{title}</T>
          <T kind="tiny" soft>
            {detail}
          </T>
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 8, paddingHorizontal: 16, paddingVertical: 14 },
  ask: { width: 40, height: 40, borderRadius: 11, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: hue.note },
  mark: { color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '700' },
  words: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
});
