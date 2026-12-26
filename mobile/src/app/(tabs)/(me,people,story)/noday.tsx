// Plans with no day yet: what somebody and I said we would do and never gave a day (core/noday.ts). The message itself, an evening that is free in my
// calendar (or any day I pick, when the calendar isn't on), and my words with that day, opened in my messages. Nothing is
// sent from here. When they said yes, it is a plan of mine: a note for that day, which My 2027 and Today show. Everything I
// mark goes back in the same place. What I took off the list can come back later too, from the fold at the end.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { offNow, plansNow, saidLine, type Read } from '../../../core/ahead-people.ts';
import { mineKey } from '../../../core/mine.ts';
import { daysTaken, eveningsFree, nextDays, offerWords, saidWhen, weekdayName, type NoDay } from '../../../core/noday.ts';
import { shortName } from '../../../core/person.ts';
import { dateLabel } from '../../../core/today.ts';
import { BackRow, DidISend, DoneLine, Said } from '../../../ui/ahead/parts';
import { usePlanNote } from '../../../ui/ahead/writing';
import { openMessages, sendLine, useCalendar, usePeopleAhead } from '../../../ui/ahead/waiting';
import { goTo } from '../../../ui/go';
import { Button, Card, Chip, Group, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';
import { QuietLink } from '../../../ui/people/parts';
import { SectionHeading } from '../../../ui/person';
import { Loading } from '../../../ui/start';

export default function NoDayYet() {
  const asked = useLocalSearchParams<{ id?: string }>().id;
  const read = usePeopleAhead();
  const { setMine } = useLife();
  const [chosen, setChosen] = useState<string | null>(null);
  const [off, setOff] = useState<NoDay[]>([]); // what I took off the list just now, to put back where it was
  const plans = useMemo(() => (read ? plansNow(read) : []), [read]);
  const before = useMemo(() => (read ? offNow(read) : []), [read]).filter(({ id }) => !off.some((one) => one.id === id));
  const title = <Stack.Screen options={{ title: 'Plans with no day yet' }} />;
  if (!read) return <>{title}<Loading /></>;
  // the one I took off keeps its place, with Undo, until I open another one
  const plan = plans.find(({ id }) => id === chosen) ?? (off.some(({ id }) => id === chosen) ? undefined : (plans.find(({ id }) => id === asked) ?? plans[0]));
  const mark = (one: NoDay, part: 'gone' | 'back', yes: boolean) => setMine(mineKey.part('noday', one.id, part), yes ? 'yes' : null);
  const takeOff = (one: NoDay) => {
    setOff((all) => [...all, one]);
    setChosen(one.id);
    mark(one, 'gone', true);
  };
  const putBack = (one: NoDay, later = false) => {
    setOff((all) => all.filter(({ id }) => id !== one.id));
    setChosen(one.id);
    mark(one, 'gone', false);
    if (later) mark(one, 'back', true); // it stays there, also when three newer ones came
  };
  return (
    <Screen padTop={false}>
      {title}
      {plans.length > (plan ? 1 : 0) ? (
        <Choices pick>
          {plans.map((one) => (
            <Choice key={one.id} title={one.title} on={one.id === plan?.id} onPress={() => setChosen(one.id)} />
          ))}
        </Choices>
      ) : null}
      {off.map((one) => (
        <DoneLine key={one.id} title={`${one.title} is off this list.`} detail="Later it waits under “What I took off this list”." onUndo={() => putBack(one)} />
      ))}
      {plan ? <Plan key={plan.id} read={read} plan={plan} plans={plans} onOff={() => takeOff(plan)} /> : null}
      {plans.length || off.length ? null : (
        <>
          <T>When we say “we should have coffee” and no day follows, it shows here.</T>
          {before.length ? null : <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />}
        </>
      )}
      {before.length ? (
        <Fold title="What I took off this list" icon="archive" tint="plain">
          <Group>
            {before.map((one, i) => (
              <BackRow key={one.id} title={one.title} detail={saidLine(one, read)} last={i === before.length - 1} onPress={() => putBack(one, true)} />
            ))}
          </Group>
        </Fold>
      ) : null}
    </Screen>
  );
}

function Plan({ read, plan, plans, onOff }: { read: Read; plan: NoDay; plans: NoDay[]; onOff: () => void }) {
  const { setMine, notes } = useLife();
  const note = usePlanNote();
  const { today } = read;
  const who = shortName({ name: plan.name, group: false }, read.life.people);
  const part = (name: 'offered' | 'day') => mineKey.part('noday', plan.id, name);
  const noteId = `noday-${plan.id}`; // core/planned.ts reads it
  const { offered, agreed } = plan;

  const agree = (day: string) => {
    note.write({ id: noteId, date: day, title: plan.title, note: '' });
    setMine(part('day'), day);
  };
  const undo = () => {
    note.takeBack(noteId);
    setMine(part('day'), null);
  };

  const words = plan.text ? (
    <View style={{ gap: 5 }}>
      <T kind="small" soft>{`${plan.mine ? 'Me' : who}, ${saidWhen(plan.day, today)}`}</T>
      <Said>{plan.text}</Said>
    </View>
  ) : null;

  if (agreed) return <DoneLine title={`${plan.title}, ${dateLabel(agreed)}.`} detail="It’s in my plans now." onUndo={undo} />;
  if (offered) {
    return (
      <>
        {words}
        <Card>
          <T kind="subheading">{`I suggested ${dateLabel(offered)} to ${who}.`}</T>
          <Button title={`${who} said yes`} icon="check" onPress={() => agree(offered)} />
          <Button title="Take it back" kind="quiet" onPress={() => setMine(part('offered'), null)} />
        </Card>
      </>
    );
  }
  return (
    <>
      {words}
      <PickDay read={read} plan={plan} who={who} taken={daysTaken(notes, plans, today)} onOffered={(day) => setMine(part('offered'), day)} />
      <QuietLink strong title="Take it off this list" label={`Take ${plan.title} off this list`} onPress={onOff} />
    </>
  );
}

function PickDay({ read, plan, who, taken, onOffered }: { read: Read; plan: NoDay; who: string; taken: string[]; onOffered: (day: string) => void }) {
  const { today } = read;
  const calendar = useCalendar();
  const [day, setDay] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false); // whether I sent it, where the phone doesn't say
  if (calendar === undefined) return <Loading />; // my calendar is being read
  const free = calendar ? eveningsFree(calendar, today, { taken }) : [];
  const near = free.length ? free : nextDays(today, 7);
  // a day picked from the long list stays in the short one, right above my words
  const days = more ? nextDays(today, 14) : day && !near.includes(day) ? [...near, day].sort() : near;
  const pick = (each: string) => {
    setDay(each === day ? null : each);
    setMore(false);
    setAsking(false);
  };
  const offer = async () => {
    if (!day) return;
    setFailed(false);
    const how = await openMessages(offerWords(plan, day, today));
    if (how === 'failed') setFailed(true);
    else if (how === 'unsure') setAsking(true);
    else if (how === 'opened') onOffered(day);
  };
  return (
    <>
      <SectionHeading title={free.length && !more && days === near ? 'My evenings without plans' : 'Which day?'} />
      <View style={styles.chips}>
        {days.map((each) => (
          <Chip key={each} title={dateLabel(each)} on={each === day} onPress={() => pick(each)} />
        ))}
      </View>
      {more ? null : <QuietLink strong title="Another day" onPress={() => setMore(true)} />}
      {day ? (
        <>
          <SectionHeading title={`My words to ${who}`} />
          <Said>{offerWords(plan, day, today)}</Said>
          {asking ? (
            <DidISend onYes={() => onOffered(day)} onNo={() => setAsking(false)} />
          ) : (
            <>
              <Button title={`Suggest ${weekdayName(day)} to ${who}`} icon="message" onPress={offer} />
              <View accessibilityLiveRegion="polite" aria-live="polite">
                <T kind="small" soft>
                  {sendLine(failed)}
                </T>
              </View>
            </>
          )}
        </>
      ) : (
        <T kind="small" soft>{`I tap a day, and see my words to ${who} before I send them.`}</T>
      )}
    </>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
