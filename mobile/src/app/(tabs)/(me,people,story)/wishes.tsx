// Big things I want: each in my words with one small first step, until it happened or I let it go. How many happened within two
// years is counted from my own old ones (core/wishes.ts). A wish for a baby or for someone to get well stands among the others, but
// it is never counted, asked about or shown on Me. Opened from Me.

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { dateIn, RISKY, type Part } from '../../../core/ahead-me.ts';
import { cameTrue, cameTrueNote, cameTrueWords, happened, happenedLine, keptAway, letGo, now, stepping, whenHappened, wishes, wishing, wishLine, type Wish } from '../../../core/wishes.ts';
import { DoneLine, HowOften, RemovedRow, removedWords, Said, UNDO_UNTIL } from '../../../ui/ahead/parts';
import { InPlace, KeptLine, OnlyMine, OpenRow, RemovedCard, RemoveIt, Rewrite, ShowAll, Small, upTo, useApart, useAway, useParts, useRemoved, useSpoken, Write } from '../../../ui/ahead/writing';
import { Button, Card, Group, Heading, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Fold } from '../../../ui/me/parts';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';

/** This many of what I want show at first, and this many of the ones that happened when no count stands over them. */
const FIRST = 5;
const AGAIN = 'It’s with what I want again.';

export default function WishesPage() {
  const { today } = useLife();
  const [apart, away] = [useApart(), useAway()];
  const { put } = useParts('wish');
  const gone = useRemoved('wish');
  const all = useMemo(() => wishes(gone.mine, today, apart, away), [gone.mine, today, apart, away]); // with what I removed on this page
  const count = cameTrue(all.filter((one) => !gone.is(one)), today);
  const [open, setOpen] = useState<string | null | undefined>(undefined); // undefined: the latest one
  const [did, setDid] = useState<Record<string, 'happened' | 'gone'>>({}); // what ended just now: it says so in its place
  const [again, setAgain] = useState<Record<string, Wish>>({}); // what I want again since just now, as it was before
  const [kept, setKept] = useState<string | null>(null); // what I kept just now, after the help
  const [writes, setWrites] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null); // the words I kept just now, where they are no longer on the screen
  const [everyCame, setEveryCame] = useState(false);
  const [every, setEvery] = useState(false);

  const mineNow = now(all);
  const list = all.filter((one) => mineNow.includes(one) || one.id === kept || (one.id in did && !one.away));
  const shown = open === undefined ? list[0]?.id : open;
  const stays = (one: Wish) => gone.is(one) || one.id === shown || one.id === kept || one.id in did;
  const some = every ? list : list.slice(0, upTo(list, FIRST, stays));
  const were = all.map((one) => again[one.id] ?? one);
  const here = (one: Wish) => one.id in again || !list.some(({ id }) => id === one.id);
  const came = happened(were).filter(here);
  const once = letGo(were).filter(here);
  const rest = keptAway(were).filter(here);
  const cameSome = everyCame ? came : count ? [] : came.slice(0, upTo(came, FIRST, (one) => gone.is(one) || one.id in again));

  /** What I just did is said in the place of the wish, and no other one opens by itself. */
  const ends = (one: Wish, what: 'happened' | 'gone') => {
    put(one.id, [[what === 'happened' ? 'done' : 'gone', today]]);
    setDid({ ...did, [one.id]: what });
    setOpen(null);
  };
  const undoes = ({ id }: Wish, parts: Part[]) => {
    const { [id]: _, ...others } = did;
    put(id, parts);
    setDid(others);
    setOpen(id);
  };
  const wantAgain = (one: Wish) => {
    put(one.id, [['done', null], ['gone', null]]);
    if (!one.away) setAgain({ ...again, [one.id]: one });
  };
  const notAgain = ({ id }: Wish) => {
    const { [id]: was, ...others } = again;
    put(id, [['done', was.done], ['gone', was.gone]]);
    setAgain(others);
  };
  const removes = (one: Wish) => {
    if (one.id === shown) setOpen(null);
    gone.remove(one);
  };

  /** The whole of one: what I just did with it, only my words, or the wish itself. */
  const card = (one: Wish) =>
    did[one.id] === 'gone' ? (
      <DoneLine title={`I let it go: ${one.text}`} detail="It stays here as something I once wanted." onUndo={() => undoes(one, [['gone', null]])} />
    ) : did[one.id] === 'happened' ? (
      <Happened one={one} onDone={(done) => put(one.id, [['done', done]])} onUndo={() => undoes(one, [['done', null]])} />
    ) : one.risky ? (
      <OnlyMine on={one.on} words={[one.text, one.step]} onOut={() => removes(one)} />
    ) : (
      <WishCard one={one} onHappened={() => ends(one, 'happened')} onGone={() => ends(one, 'gone')} onAgain={() => wantAgain(one)} onRisky={() => setKept(one.id)} onOut={() => removes(one)} />
    );
  /** One that ended, in a row that opens, or in its place that I removed it or want it again. */
  const row = (one: Wish, last: boolean, line: string, button: string): ReactNode =>
    gone.is(one) ? (
      <RemovedRow key={one.id} title={removedWords(one.text, one.risky)} last={last} onUndo={() => gone.undo(one)} />
    ) : one.id in again ? (
      <RemovedRow key={one.id} title={AGAIN} last={last} onUndo={() => notAgain(one)} />
    ) : (
      <OpenRow key={one.id} title={one.text} line={line} last={last}>
        <Small>
          <Button title={button} kind="quiet" onPress={() => wantAgain(one)} />
          <RemoveIt what={one.text} onPress={() => gone.remove(one)} />
        </Small>
      </OpenRow>
    );

  return (
    <Screen padTop={false}>
      <InPlace some={some} title={(one) => one.text} line={(one) => wishLine(one, today)} card={(one) => (stays(one) ? card(one) : null)} gone={gone} onOpen={(one) => setOpen(one.id)} removed={(one) => removedWords(one.text, one.risky)} />
      <ShowAll all={list.filter((one) => !(one.id in did) && !gone.is(one)).length} shown={some.filter((one) => !(one.id in did) && !gone.is(one)).length} every={every} onChange={setEvery} />

      {writes || !list.length ? (
        <Card>
          {list.length ? null : <T soft>Something big I hope for, in my words. It stays here with one small first step, until it happens or I let it go.</T>}
          <Write
            typing="wish:new"
            field="wish"
            label="A big thing I want"
            placeholder="A greenhouse full of tomatoes"
            button="Keep it"
            anyway="Keep it all the same"
            onClose={list.length ? () => setWrites(false) : undefined}
            onKeep={(words, risky) => {
              const id = newId();
              put(id, [...wishing(words, today), ...(risky ? [RISKY] : [])]);
              setOpen(risky ? null : id);
              setKept(risky ? id : null);
              setFresh(risky || list.length < 2 ? null : words);
              setWrites(false);
            }}
          />
        </Card>
      ) : (
        <>
          <KeptLine words={fresh} />
          <Button title="Write down another one" icon="plus" kind="plain" onPress={() => (setFresh(null), setWrites(true))} />
        </>
      )}

      {count ? (
        <HowOften words={cameTrueWords(count)} count={count.count} note={cameTrueNote(count)}>
          {came.length ? <ShowAll all={came.length} shown={0} every={everyCame} words="that happened" onChange={setEveryCame} /> : null}
        </HowOften>
      ) : null}
      {cameSome.length ? (
        <View style={{ gap: 10 }}>
          {count ? null : <Heading title="What happened" />}
          <Group>{cameSome.map((one, i) => row(one, i === cameSome.length - 1, happenedLine(one), 'It hasn’t happened'))}</Group>
          {count ? null : <ShowAll all={came.length} shown={cameSome.length} every={everyCame} onChange={setEveryCame} />}
        </View>
      ) : null}
      {once.length ? (
        <Fold title="What I let go" detail="Things I once wanted" icon="archive" tint="plain">
          <Group>{once.map((one, i) => row(one, i === once.length - 1, `I let it go on ${dateIn(one.gone as string, today)}`, 'I want it again'))}</Group>
        </Fold>
      ) : null}
      {rest.length ? (
        <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
          {rest.map((one) => (
            <Fragment key={one.id}>{gone.is(one) ? <RemovedCard one={one} gone={gone} /> : one.id in again ? <DoneLine title={AGAIN} detail={UNDO_UNTIL} onUndo={() => notAgain(one)} /> : card(one)}</Fragment>
          ))}
        </Fold>
      ) : null}
    </Screen>
  );
}

/** What I want, my first step, and the two ways it can end. */
function WishCard({ one, onHappened, onGone, onAgain, onRisky, onOut }: { one: Wish; onHappened: () => void; onGone: () => void; onAgain: () => void; onRisky: () => void; onOut: () => void }) {
  const { today } = useLife();
  const { put } = useParts('wish');
  const [writes, setWrites] = useState(false);
  const [rewrites, setRewrites] = useState(false);
  const over = one.done !== null || one.gone !== null;
  const asks = writes || (!one.step && !one.apart && !over);
  // while I put the words right, nothing else in the card asks to be pressed
  if (rewrites)
    return (
      <Card>
        <T kind="small" soft>{`I wrote it on ${dateIn(one.on, today)}`}</T>
        <Rewrite typing={`wish:${one.id}:text`} field="wish" label="A big thing I want" words={one.text} onClose={() => setRewrites(false)} onKeep={(words, risky) => (put(one.id, [['text', words], ...(risky ? [RISKY] : [])]), risky ? onRisky() : undefined)} />
      </Card>
    );
  return (
    <Card>
      <T kind="small" soft>{`I wrote it on ${dateIn(one.on, today)}`}</T>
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
            once
            close="Leave it as it was"
            onClose={writes ? () => setWrites(false) : undefined}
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
          {over ? null : <Button title="Change it" label="Change my first step" kind="quiet" onPress={() => setWrites(true)} />}
        </>
      ) : null}
      {over || one.away ? null : <Button title="It happened" icon="check" kind="plain" onPress={onHappened} />}
      <Small>
        {over || !one.away ? null : <Button title="It happened" label={`It happened: ${one.text}`} kind="quiet" onPress={onHappened} />}
        {over || one.away ? null : <Button title="I’m letting it go" kind="quiet" onPress={onGone} />}
        {over ? <Button title={one.done ? 'It hasn’t happened' : 'I want it again'} label={`${one.done ? 'It hasn’t happened' : 'I want it again'}: ${one.text}`} kind="quiet" onPress={onAgain} /> : null}
        <Button title="Change the words" label={`Change the words: ${one.text}`} kind="quiet" onPress={() => setRewrites(true)} />
        <RemoveIt what={one.text} onPress={onOut} />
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
  useSpoken(`It happened: ${one.text}`);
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
