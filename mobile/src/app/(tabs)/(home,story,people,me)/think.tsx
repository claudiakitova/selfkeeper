// How I think: my big choices, each with what I wrote around it about why, and what I say matters to me, in my own
// words (src/core/think.ts; think.py on a computer). Only quotes, each with its date and where it's from; every one opens
// its month. A quote already shown with a choice isn't shown again under what matters to me.

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { records } from '../../../core/ask.ts';
import { when } from '../../../core/dates.ts';
import { thinking, type Choice, type Quote } from '../../../core/think.ts';
import { Button, Card, Group, Icon, IconTile, Label, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Loading } from '../../../ui/start';
import { useColors, type Hue } from '../../../ui/theme';

const LOOK: Record<string, [IconName, Hue]> = {
  'my note': ['note', 'note'],
  diary: ['diary', 'note'],
  LinkedIn: ['work', 'work'],
  comment: ['post', 'post'],
  'Keep note': ['note', 'note'],
};

/** The same words from the same day: a quote that's already on the screen. */
const same = (a: Quote, b: Quote) => a.day === b.day && a.text.trim() === b.text.trim();

const open = (day: string) => router.push(day.length >= 7 ? `/month/${day.slice(0, 7)}` : `/year/${day}`);

export default function Think() {
  const { life, files, notes } = useLife();
  const mind = useMemo(() => (life ? thinking(records(files, life, notes, false)) : null), [life, files, notes]);
  if (!life || !mind) return <Loading />;
  const shown = mind.choices.flatMap((choice) => [choice, ...choice.why]);
  const values = mind.values.filter((quote) => !shown.some((other) => same(quote, other)));
  return (
    <Screen padTop={false}>
      <T soft>What I value and how I made my big choices, in my own words: from my notes, diary and posts.</T>
      {!mind.choices.length && !mind.values.length ? (
        <Card>
          <T kind="subheading">Nothing here yet</T>
          <T kind="small" soft>
            When my notes, diary or posts say what I chose or what matters to me, those words show here. Add a note for a
            move, a job or a decision, in my own words.
          </T>
        </Card>
      ) : null}
      {mind.choices.length ? (
        <>
          <Label>My big choices</Label>
          <Group>
            {mind.choices.map((choice, i) => (
              <ChoiceLine key={`${choice.day}${choice.text}`} choice={choice} last={i === mind.choices.length - 1} />
            ))}
          </Group>
        </>
      ) : null}
      {values.length ? (
        <>
          <Label>What matters to me</Label>
          <Quotes quotes={values} />
        </>
      ) : null}
    </Screen>
  );
}

/** A choice: its date and my words for it, then what I wrote around it about why. It opens its month. */
function ChoiceLine({ choice, last }: { choice: Choice; last: boolean }) {
  const c = useColors();
  const [icon, tint] = LOOK[choice.kind] ?? ['post', 'post'];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${when(choice.day)}. ${choice.text}. ${choice.why.map((quote) => quote.text).join(' ')}`}
      accessibilityHint="Opens that month"
      onPress={() => open(choice.day)}
      style={({ pressed }) => [styles.line, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <IconTile name={icon} tint={tint} size={30} />
      <View style={[styles.words, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <T kind="small" style={{ fontWeight: '700' }}>
          {when(choice.day)}
        </T>
        <T>{choice.text}</T>
        {choice.why.map((quote) => (
          <View key={`${quote.day}${quote.text}`} style={[styles.why, { borderLeftColor: c.accent }]}>
            <T kind="small">{`“${quote.text}”`}</T>
            <T kind="tiny" soft>{`${when(quote.day)}, ${quote.kind}`}</T>
          </View>
        ))}
      </View>
      <View style={{ paddingTop: 14 }}>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

/** What I say matters to me: the first five, and the rest folded until asked for. */
function Quotes({ quotes }: { quotes: Quote[] }) {
  const c = useColors();
  const [all, setAll] = useState(false);
  const shown = all ? quotes : quotes.slice(0, 5);
  return (
    <>
      <Group>
        {shown.map((quote, i) => (
          <Pressable
            key={`${quote.day}${quote.text}`}
            accessibilityRole="button"
            accessibilityLabel={`${quote.text}. ${when(quote.day)}, ${quote.kind}`}
            accessibilityHint="Opens that month"
            onPress={() => open(quote.day)}
            style={({ pressed }) => [styles.quote, { backgroundColor: pressed ? c.field : 'transparent' }]}
          >
            <View
              style={[styles.quoteWords, { borderBottomWidth: i === shown.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
            >
              <T>{`“${quote.text}”`}</T>
              <T kind="tiny" soft>{`${when(quote.day)}, ${quote.kind}`}</T>
            </View>
          </Pressable>
        ))}
      </Group>
      {quotes.length > 5 ? (
        <Button title={all ? 'Show fewer' : `Show ${quotes.length - 5} more`} kind="quiet" onPress={() => setAll(!all)} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingLeft: 16, paddingRight: 16, paddingTop: 12 },
  words: { flex: 1, gap: 4, paddingBottom: 12 },
  why: { borderLeftWidth: 2, paddingLeft: 10, gap: 1, marginTop: 4 },
  quote: { paddingLeft: 16, paddingRight: 16, paddingTop: 12 },
  quoteWords: { gap: 3, paddingBottom: 12 },
});
