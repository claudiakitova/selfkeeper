// After a long silence: where one person and I stopped, in our own words, a field for mine with a few ways to begin, and the
// button that opens my messages with them. Nothing is sent from here. Under it, how it went the other times I wrote first,
// about everybody and never beside this name. "Don't bring Daniel up" is the same mark as on a person's page. Who can be
// here at all is decided in core/silence.ts.
//
// When my words sound as if I'm in danger, the ways to reach a person now stand under the button (ui/ask/Help.tsx), which stays as
// it is: writing to a friend is the best thing I can do then. My words stay on this phone while I haven't sent them, and are
// forgotten as soon as I have, when I empty the field and when I don't want this name to come up.

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, TextInput, View } from 'react-native';

import { inDanger } from '../../../core/ahead-me.ts';
import { timesNow, type Read } from '../../../core/ahead-people.ts';
import { comesUp, setComesUp } from '../../../core/comesup.ts';
import { helpWords, hurtBy, urgent } from '../../../core/danger.ts';
import type { Person } from '../../../core/life.ts';
import { mineKey, said } from '../../../core/mine.ts';
import { saidWhen } from '../../../core/noday.ts';
import { isGone, isQuiet, quietKept } from '../../../core/people.ts';
import { shortName } from '../../../core/person.ts';
import { maybeGone } from '../../../core/same.ts';
import { hideWriting, lastWrote, notSuggested, openings, silenceWords, silentToday, timeWords, whereWeStopped, type Times } from '../../../core/silence.ts';
import { keepOutLine } from '../../../core/today.ts';
import { DidISend, DoneLine, HowOften, Said } from '../../../ui/ahead/parts';
import { openMessages, sendLine, usePeopleAhead } from '../../../ui/ahead/waiting';
import { Help } from '../../../ui/ask/Help';
import { langOf } from '../../../ui/ask/say';
import { goTo } from '../../../ui/go';
import { Button, Chip, Screen, T } from '../../../ui/kit';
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
      {person ? <Letter key={person.name} read={read} person={person} /> : <Nobody />}
      <OtherTimes read={read} />
    </Screen>
  );
}

function Nobody() {
  return (
    <>
      <T>There is nobody to suggest now.</T>
      <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
    </>
  );
}

const PAUSE = 700; // milliseconds after the last letter
/** Whether my words sound as if I'm in danger. Looked at when I pause: it takes a while, and must never hold up a letter. */
function useDanger(words: string): boolean {
  const { mine } = useLife();
  const [danger, setDanger] = useState(false);
  useEffect(() => {
    const wait = setTimeout(() => setDanger(words !== '' && inDanger(words, 'other', mine)), words ? PAUSE : 0);
    return () => clearTimeout(wait);
  }, [words, mine]);
  const calm = danger ? helpWords(langOf(words) === 'ru').calm : '';
  useEffect(() => {
    if (calm) AccessibilityInfo.announceForAccessibility(calm); // it comes under the button, where nobody listens for it
  }, [calm]);
  return danger;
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
  const [asking, setAsking] = useState(false); // whether I sent it, where the phone doesn't say
  const stopped = useMemo(() => whereWeStopped(read, name), [read, name]);
  const begin = useMemo(() => openings(read, person), [read, person]);
  const next = useMemo(() => silentToday(read, today), [read, today]);
  const [sent, setSent] = useState(''); // what I wrote just now: here until I leave the page, and nowhere else
  const words = typing.words.trim();
  const on = said(mine, key);
  const hidden = hideWriting(name, first, today);
  const offKey = mineKey.part(hidden.kind, hidden.id, hidden.part);
  const off = notSuggested(mine, name);
  const danger = useDanger(words || sent);
  const help = danger ? <Help writing lang={langOf(words || sent)} hurt={hurtBy(words || sent)} now={urgent(words || sent)} /> : null;

  const open = async () => {
    setFailed(false);
    const how = await openMessages(words);
    if (how === 'failed') setFailed(true);
    else if (how === 'unsure') setAsking(true);
    else if (how === 'opened') wrote();
  };
  const wrote = () => {
    setAsking(false);
    setMine(key, today); // Undo is right there, when I sent nothing after all
    forget();
  };
  /** Takes my words off the phone. The way back has them while I'm on this page. */
  const forget = () => {
    setSent(words);
    typing.setWords('');
    typing.done();
  };
  const back = () => {
    if (sent) typing.setWords(sent);
    setSent('');
  };
  const quiet = (yes: boolean) => {
    quietKept(mine, name, yes).forEach(([each, kept]) => setMine(each, kept));
    if (yes) forget();
    else back();
  };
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
        <DoneLine title={`I wrote to ${first} ${on === today ? 'today' : `on ${saidWhen(on, today)}`}.`} detail={sent ? 'My words aren’t kept here. I see them until I leave this page.' : undefined} onUndo={() => (back(), setMine(key, null))} />
        {sent ? <Said>{sent}</Said> : null}
        {help}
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
              <T kind="small" soft>{`${turn.mine ? 'Me' : first}, ${saidWhen(turn.day, today)}`}</T>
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
      {asking && words ? (
        <DidISend onYes={wrote} onNo={() => setAsking(false)} />
      ) : (
        <>
          <Button title="Open my messages with this" icon="message" disabled={!words} onPress={open} />
          <View accessibilityLiveRegion="polite" aria-live="polite">
            <T kind="small" soft>
              {sendLine(failed)}
            </T>
          </View>
        </>
      )}
      {help}
      {off ? (
        <DoneLine title={hidden.title} detail={hidden.detail} onUndo={() => setMine(offKey, null)} also={comesUp(mine, 'people') ? { title: 'Don’t suggest writing to anyone', go: () => setMine(...setComesUp('people', false)) } : undefined} />
      ) : (
        <QuietLink strong title={`Don’t ask me to write to ${first}`} onPress={() => setMine(offKey, today)} />
      )}
      <QuietLink strong title={`Don’t bring ${first} up`} onPress={() => quiet(true)} />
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
  const answered = times.times.filter(({ after }) => after !== null); // no name stands beside "no answer"
  return (
    <HowOften words={words.words} count={{ yes: times.sameDay, all: times.times.length }} note={words.note || undefined}>
      <Button title={all ? 'Show fewer' : `Show all ${answered.length} answers`} kind="quiet" onPress={() => setAll(!all)} />
      {all ? (
        <View style={{ gap: 10 }}>
          {answered.map((time) => {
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
