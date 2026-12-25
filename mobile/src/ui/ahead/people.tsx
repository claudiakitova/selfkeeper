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
function rowsOf(read: Read): Rows {
  const plans = plansNow(read);
  const open = openPlans(plans);
  // with nothing open, what I offered and what has a day by now is still one tap away
  return { write: writeNow(read), plans: (open.length ? open : plans).map(({ title }) => title), year: yearNow(read) !== null };
}

export function WaitingForMe() {
  const read = usePeopleAhead();
  const [rows, setRows] = useState<Rows | null>(null);
  useEffect(() => {
    if (!read) return undefined;
    const wait = setTimeout(() => setRows(rowsOf(read)), 0);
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
