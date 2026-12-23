// One person under two names, on screen: low on a person's page, "This is the same person as..." to pick the other name
// from People and choose which name stays, and for each other name this one has, "These are two different people";
// on People, one "Same person?" card that asks about one likely pair at a time. The rules are in core/same.ts.

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { joined } from '../../core/dates.ts';
import type { Life, Person } from '../../core/life.ts';
import { chatName, findPeople } from '../../core/me.ts';
import {
  joining,
  joiningAll,
  joins,
  joinWords,
  laterKey,
  notSameKey,
  oneQuestion,
  otherNames,
  pairsOf,
  sameLine,
  sameSuggestions,
  suggestWords,
  takeApart,
} from '../../core/same.ts';
import { Avatar, Button, Card, Group, T } from '../kit';
import { useLife } from '../LifeContext';
import { FindField } from '../me/parts';
import { useColors } from '../theme';

const SHOWN = 8; // names shown while I look for the other one

/** A quiet link in the accent color that says in full what it does, for a screen reader too. */
function Quiet({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.75 : 1 })}
    >
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
        {title}
      </T>
    </Pressable>
  );
}

/** A name to pick, with its messages and years, so two Annas can be told apart. */
function PickRow({ person, last, onPress }: { person: Person; last: boolean; onPress: () => void }) {
  const c = useColors();
  const name = chatName(person);
  const line = sameLine(person);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${line}`}
      accessibilityHint="Asks which name to keep"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 2,
        backgroundColor: pressed ? c.field : 'transparent',
        borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
        borderBottomColor: c.line,
      })}
    >
      <T kind="subheading">{name}</T>
      <T kind="tiny" soft>
        {line}
      </T>
    </Pressable>
  );
}

/**
 * Low on a person's page: the names joined to this one, by me or by the readers, each with "These are two different
 * people" (on a group's page, that is all), and the quiet
 * "This is the same person as..." that opens a field to find the other name, then asks which name to show. The page I
 * started from keeps its name unless I pick the other one; then I'm taken to that page.
 */
export function SamePerson({ life, person }: { life: Life; person: Person }) {
  const { files, mine, setMine, tryAgain } = useLife();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Person | null>(null);
  const here = person.name;
  const joinedHere = useMemo(() => otherNames(mine, files.renamed, here), [mine, files.renamed, here]);
  const taken = useMemo(() => joins(mine), [mine]);
  // likely ones first, before I type: the pairs People would ask about that have this name
  const likely = useMemo(() => {
    if (!open) return [];
    const byName = new Map(life.people.map((p) => [p.name, p] as const));
    return pairsOf(life)
      .filter((pair) => pair.keep === here || pair.join === here)
      .map((pair) => byName.get(pair.keep === here ? pair.join : pair.keep))
      .filter((p): p is Person => !!p && !taken.has(p.name));
  }, [open, life, here, taken]);
  const found = useMemo(() => {
    if (!open || !query.trim()) return [];
    return findPeople(life.people, query, 'most').people.filter((p) => p.name !== here && !taken.has(p.name));
  }, [open, query, life, here, taken]);

  if (person.group && !joinedHere.length) return null;

  const close = () => {
    setOpen(false);
    setQuery('');
    setPicked(null);
  };
  const join = (joined: string, kept: string) => {
    for (const [key, words] of joining(mine, joined, kept)) setMine(key, words);
    close();
    if (kept !== here) router.replace({ pathname: '/person/[name]', params: { name: kept } });
  };

  const part = (other: string) => {
    const { words, again } = takeApart(mine, files.renamed, other, here);
    for (const [key, said] of words) setMine(key, said);
    if (again) void tryAgain();
  };

  const list = query.trim() ? found : likely;
  return (
    <View style={{ gap: 6 }}>
      {joinedHere.map((other) => (
        <View key={other} style={{ gap: 0 }}>
          <T kind="small" soft>
            {`Also in my chats as ${other.replace(/ \(group\)$/, '')}.`}
          </T>
          <Quiet
            title={person.group ? 'These are two different groups' : 'These are two different people'}
            label={`${here} and ${other} are two different ${person.group ? 'groups' : 'people'}`}
            onPress={() => part(other)}
          />
        </View>
      ))}

      {person.group ? null : picked ? (
        <Card style={{ gap: 10 }}>
          <T kind="small">{joinWords(chatName(person), chatName(picked)).line}</T>
          <Button title={joinWords(chatName(person), chatName(picked)).keepHere} onPress={() => join(picked.name, here)} />
          <Button title={joinWords(chatName(person), chatName(picked)).keepOther} kind="plain" onPress={() => join(here, picked.name)} />
          <Button title="Cancel" kind="quiet" onPress={close} />
        </Card>
      ) : open ? (
        <View style={{ gap: 10 }}>
          <T kind="small">{`Who else is ${chatName(person)} in my chats? Another app may have another name for them.`}</T>
          <FindField value={query} onChange={setQuery} placeholder="Find the other name" />
          {list.length ? (
            <Group>
              {list.slice(0, SHOWN).map((p, i) => (
                <PickRow key={p.name} person={p} last={i === Math.min(list.length, SHOWN) - 1} onPress={() => setPicked(p)} />
              ))}
            </Group>
          ) : query.trim() ? (
            <T kind="small" soft>{`No one else I wrote to is called "${query.trim()}".`}</T>
          ) : null}
          {list.length > SHOWN ? (
            <T kind="tiny" soft>
              Type more of the name to see the rest.
            </T>
          ) : null}
          <Button title="Cancel" kind="quiet" onPress={close} />
        </View>
      ) : (
        <Quiet
          title="This is the same person as..."
          label={`${chatName(person)} is the same person as someone else in my chats`}
          onPress={() => setOpen(true)}
        />
      )}
    </View>
  );
}

/** One side of a pair on the suggestion card: the name, and its messages and years. */
function Side({ person, stacked }: { person: Person; stacked: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      {stacked ? null : <Avatar name={chatName(person)} size={34} />}
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '600' }}>{chatName(person)}</T>
        <T kind="tiny" soft>
          {sameLine(person)}
        </T>
      </View>
    </View>
  );
}

/**
 * On People, under My people: "Same person?" about one person at a time, with every name spelled the same on one card:
 * "Yes, the same", "No" (never asked again) and "Later" (asked again in a month). Nothing is joined without my tap. Shows
 * nothing when there is nobody to ask about.
 */
export function SameCard({ life, stacked }: { life: Life; stacked: boolean }) {
  const { mine, setMine, today } = useLife();
  // the pairs are worked out once per life; what I said is only a filter over them
  const pairs = pairsOf(life);
  const byName = useMemo(() => new Map(life.people.map((p) => [p.name, p] as const)), [life]);
  const question = useMemo(() => oneQuestion(sameSuggestions(pairs, mine, today).filter((p) => byName.has(p.keep) && byName.has(p.join))), [pairs, mine, today, byName]);
  if (!question) return null;
  const { keep, join } = question;
  const people = [keep, ...join].map((name) => byName.get(name) as Person);
  const all = joined(people.map(chatName));

  return (
    <Card style={{ gap: 10 }}>
      <T kind="subheading" header>
        Same person?
      </T>
      <T kind="small">{`${join.length > 1 ? 'These names' : 'These two names'} in my chats may be one person:`}</T>
      {people.map((person) => (
        <Side key={person.name} person={person} stacked={stacked} />
      ))}
      <T kind="small" soft>
        {suggestWords({ keep, join: join[0] })}
      </T>
      <Button title="Yes, the same" onPress={() => joiningAll(mine, join, keep).forEach(([k, words]) => setMine(k, words))} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
        <Quiet title="No" label={`No, ${all} are different people`} onPress={() => join.forEach((name) => setMine(notSameKey(keep, name), 'yes'))} />
        <Quiet title="Later" label={`Ask about ${all} in a month`} onPress={() => join.forEach((name) => setMine(laterKey(keep, name), today))} />
      </View>
    </Card>
  );
}
