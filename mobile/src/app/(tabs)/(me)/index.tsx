// Me: the first page, and the one the app opens on. Who I am in a few lines, one button to ask myself with a question
// ready under it, a quiet way in for a hard day, and an open notebook: this week in another year on the left, today on
// the right (ui/me/notebook.tsx). Under it the way to the rest of today, to how I think and to what made me well.
// Adding, what is in and what is kept are behind one button at the top, "My data", with a dot when something there
// waits for me; settings have their own beside it. My 2027 leads My story, and something good is on the page for a hard
// day. No numbers here. On a day that belongs to someone I marked gone the page is quiet: no memory, no question, one
// calm line (core/me.ts: meToday). The memory and that check are worked out a moment after Me shows, and their page is
// there from the start, so nothing moves under my thumb.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { calledMe, meToday, myName, quietLine, todayRow, topNumbers } from '../../../core/me.ts';
import { comesUp, setDayOff } from '../../../core/comesup.ts';
import type { Mine } from '../../../core/mine.ts';
import { wroteAnything } from '../../../core/mywords.ts';
import { nextPlans } from '../../../core/phone.ts';
import { SAMPLE_PERSON, SAMPLE_WORDS } from '../../../core/sample.ts';
import { myMessages } from '../../../core/said.ts';
import { anyoneGone, memoryWords, quietDays } from '../../../core/thisday.ts';
import { dateLabel, memories, upcoming, type Coming, type MemoryCard } from '../../../core/today.ts';
import { undatedLine } from '../../../core/undated.ts';
import { yearEnd } from '../../../core/yearend.ts';
import { AheadOfMe } from '../../../ui/ahead/me';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Icon, Pill, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { EmptyLine, MyLines } from '../../../ui/me/about';
import { useNewer } from '../../../ui/me/newer';
import { Notebook } from '../../../ui/me/notebook';
import { useLargeText } from '../../../ui/me/parts';
import { useReadyQuestion } from '../../../ui/me/questions';
import { useTyping } from '../../../ui/me/typing';
import { useColors } from '../../../ui/theme';
import { datesOf, nearDates } from '../../../ui/today/dates';
import { useNow } from '../../../ui/useNow';
import { clock } from '../../../ui/usePhone';

export default function Me() {
  const { source, life, photos, files, ends, me, today, myNameTyped, changePrefs, mine, checklist, canReadPhotos, canAddFiles, ownLife, startMyOwn, phone, usesPhotos, access } = useLife();
  const sample = source === 'sample';
  const c = useColors();
  const large = useLargeText();
  // a list of books or shows without a date is something to ask about too, also once I've dated every one of them
  const hasData = topNumbers(life, 0).length > 0 || !!undatedLine(files);
  // Ask has something to answer from once there is a word of mine; the way to add my photos stays until they or my chats are in,
  // also after my first note, unless I said not my photos
  const hasWords = hasData || !!life?.months.size || wroteAnything(mine, today);
  const bare = !!life && !life.photos && !life.messages && !(hasWords && checklist.photos?.status === 'skip');
  const name = sample ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
  const called = calledMe(sample ? '' : myNameTyped, name ?? '', files.me);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  // who is gone or quiet, the times in care and my lines about other days, as one string: typing my line about today
  // sets nothing off again
  const wordsKey = memoryWords(mine, today);
  const words = useMemo(() => JSON.parse(wordsKey) as Mine, [wordsKey]);
  const gone = anyoneGone(words);
  const key = `${today}\n${wordsKey}`;
  // the memory, and whether today is a quiet day: that needs the birthdays, which read every line
  const [told, setTold] = useState<{ key: string; cards: MemoryCard[]; quiet: string[] } | null>(null);
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => {
      const cards = comesUp(words, 'memories') ? memories(life, today, placeOf, files.replies, words).cards : [];
      const quiet = gone ? quietDays(life, today, words, [], datesOf(life, today, files), ends).map((day) => day.name) : [];
      setTold({ key, cards, quiet });
    }, 0);
    return () => clearTimeout(wait);
  }, [life, today, placeOf, files, ends, gone, words, key]);
  const ready = told?.key === key ? told : null;
  const shows = meToday(gone, ready ? ready.quiet : null, ready ? ready.cards[0] ?? null : undefined);
  // what the row to Today says is behind it, once the page has settled
  const [near, setNear] = useState<{ key: string; soon: Coming | null; ending: string | null } | null>(null);
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => {
      const soon = comesUp(words, 'dates') ? (upcoming(life, today, 1, myMessages(files), files.me, nearDates(life, today, files), words)[0] ?? null) : null;
      setNear({ key, soon, ending: yearEnd(life, files, words, today, (id) => photos.get(id))?.year ?? null });
    }, 50);
    return () => clearTimeout(wait);
  }, [life, today, files, photos, words, key]);
  const time = useNow();
  const plan = useMemo(() => (sample ? null : nextPlans(phone.next, time, words, clock).plans[0] ?? null), [sample, phone, time, words]);
  const row = todayRow({ plan, soon: near?.key === key ? near.soon : null, ending: near?.key === key ? near.ending : null, years: !!ready?.cards.length, question: comesUp(mine, 'questions') });
  const { notThis, drop, next } = useNotThis();
  const [naming, setNaming] = useState(false);
  const { question, tapped } = useReadyQuestion();
  const { copy, old } = useNewer();
  const waits = !!copy || !!old || (!sample && usesPhotos && access === 'limited' && checklist.photos?.status !== 'skip');

  return (
    <Screen tab>
      <View style={[styles.top, large && { flexDirection: 'column', alignItems: 'flex-start' }]}>
        <T kind="small" soft style={{ flex: large ? undefined : 1, fontWeight: '600' }}>
          {dateLabel(today)}
        </T>
        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={waits ? 'My data. Something there waits for me' : 'My data'}
            accessibilityHint="Adding, what is in, and what is kept"
            onPress={() => goTo('/data')}
            style={({ pressed }) => [styles.round, { backgroundColor: c.card, boxShadow: c.shadow, opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name="lock" size={15} color={c.ink} />
            <T kind="small" style={{ fontWeight: '600' }}>
              My data
            </T>
            {waits ? <View style={[styles.dot, { backgroundColor: c.accent }]} /> : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settings"
            onPress={() => goTo('/settings')}
            style={({ pressed }) => [styles.round, styles.gear, { backgroundColor: c.card, boxShadow: c.shadow, opacity: pressed ? 0.75 : 1 }]}
          >
            <Icon name="gear" size={20} color={c.ink} />
          </Pressable>
        </View>
      </View>
      <View style={{ gap: 2 }}>
        {name && !naming ? (
          <Pressable accessibilityRole="header" accessibilityLabel={`I'm ${called}`} accessibilityHint={sample ? undefined : 'Opens it, to change what I’m called'} disabled={sample} onPress={() => setNaming(true)}>
            <T kind="title">{`I'm ${called}`}</T>
          </Pressable>
        ) : naming ? (
          <NameLine sample={sample} start={called} onKeep={(typed) => (typed ? changePrefs({ name: typed }) : undefined, setNaming(false))} />
        ) : (
          <T kind="title" header>
            This is me
          </T>
        )}
        <T kind="small" soft>
          It&apos;s my digital self
        </T>
        {sample ? (
          <T kind="small" soft>
            {SAMPLE_WORDS}
          </T>
        ) : name || naming ? null : (
          // the introduction says "you"; from here on it is "I", and "I'm Anna" makes that plain by itself
          <T kind="small" soft>
            In the app, “I” is you
          </T>
        )}
      </View>
      {sample && (canReadPhotos || canAddFiles || ownLife) ? <Button title={ownLife ? 'Back to my own life' : 'Start with my own data'} kind="plain" onPress={startMyOwn} /> : null}
      <MyLines naming={name || naming ? null : <NameLine sample={sample} onKeep={(typed) => (typed ? changePrefs({ name: typed }) : undefined)} />} />

      {hasWords ? <AskMyself question={shows.question && hasData ? question : undefined} onTapped={tapped} /> : null}
      {bare ? (
        <Card tint="accent">
          <T kind="subheading">No photos or chats yet</T>
          <T kind="small">My digital self is made from what I already have: photos, chats, posts and music. One at a time is enough.</T>
          <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
        </Card>
      ) : null}
      <HardDay />
      {/* a line about today, a question for me and what is ahead need nothing of mine to be in: on the first evening they are what I
          can already do */}
      <AheadOfMe quiet={!shows.question}>
        <Notebook key={key} cards={shows.row === 'wait' ? null : ready?.cards ?? null} quiet={shows.row === 'quiet' && ready ? quietLine(ready.quiet) : null} today={today} sample={sample} placeOf={placeOf} alone={!comesUp(mine, 'memories')} notThis={notThis} onNotThis={drop} onNext={next} />
      </AheadOfMe>
      <Group>
        {shows.row !== 'quiet' ? <Row icon="calendar" tint="calendar" title="Today" detail={row} onPress={() => goTo('/today')} /> : null}
        <Row icon="diary" tint="note" title="How I think" detail="My big choices, in my own words" onPress={() => goTo('/think')} />
        <Row icon="heart" tint="mood" title="What made me well" detail={files.moods.size ? 'My best and lowest months' : 'From a mood diary, once I add one'} onPress={() => goTo('/well')} last />
      </Group>
    </Screen>
  );
}

/** The memory I hid just now: its place has the way back until I leave Me. */
function useNotThis() {
  const { setMine } = useLife();
  const [notThis, setNotThis] = useState<string | null>(null);
  useFocusEffect(useCallback(() => () => setNotThis(null), []));
  const drop = (day: string | null) => {
    const at = day ?? notThis;
    if (at) setMine(...setDayOff(at, day !== null));
    setNotThis(day);
  };
  return { notThis, drop, next: () => setNotThis(null) };
}

/** The one place for asking on this page: a button that opens Ask, and under it one question that is ready to tap. */
function AskMyself({ question, onTapped }: { question: string | undefined; /** another one stands there when I come back */ onTapped: (question: string) => void }) {
  const c = useColors();
  return (
    <View style={[styles.ask, { backgroundColor: c.accent }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Ask myself" accessibilityHint="Opens a place to type or say a question" onPress={() => goTo('/ask')} style={({ pressed }) => [styles.askRow, { opacity: pressed ? 0.75 : 1 }]}>
        <T kind="subheading" style={{ flex: 1, color: c.onAccent }}>
          Ask myself
        </T>
        <View style={[styles.go, { backgroundColor: c.onAccent }]}>
          <Icon name="search" size={19} color={c.accent} />
        </View>
      </Pressable>
      {question ? (
        <Pressable accessibilityRole="button" onPress={() => (goTo({ pathname: '/ask', params: { q: question } }), onTapped(question))} style={({ pressed }) => [styles.askRow, styles.ready, { borderTopColor: c.onAccent, opacity: pressed ? 0.75 : 1 }]}>
          <T style={{ flex: 1, color: c.onAccent }}>{question}</T>
          <Icon name="chevron" size={14} color={c.onAccent} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** A quiet way in for a day when memory or energy is low. */
function HardDay() {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Who I am, who to call, something good, my notes to myself"
      onPress={() => goTo('/hard')}
      style={({ pressed }) => [styles.hard, { backgroundColor: c.field, opacity: pressed ? 0.75 : 1 }]}
    >
      <Icon name="heart" size={17} color={c.ink} />
      <T style={{ fontWeight: '600', flexShrink: 1 }}>I&apos;m having a hard day</T>
    </Pressable>
  );
}

/** My name, typed right here when Selfkeeper doesn't know it; what I typed is kept if I leave before Done. */
/** My name to type: an empty line until I tap it, or, with `start`, the name as it is, open to change. "" keeps what was there. */
function NameLine({ sample, start, onKeep }: { sample: boolean; start?: string; onKeep: (name: string) => void }) {
  const c = useColors();
  const [open, setOpen] = useState(start !== undefined);
  const { words, setWords, cameBack, done } = useTyping('me-typing', 'name', start ?? '', sample);
  if (!open && !cameBack) return <EmptyLine words="My name is" onPress={() => setOpen(true)} />;
  const keep = () => {
    onKeep(words.trim());
    done();
    setOpen(false);
  };
  return (
    <View style={[styles.name, { borderBottomColor: c.accent }]}>
      <TextInput
        autoFocus
        value={words}
        onChangeText={setWords}
        placeholder="My name"
        placeholderTextColor={c.soft}
        accessibilityLabel="My name"
        returnKeyType="done"
        onSubmitEditing={keep}
        style={{ flex: 1, minHeight: 48, fontSize: 17, color: c.ink }}
      />
      <Pill title="Done" onPress={keep} />
    </View>
  );
}

const styles = StyleSheet.create({
  // with large text the buttons go under the date
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  round: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 22, paddingHorizontal: 16, flexShrink: 1 },
  gear: { width: 44, height: 44, paddingHorizontal: 0, justifyContent: 'center', flexShrink: 0 },
  // on the edge of the button, so it takes no room from the words
  dot: { position: 'absolute', top: 1, right: 7, width: 10, height: 10, borderRadius: 5 },
  ask: { borderRadius: 26, borderCurve: 'continuous', paddingLeft: 20, paddingRight: 10 },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  ready: { borderTopWidth: StyleSheet.hairlineWidth, minHeight: 48, paddingRight: 12 },
  go: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  hard: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', minHeight: 46, borderRadius: 23, paddingHorizontal: 18, paddingVertical: 8, maxWidth: '100%' },
  name: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, paddingBottom: 4 },
});
