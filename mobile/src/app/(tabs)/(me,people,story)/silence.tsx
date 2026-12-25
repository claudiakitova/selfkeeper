// After a long silence: where one person and I stopped, in our own words, a field for mine with a few ways to begin, and the
// button that opens my messages with them. Nothing is sent from here. Under it, how it went the other times I wrote first,
// about everybody and never beside this name. "Don't bring Daniel up" is the same mark as on a person's page. Who can be
// here at all is decided in core/silence.ts.

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { timesNow, type Read } from '../../../core/ahead-people.ts';
import { count, when } from '../../../core/dates.ts';
import type { Person } from '../../../core/life.ts';
import { mineKey, said } from '../../../core/mine.ts';
import { isGone, isQuiet, quietKept } from '../../../core/people.ts';
import { shortName } from '../../../core/person.ts';
import { maybeGone } from '../../../core/same.ts';
import { lastWrote, openings, silenceWords, silentToday, timeWords, whereWeStopped, type Times } from '../../../core/silence.ts';
import { keepOutLine } from '../../../core/today.ts';
import { DoneLine, HowOften, Said } from '../../../ui/ahead/parts';
import { openMessages, sendLine, usePeopleAhead } from '../../../ui/ahead/waiting';
import { Button, Chip, Label, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useTyping } from '../../../ui/me/typing';
import { QuietLink } from '../../../ui/people/parts';
import { SectionHeading, TitleHeading } from '../../../ui/person';
import { Loading } from '../../../ui/start';
import { type, useColors } from '../../../ui/theme';

export default function Silence() {
  const { name } = useLocalSearchParams<{ name?: string }>();
  const router = useRouter();
  const read = usePeopleAhead();
  const asked = read?.life.people.find((person) => person.name === name && !person.group && !isGone(read.mine, person.name) && !maybeGone(read.mine, person.name));
  const person = asked ?? (read && !name ? silentToday(read, read.today) : null);
  // opened without a name: the one of today, who then stays, whatever I mark here
  const start = !name && person ? person.name : null;
  useEffect(() => {
    if (start) router.setParams({ name: start });
  }, [start, router]);
  if (!read) return <><Stack.Screen options={{ title: 'After a long silence' }} /><Loading /></>;
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: 'After a long silence' }} />
      {person ? <Letter key={person.name} read={read} person={person} /> : <T>There is nobody to write to here right now.</T>}
      <OtherTimes read={read} />
    </Screen>
  );
}

function Letter({ read, person }: { read: Read; person: Person }) {
  const { setMine, source } = useLife();
  const c = useColors();
  const router = useRouter();
  const { mine, today, now } = read;
  const { name } = person;
  const first = shortName(person, read.life.people);
  const key = mineKey.part('letter', name, 'on');
  const typing = useTyping('letter-typing', key, '', source === 'sample');
  const [failed, setFailed] = useState(false);
  const stopped = useMemo(() => whereWeStopped(read, name), [read, name]);
  const begin = useMemo(() => openings(read, person), [read, person]);
  const next = useMemo(() => silentToday(read, today), [read, today]);
  const words = typing.words.trim();
  const on = said(mine, key);

  const open = async () => {
    setFailed(false);
    const how = await openMessages(words);
    if (how === 'failed') setFailed(true);
    else if (how === 'opened') setMine(key, today); // Undo is right there, when I sent nothing after all
  };
  const quiet = (yes: boolean) => quietKept(mine, name, yes).forEach(([each, kept]) => setMine(each, kept));
  const another = next && next.name !== name ? <Button title="Someone else" kind="plain" onPress={() => router.setParams({ name: next.name })} /> : null;

  if (isQuiet(mine, name)) {
    return (
      <>
        <TitleHeading title={name} />
        <DoneLine title={`${first} won’t come up anymore.`} detail={keepOutLine(first)} onUndo={() => quiet(false)} />
        {another}
      </>
    );
  }
  if (on) {
    return (
      <>
        <TitleHeading title={name} />
        <DoneLine title={`I wrote to ${first} ${on === today ? 'today' : `on ${when(on)}`}.`} onUndo={() => setMine(key, null)} />
        {words ? <Said>{words}</Said> : null}
      </>
    );
  }
  return (
    <>
      <TitleHeading title={`Write to ${name}`} sub={lastWrote(read, person, now)} />
      {stopped.length ? (
        <>
          <SectionHeading title="Where we stopped" />
          {stopped.map((turn, i) => (
            <View key={i} style={{ gap: 5 }}>
              <Label>{`${turn.mine ? 'Me' : first}, ${when(turn.day)}`}</Label>
              <Said>{turn.text}</Said>
            </View>
          ))}
        </>
      ) : null}
      <SectionHeading title="My words" />
      <TextInput
        value={typing.words}
        onChangeText={typing.setWords}
        multiline
        placeholder={`Ask ${first} something`}
        placeholderTextColor={c.soft}
        accessibilityLabel={`My words to ${first}`}
        style={[type.body, styles.field, { color: c.ink, backgroundColor: c.field, borderColor: c.soft }]}
      />
      {/* only while there are no words of my own to lose */}
      {begin.length && (!words || begin.includes(words)) ? (
        <View style={styles.chips}>
          {begin.map((each) => (
            <Chip key={each} title={each} on={each === words} onPress={() => typing.setWords(each === words ? '' : each)} />
          ))}
        </View>
      ) : null}
      <Button title="Open my messages with this" icon="message" disabled={!words} onPress={open} />
      <View accessibilityLiveRegion="polite" aria-live="polite">
        <T kind="small" soft>
          {sendLine(failed)}
        </T>
      </View>
      <QuietLink title={`Don’t bring ${first} up`} onPress={() => quiet(true)} />
    </>
  );
}

/** Worked out a moment after the page shows: it reads every chat. */
function OtherTimes({ read }: { read: Read }) {
  const [times, setTimes] = useState<Times | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    const wait = setTimeout(() => setTimes(timesNow(read)), 0);
    return () => clearTimeout(wait);
  }, [read]);
  const words = times && silenceWords(times, read.now);
  if (!times || !words) return null;
  const n = count(times.times.length, 'time');
  return (
    <HowOften words={words.words} count={{ yes: times.sameDay, all: times.times.length }} note={words.note || undefined}>
      <Button title={all ? `Close the ${n}` : `See the ${n}`} kind="quiet" onPress={() => setAll(!all)} />
      {all ? (
        <View style={{ gap: 10 }}>
          {times.times.map((time) => {
            const [who, how] = timeWords(time, read.life.people);
            return (
              <View key={`${time.day} ${time.name}`} accessible accessibilityLabel={`${who}: ${how}`} style={styles.time}>
                <T kind="small">{who}</T>
                <T kind="small" soft>
                  {how}
                </T>
              </View>
            );
          })}
        </View>
      ) : null}
    </HowOften>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 96, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  time: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 16 },
});
