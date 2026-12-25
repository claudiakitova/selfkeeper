// A story I named: every day it was told in the words this phone keeps, the latest first, with who told it to whom and
// how it begins, so the page reads like the story itself. A tap on a day opens the words whole. A line that isn't the story comes off, and the name comes off too; both have
// Undo here. /told/new is the field to name one, with the stories I have. How they are found is in core/retold.ts.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { when } from '../../../../core/dates.ts';
import { forgetIt, keptWords, LONGEST, nameIt, notThatDay, sayAgain, sayer, tidy, timesWords, whoTold, type Story, type Times } from '../../../../core/retold.ts';
import { useStories } from '../../../../ui/ahead/looking';
import { DoneLine, Said } from '../../../../ui/ahead/parts';
import { goTo } from '../../../../ui/go';
import { Button, Card, Group, Icon, Row, Screen, T } from '../../../../ui/kit';
import { newId, useLife } from '../../../../ui/LifeContext';
import { Section } from '../../../../ui/me/parts';
import { useTyping } from '../../../../ui/me/typing';
import { Head } from '../../../../ui/story/rows';
import { useColors } from '../../../../ui/theme';

const FIRST = 5; // days shown before "See all 9"

export default function ToldPage() {
  const { story: id = '' } = useLocalSearchParams<{ story: string }>();
  const { files, setMine } = useLife();
  const { stories, day } = useStories();
  const [gone, setGone] = useState<Story | null>(null); // the one whose name I just took off
  const one = stories?.find(({ story }) => story.id === id);
  const write = (marks: [key: string, words: string][]) => {
    for (const [key, words] of marks) setMine(key, words);
  };
  const others = stories?.filter(({ story }) => story.id !== id) ?? [];
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: one ? 'A story we tell' : 'Stories we tell' }} />
      {!stories ? <T soft>Looking through my messages…</T> : null}
      {one ? <Told key={id} story={one.story} times={one.times} /> : null}
      {gone && !one ? <DoneLine title={`“${gone.name}” isn't a story here any more.`} detail="The messages stay as they are." onUndo={() => { write(sayAgain(gone)); setGone(null); }} /> : null}
      {stories && (id === 'new' || !one) ? <NameOne today={day} open={id === 'new'} /> : null}
      {one ? (
        <T kind="small" soft>
          {keptWords(files)}
        </T>
      ) : null}
      {others.length ? (
        <>
          <Section>{one ? 'Other stories' : 'My stories'}</Section>
          <Group>
            {others.map(({ story, times }, i) => (
              <Row key={story.id} title={story.name} detail={timesWords(times)} last={i === others.length - 1} onPress={() => goTo({ pathname: '/told/[story]', params: { story: story.id } })} />
            ))}
          </Group>
        </>
      ) : null}
      {one ? (
        <View>
          <Button title="Name another story" kind="quiet" onPress={() => goTo({ pathname: '/told/[story]', params: { story: 'new' } })} />
          <Button
            title="Take this name off"
            kind="quiet"
            onPress={() => {
              setGone(one.story);
              write(forgetIt(id));
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

/** The story: its name, how often and since when, and its days. */
function Told({ story, times }: { story: Story; times: Times }) {
  const { life, setMine } = useLife();
  const people = life?.people ?? [];
  const { days, left, often } = times;
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(days[0]?.day ?? null); // the latest one is open: the words are what this is about
  const [off, setOff] = useState<string | null>(null); // the day I just took off
  const shown = all ? days : days.slice(0, FIRST);
  const takeOff = (day: string, away: boolean) => {
    const [key, words] = notThatDay(story, day, away);
    setMine(key, words);
    setOff(away ? day : null);
    AccessibilityInfo.announceForAccessibility(away ? 'Taken off.' : 'Back on the list.');
  };
  return (
    <>
      <View style={{ gap: 4 }}>
        <Head>
          <T kind="display">{story.name}</T>
        </Head>
        <T soft>{`${timesWords(times)}.`}</T>
        {!days.length ? <T soft>{"When it's told in a message I add, it shows up here."}</T> : null}
        {often ? <T soft>One more word would find the story itself. I can name it again with two.</T> : null}
      </View>
      {off ? <DoneLine title={`${when(off)} is off the list.`} onUndo={() => takeOff(off, false)} /> : null}
      {days.length && !often ? (
        <Group>
          {shown.map(({ day, told }, i) => (
            <Day key={day} day={when(day)} who={[...new Set(told.map((one) => whoTold(one, people)))].join('. ')} begins={told[0]?.lines[0]?.text ?? ''} open={open === day} last={i === shown.length - 1} onPress={() => setOpen(open === day ? null : day)}>
              {told.map((one, n) => (
                <View key={n} style={{ gap: 6 }}>
                  {one.lines.map((line, k) => (
                    <View key={k} style={{ gap: 3 }}>
                      {one.where ? null : (
                        <T kind="tiny" soft>
                          {sayer(line.by, people)}
                        </T>
                      )}
                      <Said>{line.text}</Said>
                    </View>
                  ))}
                </View>
              ))}
              <View style={styles.under}>
                {day.length === 10 ? <Button title="Open that day" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day } })} /> : null}
                <Button title="This isn't the story" kind="quiet" onPress={() => takeOff(day, true)} />
              </View>
            </Day>
          ))}
        </Group>
      ) : null}
      {days.length > FIRST && !often ? <Button title={all ? 'Show fewer' : `See all ${days.length}`} kind="quiet" onPress={() => setAll(!all)} /> : null}
      {left ? (
        <Card>
          <T kind="small" soft>
            Some of it is with someone or from a time I keep apart, so it isn&apos;t on this page. Ask finds it.
          </T>
          <Button title="Ask about it" kind="quiet" onPress={() => goTo({ pathname: '/ask', params: { q: story.name } })} />
        </Card>
      ) : null}
    </>
  );
}

/** One day of it, that opens in place. */
function Day({ day, who, begins, open, last, onPress, children }: { day: string; who: string; begins: string; open: boolean; last: boolean; onPress: () => void; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={{ borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${day}. ${who}.${open ? '' : ` ${begins}`}`}
        onPress={onPress}
        style={({ pressed }) => [styles.day, { backgroundColor: pressed ? c.field : 'transparent' }]}
      >
        <View style={{ flex: 1, gap: 1 }}>
          <T kind="small" soft>
            {`${day} · ${who}`}
          </T>
          {open || !begins ? null : <T lines={2}>{begins}</T>}
        </View>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={13} color={c.faint} />
        </View>
      </Pressable>
      {open ? <View style={styles.words}>{children}</View> : null}
    </View>
  );
}

/** The field: a name, and the phone looks for it. */
function NameOne({ today, open }: { today: string; open: boolean }) {
  const { files, setMine, source } = useLife();
  const c = useColors();
  const { words, setWords, done } = useTyping('told-typing', 'new', '', source === 'sample');
  const name = tidy(words);
  const find = () => {
    if (!name) return;
    Keyboard.dismiss();
    const id = newId();
    for (const [key, said] of nameIt(id, name, today)) setMine(key, said);
    done();
    if (open) router.setParams({ story: id });
    else router.replace({ pathname: '/told/[story]', params: { story: id } });
  };
  return (
    <>
      <Card>
        <Head>
          <T kind="heading">Name a story we tell</T>
        </Head>
        <T kind="small" soft>
          I give it a name, and the phone finds every day it was told.
        </T>
        <TextInput
          value={words}
          onChangeText={setWords}
          placeholder="What we call it, like “the canoe”"
          placeholderTextColor={c.soft}
          accessibilityLabel="What we call it"
          maxLength={LONGEST}
          returnKeyType="search"
          onSubmitEditing={find}
          style={[styles.field, { color: c.ink, backgroundColor: c.field }]}
        />
        <Button title="Find it" disabled={!name} onPress={find} />
      </Card>
      <T kind="small" soft>
        {keptWords(files)}
      </T>
    </>
  );
}

const styles = StyleSheet.create({
  day: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10 },
  words: { paddingHorizontal: 16, paddingBottom: 6, gap: 14 },
  under: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  field: { fontSize: 17, minHeight: 48, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14, paddingVertical: 11 },
});
