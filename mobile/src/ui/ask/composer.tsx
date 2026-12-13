// The field at the bottom of Ask and of My twin, above the keyboard: what I type, the microphone where the phone can
// turn speech into text on the phone, and the send button. My twin puts who wrote the message above it (Who).

import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, Icon, Label, T } from '../kit';
import { useColors } from '../theme';

export function Composer({
  value,
  change,
  send,
  placeholder,
  label,
  mic,
  multiline = false,
  above,
  bottom,
  autoFocus,
}: {
  value: string;
  change: (text: string) => void;
  send: () => void;
  placeholder: string;
  label: string;
  /** the microphone, where there is one: listening now or not, and what a tap does */
  mic?: { listening: boolean; press: () => void } | null;
  /** a pasted message can have several lines: the return key starts a new one, and only the button sends */
  multiline?: boolean;
  above?: ReactNode;
  bottom: number;
  autoFocus?: boolean;
}) {
  const c = useColors();
  const ready = !!value.trim();
  return (
    <View style={[styles.bar, { backgroundColor: c.bg, borderTopColor: c.line, paddingBottom: bottom }]}>
      {above}
      <View style={styles.row}>
        <View style={[styles.field, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <TextInput
            style={[styles.input, { color: c.ink }]}
            value={value}
            onChangeText={change}
            placeholder={placeholder}
            placeholderTextColor={c.soft}
            multiline={multiline}
            returnKeyType={multiline ? 'default' : 'send'}
            submitBehavior={multiline ? 'newline' : 'submit'}
            onSubmitEditing={multiline ? undefined : send}
            autoFocus={autoFocus}
            accessibilityLabel={label}
          />
          {mic ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mic.listening ? 'Stop listening' : 'Speak'}
              onPress={mic.press}
              hitSlop={8}
              style={[styles.mic, { backgroundColor: mic.listening ? c.accent : 'transparent' }]}
            >
              <Icon name={mic.listening ? 'stop' : 'mic'} size={18} color={mic.listening ? c.onAccent : c.accent} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !ready }}
          disabled={!ready}
          onPress={send}
          hitSlop={6}
          style={({ pressed }) => [styles.send, { backgroundColor: ready ? c.accent : c.field, opacity: pressed ? 0.75 : 1 }]}
        >
          <Icon name="send" size={20} color={ready ? c.onAccent : c.faint} />
        </Pressable>
      </View>
    </View>
  );
}

/** Who wrote the message: anyone, or one of the people I answered most. My twin then leans on my replies to them. */
export function Who({ people, person, choose }: { people: string[]; person: string | null; choose: (person: string | null) => void }) {
  const c = useColors();
  if (!people.length) return null;
  const pill = (name: string | null) => {
    const on = person === name;
    return (
      <Pressable
        key={name ?? ''}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        onPress={() => choose(name)}
        style={[styles.person, name ? null : styles.anyone, { backgroundColor: on ? c.accent : c.field }]}
      >
        {name ? <Avatar name={name} size={26} /> : null}
        <T kind="small" style={{ color: on ? c.onAccent : c.ink, fontWeight: on ? '700' : '500' }}>
          {name ?? 'Anyone'}
        </T>
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 8 }}>
      <Label>Who wrote it</Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people} keyboardShouldPersistTaps="handled">
        {pill(null)}
        {people.slice(0, 6).map(pill)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 10, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  people: { gap: 8, paddingRight: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingLeft: 5, paddingRight: 14, paddingVertical: 5 },
  anyone: { paddingLeft: 14, minHeight: 36 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, paddingLeft: 16, paddingRight: 6, minHeight: 48 },
  input: { flex: 1, fontSize: 17, paddingVertical: 12, maxHeight: 140 },
  mic: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
