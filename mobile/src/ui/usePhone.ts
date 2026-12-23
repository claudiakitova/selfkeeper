// What comes in by itself from this phone, once it is on: Health and my calendar. What was read is kept and shows at
// once; when I open the app or come back to it, the new days are read quietly. The rules are in core/phone.ts, and the
// module that reads (and only reads) in modules/phone-records.

import { useCallback, useMemo, useRef, useState } from 'react';

import { phoneRecords } from '../../modules/phone-records';
import { addDays, localDay, pad } from '../core/dates.ts';
import {
  calendarDays, calendarOn, calendarTogether, dayStart, healthDays, healthFrom, healthTogether, NO_HEALTH, type FromPhone, type Health, type PhoneCalendar, type PhoneEvent, type RawEvent,
} from '../core/phone.ts';
import { forgotten, load, save } from '../data/store';

export type What = 'health' | 'calendar';

/** `night`: last night shows on Today. `read`: the day Health was last read. `chosen`: the calendars I turned on or off
 * myself, by their number. */
type Choices = { health: boolean; calendar: boolean; night: boolean; read: string | null; calendars: PhoneCalendar[]; chosen: Record<string, boolean> };
const OFF: Choices = { health: false, calendar: false, night: true, read: null, calendars: [], chosen: {} };
const FIRST = '2000-01-01'; // no calendar on a phone goes back further

export type Phone = {
  /** whether this phone and this build can bring it at all */
  can: Record<What, boolean>;
  on: Record<What, boolean>;
  busy: What | null;
  /** last night may show on Today */
  night: boolean;
  calendars: (PhoneCalendar & { on: boolean })[];
  health: Health;
  events: PhoneEvent[];
  /** what is in my calendar today and tomorrow */
  next: RawEvent[];
  /** asks the phone and reads everything; what went wrong, in a sentence, or null */
  turnOn: (what: What) => Promise<string | null>;
  /** `keep`: what came in stays in my life */
  turnOff: (what: What, keep: boolean) => void;
  showNight: (on: boolean) => void;
  showCalendar: (id: string, on: boolean) => void;
};

/** A time as this phone says it: "13:00" or "1:00 PM". */
export function clock(at: number): string {
  const time = new Date(at);
  const [hour, minute] = [time.getHours(), pad(time.getMinutes())];
  return phoneRecords?.clock24() ? `${pad(hour)}:${minute}` : `${hour % 12 || 12}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function usePhone() {
  const [choices, setChoices] = useState<Choices>(OFF);
  const [health, setHealth] = useState<Health>(NO_HEALTH);
  const [events, setEvents] = useState<PhoneEvent[]>([]);
  const [next, setNext] = useState<RawEvent[]>([]);
  const [busy, setBusy] = useState<What | null>(null);
  const now = useRef({ choices, health, events });
  const past = useRef(''); // the day my whole calendar was last read
  const turn = useRef<Promise<unknown>>(Promise.resolve()); // readings take turns, so one never undoes another

  const inTurn = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    const mine = turn.current.then(work);
    turn.current = mine.catch(() => undefined);
    return mine;
  }, []);

  const choose = useCallback((change: Partial<Choices>) => {
    const all = { ...now.current.choices, ...change };
    if (same(all, now.current.choices)) return;
    now.current.choices = all;
    setChoices(all);
    void save('phone', all).catch(() => undefined);
  }, []);
  // shown first, then kept: when the phone can't keep it, it is read again at the next start
  const putHealth = useCallback((all: Health) => {
    if (same(all, now.current.health)) return;
    now.current.health = all;
    setHealth(all);
    void save('health', all).catch(() => undefined);
  }, []);
  const putEvents = useCallback((all: PhoneEvent[]) => {
    if (same(all, now.current.events)) return;
    now.current.events = all;
    setEvents(all);
    void save('calendar', all).catch(() => undefined);
  }, []);

  /** Health's new days, or with `whole` all of its years. Fails when Health can't be read right now. */
  const readHealth = useCallback(
    async (whole: boolean) => {
      if (!phoneRecords) return;
      const deleted = forgotten();
      const today = localDay(Date.now());
      const from = whole ? null : healthFrom(now.current.health, now.current.choices.read);
      const raw = await phoneRecords.readHealth(from ? dayStart(from) : 0);
      if (forgotten() !== deleted || !now.current.choices.health) return;
      putHealth(healthTogether(now.current.health, healthDays(raw, today), from));
      choose({ read: today });
    },
    [choose, putHealth],
  );

  /** What is next, and once a day (or with `whole`) all of my calendar. When the phone no longer lets me, what I had stays. */
  const readCalendar = useCallback(
    async (whole: boolean) => {
      if (!phoneRecords) return;
      const deleted = forgotten();
      const today = localDay(Date.now());
      const gone = () => forgotten() !== deleted || !now.current.choices.calendar;
      if (phoneRecords.calendarAccess() !== 'all') return setNext([]);
      const start = dayStart(today);
      const coming = await phoneRecords.events(start, dayStart(addDays(today, 2)), true);
      if (gone()) return;
      setNext((had) => (same(had, coming) ? had : coming));
      if (!whole && past.current === today) return;
      const calendars = await phoneRecords.calendars();
      const all = await phoneRecords.events(dayStart(FIRST), dayStart(addDays(today, 1)), false);
      if (gone()) return;
      past.current = today;
      choose({ calendars });
      putEvents(calendarTogether(now.current.events, calendarDays(all, today)));
    },
    [choose, putEvents],
  );

  /** At a start: what was kept. */
  const start = useCallback(async () => {
    const [kept, days, had] = await Promise.all([load<Partial<Choices>>('phone', {}), load<Partial<Health>>('health', {}), load<PhoneEvent[]>('calendar', [])]);
    now.current = { choices: { ...OFF, ...kept }, health: { ...NO_HEALTH, ...days }, events: Array.isArray(had) ? had : [] };
    setChoices(now.current.choices);
    setHealth(now.current.health);
    setEvents(now.current.events);
  }, []);

  /** Quietly, whenever the app opens or comes back. What can't be read now is read the next time. */
  const refresh = useCallback(
    () =>
      inTurn(async () => {
        if (now.current.choices.health) await readHealth(false).catch(() => undefined);
        if (now.current.choices.calendar) await readCalendar(false).catch(() => undefined);
      }),
    [inTurn, readCalendar, readHealth],
  );

  const turnOn = useCallback(
    (what: What) =>
      inTurn(async () => {
        if (!phoneRecords) return 'This phone doesn’t have it.';
        setBusy(what);
        try {
          if (what === 'health') {
            await phoneRecords.askHealth();
            choose({ health: true });
            await readHealth(true);
          } else {
            if ((await phoneRecords.askCalendar()) !== 'all') return 'The phone doesn’t let Selfkeeper read my calendar. I can allow it in the phone’s Settings, under Selfkeeper: Calendars, Full Access.';
            choose({ calendar: true });
            await readCalendar(true);
          }
          return null;
        } catch {
          return what === 'health' ? 'Health couldn’t be read this time. Selfkeeper tries again when I open it.' : 'My calendar couldn’t be read this time. Selfkeeper tries again when I open it.';
        } finally {
          setBusy(null);
        }
      }),
    [choose, inTurn, readCalendar, readHealth],
  );

  const turnOff = useCallback(
    (what: What, keep: boolean) => {
      if (what === 'health') {
        choose({ health: false, read: null });
        if (!keep) putHealth(NO_HEALTH);
      } else {
        choose({ calendar: false });
        past.current = '';
        setNext([]);
        if (!keep) putEvents([]);
      }
    },
    [choose, putEvents, putHealth],
  );

  /** "Delete everything": the files are gone already, so only what is shown. */
  const forget = useCallback(() => {
    now.current = { choices: OFF, health: NO_HEALTH, events: [] };
    past.current = '';
    setChoices(OFF);
    setHealth(NO_HEALTH);
    setEvents([]);
    setNext([]);
  }, []);

  const { calendars, chosen } = choices;
  const from = useMemo((): FromPhone => ({ health, events: events.filter(([, , id]) => calendarOn(id, calendars, chosen)) }), [health, events, calendars, chosen]);
  const phone = useMemo(
    (): Phone => ({
      can: { health: !!phoneRecords?.hasHealth(), calendar: !!phoneRecords },
      on: { health: choices.health, calendar: choices.calendar },
      busy,
      night: choices.night,
      calendars: calendars.map((one) => ({ ...one, on: calendarOn(one.id, calendars, chosen) })),
      health,
      events: from.events,
      next: next.filter((one) => calendarOn(one.calendar, calendars, chosen)),
      turnOn,
      turnOff,
      showNight: (on) => choose({ night: on }),
      showCalendar: (id, on) => choose({ chosen: { ...now.current.choices.chosen, [id]: on } }),
    }),
    [busy, calendars, choices, choose, chosen, from, health, next, turnOff, turnOn],
  );
  return { phone, from, start, refresh, forget };
}
