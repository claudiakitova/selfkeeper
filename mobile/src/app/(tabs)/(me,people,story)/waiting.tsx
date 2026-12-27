// On my list: one thing that has waited, and a clock to see how little it takes. What is here I typed, or it waits in my phone's
// reminders without a day. The clock is the time it was started (core/chores.ts), so it counts on with the phone locked and the app
// closed. Selfkeeper never changes a reminder, and says so once, when I finish one or take it off. Whatever I do
// with one is said in its place in the list, with the way back. The reminders can be left out of
// this list as a whole, at its end. Opened from Me; with `id`, at that one.

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, TextInput, View } from 'react-native';

import { inDanger, partsOf, RISKY, type Part } from '../../../core/ahead-me.ts';
import {
  adding, again, backWords, cleared, clockWords, comeBack, doneChores, doneLine, elapsed, finishing, heldChores, laterChores, lastTime, leftOn, minutesWords, offList, openChores, OUT_KEY, puttingOff, remindersOut, runningChore, sinceWords, starting, stopping, takingOff,
  typedMinutes, underAnHour, underAnHourWords, waitedWords, type Chore,
} from '../../../core/chores.ts';
import { useChores } from '../../../ui/ahead/chores';
import { DoneLine, HowOften, RemovedRow, removedWords } from '../../../ui/ahead/parts';
import { InPlace, KeptLine, OnlyMine, OpenRow, RemovedCard, RemoveIt, Rewrite, ShowAll, Small, upTo, useParts, useRemoved, useSpoken, Write } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { asHeader, Button, Card, Group, Row, Screen, T, useFieldWidth } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

/** This many of what waits, and of what is done, show at first. */
const FIRST = 6;

/** The moment a button is pressed. */
const time = () => Date.now();

/** What I did with one just now, all it had before, and the way it was then. `ran`: its clock may have been left on, for this long. */
type Did = { what: 'done' | 'later' | 'off' | 'again'; before: Part[]; was: Chore; ran?: number };

export default function WaitingPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { mine, setMine, today, source, phone } = useLife();
  const { put } = useParts('chore');
  const gone = useRemoved('chore');
  const all = useChores(gone.mine); // with what I removed on this page
  const running = runningChore(all);
  const [front] = useState(() => [id, running?.id]); // what I came for, and the clock that ran then, come first
  const [open, setOpen] = useState<string | null | undefined>(typeof id === 'string' && id ? id : undefined); // undefined: the first one
  const [did, setDid] = useState<Record<string, Did>>({});
  const [kept, setKept] = useState<string | null>(null); // what I kept just now, after the help
  const [writes, setWrites] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null); // the words I kept just now, where they are no longer on the screen
  const [every, setEvery] = useState(false);
  const [everyDone, setEveryDone] = useState(false);

  /** A reminder never went through the help: when it says such a thing, it has only its words here too. */
  const heavy = (one: Chore) => inDanger(one.text, 'chore', mine);
  const waits = openChores(all, today);
  const known = all.filter((one) => waits.includes(one) || one.id === kept || (did[one.id] && did[one.id].what !== 'again'));
  const list = [...front.flatMap((first, i) => known.filter((one) => one.id === first && front.indexOf(first) === i)), ...known.filter((one) => !front.includes(one.id))];
  const shown = open === undefined ? (running ?? waits.find((one) => !one.apart && !heavy(one) && !gone.is(one)))?.id : open;
  const isDone = (one: Chore) => one.id in did && did[one.id].what !== 'again';
  const stays = (one: Chore) => gone.is(one) || one === running || one.id === shown || one.id === kept || isDone(one);
  const some = every ? list : list.filter((one, i) => i < FIRST || stays(one));
  const were = all.map((one) => (did[one.id]?.what === 'again' ? did[one.id].was : one));
  const here = (one: Chore) => did[one.id]?.what === 'again' || !list.some((other) => other.id === one.id);
  const later = laterChores(were, today).filter(here);
  const off = offList(were).filter(here);
  const past = doneChores(were).filter(here);
  const pastSome = everyDone ? past : past.slice(0, upTo(past, FIRST, (one) => gone.is(one) || one.id in did));
  const held = heldChores(all).filter(here);
  const live = all.filter((one) => !gone.is(one));
  const count = underAnHour(live);

  /** Does it and says so in its place, and opens no other one by itself. */
  const does = (one: Chore, what: Did['what'], parts: Part[], ran?: number) => {
    const before = partsOf(mine, 'chore', one.id);
    put(one.id, parts);
    setDid({ ...did, [one.id]: { what, before, was: one, ran } });
    setOpen(what === 'again' ? one.id : null);
  };
  const undo = (one: Chore) => {
    const { [one.id]: was, ...others } = did;
    put(one.id, [...cleared, ...was.before]);
    setDid(others);
    setOpen(was.what === 'again' ? null : one.id);
  };
  const start = (one: Chore) => {
    const now = time();
    if (running && running.id !== one.id) put(running.id, stopping(running, now)); // one clock at a time
    put(one.id, starting(one, now));
    setOpen(one.id);
  };
  const done = (one: Chore) => {
    const now = time();
    const left = leftOn(one, now);
    does(one, 'done', finishing(one, now, today, left ? false : undefined), left ? elapsed(one, now) : undefined);
  };
  const removes = (one: Chore) => {
    if (one.id === shown) setOpen(null);
    gone.remove(one);
  };
  const takesOff = (one: Chore) => does(one, 'off', takingOff(one, today, time()));

  /** The whole of one: what I just did with it, only my words, or the thing itself with its clock. */
  const card = (one: Chore) => {
    const now = isDone(one) ? did[one.id] : null;
    if (now?.what === 'done') return <DoneCard one={one} ran={now.ran} onMinutes={(minutes) => put(one.id, [['minutes', String(minutes)]])} onUndo={() => undo(one)} />;
    if (now?.what === 'later') return <DoneLine title={`Not today: ${one.text}`} detail={`${backWords(one, today)} Until then it’s quiet.`} onUndo={() => undo(one)} />;
    if (now) return <DoneLine title="It’s off my list" detail={[heavy(one) ? '' : one.text.replace(/[.…]+$/u, ''), one.reminder ? NOTHING_THERE : ''].filter(Boolean).join('. ') || undefined} onUndo={() => undo(one)} />;
    if (one.risky || heavy(one)) return <OnlyMine on={one.on} words={[one.text]} out={one.reminder ? 'Take it off this list' : undefined} onOut={() => (one.reminder ? takesOff(one) : removes(one))} />;
    return (
      <ChoreCard
        one={one}
        before={lastTime(live, one, today)}
        onStart={() => start(one)}
        onStop={() => put(one.id, stopping(one, time()))}
        onDone={() => done(one)}
        onLater={(day) => does(one, 'later', puttingOff(one, day, time()))}
        onOff={() => takesOff(one)}
        onOut={one.reminder ? undefined : () => removes(one)}
        onWords={one.reminder ? undefined : (words, risky) => (put(one.id, [['text', words], ...(risky ? [RISKY] : [])]), risky ? setKept(one.id) : undefined)}
        onShow={one.hidden ? () => put(one.id, [['hidden', null]]) : undefined}
      />
    );
  };
  /** One that isn't on the list now, in a row that opens, or in its place that it is there again or that I removed it. */
  const row = (one: Chore, last: boolean, line: string, button: string, parts: Part[], more?: ReactNode): ReactNode =>
    gone.is(one) ? (
      <RemovedRow key={one.id} title={removedWords(one.text, one.risky || heavy(one))} last={last} onUndo={() => gone.undo(one)} />
    ) : one.id in did ? (
      <RemovedRow key={one.id} title="It’s on my list again" last={last} onUndo={() => undo(one)} />
    ) : (
      <OpenRow key={one.id} title={one.text} line={line} last={last}>
        {more}
        <Small>
          <Button title={button} kind="quiet" onPress={() => does(one, 'again', parts)} />
          {one.reminder ? null : <RemoveIt what={one.text} onPress={() => gone.remove(one)} />}
        </Small>
      </OpenRow>
    );

  return (
    <Screen padTop={false}>
      <InPlace some={some} title={(one) => one.text} line={(one) => (one.spent ? `${minutesWords(Math.floor(one.spent / 60_000))} so far. The clock is stopped` : sinceWords(one, today))} card={(one) => (stays(one) ? card(one) : null)} gone={gone} onOpen={(one) => setOpen(one.id)} removed={(one) => removedWords(one.text, one.risky || heavy(one))} />
      <ShowAll all={list.filter((one) => !(one.id in did) && !gone.is(one)).length} shown={some.filter((one) => !(one.id in did) && !gone.is(one)).length} every={every} onChange={setEvery} />

      {writes || !list.length ? (
        <Card>
          {list.length ? null : (
            <>
              <T kind="subheading">Nothing is waiting today</T>
              {all.length ? null : (
                <T kind="small" soft>
                  I can write down something small I keep putting off, and see how long it takes
                </T>
              )}
            </>
          )}
          <Write
            typing="chore:new"
            field="chore"
            label="Something small that waits"
            placeholder="The kitchen tap drips"
            button="Put it on my list"
            anyway="Put it there all the same"
            onClose={list.length ? () => setWrites(false) : undefined}
            onKeep={(words, risky) => {
              const next = newId();
              put(next, [...adding(words, today), ...(risky ? [RISKY] : [])]);
              setKept(risky ? next : null);
              setFresh(risky || list.length < 2 ? null : words);
              setOpen(risky ? null : next);
              setWrites(false);
            }}
          />
        </Card>
      ) : (
        <>
          <KeptLine words={fresh} />
          <Button title="Put another one on my list" icon="plus" kind="plain" onPress={() => (setFresh(null), setWrites(true))} />
        </>
      )}
      {source === 'mine' && phone.can.reminders && !phone.on.reminders ? (
        <Group>
          <Row icon="check" tint="calendar" title="Reminders" detail="The ones without a day can wait here too" onPress={() => goTo('/reminders')} last />
        </Group>
      ) : null}

      {count ? <HowOften words={underAnHourWords(count)} count={count} note="Only the ones I timed." /> : null}
      {later.length ? (
        <Fold title="Coming back" detail="Each on its day" icon="moon" tint="plain">
          <Group>{later.map((one, i) => row(one, i === later.length - 1, backWords(one, today).slice(0, -1), 'Bring it back now', [['back', null]]))}</Group>
        </Fold>
      ) : null}
      {past.length ? (
        <Fold title="What I got done" detail="With how long it took" icon="check" tint="plain">
          <Group>
            {pastSome.map((one, i) =>
              row(
                one,
                i === pastSome.length - 1,
                doneLine(one, today),
                'It isn’t done',
                again(one),
                waitedWords(one) ? (
                  <T kind="small" soft>
                    {waitedWords(one)}
                  </T>
                ) : null,
              ),
            )}
          </Group>
          <ShowAll all={past.length} shown={pastSome.length} every={everyDone} onChange={setEveryDone} />
        </Fold>
      ) : null}
      {held.length ? (
        <Fold title="Kept apart" detail="Not counted, and never brought up" icon="lock" tint="plain">
          {held.map((one) => (gone.is(one) ? <RemovedCard key={one.id} one={one} gone={gone} /> : <OnlyMine key={one.id} on={one.on} words={[one.text]} onOut={() => gone.remove(one)} />))}
        </Fold>
      ) : null}
      {remindersOut(mine) ? (
        <DoneLine title="My reminders aren’t on this list" detail="They stay in Reminders as they are" onUndo={() => setMine(OUT_KEY, null)} />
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
          <Group>{off.map((one, i) => row(one, i === off.length - 1, sinceWords(one, today).replace('On', 'It was on'), 'Put it back on my list', again(one)))}</Group>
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
        {runs ? 'It counts on with the phone locked or the app closed' : 'The clock is stopped'}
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
  onWords,
  onShow,
}: {
  one: Chore;
  before: string | null;
  onStart: () => void;
  onStop: () => void;
  onDone: () => void;
  onLater: (day: string) => void;
  onOff: () => void;
  onOut?: () => void;
  /** my own words, put right; what a reminder says is changed in Reminders */
  onWords?: (words: string, risky: boolean) => void;
  /** I hid it on Me: the way back */
  onShow?: () => void;
}) {
  const { today } = useLife();
  const [not, setNot] = useState(false);
  const [rewrites, setRewrites] = useState(false);
  const runs = one.running !== null;
  // while I put the words right, nothing else in the card asks to be pressed
  if (rewrites && onWords)
    return (
      <Card>
        <T kind="small" soft>
          {sinceWords(one, today)}
        </T>
        <Rewrite typing={`chore:${one.id}:text`} field="chore" label="Something on my list" words={one.text} onClose={() => setRewrites(false)} onKeep={onWords} />
      </Card>
    );
  return (
    <Card>
      <T kind="small" soft>
        {sinceWords(one, today)}
      </T>
      <T kind="heading" header>
        {one.text}
      </T>
      {before ? (
        <T kind="small" soft>
          {asHeader(before)}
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
            {/* what a reminder brought is only taken off here, and stays in Reminders; my own words have "Remove it" on the card */}
            {onOut ? null : <Button title="Take it off this list" kind="quiet" onPress={onOff} />}
            <Button title="Leave it here" kind="quiet" onPress={() => setNot(false)} />
          </Small>
        </>
      ) : (
        <>
          {runs ? <Button title="Done" icon="check" onPress={onDone} /> : <Button title={one.spent ? 'Start the clock again' : 'Start the clock'} onPress={onStart} />}
          {runs ? <Button title="Stop for now" kind="plain" onPress={onStop} /> : <Button title="Not today" kind="plain" onPress={() => setNot(true)} />}
          {runs ? null : <Button title="It’s done" kind="quiet" onPress={onDone} />}
          {onShow ? <Button title="Show it on Me again" kind="quiet" onPress={onShow} /> : null}
          {runs || !onWords ? null : (
            <Small>
              <Button title="Change the words" label={`Change the words: ${one.text}`} kind="quiet" onPress={() => setRewrites(true)} />
              {onOut ? <RemoveIt what={one.text} onPress={onOut} /> : null}
            </Small>
          )}
        </>
      )}
    </Card>
  );
}

/** How long it took and how long it had waited, with a way to put the time right. */
function DoneCard({ one, ran, onMinutes, onUndo }: { one: Chore; ran?: number; onMinutes: (minutes: number) => void; onUndo: () => void }) {
  const c = useColors();
  const wide = useFieldWidth(110);
  const [asks, setAsks] = useState(ran !== undefined);
  const [typed, setTyped] = useState('');
  const minutes = typedMinutes(typed);
  const keep = (value: number) => {
    onMinutes(value);
    setAsks(false);
  };
  const waited = waitedWords(one);
  useSpoken(`Done: ${one.text}`);
  return (
    <Card>
      <T kind="small" soft>
        {one.text}
      </T>
      <T kind="heading" header>
        {one.minutes === null ? 'Done' : minutesWords(one.minutes)}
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
            style={[styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }, wide]}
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
  field: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 48 },
});
