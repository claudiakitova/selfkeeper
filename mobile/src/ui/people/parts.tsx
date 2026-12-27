// The parts of a person's page that hold my own words: who they are to me (said right there, with suggestions only from
// my own notes), the number I call them on, the few lines before I call, the warmest things they wrote me, and low on the
// page the other names I call them, the quiet marks (one of my people, keep out of Today) and, apart, that they have
// died; each undone in the same place. Also a row of My people on People.

import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { addToMyPeople, takeOffMyPeople } from '../../core/about.ts';
import { isByHand } from '../../core/byhand.ts';
import type { Entry } from '../../core/ask.ts';
import { when as when_ } from '../../core/dates.ts';
import type { Person } from '../../core/life.ts';
import { mineKey } from '../../core/mine.ts';
import { lostBy, wroteTheyDied } from '../../core/over.ts';
import { firstName, stacked as isStacked, wordsFit } from '../../core/person.ts';
import { chatName, personRowLine } from '../../core/me.ts';
import { closeWords, goneProblem, guessAsks, ofMineLine, type OfMine } from '../../core/mypeople.ts';
import {
  GONE_TYPING,
  NAMES_TYPING,
  PHONE_TYPING,
  WHO_TYPING,
  alsoCalled,
  askGone,
  asksGone,
  diedWords,
  goneWhen,
  isClose,
  isGone,
  isQuiet,
  numberProblem,
  numberWords,
  phoneOf,
  isOff,
  offPeople,
  offWords,
  quietKept,
  sourceWords,
  whoIs,
  whoSuggestions,
  whoWords,
  type BeforeCall,
  type Warm,
} from '../../core/people.ts';
import { maybeGone, namesKey } from '../../core/same.ts';
import { hideWriting, notSuggested } from '../../core/silence.ts';
import { addMonths, keepOutLine, STALE } from '../../core/today.ts';
import { theirDaySaid } from '../../core/theirday.ts';
import { DoneLine, useSaid } from '../ahead/parts';
import { CallButton } from '../Call';
import { firstTap, goTo } from '../go';
import { Avatar, Button, Card, Group, Icon, Row, T } from '../kit';
import { useLife } from '../LifeContext';
import { useTyping } from '../me/typing';
import { Text } from '../text';
import { type, useColors } from '../theme';

/**
 * What I type into one of a person's fields, never lost if I leave before Save: kept with ui/me/typing.ts (the same care
 * as About and a note), and when I come back the field opens again with my words and says so. `store` is one store per
 * field ("who is", "when they died"), so two fields on one page never write over each other's typing; `key` is the key
 * my words are kept under in mine.ts, so two people sharing a first name, or a name with a colon, never share typing.
 */
export function useFieldTyping(store: string, key: string, saved: string, startOpen = false) {
  const { source } = useLife();
  const typing = useTyping(store, key, saved, source === 'sample');
  const [open, setOpen] = useState(startOpen);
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
    /** after Save (with the words kept) or Cancel (with what was kept before): the typing is forgotten */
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

/** A field that takes my words right where I am, with Save and Cancel under it (`action` when the button should say more:
 * "Yes, they have passed away"). No popup, no other screen. When my typing came back from last time, a line says so, with
 * Clear. `problem` is a kind sentence about what I typed: with one, Save keeps nothing and the sentence shows. */
export function WordsField({
  label,
  value,
  onChange,
  returned,
  onClear,
  placeholder,
  onKeep,
  onCancel,
  action = 'Save',
  problem,
  number,
  long,
}: {
  label: string;
  value: string;
  onChange: (words: string) => void;
  returned: boolean;
  onClear: () => void;
  placeholder: string;
  onKeep: (words: string) => void;
  onCancel: () => void;
  action?: string;
  problem?: (words: string) => string | null;
  /** the phone's keys for a number */
  number?: boolean;
  /** room for a few lines, for words that may be a whole sentence or two */
  long?: boolean;
}) {
  const c = useColors();
  const [wrong, setWrong] = useState<string | null>(null);
  const keep = () => {
    const found = problem?.(value) ?? null;
    setWrong(found);
    if (!found) onKeep(value);
  };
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
        onChangeText={(words) => {
          setWrong(null);
          onChange(words);
        }}
        placeholder={placeholder}
        placeholderTextColor={c.soft}
        accessibilityLabel={label}
        returnKeyType="done"
        keyboardType={number ? 'phone-pad' : 'default'}
        // never my own number, offered by the phone
        autoComplete={number ? 'off' : undefined}
        textContentType={number ? 'none' : undefined}
        multiline={long}
        submitBehavior={long ? 'blurAndSubmit' : undefined}
        onSubmitEditing={keep}
        style={[type.body, styles.field, { color: c.ink, backgroundColor: c.field, borderWidth: 1, borderColor: c.soft }, long && { minHeight: 96, textAlignVertical: 'top' }]}
      />
      <View accessibilityLiveRegion="polite" aria-live="polite">
        {wrong ? <T kind="small">{wrong}</T> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <View style={{ minWidth: 120 }}>
          <Button title={action} kind="plain" onPress={keep} />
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
  const wording = whoWords(first, isGone(mine, person.name), person.group);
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
          placeholder={person.group ? 'Like friends from school' : 'Like my friend from school'}
          onKeep={keep}
          onCancel={() => field.finish(who ?? '')}
        />
        {offers.length ? (
          <View style={{ gap: 6 }}>
            <T kind="tiny" soft>
              Or use words from my own notes:
            </T>
            {offers.map((offer) => {
              const source = sourceWords(offer.kind, offer.day);
              return (
                <Pressable
                  key={`${offer.day}${offer.words}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Save: ${offer.words}. ${source}`}
                  onPress={() => keep(offer.words)}
                  style={({ pressed }) => [styles.offer, { borderColor: c.line, backgroundColor: pressed ? c.field : c.card }]}
                >
                  <T kind="tiny" soft>
                    {source}
                  </T>
                  <T kind="small">{offer.words}</T>
                  <T kind="tiny" style={{ color: c.accent, fontWeight: '600' }}>
                    Save this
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
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
        {wording.ask}
      </T>
    </Pressable>
  );
}

/**
 * The number I call them on, right under who they are: "Call Leo" once I typed one, with the number and a way to change
 * it under the button; until then a quiet row that adds one. The field says once that the number is sent nowhere. What
 * can't be called is not saved, and says so; an empty field takes the number off. Nothing here for a group chat or for
 * someone who has died.
 */
export function PhoneLine({ person, startOpen }: { person: Person; /** from the hard day: the field is open already */ startOpen?: boolean }) {
  const { mine, setMine, files } = useLife();
  const first = firstName(person);
  const words = numberWords(first);
  const known = files.phones.get(person.name)?.filter((one) => !numberProblem(one)) ?? []; // from my contacts
  const key = mineKey.personPhone(person.name);
  const number = phoneOf(mine, person.name);
  const field = useFieldTyping(PHONE_TYPING, key, number ?? '', startOpen && !number);
  if (person.group || isGone(mine, person.name)) return null;

  if (field.open) {
    return (
      <View style={{ gap: 8 }}>
        <T kind="small" soft>
          {words.once}
        </T>
        <WordsField
          label={words.field}
          value={field.words}
          onChange={field.setWords}
          returned={field.returned}
          onClear={field.clear}
          placeholder="For example, +1 202 555 0143"
          number
          problem={numberProblem}
          onKeep={(typed) => {
            setMine(key, typed);
            field.finish(typed.trim());
          }}
          onCancel={() => field.finish(number ?? '')}
        />
        {number ? (
          <Button
            title="Remove the number"
            kind="quiet"
            onPress={() => {
              setMine(key, null);
              field.finish('');
            }}
          />
        ) : null}
      </View>
    );
  }
  if (!number && known.length) {
    return (
      <View style={{ gap: 0 }}>
        <CallButton name={first} number={known[0]} />
        <QuietLink title={`${known[0]}, from my contacts   Change`} label={`${known[0]}, from my contacts. ${words.change}`} onPress={field.start} />
      </View>
    );
  }
  if (!number) return <QuietLink title={words.add} onPress={field.start} />;
  return (
    <View style={{ gap: 0 }}>
      <CallButton name={first} number={number} />
      <QuietLink title={`${number}   Change`} label={`${number}. ${words.change}`} onPress={field.start} />
    </View>
  );
}

/** A quiet line in the accent color, a fingertip tall, that opens a field in its place. */
export function QuietLink({ title, label, onPress }: { title: string; label?: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} onPress={onPress} style={styles.link}>
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
        {title}
      </T>
    </Pressable>
  );
}

/** A small line about what I did just now, said aloud too. */
export function Told({ words }: { words: string }) {
  useSaid(words);
  return (
    <T kind="small" soft style={{ flexShrink: 1 }}>
      {words}
    </T>
  );
}

/** Other names I call them ("Ivan Petrovich, Gramps"), low on the page: People finds them by any of these, and my lines that
 * use one show on this page. */
export function OtherNames({ person }: { person: Person }) {
  const { mine, setMine } = useLife();
  const first = firstName(person);
  const key = namesKey(person.name);
  const names = alsoCalled(mine, person.name).join(', ');
  const field = useFieldTyping(NAMES_TYPING, key, names);
  if (person.group) return null;
  const ask = `Other names I call ${first}`;
  if (field.open) {
    return (
      <View style={{ gap: 8 }}>
        <T kind="small">{`${ask}, with a comma between them. I can then find ${first} in People by any of them.`}</T>
        <WordsField
          label={ask}
          value={field.words}
          onChange={field.setWords}
          returned={field.returned}
          onClear={field.clear}
          placeholder="For example, Annie, Miss Berg"
          onKeep={(typed) => {
            setMine(key, typed);
            field.finish(typed.trim());
          }}
          onCancel={() => field.finish(names)}
        />
      </View>
    );
  }
  return names ? (
    <QuietLink title={`I also say ${names}   Change`} label={`I also say ${names}. Change the other names I call ${first}`} onPress={field.start} />
  ) : (
    <QuietLink title={ask} onPress={field.start} />
  );
}

/** Adding someone to my people, and taking them off, by the one rule Me and the hard day use (core/about.ts): adding one
 * person never drops another. */
function useMyPeople() {
  const { life, mine, setMine, today } = useLife();
  return {
    add: (name: string) => addToMyPeople(life, mine, today, name).forEach(([key, words]) => setMine(key, words)),
    takeOff: (name: string) => takeOffMyPeople(name).forEach(([key, words]) => setMine(key, words)),
  };
}

/** Whether the two buttons go under the names: with large text, on a narrow phone or with a long last name there is no
 * room beside them, and "Grandpa" breaks. It is one answer for all the rows, so the card looks even. */
export function buttonsUnder(people: readonly OfMine[], width: number, fontScale: number): boolean {
  const room = width - 220 - 85 * fontScale; // what the picture, the edges and the two buttons leave
  return isStacked(width, fontScale) || !wordsFit(people.filter((one) => !one.chosen).map((one) => chatName(one.person)), room, 17 * fontScale);
}

/** One of my people on People: name and line open their page; beside a guess, or under it (buttonsUnder), Yes makes them
 * my choice. */
export function MyPersonRow({ one, last, stacked, under, onAdded, onNo }: { one: OfMine; last: boolean; stacked: boolean; under: boolean; onAdded: (name: string) => void; onNo: (person: Person) => void }) {
  const { mine } = useLife();
  const { add, takeOff } = useMyPeople();
  const c = useColors();
  const { person, chosen } = one;
  const name = chatName(person);
  const line = ofMineLine(one, mine, personRowLine(person));
  return (
    <View
      style={[
        { marginLeft: 16, paddingRight: 16, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line },
        under ? { alignItems: 'flex-start', paddingBottom: chosen ? 0 : 14 } : { flexDirection: 'row', alignItems: 'center', gap: 12 },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${line}`}
        accessibilityHint="Opens a page about them"
        onPress={() => goTo({ pathname: '/person/[name]', params: { name: person.name } })}
        style={({ pressed }) => [under ? { alignSelf: 'stretch' } : { flex: 1 }, { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 12, opacity: pressed ? 0.75 : 1 }]}
      >
        {stacked ? null : <Avatar name={name} size={40} />}
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="subheading">{name}</T>
          <T kind="tiny" soft>
            {line}
          </T>
        </View>
        {chosen ? <Icon name="chevron" size={14} color={c.faint} /> : null}
      </Pressable>
      {chosen ? null : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingLeft: under && !stacked ? 52 : 0 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Keep ${name} among my people`}
            onPress={() => {
              if (!firstTap()) return; // the list sorts itself anew under my finger
              add(person.name);
              onAdded(person.name);
            }}
            style={({ pressed }) => [styles.add, { borderColor: c.soft, opacity: pressed ? 0.75 : 1 }]}
          >
            <T kind="small" style={{ fontWeight: '600' }}>
              Yes, mine
            </T>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`No, ${name} isn’t one of my people`}
            onPress={() => {
              if (!firstTap()) return;
              takeOff(person.name);
              onNo(person);
            }}
            style={({ pressed }) => [styles.add, { borderColor: c.soft, opacity: pressed ? 0.75 : 1 }]}
          >
            <T kind="small" style={{ fontWeight: '600' }}>
              No
            </T>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** The card at the top of a living person's page: a few sentences, only what my life has. */
export function BeforeCallCard({ card, birthday, add }: { card: BeforeCall; birthday: string | null; /** the note that would tell their birthday, when none does (writedown.ts) */ add?: string | null }) {
  const { today } = useLife();
  const c = useColors();
  const wrote = !!(card.last || card.before || card.theirs || card.mine);
  if (!wrote && !card.met && !birthday && !add) return null;
  return (
    <Card style={{ gap: 6 }}>
      {wrote ? <View accessible accessibilityLabel={[card.last, card.before, card.theirs, card.mine]
          .filter((part): part is string => !!part)
          .map((part) => (/[.!?:]$/.test(part) ? part : `${part}.`))
          .join(' ')} style={{ gap: 3 }}>
        {card.last ? (
          <T kind="small" style={{ fontWeight: '600' }}>
            {card.last}
          </T>
        ) : null}
        {card.before ? (
          <T kind="small" soft style={{ marginTop: 6 }}>
            {card.before}
          </T>
        ) : null}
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
      </View> : null}
      {birthday ? <T kind="small">{birthday}</T> : null}
      {add ? <QuietLink title={birthday ? 'Change the birthday' : `Add ${add}`} onPress={() => goTo({ pathname: '/note', params: { title: add, date: today.slice(0, 4), birthday: '1' } })} /> : null}
      {card.met ? <T kind="small">{card.met}</T> : null}
    </Card>
  );
}

/** On top of someone's page after I wrote that they died, until I say yes or no. */
export function AskGone({ person, wrote }: { person: Person; wrote: { day: string; role: string | null } | null }) {
  const { mine, setMine, today } = useLife();
  // what I answered just now, with the way back until I leave the page
  const [done, setDone] = useState<{ key: string; title: string; detail: string } | null>(null);
  const answer = (key: string, words: string, title: string, detail: string) => {
    setMine(key, words);
    setDone({ key, title, detail });
  };
  if (done && !isGone(mine, person.name)) return <DoneLine title={done.title} detail={done.detail} onUndo={() => (setMine(done.key, null), setDone(null))} />;
  if (!wrote || !asksGone(mine, person.name, today)) return null;
  const words = askGone(person, wrote);
  const first = firstName(person);
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <T>{words.said}</T>
        <T>{words.ask}</T>
        <T kind="small" soft>
          Everything we wrote stays here.
        </T>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title="Yes" label={words.yes} kind="outline" onPress={() => setMine(mineKey.personGone(person.name), 'yes')} />
        <Button title="Not now" label={words.later} kind="outline" onPress={() => answer(mineKey.personAskLater(person.name), today, words.laterDone, `${first} doesn’t come up by itself, and nothing here offers me to write.`)} />
        <Button title={words.no} kind="outline" onPress={() => answer(mineKey.personNotDied(person.name), today, `${words.no}.`, 'I won’t be asked that again.')} />
      </View>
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
          accessibilityLabel={`${theirDaySaid(warm)}. ${warm.said}`}
          style={[styles.warm, { borderBottomWidth: i === words.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
        >
          <T kind="small" style={{ fontWeight: '600' }}>
            {theirDaySaid(warm)}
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
export function Tick({ title, on, label, onPress, detail }: { title: string; on: boolean; label: string; onPress: () => void; detail?: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      aria-checked={on}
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
 * The quiet marks, low on the page and each undone in the same place: one of my people (`ofMine`, the same people as on Me
 * and on People, says when the app guessed), keep them out of what the app brings up, and take them off People.
 */
export function Marks({ person, ofMine }: { person: Person; ofMine: OfMine[] }) {
  const { mine, setMine, today } = useLife();
  const { add, takeOff } = useMyPeople();
  const first = firstName(person);
  const guessed = ofMine.some((one) => one.person.name === person.name && !one.chosen);
  const asks = guessAsks(first);
  const close = isClose(mine, person.name) || (isGone(mine, person.name) && ofMine.some((one) => one.person.name === person.name));
  const quiet = isQuiet(mine, person.name);
  const gone = isGone(mine, person.name);
  // whom my own lines say I lost doesn't come up already: the box says so, and taking the tick off lets them come up again
  const kept = quiet || maybeGone(mine, person.name);
  // I wrote that they died: only an answer to that brings them up again, never this box
  const wrote = lostBy(mine, person.name) !== null && wroteTheyDied(mine, person.name) !== null;
  const off = offWords(first);
  const [asked, setAsked] = useState<string | null>(null); // what the line about writing to them did just now
  const say = (writes: [key: string, words: string | null][]) => writes.forEach(([key, words]) => setMine(key, words));
  if (isOff(mine, person.name)) return <DoneLine title={off.title} detail={off.detail} onUndo={() => say(offPeople(mine, person.name, false))} />;
  return (
    <View style={{ gap: 4 }}>
      <Group>
        {guessed ? (
          <View style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
            <View style={{ gap: 2 }}>
              <T>{asks.title}</T>
              <T kind="small" soft>
                {asks.detail}
              </T>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Button title="Yes" kind="outline" onPress={() => add(person.name)} />
              <Button title="No" kind="outline" onPress={() => takeOff(person.name)} />
            </View>
          </View>
        ) : (
          <Tick
            title="One of my people"
            on={close}
            label={whoWords(first, gone).close}
            detail={closeWords(ofMine, person.name, gone)}
            onPress={() => (close ? takeOff(person.name) : add(person.name))}
          />
        )}
        {gone || wrote ? null : (
          <Tick
            title={`Don’t bring ${first} up`}
            on={kept}
            label={`Don’t bring ${first} up`}
            detail={keepOutLine(first)}
            onPress={() => say(quietKept(mine, person.name, !kept, today))}
          />
        )}
      </Group>
      {/* the smaller choice, for someone I haven't written to in a while: nobody else is suggested in the first place */}
      {gone || quiet || maybeGone(mine, person.name) ? null : notSuggested(mine, person.name) ? (
        <Button title={`Ask me to write to ${first} again`} kind="quiet" onPress={() => (setMine(mineKey.part('letter', person.name, 'off'), null), setAsked(`Writing to ${first} may be suggested again.`))} />
      ) : !person.group && person.last && person.last < addMonths(today, -STALE) ? (
        <Button title={hideWriting(person.name, first, today).ask} kind="quiet" onPress={() => (setMine(mineKey.part('letter', person.name, 'off'), today), setAsked(hideWriting(person.name, first, today).title))} />
      ) : null}
      {asked && !gone && !quiet ? <Told key={asked} words={asked} /> : null}
      {/* for someone who has died it stands last on the page (Died): it isn't the first thing to offer then. Someone I added by hand is
       taken out altogether, lower on the page */}
      {gone || isByHand(person) ? null : <Button title={off.take} kind="quiet" onPress={() => say(offPeople(mine, person.name, true))} />}
    </View>
  );
}

/**
 * Last on the page of someone I said has died, and on no other: changes when it was, or takes it back. A time that
 * hasn't come is not saved. It is said first on People I remember (app/.../remembered.tsx).
 */
export function Died({ person }: { person: Person }) {
  const { mine, setMine, today } = useLife();
  const words = diedWords();
  const key = mineKey.personGone(person.name);
  const when = goneWhen(mine, person.name);
  const noted = wroteTheyDied(mine, person.name)?.day; // the day I wrote it is offered, never taken for the day itself
  const field = useFieldTyping(GONE_TYPING, key, when ?? (noted ? when_(noted) : ''));
  if (person.group || !isGone(mine, person.name)) return null;

  if (field.open) {
    return (
      <Card style={{ gap: 10, marginTop: 28 }}>
        <T>{words.ask}</T>
        <T kind="small" soft>
          {words.back}
        </T>
        <WordsField
          label={words.field}
          value={field.words}
          onChange={field.setWords}
          returned={field.returned}
          onClear={field.clear}
          placeholder={words.example}
          action={words.change}
          problem={(typed) => goneProblem(typed, today)}
          onKeep={(typed) => {
            setMine(key, typed.trim() || 'yes');
            field.finish(typed.trim());
          }}
          onCancel={() => field.finish(when ?? '')}
        />
      </Card>
    );
  }
  return (
    <Group style={{ marginTop: 28 }}>
      <Row title={when ? 'Change when' : 'Say when'} onPress={field.start} />
      <Row title="I marked this by mistake" onPress={() => setMine(key, null)} last={isOff(mine, person.name)} />
      {isOff(mine, person.name) ? null : <Row title={offWords(firstName(person)).take} onPress={() => offPeople(mine, person.name, true).forEach(([each, said]) => setMine(each, said))} last />}
    </Group>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  offer: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 2, minHeight: 44 },
  warm: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  add: { borderWidth: 1.5, minHeight: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
