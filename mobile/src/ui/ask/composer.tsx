// The field at the bottom of Ask, above the keyboard: what I type, the microphone where the phone can turn speech into
// text on the phone, and the send button. As me, it also opens Draft a reply: who wrote the message, and a bigger field
// to paste it into.

import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, Button, Icon, Label, T } from '../kit';
import { useColors } from '../theme';

export type Drafting = {
  /** the Draft a reply panel is open */
  on: boolean;
  toggle: () => void;
  /** the people I answered most, and the one I chose */
  people: string[];
  person: string | null;
  choose: (person: string | null) => void;
  /** the words on the button: "Write my reply" or "Show what I answered" */
  button: string;
};

export function Composer({
  value,
  change,
  send,
  placeholder,
  label,
  mic,
  drafting,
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
  /** As me only */
  drafting?: Drafting;
  bottom: number;
  autoFocus?: boolean;
}) {
  const c = useColors();
  const draft = drafting?.on ?? false;
  const ready = !!value.trim();
  return (
    <View style={[styles.bar, { backgroundColor: c.bg, borderTopColor: c.line, paddingBottom: bottom }]}>
      {drafting && draft ? (
        <View style={{ gap: 10 }}>
          <View style={styles.head}>
            <Icon name="message" size={17} color={c.accent} />
            <T kind="subheading" style={{ flex: 1 }}>
              Draft a reply
            </T>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close Draft a reply"
              onPress={drafting.toggle}
              hitSlop={10}
              style={[styles.round, { backgroundColor: c.field }]}
            >
              <Icon name="close" size={14} color={c.soft} />
            </Pressable>
          </View>
          <Label>Who wrote it</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people} keyboardShouldPersistTaps="handled">
            {drafting.people.slice(0, 5).map((name) => {
              const on = drafting.person === name;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => drafting.choose(on ? null : name)}
                  style={[styles.person, { backgroundColor: on ? c.accent : c.field }]}
                >
                  <Avatar name={name} size={26} />
                  <T kind="small" style={{ color: on ? c.onAccent : c.ink, fontWeight: on ? '700' : '500' }}>
                    {name}
                  </T>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : drafting ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Someone sent me a message: paste it, and get my reply"
          onPress={drafting.toggle}
          hitSlop={6}
          style={[styles.open, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}
        >
          <Icon name="message" size={15} color={c.accent} />
          <T kind="small" style={{ color: c.accent, fontWeight: '700' }}>
            Draft a reply to a message
          </T>
        </Pressable>
      ) : null}

      <View style={styles.row}>
        <View style={[styles.field, draft && styles.tall, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <TextInput
            style={[styles.input, draft && styles.tallInput, { color: c.ink }]}
            value={value}
            onChangeText={change}
            placeholder={placeholder}
            placeholderTextColor={c.soft}
            multiline={draft}
            returnKeyType={draft ? 'default' : 'send'}
            submitBehavior={draft ? 'newline' : 'submit'}
            onSubmitEditing={draft ? undefined : send}
            autoFocus={autoFocus}
            accessibilityLabel={label}
          />
          {mic && !draft ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mic.listening ? 'Stop listening' : 'Speak'}
              onPress={mic.press}
              hitSlop={8}
              style={[styles.round, styles.mic, { backgroundColor: mic.listening ? c.accent : 'transparent' }]}
            >
              <Icon name={mic.listening ? 'stop' : 'mic'} size={18} color={mic.listening ? c.onAccent : c.accent} />
            </Pressable>
          ) : null}
        </View>
        {draft ? null : (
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
        )}
      </View>
      {drafting && draft ? <Button title={drafting.button} disabled={!ready} onPress={send} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: 16, paddingTop: 10, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  people: { gap: 8, paddingRight: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingLeft: 5, paddingRight: 14, paddingVertical: 5 },
  open: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, paddingLeft: 16, paddingRight: 6, minHeight: 48 },
  tall: { borderRadius: 16, alignItems: 'flex-start' },
  input: { flex: 1, fontSize: 17, paddingVertical: 12, maxHeight: 120 },
  tallInput: { minHeight: 88, maxHeight: 160, textAlignVertical: 'top' },
  round: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  mic: { width: 36, height: 36, borderRadius: 18 },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
