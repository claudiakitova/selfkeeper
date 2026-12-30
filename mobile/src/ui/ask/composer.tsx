// The field at the bottom of Ask, above the keyboard: what I type, the microphone where the phone can turn speech into
// text on the phone, and the round button that does it (ask, or show how I'd answer). Above it sits one more thing to
// do, Draft my reply to a message (DraftBar): opened, it asks who wrote the message, and the field takes the message
// instead of a question until I close it myself.

import type { ReactNode, Ref } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ReturnKeyTypeOptions, type TextInputInstance } from 'react-native';

import { Avatar, Icon, Label, T } from '../kit';
import { useColors } from '../theme';

export function Composer({
  value,
  change,
  send,
  placeholder,
  label,
  action,
  returnKey = 'send',
  mic,
  speak,
  multiline = false,
  above,
  bottom,
  autoFocus,
  field,
}: {
  value: string;
  change: (text: string) => void;
  send: () => void;
  placeholder: string;
  label: string;
  /** what the round button does, for a screen reader: "Ask", or "Show how I'd answer" (nothing is sent anywhere) */
  action: string;
  returnKey?: ReturnKeyTypeOptions;
  /** the microphone, where there is one: listening now or not, and what a tap does */
  mic?: { listening: boolean; press: () => void } | null;
  /** what it does, in words: while it is off, and while it listens */
  speak: [string, string];
  /** a pasted message can have several lines: the field shows them all; the return key still does it (in a browser,
   * Shift+Enter makes a new line) */
  multiline?: boolean;
  above?: ReactNode;
  bottom: number;
  autoFocus?: boolean;
  /** the field itself, so the screen can keep the focus in it */
  field?: Ref<TextInputInstance>;
}) {
  const c = useColors();
  const ready = !!value.trim();
  return (
    <View style={[styles.bar, { backgroundColor: c.bg, borderTopColor: c.line, paddingBottom: bottom }]}>
      {above}
      <View style={styles.row}>
        <View style={[styles.field, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <TextInput
            ref={field}
            // in a browser the field's own rounded frame shows where I type: no second, square frame inside it
            style={[styles.input, { color: c.ink }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
            value={value}
            onChangeText={change}
            placeholder={placeholder}
            placeholderTextColor={c.soft}
            multiline={multiline}
            returnKeyType={returnKey}
            submitBehavior="submit"
            onSubmitEditing={send}
            // a browser's field with several lines makes Enter a new line: there Enter does it too, as in a one-line field
            onKeyPress={
              Platform.OS === 'web' && multiline
                ? (event) => {
                    const key = event.nativeEvent as unknown as { key: string; shiftKey?: boolean; isComposing?: boolean };
                    if (key.key === 'Enter' && !key.shiftKey && !key.isComposing) {
                      event.preventDefault();
                      send();
                    }
                  }
                : undefined
            }
            autoFocus={autoFocus}
            accessibilityLabel={label}
          />
          {mic ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={speak[mic.listening ? 1 : 0]}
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
          accessibilityLabel={action}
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

/** Draft my reply to a message: a button while it's closed; opened, its name, a way to close it, and who wrote it. */
export function DraftBar({
  on,
  writes,
  first = null,
  toggle,
  people,
  person,
  choose,
}: {
  on: boolean;
  /** the phone's own AI is there to write a new reply; without it, what I answered before is what shows */
  writes: boolean;
  /** I write first, to this person: nobody wrote, so there is nobody to choose (until their answer is pasted) */
  first?: string | null;
  toggle: () => void;
  people: string[];
  person: string | null;
  choose: (person: string | null) => void;
}) {
  const c = useColors();
  const title = first
    ? `If ${first} answers`
    : writes
      ? 'Draft my reply to a message'
      : on
        ? 'How I answered a message like it'
        : 'Help me answer a message';
  if (!on) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityHint={writes ? 'Someone sent me a message: paste it, and get my reply the way I write' : 'Someone sent me a message: paste it, and see how I answered one like it before'}
        onPress={toggle}
        hitSlop={6}
        style={[styles.open, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}
      >
        <Icon name="message" size={15} color={c.accent} />
        <T kind="small" style={{ color: c.accent, fontWeight: '600', flexShrink: 1 }}>
          {title}
        </T>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.head}>
        <Icon name="message" size={17} color={c.accent} />
        <T kind="subheading" style={{ flex: 1 }}>
          {title}
        </T>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          accessibilityHint="The box goes back to questions about my life"
          onPress={toggle}
          hitSlop={10}
          style={[styles.round, { backgroundColor: c.field }]}
        >
          <Icon name="close" size={14} color={c.soft} />
        </Pressable>
      </View>
      {/* said every time, not only on the empty screen: the round button and the return key send nothing anywhere */}
      <T kind="small">
        {first
          ? 'I paste their message below, and see how I answered one like it. Nothing is sent to anyone.'
          : writes
            ? "It's only a draft for me to read. Nothing is sent to anyone."
            : 'My own old answers, to start from. Nothing is sent to anyone.'}
      </T>
      {first ? null : <Who people={people} person={person} choose={choose} />}
    </View>
  );
}

/** Who wrote the message: anyone, or one of the people I answered most. The reply then leans on my replies to them. */
function Who({ people, person, choose }: { people: string[]; person: string | null; choose: (person: string | null) => void }) {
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
        {/* the chosen one has a check mark too, not only its color */}
        {on ? <Icon name="check" size={14} color={c.onAccent} /> : null}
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
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  open: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  people: { gap: 8, paddingRight: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingLeft: 5, paddingRight: 14, paddingVertical: 5 },
  anyone: { paddingLeft: 14, minHeight: 36 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, paddingLeft: 16, paddingRight: 6, minHeight: 48 },
  input: { flex: 1, fontSize: 17, paddingVertical: 12, maxHeight: 140 },
  mic: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
