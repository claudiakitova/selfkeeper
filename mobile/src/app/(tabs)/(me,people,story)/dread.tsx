// What am I dreading? I write it down with its day, and it is closed until the day after: until then the page says only that it
// is closed and until when. Then my words come back, and it asks once how it was. How often it went better than I wrote is
// counted from my own answers. What tells of a death or an illness, or falls in a time I handle with care, closes and comes back
// too, without a question and without a count. The rules are in core/dread.ts and core/ahead-me.ts. Opened from Me; with `id`,
// from "How was it really?" there, it begins with that one alone.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dateIn, dayAhead, RISKY } from '../../../core/ahead-me.ts';
import { addDays } from '../../../core/dates.ts';
import { answering, askedToday, better, betterWords, closedOnes, closedWords, closing, dreads, howLine, HOWS, onAnotherDay, openedApart, over, WORSE, type Dread, type How } from '../../../core/dread.ts';
import { DoneLine, HowOften, Said } from '../../../ui/ahead/parts';
import { DayPick, useApart, useParts, Write } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Heading, Icon, Label, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

/** Until when a dread without a day is closed. */
const A_MONTH = 30;
/** This many of the ones that are over show at first. */
const FIRST = 3;

export default function DreadPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { mine, today } = useLife();
  const apart = useApart();
  const { put, takeOut } = useParts('dread');
  const all = useMemo(() => dreads(mine, today, apart), [mine, today, apart]);
  const asked = askedToday(all, today);
  const [alone, setAlone] = useState(typeof id === 'string' && id !== '');
  const [answered, setAnswered] = useState<string | null>(null); // the one I'm answering, also once it has its answer
  const [writes, setWrites] = useState(false);
  const [took, setTook] = useState<{ back: () => void } | null>(null);
  const [every, setEvery] = useState(false);

  const now = all.find((one) => one.id === (answered ?? (alone ? id : asked?.id)) && !one.closed) ?? null;
  const only = alone && now !== null;
  const closed = closedOnes(all);
  const count = better(all);
  const past = over(all, today).filter((one) => one !== now);
  const back = openedApart(all).filter((one) => one !== now);
  const putAway = all.filter((one) => one.apart && !one.closed && one !== now && !back.includes(one));

  // it asks on one day only: the first on which I see it
  const first = asked && asked.asked === null ? asked.id : null;
  useEffect(() => {
    if (first) put(first, [['asked', today]]);
  }, [first, put, today]);

  const out = (one: Dread) => {
    setTook({ back: takeOut(one.id) });
    if (one.id === answered) setAnswered(null);
  };
  const opened = (one: Dread) => <Opened key={one.id} one={one} onAnswer={() => setAnswered(one.id)} onOut={() => out(one)} />;

  return (
    <>
      <Stack.Screen options={{ title: only ? 'How was it really?' : 'What am I dreading?' }} />
      <Screen padTop={false}>
        {now ? opened(now) : null}
        {took ? <DoneLine title="I took it out." onUndo={() => (took.back(), setTook(null))} /> : null}
        {only ? (
          <Button title={past.length ? 'See how the others went' : 'Write down something else'} kind="plain" onPress={() => (setAnswered(now.id), setAlone(false))} />
        ) : (
          <>
            {back.map(opened)}
            {closed.map((one, i) => (
              <Closed key={one.id} one={one} first={i === 0} onOut={() => out(one)} />
            ))}
            {writes || (!closed.length && !now && !back.length) ? (
              <NewOne
                first={!closed.length}
                onClose={(words, day, risky) => {
                  put(newId(), [...closing(words, day, today), ...(risky ? [RISKY] : [])]);
                  setWrites(false);
                  setTook(null);
                }}
              />
            ) : (
              <Button title={closed.length ? 'Write down another one' : 'Write down something else'} icon="plus" kind="plain" onPress={() => setWrites(true)} />
            )}
            {count ? <HowOften words={betterWords(count)} count={count} note="Only the ones I answered." /> : null}
            {past.length ? (
              <View style={styles.past}>
                <Heading title={past.some(({ how }) => how) ? 'How they went' : 'The ones before'} />
                <Group>
                  {(every ? past : past.slice(0, FIRST)).map((one, i, shown) => (
                    <Past key={one.id} one={one} last={i === shown.length - 1} onOut={() => out(one)} />
                  ))}
                </Group>
                {past.length > FIRST ? <Button title={every ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEvery(!every)} /> : null}
              </View>
            ) : null}
            {putAway.length ? (
              <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
                <Group>
                  {putAway.map((one, i) => (
                    <Past key={one.id} one={one} last={i === putAway.length - 1} onOut={() => out(one)} />
                  ))}
                </Group>
              </Fold>
            ) : null}
          </>
        )}
      </Screen>
    </>
  );
}

/** Something new, its day, and the button that closes it. */
function NewOne({ first, onClose }: { first: boolean; onClose: (words: string, day: string, risky: boolean) => void }) {
  const { today } = useLife();
  const [day, setDay] = useState<string | null>(null);
  const [none, setNone] = useState(false);
  const last = none ? addDays(today, A_MONTH - 1) : day;
  const until = last ? dayAhead(addDays(last, 1), today) : '';
  return (
    <Card>
      <Write
        typing="dread:new"
        field="dread"
        label="What am I dreading?"
        placeholder="The presentation. They’ll ask about the budget and I’ll freeze."
        tall
        button={until ? `Close it until ${until}` : 'Close it'}
        anyway="Close it all the same"
        ready={last !== null}
        missing="It needs its day, so it knows when to open."
        onKeep={(words, risky) => last && onClose(words, last, risky)}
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
        <T kind="subheading" style={{ flex: 1 }}>{`${closedWords(one, today)}.`}</T>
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
            <T soft>{one.apart ? 'Until then I don’t have to look at it.' : 'Then I say how it was. Until then I don’t have to look at it.'}</T>
          ) : null}
          <Button title="Open it again" kind="quiet" onPress={() => setOpen(true)} />
        </>
      )}
    </Card>
  );
}

/** One that is open: my words, and how it was. What is kept apart has no question: my words, room for a line, and to put it away. */
function Opened({ one, onAnswer, onOut }: { one: Dread; onAnswer: () => void; onOut: () => void }) {
  const { today } = useLife();
  const { put } = useParts('dread');
  return (
    <Card>
      <Label>{`I wrote on ${dateIn(one.on, today)}`}</Label>
      <Said>{one.text}</Said>
      <Answer one={one} onAnswer={onAnswer} />
      {one.apart ? (
        <>
          <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} />
          <Button title="Put it away" kind="quiet" onPress={() => put(one.id, [['asked', today]])} />
        </>
      ) : null}
      <More one={one} onOut={onOut} />
    </Card>
  );
}

/** How it was, in one tap that is kept at once and can be changed or taken back, and one line about it if I like. */
function Answer({ one, onAnswer }: { one: Dread; onAnswer?: () => void }) {
  const { put } = useParts('dread');
  const [writes, setWrites] = useState(false);
  const choose = (how: How) => {
    onAnswer?.();
    put(one.id, one.how === how ? answering(null) : [['how', how]]);
  };
  const line = (words: string, risky: boolean) => {
    onAnswer?.();
    put(one.id, [['line', words || null], ...(risky ? [RISKY] : [])]);
    setWrites(false);
  };
  return (
    <>
      {one.apart ? null : (
        <>
          <T kind="subheading">How was it really?</T>
          <Choices pick>
            {HOWS.map((how) => (
              <Choice key={how} title={how} on={one.how === how} onPress={() => choose(how)} />
            ))}
          </Choices>
        </>
      )}
      {one.line && !writes ? (
        <>
          <T>{one.line}</T>
          <Button title="Change my line" kind="quiet" onPress={() => setWrites(true)} />
        </>
      ) : one.how || one.apart ? (
        <Write typing={`dread:${one.id}:line`} field="other" label="One line about it, if I like" placeholder="One line, if I like" saved={one.line ?? ''} button="Keep it" anyway="Keep it all the same" optional={!!one.line} onKeep={line} />
      ) : (
        <T kind="small" soft>
          It asks once. If I don’t answer, it doesn’t count.
        </T>
      )}
      {one.how === WORSE && !one.apart ? <Button title="I’m having a hard day" kind="plain" onPress={() => goTo('/hard')} /> : null}
    </>
  );
}

/** Another day for it, or taking it out: small, under the rest. */
function More({ one, onOut }: { one: Dread; onOut: () => void }) {
  const { today } = useLife();
  const { put } = useParts('dread');
  const [moves, setMoves] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  if (moves)
    return (
      <View style={{ gap: 12 }}>
        <DayPick value={day} onChange={setDay} />
        <Button title={day ? `Close it until ${dayAhead(addDays(day, 1), today)}` : 'Close it'} disabled={!day} onPress={() => day && put(one.id, onAnotherDay(day))} />
        <Button title="Leave it as it was" kind="quiet" onPress={() => setMoves(false)} />
      </View>
    );
  return (
    <View style={styles.more}>
      {one.how ? null : (
        <View style={styles.small}>
          <Button title={one.closed ? 'It’s on another day' : 'It hasn’t happened yet'} kind="quiet" onPress={() => setMoves(true)} />
        </View>
      )}
      <View style={styles.small}>
        <Button title="Take it out" kind="quiet" onPress={onOut} />
      </View>
    </View>
  );
}

/** One that is over, in a row that opens in place. */
function Past({ one, last, onOut }: { one: Dread; last: boolean; onOut: () => void }) {
  const { today } = useLife();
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
            {howLine(one, today)}
          </T>
        </View>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={13} color={c.faint} />
        </View>
      </Pressable>
      {open ? (
        <View style={styles.inside}>
          <Answer one={one} />
          <More one={one} onOut={onOut} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  past: { gap: 10, marginTop: 6 },
  closed: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  more: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  small: { maxWidth: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 16, paddingVertical: 12 },
  inside: { gap: 12, paddingHorizontal: 16, paddingBottom: 14 },
});
