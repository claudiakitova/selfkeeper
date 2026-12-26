// What comes up by itself, from Settings: memories, dates, people to write to, the card for today and the question for me, each
// on or off, and under them everything I hid, with the way back in the same tap (core/comesup.ts, core/hidden.ts). What I bring back
// keeps its place with Undo until I leave the page.

import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { bornYear, fileNotes } from '../../../core/about.ts';
import { offNow } from '../../../core/ahead-people.ts';
import { COMES_UP, COMES_UP_WORDS, comesUp, datesOff, setComesUp } from '../../../core/comesup.ts';
import { hiddenDates } from '../../../core/coming.ts';
import { count } from '../../../core/dates.ts';
import { hiddenElsewhere, hiddenThings, type Hidden } from '../../../core/hidden.ts';
import { askLife } from '../../../core/questions.ts';
import { memoryOf } from '../../../core/thisday.ts';
import { BackRow, RemovedRow } from '../../../ui/ahead/parts';
import { usePeopleAhead } from '../../../ui/ahead/waiting';
import { goTo } from '../../../ui/go';
import { Button, Group, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Section } from '../../../ui/me/parts';
import { Tick } from '../../../ui/people/parts';

const FIRST = 20;

export default function WhatComesUp() {
  const { life, notes, files, mine, setMine, today, ends, homes, source, phone } = useLife();
  const read = usePeopleAhead();
  const asks = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  const plans = useMemo(() => (read ? offNow(read) : []), [read]);
  // what I brought back just now, each with what was kept before, to put it away again: it stays in its place
  const [back, setBack] = useState<{ one: Hidden; was: Hidden['back'] }[]>([]);
  const [all, setAll] = useState(false);
  // what the dates I hid say is read from my data, a moment after the page opens: here only their marks are kept
  const [dates, setDates] = useState<Map<string, string> | undefined>(undefined);
  const events = source === 'sample' ? undefined : phone.ahead;
  const some = datesOff(mine).length > 0;
  useEffect(() => {
    if (!life || !some || dates) return undefined;
    const wait = setTimeout(() => setDates(hiddenDates({ life, files, mine, today, ends, homes, events }, bornYear(mine, [...notes, ...fileNotes(files)]))), 0);
    return () => clearTimeout(wait);
  }, [life, files, mine, today, ends, homes, events, notes, some, dates]);
  const list = useMemo(() => {
    const before = Object.fromEntries(back.flatMap(({ was }) => was.filter((each): each is [string, string] => each[1] !== null)));
    const undone = back.flatMap(({ one }) => (one.key.startsWith('plan ') ? [{ id: one.key.slice('plan '.length), title: one.title }] : []));
    const memory = (day: string) => (life ? memoryOf(life, day, files.replies, mine) : null);
    return hiddenThings({ ...mine, ...before }, asks, [...undone, ...plans.filter(({ id }) => !undone.some((one) => one.id === id))], { memory, dates, today });
  }, [mine, asks, plans, back, life, files, dates, today]);
  const elsewhere = useMemo(() => hiddenElsewhere(mine), [mine]);
  const shown = all ? list : list.slice(0, FIRST);
  const keep = (writes: Hidden['back']) => writes.forEach(([key, words]) => setMine(key, words));
  return (
    <Screen padTop={false}>
      <T>What Selfkeeper shows me without being asked. What I turn off here stays in My story and in Ask.</T>
      <Group>
        {COMES_UP.map((what) => {
          const on = comesUp(mine, what);
          const { title, detail } = COMES_UP_WORDS[what];
          return <Tick key={what} title={title} detail={detail} label={`${title}. ${detail}`} on={on} onPress={() => keep([setComesUp(what, !on)])} />;
        })}
      </Group>

      <Section>What I hid</Section>
      {list.length ? (
        <Group>
          {shown.map((one, i) => {
            const now = back.find((each) => each.one.key === one.key);
            const last = i === shown.length - 1;
            return now ? (
              <RemovedRow key={one.key} title={one.done ?? `${one.title} is back.`} detail="" last={last} onUndo={() => (keep(now.was), setBack(back.filter((each) => each !== now)))} />
            ) : (
              <BackRow
                key={one.key}
                title={one.title}
                detail={one.detail}
                back={one.tap ?? 'Bring it back'}
                last={last}
                onPress={() => {
                  setBack([...back, { one, was: one.back.map(([key]) => [key, mine[key] ?? null]) }]);
                  keep(one.back);
                }}
              />
            );
          })}
        </Group>
      ) : (
        <View style={{ paddingHorizontal: 4 }}>
          <T kind="small" soft>
            Nothing yet. A memory, a date, a question or a person I hide waits here, to bring back.
          </T>
        </View>
      )}
      {list.length > FIRST && !all ? <Button title={`Show all ${count(list.length, 'thing')}`} kind="plain" onPress={() => setAll(true)} /> : null}
      {elsewhere.length ? (
        <>
          <Section>Also hidden, to bring back on its own page</Section>
          <Group>
            {elsewhere.map(({ key, title, detail, to }, i) => (
              <Row key={key} title={title} detail={detail} last={i === elsewhere.length - 1} onPress={() => goTo(to as '/good')} />
            ))}
          </Group>
        </>
      ) : null}
    </Screen>
  );
}
