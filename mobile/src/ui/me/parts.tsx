// The pieces Me, People, What made me well and What's kept share: my face and name, a progress bar, a person's row,
// a row that opens in place, a heading a screen reader knows is one, a chip to tap or choose, and a field to find
// someone by name.

import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import type { Person } from '../../core/life.ts';
import { chatName, initials, personRowLine } from '../../core/me.ts';
import { isGone, whoIs } from '../../core/people.ts';
import { goTo } from '../go';
import { Avatar, Group, Icon, IconTile, Label, T, whole, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { hue, space, type, useColors, type Hue } from '../theme';

/** Text this much larger than usual, or more, is large text: rows put their parts under each other instead of side by
 * side, so words keep their width and never split in the middle. */
const LARGE = 1.5;

/** Whether the phone is set to large text. */
export function useLargeText(): boolean {
  return useWindowDimensions().fontScale >= LARGE;
}

/** My initials in a circle (a person's shape when there's no name), my name, and since when. With large text the name
 * goes under the circle, with the whole width for it. */
export function Face({ name, sub }: { name: string | null; sub: string }) {
  const size = 72;
  const large = useLargeText();
  return (
    <View
      style={[styles.face, large && { flexDirection: 'column', alignItems: 'flex-start' }]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${name ?? 'Me'}. ${sub}`}
    >
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: hue.people }]}>
        {name && initials(name) ? (
          <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 27 }}>
            {whole(initials(name))}
          </Text>
        ) : (
          <Icon name="person" size={34} color="#FFFFFF" />
        )}
      </View>
      <View style={{ flex: large ? 0 : 1, gap: 2 }}>
        {/* the whole name, on more lines when the text is large: never cut to "Irene No..." */}
        <T kind="display">{name ?? 'Me'}</T>
        <T kind="small" soft>
          {sub}
        </T>
      </View>
    </View>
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

/** Someone I wrote to: their initials, name, and one soft line: who they are to me in my words, else when we last
 * wrote (nothing of the kind for someone who has died). A tap opens their page, which has the rest. The name is never
 * cut: it wraps on spaces, and when the text is large (`stacked`) the initials make way so the name has the whole row. */
export function PersonRow({ person, last, stacked }: { person: Person; last?: boolean; stacked?: boolean }) {
  const c = useColors();
  const { mine } = useLife();
  const name = chatName(person);
  const line = personRowLine(person, whoIs(mine, person.name), isGone(mine, person.name));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={line ? `${name}, ${line}` : name}
      accessibilityHint="Opens a page about them"
      onPress={() => goTo({ pathname: '/person/[name]', params: { name: person.name } })}
      style={({ pressed }) => [styles.person, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      {stacked ? null : <Avatar name={name} size={40} />}
      <View style={[styles.personBody, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="subheading">{name}</T>
          {line ? (
            <T kind="tiny" soft>
              {line}
            </T>
          ) : null}
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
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
  const large = useLargeText();
  return (
    <View style={{ gap: space.gap }}>
      <Group>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [styles.fold, { backgroundColor: pressed ? c.field : 'transparent' }]}
        >
          {large ? null : <IconTile name={icon} tint={tint} />}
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

/** A small heading over a part of a screen ("WHO I AM"), marked as a heading so a screen reader can jump between them. */
export function Section({ children }: { children: string }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={children}>
      <Label>{children}</Label>
    </View>
  );
}

/**
 * A chip to tap, at least 44 points tall. With `on` it is one of a few choices: the chosen one is filled, bold and has a
 * check mark (not told by color alone), and a screen reader hears it as a chosen radio button. `label` is what a screen
 * reader says instead of the title ("Mar 2023, one of my best months").
 */
export function Choice({ title, label, on, onPress }: { title: string; label?: string; on?: boolean; onPress: () => void }) {
  const c = useColors();
  const choice = on !== undefined;
  return (
    <Pressable
      accessibilityRole={choice ? 'radio' : 'button'}
      accessibilityState={choice ? { checked: on, selected: on } : undefined}
      accessibilityLabel={label ?? title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { backgroundColor: on ? c.accent : c.field, borderColor: on ? c.accent : c.line, opacity: pressed ? 0.75 : 1 },
      ]}
    >
      {on ? <Icon name="check" size={14} color={c.onAccent} /> : null}
      <Text style={[type.small, { color: on ? c.onAccent : c.ink, fontWeight: on ? '700' : '500', flexShrink: 1 }]}>{whole(title)}</Text>
    </Pressable>
  );
}

/** Chips side by side that wrap to the next line when the text is large, with room between them. `pick` when only one
 * of them can be chosen. */
export function Choices({ children, pick }: { children: ReactNode; pick?: boolean }) {
  return (
    <View accessibilityRole={pick ? 'radiogroup' : undefined} style={styles.choices}>
      {children}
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
        // a whole fingertip, not only the small cross
        <Pressable accessibilityRole="button" accessibilityLabel="Clear" onPress={() => onChange('')} style={styles.clear}>
          <Icon name="close" size={15} color={c.soft} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 4 },
  circle: { alignItems: 'center', justifyContent: 'center' },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16 },
  personBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 16 },
  fold: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  clear: { width: 44, height: 44, marginRight: -14, alignItems: 'center', justifyContent: 'center' },
  find: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14 },
});
