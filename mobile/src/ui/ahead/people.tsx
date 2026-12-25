// On People, under my people: who waits for a word from me, plans with no day yet, and how many still write a year later. Only
// the rows there is something for: a life with few chats sees nothing here. Worked out a moment after People shows.

import { useEffect, useState } from 'react';

import { plansNow, writeNow, yearNow, type Read } from '../../core/ahead-people.ts';
import { openPlans } from '../../core/noday.ts';
import type { OneThing } from '../../core/onething.ts';
import { goTo } from '../go';
import { Group, Row } from '../kit';
import { SectionHeading } from '../person';
import { usePeopleAhead } from './waiting';

type Rows = { write: OneThing | null; plans: string[]; year: boolean };
const NONE: Rows = { write: null, plans: [], year: false };
/** One row at a time, each a moment after the other: in a life of a thousand chats the page stays free to scroll. */
const STEPS: ((read: Read) => Partial<Rows>)[] = [
  (read) => ({ write: writeNow(read) }),
  (read) => {
    const plans = plansNow(read);
    const open = openPlans(plans);
    // with nothing open, what I offered and what has a day by now is still one tap away
    return { plans: (open.length ? open : plans).map(({ title }) => title) };
  },
  (read) => ({ year: yearNow(read) !== null }),
];

export function WaitingForMe() {
  const read = usePeopleAhead();
  const [rows, setRows] = useState<Rows | null>(null);
  useEffect(() => {
    if (!read) return undefined;
    let wait: ReturnType<typeof setTimeout>;
    const step = (at: number, sofar: Rows) => {
      wait = setTimeout(() => {
        const next = { ...sofar, ...STEPS[at](read) };
        if (at + 1 < STEPS.length) step(at + 1, next);
        else setRows(next); // all at once, so the page moves only one time
      }, 0);
    };
    step(0, NONE);
    return () => clearTimeout(wait);
  }, [read]);
  if (!rows) return null;
  const { write, plans, year } = rows;
  return (
    <>
      {write || plans.length ? (
        <>
          <SectionHeading title="Waiting for a word from me" />
          <Group>
            {write ? <Row icon="message" tint="people" title={write.title} detail={write.detail.replace(/\.$/, '')} last={!plans.length} onPress={() => goTo({ pathname: '/silence', params: write.params })} /> : null}
            {plans.length ? <Row icon="calendar" tint="people" title="No day yet" detail={plans.join(', ')} last onPress={() => goTo('/noday')} /> : null}
          </Group>
        </>
      ) : null}
      {year ? (
        <Group>
          <Row icon="time" tint="people" title="Still writing a year later" detail="How it went in other years" last onPress={() => goTo('/stay')} />
        </Group>
      ) : null}
    </>
  );
}
