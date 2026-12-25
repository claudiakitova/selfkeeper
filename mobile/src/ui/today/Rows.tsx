// The short group under the memory: someone to write to (the page with our last words, where I write mine), and one question
// for me, which opens its own page.

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { Href } from 'expo-router';

import type { OneThing } from '../../core/onething.ts';
import { QUESTION_LABEL } from '../../core/today.ts';
import { goTo } from '../go';
import { Avatar, Group, Icon, T } from '../kit';
import { hue, useColors } from '../theme';

export function Rows({ person, question }: { person: OneThing | null; question: string | null }) {
  if (!person && !question) return null;
  return (
    <Group>
      {person ? (
        <Row
          title={person.title}
          detail={person.detail.replace(/\.$/, '')}
          hint="Opens our last words, and a place for mine"
          onPress={() => goTo({ pathname: '/silence', params: person.params })}
          last={!question}
        >
          <Avatar name={person.params?.name ?? ''} size={40} />
        </Row>
      ) : null}
      {question ? (
        <Row title={question} detail={QUESTION_LABEL} hint="Opens the question, to answer it" onPress={() => goTo('/question' as Href)} last>
          <View accessible={false} style={styles.ask}>
            <T style={styles.mark} most={1}>
              ?
            </T>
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
