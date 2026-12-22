// The parts of a person's page that hold my own words: who they are to me (said right there, with suggestions only from
// my own notes), the few lines before I call, the warmest things they wrote me, and the quiet marks low on the page (one
// of my people, keep out of Today, has died), each undone in the same place.

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Entry } from '../../core/ask.ts';
import { when } from '../../core/dates.ts';
import type { Person } from '../../core/life.ts';
import { mineKey } from '../../core/mine.ts';
import { firstName } from '../../core/person.ts';
import { GONE_TYPING, WHO_TYPING, diedWords, goneWhen, isClose, isGone, isQuiet, sourceWords, whoIs, whoSuggestions, whoWords, type BeforeCall, type Warm } from '../../core/people.ts';
import { keepOutLine } from '../../core/today.ts';
import { Button, Card, Group, Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { useTyping } from '../me/typing';
import { type, useColors } from '../theme';

/**
 * What I type into one of a person's fields, never lost if I leave before Keep: kept with ui/me/typing.ts (the same care
 * as About and a note), and when I come back the field opens again with my words and says so. `store` is one store per
 * field ("who is", "when they died"), so two fields on one page never write over each other's typing; `key` is the key
 * my words are kept under in mine.ts, so two people sharing a first name, or a name with a colon, never share typing.
 */
function useFieldTyping(store: string, key: string, saved: string) {
  const { source } = useLife();
  const typing = useTyping(store, key, saved, source === 'sample');
  const [open, setOpen] = useState(false);
  const [returned, setReturned] = useState(false);
  const settled = useRef(false); // once I kept or cancelled here, an old copy read late never reopens the field
  const { cameBack, setWords, done } = typing;
  useEffect(() => {
    if (!cameBack || settled.current) return;
    setReturned(true);
    setOpen(true);
  }, [cameBack]);
  return {
    open,
    words: typing.words,
    setWords,
    returned,
    /** opens the field with what is kept now, unless my typing came back */
    start: () => {
      if (!returned) setWords(saved);
      setOpen(true);
    },
    /** after Keep (with the words kept) or Cancel (with what was kept before): the typing is forgotten */
    finish: (words: string) => {
      settled.current = true;
      setWords(words);
      done();
      setReturned(false);
      setOpen(false);
    },
    /** drop what came back and start again from what is kept */
    clear: () => {
      setWords(saved);
      setReturned(false);
    },
  };
}

/** A field that takes my words right where I am, with Keep and Cancel under it. No popup, no other screen. When my
 * typing came back from last time, a line says so, with Clear. */
function WordsField({
  label,
  value,
  onChange,
  returned,
  onClear,
  placeholder,
  onKeep,
  onCancel,
}: {
  label: string;
  value: string;
  onChange: (words: string) => void;
  returned: boolean;
  onClear: () => void;
  placeholder: string;
  onKeep: (words: string) => void;
  onCancel: () => void;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      {returned ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12 }}>
          <T kind="small" style={{ flex: 1, minWidth: 160 }}>
            I kept what I wrote last time, before I left this page.
          </T>
          <Button title="Clear" kind="quiet" onPress={onClear} />
        </View>
      ) : null}
      <TextInput
        autoFocus
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.soft}
        accessibilityLabel={label}
        returnKeyType="done"
        onSubmitEditing={() => onKeep(value)}
        style={[type.body, styles.field, { color: c.ink, backgroundColor: c.field }]}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <View style={{ minWidth: 120 }}>
          <Button title="Keep" kind="plain" onPress={() => onKeep(value)} />
        </View>
        <Button title="Cancel" kind="quiet" onPress={onCancel} />
      </View>
    </View>
  );
}

/**
 * Who this person is to me, right under the name, in my words: "my grandfather". When I haven't said, a quiet "Who is
 * Anna to me?" ("Who was Grandpa to me?" once I said he has died) opens a field right there. Under the field, my own
 * notes and posts that name them are offered with their source; one tap keeps one, and nothing is ever filled in by
 * itself. `named` is those lines, or null while they are still being found.
 */
export function WhoLine({ person, named }: { person: Person; named: Entry[] | null }) {
  const { mine, setMine } = useLife();
  const c = useColors();
  const who = whoIs(mine, person.name);
  const first = firstName(person);
  const wording = whoWords(first, isGone(mine, person.name));
  const key = mineKey.personIs(person.name);
  const field = useFieldTyping(WHO_TYPING, key, who ?? '');
  const open = field.open;
  const keep = (words: string) => {
    setMine(key, words);
    field.finish(words.trim());
  };

  if (open) {
    const offers = named ? whoSuggestions(named, person) : [];
    return (
      <View style={{ gap: 10 }}>
        <T kind="small" soft>
          {wording.ask}
        </T>
        <WordsField
          label={wording.field}
          value={field.words}
          onChange={field.setWords}
          returned={field.returned}
          onClear={field.clear}
          placeholder="my grandfather, my friend from school"
          onKeep={keep}
          onCancel={() => field.finish(who ?? '')}
        />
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
        onPress={field.start}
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
      onPress={field.start}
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
function Tick({ title, on, label, onPress, detail }: { title: string; on: boolean; label: string; onPress: () => void; detail?: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      accessibilityHint={detail}
      onPress={onPress}
      style={({ pressed }) => [styles.tick, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <View style={[styles.box, { borderColor: on ? c.accent : c.soft, backgroundColor: on ? c.accent : 'transparent' }]}>
        {on ? <Icon name="check" size={14} color={c.onAccent} /> : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T>{title}</T>
        {detail ? (
          <T kind="small" soft>
            {detail}
          </T>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * The quiet marks, low on the page and each undone in the same place: one of my people; keep them out of Today; and,
 * apart and calm, "Say that Grandpa has died" (worded as something I do, so the row is never taken for news), which never
 * flips on a single tap: it opens a field for when, if I want to say, and Keep. Once said, the same place lets me change when, or take it back if I marked it by mistake.
 */
export function Marks({ person }: { person: Person }) {
  const { mine, setMine } = useLife();
  const first = firstName(person);
  const close = isClose(mine, person.name);
  const quiet = isQuiet(mine, person.name);
  const gone = isGone(mine, person.name);
  const goneKey = mineKey.personGone(person.name);
  const diedWhen = goneWhen(mine, person.name);
  const field = useFieldTyping(GONE_TYPING, goneKey, diedWhen ?? '');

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
            detail={keepOutLine(first)}
            onPress={() => setMine(mineKey.personQuiet(person.name), quiet ? null : 'yes')}
          />
        )}
      </Group>

      {field.open ? (
        <View style={{ gap: 8 }}>
          <T kind="small">{diedWords(first).ask}</T>
          <WordsField
            label={diedWords(first).field}
            value={field.words}
            onChange={field.setWords}
            returned={field.returned}
            onClear={field.clear}
            placeholder="March 2026"
            onKeep={(words) => {
              setMine(goneKey, words.trim() || 'yes');
              field.finish(words.trim());
            }}
            onCancel={() => field.finish(diedWhen ?? '')}
          />
        </View>
      ) : gone ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 }}>
          <Button title="Change when" kind="quiet" onPress={field.start} />
          <Button title="I marked this by mistake" kind="quiet" onPress={() => setMine(goneKey, null)} />
        </View>
      ) : person.group ? null : (
        <Button title={diedWords(first).say} kind="quiet" onPress={field.start} />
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
