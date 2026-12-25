// A story I named: every day it was told in the words this phone keeps, the latest first, with who told it to whom and how it
// begins, so the page reads like the story itself. A tap on a day opens the words whole. A day that isn't the story comes off, with
// Undo in its place, and can come back later from "What I took off this list". /told/new is the field to name one, with the stories I
// have. How they are found, and
// which of them stand only on their own page, is in core/retold.ts.
//
// The field looks for danger like every other one (ui/ahead/writing.tsx: Write). A name kept after the ways to get help is my words,
// "I'm having a hard day" and "Remove it", and nothing else.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { when } from '../../../../core/dates.ts';
import { forgetIt, heldBack, keptWords, LONG, manyWords, nameIt, notThatDay, sayAgain, sayer, tidy, timesWords, whoTold, type Story, type TheDay } from '../../../../core/retold.ts';
import { useStories, type MyOwn } from '../../../../ui/ahead/looking';
import { DoneLine, RemovedRow, Said, UNDO_UNTIL } from '../../../../ui/ahead/parts';
import { Write } from '../../../../ui/ahead/writing';
import { goTo } from '../../../../ui/go';
import { Button, Card, Group, Icon, Row, Screen, T } from '../../../../ui/kit';
import { newId, useLife } from '../../../../ui/LifeContext';
import { Fold, Section } from '../../../../ui/me/parts';
import { Head } from '../../../../ui/story/rows';
import { useColors } from '../../../../ui/theme';

const FIRST = 5; // days shown before "Show all 9"

export default function ToldPage() {
  const { story: id = '' } = useLocalSearchParams<{ story: string }>();
  const { files, setMine } = useLife();
  const { stories, day } = useStories();
  const [gone, setGone] = useState<Story | null>(null); // the one I just removed
  const one = stories?.find(({ story }) => story.id === id);
  const write = (marks: [key: string, words: string][]) => {
    for (const [key, words] of marks) setMine(key, words);
  };
  const others = stories?.filter(({ story }) => story.id !== id) ?? [];
  const [listed, apart] = [others.filter(({ here }) => !here), others.filter(({ here }) => here)];
  const remove = (story: Story) => {
    setGone(story);
    write(forgetIt(story.id));
  };
  const held = one !== undefined && heldBack(one.story);
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: one ? 'A story we tell' : 'Stories we tell' }} />
      {!stories ? <T soft>Looking through my messages…</T> : null}
      {one && held ? <OnlyKept story={one.story} onRemove={() => remove(one.story)} /> : null}
      {one && !held ? <Told key={id} one={one} /> : null}
      {gone && !one ? <DoneLine title="I removed it." detail={`The messages stay as they are. ${UNDO_UNTIL}`} onUndo={() => { write(sayAgain(gone)); setGone(null); }} /> : null}
      {stories && (id === 'new' || !one) ? <NameOne today={day} open={id === 'new'} /> : null}
      {one && !held ? (
        <T kind="small" soft>
          {keptWords(files)}
        </T>
      ) : null}
      {listed.length && !held ? (
        <>
          <Section>{one ? 'Other stories' : 'My stories'}</Section>
          <Stories all={listed} />
        </>
      ) : null}
      {apart.length && !one ? (
        <Fold title="Kept apart" detail="Only here, never on My story" icon="lock" tint="plain">
          <Stories all={apart} />
        </Fold>
      ) : null}
      {one && !held ? (
        <View style={{ gap: 4 }}>
          <Button title="Name another story" icon="plus" kind="plain" onPress={() => goTo({ pathname: '/told/[story]', params: { story: 'new' } })} />
          <Button title="Remove this story" label={`Remove “${one.story.name}”`} kind="quiet" onPress={() => remove(one.story)} />
        </View>
      ) : null}
    </Screen>
  );
}

function Stories({ all }: { all: MyOwn[] }) {
  return (
    <Group>
      {all.map(({ story, times }, i) => (
        <Row key={story.id} title={story.name} detail={heldBack(story) ? undefined : timesWords(times)} last={i === all.length - 1} onPress={() => goTo({ pathname: '/told/[story]', params: { story: story.id } })} />
      ))}
    </Group>
  );
}

const Name = ({ story }: { story: Story }) => (
  <Head>
    <T kind={story.name.length > LONG ? 'heading' : 'display'}>{story.name}</T>
  </Head>
);

/** A name that may mean I'm in danger: it is kept, and nothing is looked for, counted or said about it. */
function OnlyKept({ story, onRemove }: { story: Story; onRemove: () => void }) {
  return (
    <>
      <Name story={story} />
      <T soft>It stands only here, never on My story.</T>
      <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} />
      <Button title="Remove it" kind="quiet" onPress={onRemove} />
    </>
  );
}

/** The story: its name, how often and since when, and its days. */
function Told({ one: { story, times, here } }: { one: MyOwn }) {
  const { life, setMine } = useLife();
  const c = useColors();
  const people = life?.people ?? [];
  const { days, off, left, often } = times;
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(days[0]?.day ?? null); // the latest one is open: the words are what this is about
  const [just, setJust] = useState<string[]>([]); // the days I took off since I came: each stays in its place, with Undo
  const rows = [...days, ...off.filter(({ day }) => just.includes(day))].sort((a, b) => (a.day < b.day ? 1 : -1));
  const shown = all ? rows : rows.slice(0, FIRST);
  const before = off.filter(({ day }) => !just.includes(day));
  const takeOff = (day: string, away: boolean) => {
    const [key, words] = notThatDay(story, day, away);
    setMine(key, words);
    setJust(away ? [...just, day] : just.filter((one) => one !== day));
    if (!away) AccessibilityInfo.announceForAccessibility('Back on the list.');
  };
  const whose = (told: TheDay['told']) => [...new Set(told.map((one) => whoTold(one, people)))].join('. ');
  const row = ({ day, told }: TheDay, last: boolean) => (
    <Day key={day} day={when(day)} who={whose(told)} begins={told[0]?.lines[0]?.text ?? ''} open={open === day} last={last} onPress={() => setOpen(open === day ? null : day)}>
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
        <Button title="Take it off this list" label={`Take ${when(day)} off this list`} kind="quiet" onPress={() => takeOff(day, true)} />
      </View>
    </Day>
  );
  return (
    <>
      <View style={{ gap: 4 }}>
        <Name story={story} />
        <T soft>{`${timesWords(times)}.`}</T>
        {!days.length ? <T soft>When it’s told in a message I add, it shows up here.</T> : null}
        {!days.length && !left && manyWords(story.name) ? <T soft>A name with one or two words finds more.</T> : null}
        {often ? <T soft>One more word would find the story itself. I can name it again with two.</T> : null}
      </View>
      {rows.length && !often ? (
        <Group>
          {shown.map((one, i) =>
            just.includes(one.day) ? (
              <RemovedRow key={one.day} title={`${when(one.day)} is off this list.`} last={i === shown.length - 1} onUndo={() => takeOff(one.day, false)} />
            ) : (
              row(one, i === shown.length - 1)
            ),
          )}
        </Group>
      ) : null}
      {rows.length > FIRST && !often ? <Button title={all ? 'Show fewer' : `Show all ${rows.length - just.length}`} kind="quiet" onPress={() => setAll(!all)} /> : null}
      {before.length && !often ? (
        <Fold title="What I took off this list" detail={before.length === 1 ? '1 day' : `${before.length} days`} icon="note" tint="plain">
          <Group>
            {before.map(({ day, told }, i) => (
              <Row key={day} title={begins(told[0]?.lines[0]?.text ?? '')} detail={`${when(day)} · ${whose(told)}`} right={<T style={{ color: c.accent, fontWeight: '600' }}>Bring back</T>} arrow={false} last={i === before.length - 1} onPress={() => takeOff(day, false)} />
            ))}
          </Group>
        </Fold>
      ) : null}
      {here ? (
        <T kind="small" soft>
          This one stands only here, never on My story.
        </T>
      ) : null}
      {left ? (
        <Card>
          <T kind="small" soft>
            Some of it is with someone or from a time I keep apart, so it isn’t on this page. Ask finds it.
          </T>
          <Button title="Ask about it" kind="quiet" onPress={() => goTo({ pathname: '/ask', params: { q: story.name } })} />
        </Card>
      ) : null}
    </>
  );
}

const begins = (text: string) => (text.length > 90 ? `${text.slice(0, 88).trim()}…` : text);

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
  const { files, setMine } = useLife();
  const keep = (words: string, risky: boolean) => {
    if (!tidy(words)) return;
    Keyboard.dismiss();
    const id = newId();
    for (const [key, said] of nameIt(id, words, today, risky)) setMine(key, said);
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
        <Write typing="story:new" field="other" label="What we call it" placeholder="The lost keys" button="Find it" anyway="Keep it all the same" onKeep={keep} />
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
});
