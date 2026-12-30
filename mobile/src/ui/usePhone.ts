// What comes in by itself from this phone, once it is on: Health, my calendar, reminders and contacts, and what a
// shortcut handed over (messages and notes). What was read is kept and shows at once; when I open the app or come back to
// it, what is new is read quietly. The rules are in core/phone.ts and core/shortcut.ts, and the module that reads (and
// only reads) in modules/phone-records.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import { phoneRecords } from '../../modules/phone-records';
import { backHome, byItself, ended, givenUp, goesOn, halted, handedOver, KINDS, NO_ROAD, NO_ROADS, quiet, roadFrom, runOf, SHORTCUT, started, startLink, unfinished, waitedFor, wanted, type Back, type Kind, type Roads } from '../core/bring.ts';
import type { Ahead } from '../core/coming.ts';
import { addDays, localDay, pad } from '../core/dates.ts';
import {
  calendarDays, calendarOn, calendarTogether, contactsKept, dayStart, dueSoon, eventsAhead, healthDays, healthFrom, healthTogether, NO_HEALTH, remindersDone, remindersFrom, remindersTogether, remindersWaiting,
  type DoneReminder, type FromPhone, type Health, type PhoneCalendar, type PhoneContact, type PhoneEvent, type RawEvent, type WaitingReminder,
} from '../core/phone.ts';
import { handed, handedTogether, NOTHING_HANDED, thingsIn, type FromShortcuts } from '../core/shortcut.ts';
import { canHandOver, clearHanded, hearBack, readHanded, writeWant } from '../data/shortcuts';
import { forgotten, load, save } from '../data/store';

export type What = 'health' | 'calendar' | 'reminders' | 'contacts';
export const WHAT = ['health', 'calendar', 'reminders', 'contacts'] as const;

/** `night`: last night shows on Today. `read`: the day Health was last read, `ticked` the day Reminders was. `asked`: which
 * of Health's kinds the phone has asked me about. `chosen`: the calendars I turned on or off myself, by their number.
 * `roads`: how far bringing my messages and my notes in has come, and `got`: I have the shortcut for it. */
type Choices = Record<What, boolean> & { night: boolean; read: string | null; ticked: string | null; asked: number; calendars: PhoneCalendar[]; chosen: Record<string, boolean>; roads: Roads; got: boolean };
const OFF: Choices = { health: false, calendar: false, reminders: false, contacts: false, night: true, read: null, ticked: null, asked: 1, calendars: [], chosen: {}, roads: NO_ROADS, got: false };
const ASKS = 2; // 1: sleep, steps, mood and cycle; 2: workouts too
const FIRST = '2000-01-01'; // no calendar on a phone goes back further
const LOOK = 3000; // milliseconds between looks into the folder where a shortcut leaves things
const LOOKS = 40; // how often, after the app opened or a shortcut was started: two minutes
const PAUSE = 2500; // between two pieces, long enough to read where it is and to stop it
const WAIT = 15_000; // the longest a piece waits for the automation, which runs the shortcut too whenever the app opens
const LEARN = 8000; // and the longest it waits, once, to find out whether there is one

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
  /** what a shortcut handed over so far, how that went, and whether there is a way to do it on this phone: the action in
   * this build, and the shortcut to add or one that worked already */
  shortcuts: FromShortcuts;
  roads: Roads;
  canShortcut: boolean;
  offersShortcut: boolean;
  /** I have the shortcut, or said so */
  gotShortcut: boolean;
  setGotShortcut: (got: boolean) => void;
  /** starts the shortcut for one kind, `back` that many days, or since the last time */
  bring: (kind: Kind, back?: number) => Promise<void>;
  /** the kind whose next piece starts by itself in a moment, and not to start it */
  coming: Kind | null;
  stopBringing: () => void;
  /** the phone closed the app while I waited for a run: its page has to be opened again; and that it is open */
  show: Kind | null;
  shown: () => void;
  /** takes out what shortcuts handed over of one kind, and wants no more of it */
  dropShortcuts: (kind: Kind) => void;
  /** what is in my calendar and my reminders today and tomorrow */
  next: RawEvent[];
  /** what my calendar has after today, to the end of next year */
  ahead: Ahead[];
  /** whether the calendar has been asked for it since the app opened: an empty list then means that there is nothing */
  aheadRead: boolean;
  /** the reminders that wait without a day; read each time, kept nowhere */
  waiting: WaitingReminder[];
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

/** An hour of my calendar, "19:30", as this phone says it. */
export const dayClock = (time: string): string => clock(new Date(2001, 0, 1, Number(time.slice(0, 2)), Number(time.slice(3))).getTime());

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
  const [next, setNext] = useState<RawEvent[]>([]);
  const [later, setLater] = useState<ReturnType<typeof eventsAhead>>([]);
  const [aheadRead, setAheadRead] = useState(false);
  const [due, setDue] = useState<RawEvent[]>([]);
  const [waiting, setWaiting] = useState<WaitingReminder[]>([]);
  const [busy, setBusy] = useState<What | null>(null);
  const [coming, setComing] = useState<Kind | null>(null);
  const [show, setShow] = useState<Kind | null>(null);
  const now = useRef({ choices, health, events, done, contacts, shortcuts });
  const past = useRef(''); // the day my whole calendar was last read
  const turn = useRef<Promise<unknown>>(Promise.resolve()); // readings take turns, so one never undoes another
  const wanting = useRef<Promise<void>>(Promise.resolve()); // and so do the notes to the shortcut
  const open = useRef(Infinity); // since when the app is on the screen
  const looks = useRef<ReturnType<typeof setInterval> | null>(null);
  const piece = useRef<ReturnType<typeof setTimeout> | null>(null);
  const automation = useRef<{ on: boolean | null; done: number }>({ on: null, done: 0 }); // null: not known yet; and when it was last through: my notes come last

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
      if (phoneRecords.calendarAccess() !== 'all') {
        setNext([]);
        setAheadRead(true); // nothing comes from it anymore, so what it had is gone
        return setLater([]);
      }
      const start = dayStart(today);
      const coming = await phoneRecords.events(start, dayStart(addDays(today, 2)), true);
      if (gone()) return;
      setNext((had) => (same(had, coming) ? had : coming));
      if (!whole && past.current === today) return;
      const calendars = await phoneRecords.calendars();
      const all = await phoneRecords.events(dayStart(FIRST), dayStart(addDays(today, 1)), true);
      const ahead = await phoneRecords.events(dayStart(addDays(today, 1)), dayStart(`${Number(today.slice(0, 4)) + 2}-01-01`), false).catch(() => []); // what was is not lost with it
      if (gone()) return;
      setLater(eventsAhead(ahead, today));
      setAheadRead(true);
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
      if (phoneRecords.remindersAccess() !== 'all') {
        setWaiting([]);
        return setDue([]);
      }
      const at = Date.now();
      const today = localDay(at);
      const from = whole ? null : remindersFrom(now.current.done, now.current.choices.ticked);
      const raw = await phoneRecords.reminders(from ? dayStart(from) : 0, dayStart(addDays(today, 2)));
      if (forgotten() !== deleted || !now.current.choices.reminders) return;
      const soon = dueSoon(raw.due, at);
      setDue((had) => (same(had, soon) ? had : soon));
      // one that can't be read leaves the rest as it is
      const left = remindersWaiting((await phoneRecords.waitingReminders?.().catch(() => [])) ?? [], today);
      if (forgotten() !== deleted || !now.current.choices.reminders) return;
      setWaiting((had) => (same(had, left) ? had : left));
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

  const shown = useCallback(() => setShow(null), []);

  /** How far bringing in has come, kept, and what the shortcut finds when it asks. */
  const putRoads = useCallback(
    (roads: Roads) => {
      choose({ roads });
      // my life is made again once all the pieces are in, not after each
      if (!KINDS.some((kind) => roads[kind].going && unfinished(roads[kind]))) setShortcuts(now.current.shortcuts);
      const deleted = forgotten();
      wanting.current = wanting.current.then(() => (forgotten() === deleted ? writeWant(wanted(roads)) : undefined));
    },
    [choose],
  );

  // a shortcut's actions wake the app behind the Shortcuts app: what comes then didn't come while I had it open
  useEffect(() => {
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') open.current = Infinity;
    });
    return () => watch.remove();
  }, []);

  /** What shortcuts put into the app's folder since: kept first, and only then gone from there. */
  const readShortcuts = useCallback(async () => {
    const deleted = forgotten();
    const files = await readHanded();
    if (!files.length || forgotten() !== deleted) return;
    const runs = files.map(({ name, text }) => ({ run: runOf(name), read: handed(text, Date.now()), n: thingsIn(text) })).sort((a, b) => (a.run.at ?? 0) - (b.run.at ?? 0));
    const all = runs.reduce((had, { read }) => handedTogether(had, read), now.current.shortcuts);
    if (all !== now.current.shortcuts) {
      await save('shortcuts', all);
      if (forgotten() !== deleted) return;
      now.current.shortcuts = all;
    }
    for (const { run } of runs) {
      const { roads } = now.current.choices;
      if (byItself(roads, run, open.current)) automation.current = { on: true, done: run.kind === 'notes' ? run.at! : automation.current.done };
      // the piece I wait for was asked for days: a run that wasn't is another one
      else if (run.kind && run.days === 0 && roads[run.kind].started) automation.current.on = true;
    }
    const roads = runs.reduce((had, { run, read, n }) => handedOver(had, run, read, n, Date.now(), open.current), now.current.choices.roads);
    if (roads !== now.current.choices.roads) putRoads(roads);
    else if (!goesOn(roads)) setShortcuts(all);
    clearHanded(files);
  }, [putRoads]);

  /** Looks every few seconds for a while: a shortcut that starts when the app opens is done only after that. */
  const look = useCallback(() => {
    if (looks.current) clearInterval(looks.current);
    looks.current = null;
    const { roads } = now.current.choices;
    if (!canHandOver || !(roads.messages.at || roads.messages.started || roads.notes.at || roads.notes.started)) return;
    const since = open.current;
    let left = LOOKS;
    looks.current = setInterval(() => {
      const last = --left <= 0;
      if (last && looks.current) clearInterval(looks.current);
      void inTurn(async () => {
        await readShortcuts().catch(() => undefined);
        // I was here all this time
        const still = last && open.current === since ? quiet(now.current.choices.roads, since) : now.current.choices.roads;
        if (still !== now.current.choices.roads) putRoads(still);
      });
    }, LOOK);
  }, [inTurn, putRoads, readShortcuts]);

  const noPiece = useCallback(() => {
    if (piece.current) clearTimeout(piece.current);
    piece.current = null;
    setComing(null);
  }, []);
  const stopBringing = useCallback(() => {
    noPiece();
    putRoads(halted(now.current.choices.roads));
  }, [noPiece, putRoads]);

  const run = useCallback(
    async (kind: Kind, back?: number) => {
      noPiece();
      const { roads } = now.current.choices;
      putRoads({ ...roads, [kind]: started(roads[kind], kind, Date.now(), back) });
      await wanting.current; // the shortcut asks as soon as it runs
      await Linking.openURL(startLink()).then(look, () => putRoads(ended(now.current.choices.roads, { how: 'failed', said: 'The Shortcuts app isn’t on this phone. The App Store has it, from Apple.' })));
    },
    [look, noPiece, putRoads],
  );
  const bring = useCallback(
    (kind: Kind, back?: number) => {
      const { roads } = now.current.choices;
      if (roads.messages.auto || roads.notes.auto) automation.current.on = true;
      return run(kind, back);
    },
    [run],
  );

  /** The next piece, after a moment, and after the automation: the same shortcut doesn't run twice at once. The first time it
   * waits to see whether there is one; one that didn't come in time isn't waited for again. When I left the app meanwhile,
   * the piece waits until I say so. */
  const goOn = useCallback(
    (kind: Kind) => {
      noPiece();
      setComing(kind);
      const home = Date.now();
      const next = (after: number) => {
        const due = Date.now() + after;
        piece.current = setTimeout(() => {
          const here = AppState.currentState === 'active' && Date.now() < due + 4 * PAUSE;
          const since = Math.min(open.current, home); // it starts when the app opens, a little before I'm here
          const { on, done } = automation.current;
          if (!here || goesOn(now.current.choices.roads) !== kind) stopBringing();
          else if (done < since && Date.now() < since + (on === null ? LEARN : on ? WAIT : 0)) {
            void inTurn(() => readShortcuts().catch(() => undefined));
            next(1000);
          } else {
            if (done < since) automation.current.on = false;
            void run(kind);
          }
        }, after);
      };
      next(PAUSE);
    },
    [inTurn, noPiece, readShortcuts, run, stopBringing],
  );

  /** Shortcuts came back: what it left is read first, and what it was started for and didn't leave went wrong. Then the next
   * piece, when there is one. */
  const cameHome = useCallback(
    (back: Back) =>
      void inTurn(async () => {
        await readShortcuts().catch(() => undefined);
        const { roads, next } = backHome(now.current.choices.roads, back);
        if (roads !== now.current.choices.roads) putRoads(roads);
        if (next) goOn(next);
      }),
    [goOn, inTurn, putRoads, readShortcuts],
  );

  const dropShortcuts = useCallback(
    (kind: Kind) =>
      void inTurn(async () => {
        noPiece();
        const left = { ...now.current.shortcuts, [kind]: [] };
        now.current.shortcuts = left;
        setShortcuts(left);
        putRoads({ ...now.current.choices.roads, [kind]: NO_ROAD });
        await save('shortcuts', left).catch(() => undefined);
      }),
    [inTurn, noPiece, putRoads],
  );

  /** At a start: what was kept. */
  const start = useCallback(async () => {
    const [link, kept, days, had, ticked, known, came] = await Promise.all([
      Linking.getInitialURL().catch(() => null),
      load<Partial<Choices>>('phone', {}), load<Partial<Health>>('health', {}), load<PhoneEvent[]>('calendar', []), load<DoneReminder[]>('reminders', []), load<PhoneContact[]>('contacts', []),
      load<Partial<FromShortcuts>>('shortcuts', {}),
    ]);
    const texts = Array.isArray(came.messages) ? came.messages : [];
    const roads = {
      messages: roadFrom(kept.roads?.messages, texts.length ? localDay(texts[0][0]) : null),
      notes: roadFrom(kept.roads?.notes, Array.isArray(came.notes) && came.notes.length ? came.notes[0][0] : null),
    };
    setShow(waitedFor(roads, Date.now(), link ?? null));
    now.current = {
      // a piece I was waiting for may still come; without one, nothing starts by itself after a new start
      choices: { ...OFF, ...kept, roads: roads.messages.started ? roads : halted(roads) },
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
    hearBack(cameHome);
  }, [cameHome]);

  /** Quietly, whenever the app opens or comes back. What can't be read now is read the next time. */
  const refresh = useCallback(
    () => {
      open.current = AppState.currentState === 'background' ? Infinity : Date.now();
      return inTurn(async () => {
        await readShortcuts().catch(() => undefined);
        const roads = givenUp(now.current.choices.roads, Date.now());
        if (roads !== now.current.choices.roads) putRoads(roads);
        look();
        if (now.current.choices.health) await readHealth(false).catch(() => undefined);
        if (now.current.choices.calendar) await readCalendar(false).catch(() => undefined);
        if (now.current.choices.reminders) await readReminders(false).catch(() => undefined);
        if (now.current.choices.contacts) await readContacts().catch(() => undefined);
      });
    },
    [inTurn, look, putRoads, readCalendar, readContacts, readHealth, readReminders, readShortcuts],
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
        setLater([]);
        if (!keep) putEvents([]);
      } else if (what === 'reminders') {
        choose({ reminders: false, ticked: null });
        setDue([]);
        setWaiting([]);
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
    if (looks.current) clearInterval(looks.current);
    noPiece();
    shown();
    automation.current = { on: null, done: 0 };
    setChoices(OFF);
    setHealth(NO_HEALTH);
    setEvents([]);
    setDone([]);
    setContacts([]);
    setShortcuts(NOTHING_HANDED);
    setNext([]);
    setLater([]);
    setDue([]);
    setWaiting([]);
  }, [noPiece, shown]);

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
      roads: choices.roads,
      canShortcut: canHandOver,
      offersShortcut: canHandOver && (!!SHORTCUT || !!shortcuts.messages.length || !!shortcuts.notes.length || !same(choices.roads, NO_ROADS)),
      gotShortcut: choices.got || !SHORTCUT,
      setGotShortcut: (got) => choose({ got }),
      bring,
      coming,
      stopBringing,
      show,
      shown,
      dropShortcuts,
      next: [...next.filter((one) => calendarOn(one.calendar, calendars, chosen)), ...due],
      waiting,
      ahead: later.filter(([, , id]) => calendarOn(id, calendars, chosen)).map(([day, title]) => [day, title]),
      aheadRead,
      turnOn,
      turnOff,
      showNight: (on) => choose({ night: on }),
      showCalendar: (id, on) => choose({ chosen: { ...now.current.choices.chosen, [id]: on } }),
    }),
    [aheadRead, bring, busy, calendars, choices, choose, chosen, coming, contacts, done, dropShortcuts, due, from, health, later, next, shortcuts, show, shown, stopBringing, turnOff, turnOn, waiting],
  );
  return { phone, from, shortcuts, start, refresh, forget };
}
