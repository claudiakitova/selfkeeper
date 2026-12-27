// What the pages on Me about what is ahead of me share on screen: writing something down, choosing its day, taking it out and
// putting it back, and what is kept apart.
//
// Writing goes through one door (`Write`). Before anything is kept it looks whether my words may mean that I'm in danger; then
// nothing is kept, my words stay in the field while I look at it, and the ways to reach a person now come first (ui/ask/Help.tsx).
// Such words aren't kept half typed either, and never wait in the field for the next time: only I decide to keep them.

import { Children, Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { apartIn, awayIn, dateIn, inDanger, inHurt, nextDay, partsOf, weekday, type Apart, type Field, type Part, type RowKey } from '../../core/ahead-me.ts';
import { urgent } from '../../core/danger.ts';
import { addDays } from '../../core/dates.ts';
import type { Note } from '../../core/life.ts';
import { mineKey, type KindOfMine } from '../../core/mine.ts';
import { keptAsMine } from '../../core/planned.ts';
import { MONTH_CHOICES } from '../../core/when.ts';
import { Help } from '../ask/Help';
import { langOf } from '../ask/say';
import { goTo } from '../go';
import { Button, Card, Group, Icon, Label, Row, T, useFieldWidth } from '../kit';
import { newId, useLife } from '../LifeContext';
import { Choice, Choices } from '../me/parts';
import { useLeftTyped, useTyping } from '../me/typing';
import { Problem } from '../story/when';
import { useColors } from '../theme';
import { DoneLine, RemovedRow, Said, UNDO_UNTIL } from './parts';

/** Whether a thing of mine is kept apart (core/ahead-me.ts), in the life that is open. */
export function useApart(): Apart {
  const { life, files, mine, today } = useLife();
  return useMemo(() => apartIn({ life, files, mine, today }), [life, files, mine, today]);
}
/** The same, for what has happened since alone: whom it names, and a time with care. */
export function useAway(): Apart {
  const { life, files, mine, today } = useLife();
  return useMemo(() => awayIn({ life, files, mine, today }), [life, files, mine, today]);
}

/** The pages where I began to write something new and haven't kept it: each keeps its row on Me (core/me-ahead.ts: `half`). */
export function useHalfWritten(): ReadonlySet<RowKey> {
  const { source } = useLife();
  const left = useLeftTyped('ahead-typing', 'wish:new dread:new chore:new toself:new', source === 'sample');
  return useMemo(() => new Set(left.split(' ').flatMap((key): RowKey[] => (key === 'wish:new' ? ['wishes'] : key === 'dread:new' ? ['dread'] : key === 'chore:new' ? ['waiting'] : key === 'toself:new' ? ['letters'] : []))), [left]);
}

/** Keeps the parts of one thing, and takes a whole thing out with a way to put it back. */
export function useParts(kind: KindOfMine) {
  const { mine, setMine } = useLife();
  const put = useCallback((id: string, parts: Part[]) => parts.forEach(([part, words]) => setMine(mineKey.part(kind, id, part), words)), [kind, setMine]);
  const takeOut = useCallback(
    (id: string) => {
      const parts = partsOf(mine, kind, id);
      put(id, parts.map(([part]): Part => [part, null]));
      return () => put(id, parts);
    },
    [mine, kind, put],
  );
  return { put, takeOut };
}

/** What I removed on this page, with the way back, until I leave it. `mine` still has it, so that a list made of it keeps the place;
 * `is` tells it from the rest. */
export function useRemoved(kind: KindOfMine) {
  const { mine } = useLife();
  const { put, takeOut } = useParts(kind);
  const [gone, setGone] = useState<Record<string, Part[]>>({});
  const withThem = useMemo(
    () => ({ ...mine, ...Object.fromEntries(Object.entries(gone).flatMap(([id, parts]) => parts.map(([part, words]) => [mineKey.part(kind, id, part), words as string]))) }),
    [mine, gone, kind],
  );
  return {
    mine: withThem,
    is: ({ id }: { id: string }) => Object.hasOwn(gone, id),
    remove: ({ id }: { id: string }) => {
      setGone({ ...gone, [id]: partsOf(mine, kind, id) });
      takeOut(id);
    },
    undo: ({ id }: { id: string }) => {
      const { [id]: parts, ...rest } = gone;
      put(id, parts);
      setGone(rest);
    },
  };
}
export type Removed = ReturnType<typeof useRemoved>;

/** In place of a card I removed, outside a list. */
export function RemovedCard({ one, gone }: { one: { id: string }; gone: Removed }) {
  return <DoneLine title="I removed it" detail={UNDO_UNTIL} onUndo={() => gone.undo(one)} />;
}

/** Says aloud what came in place of what I tapped, for who doesn't see it come. */
export function useSpoken(words: string) {
  useEffect(() => AccessibilityInfo.announceForAccessibility(words), [words]);
}

/**
 * A field to write something down in, and the button that keeps it. `typing` names the field: what I type stays there when I
 * leave, until it is kept, unless it may mean that I'm in danger. `field` is what it asks for. `ready`: whatever else it needs is there; pressed without it, `missing`
 * is said. `once`: the button comes when I type, where nothing needs to be typed. `onClose` closes the field I opened, and what I
 * typed waits there. `onKeep` gets my words, and whether they were kept after the ways to get help had come first.
 */
export function Write({
  typing,
  field,
  label,
  placeholder,
  saved = '',
  tall,
  button,
  anyway,
  ready = true,
  missing = '',
  optional,
  once,
  close = 'Not now',
  onClose,
  onKeep,
  children,
}: {
  typing: string;
  field: Field;
  label: string;
  placeholder: string;
  saved?: string;
  /** room for a few lines from the start */
  tall?: boolean;
  button: string;
  /** the button that keeps it all the same */
  anyway: string;
  ready?: boolean;
  missing?: string;
  /** can be kept empty */
  optional?: boolean;
  once?: boolean;
  close?: string;
  onClose?: () => void;
  onKeep: (words: string, risky: boolean) => void;
  children?: ReactNode;
}) {
  const { mine, source } = useLife();
  const c = useColors();
  const held = useCallback((text: string) => inDanger(text, field, mine), [field, mine]);
  const { words, setWords, cameBack, done } = useTyping('ahead-typing', typing, saved, source === 'sample', held);
  const [help, setHelp] = useState(false);
  const [problem, setProblem] = useState('');
  const keep = (risky: boolean) => {
    if (!words.trim() && !optional) return;
    if (!risky && held(words)) return setHelp(true);
    if (!ready && !risky) return setProblem(missing);
    const said = words.trim();
    done();
    setWords('');
    done(); // the empty field is nothing I typed
    setHelp(false);
    setProblem('');
    onKeep(said, risky);
    AccessibilityInfo.announceForAccessibility('Kept.'); // the button I pressed is gone by now
  };
  return (
    <View style={styles.write}>
      {cameBack ? (
        <View style={[styles.back, { backgroundColor: c.note }]}>
          <T kind="small" style={{ flex: 1, minWidth: 160 }}>
            I kept what I wrote last time, before I left this screen.
          </T>
          <Choice title="Clear" label="Clear: drop what I wrote and start again" onPress={() => (setWords(saved), done())} />
        </View>
      ) : null}
      <TextInput
        style={[styles.field, tall ? { minHeight: 92 } : null, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }]}
        value={words}
        onChangeText={(text) => {
          setWords(text);
          setHelp(false);
          setProblem('');
        }}
        placeholder={placeholder}
        placeholderTextColor={c.soft}
        multiline
        accessibilityLabel={label}
        autoFocus={!!onClose /* I opened it to write */}
      />
      {help ? (
        <>
          <Help lang={langOf(words)} hurt={inHurt(words, field)} now={urgent(words)} />
          <Button title={anyway} kind="quiet" onPress={() => keep(true)} />
        </>
      ) : (
        <>
          {children}
          <Problem words={problem && !ready ? problem : ''} />
          {once && !words.trim() && !optional ? null : <Button title={button} onPress={() => keep(false)} disabled={!words.trim() && !optional} />}
        </>
      )}
      {onClose ? <Button title={close} kind="quiet" onPress={onClose} /> : null}
    </View>
  );
}

/** Where I wrote it, once it is kept: the list it went to can be longer than the screen. */
export function KeptLine({ words }: { words: string | null }) {
  return words ? <T kind="small" soft>{`Kept: “${words.length > 80 ? `${words.slice(0, 77).trimEnd()}…` : words}”. It is in the list above.`}</T> : null;
}

/** A day still to come: today, tomorrow, the next days by their names, or a day and a month. `none` adds "I don't know yet". */
export function DayPick({ value, onChange, none }: { value: string | null; onChange: (day: string | null) => void; none?: { on: boolean; onPress: () => void } }) {
  const { today } = useLife();
  const c = useColors();
  const wide = useFieldWidth(90);
  const [other, setOther] = useState(false);
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const near = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const names = ['Today', 'Tomorrow', ...near.slice(2).map(weekday)];
  const now = Number(today.slice(5, 7)) - 1;
  const months = [...MONTH_CHOICES.slice(now), ...MONTH_CHOICES.slice(0, now)];
  const two = (value: string) => value.padStart(2, '0');
  const type = (nextMonth: string, nextNumber: string) => {
    setMonth(nextMonth);
    setDay(nextNumber);
    onChange(nextDay(two(nextMonth), nextNumber, today));
  };
  const wrong = other && month !== '' && day !== '' && value === null;
  return (
    <View style={{ gap: 10 }}>
      <Label>When is it?</Label>
      <Choices pick>
        {near.map((one, i) => (
          <Choice key={one} title={names[i]} on={!other && !none?.on && value === one} onPress={() => (setOther(false), onChange(one))} />
        ))}
        <Choice title="Another day" on={other} onPress={() => (setOther(true), onChange(nextDay(two(month), day, today)))} />
        {none ? <Choice title="I don’t know yet" on={!other && none.on} onPress={() => (setOther(false), none.onPress())} /> : null}
      </Choices>
      {other ? (
        <View style={{ gap: 10 }}>
          <TextInput
            style={[styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }, wide]}
            value={day}
            onChangeText={(text) => type(month, text.replace(/\D/g, '').slice(0, 2))}
            keyboardType="number-pad"
            placeholder="Day"
            placeholderTextColor={c.soft}
            accessibilityLabel="The day of the month, a number"
          />
          <Choices pick>
            {months.map(({ name, value: one }) => (
              <Choice key={name} title={name} on={month === one} onPress={() => type(one, day)} />
            ))}
          </Choices>
          <Problem words={wrong ? 'That month has no such day.' : ''} />
        </View>
      ) : null}
    </View>
  );
}

/** The arrow of a row that opens in place. */
export function Down({ open }: { open?: boolean }) {
  const c = useColors();
  return (
    <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
      <Icon name="chevron" size={13} color={c.faint} />
    </View>
  );
}

/** A list in which one opens in its place: rows, the card of the open one, rows. `card` is what stands there instead of a row, or null.
 * `line` is the small line of a row. */
export function InPlace<One extends { id: string }>({ some, title, line, card, gone, onOpen, removed }: { /** what stands there once I removed one */ removed?: (one: One) => string; some: One[]; title: (one: One) => string; line: (one: One) => string; card: (one: One) => ReactNode; gone?: Removed; onOpen: (one: One) => void }) {
  const parts: ReactNode[] = [];
  let rows: One[] = [];
  const close = () => {
    const these = rows;
    if (these.length)
      parts.push(
        <Group key={`rows ${these[0].id}`}>
          {these.map((one, i) => (
            <Row key={one.id} title={title(one)} detail={line(one)} right={<Down />} arrow={false} last={i === these.length - 1} onPress={() => onOpen(one)} />
          ))}
        </Group>,
      );
    rows = [];
  };
  for (const one of some) {
    // what I removed has a group of its own, so it stays the same while others open and close around it
    const own = gone?.is(one) ? (
      <Group>
        <RemovedRow title={removed?.(one)} last onUndo={() => (gone.undo(one), onOpen(one))} />
      </Group>
    ) : (
      card(one)
    );
    if (own) {
      close();
      parts.push(<Fragment key={one.id}>{own}</Fragment>);
    } else rows.push(one);
  }
  close();
  return <>{parts}</>;
}

/** Opens the rest of a longer list, and closes it again. `words` follow the number: "Show all 6 that happened". */
export function ShowAll({ all, shown, every, words, onChange }: { all: number; shown: number; every: boolean; words?: string; onChange: (every: boolean) => void }) {
  if (!every && shown >= all) return null;
  return <Button title={every ? 'Show fewer' : ['Show all', all, words].filter(Boolean).join(' ')} kind="quiet" onPress={() => onChange(!every)} />;
}
/** How many of a list show at first: `first`, and as far as the last one that `must`. */
export const upTo = <One,>(list: One[], first: number, must: (one: One) => boolean): number => Math.max(first, list.reduce((far, one, i) => (must(one) ? i + 1 : far), 0));

/** Writes a page's plan among my notes, and takes it back. What I wrote into it stays, as a note of mine like any other. */
export function usePlanNote(): { write: (plan: Note) => void; takeBack: (id: string) => void } {
  const { everyNote, saveNote, deleteNote } = useLife();
  const keep = (id: string) => {
    const mine = keptAsMine(everyNote, id, newId());
    if (mine) saveNote(mine);
  };
  return { write: (plan) => (keep(plan.id), saveNote(plan)), takeBack: (id) => (keep(id), deleteNote(id)) };
}

/** Puts right words I typed, where they stand: a slip of the finger, or what I mean now. */
export function Rewrite({ typing, field, label, words, onKeep, onClose }: { typing: string; field: Field; label: string; words: string; onKeep: (words: string, risky: boolean) => void; onClose: () => void }) {
  return <Write typing={typing} field={field} label={label} placeholder={words} saved={words} button="Keep it" anyway="Keep it all the same" once close="Leave it as it was" onClose={onClose} onKeep={(now, risky) => (onKeep(now.trim(), risky), onClose())} />;
}

/** Removes my own words. A page can have many such buttons, so a screen reader hears which one this is. */
export function RemoveIt({ what, onPress }: { what: string; onPress: () => void }) {
  return <Button title="Remove it" label={`Remove ${what}`} kind="quiet" onPress={onPress} />;
}

/** One of a list, in a row that opens in place: what it was, one soft line under it, and inside what I can still do with it. */
export function OpenRow({ title, line, last, startOpen = false, children }: { title: string; line: string; last: boolean; startOpen?: boolean; children: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(startOpen);
  return (
    <View style={{ borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.field : 'transparent' }]}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <T>{title}</T>
          <T kind="small" soft>
            {line}
          </T>
        </View>
        <Down open={open} />
      </Pressable>
      {open ? <View style={styles.inside}>{children}</View> : null}
    </View>
  );
}

/** What I kept after the ways to get help had come first: my words, the way back to help, and removing it. It is nothing to do, to
 * plan, to put off or to count, so nothing else stands beside it. */
export function OnlyMine({ on, words, out, onOut }: { on: string; words: (string | null)[]; out?: string; onOut: () => void }) {
  const { today } = useLife();
  return (
    <Card>
      <T kind="small" soft>{`I wrote it on ${dateIn(on, today)}`}</T>
      {words.map((one, i) => (one ? <Said key={i}>{one}</Said> : null))}
      <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} />
      {out ? <Button title={out} kind="quiet" onPress={onOut} /> : <RemoveIt what={words[0] ?? ''} onPress={onOut} />}
    </Card>
  );
}

/** Small ways out, side by side, each on a line of its own when the words are large. */
export function Small({ children }: { children: ReactNode }) {
  return <View style={styles.small}>{Children.map(children, (one) => (one ? <View style={{ maxWidth: '100%' }}>{one}</View> : null))}</View>;
}

const styles = StyleSheet.create({
  small: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 16, paddingVertical: 12 },
  inside: { gap: 12, paddingHorizontal: 16, paddingBottom: 12 },
  write: { gap: 12 },
  field: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, lineHeight: 23, minHeight: 48, textAlignVertical: 'top' },
  back: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
});
