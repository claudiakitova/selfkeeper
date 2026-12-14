// The parts of a person's page that hold my own words: who they are to me (said right there, with suggestions only from
// my own notes), the few lines before I call, the warmest things they wrote me, and the quiet marks low on the page (one
// of my people, keep out of Today, has died), each undone in the same place.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Entry } from '../../core/ask.ts';
import { when } from '../../core/dates.ts';
import type { Person } from '../../core/life.ts';
import { mineKey } from '../../core/mine.ts';
import { firstName } from '../../core/person.ts';
import { goneWhen, isClose, isGone, isQuiet, sourceWords, whoIs, whoSuggestions, whoWords, type BeforeCall, type Warm } from '../../core/people.ts';
import { Button, Card, Group, Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { type, useColors } from '../theme';

/** A field that takes my words right where I am, with Keep and Cancel under it. No popup, no other screen. */
function WordsField({
  label,
  start,
  placeholder,
  keepTitle = 'Keep',
  onKeep,
  onCancel,
}: {
  label: string;
  start: string;
  placeholder: string;
  keepTitle?: string;
  onKeep: (words: string) => void;
  onCancel: () => void;
}) {
  const c = useColors();
  const [typed, setTyped] = useState(start);
  return (
    <View style={{ gap: 8 }}>
      <TextInput
        autoFocus
        value={typed}
        onChangeText={setTyped}
        placeholder={placeholder}
        placeholderTextColor={c.soft}
        accessibilityLabel={label}
        returnKeyType="done"
        onSubmitEditing={() => onKeep(typed)}
        style={[type.body, styles.field, { color: c.ink, backgroundColor: c.field }]}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <View style={{ minWidth: 120 }}>
          <Button title={keepTitle} kind="plain" onPress={() => onKeep(typed)} />
        </View>
        <Button title="Cancel" kind="quiet" onPress={onCancel} />
      </View>
    </View>
  );
}

/**
 * Who this person is to me, right under the name, in my words: "my grandfather". When I haven't said, a quiet "Who is
 * Anna to me?" ("Who was Grandpa to me?" once I said he has died) opens a field right there. Under the field, my own notes and posts that name them are offered with
 * their source; one tap keeps one, and nothing is ever filled in by itself. `named` is those lines, or null while they
 * are still being found.
 */
export function WhoLine({ person, named }: { person: Person; named: Entry[] | null }) {
  const { mine, setMine } = useLife();
  const c = useColors();
  const [open, setOpen] = useState(false);
  const who = whoIs(mine, person.name);
  const first = firstName(person);
  const wording = whoWords(first, isGone(mine, person.name));
  const key = mineKey.personIs(person.name);
  const keep = (words: string | null) => {
    setMine(key, words);
    setOpen(false);
  };

  if (open) {
    const offers = named ? whoSuggestions(named, person) : [];
    return (
      <View style={{ gap: 10 }}>
        <T kind="small" soft>
          {wording.ask}
        </T>
        <WordsField label={wording.field} start={who ?? ''} placeholder="my grandfather, my friend from school" onKeep={keep} onCancel={() => setOpen(false)} />
        {offers.length ? (
          <View style={{ gap: 6 }}>
            <T kind="tiny" soft>
              Or keep words from my own notes:
            </T>
            {offers.map((offer) => {
              const source = sourceWords(offer.kind, offer.day);
              return (
                <Pressable
                  key={`${offer.day}${offer.words}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Keep: ${offer.words}. ${source}`}
                  onPress={() => keep(offer.words)}
                  style={({ pressed }) => [styles.offer, { borderColor: c.line, backgroundColor: pressed ? c.field : c.card }]}
                >
                  <T kind="tiny" soft>
                    {source}
                  </T>
                  <T kind="small">{offer.words}</T>
                  <T kind="tiny" style={{ color: c.accent, fontWeight: '600' }}>
                    Keep this
                  </T>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  }

  if (who) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${who}. ${wording.change}`}
        onPress={() => setOpen(true)}
        style={{ minHeight: 44, justifyContent: 'center' }}
      >
        <Text style={[type.body, { color: c.ink }]}>
          {who}
          <Text style={[type.small, { color: c.accent }]}>{'   Change'}</Text>
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${wording.ask} Say it in my own words`}
      onPress={() => setOpen(true)}
      style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
    >
      <T kind="small" style={{ color: c.accent }}>
        {wording.ask}
      </T>
    </Pressable>
  );
}

/** The card at the top of a living person's page: a few sentences, only what my life has. */
export function BeforeCallCard({ card, birthday }: { card: BeforeCall; birthday: string | null }) {
  const c = useColors();
  return (
    <Card style={{ gap: 6 }}>
      <View accessible accessibilityLabel={[card.last, card.theirs, card.mine]
          .filter((part): part is string => !!part)
          .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`))
          .join(' ')} style={{ gap: 3 }}>
        <T kind="small" style={{ fontWeight: '600' }}>
          {card.last}
        </T>
        {card.theirs ? (
          <Text selectable style={[type.small, { color: c.soft }]}>
            {card.theirs}
          </Text>
        ) : null}
        {card.mine ? (
          <Text selectable style={[type.body, { color: c.ink }]}>
            {card.mine}
          </Text>
        ) : null}
      </View>
      {birthday ? <T kind="small">{birthday}</T> : null}
      {card.met ? <T kind="small">{card.met}</T> : null}
    </Card>
  );
}

/** The warmest things they wrote me, each with its date: their words large, the date small over them. */
export function TheirWords({ words }: { words: Warm[] }) {
  const c = useColors();
  return (
    <Group>
      {words.map((warm, i) => (
        <View
          key={`${warm.day}${i}`}
          accessible
          accessibilityLabel={`${when(warm.day)}. ${warm.said}`}
          style={[styles.warm, { borderBottomWidth: i === words.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
        >
          <T kind="small" style={{ fontWeight: '600' }}>
            {when(warm.day)}
          </T>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {warm.said}
          </Text>
        </View>
      ))}
    </Group>
  );
}

/** A row I can tick on and off, said as a checkbox: a box with a check mark when on, never told by color alone. */
function Tick({ title, on, label, onPress }: { title: string; on: boolean; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.tick, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <View style={[styles.box, { borderColor: on ? c.accent : c.soft, backgroundColor: on ? c.accent : 'transparent' }]}>
        {on ? <Icon name="check" size={14} color={c.onAccent} /> : null}
      </View>
      <T style={{ flex: 1 }}>{title}</T>
    </Pressable>
  );
}

/**
 * The quiet marks, low on the page and each undone in the same place: one of my people; keep them out of Today; and,
 * apart and calm, "Grandpa has died", which never flips on a single tap: it opens a field for when, if I want to say,
 * and Keep. Once said, the same place lets me change when, or take it back if I marked it by mistake.
 */
export function Marks({ person }: { person: Person }) {
  const { mine, setMine } = useLife();
  const [saying, setSaying] = useState(false);
  const first = firstName(person);
  const close = isClose(mine, person.name);
  const quiet = isQuiet(mine, person.name);
  const gone = isGone(mine, person.name);
  const goneKey = mineKey.personGone(person.name);

  return (
    <View style={{ gap: 14 }}>
      <Group>
        <Tick
          title="One of my people"
          on={close}
          label={whoWords(first, gone).close}
          onPress={() => setMine(mineKey.personClose(person.name), close ? null : 'yes')}
        />
        {gone ? null : (
          <Tick
            title={`Keep ${first} out of Today`}
            on={quiet}
            label={`Keep ${first} out of Today`}
            onPress={() => setMine(mineKey.personQuiet(person.name), quiet ? null : 'yes')}
          />
        )}
      </Group>

      {saying ? (
        <View style={{ gap: 8 }}>
          <T kind="small">{`When ${first} died, in my words, if I want to say.`}</T>
          <WordsField
            label={`When ${first} died, if I want to say`}
            start={goneWhen(mine, person.name) ?? ''}
            placeholder="March 2026"
            onKeep={(words) => {
              setMine(goneKey, words.trim() || 'yes');
              setSaying(false);
            }}
            onCancel={() => setSaying(false)}
          />
        </View>
      ) : gone ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
          <Button title="Change when" kind="quiet" onPress={() => setSaying(true)} />
          <Button title="I marked this by mistake" kind="quiet" onPress={() => setMine(goneKey, null)} />
        </View>
      ) : person.group ? null : (
        <Button title={`Say that ${first} has died`} kind="quiet" onPress={() => setSaying(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  offer: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 2, minHeight: 44 },
  warm: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
