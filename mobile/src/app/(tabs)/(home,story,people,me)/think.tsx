// How I think: my big choices, each with what I wrote around it about why, and what I say matters to me, in my own
// words (src/core/think.ts; think.py on a computer). Only quotes, each with its date and where it's from; every one opens
// its month. A quote already shown with a choice isn't shown again under what matters to me, and that part shows only
// when I said such things more than once (core/think.ts: mattering). Each choice says, in words, where it's from (the
// icon says it only to the eye). Reading a long life takes
// a phone a second or more, so the screen opens first and fills in after, the reading is kept for as long as the life
// doesn't change, and long lists show a first part with "Show more". Nothing from a year or month I marked to handle
// with care shows here (core/think.ts: outsideCare): those words are in My story, when I open that time. At the end it
// may offer one line of mine for Me ("Add this to Me?"): it is there only when I add it.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { keptOwnWord, mattersOffer, notThisLineKey, saysWhatMatters } from '../../../core/about.ts';
import { inCare } from '../../../core/chapters.ts';
import { records } from '../../../core/ask.ts';
import { when } from '../../../core/dates.ts';
import { mineKey } from '../../../core/mine.ts';
import { mattering, outsideCare, thinking, type Choice, type Mind, type Quote } from '../../../core/think.ts';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Icon, IconTile, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Section } from '../../../ui/me/parts';
import { Loading } from '../../../ui/start';
import { useColors, type Hue } from '../../../ui/theme';

/** Where a choice is from, in words for a screen reader: what its icon says to the eye. */
const FROM: Record<string, string> = { 'my note': 'my note', diary: 'my diary', LinkedIn: 'my job on LinkedIn', comment: 'my comment', 'Keep note': 'my Google Keep note' };

const LOOK: Record<string, [IconName, Hue]> = {
  'my note': ['note', 'note'],
  diary: ['diary', 'note'],
  LinkedIn: ['work', 'work'],
  comment: ['post', 'post'],
  'Keep note': ['note', 'note'],
};

/** What was read from a life, kept while that life is the one in use: opening the screen again costs nothing. */
const read = new WeakMap<object, Mind>();
/** How many choices, and how many more quotes, show at a time. */
const STEP = 12;

const open = (day: string) => goTo(day.length >= 7 ? `/month/${day.slice(0, 7)}` : `/year/${day}`);

export default function Think() {
  const { life, files, notes, source, changePrefs, mine } = useLife();
  const [, readNow] = useState(0);
  const [choices, setChoices] = useState(STEP);
  // read after the screen is up, so the tap that opens it answers at once
  useEffect(() => {
    if (!life || read.has(life)) return;
    const later = setTimeout(() => {
      const mind = thinking(records(files, life, notes, false));
      read.set(life, mind);
      // a few sentences of my own are kept for Something good, so it needn't read every line again: the ones where I say
      // what I want, love or believe first. Nothing of this shows on Me by itself.
      // Each is kept with its day, so the places that show them leave out a time I marked to handle with care, also
      // one I mark later (core/about.ts: readOwnWords, ownWordsShown).
      const said = [...mind.values.filter((quote) => saysWhatMatters(quote.text)), ...mind.choices.flatMap((choice) => choice.why)];
      const seen = new Set<string>();
      const lines: string[] = [];
      for (const quote of said) {
        if (quote.text.length > 90 || seen.has(quote.text)) continue;
        seen.add(quote.text);
        lines.push(keptOwnWord({ day: quote.day, text: quote.text }));
      }
      changePrefs({ ownWords: { of: source ?? '', lines: lines.slice(0, 12) } });
      readNow((n) => n + 1);
    }, 60);
    return () => clearTimeout(later);
  }, [life, files, notes, source, changePrefs]);
  const all = life ? read.get(life) : undefined;
  const mind = useMemo(() => (all ? outsideCare(all, (day) => inCare(mine, day)) : undefined), [all, mine]);
  const values = useMemo(() => (mind ? mattering(mind) : []), [mind]);
  const offer = useMemo(() => (mind ? mattersOffer(mind.values, mine) : null), [mind, mine]);
  if (!life) return <Loading />;
  if (!mind) {
    return (
      <Screen padTop={false}>
        <T soft>What I value and how I made my big choices, in my own words: from my notes, diary and posts.</T>
        <T kind="small" soft>
          Reading my own words…
        </T>
      </Screen>
    );
  }
  const more = Math.min(STEP, mind.choices.length - choices);
  return (
    <Screen padTop={false}>
      <T soft>What I value and how I made my big choices, in my own words: from my notes, diary and posts.</T>
      {!mind.choices.length && !values.length ? (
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
          <Section>My big choices</Section>
          <Group>
            {mind.choices.slice(0, choices).map((choice, i, list) => (
              <ChoiceLine key={`${choice.day}${choice.text}`} choice={choice} last={i === list.length - 1} />
            ))}
          </Group>
          {more > 0 ? <Button title={`Show ${more} more of ${mind.choices.length}`} kind="quiet" onPress={() => setChoices(choices + STEP)} /> : null}
        </>
      ) : null}
      {values.length ? (
        <>
          <Section>What matters to me</Section>
          <Quotes quotes={values} />
        </>
      ) : null}
      {offer ? <OfferLine text={offer.text} source={offer.source} /> : null}
      {mind.left ? (
        <T kind="small" soft>
          Words from the times I keep with care are not shown here. They are in My story, when I open those times.
        </T>
      ) : null}
    </Screen>
  );
}

/** One line of mine that could stand on Me, offered and never added by itself. */
function OfferLine({ text, source }: { text: string; source: string }) {
  const { setMine } = useLife();
  return (
    <Card tint="note">
      <T kind="subheading" header>
        Add this to Me?
      </T>
      <T>{text}</T>
      <T kind="tiny" soft>
        {`${source[0].toUpperCase()}${source.slice(1)}`}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title="Add it" kind="outline" onPress={() => setMine(mineKey.about('matters'), text)} />
        <Button title="No, leave it here" kind="outline" onPress={() => setMine(notThisLineKey, text)} />
      </View>
    </Card>
  );
}

/** A choice: its date and my words for it, then what I wrote around it about why. It opens its month. */
function ChoiceLine({ choice, last }: { choice: Choice; last: boolean }) {
  const c = useColors();
  const [icon, tint] = LOOK[choice.kind] ?? ['post', 'post'];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${when(choice.day)}, ${FROM[choice.kind] ?? choice.kind}: ${choice.text}. ${choice.why.map((quote) => `${quote.text} (${quote.kind})`).join(' ')}`}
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
  const [count, setCount] = useState(5);
  const shown = quotes.slice(0, count);
  const more = Math.min(STEP, quotes.length - count);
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
      {more > 0 ? <Button title={`Show ${more} more of ${quotes.length}`} kind="quiet" onPress={() => setCount(count + STEP)} /> : null}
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
