// The open notebook on Me. On the left page this day, week or month in another year, on the right today, still empty,
// with the sentence begun. What I write is kept as I type and is next year's left page. The left page opens its day.
// On a day that belongs to someone I marked gone it holds only a calm line, and the way to their words (Today). With
// large text or on a narrow phone the pages lie under each other.
// Something heavy that I wrote has help under it while I'm here. When I come back to Me, or somebody else opens my phone, the line
// itself is put away: it says only that it is kept, with the way to it and to someone to talk to.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Keyboard, Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { MONTH_NAMES, when } from '../../core/dates.ts';
import { mineKey, said } from '../../core/mine.ts';
import { shorten } from '../../core/story.ts';
import { keptLine, notebookTitle, type MemoryCard } from '../../core/thisday.ts';
import { HelpAfter, useNeedsHelp } from '../ask/HelpAfter';
import { goTo } from '../go';
import { Icon, T, Thumb } from '../kit';
import { useLife } from '../LifeContext';
import { space, useColors } from '../theme';
import { Link } from '../today/Memory';
import { useDayLine } from './dayLine';
import { useLargeText } from './parts';

/** The most characters of one side of a talk or of a line: the whole of it is on its day's page. */
const LONGEST = 110;
const GAP = 10;
/** A page narrower than this holds only a word or two on a line. */
const NARROW = 150;

/** `cards` is null while they are being found; `quiet` is the calm line for a day that belongs to someone I marked gone. `alone`: I don't
 * want memories to come up, so there is only today's page. `notThis`: the day I just hid. */
export function Notebook({ cards, quiet, today, sample, placeOf, alone, notThis, onNotThis, onNext }: {
  cards: MemoryCard[] | null;
  quiet: string | null;
  today: string;
  sample: boolean;
  placeOf: (id: string) => string | null | undefined;
  alone: boolean;
  notThis: string | null;
  /** the day that shouldn't come up again, or null to take that back */
  onNotThis: (day: string | null) => void;
  onNext: () => void;
}) {
  const c = useColors();
  const { mine } = useLife();
  const large = useLargeText();
  const { width } = useWindowDimensions();
  const across = Math.min(width, 700) - 2 * space.gutter;
  const half = Math.floor((across - GAP) / 2);
  const under = large || half < NARROW;
  const page = under ? across : half;
  const [at, setAt] = useState(0);
  const card = cards?.length ? cards[at % cards.length] : null;
  const another = () => {
    setAt(at + 1);
    if (cards) AccessibilityInfo.announceForAccessibility(cards[(at + 1) % cards.length].label);
  };
  // nothing from other years, or I don't want them to come up: today has the whole width. One tree for both, so a line being
  // typed stays under my fingers when that changes
  const only = !quiet && (alone || (!notThis && cards?.length === 0));
  const line = said(mine, mineKey.day(today)) ?? '';
  const heavy = useNeedsHelp(line);
  const [writing, setWriting] = useState(false);
  useFocusEffect(useCallback(() => () => setWriting(false), []));
  const away = heavy && !writing;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: under ? 'column' : 'row', gap: GAP, alignItems: 'stretch' }}>
      {only ? null : <Page color={c.card} shadow={c.shadow} width={page}>
        {quiet ? (
          <>
            <T style={{ flexGrow: 1 }}>{quiet}</T>
            <Link title="Open this day" hint="Opens Today, quiet, with their words to me" onPress={() => goTo('/today')} />
          </>
        ) : notThis ? (
          <>
            <View accessibilityLiveRegion="polite" aria-live="polite" style={{ flexGrow: 1, gap: 4 }}>
              <T>{`${when(notThis)} won’t come up again.`}</T>
              <T kind="small" soft>
                It stays in My story. In Settings I can bring it back.
              </T>
            </View>
            <Link title="Undo" onPress={() => onNotThis(null)} />
            {card ? <Link title="Show another" hint="Shows this time in another year" onPress={onNext} /> : null}
          </>
        ) : card ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={card.label}
              accessibilityHint="Opens that day"
              onPress={() => goTo({ pathname: '/day/[day]', params: { day: card.day } })}
              style={({ pressed }) => ({ gap: 6, flexGrow: 1, opacity: pressed ? 0.6 : 1 })}
            >
              <T kind="small" soft style={{ fontWeight: '600' }}>
                {notebookTitle(card)}
              </T>
              {card.kind === 'reply' ? (
                <>
                  <T>
                    <T soft>{`${card.called}: `}</T>
                    {shorten(card.theirs, LONGEST)}
                  </T>
                  <T>
                    <T soft>Me: </T>
                    {shorten(card.title, LONGEST)}
                  </T>
                </>
              ) : (
                <>
                  {card.photoId ? <Thumb id={card.photoId} size={page - 28} height={Math.round((page - 28) * 0.62)} radius={12} sample={sample} place={placeOf(card.photoId)} /> : null}
                  <T>{shorten(card.kind === 'diary' ? card.body : card.title, LONGEST)}</T>
                </>
              )}
            </Pressable>
            <View>
              {cards && cards.length > 1 ? <Link title="Show another" hint="Shows this time in another year" onPress={another} /> : null}
              <Link title="Hide this" hint="This day won’t come up by itself again" onPress={() => onNotThis(card.day)} />
            </View>
          </>
        ) : null}
      </Page>}
      <Today today={today} sample={sample} width={only ? across : page} away={away} onWriting={setWriting} />
      </View>
      {away ? <Link title="Someone to talk to" hint="My people and the numbers to call" onPress={() => goTo('/help')} /> : <HelpAfter words={line} />}
    </View>
  );
}

/** `away`: there is a line and it isn't told here. `onWriting`: true once I write, false when the phone was put down since. */
function Today({ today, sample, width, away, onWriting }: { today: string; sample: boolean; width: number; away: boolean; onWriting: (here: boolean) => void }) {
  const c = useColors();
  const { text, writing, focused, change, keep, focus, blur } = useDayLine(today);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const has = !!text.trim();
  // not in the middle of a sentence: a message that comes in then must not take my words away
  useEffect(() => {
    const down = AppState.addEventListener('change', (state) => (state === 'background' && !focused ? onWriting(false) : undefined));
    return () => down.remove();
  }, [focused, onWriting]);
  const date = `${MONTH_NAMES[Number(today.slice(5, 7)) - 1]} ${Number(today.slice(8))}`;
  if (away && has && !focused) {
    return (
      <Page color={c.note} width={width}>
        <T kind="small" soft style={{ fontWeight: '600' }}>{date}</T>
        <T style={{ flexGrow: 1 }}>What I wrote today is kept.</T>
        <Link title="Open it" hint="Opens today's page in My story, with this line" onPress={() => goTo({ pathname: '/day/[day]', params: { day: today } })} />
        <Link title="Write more" hint="Opens a longer note dated today" onPress={() => goTo({ pathname: '/note', params: { date: today } })} />
      </Page>
    );
  }
  const done = () => {
    keep();
    Keyboard.dismiss();
    if (Platform.OS === 'web') field.current?.blur();
  };
  return (
    <Page color={c.note} width={width}>
      <T kind="small" soft style={{ fontWeight: '600' }}>{date}</T>
      {/* the whole empty page is the field: a tap anywhere on it begins to write */}
      <Pressable accessible={false} onPress={() => field.current?.focus()} style={{ flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: has ? 0 : 1.5, borderBottomColor: c.accent }}>
          <TextInput
            ref={field}
            style={[styles.input, { color: c.ink, minHeight: has ? 72 : 44 }]}
            value={text}
            onChangeText={change}
            onFocus={() => (focus(), onWriting(true))}
            onBlur={blur}
            placeholder="Today I"
            placeholderTextColor={c.soft}
            accessibilityLabel="One line about today"
            accessibilityHint="Kept as I type. Next year it shows under this year"
            multiline
            maxLength={400}
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={keep}
          />
          {has ? null : (
            <View style={{ alignSelf: 'flex-start', paddingTop: 13 }}>
              <Icon name="note" size={16} color={c.accent} />
            </View>
          )}
        </View>
        {has ? null : <View style={[styles.rule, { borderBottomColor: c.line }]} />}
      </Pressable>
      {focused && has ? (
        <Link title="Done" onPress={done} />
      ) : (
        <T kind="tiny" soft>
          {has ? keptLine(today, text, sample) : 'It stays in My story, and comes back next year.'}
        </T>
      )}
      {has && !focused ? <Link title="See it there" hint="Opens today's page in My story, with this line" onPress={() => goTo({ pathname: '/day/[day]', params: { day: today } })} /> : null}
      {writing || has ? <Link title="Write more" hint="Opens a longer note dated today" onPress={() => goTo({ pathname: '/note', params: { date: today } })} /> : null}
    </Page>
  );
}

function Page({ color, shadow, width, children }: { color: string; shadow?: string; width: number; children: ReactNode }) {
  return <View style={[styles.page, { width, backgroundColor: color, boxShadow: shadow ?? 'none' }]}>{children}</View>;
}

const styles = StyleSheet.create({
  page: { borderRadius: 20, borderCurve: 'continuous', paddingHorizontal: 14, paddingTop: 12, paddingBottom: 8, gap: 6, minHeight: 176 },
  input: { flex: 1, fontSize: 17, lineHeight: 24, paddingVertical: 8, textAlignVertical: 'top' },
  rule: { height: 34, borderBottomWidth: 1 },
});
