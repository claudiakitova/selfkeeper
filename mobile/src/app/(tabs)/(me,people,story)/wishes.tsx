// Big things I want: each in my words with one small first step, until it happened or I let it go. How many happened within two
// years is counted from my own old ones (core/wishes.ts). A wish for a baby or for someone to get well stands among the others, but
// it is never counted, asked about or shown on Me. Opened from Me.

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dateIn, RISKY } from '../../../core/ahead-me.ts';
import { cameTrue, cameTrueNote, cameTrueWords, happened, happenedLine, keptAway, letGo, now, stepping, whenHappened, wishes, wishing, wishLine, type Wish } from '../../../core/wishes.ts';
import { DoneLine, HowOften, Said } from '../../../ui/ahead/parts';
import { useApart, useAway, useParts, Write } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Heading, Icon, Label, Row, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Fold } from '../../../ui/me/parts';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';

/** This many of the ones that happened show at first, and this many of what I want. */
const FIRST = 5;

type Did = { id: string; what: 'happened' | 'gone' } | { id: string; what: 'out'; back: () => void };

export default function WishesPage() {
  const { mine, today } = useLife();
  const [apart, away] = [useApart(), useAway()];
  const { put, takeOut } = useParts('wish');
  const all = useMemo(() => wishes(mine, today, apart, away), [mine, today, apart, away]);
  const count = useMemo(() => cameTrue(all, today), [all, today]);
  const [open, setOpen] = useState<string | null | undefined>(undefined); // undefined: the latest one
  const [did, setDid] = useState<Did | null>(null);
  const [writes, setWrites] = useState(false);
  const [list, setList] = useState(false);
  const [every, setEvery] = useState(false);
  const [everyWish, setEveryWish] = useState(false);

  const mineNow = now(all);
  const came = happened(all);
  const gone = letGo(all);
  const apartOnes = keptAway(all);
  const shown = open === undefined ? mineNow[0]?.id : open;
  const place = mineNow.findIndex(({ id }) => id === shown); // the open one opens in its place in the list
  const some = everyWish ? mineNow : mineNow.slice(0, Math.max(FIRST, place + 1));
  const last = did ? all.find(({ id }) => id === did.id) : undefined;

  const opens = (id: string) => {
    setOpen(id);
    setDid(null);
  };
  /** What I just did stands on top, and no other wish opens by itself under it. */
  const ends = (one: Did) => {
    setOpen(null);
    setDid(one);
  };
  const card = (one: Wish) => (
    <WishCard
      key={one.id}
      one={one}
      onHappened={() => (put(one.id, [['done', today]]), ends({ id: one.id, what: 'happened' }))}
      onGone={() => (put(one.id, [['gone', today]]), ends({ id: one.id, what: 'gone' }))}
      onOut={() => ends({ id: one.id, what: 'out', back: takeOut(one.id) })}
    />
  );

  return (
    <Screen padTop={false}>
      {did?.what === 'out' ? (
        <DoneLine title="I took it out." onUndo={() => (did.back(), setDid(null))} />
      ) : did?.what === 'gone' && last?.gone ? (
        <DoneLine title={`I let it go on ${dateIn(last.gone, today)}.`} detail="It stays here as something I once wanted." onUndo={() => (put(last.id, [['gone', null]]), setDid(null))} />
      ) : did?.what === 'happened' && last?.done ? (
        <Happened one={last} onDone={(done) => put(last.id, [['done', done]])} onUndo={() => (put(last.id, [['done', null]]), setDid(null))} />
      ) : null}

      <Rows some={place < 0 ? some : some.slice(0, place)} onOpen={opens} />
      {place < 0 ? null : card(mineNow[place])}
      {place < 0 ? null : <Rows some={some.slice(place + 1)} onOpen={opens} />}
      {mineNow.length > some.length || (everyWish && mineNow.length > FIRST) ? <Button title={everyWish ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEveryWish(!everyWish)} /> : null}

      {writes || !mineNow.length ? (
        <Card>
          <Write
            typing="wish:new"
            field="wish"
            label="A big thing I want"
            placeholder="A garden of my own"
            button="Keep it"
            anyway="Keep it all the same"
            onKeep={(words, risky) => {
              const id = newId();
              put(id, [...wishing(words, today), ...(risky ? [RISKY] : [])]);
              setOpen(id);
              setWrites(false);
              setDid(null);
            }}
          />
        </Card>
      ) : (
        <Button title="Write down another one" icon="plus" kind="plain" onPress={() => setWrites(true)} />
      )}

      {count ? (
        <HowOften words={cameTrueWords(count)} count={count.count} note={cameTrueNote(count)}>
          {came.length ? <Button title={list ? 'Close the list' : 'See some that happened'} kind="quiet" onPress={() => setList(!list)} /> : null}
        </HowOften>
      ) : null}
      {came.length && (list || !count) ? (
        <View style={styles.part}>
          {count ? null : <Heading title="What happened" />}
          <Group>
            {(every ? came : came.slice(0, FIRST)).map((one, i, some) => (
              <Then key={one.id} one={one} line={happenedLine(one)} last={i === some.length - 1} button="It hasn’t happened" onButton={() => put(one.id, [['done', null]])} />
            ))}
          </Group>
          {came.length > FIRST ? <Button title={every ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEvery(!every)} /> : null}
        </View>
      ) : null}
      {gone.length ? (
        <Fold title="What I let go" detail="Things I once wanted" icon="archive" tint="plain">
          <Group>
            {gone.map((one, i) => (
              <Then key={one.id} one={one} line={`I let it go on ${dateIn(one.gone as string, today)}`} last={i === gone.length - 1} button="I want it again" onButton={() => put(one.id, [['gone', null]])} />
            ))}
          </Group>
        </Fold>
      ) : null}
      {apartOnes.length ? (
        <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
          {apartOnes.map(card)}
        </Fold>
      ) : null}
    </Screen>
  );
}

/** Some of what I want, each with its first step, in rows that open. */
function Rows({ some, onOpen }: { some: Wish[]; onOpen: (id: string) => void }) {
  const { today } = useLife();
  if (!some.length) return null;
  return (
    <Group>
      {some.map((one, i) => (
        <Row key={one.id} title={one.text} detail={wishLine(one, today)} last={i === some.length - 1} onPress={() => onOpen(one.id)} />
      ))}
    </Group>
  );
}

/** What I want, my first step, and the two ways it can end. */
function WishCard({ one, onHappened, onGone, onOut }: { one: Wish; onHappened: () => void; onGone: () => void; onOut: () => void }) {
  const { today } = useLife();
  const { put } = useParts('wish');
  const [writes, setWrites] = useState(false);
  const over = one.done !== null || one.gone !== null;
  const asks = writes || (!one.step && !one.apart && !over);
  return (
    <Card>
      <Label>{`I wrote it on ${dateIn(one.on, today)}`}</Label>
      <T kind="heading" header>
        {one.text}
      </T>
      {asks ? (
        <>
          <T kind="subheading">My first step</T>
          <Write
            typing={`wish:${one.id}:step`}
            field="other"
            label="My first step"
            placeholder="Something small, like asking for prices"
            saved={one.step ?? ''}
            button="Keep my first step"
            anyway="Keep it all the same"
            optional={!!one.step}
            onKeep={(words, risky) => {
              put(one.id, [...stepping(words, today), ...(risky ? [RISKY] : [])]);
              setWrites(false);
            }}
          />
        </>
      ) : one.step ? (
        <>
          <T kind="subheading">My first step</T>
          <Said>{one.step}</Said>
          {one.stepOn ? (
            <T kind="small" soft>
              {`Written down on ${dateIn(one.stepOn, today)}`}
            </T>
          ) : null}
          {over ? null : <Button title="Change it" kind="quiet" onPress={() => setWrites(true)} />}
        </>
      ) : null}
      {one.risky ? <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} /> : null}
      {over || one.away ? null : <Button title="It happened" icon="check" kind="plain" onPress={onHappened} />}
      <View style={styles.small}>
        {over || one.risky || !one.away ? null : (
          <View style={styles.fits}>
            <Button title="It happened" kind="quiet" onPress={onHappened} />
          </View>
        )}
        {over || one.away ? null : (
          <View style={styles.fits}>
            <Button title="I don’t want it anymore" kind="quiet" onPress={onGone} />
          </View>
        )}
        {one.done || one.gone ? (
          <View style={styles.fits}>
            <Button title={one.done ? 'It hasn’t happened' : 'I want it again'} kind="quiet" onPress={() => put(one.id, [['done', null], ['gone', null]])} />
          </View>
        ) : null}
        <View style={styles.fits}>
          <Button title="Take it out" kind="quiet" onPress={onOut} />
        </View>
      </View>
    </Card>
  );
}

/** It happened: today, or earlier when I say so. */
function Happened({ one, onDone, onUndo }: { one: Wish; onDone: (done: string) => void; onUndo: () => void }) {
  const { today } = useLife();
  const [earlier, setEarlier] = useState(false);
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [problem, setProblem] = useState('');
  const keep = () => {
    const is = whenHappened(year, month, today);
    if ('problem' in is) return setProblem(is.problem);
    onDone(is.done);
    setEarlier(false);
    setProblem('');
  };
  return (
    <Card>
      <T kind="subheading">{`It happened: ${one.text}`}</T>
      <T kind="small" soft>{`${happenedLine(one)}.`}</T>
      {earlier ? (
        <>
          <MonthRow month={month} label="When it happened" onChange={(value) => (setMonth(value), setProblem(''))}>
            <YearField value={year} label="The year it happened" autoFocus onChange={(value) => (setYear(value), setProblem(''))} />
          </MonthRow>
          <Problem words={problem} />
          <Button title="Keep it" disabled={!year} onPress={keep} />
        </>
      ) : null}
      <View style={styles.small}>
        {earlier ? null : <Button title="It was earlier" kind="quiet" onPress={() => setEarlier(true)} />}
        <Button title="Undo" kind="quiet" onPress={onUndo} />
      </View>
    </Card>
  );
}

/** One that happened or that I let go, in a row that opens in place to take that back. */
function Then({ one, line, last, button, onButton }: { one: Wish; line: string; last: boolean; button: string; onButton: () => void }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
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
          <T>{one.text}</T>
          <T kind="small" soft>
            {line}
          </T>
        </View>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={13} color={c.faint} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.inside}>
          <Button title={button} kind="quiet" onPress={onButton} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 10 },
  small: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  fits: { maxWidth: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 16, paddingVertical: 12 },
  inside: { paddingHorizontal: 16, paddingBottom: 10 },
});
