// The pieces Me, People and "Add to my digital self" share: my face and name, the three numbers, a progress bar,
// a person's row and a field to find someone by name.

import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { count, thousands, when } from '../../core/dates.ts';
import type { Person } from '../../core/life.ts';
import { chatName, initials, type Figure } from '../../core/me.ts';
import { Avatar, Group, Icon, IconTile, T, type IconName } from '../kit';
import { hue, space, type, useColors, type Hue } from '../theme';

/** My initials in a circle (a person's shape when there's no name), my name, and since when. */
export function Face({ name, sub }: { name: string | null; sub: string }) {
  const size = 72;
  return (
    <View style={styles.face} accessible accessibilityLabel={`${name ?? 'Me'}. ${sub}`}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: hue.people }]}>
        {name && initials(name) ? (
          <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 27 }}>{initials(name)}</Text>
        ) : (
          <Icon name="person" size={34} color="#FFFFFF" />
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="display" lines={2}>
          {name ?? 'Me'}
        </T>
        <T kind="small" soft>
          {sub}
        </T>
      </View>
    </View>
  );
}

/** Up to three numbers side by side, on white tiles; the whole row opens My life so far. */
export function Figures({ items, onPress }: { items: Figure[]; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${items.map((x) => `${x.n} ${x.what}`).join(', ')}. My life so far`}
      onPress={onPress}
      style={({ pressed }) => [styles.figures, { opacity: pressed ? 0.8 : 1 }]}
    >
      {items.map((x) => (
        <View key={x.what} style={[styles.figure, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <Text style={[type.number, { color: c.ink }]} numberOfLines={1} adjustsFontSizeToFit>
            {x.n}
          </Text>
          <T kind="tiny" soft lines={1}>
            {x.what}
          </T>
        </View>
      ))}
    </Pressable>
  );
}

/** How much is in: a terracotta bar on a pale one. */
export function Bar({ done, total, track }: { done: number; total: number; track?: string }) {
  const c = useColors();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: track ?? c.field, overflow: 'hidden' }}>
      <View style={{ width: `${total ? Math.max(3, (done / total) * 100) : 0}%`, height: '100%', borderRadius: 4, backgroundColor: c.accent }} />
    </View>
  );
}

/** Someone I wrote to: their initials, name, how much we wrote, from the first message to the last, and our busiest
 * year. A tap opens their page. */
export function PersonRow({ person, most, last }: { person: Person; most: number; last?: boolean }) {
  const c = useColors();
  const name = chatName(person);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${count(person.messages, 'message')}${person.busiest ? `, most in ${person.busiest}` : ''}`}
      accessibilityHint="Opens a page about them"
      onPress={() => router.push({ pathname: '/person/[name]', params: { name: person.name } })}
      style={({ pressed }) => [styles.person, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <Avatar name={name} size={40} />
      <View style={[styles.personBody, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <T kind="subheading" style={{ flex: 1 }} lines={1}>
            {name}
          </T>
          <T kind="tiny" soft>
            {thousands(person.messages)}
          </T>
        </View>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: c.field, overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(4, (person.messages / Math.max(1, most)) * 100)}%`, height: '100%', backgroundColor: c.accent, opacity: 0.75 }} />
        </View>
        <T kind="tiny" soft lines={2}>
          {person.first === person.last ? when(person.first) : `${when(person.first)} – ${when(person.last)}`}
          {person.busiest ? ` · most in ${person.busiest}` : ''}
        </T>
      </View>
    </Pressable>
  );
}

/**
 * One row that opens in place, closed at first, like a service's card on "Add to my digital self": the counts and the
 * workings behind a screen's plain words wait here until asked for.
 */
export function Fold({
  title,
  detail,
  icon,
  tint,
  children,
}: {
  title: string;
  detail?: string;
  icon: IconName;
  tint: Hue;
  children: ReactNode;
}) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: space.gap }}>
      <Group>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [styles.fold, { backgroundColor: pressed ? c.field : 'transparent' }]}
        >
          <IconTile name={icon} tint={tint} />
          <View style={{ flex: 1, gap: 1 }}>
            <T>{title}</T>
            {detail ? (
              <T kind="tiny" soft>
                {detail}
              </T>
            ) : null}
          </View>
          <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
            <Icon name="chevron" size={13} color={c.faint} />
          </View>
        </Pressable>
      </Group>
      {open ? children : null}
    </View>
  );
}

/** A field to find someone by name, with a magnifying glass and a way to clear it. */
export function FindField({ value, onChange, placeholder }: { value: string; onChange: (text: string) => void; placeholder: string }) {
  const c = useColors();
  return (
    <View style={[styles.find, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
      <Icon name="search" size={17} color={c.accent} />
      <TextInput
        style={[type.body, { flex: 1, color: c.ink, paddingVertical: 12 }]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.soft}
        autoCorrect={false}
        autoCapitalize="words"
        returnKeyType="search"
        accessibilityLabel={placeholder}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear" hitSlop={10} onPress={() => onChange('')}>
          <Icon name="close" size={15} color={c.soft} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 4 },
  circle: { alignItems: 'center', justifyContent: 'center' },
  figures: { flexDirection: 'row', gap: 8 },
  figure: { flex: 1, borderWidth: 1, borderRadius: 16, borderCurve: 'continuous', paddingVertical: 12, paddingHorizontal: 12, gap: 1 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16 },
  personBody: { flex: 1, gap: 4, paddingVertical: 12, paddingRight: 16 },
  fold: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  find: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14 },
});
