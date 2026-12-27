// What am I worried about? I write it down with its day, and it is closed until the day after: until then the page says only that it
// is closed and until when. Then my words come back, and it asks once how it was. How often it went better than I wrote is
// counted from my own answers. What tells of a death or an illness, or falls in a time I handle with care, closes and comes back
// too, without a question and without a count. The rules are in core/dread.ts and core/ahead-me.ts. Opened from Me; with `id`,
// from "How was it really?" there, it begins with that one alone.

import { Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { dateIn, dayAhead, RISKY } from '../../../core/ahead-me.ts';
import { addDays } from '../../../core/dates.ts';
import { answering, askedToday, better, betterWords, closedOnes, closedWords, closing, dreads, howLine, HOWS, onAnotherDay, openedApart, opensOn, over, WORSE, type Dread, type How } from '../../../core/dread.ts';
import { DoneLine, HowOften, RemovedRow, Said } from '../../../ui/ahead/parts';
import { DayPick, OnlyMine, OpenRow, RemovedCard, RemoveIt, ShowAll, Small, upTo, useApart, useParts, useRemoved, Write } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Heading, Icon, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';

/** This many of the ones that are over show at first. */
const FIRST = 3;

export default function DreadPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { today } = useLife();
  const apart = useApart();
  const { put } = useParts('dread');
  const gone = useRemoved('dread');
  const all = useMemo(() => dreads(gone.mine, today, apart), [gone.mine, today, apart]); // with what I removed on this page
  const asked = askedToday(all, today);
  const [alone, setAlone] = useState(typeof id === 'string' && id !== '');
  const [answered, setAnswered] = useState<string | null>(null); // the one I'm answering, also once it has its answer
  const [writes, setWrites] = useState(false);
  const [kept, setKept] = useState<string | null>(null); // what I kept just now, after the help
  const [away, setAway] = useState<string[]>([]); // what I put away just now
  const [every, setEvery] = useState(false);

  const now = all.find((one) => one.id === (answered ?? (alone ? id : asked?.id)) && !one.closed && !one.risky) ?? null;
  const only = alone && now !== null;
  // two of one day: once the first has its answer, the next one stands under it
  const next = !only && asked && asked !== now ? asked : null;
  const closed = closedOnes(all);
  const count = better(all.filter((one) => !gone.is(one)));
  const unanswered = openedApart(all);
  const back = all.filter((one) => one !== now && one !== next && (unanswered.includes(one) || away.includes(one.id)));
  const past = over(all, today).filter((one) => one !== now && !back.includes(one));
  const held = all.filter(({ risky }) => risky);
  const onTop = held.find((one) => one.id === kept || one.id === answered);
  const putAway = all.filter((one) => one.apart && !one.risky && !one.closed && one !== now && !back.includes(one));

  // it asks on one day only: the first on which I see it, and never for one that doesn't show here yet
  const first = asked && (asked === now || asked === next) && asked.asked === null && !gone.is(asked) ? asked.id : null;
  useEffect(() => {
    if (first) put(first, [['asked', today]]);
  }, [first, put, today]);

  /** One card, or in its place that I removed it. */
  const inPlace = (one: Dread, card: ReactNode) => <Fragment key={one.id}>{gone.is(one) ? <RemovedCard one={one} gone={gone} /> : card}</Fragment>;
  const mineOnly = (one: Dread) => inPlace(one, <OnlyMine on={one.on} words={[one.text, one.line]} onOut={() => gone.remove(one)} />);
  const opened = (one: Dread) =>
    inPlace(
      one,
      away.includes(one.id) ? (
        <DoneLine
          title="I put it away"
          detail={one.apart ? 'Later it waits under “Kept apart”' : 'Later it waits with the ones before'}
          onUndo={() => {
            put(one.id, [['asked', null]]);
            setAway(away.filter((other) => other !== one.id));
          }}
        />
      ) : (
        <Opened
          one={one}
          onAnswer={() => setAnswered(one.id)}
          onAway={() => {
            put(one.id, [['asked', today]]);
            setAway([...away, one.id]);
          }}
          onOut={() => gone.remove(one)}
        />
      ),
    );
  const list = (some: Dread[]) => (
    <Group>
      {some.map((one, i) => (gone.is(one) ? <RemovedRow key={one.id} last={i === some.length - 1} onUndo={() => gone.undo(one)} /> : <Past key={one.id} one={one} last={i === some.length - 1} onOut={() => gone.remove(one)} />))}
    </Group>
  );
  const some = every ? past : past.slice(0, upTo(past, FIRST, gone.is));
  const empty = !closed.length && !now && !next && !back.length && !onTop;

  return (
    <>
      <Stack.Screen options={{ title: only ? 'How was it really?' : 'What am I worried about?' }} />
      <Screen padTop={false}>
        {now ? opened(now) : null}
        {only ? (
          <Button title={past.length ? 'See how the others went' : 'Write down something else'} kind="plain" onPress={() => (setAnswered(now.id), setAlone(false))} />
        ) : (
          <>
            {next ? opened(next) : null}
            {back.map(opened)}
            {closed.map((one, i) => inPlace(one, <Closed one={one} first={i === 0} onOut={() => gone.remove(one)} />))}
            {onTop ? mineOnly(onTop) : null}
            {writes || empty ? (
              <NewOne
                first={!closed.length}
                onNotNow={empty ? undefined : () => setWrites(false)}
                onClose={(words, day, risky) => {
                  const next = newId();
                  put(next, [...closing(words, day, today), ...(risky ? [RISKY] : [])]);
                  setKept(risky ? next : null);
                  setWrites(false);
                }}
              />
            ) : (
              <Button title={closed.length ? 'Write down another one' : 'Write down something else'} icon="plus" kind="plain" onPress={() => setWrites(true)} />
            )}
            {count ? <HowOften words={betterWords(count)} count={count} note="Only the ones I answered." /> : null}
            {past.length ? (
              <View style={styles.past}>
                <Heading title={past.some(({ how }) => how) ? 'How they went' : 'The ones before'} />
                {list(some)}
                <ShowAll all={past.length} shown={some.length} every={every} onChange={setEvery} />
              </View>
            ) : null}
            {putAway.length || held.some((one) => one !== onTop) ? (
              <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
                {putAway.length ? list(putAway) : null}
                {held.filter((one) => one !== onTop).map(mineOnly)}
              </Fold>
            ) : null}
          </>
        )}
      </Screen>
    </>
  );
}

/** Something new, its day, and the button that closes it. */
function NewOne({ first, onNotNow, onClose }: { first: boolean; onNotNow?: () => void; onClose: (words: string, day: string | null, risky: boolean) => void }) {
  const { today } = useLife();
  const [day, setDay] = useState<string | null>(null);
  const [none, setNone] = useState(false);
  const until = none || day ? dayAhead(opensOn(none ? null : day, today), today) : '';
  return (
    <Card>
      <Write
        typing="dread:new"
        field="dread"
        label="What am I worried about?"
        placeholder="The driving test. I’ll stall at the first light."
        tall
        button={until ? `Close it until ${until}` : 'Put it away'}
        anyway="Keep it all the same"
        ready={none || day !== null}
        missing="It needs its day, so it knows when to open."
        onClose={onNotNow}
        onKeep={(words, risky) => onClose(words, none ? null : day, risky)}
      >
        {first ? (
          <T kind="small" soft>
            It stays closed until the day after, so I don’t have to look at it.
          </T>
        ) : null}
        <DayPick value={day} onChange={(one) => (setNone(false), setDay(one))} none={{ on: none, onPress: () => (setDay(null), setNone(true)) }} />
      </Write>
    </Card>
  );
}

/** One that is closed: only that it is, and until when. My words show when I ask for them, here in the same place. */
function Closed({ one, first, onOut }: { one: Dread; first: boolean; onOut: () => void }) {
  const { today } = useLife();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <View style={styles.closed}>
        <Icon name="lock" size={16} />
        <T kind="subheading" style={{ flex: 1 }}>{closedWords(one, today)}</T>
      </View>
      {open ? (
        <>
          <Said>{one.text}</Said>
          <Button title="Close it again" kind="plain" onPress={() => setOpen(false)} />
          <More one={one} onOut={onOut} />
        </>
      ) : (
        <>
          {first ? (
            <T soft>{one.apart || one.quiet ? 'Until then I don’t have to look at it.' : 'Then I say how it was. Until then I don’t have to look at it.'}</T>
          ) : null}
          <Button title="Open it again" kind="quiet" onPress={() => setOpen(true)} />
        </>
      )}
    </Card>
  );
}

/** One that is open: my words, and how it was. What is kept apart, or opens soon after a death, has no question: my words, room for a line, and to put it away. */
function Opened({ one, onAnswer, onAway, onOut }: { one: Dread; onAnswer: () => void; onAway: () => void; onOut: () => void }) {
  const { today } = useLife();
  return (
    <Card>
      <T kind="small" soft>{`I wrote on ${dateIn(one.on, today)}`}</T>
      <Said>{one.text}</Said>
      <Answer one={one} onAnswer={onAnswer} />
      {one.apart || one.quiet ? (
        <>
          <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} />
          <Button title="Put it away" kind="quiet" onPress={onAway} />
        </>
      ) : null}
      <More one={one} onOut={onOut} />
    </Card>
  );
}

/** How it was, in one tap that is kept at once and can be changed or taken back, and one line about it if I like. A second tap on my
 * answer takes only the answer back, never my line. */
function Answer({ one, onAnswer }: { one: Dread; onAnswer?: () => void }) {
  const { put } = useParts('dread');
  const [writes, setWrites] = useState(false);
  const [kept, setKept] = useState(false); // an answer I gave just now
  const still = one.apart || one.quiet; // no question
  const choose = (how: How) => {
    onAnswer?.();
    put(one.id, answering(one.how === how ? null : how));
    setKept(one.how !== how);
    if (one.how !== how) AccessibilityInfo.announceForAccessibility('Kept.');
  };
  const line = (words: string, risky: boolean) => {
    onAnswer?.();
    put(one.id, [['line', words || null], ...(risky ? [RISKY] : [])]);
    setWrites(false);
  };
  return (
    <>
      {still ? null : (
        <>
          <T kind="subheading" header>
            How was it really?
          </T>
          <Choices pick>
            {HOWS.map((how) => (
              <Choice key={how} title={how} on={one.how === how} onPress={() => choose(how)} />
            ))}
          </Choices>
          {kept && one.how ? (
            <T kind="small" soft>
              Kept.
            </T>
          ) : null}
        </>
      )}
      {one.line && !writes ? (
        <>
          <T>{one.line}</T>
          <Button title="Change my line" kind="quiet" onPress={() => setWrites(true)} />
        </>
      ) : one.how || still ? (
        <Write typing={`dread:${one.id}:line`} field="line" label="One line about it, if I like" placeholder="One line, if I like" saved={one.line ?? ''} button="Keep it" anyway="Keep it all the same" optional={!!one.line} once close="Leave it as it was" onClose={writes ? () => setWrites(false) : undefined} onKeep={line} />
      ) : (
        <T kind="small" soft>
          I don’t have to answer.
        </T>
      )}
      {one.how === WORSE && !still ? <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} /> : null}
    </>
  );
}

/** Another day for it, or removing it: small, under the rest. */
function More({ one, onOut }: { one: Dread; onOut: () => void }) {
  const { today } = useLife();
  const { put } = useParts('dread');
  const [moves, setMoves] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [none, setNone] = useState(false);
  const known = none || day !== null;
  if (moves)
    return (
      <View style={{ gap: 12 }}>
        <DayPick value={day} onChange={(to) => (setNone(false), setDay(to))} none={{ on: none, onPress: () => (setDay(null), setNone(true)) }} />
        <Button title={known ? `Close it until ${dayAhead(opensOn(none ? null : day, today), today)}` : 'Put it away'} disabled={!known} onPress={() => put(one.id, onAnotherDay(none ? null : day, today))} />
        <Button title="Leave it as it was" kind="quiet" onPress={() => setMoves(false)} />
      </View>
    );
  return (
    <Small>
      {one.how ? null : <Button title={one.closed ? 'It’s on another day' : 'It hasn’t happened yet'} kind="quiet" onPress={() => setMoves(true)} />}
      <RemoveIt what={one.text} onPress={onOut} />
    </Small>
  );
}

/** One that is over, in a row that opens in place. */
function Past({ one, last, onOut }: { one: Dread; last: boolean; onOut: () => void }) {
  const { today } = useLife();
  return (
    <OpenRow title={one.text} line={howLine(one, today)} last={last}>
      <Answer one={one} />
      <More one={one} onOut={onOut} />
    </OpenRow>
  );
}

const styles = StyleSheet.create({
  past: { gap: 10, marginTop: 6 },
  closed: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
