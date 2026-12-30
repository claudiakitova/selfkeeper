// The pieces of a day: a section with its name said as a heading, that day's photos as a calm grid, a line I wrote with
// where it's from, my reply in a chat (it opens that person's page), the days before and after, and for a month the
// lists of my own words whose days open on a tap (a note, a diary line, a post).

import type { Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { count, when } from '../../core/dates.ts';
import type { Reply } from '../../core/day.ts';
import { fixedKey, fixKey, lineAt } from '../../core/fixes.ts';
import type { Note } from '../../core/life.ts';
import { mineKey, said } from '../../core/mine.ts';
import { coveredNote, coveredTalk } from '../../core/secret.ts';
import { DoneLine } from '../ahead/parts';
import { HelpAfter } from '../ask/HelpAfter';
import { goTo } from '../go';
import { Button, Card, Icon, T, Thumb, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { WordsField, useFieldTyping } from '../people/parts';
import { Fact } from '../parts';
import { More } from '../story/more';
import { BigPicture } from '../story/rows';
import { hue, useColors, type Hue } from '../theme';
import { SectionLabel } from '../today/SectionLabel';

const COLUMNS = 3;
const GAP = 3;
const FIRST = 12; // photos shown before "Show all"

const openDay = (day: string) => goTo({ pathname: '/day/[day]', params: { day } });

/** A day's photos: one alone as a big picture, more as a grid of three across, the first twelve until asked. */
export function DayPhotos({ ids }: { ids: string[] }) {
  const { photos, source } = useLife();
  const [width, setWidth] = useState(0);
  const [all, setAll] = useState(false);
  if (ids.length === 1) return <BigPicture id={ids[0]} />;
  const size = width ? Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS) : 0;
  const shown = all ? ids : ids.slice(0, FIRST);
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
        {size
          ? shown.map((id) => (
              <Thumb
                key={id}
                id={id}
                size={size}
                radius={6}
                sample={source === 'sample'}
                place={photos.get(id)?.place}
                onPress={() => goTo({ pathname: '/photo/[id]', params: { id } })}
              />
            ))
          : null}
      </View>
      {ids.length > FIRST ? (
        <Pressable accessibilityRole="button" onPress={() => setAll(!all)} hitSlop={8} style={{ paddingVertical: 6 }}>
          <AccentWords>{all ? 'Show fewer' : `Show all ${count(ids.length, 'photo')}`}</AccentWords>
        </Pressable>
      ) : null}
    </View>
  );
}

/** The line I wrote about this day, with a way to change it or take it off right where it stands, on that day and on any later one. */
export function MyLine({ day, today }: { day: string; today: string }) {
  const { mine, setMine } = useLife();
  const key = mineKey.day(day);
  const line = said(mine, key);
  const field = useFieldTyping('day line', key, line ?? '');
  const [was, setWas] = useState<string | null>(null);
  const put = (words: string) => {
    if (line && !words.trim()) setWas(line);
    setMine(key, words.trim() || null);
    field.finish(words.trim());
  };
  if (field.open) {
    return (
      <DaySection label={day === today ? 'My line today' : 'My line that day'} tint="note">
        <WordsField
          long
          label="My line about this day"
          value={field.words}
          onChange={field.setWords}
          returned={field.returned}
          onClear={field.clear}
          placeholder="One line about this day"
          onKeep={put}
          onCancel={() => field.finish(line ?? '')}
        />
      </DaySection>
    );
  }
  if (!line) return was ? <DoneLine title="My line about this day is gone" onUndo={() => setMine(key, was)} /> : null;
  return (
    <DaySection label={day === today ? 'My line today' : 'My line that day'} tint="note">
      <T>{line}</T>
      {day === today ? <HelpAfter words={line} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
        <Button title="Change it" kind="quiet" onPress={field.start} />
        <Button title="Take it off" kind="quiet" onPress={() => put('')} />
      </View>
    </DaySection>
  );
}

/** Words in the accent color, for a small link. */
export function AccentWords({ children }: { children: string }) {
  const c = useColors();
  return (
    <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
      {children}
    </T>
  );
}

/** A line of a file as Ask names it: its kind, its day and its words (core/fixes.ts). */
export type OfFile = { kind: string; day: string; words: string };

/** The page where a line of my files is put right, or null when no file has it: a book whose day I said myself. */
function useLinePage(line: OfFile | null): (() => void) | null {
  const { files, mine } = useLife();
  if (!line) return null;
  const key = fixedKey(files, line.kind, line.day, line.words) ?? fixKey(line.kind, line.day, line.words);
  return lineAt(files, mine, key) ? () => goTo({ pathname: '/line', params: { key } } as Href) : null;
}

/** A line of my calendar, a workout, a book I finished: a tap says where it is from and puts it right. */
export function FileFact({ line, children, ...fact }: { line: OfFile; label: string; icon: IconName; tint: Hue; children: string }) {
  const c = useColors();
  const open = useLinePage(line);
  if (!open) return <Fact {...fact}>{children}</Fact>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${fact.label}: ${children}`}
      accessibilityHint="Says where it is from, and puts it right"
      onPress={open}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1 }}>
        <Fact {...fact}>{children}</Fact>
      </View>
      <Icon name="note" size={15} color={c.faint} />
    </Pressable>
  );
}

/** A line I wrote that day: where it's from on top, then the words. A note can be changed from here, and a line of a file put right. */
export function WroteLine({ from, title, text, note, line = null }: { from: string; title: string; text: string; note: Note | null; line?: OfFile | null }) {
  const c = useColors();
  const open = useLinePage(line);
  const [head, words] = coveredNote(title, text);
  const body = (
    <View style={{ gap: 3 }}>
      <T kind="tiny" soft style={{ fontWeight: '600' }}>
        {from}
      </T>
      <T kind="body">
        {head ? <T kind="body" style={{ fontWeight: '600' }}>{words ? `${head}: ` : head}</T> : null}
        {words}
      </T>
    </View>
  );
  if (!note && !open) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={note ? 'Change this note' : 'Says where it is from, and puts it right'}
      onPress={() => (note ? goTo({ pathname: '/note', params: { id: note.id } }) : open?.())}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1 }}>{body}</View>
      <Icon name="note" size={15} color={c.faint} />
    </Pressable>
  );
}

/** One of my replies in a chat: what they wrote, then what I answered, each with its day when it isn't this one. It opens my page about that person. */
export function ReplyLine({ name, person, wroteOn, answeredOn, ...talk }: Omit<Reply, 'key'>) {
  const c = useColors();
  const [said, reply] = coveredTalk(talk.said, talk.reply);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} wrote${wroteOn}: ${said}. I answered${answeredOn}: ${reply}`}
      accessibilityHint={`Opens my page about ${person}`}
      onPress={() => goTo({ pathname: '/person/[name]', params: { name: person } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <T kind="small" soft>{`${name} wrote${wroteOn}: ${said}`}</T>
        <T kind="small">{`I answered${answeredOn}: ${reply}`}</T>
      </View>
      <Icon name="chevron" size={14} color={c.faint} />
    </Pressable>
  );
}

/** A part of a day under its name, which a screen reader says as a heading: "Where I was", "My replies in chats". */
export function DaySection({ label, children, tint }: { label: string; children: ReactNode; tint?: 'note' }) {
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      <View style={{ paddingHorizontal: 4 }}>
        <SectionLabel>{label}</SectionLabel>
      </View>
      <Card tint={tint} style={{ gap: 12 }}>
        {children}
      </Card>
    </View>
  );
}

type Step = { title: string; go: () => void };

/**
 * The day before and the day after that have something, side by side, and the whole month under them. When the words
 * are large the two go one under the other, and a date wraps between its words instead of being cut to "D.".
 */
export function DaySteps({ before, after, up }: { before?: Step; after?: Step; up?: Step }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  const basis = 150 * Math.max(1, fontScale);
  const step = (item: Step, side: 'before' | 'after') => (
    <Pressable
      key={side}
      accessibilityRole="button"
      accessibilityLabel={`${side === 'before' ? 'Before' : 'After'}: ${item.title}`}
      onPress={item.go}
      style={({ pressed }) => [
        styles.step,
        { flexBasis: basis, backgroundColor: c.card, boxShadow: c.shadow, borderColor: c.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      {side === 'before' ? (
        <View style={{ transform: [{ scaleX: -1 }] }}>
          <Icon name="chevron" size={14} color={c.accent} />
        </View>
      ) : null}
      <T kind="subheading" style={{ color: c.accent, flexShrink: 1, textAlign: 'center' }}>
        {item.title}
      </T>
      {side === 'after' ? <Icon name="chevron" size={14} color={c.accent} /> : null}
    </Pressable>
  );
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {before ? step(before, 'before') : null}
        {after ? step(after, 'after') : null}
      </View>
      {up ? (
        <Pressable accessibilityRole="link" onPress={up.go} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600', textAlign: 'center' }}>
            {up.title}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: {
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 48,
  },
});

/** A note of a month. One with a whole date opens its day; one known only by its month opens to be changed. */
export function NoteOfMonth({ note }: { note: Note }) {
  const c = useColors();
  const day = note.date.length === 10;
  const [title, words] = coveredNote(note.title, note.note);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={day ? 'Opens that day' : 'Change this note'}
      onPress={() => (day ? openDay(note.date) : goTo({ pathname: '/note', params: { id: note.id } }))}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 10,
        backgroundColor: c.note,
        borderRadius: 14,
        borderCurve: 'continuous',
        padding: 12,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ paddingTop: 2 }}>
        <Icon name="note" size={15} color={hue.note} />
      </View>
      <T kind="small" style={{ flex: 1 }}>
        <T kind="small" style={{ fontWeight: '600' }}>
          {title}
        </T>
        {words ? `: ${words}` : ''}
        {note.date.length > 4 ? <T kind="small" soft>{`  ${when(note.date)}`}</T> : null}
      </T>
      {day ? <Icon name="chevron" size={14} color={c.faint} /> : null}
    </Pressable>
  );
}

/**
 * A list of my own words in a month that opens on a tap, with a glimpse of the first one, like the month's other
 * folded lists. Open, each line has its day and opens that day.
 */
export function DayFolded({
  icon,
  tint,
  noun,
  items,
  glimpse,
}: {
  icon: IconName;
  tint: Hue;
  noun: [string, string];
  items: { key: string; day: string; when: string; text: string }[];
  glimpse: string;
}) {
  const [open, setOpen] = useState(false);
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 20, alignItems: 'center', paddingTop: 2 }}>
            <Icon name={icon} size={15} color={hue[tint]} />
          </View>
          {/* the count always whole, at any size of text; the glimpse of the first one under it, two lines at most */}
          <View style={{ flex: 1, gap: 2 }}>
            <T kind="small">{count(items.length, noun[0], noun[1])}</T>
            {open ? null : (
              <T kind="small" soft lines={2}>
                {glimpse}
              </T>
            )}
          </View>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {open ? 'less' : 'more'}
          </T>
        </View>
      </Pressable>
      {open ? (
        <More items={items} first={40}>
          {(item) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityHint="Opens that day"
              onPress={() => openDay(item.day)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 30, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
            >
              <T kind="small" style={{ flex: 1 }}>
                <T kind="small" soft>{`${item.when}  `}</T>
                {item.text}
              </T>
              <Icon name="chevron" size={14} color={c.faint} />
            </Pressable>
          )}
        </More>
      ) : null}
    </View>
  );
}
