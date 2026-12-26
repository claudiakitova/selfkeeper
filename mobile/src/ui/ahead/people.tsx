// On People: under my people who I could write to first and the plans with no day yet, and at the end of the page how many still write a
// year later. Only the rows there is something for: a life with few chats sees nothing here. Worked out a moment after People
// shows, and not again with every letter I type somewhere.

import { useEffect, useRef, useState } from 'react';

import { offNow, plansNow, writeNow, yearNow, type Read } from '../../core/ahead-people.ts';
import { count } from '../../core/dates.ts';
import { openPlans, saidWhen } from '../../core/noday.ts';
import type { OneThing } from '../../core/onething.ts';
import { goTo } from '../go';
import { Group, Row } from '../kit';
import { SectionHeading } from '../person';
import { usePeopleAhead } from './waiting';

type Rows = { write: OneThing | null; plans: { title: string; detail: string } | null };
const LATER = 400; // milliseconds, once the rows are there

/** Works something out one step at a time, each a moment after the other: in a life of a thousand chats the page stays free to
 * scroll. All of it shows at once, so the page moves only one time. */
function useSteps<Found extends object>(steps: ((read: Read) => Partial<Found>)[], none: Found): Found | null {
  const read = usePeopleAhead();
  const [found, setFound] = useState<Found | null>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (!read) return undefined;
    let wait: ReturnType<typeof setTimeout>;
    const step = (at: number, sofar: Found) => {
      wait = setTimeout(() => {
        const next = { ...sofar, ...steps[at](read) };
        if (at + 1 < steps.length) return step(at + 1, next);
        shown.current = true;
        setFound(next);
      }, at || !shown.current ? 0 : LATER);
    };
    step(0, none);
    return () => clearTimeout(wait);
  }, [read, steps, none]);
  return found;
}

const NONE: Rows = { write: null, plans: null };
const NO_DAY = 'Plans with no day yet';
const ROWS: ((read: Read) => Partial<Rows>)[] = [
  (read) => ({ write: writeNow(read) }),
  (read) => {
    const plans = plansNow(read);
    const open = openPlans(plans);
    const offered = plans.filter((one) => one.offered);
    // with nothing open, what I suggested and what has a day by now is still one tap away; what I took off waits at the end of People
    if (open.length) return { plans: { title: NO_DAY, detail: open.map(({ title }) => title).join(', ') } };
    if (offered.length) return { plans: { title: 'Waiting for an answer', detail: offered.map(({ title }) => title).join(', ') } };
    if (plans.length) return { plans: { title: 'Plans with my people', detail: plans.map(({ title, agreed }) => `${title}, ${saidWhen(agreed as string, read.today)}`).join('. ') } };
    return { plans: null };
  },
];

export function WaitingForMe() {
  const rows = useSteps(ROWS, NONE);
  if (!rows || !(rows.write || rows.plans)) return null;
  const { write, plans } = rows;
  return (
    <>
      <SectionHeading title="I could write first" />
      <Group>
        {write ? <Row icon="message" tint="people" title={write.title} detail={write.detail.replace(/\.$/, '')} last={!plans} onPress={() => goTo({ pathname: '/silence', params: write.params })} /> : null}
        {plans ? <Row icon="calendar" tint="people" title={plans.title} detail={plans.detail} last onPress={() => goTo('/noday')} /> : null}
      </Group>
    </>
  );
}

const NO_YEAR = { year: false, off: 0 };
const YEAR = [(read: Read) => ({ year: yearNow(read) !== null }), (read: Read) => ({ off: plansNow(read).length ? 0 : offNow(read).length })];
/** At the end of People: it is read once, not every week. With no plan left on the list, the ones I took off are here too. */
export function AYearLater() {
  const found = useSteps(YEAR, NO_YEAR);
  if (!found || !(found.year || found.off)) return null;
  return (
    <Group>
      {found.off ? <Row icon="archive" tint="plain" title="Plans I took off" detail={count(found.off, 'plan')} last={!found.year} onPress={() => goTo('/noday')} /> : null}
      {found.year ? <Row icon="time" tint="people" title="How many still write a year later" detail="A count over all my chats, no names" last onPress={() => goTo('/stay')} /> : null}
    </Group>
  );
}
