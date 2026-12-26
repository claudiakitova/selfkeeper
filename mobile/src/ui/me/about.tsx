// About me on Me: up to three short lines under my name that say who I am, each on its own line, with where the app has
// it from beside it. A tap opens a line to keep or fix; a line I wrote is mine and shows plainly. What isn't known yet
// is an empty line that begins the sentence. The lines come from core/about.ts; nothing here reads every line of a life
// (homes by month, last year's talk and a few job lines).

import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { aboutLines, BEGINS, canAdd, draftAbout, firstEmpty, hiddenSlots, isGuess, ownWordsShown, readOwnWords, shortLine, wroteOf, type AboutLine, type Drafts, type OwnWord, type Slot } from '../../core/about.ts';
import { marked } from '../../core/mine.ts';
import { notThisQuoteKey } from '../../core/think.ts';
import { goTo } from '../go';
import { Icon, T } from '../kit';
import { useLife } from '../LifeContext';
import { useColors } from '../theme';

/** The sentences of my own How I think kept, each with its day, without the ones I took out there; `shown` leaves out those
 * from a time I keep with care. */
export function useOwnWords(): { all: OwnWord[]; shown: OwnWord[] } {
  const { ownWords, mine } = useLife();
  const all = useMemo(() => readOwnWords(ownWords).filter((word) => !marked(mine, notThisQuoteKey(word))), [ownWords, mine]);
  const shown = useMemo(() => ownWordsShown(all, mine), [all, mine]);
  return { all, shown };
}

/** The drafts and the lines for the life that's open, worked out once per change. */
export function useAbout(): { drafts: Drafts; lines: AboutLine[] } {
  const { life, files, notes, mine, today } = useLife();
  const wrote = useMemo(() => wroteOf(notes, files), [notes, files]);
  const drafts = useMemo(() => draftAbout({ life, work: files.work, read: files.read, wrote, mine, today }), [life, files, wrote, mine, today]);
  const lines = useMemo(() => aboutLines(drafts, mine), [drafts, mine]);
  return { drafts, lines };
}

/** How many lines Me shows at first; the rest are behind "More about me". */
const FIRST = 3;

const openLine = (slot?: string) => goTo(slot ? { pathname: '/about', params: { slot } } : '/about');

/** The lines under my name. What is known stands on a line with an arrow; a line still empty begins the sentence and has a
 * pen, so it says by itself that it is mine to write. `naming` is the line for my name when nobody told it. */
export function MyLines({ naming }: { naming: ReactNode }) {
  const c = useColors();
  const { mine } = useLife();
  const { drafts, lines } = useAbout();
  const [all, setAll] = useState(false);
  const folds = lines.length + hiddenSlots(mine).length >= FIRST; // three lines are enough to begin with: the rest, and an empty one, are a tap away
  const empty = firstEmpty(drafts, mine);
  const onlyAdd = lines.length <= FIRST; // nothing more is known: the tap adds a line, and unfolds nothing
  return (
    <View accessibilityLabel="About me">
      {naming}
      {(all ? lines : lines.slice(0, FIRST)).map((line) => {
        const { text, from } = shortLine(line);
        return (
          <Pressable
            key={line.slot}
            accessibilityRole="button"
            accessibilityLabel={line.mine ? `${line.text} In my words.` : `${line.text} ${line.source ?? ''}.`}
            accessibilityHint={isGuess(line) ? 'Opens it to keep it or fix it' : 'Opens it to change or remove'}
            onPress={() => openLine(line.slot)}
            style={({ pressed }) => [styles.line, { borderBottomColor: c.line, opacity: pressed ? 0.6 : 1 }]}
          >
            {/* where it comes from stands beside it, or under it when there is no room */}
            <View style={styles.words}>
              <T style={{ flexGrow: 1, flexShrink: 1 }}>{text}</T>
              {from ? (
                <T kind="tiny" soft>
                  {from}
                </T>
              ) : null}
            </View>
            <Icon name="chevron" size={13} color={c.accent} />
          </Pressable>
        );
      })}
      {canAdd(lines) && (all || !folds) ? <EmptyLine words={empty && lines.length < FIRST ? BEGINS[empty as Slot] : 'Something else about me'} onPress={() => openLine(empty && lines.length < FIRST ? empty : undefined)} /> : null}
      {folds && (lines.length > FIRST || canAdd(lines)) ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={onlyAdd ? undefined : { expanded: all }}
          onPress={() => (onlyAdd ? openLine(undefined) : setAll(!all))}
          style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}
        >
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {onlyAdd ? 'Add something about me' : all ? 'Less' : 'More about me'}
          </T>
          <View style={{ transform: [{ rotate: onlyAdd ? '0deg' : all ? '-90deg' : '90deg' }] }}>
            <Icon name="chevron" size={12} color={c.accent} />
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

/** A line that is still mine to write: the words that begin it, and a pen. */
export function EmptyLine({ words, onPress }: { words: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${words}. Not written yet`} onPress={onPress} style={({ pressed }) => [styles.line, { borderBottomColor: c.accent, opacity: pressed ? 0.6 : 1 }]}>
      <T soft style={{ flex: 1 }}>
        {words}
      </T>
      <Icon name="note" size={16} color={c.accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderBottomWidth: 1, paddingVertical: 8 },
  words: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
});
