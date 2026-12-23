// A year or a month I handle with care: low on its page, a way to mark it, with a line of my own if I want; and at the
// top of the page, until I choose to open it, only my line, "Open it" and "Not now". The words are chosen for someone
// who lost a person that year.

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { careOf, careValue } from '../../core/chapters.ts';
import { when } from '../../core/dates.ts';
import { mineKey } from '../../core/mine.ts';
import { Button, T } from '../kit';
import { useLife } from '../LifeContext';
import { useTyping } from '../me/typing';
import { useColors } from '../theme';
import { Head } from './rows';

/** "this year" or "this month", for the words below. */
const thisOne = (time: string) => (time.length === 4 ? 'this year' : 'this month');

/** What a page in care shows first: the time, my line, and the choice to open it or leave. Nothing else of the page.
 * `beside`: the page itself isn't in that time, but a talk on it is. */
export function CareGate({ title, time, beside, onOpen }: { title: string; time: string; beside?: boolean; onOpen: () => void }) {
  const { mine } = useLife();
  const care = careOf(mine, time);
  return (
    <View style={{ gap: 18, paddingTop: 8 }}>
      <Head>
        <T kind="title">{title}</T>
      </Head>
      <T style={styles.line}>{beside ? `Something here is from ${when(time)}, which I handle with care.` : care?.line || `I handle ${care && care.time !== time ? 'this year' : thisOne(time)} with care.`}</T>
      <View style={{ gap: 10 }}>
        <Button title="Open it" kind="plain" onPress={onOpen} />
        <Button title="Not now" kind="plain" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/(story)/story'))} />
      </View>
    </View>
  );
}

/**
 * Low on a year's or a month's page: "Handle this year with care", which opens a line to write, right there. Once
 * marked, it says so with my line, and can be changed or undone in the same place. A month inside a year I already
 * handle with care says that instead.
 */
export function CareMark({ time, onMarked }: { time: string; onMarked?: () => void }) {
  const { mine, setMine, source } = useLife();
  const c = useColors();
  const care = careOf(mine, time);
  // my line is kept if I leave before keeping it, and comes back open the next time (ui/me/typing.ts)
  const typing = useTyping('care-typing', time, care?.time === time ? care.line : '', source === 'sample');
  const [writing, setWriting] = useState(false);
  const [closed, setClosed] = useState(false); // kept or put off since what I typed came back
  const line = typing.words;
  const setLine = typing.setWords;
  const which = thisOne(time);
  const stop = () => {
    typing.done();
    setWriting(false);
    setClosed(true);
  };

  if (care && care.time !== time) {
    return (
      <T kind="small" soft style={{ paddingHorizontal: 4 }}>
        {`This is part of ${care.time}, which I handle with care.`}
      </T>
    );
  }

  if (writing || (typing.cameBack && !closed)) {
    const keep = () => {
      setMine(mineKey.care(time), careValue(line));
      stop();
      onMarked?.();
    };
    return (
      <View style={{ gap: 10, paddingHorizontal: 4 }}>
        <Head>
          <T kind="subheading">{`Handle ${which} with care`}</T>
        </Head>
        <T kind="small" soft>
          {`It stays closed until I choose to open it, and doesn't come up by itself in my memories.`}
        </T>
        <TextInput
          style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
          value={line}
          onChangeText={setLine}
          placeholder="A few words of my own, if I want"
          placeholderTextColor={c.soft}
          multiline
          autoFocus
          accessibilityLabel={`A few words of my own about ${which}`}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <View style={{ flexGrow: 1 }}>
            <Button title="Handle with care" kind="plain" onPress={keep} />
          </View>
          <View style={{ flexGrow: 1 }}>
            <Button
              title="Not now"
              kind="quiet"
              onPress={() => {
                stop();
                setLine(care?.time === time ? care.line : '');
              }}
            />
          </View>
        </View>
      </View>
    );
  }

  if (care) {
    return (
      <View style={{ gap: 6, paddingHorizontal: 4 }}>
        <T kind="small" soft>{`I handle ${which} with care.`}</T>
        {care.line ? <T>{care.line}</T> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
          <Button
            title={care.line ? 'Change my words' : 'Add a few words'}
            kind="quiet"
            onPress={() => {
              setLine(care.line);
              setWriting(true);
            }}
          />
          <Button title="Stop handling it with care" kind="quiet" onPress={() => setMine(mineKey.care(time), null)} />
        </View>
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        setLine('');
        setWriting(true);
      }}
      style={{ alignSelf: 'flex-start', paddingHorizontal: 4, paddingVertical: 12, minHeight: 44 }}
    >
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
        {`Handle ${which} with care`}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { fontSize: 22, lineHeight: 30 },
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 64, textAlignVertical: 'top' },
});
