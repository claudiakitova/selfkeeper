// The people on the hard-day page: the one it is about, large, and the others as quieter rows, each with Call when I
// typed a number or have one in my contacts. A tap on a name opens that person's page. Someone who has died is there too, with no button to call.

import { Linking, Pressable, StyleSheet, View } from 'react-native';

import type { MyPerson } from '../../core/about.ts';
import { telLink } from '../../core/call.ts';
import type { HardDayPerson } from '../../core/hardday.ts';
import { Avatar, Group, T } from '../kit';
import { useColors } from '../theme';
import { useLargeText } from './parts';

/** Larger than the screen's usual body, and never bold: easy to read when reading is hard. */
export const BIG = { fontSize: 24, lineHeight: 33 };
const WHO = { fontSize: 18, lineHeight: 25 };

/** The one person the page is about: a tap on the name opens their page. */
export function FirstPerson({ person, onOpen }: { person: HardDayPerson; onOpen: () => void }) {
  const large = useLargeText();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={person.is ? `${person.shown}, ${person.is}` : person.shown}
      accessibilityHint="Opens a page about them"
      onPress={onOpen}
      style={({ pressed }) => [styles.first, { opacity: pressed ? 0.6 : 1 }]}
    >
      {large ? null : <Avatar name={person.name} size={56} />}
      <View style={{ flex: 1, gap: 2 }}>
        <T style={[BIG, { fontWeight: '600' }]}>{person.shown}</T>
        {person.is ? (
          <T soft style={WHO}>
            {person.is}
          </T>
        ) : null}
      </View>
    </Pressable>
  );
}

/** The others, a row each, then those I remember. Nothing when there is no one. */
export function OtherPeople({ people, remembered, onOpen }: { people: HardDayPerson[]; remembered: MyPerson[]; onOpen: (name: string) => void }) {
  const rows = [
    ...people.map((person) => ({ person, phone: person.phone, who: person.is })),
    ...remembered.map((person) => ({ person, phone: null, who: person.is ?? 'someone I remember' })),
  ];
  if (!rows.length) return null;
  return (
    <Group>
      {rows.map(({ person, phone, who }, i) => (
        <PersonLine key={person.name} person={person} phone={phone} who={who} last={i === rows.length - 1} onOpen={() => onOpen(person.name)} />
      ))}
    </Group>
  );
}

function PersonLine({ person, phone, who, last, onOpen }: { person: MyPerson; phone: string | null; who: string | null; last: boolean; onOpen: () => void }) {
  const c = useColors();
  const large = useLargeText();
  const link = telLink(phone);
  return (
    <View style={[styles.row, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={who ? `${person.shown}, ${who}` : person.shown}
        accessibilityHint="Opens a page about them"
        onPress={onOpen}
        style={({ pressed }) => [styles.name, { opacity: pressed ? 0.6 : 1 }]}
      >
        {large ? null : <Avatar name={person.name} size={46} />}
        <View style={{ flex: 1, gap: 1 }}>
          <T style={{ fontSize: 22, lineHeight: 28, fontWeight: '600' }}>{person.shown}</T>
          {who ? (
            <T soft style={WHO}>
              {who}
            </T>
          ) : null}
        </View>
      </Pressable>
      {link ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Call ${person.shown}`}
          onPress={() => void Linking.openURL(link).catch(() => undefined)}
          style={({ pressed }) => [styles.call, { backgroundColor: c.field, opacity: pressed ? 0.75 : 1 }]}
        >
          <T style={{ color: c.accent, fontWeight: '600' }}>Call</T>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  first: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, minHeight: 72, marginHorizontal: 16, paddingVertical: 10 },
  name: { flexGrow: 1, flexShrink: 1, flexBasis: 160, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48 },
  call: { minHeight: 48, minWidth: 72, paddingHorizontal: 20, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
