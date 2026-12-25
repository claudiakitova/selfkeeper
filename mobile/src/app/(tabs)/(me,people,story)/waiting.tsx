// On my list: one thing that has waited, and a clock to see how little it takes. What is here I typed, or it waits in my phone's
// reminders without a day. The clock is the time it was started (core/chores.ts), so it counts on with the phone locked and the app
// closed. Selfkeeper never changes a reminder, and says so once, when I finish one or take it off. The reminders can be left out of
// this list as a whole, at its end. Opened from Me; with `id`, at that one.

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, TextInput, View } from 'react-native';

import { inDanger, partsOf, RISKY, type Part } from '../../../core/ahead-me.ts';
import {
  adding, again, backWords, cleared, clockWords, comeBack, doneChores, doneLine, elapsed, finishing, heldChores, laterChores, lastTime, leftOn, minutesWords, offList, openChores, OUT_KEY, puttingOff, remindersOut, runningChore, sinceWords, starting, stopping, takingOff,
  typedMinutes, underAnHour, underAnHourWords, waitedWords, type Chore,
} from '../../../core/chores.ts';
import { useChores } from '../../../ui/ahead/chores';
import { DoneLine, HowOften } from '../../../ui/ahead/parts';
import { OnlyMine, OpenRow, Small, useParts, Write } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Heading, Label, Row, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

/** This many of what waits, and of what is done, show at first. */
const FIRST = 6;

/** The moment a button is pressed. */
const time = () => Date.now();

/** What I just did with one, and the way back to exactly how it was. `ran`: its clock may have been left on, for this long. */
type Did = { what: 'done' | 'later' | 'off' | 'out'; id: string; ran?: number; back: () => void };

export default function WaitingPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { mine, setMine, today, source, phone } = useLife();
  const { put } = useParts('chore');
  const all = useChores();
  const [open, setOpen] = useState<string | null | undefined>(typeof id === 'string' && id ? id : undefined); // undefined: the first one
  const [did, setDid] = useState<Did | null>(null);
  const [kept, setKept] = useState<string | null>(null); // what I kept just now, after the help
  const [writes, setWrites] = useState(false);
  const [every, setEvery] = useState(false);
  const [everyDone, setEveryDone] = useState(false);

  /** A reminder never went through the help: when it says such a thing, it has only its words here too. */
  const heavy = (one: Chore) => inDanger(one.text, 'chore', mine);
  const running = runningChore(all);
  const waits = openChores(all, today);
  const mineNow = running ? [running, ...waits.filter((one) => one !== running)] : waits;
  const shown = mineNow.find((one) => one.id === open) ?? (open === undefined || running ? (running ?? mineNow.find((one) => !one.apart && !heavy(one))) : undefined);
  const held = heldChores(all);
  const onTop = held.find((one) => one.id === kept);
  const others = mineNow.filter((one) => one !== shown);
  const later = laterChores(all, today);
  const off = offList(all);
  const past = doneChores(all);
  const last = did ? all.find((one) => one.id === did.id) : undefined;
  const count = underAnHour(all);

  /** Does it, shows it on top, and opens no other one by itself under it. */
  const does = (one: Chore, what: Did['what'], parts: Part[], ran?: number) => {
    const before = partsOf(mine, 'chore', one.id);
    put(one.id, parts);
    setOpen(null);
    setDid({ what, id: one.id, ran, back: () => (put(one.id, [...cleared, ...before]), setOpen(one.id), setDid(null)) });
  };
  const opens = (next: string) => {
    setOpen(next);
    setDid(null);
  };
  const start = (one: Chore) => {
    const now = time();
    if (running && running.id !== one.id) put(running.id, stopping(running, now)); // one clock at a time
    put(one.id, starting(one, now));
    opens(one.id);
  };
  const done = (one: Chore) => {
    const now = time();
    const left = leftOn(one, now);
    does(one, 'done', finishing(one, now, today, left ? false : undefined), left ? elapsed(one, now) : undefined);
  };

  return (
    <Screen padTop={false}>
      {did?.what === 'done' && last?.done ? (
        <DoneCard key={did.id} one={last} ran={did.ran} onMinutes={(minutes) => put(last.id, [['minutes', String(minutes)]])} onUndo={did.back} />
      ) : did?.what === 'later' && last?.back ? (
        <DoneLine title={last.text} detail={`${backWords(last, today)} Until then it’s quiet.`} onUndo={did.back} />
      ) : did?.what === 'off' && last?.gone ? (
        <DoneLine title="Off my list." detail={last.reminder ? `${last.text}. ${NOTHING_THERE}` : last.text} onUndo={did.back} />
      ) : did?.what === 'out' ? (
        <DoneLine title="I took it out." onUndo={did.back} />
      ) : null}

      {onTop ? <OnlyMine on={onTop.on} words={[onTop.text]} onOut={() => does(onTop, 'out', cleared)} /> : null}
      {shown && heavy(shown) ? (
        <OnlyMine key={shown.id} on={shown.on} words={[shown.text]} out={shown.reminder ? 'Take it off this list' : 'Remove it'} onOut={() => (shown.reminder ? does(shown, 'off', takingOff(shown, today, time())) : does(shown, 'out', cleared))} />
      ) : shown ? (
        <ChoreCard
          key={shown.id}
          one={shown}
          before={lastTime(all, shown, today)}
          onStart={() => start(shown)}
          onStop={() => put(shown.id, stopping(shown, time()))}
          onDone={() => done(shown)}
          onLater={(day) => does(shown, 'later', puttingOff(shown, day, time()))}
          onOff={() => does(shown, 'off', takingOff(shown, today, time()))}
          onOut={shown.reminder ? undefined : () => does(shown, 'out', cleared)}
        />
      ) : null}

      {others.length ? (
        <View style={styles.part}>
          {shown ? <Heading title="Also on my list" /> : null}
          <Group>
            {(every ? others : others.slice(0, FIRST)).map((one, i, some) => (
              <Row key={one.id} title={one.text} detail={one === running ? 'The clock is running' : sinceWords(one, today)} last={i === some.length - 1} onPress={() => opens(one.id)} />
            ))}
          </Group>
          {others.length > FIRST ? <Button title={every ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEvery(!every)} /> : null}
        </View>
      ) : null}

      {writes || (!mineNow.length && !did && !onTop) ? (
        <Card>
          {mineNow.length ? null : (
            <>
              <T kind="subheading">Nothing is waiting today.</T>
              {all.length ? null : (
                <T kind="small" soft>
                  I can write down something small I keep putting off, and see how long it takes.
                </T>
              )}
            </>
          )}
          <Write
            typing="chore:new"
            field="chore"
            label="Something small that waits"
            placeholder="The gray coat needs a button"
            button="Put it on my list"
            anyway="Put it there all the same"
            onKeep={(words, risky) => {
              const next = newId();
              put(next, [...adding(words, today), ...(risky ? [RISKY] : [])]);
              if (risky) {
                setKept(next);
                setOpen(null);
                setDid(null);
              } else opens(next);
              setWrites(false);
            }}
          />
        </Card>
      ) : (
        <Button title={mineNow.length ? 'Put another one on my list' : 'Put something on my list'} icon="plus" kind="plain" onPress={() => setWrites(true)} />
      )}
      {source === 'mine' && phone.can.reminders && !phone.on.reminders ? (
        <Group>
          <Row icon="check" tint="calendar" title="Reminders" detail="The ones without a day can wait here too" onPress={() => goTo('/reminders')} last />
        </Group>
      ) : null}

      {count ? <HowOften words={underAnHourWords(count)} count={count} note="Only the ones I timed." /> : null}
      {later.length ? (
        <Fold title="Coming back" detail="Each on its day" icon="moon" tint="plain">
          <Group>
            {later.map((one, i) => (
              <OpenRow key={one.id} title={one.text} line={backWords(one, today).slice(0, -1)} last={i === later.length - 1}>
                <Button title="Bring it back now" kind="quiet" onPress={() => (put(one.id, [['back', null]]), opens(one.id))} />
              </OpenRow>
            ))}
          </Group>
        </Fold>
      ) : null}
      {past.length ? (
        <Fold title="What I got done" detail="With how long it took" icon="check" tint="plain">
          <Group>
            {(everyDone ? past : past.slice(0, FIRST)).map((one, i, some) => (
              <OpenRow key={one.id} title={one.text} line={doneLine(one, today)} last={i === some.length - 1}>
                {waitedWords(one) ? (
                  <T kind="small" soft>
                    {waitedWords(one)}
                  </T>
                ) : null}
                <Button title="It isn’t done" kind="quiet" onPress={() => put(one.id, again(one))} />
              </OpenRow>
            ))}
          </Group>
          {past.length > FIRST ? <Button title={everyDone ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setEveryDone(!everyDone)} /> : null}
        </Fold>
      ) : null}
      {held.some((one) => one !== onTop) ? (
        <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
          {held.filter((one) => one !== onTop).map((one) => (
            <OnlyMine key={one.id} on={one.on} words={[one.text]} onOut={() => does(one, 'out', cleared)} />
          ))}
        </Fold>
      ) : null}
      {remindersOut(mine) ? (
        <DoneLine title="My reminders aren’t on this list." detail="They stay in Reminders as they are." onUndo={() => setMine(OUT_KEY, null)} />
      ) : waits.some(({ reminder }) => reminder) || later.some(({ reminder }) => reminder) ? (
        <View>
          <T kind="small" soft>
            My reminders without a day wait here too.
          </T>
          <Button title="Leave my reminders out" kind="quiet" onPress={() => setMine(OUT_KEY, today)} />
        </View>
      ) : null}
      {off.length ? (
        <Fold title="Off my list" detail="What I don’t have to do" icon="archive" tint="plain">
          <Group>
            {off.map((one, i) => (
              <OpenRow key={one.id} title={one.text} line={sinceWords(one, today).replace('On', 'It was on')} last={i === off.length - 1}>
                <Button title="Put it back on my list" kind="quiet" onPress={() => put(one.id, again(one))} />
              </OpenRow>
            ))}
          </Group>
        </Fold>
      ) : null}
    </Screen>
  );
}

const NOTHING_THERE = 'I tick it off in Reminders myself. Selfkeeper changes nothing there.';

/** The clock as it runs: looked at again each second, and at once when I come back to the app. A screen reader hears the minutes
 * when it stands on it, and isn't told each second. */
function Clock({ one }: { one: Chore }) {
  const [now, setNow] = useState(() => Date.now());
  const runs = one.running !== null;
  useEffect(() => {
    if (!runs) return;
    const look = () => setNow(Date.now());
    look();
    const every = setInterval(look, 1000);
    const back = AppState.addEventListener('change', (state) => (state === 'active' ? look() : undefined));
    return () => {
      clearInterval(every);
      back.remove();
    };
  }, [runs]);
  const ran = elapsed(one, now);
  const said = minutesWords(Math.floor(ran / 60_000));
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={runs ? `The clock is running. ${said}` : `The clock is stopped. ${said}`} style={{ gap: 2 }}>
      <T kind="title" style={styles.clock}>
        {clockWords(ran)}
      </T>
      <T kind="small" soft>
        {runs ? 'It counts on with the phone locked or the app closed.' : 'The clock is stopped.'}
      </T>
    </View>
  );
}

/** One thing that waits: the clock, done, or not today. */
function ChoreCard({
  one,
  before,
  onStart,
  onStop,
  onDone,
  onLater,
  onOff,
  onOut,
}: {
  one: Chore;
  before: string | null;
  onStart: () => void;
  onStop: () => void;
  onDone: () => void;
  onLater: (day: string) => void;
  onOff: () => void;
  onOut?: () => void;
}) {
  const { today } = useLife();
  const [not, setNot] = useState(false);
  const runs = one.running !== null;
  return (
    <Card>
      <Label>{sinceWords(one, today)}</Label>
      <T kind="heading" header>
        {one.text}
      </T>
      {before ? (
        <T kind="small" soft>
          {before}
        </T>
      ) : null}
      {runs || one.spent ? <Clock one={one} /> : null}
      {not ? (
        <>
          <T kind="subheading">When should it come back?</T>
          <Choices>
            {comeBack(today).map(({ title, day }) => (
              <Choice key={title} title={title} onPress={() => onLater(day)} />
            ))}
          </Choices>
          <Small>
            <Button title="Take it off my list" kind="quiet" onPress={onOff} />
            {onOut ? <Button title="Take it out" kind="quiet" onPress={onOut} /> : null}
            <Button title="Leave it here" kind="quiet" onPress={() => setNot(false)} />
          </Small>
        </>
      ) : (
        <>
          {runs ? <Button title="Done" icon="check" onPress={onDone} /> : <Button title={one.spent ? 'Start the clock again' : 'Start the clock'} onPress={onStart} />}
          {runs ? <Button title="Stop for now" kind="plain" onPress={onStop} /> : <Button title="Not today" kind="plain" onPress={() => setNot(true)} />}
          {runs ? null : <Button title="It’s done" kind="quiet" onPress={onDone} />}
        </>
      )}
    </Card>
  );
}

/** How long it took and how long it had waited, with a way to put the time right. */
function DoneCard({ one, ran, onMinutes, onUndo }: { one: Chore; ran?: number; onMinutes: (minutes: number) => void; onUndo: () => void }) {
  const c = useColors();
  const [asks, setAsks] = useState(ran !== undefined);
  const [typed, setTyped] = useState('');
  const minutes = typedMinutes(typed);
  const keep = (value: number) => {
    onMinutes(value);
    setAsks(false);
  };
  const waited = waitedWords(one);
  return (
    <Card>
      <Label>{one.text}</Label>
      <T kind="heading" header>
        {one.minutes === null ? 'Done.' : `${minutesWords(one.minutes)}.`}
      </T>
      {waited ? <T>{waited}</T> : null}
      {one.reminder ? (
        <T kind="small" soft>
          {NOTHING_THERE}
        </T>
      ) : null}
      {asks ? (
        <View style={styles.part}>
          <T kind="small">{ran === undefined ? 'How many minutes did it take?' : `The clock ran for ${minutesWords(Math.floor(ran / 60_000))}. How many minutes was I at it?`}</T>
          <TextInput
            style={[styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }]}
            value={typed}
            onChangeText={(text) => setTyped(text.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            placeholder="20"
            placeholderTextColor={c.soft}
            accessibilityLabel="Minutes it took, a number"
          />
          <Button title="Keep the time" kind="plain" disabled={minutes === null} onPress={() => keep(minutes ?? 0)} />
          {ran === undefined ? null : <Button title="I was at it all that time" kind="quiet" onPress={() => keep(Math.floor(ran / 60_000))} />}
        </View>
      ) : null}
      <Small>
        {asks ? null : <Button title={one.minutes === null ? 'Say how long it took' : 'Change the time'} kind="quiet" onPress={() => setAsks(true)} />}
        <Button title="Undo" kind="quiet" onPress={onUndo} />
      </Small>
    </Card>
  );
}

const styles = StyleSheet.create({
  part: { gap: 10 },
  clock: { fontVariant: ['tabular-nums'] },
  field: { width: 110, borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 48 },
});
