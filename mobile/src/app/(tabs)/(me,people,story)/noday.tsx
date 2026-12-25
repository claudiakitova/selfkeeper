// No day yet: plans somebody and I said and never gave a day (core/noday.ts). The message itself, an evening that is free in my
// calendar (or any day I pick, when the calendar isn't on), and my words with that day, opened in my messages. Nothing is
// sent from here. When they said yes, it is a plan of mine: a note for that day, which My 2027 and Today show. Everything I
// mark goes back in the same place.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { plansNow, type Read } from '../../../core/ahead-people.ts';
import { mineKey } from '../../../core/mine.ts';
import { daysTaken, eveningsFree, nextDays, offerWords, saidWhen, weekdayName, type NoDay } from '../../../core/noday.ts';
import { shortName } from '../../../core/person.ts';
import { dateLabel } from '../../../core/today.ts';
import { DoneLine, Said } from '../../../ui/ahead/parts';
import { openMessages, sendLine, useCalendar, usePeopleAhead } from '../../../ui/ahead/waiting';
import { Button, Card, Chip, Label, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices } from '../../../ui/me/parts';
import { QuietLink } from '../../../ui/people/parts';
import { SectionHeading } from '../../../ui/person';
import { Loading } from '../../../ui/start';

export default function NoDayYet() {
  const asked = useLocalSearchParams<{ id?: string }>().id;
  const read = usePeopleAhead();
  const { setMine } = useLife();
  const [chosen, setChosen] = useState<string | null>(null);
  const [off, setOff] = useState<NoDay[]>([]); // what I took off the list just now, to put back
  const plans = useMemo(() => (read ? plansNow(read) : []), [read]);
  const title = <Stack.Screen options={{ title: 'No day yet' }} />;
  if (!read) return <>{title}<Loading /></>;
  const plan = plans.find(({ id }) => id === chosen) ?? plans.find(({ id }) => id === asked) ?? plans[0];
  const takeOff = (one: NoDay) => {
    setOff((all) => [one, ...all]);
    setMine(mineKey.part('noday', one.id, 'gone'), 'yes');
  };
  const putBack = (one: NoDay) => {
    setOff((all) => all.filter(({ id }) => id !== one.id));
    setMine(mineKey.part('noday', one.id, 'gone'), null);
    setChosen(one.id);
  };
  return (
    <Screen padTop={false}>
      {title}
      {plans.length ? (
        <T kind="small" soft>
          Plans we said and never gave a day.
        </T>
      ) : null}
      {plans.length > 1 ? (
        <Choices pick>
          {plans.map((one) => (
            <Choice key={one.id} title={one.title} on={one.id === plan?.id} onPress={() => setChosen(one.id)} />
          ))}
        </Choices>
      ) : null}
      {plan ? <Plan key={plan.id} read={read} plan={plan} plans={plans} onOff={() => takeOff(plan)} /> : <T>{off.length ? 'Nothing else is waiting for a day.' : 'Nothing is waiting for a day.'}</T>}
      {off.map((one) => (
        <DoneLine key={one.id} title={`${one.title} is off this list.`} onUndo={() => putBack(one)} />
      ))}
    </Screen>
  );
}

function Plan({ read, plan, plans, onOff }: { read: Read; plan: NoDay; plans: NoDay[]; onOff: () => void }) {
  const { setMine, saveNote, deleteNote, notes } = useLife();
  const { today } = read;
  const who = shortName({ name: plan.name, group: false }, read.life.people);
  const part = (name: 'offered' | 'day') => mineKey.part('noday', plan.id, name);
  const noteId = `noday-${plan.id}`;
  const { offered, agreed } = plan;

  const agree = (day: string) => {
    saveNote({ id: noteId, date: day, title: plan.title, note: '' });
    setMine(part('day'), day);
  };
  const undo = () => {
    deleteNote(noteId);
    setMine(part('day'), null);
  };

  const words = plan.text ? (
    <View style={{ gap: 5 }}>
      <Label>{`${plan.mine ? 'Me' : who}, ${saidWhen(plan.day, today)}`}</Label>
      <Said>{plan.text}</Said>
    </View>
  ) : null;

  if (agreed) return <DoneLine title={`${plan.title}, ${dateLabel(agreed)}.`} detail="It’s in my plans now." onUndo={undo} />;
  if (offered) {
    return (
      <>
        {words}
        <Card>
          <T kind="subheading">{`I offered ${who} ${dateLabel(offered)}.`}</T>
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
      <QuietLink title="Take it off this list" label={`Take ${plan.title} off this list`} onPress={onOff} />
    </>
  );
}

function PickDay({ read, plan, who, taken, onOffered }: { read: Read; plan: NoDay; who: string; taken: string[]; onOffered: (day: string) => void }) {
  const { today } = read;
  const calendar = useCalendar();
  const [day, setDay] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  if (calendar === undefined) return <Loading />; // my calendar is being read
  const free = calendar ? eveningsFree(calendar, today, { taken }) : [];
  const near = free.length ? free : nextDays(today, 7);
  // a day picked from the long list stays in the short one, right above my words
  const days = more ? nextDays(today, 14) : day && !near.includes(day) ? [...near, day].sort() : near;
  const pick = (each: string) => {
    setDay(each === day ? null : each);
    setMore(false);
  };
  const offer = async () => {
    if (!day) return;
    setFailed(false);
    const how = await openMessages(offerWords(plan, day, today));
    if (how === 'failed') setFailed(true);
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
      {more ? null : <QuietLink title="Another day" onPress={() => setMore(true)} />}
      {day ? (
        <>
          <SectionHeading title={`My words to ${who}`} />
          <Said>{offerWords(plan, day, today)}</Said>
          <Button title={`Offer ${who} ${weekdayName(day)}`} icon="message" onPress={offer} />
          <View accessibilityLiveRegion="polite" aria-live="polite">
            <T kind="small" soft>
              {sendLine(failed)}
            </T>
          </View>
        </>
      ) : (
        <T kind="small" soft>{`I pick a day for ${who}.`}</T>
      )}
    </>
  );
}

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
