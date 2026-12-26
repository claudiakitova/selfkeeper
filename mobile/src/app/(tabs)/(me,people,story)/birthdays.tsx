// Three birthdays, one after another: a name, a day and a month, and each is kept at once as a note of mine (core/firstdays.ts). My own
// people whose birthday isn't here yet are there to tap. Opened from the card Me shows when my life here begins.

import { useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, TextInput } from 'react-native';

import { MONTH_NAMES, SHORT } from '../../../core/dates.ts';
import { ASKED, birthdayFrom, dayOfMonth, FOR_GOOD, namesToTap, WANTED } from '../../../core/firstdays.ts';
import { yearComing } from '../../../core/coming.ts';
import { myPeopleNow } from '../../../core/mypeople.ts';
import { birthdaysFound } from '../../../core/person.ts';
import { myMessages } from '../../../core/said.ts';
import { canRemind } from '../../../data/remind';
import { BackRow } from '../../../ui/ahead/parts';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Label, MadeUp, Screen, T, useFieldWidth } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices } from '../../../ui/me/parts';
import { Loading } from '../../../ui/start';
import { Problem } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';

export default function Birthdays() {
  const { life, files, mine, today, source, saveNote, deleteNote, putOff } = useLife();
  const [kept, setKept] = useState<{ id: string; title: string; date: string }[]>([]); // on this page
  const [more, setMore] = useState(true);
  // whose are known: read once as the page opens, and what I add here is in `kept`
  const [found] = useState(() => (life ? birthdaysFound(life, myMessages(files)) : []));
  const names = useMemo(() => (life ? namesToTap(myPeopleNow(life, mine, today).map(({ person }) => person), life.people, mine, found, kept.map(({ title }) => title)) : []), [life, mine, today, found, kept]);
  if (!life) return <Loading />;
  const sample = source === 'sample';
  const keep = (one: { title: string; date: string }) => {
    const id = newId();
    saveNote({ id, ...one, note: '' });
    const all = [...kept, { id, ...one }];
    setKept(all);
    setMore(all.length < WANTED);
    if (!sample) putOff(ASKED, FOR_GOOD);
    AccessibilityInfo.announceForAccessibility(`Kept: ${one.title}, ${dayOfMonth(one.date)}`);
  };
  const remove = (id: string) => {
    deleteNote(id);
    setKept(kept.filter((one) => one.id !== id));
    setMore(true);
  };
  return (
    <Screen padTop={false}>
      <T soft>Whose birthdays do I want to remember? The day and the month are enough.</T>
      {sample ? <MadeUp>Irene Brooks is made up. What I write here goes back when the app closes.</MadeUp> : null}
      {kept.length ? (
        <Group>
          {kept.map(({ id, title, date }, i) => (
            <BackRow key={id} title={title} detail={dayOfMonth(date)} back="Remove it" last={i === kept.length - 1} onPress={() => remove(id)} />
          ))}
        </Group>
      ) : null}
      {more ? <One key={kept.map(({ id }) => id).join()} nth={kept.length} names={names} onKeep={keep} /> : null}
      {kept.length ? (
        <>
          <Button title={`See my ${yearComing(today)}`} icon="calendar" kind={more ? 'outline' : 'primary'} onPress={() => goTo('/ahead')} />
          {canRemind ? (
            <T kind="small" soft style={{ textAlign: 'center' }}>
              There my phone can remind me of each one.
            </T>
          ) : null}
          {more ? null : <Button title="One more" icon="plus" kind="quiet" onPress={() => setMore(true)} />}
        </>
      ) : null}
    </Screen>
  );
}

const TITLES = ['The first one', 'The second one', 'The third one'];

/** One birthday to write: whose, the day and the month. */
function One({ nth, names, onKeep }: { nth: number; names: string[]; onKeep: (one: { title: string; date: string }) => void }) {
  const { life, today } = useLife();
  const c = useColors();
  const wide = useFieldWidth(90);
  const [name, setName] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [problem, setProblem] = useState<{ at: 'name' | 'date'; words: string } | null>(null);
  const field = [styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }];
  const keep = () => {
    const one = birthdayFrom(name, month, day, today, life?.people ?? []);
    if ('at' in one) setProblem(one);
    else onKeep(one);
  };
  return (
    <Card style={{ gap: 12 }}>
      <T kind="subheading" header>
        {TITLES[nth] ?? 'One more'}
      </T>
      <TextInput style={field} value={name} onChangeText={(text) => (setName(text), setProblem(null))} placeholder="A name, like: Leo" placeholderTextColor={c.soft} accessibilityLabel="Whose birthday" />
      {names.length ? (
        <Choices pick>
          {names.slice(0, 5).map((one) => (
            <Choice key={one} title={one} on={name === one} onPress={() => (setName(one), setProblem(null))} />
          ))}
        </Choices>
      ) : null}
      <Problem words={problem?.at === 'name' ? problem.words : ''} />
      <Label>When is it?</Label>
      <TextInput
        style={[field, wide]}
        value={day}
        onChangeText={(text) => (setDay(text.replace(/\D/g, '').slice(0, 2)), setProblem(null))}
        keyboardType="number-pad"
        placeholder="Day"
        placeholderTextColor={c.soft}
        accessibilityLabel="Day of the month"
      />
      <Choices pick>
        {SHORT.map((short, i) => (
          <Choice key={short} title={short} label={MONTH_NAMES[i]} on={month === String(i + 1)} onPress={() => (setMonth(String(i + 1)), setProblem(null))} />
        ))}
      </Choices>
      <Problem words={problem?.at === 'date' ? problem.words : ''} />
      <Button title="Keep it" onPress={keep} disabled={!name.trim()} />
    </Card>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, lineHeight: 23, minHeight: 48 },
});
