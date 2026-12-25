// Big things I want: each in my words with one small first step, until it happened or I let it go. How many happened within two
// years is counted from my own old ones (core/wishes.ts). A wish for a baby or for someone to get well stands among the others, but
// it is never counted, asked about or shown on Me. Opened from Me.

import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { dateIn, RISKY } from '../../../core/ahead-me.ts';
import { cameTrue, cameTrueNote, cameTrueWords, happened, happenedLine, keptAway, letGo, now, stepping, whenHappened, wishes, wishing, wishLine, type Wish } from '../../../core/wishes.ts';
import { DoneLine, HowOften, Said } from '../../../ui/ahead/parts';
import { OnlyMine, OpenRow, Small, useApart, useAway, useParts, Write } from '../../../ui/ahead/writing';
import { Button, Card, Group, Heading, Label, Row, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Fold } from '../../../ui/me/parts';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';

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
  const [kept, setKept] = useState<string | null>(null); // what I kept just now, after the help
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
  const onTop = apartOnes.find((one) => one.risky && one.id === kept);
  const rest = apartOnes.filter((one) => one !== onTop);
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
  const mineOnly = (one: Wish) => <OnlyMine key={one.id} on={one.on} words={[one.text, one.step]} onOut={() => ends({ id: one.id, what: 'out', back: takeOut(one.id) })} />;
  const card = (one: Wish) => (
    <WishCard
      key={one.id}
      one={one}
      onHappened={() => (put(one.id, [['done', today]]), ends({ id: one.id, what: 'happened' }))}
      onGone={() => (put(one.id, [['gone', today]]), ends({ id: one.id, what: 'gone' }))}
      onRisky={() => setKept(one.id)}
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

      {onTop ? mineOnly(onTop) : null}
      <Rows some={place < 0 ? some : some.slice(0, place)} onOpen={opens} />
      {place < 0 ? null : card(mineNow[place])}
      {place < 0 ? null : <Rows some={some.slice(place + 1)} onOpen={opens} />}
      {mineNow.length > some.length || (everyWish && mineNow.length > FIRST) ? <Button title={everyWish ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEveryWish(!everyWish)} /> : null}

      {writes || (!mineNow.length && !onTop) ? (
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
              setOpen(risky ? null : id);
              setKept(risky ? id : null);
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
        <View style={{ gap: 10 }}>
          {count ? null : <Heading title="What happened" />}
          <Group>
            {(every ? came : came.slice(0, FIRST)).map((one, i, some) => (
              <OpenRow key={one.id} title={one.text} line={happenedLine(one)} last={i === some.length - 1}>
                <Button title="It hasn’t happened" kind="quiet" onPress={() => put(one.id, [['done', null]])} />
              </OpenRow>
            ))}
          </Group>
          {came.length > FIRST ? <Button title={every ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEvery(!every)} /> : null}
        </View>
      ) : null}
      {gone.length ? (
        <Fold title="What I let go" detail="Things I once wanted" icon="archive" tint="plain">
          <Group>
            {gone.map((one, i) => (
              <OpenRow key={one.id} title={one.text} line={`I let it go on ${dateIn(one.gone as string, today)}`} last={i === gone.length - 1}>
                <Button title="I want it again" kind="quiet" onPress={() => put(one.id, [['gone', null]])} />
              </OpenRow>
            ))}
          </Group>
        </Fold>
      ) : null}
      {rest.length ? (
        <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
          {rest.map((one) => (one.risky ? mineOnly(one) : card(one)))}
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
function WishCard({ one, onHappened, onGone, onRisky, onOut }: { one: Wish; onHappened: () => void; onGone: () => void; onRisky: () => void; onOut: () => void }) {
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
            field="step"
            label="My first step"
            placeholder="Something small, like asking for prices"
            saved={one.step ?? ''}
            button="Keep my first step"
            anyway="Keep it all the same"
            optional={!!one.step}
            onKeep={(words, risky) => {
              put(one.id, [...stepping(words, today), ...(risky ? [RISKY] : [])]);
              if (risky) onRisky();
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
      {over || one.away ? null : <Button title="It happened" icon="check" kind="plain" onPress={onHappened} />}
      <Small>
        {over || !one.away ? null : <Button title="It happened" kind="quiet" onPress={onHappened} />}
        {over || one.away ? null : <Button title="I don’t want it anymore" kind="quiet" onPress={onGone} />}
        {over ? <Button title={one.done ? 'It hasn’t happened' : 'I want it again'} kind="quiet" onPress={() => put(one.id, [['done', null], ['gone', null]])} /> : null}
        <Button title="Take it out" kind="quiet" onPress={onOut} />
      </Small>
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
      <Small>
        {earlier ? null : <Button title="It was earlier" kind="quiet" onPress={() => setEarlier(true)} />}
        <Button title="Undo" kind="quiet" onPress={onUndo} />
      </Small>
    </Card>
  );
}
