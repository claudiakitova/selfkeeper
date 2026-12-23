// What comes in by itself from this phone, once it is on: Health, my calendar, reminders and contacts, and what a
// shortcut handed over (messages and notes). What was read is kept and shows at once; when I open the app or come back to
// it, what is new is read quietly. The rules are in core/phone.ts and core/shortcut.ts, and the module that reads (and
// only reads) in modules/phone-records.

import { useCallback, useMemo, useRef, useState } from 'react';

import { phoneRecords } from '../../modules/phone-records';
import { addDays, localDay, pad } from '../core/dates.ts';
import {
  calendarDays, calendarOn, calendarTogether, contactsKept, dayStart, dueSoon, healthDays, healthFrom, healthTogether, NO_HEALTH, remindersDone, remindersFrom, remindersTogether,
  type DoneReminder, type FromPhone, type Health, type PhoneCalendar, type PhoneContact, type PhoneEvent, type RawEvent,
} from '../core/phone.ts';
import { handed, handedTogether, NOTHING_HANDED, type FromShortcuts } from '../core/shortcut.ts';
import { canHandOver, clearHanded, readHanded } from '../data/shortcuts';
import { forgotten, load, save } from '../data/store';

export type What = 'health' | 'calendar' | 'reminders' | 'contacts';
export const WHAT = ['health', 'calendar', 'reminders', 'contacts'] as const;

/** `night`: last night shows on Today. `read`: the day Health was last read, `ticked` the day Reminders was. `asked`: which
 * of Health's kinds the phone has asked me about. `chosen`: the calendars I turned on or off myself, by their number. */
type Choices = Record<What, boolean> & { night: boolean; read: string | null; ticked: string | null; asked: number; calendars: PhoneCalendar[]; chosen: Record<string, boolean> };
const OFF: Choices = { health: false, calendar: false, reminders: false, contacts: false, night: true, read: null, ticked: null, asked: 1, calendars: [], chosen: {} };
const ASKS = 2; // 1: sleep, steps, mood and cycle; 2: workouts too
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
  /** Health was turned on before Selfkeeper could read workouts: the phone has to ask me once more */
  askAgain: boolean;
  events: PhoneEvent[];
  done: DoneReminder[];
  contacts: PhoneContact[];
  /** what a shortcut handed over so far, and whether this phone and this build have the action for it */
  shortcuts: FromShortcuts;
  canShortcut: boolean;
  /** a shortcut ran, and nothing in what it handed over could be read */
  shortcutUnread: boolean;
  /** takes out everything shortcuts handed over */
  dropShortcuts: () => void;
  /** what is in my calendar and my reminders today and tomorrow */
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

const SETTINGS: Record<What, { denied: string; failed: string }> = {
  health: { denied: '', failed: 'Health couldn’t be read this time. Selfkeeper tries again when I open it.' },
  calendar: {
    denied: 'The phone doesn’t let Selfkeeper read my calendar. I can allow it in the phone’s Settings, under Selfkeeper: Calendars, Full Access.',
    failed: 'My calendar couldn’t be read this time. Selfkeeper tries again when I open it.',
  },
  reminders: {
    denied: 'The phone doesn’t let Selfkeeper read my reminders. I can allow it in the phone’s Settings, under Selfkeeper: Reminders.',
    failed: 'My reminders couldn’t be read this time. Selfkeeper tries again when I open it.',
  },
  contacts: {
    denied: 'The phone doesn’t let Selfkeeper read my contacts. I can allow it in the phone’s Settings, under Selfkeeper: Contacts.',
    failed: 'My contacts couldn’t be read this time. Selfkeeper tries again when I open it.',
  },
};

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function usePhone() {
  const [choices, setChoices] = useState<Choices>(OFF);
  const [health, setHealth] = useState<Health>(NO_HEALTH);
  const [events, setEvents] = useState<PhoneEvent[]>([]);
  const [done, setDone] = useState<DoneReminder[]>([]);
  const [contacts, setContacts] = useState<PhoneContact[]>([]);
  const [shortcuts, setShortcuts] = useState<FromShortcuts>(NOTHING_HANDED);
  const [shortcutUnread, setShortcutUnread] = useState(false);
  const [next, setNext] = useState<RawEvent[]>([]);
  const [due, setDue] = useState<RawEvent[]>([]);
  const [busy, setBusy] = useState<What | null>(null);
  const now = useRef({ choices, health, events, done, contacts, shortcuts });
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

  const putDone = useCallback((all: DoneReminder[]) => {
    if (same(all, now.current.done)) return;
    now.current.done = all;
    setDone(all);
    void save('reminders', all).catch(() => undefined);
  }, []);
  const putContacts = useCallback((all: PhoneContact[]) => {
    if (same(all, now.current.contacts)) return;
    now.current.contacts = all;
    setContacts(all);
    void save('contacts', all).catch(() => undefined);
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

  /** The reminders I ticked off, and the ones due today and tomorrow. */
  const readReminders = useCallback(
    async (whole: boolean) => {
      if (!phoneRecords) return;
      const deleted = forgotten();
      if (phoneRecords.remindersAccess() !== 'all') return setDue([]);
      const at = Date.now();
      const today = localDay(at);
      const from = whole ? null : remindersFrom(now.current.done, now.current.choices.ticked);
      const raw = await phoneRecords.reminders(from ? dayStart(from) : 0, dayStart(addDays(today, 2)));
      if (forgotten() !== deleted || !now.current.choices.reminders) return;
      const soon = dueSoon(raw.due, at);
      setDue((had) => (same(had, soon) ? had : soon));
      putDone(remindersTogether(now.current.done, remindersDone(raw.done, today), from));
      choose({ ticked: today });
    },
    [choose, putDone],
  );

  /** Birthdays and numbers, as my contacts have them now. When the phone no longer lets me, what I had stays. */
  const readContacts = useCallback(async () => {
    if (!phoneRecords || phoneRecords.contactsAccess() !== 'all') return;
    const deleted = forgotten();
    const all = contactsKept(await phoneRecords.contacts(), localDay(Date.now()));
    if (forgotten() !== deleted || !now.current.choices.contacts) return;
    putContacts(all);
  }, [putContacts]);

  /** What shortcuts put into the app's folder since: kept first, and only then gone from there. */
  const readShortcuts = useCallback(async () => {
    const deleted = forgotten();
    const came = await readHanded();
    if (!came.files.length || forgotten() !== deleted) return;
    const read = handed(came.text, Date.now());
    const all = handedTogether(now.current.shortcuts, read);
    if (all !== now.current.shortcuts) {
      await save('shortcuts', all);
      if (forgotten() !== deleted) return;
      now.current.shortcuts = all;
      setShortcuts(all);
    }
    setShortcutUnread(!read.messages.length && !read.notes.length);
    clearHanded(came.files);
  }, []);

  const dropShortcuts = useCallback(() => {
    now.current.shortcuts = NOTHING_HANDED;
    setShortcuts(NOTHING_HANDED);
    setShortcutUnread(false);
    void save('shortcuts', NOTHING_HANDED).catch(() => undefined);
  }, []);

  /** At a start: what was kept. */
  const start = useCallback(async () => {
    const [kept, days, had, ticked, known, came] = await Promise.all([
      load<Partial<Choices>>('phone', {}), load<Partial<Health>>('health', {}), load<PhoneEvent[]>('calendar', []), load<DoneReminder[]>('reminders', []), load<PhoneContact[]>('contacts', []),
      load<Partial<FromShortcuts>>('shortcuts', {}),
    ]);
    now.current = {
      choices: { ...OFF, ...kept },
      health: { ...NO_HEALTH, ...days },
      events: Array.isArray(had) ? had : [],
      done: Array.isArray(ticked) ? ticked : [],
      contacts: Array.isArray(known) ? known : [],
      shortcuts: { ...NOTHING_HANDED, ...came },
    };
    setChoices(now.current.choices);
    setHealth(now.current.health);
    setEvents(now.current.events);
    setDone(now.current.done);
    setContacts(now.current.contacts);
    setShortcuts(now.current.shortcuts);
  }, []);

  /** Quietly, whenever the app opens or comes back. What can't be read now is read the next time. */
  const refresh = useCallback(
    () =>
      inTurn(async () => {
        if (now.current.choices.health) await readHealth(false).catch(() => undefined);
        if (now.current.choices.calendar) await readCalendar(false).catch(() => undefined);
        if (now.current.choices.reminders) await readReminders(false).catch(() => undefined);
        if (now.current.choices.contacts) await readContacts().catch(() => undefined);
        await readShortcuts().catch(() => undefined);
      }),
    [inTurn, readCalendar, readContacts, readHealth, readReminders, readShortcuts],
  );

  const turnOn = useCallback(
    (what: What) =>
      inTurn(async () => {
        if (!phoneRecords) return 'This phone doesn’t have it.';
        setBusy(what);
        try {
          if (what === 'health') {
            await phoneRecords.askHealth();
            choose({ health: true, asked: ASKS });
            await readHealth(true);
          } else if (what === 'calendar') {
            if ((await phoneRecords.askCalendar()) !== 'all') return SETTINGS.calendar.denied;
            choose({ calendar: true });
            await readCalendar(true);
          } else if (what === 'reminders') {
            if ((await phoneRecords.askReminders()) !== 'all') return SETTINGS.reminders.denied;
            choose({ reminders: true });
            await readReminders(true);
          } else {
            if ((await phoneRecords.askContacts()) !== 'all') return SETTINGS.contacts.denied;
            choose({ contacts: true });
            await readContacts();
          }
          return null;
        } catch {
          return SETTINGS[what].failed;
        } finally {
          setBusy(null);
        }
      }),
    [choose, inTurn, readCalendar, readContacts, readHealth, readReminders],
  );

  const turnOff = useCallback(
    (what: What, keep: boolean) => {
      if (what === 'health') {
        choose({ health: false, read: null });
        if (!keep) putHealth(NO_HEALTH);
      } else if (what === 'calendar') {
        choose({ calendar: false });
        past.current = '';
        setNext([]);
        if (!keep) putEvents([]);
      } else if (what === 'reminders') {
        choose({ reminders: false, ticked: null });
        setDue([]);
        if (!keep) putDone([]);
      } else {
        choose({ contacts: false });
        if (!keep) putContacts([]);
      }
    },
    [choose, putContacts, putDone, putEvents, putHealth],
  );

  /** "Delete everything": the files are gone already, so only what is shown. */
  const forget = useCallback(() => {
    now.current = { choices: OFF, health: NO_HEALTH, events: [], done: [], contacts: [], shortcuts: NOTHING_HANDED };
    past.current = '';
    setChoices(OFF);
    setHealth(NO_HEALTH);
    setEvents([]);
    setDone([]);
    setContacts([]);
    setShortcuts(NOTHING_HANDED);
    setShortcutUnread(false);
    setNext([]);
    setDue([]);
  }, []);

  const { calendars, chosen } = choices;
  const from = useMemo((): FromPhone => ({ health, events: events.filter(([, , id]) => calendarOn(id, calendars, chosen)), done, contacts }), [health, events, calendars, chosen, done, contacts]);
  const phone = useMemo(
    (): Phone => ({
      can: { health: !!phoneRecords?.hasHealth(), calendar: !!phoneRecords, reminders: !!phoneRecords, contacts: !!phoneRecords },
      on: { health: choices.health, calendar: choices.calendar, reminders: choices.reminders, contacts: choices.contacts },
      busy,
      night: choices.night,
      calendars: calendars.map((one) => ({ ...one, on: calendarOn(one.id, calendars, chosen) })),
      health,
      askAgain: choices.health && choices.asked < ASKS,
      events: from.events,
      done,
      contacts,
      shortcuts,
      canShortcut: canHandOver,
      shortcutUnread,
      dropShortcuts,
      next: [...next.filter((one) => calendarOn(one.calendar, calendars, chosen)), ...due],
      turnOn,
      turnOff,
      showNight: (on) => choose({ night: on }),
      showCalendar: (id, on) => choose({ chosen: { ...now.current.choices.chosen, [id]: on } }),
    }),
    [busy, calendars, choices, choose, chosen, contacts, done, dropShortcuts, due, from, health, next, shortcuts, shortcutUnread, turnOff, turnOn],
  );
  return { phone, from, shortcuts, start, refresh, forget };
}
