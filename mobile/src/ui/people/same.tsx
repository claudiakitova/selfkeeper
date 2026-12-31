// One person under two names, on screen: under the name on a person's page, "Combine with another name" to pick the other one
// from People and choose which name stays, and for each other name this one has, "These are two different people";
// on People, one "Same person?" card that asks about one likely pair at a time. By a name alone I often can't tell, so
// each name there opens its messages. Also "Change the name", under the name on a person's page. The rules are in
// core/same.ts, the messages in core/said.ts.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { inCare } from '../../core/chapters.ts';
import { sameOff, setSameOff } from '../../core/comesup.ts';
import { wayBack } from '../../core/mine.ts';
import { count, joined, when } from '../../core/dates.ts';
import { isByHand, renamingByHand } from '../../core/byhand.ts';
import type { Life, Person } from '../../core/life.ts';
import { chatName, findPeople } from '../../core/me.ts';
import { NEW_NAME_TYPING } from '../../core/people.ts';
import { firstName } from '../../core/person.ts';
import { chatWhere, chatWith, groupsWith } from '../../core/said.ts';
import { coveredTalk } from '../../core/secret.ts';
import {
  alreadyNamed,
  betterName,
  directlyJoined,
  joining,
  joiningAll,
  joins,
  joinWords,
  namedHere,
  nameProblem,
  nameTyped,
  notSameKey,
  oneQuestion,
  otherNames,
  pairsOf,
  questionsIn,
  renaming,
  sameLine,
  sameSuggestions,
  skipKey,
  suggestWords,
  takeApart,
  worthAsking,
} from '../../core/same.ts';
import { BackRow, DoneLine } from '../ahead/parts';
import { goTo } from '../go';
import { Avatar, Button, Card, Group, T } from '../kit';
import { useLife } from '../LifeContext';
import { FindField } from '../me/parts';
import { useColors } from '../theme';
import { QuietLink, Told, useFieldTyping, WordsField } from './parts';

const SHOWN = 8; // names shown while I look for the other one
const LINES = 4; // exchanges shown when I open the messages, and how many more each tap adds
const MORE = 10;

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

/**
 * What we wrote, right where I'm asked who this is: the latest first, a few at a time, with the groups they are in and a way
 * to their page. Nothing from a time I handle with care. Closed until I tap.
 */
function Messages({ person }: { person: Person }) {
  const { files, mine } = useLife();
  const c = useColors();
  const [shown, setShown] = useState(0);
  const name = chatName(person);
  const open = shown > 0;
  const all = useMemo(() => (open ? chatWith(files, person.name) : []), [open, files, person.name]);
  const free = useMemo(() => all.filter(({ days }) => !days.some((day) => inCare(mine, day))), [all, mine]);
  const groups = useMemo(() => (open ? groupsWith(files, person.name).slice(0, 3) : []), [open, files, person.name]);
  if (!open) return <Quiet title="See the messages" label={`See the messages with ${name}`} onPress={() => setShown(LINES)} />;
  const them = firstName(person);
  return (
    <View style={{ gap: 10, borderLeftWidth: 2, borderLeftColor: c.line, paddingLeft: 12 }}>
      {groups.length ? <T kind="small">{`Also in ${groups.length > 1 ? 'the groups' : 'the group'} ${joined(groups)}.`}</T> : null}
      {free.slice(0, shown).map(({ day, lines }, i) => (
        <View key={`${day}${i}`} accessible style={{ gap: 2 }}>
          <T kind="tiny" soft>
            {when(day)}
          </T>
          {coveredTalk(...lines.map(({ text }) => text)).map((text, j) => ({ by: lines[j].by, text })).map(({ by, text }, j) => (
            <T key={j} kind="small" soft={!by}>
              {`${by ? (by === person.name ? them : by) : 'Me'}: ${text}`}
            </T>
          ))}
        </View>
      ))}
      {free.length ? null : (
        <T kind="small" soft>
          {all.length ? 'These messages are from a time I handle with care, so they stay closed here.' : 'Only their number and dates are on this phone, not the words.'}
        </T>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 }}>
        {free.length > shown ? <Quiet title="Show more" label={`Show more messages with ${name}`} onPress={() => setShown(shown + MORE)} /> : null}
        <Quiet title="Open the page" label={`Open the page about ${name}`} onPress={() => goTo({ pathname: '/person/[name]', params: { name: person.name } })} />
        <Quiet title="Hide" label={`Hide the messages with ${name}`} onPress={() => setShown(0)} />
      </View>
    </View>
  );
}

/**
 * Under the name on a person's page: "Change the name" opens a field right there. My chats keep the name they have, so
 * the page says which it was, with a way back. A name someone else in my chats has already may mean they are one person:
 * then I'm asked, and see their messages, before anything is joined.
 */
export function ChangeName({ life, person }: { life: Life; person: Person }) {
  const { mine, setMine } = useLife();
  const here = person.name;
  const hand = isByHand(person);
  const shown = chatName(person);
  const field = useFieldTyping(NEW_NAME_TYPING, `newname:${here}`, shown);
  const [taken, setTaken] = useState<Person | null>(null);
  const [other, setOther] = useState(false);
  const was = useMemo(() => namedHere(mine, here), [mine, here]);

  const write = (words: [string, string | null][], name: string) => {
    for (const [key, said] of words) setMine(key, said);
    router.setParams({ name });
  };
  const keep = (typed: string) => {
    const to = nameTyped(typed, person.group);
    const has = alreadyNamed(mine, life.people, here, to);
    setOther(false);
    if (has) return setTaken(has);
    field.finish(shown);
    if (to !== here) write(hand ? renamingByHand(mine, here, to) : renaming(mine, here, to), to);
  };
  const cancel = () => {
    setTaken(null);
    setOther(false);
    field.finish(shown);
  };

  if (taken) {
    const name = chatName(taken);
    return (
      <Card style={{ gap: 10 }}>
        <T>{`${name} is already in my chats. ${person.group ? 'A group needs a name of its own here.' : 'Is it the same person?'}`}</T>
        <Side person={taken} stacked />
        {person.group ? null : (
          <Button
            title="Yes, the same"
            label={`Yes, ${shown} and ${name} are one person`}
            onPress={() => {
              field.finish(shown);
              write(joining(mine, here, taken.name), taken.name);
            }}
          />
        )}
        <Button
          title={person.group ? 'Take another name' : 'No, take another name'}
          kind="plain"
          onPress={() => {
            setTaken(null);
            setOther(true);
          }}
        />
        <Button title="Cancel" kind="quiet" onPress={cancel} />
      </Card>
    );
  }
  if (field.open) {
    return (
      <View style={{ gap: 8 }}>
        <T kind="small" soft>
          {other ? 'A name that nobody else in my chats has, so I can tell them apart:' : `The new name shows everywhere in Selfkeeper.${hand ? '' : ' In my chats nothing changes.'}`}
        </T>
        <WordsField
          label={`A new name for ${shown}`}
          value={field.words}
          onChange={field.setWords}
          returned={field.returned}
          onClear={field.clear}
          placeholder="For example, Anna Berg"
          problem={nameProblem}
          onKeep={keep}
          onCancel={cancel}
        />
      </View>
    );
  }
  return (
    <View>
      <QuietLink title="Change the name" label={`Change the name ${shown}`} onPress={field.start} />
      {was.map((name) => {
        const old = name.replace(/ \(group\)$/, '');
        return <QuietLink key={name} title={`${old} in my chats   Show that again`} label={`Show ${old} again, the name in my chats, instead of ${shown}`} onPress={() => write(renaming(mine, here, name), name)} />;
      })}
    </View>
  );
}

/** A name to pick, with its messages and years, so two Annas can be told apart. */
function PickRow({ person, last, onPress }: { person: Person; last: boolean; onPress: () => void }) {
  const { files } = useLife();
  const c = useColors();
  const name = chatName(person);
  const line = sameLine(person, chatWhere(files, person.name));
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
 * Under the name on a person's page: "Combine with another name" opens a field to find the other name, then asks which name to
 * show. The better name of the two stands first, from whichever page I started; with the other page's name I'm taken to that page. It stood last on the
 * page, and I didn't find it there (Dec 25, 2026).
 */
export function Combine({ life, person }: { life: Life; person: Person }) {
  const { mine, setMine } = useLife();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Person | null>(null);
  const [done, setDone] = useState<{ name: string; undo: () => void } | null>(null);
  useFocusEffect(useCallback(() => () => setDone(null), []));
  const here = person.name;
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

  if (person.group) return null;
  const close = () => {
    setOpen(false);
    setQuery('');
    setPicked(null);
  };
  const join = (joined: string, kept: string) => {
    const words = joining(mine, joined, kept);
    const back = wayBack(mine, words);
    for (const [key, said] of words) setMine(key, said);
    close();
    if (kept === here && picked) setDone({ name: chatName(picked), undo: () => (back.forEach(([key, said]) => setMine(key, said)), setDone(null)) });
    if (kept !== here) router.replace({ pathname: '/person/[name]', params: { name: kept } });
  };
  const list = query.trim() ? found : likely;

  if (picked) {
    const words = joinWords(chatName(person), chatName(picked));
    const both = [
      { title: words.keepHere, name: here, go: () => join(picked.name, here) },
      { title: words.keepOther, name: picked.name, go: () => join(here, picked.name) },
    ];
    // the name I know them by stands first, not "Instagram · Leo Hart" because I came from its page
    if (betterName(person, picked) !== here) both.reverse();
    return (
      <Card style={{ gap: 10 }}>
        <Side person={picked} stacked />
        <T kind="small">{words.line}</T>
        {both.map(({ title, name, go }, i) => (
          <Button key={name} title={title} kind={i ? 'plain' : 'primary'} onPress={go} />
        ))}
        <Button title="Cancel" kind="quiet" onPress={close} />
      </Card>
    );
  }
  if (done) return <DoneLine title={`One person now, with ${done.name}`} detail={`What we wrote under both names is on this page`} onUndo={done.undo} />;
  if (!open) return <QuietLink title="Combine with another name" label={`Combine ${chatName(person)} with another name in my chats`} onPress={() => setOpen(true)} />;
  return (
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
  );
}

/**
 * The names joined to this one, each with "These are two different people" (on a group's page, groups): the ones I joined under the
 * name at the top of a person's page (`byMe`), where I look for the way back, the ones the readers joined low on it.
 */
export function Combined({ person, byMe = false }: { person: Person; byMe?: boolean }) {
  const { files, mine, setMine, tryAgain } = useLife();
  const here = person.name;
  // a name I changed myself is not a second person: ChangeName has the way back
  const joinedHere = useMemo(() => {
    const was = namedHere(mine, here);
    const joinedByMe = directlyJoined(mine, here);
    return otherNames(mine, files.renamed, here).filter((name) => !was.includes(name) && joinedByMe.includes(name) === byMe);
  }, [mine, files.renamed, here, byMe]);
  if (!joinedHere.length) return null;
  const part = (other: string) => {
    const { words, again } = takeApart(mine, files.renamed, other, here);
    for (const [key, said] of words) setMine(key, said);
    if (again) void tryAgain();
  };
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
    </View>
  );
}

/** One side of a pair on the suggestion card: the name, its messages and years and where they are, and what we wrote. */
function Side({ person, stacked }: { person: Person; stacked: boolean }) {
  const { files } = useLife();
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
        {stacked ? null : <Avatar name={chatName(person)} size={34} />}
        <View style={{ flex: 1, gap: 2 }}>
          <T style={{ fontWeight: '600' }}>{chatName(person)}</T>
          <T kind="tiny" soft>
            {sameLine(person, chatWhere(files, person.name))}
          </T>
        </View>
      </View>
      <Messages key={person.name} person={person} />
    </View>
  );
}

/** What I did just now on the card. `goesOn`: the next pair is asked about at once. `off`: I hid the section (true) or brought it back
 * (false), which is true only until I do the other at the other end of the page. */
type Done = { title: string; detail?: string; goesOn?: boolean; off?: boolean; undo: () => void };
type Says = (words: [string, string | null][], what: Omit<Done, 'undo'>) => void;

const TWO_TAPS = 700; // ms in which a second quick tap in the same spot isn't an answer to the next pair

/**
 * On People, under My people: "Same person?" about one person at a time, with every name spelled the same on one card:
 * "Yes, the same", "No" and, when I'm not sure or don't want to see them, "Skip", which goes on to the next. None is asked again; on
 * a person's page I can still join them (Combine). "Hide this section" puts all of it away: from then on one row waits
 * at the end of People (`atEnd`) and in Settings, where everything I hid is, and a tap on it brings the section back. Names with only one or two messages aren't asked about. Nothing is joined without my tap.
 * Shows nothing when there is nobody to ask about.
 */
export function SameCard({ life, stacked, atEnd = false, onPlace, onShow }: { life: Life; stacked: boolean; atEnd?: boolean; onPlace?: (y: number) => void; onShow?: () => void }) {
  const { mine, setMine, today } = useLife();
  // the pairs are worked out once per life; what I said is only a filter over them
  const pairs = pairsOf(life);
  const byName = useMemo(() => new Map(life.people.map((p) => [p.name, p] as const)), [life]);
  const here = sameOff(mine) === atEnd;
  const ask = useMemo(
    () => (here ? worthAsking(sameSuggestions(pairs, mine, today).filter((p) => byName.has(p.keep) && byName.has(p.join)), (name) => byName.get(name)?.messages ?? 0) : []),
    [here, pairs, mine, today, byName],
  );
  const question = oneQuestion(ask);
  // what I did just now, with the way back. After Yes and No it stands in the place of the card, and the next pair waits until I ask
  // for it or come again: two quick taps in one spot joined two pairs (Dec 26, 2026). After Skip it is a line on the next card.
  const [did, setDone] = useState<Done | null>(null);
  const done = did && (did.off === undefined || did.off === sameOff(mine)) ? did : null;
  const turned = useRef(0); // when another pair came into the same spot
  useFocusEffect(useCallback(() => () => setDone(null), []));
  if (!done && !question) return null;

  const next = () => {
    turned.current = Date.now();
    setDone(null);
  };
  const says = (words: [string, string | null][], what: Omit<Done, 'undo'>) => {
    if (Date.now() - turned.current < TWO_TAPS) return;
    const back = wayBack(mine, words);
    for (const [key, said] of words) setMine(key, said);
    if (what.goesOn) turned.current = Date.now();
    setDone({ ...what, undo: () => (back.forEach(([key, said]) => setMine(key, said)), next()) });
  };
  const hide = (off: boolean) => says([setSameOff(off)], off ? { title: 'This section is hidden', detail: 'I can bring it back in Settings, under “What comes up by itself”, or at the very end of this page', off } : { title: 'This section is back', detail: 'It’s near the top of this page, under My people', off });

  // after Skip the next card says it; hidden, or brought back, just now: only the line, wherever I tapped
  if (done && !(done.goesOn && question)) {
    const also = done.off === false && onShow ? { title: 'Take me there', go: onShow } : done.off === undefined && question ? { title: 'Ask me about the next one', go: next } : undefined;
    return <DoneLine title={done.title} detail={done.detail} onUndo={done.undo} also={also} />;
  }
  if (atEnd)
    return (
      <Group>
        <BackRow title="Names that may be one person" detail={`${count(questionsIn(ask), 'question')}, hidden`} back="Show again" last onPress={() => hide(false)} />
      </Group>
    );
  return (
    <View onLayout={(e) => onPlace?.(e.nativeEvent.layout.y)}>
      <Ask question={question!} byName={byName} stacked={stacked} skipped={done} says={says} onHide={() => hide(true)} />
    </View>
  );
}

/** The card itself. `skipped`: the pair I skipped just now, in a line with the way back. */
function Ask({ question, byName, stacked, skipped, says, onHide }: { question: { keep: string; join: string[] }; byName: ReadonlyMap<string, Person>; stacked: boolean; skipped: Done | null; says: Says; onHide: () => void }) {
  const { mine, today } = useLife();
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
      <Button title="Yes, the same" label={`Yes, ${all} are one person`} onPress={() => says(joiningAll(mine, join, keep), { title: `${all} are one person now` })} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button kind="outline" title="No" label={`No, ${all} are different people`} onPress={() => says(join.map((name) => [notSameKey(keep, name), 'yes']), { title: `${all} stay apart` })} />
        <Button kind="outline" title="Skip" label={`Skip ${all}, and don’t ask about them again`} onPress={() => says(join.map((name) => [skipKey(keep, name), today]), { title: `I won’t be asked about ${all} again`, detail: 'On their page I can still combine them', goesOn: true })} />
      </View>
      {skipped ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 }}>
          <Told words={[skipped.title, skipped.detail].filter(Boolean).join(' ')} />
          <QuietLink title="Undo" label={`Undo. ${skipped.title}`} onPress={skipped.undo} />
        </View>
      ) : (
        <T kind="small" soft>
          If I’m not sure, I skip them. I won’t be asked about them again, and on their page I can still combine them.
        </T>
      )}
      <QuietLink title="Hide this section" label="Hide this section, Same person?" onPress={onHide} />
    </Card>
  );
}
