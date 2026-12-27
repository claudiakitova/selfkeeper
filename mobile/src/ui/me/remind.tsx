// "Remind me" (core/remind.ts): on an open date of My 2027 and under a plan I write. I choose how long before, and see what my phone will
// say. The phone asks me whether it may the first time I choose, never before. And the list of all of them, at the end of My 2027.

import { useCallback, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import type { Sure } from '../../core/coming.ts';
import { count } from '../../core/dates.ts';
import {
  BEFORE_WORDS, canBefore, dropReminder, listed, mayShow, reminderLine, reminderOf, remindersOf, sayingOf, setReminder, showsAtFirst, toggled, type Before, type Now,
} from '../../core/remind.ts';
import { wayBack } from '../../core/mine.ts';
import { askToRemind, canRemind, mayRemind, type MayRemind } from '../../data/remind';
import { BackRow, RemovedRow } from '../ahead/parts';
import { Button, Card, Group, Icon, MadeUp, T } from '../kit';
import { useLife } from '../LifeContext';
import { SAMPLE_PERSON } from '../../core/sample.ts';
import { useColors } from '../theme';
import { Choice, Choices, Fold } from './parts';

/** The day the app goes by, and the hour on the phone's clock. */
export const hourNow = (today: string): Now => ({ day: today, hour: new Date().getHours() });

/** Whether the phone lets Selfkeeper remind me, looked at again when I come back from its settings. */
function useMay(): [may: MayRemind | null, ask: () => Promise<boolean>] {
  const [may, setMay] = useState<MayRemind | null>(null);
  useFocusEffect(useCallback(() => {
    let here = true;
    void mayRemind().then((now) => (here ? setMay(now) : undefined), () => undefined);
    return () => {
      here = false;
    };
  }, []));
  const ask = useCallback(async () => {
    const now = await askToRemind().catch((): MayRemind => 'no');
    setMay(now);
    return now === 'yes';
  }, []);
  return [may, ask];
}

/** The phone said no, now or before: only its own settings can change that. */
function NotAllowed() {
  return (
    <View style={{ gap: 4 }}>
      <T kind="small">My phone doesn’t let Selfkeeper remind me. I can change that in its settings, under Notifications.</T>
      <Button title="Open the phone’s settings" icon="gear" kind="quiet" onPress={() => void Linking.openSettings().catch(() => undefined)} />
    </View>
  );
}

export type Chosen = { before: Before[]; shown: boolean | null };
export const NOTHING_CHOSEN: Chosen = { before: [], shown: null };
type About = Pick<Sure, 'text' | 'why' | 'birthday'> & { day: string };

/** How long before, and what the phone says then. `shown` stays null until I choose it, and is then what the date begins with. */
export function RemindChoice({ date, chosen, onChange }: { date: About; chosen: Chosen; onChange: (next: { before: Before[]; shown: boolean }) => void }) {
  const { mine, today, source, locked } = useLife();
  const c = useColors();
  const [, ask] = useMay();
  const [no, setNo] = useState(false);
  const now = hourNow(today);
  const can = canBefore(date.day, now);
  const before = chosen.before.filter((one) => can.includes(one));
  const may = mayShow(mine, date);
  const shown = may && (chosen.shown ?? showsAtFirst(mine, date, locked));
  const sample = source === 'sample';
  const tap = async (one: Before) => {
    const next = toggled(before, one);
    setNo(false);
    if (next.length > before.length && !sample && !(await ask())) return setNo(true);
    onChange({ before: next, shown });
  };
  if (!can.length) return null;
  const say = before.length ? sayingOf(date, before[0], shown) : null;
  return (
    <View style={{ gap: 10 }}>
      <Choices>
        {can.map((one) => (
          <Choice key={one} title={BEFORE_WORDS[one]} label={`Remind me: ${BEFORE_WORDS[one]}`} on={before.includes(one)} many onPress={() => void tap(one)} />
        ))}
      </Choices>
      {no ? <NotAllowed /> : null}
      {say ? (
        <>
          <T kind="small" soft>{`${reminderLine(date.day, { before }, now)}, at 10 in the morning. My phone shows this, also while it’s locked:`}</T>
          <View accessible style={[styles.said, { backgroundColor: c.field }]}>
            <Icon name="bell" size={16} color={c.accent} />
            <View style={{ flex: 1, gap: 1 }}>
              <T kind="small" style={{ fontWeight: '600' }}>{say.title}</T>
              <T kind="tiny" soft>{say.body}</T>
            </View>
          </View>
          {may ? (
            <Choices pick>
              <Choice title="Say what it is" on={shown} onPress={() => onChange({ before, shown: true })} />
              <Choice title="Only that there is a date" on={!shown} onPress={() => onChange({ before, shown: false })} />
            </Choices>
          ) : null}
        </>
      ) : null}
      {sample && before.length ? <MadeUp>{`${SAMPLE_PERSON} is made up, so my phone won’t say anything`}</MadeUp> : null}
    </View>
  );
}

/** The same for a date of My 2027: a button until I tap it, and what I choose is kept at once. */
export function RemindMe({ date }: { date: Sure }) {
  const { mine, setMine, today } = useLife();
  const one = reminderOf(mine, date.key);
  const [open, setOpen] = useState(!!one);
  const { day } = date;
  if (!canRemind || !day || !canBefore(day, hourNow(today)).length) return null;
  if (!open) return <Button title="Remind me" label={`Remind me: ${date.text}`} icon="bell" kind="outline" onPress={() => setOpen(true)} />;
  return (
    <View style={{ gap: 10, paddingVertical: 4 }}>
      <T kind="subheading">Remind me</T>
      <RemindChoice date={{ ...date, day }} chosen={one ?? NOTHING_CHOSEN} onChange={({ before, shown }) => setReminder({ key: date.key, day }, before, shown).forEach(([key, words]) => setMine(key, words))} />
    </View>
  );
}

/** Under a date's name in its closed row: that there is a reminder, and when. */
export function useReminderLine(): (date: Sure) => string {
  const { mine, today } = useLife();
  const now = hourNow(today);
  return ({ key, day }) => {
    const one = canRemind && day ? reminderOf(mine, key) : null;
    return one && day ? reminderLine(day, one, now) : '';
  };
}

/** All of them, each with a way to turn it off, and a word when the phone says none of them. `dates`: this year's and the next. */
export function MyReminders({ dates }: { dates: readonly Sure[] }) {
  const { mine, setMine, today, source } = useLife();
  const [may, ask] = useMay();
  const [off, setOff] = useState<Record<string, { text: string; was: [string, string | null][] }>>({});
  const now = hourNow(today);
  const all = canRemind ? listed(dates, { ...mine, ...Object.fromEntries(Object.values(off).flatMap(({ was }) => was.filter((one): one is [string, string] => one[1] !== null))) }, now) : [];
  if (!all.length) return null;
  const on = remindersOf(mine).filter(({ id }) => all.some((one) => one.id === id)).length;
  const turnOff = (id: string, text: string) => {
    const words = dropReminder(id);
    setOff({ ...off, [id]: { text, was: wayBack(mine, words) } });
    words.forEach(([key, value]) => setMine(key, value));
  };
  const undo = (id: string) => {
    const { [id]: one, ...others } = off;
    one.was.forEach(([key, value]) => setMine(key, value));
    setOff(others);
  };
  return (
    <>
      {on && source !== 'sample' && may && may !== 'yes' ? (
        <Card>
          <T kind="subheading">My reminders are off on this phone</T>
          {may === 'no' && Platform.OS === 'ios' ? <NotAllowed /> : <Button title="Turn them on" icon="bell" onPress={() => void ask()} />}
        </Card>
      ) : null}
      <Fold title="My reminders" detail={on ? count(on, 'date') : 'None now'} icon="bell" tint="calendar">
        <Group>
          {all.map(({ id, text, line }, i) =>
            off[id] ? (
              <RemovedRow key={id} title="This reminder is off" detail={text} last={i === all.length - 1} onUndo={() => undo(id)} />
            ) : (
              <BackRow key={id} title={text} detail={line} back="Turn off" last={i === all.length - 1} onPress={() => turnOff(id, text)} />
            ),
          )}
        </Group>
      </Fold>
    </>
  );
}

const styles = StyleSheet.create({
  said: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14, paddingVertical: 11 },
});
