// Everything the screens share: the photos that were read, the downloads and what they say, notes, homes, the
// checklist, and the life made from all of them.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState, Platform } from 'react-native';

import { cantRead, cleanName, keptLines, lookInto, type AnyPart, type Looked } from '../core/anyfile.ts';
import { monthComesFirst } from '../core/anydate.ts';
import { handNames, lifeWithByHand } from '../core/byhand.ts';
import { hiddenAlong } from '../core/comesup.ts';
import { daysByPhone, localDay } from '../core/dates.ts';
import { fixesText, withFixes } from '../core/fixes.ts';
import { leaveFrom, leaveText, outs, withNumbers, without } from '../core/without.ts';
import { buildLife, shownNotes, withoutChanged, type Home, type Life, type NotSo, type Note, type PhotoRecord } from '../core/life.ts';
import { withPhone } from '../core/phone.ts';
import { withShortcuts } from '../core/shortcut.ts';
import type { Towns } from '../core/places.ts';
import { lived } from '../core/planned.ts';
import { bump, FileLife, lifeFromJson, lifeToJson, READERS, readFiles, saysNothing } from '../core/readers.ts';
import { SAMPLE_MARKS, SAMPLE_SAVED, sampleFromJson, sampleMine } from '../core/sample.ts';
import { whatCame, type Came } from '../core/came.ts';
import type { Ends } from '../core/ahead.ts';
import { chatEnds, whatIsNew, withoutArrived, type Newer } from '../core/newer.ts';
import type { PutOff } from '../core/renew.ts';
import { aboutFile, again, atStart, maybeUnknown, NOT_READING, outdated, readSafely, readsAtStart, readsBefore, waits, type Reading, type Stopped } from '../core/reading.ts';
import type { SourceState } from '../core/sources.ts';
import { File } from 'expo-file-system';
import * as Linking from 'expo-linking';

import { isLifeFile, type ComputerLink } from '../core/link.ts';
import {
  addDownload,
  clearLeftovers,
  clearShared,
  downloadFiles,
  fetchFromComputer,
  forgetDownload,
  forgetFetched,
  forgetPicked,
  insideOf,
  linesFile,
  loadDownloads,
  loadReading,
  newDownloadId,
  pickDownloads,
  sameAs,
  saveDownloads,
  saveReading,
  type Download,
} from '../data/imports';
import { askForPhotos, canReadPhotos, libraryFingerprint, photoAccess, readPhotos, type Access } from '../data/photos';
import { mineKey, saidUnder, withMine, type Mine } from '../core/mine.ts';
import { whatIsFunny, type Funny } from '../core/funny.ts';
import { withDied } from '../core/over.ts';
import { withoutCopies } from '../core/markof.ts';
import { withEx } from '../core/people.ts';
import { forgetEverything, forgotten, load, save } from '../data/store';
import { withoutIsIt } from '../core/saidyes.ts';
import { carryOver, hideJoined, joinSame, saidAbout, sameText, stillOut, withMaybeGone } from '../core/same.ts';
import { withTyped, type Saved, type Typed } from '../core/typed.ts';
import { tellPhone } from '../data/remind';
import { loadTowns } from '../data/towns';
import { typedIn } from '../data/typed';
import { goTo } from './go';
import { setLook, type Look } from './theme';
import { usePhone, type Phone } from './usePhone';

daysByPhone(); // before anything of mine is read

/** What came of adding files: what they added, and what went wrong, a sentence each. */
export type Adding = {
  came: Came | null;
  problems: string[];
  /** a file was in already, to the last byte */
  already?: boolean;
  /** what the files brought, per service, over what was here before (core/newer.ts) */
  newer?: Newer | null;
  /** files no reader knows, and what is in them: nothing of them is in before I say so (ui/add/unknown.tsx) */
  strange?: Looked[];
  /** lines in what is new that made somebody laugh (core/funny.ts), before my marks */
  funny?: Funny[];
};
/** Files the app closed at while reading: each is left alone until I say (core/reading.ts). `lost` never came in;
 * `waits` when the app no longer reads the others by itself. */
export type Stops = { files: Stopped[]; lost: string | null; waits: boolean };

type Mode = 'loading' | 'welcome' | 'reading' | 'ready';
type Source = 'mine' | 'sample';

const LOOKED_AT_AGAIN = 100 * 1024 * 1024; // a picked copy bigger than that goes as soon as its text parts are kept

/** For work that takes a while (reading the photo library, taking in files): the check it returns says whether
 * "Delete everything" has run since the work began. What it read is then dropped, not kept or shown again. */
function sinceDeleted(): () => boolean {
  const at = forgotten();
  return () => forgotten() !== at;
}

type Settings = { source: Source | null; photos: boolean; me: string[]; library?: string };
/** How the app looks, kept apart from the life so Start again doesn't change it. */
/** `name` is the name I typed for the top of Me. `ownWords` are sentences of my own that How I think found, kept so Me
 * can show one without reading every line again at each start; they belong to one life (`of`: 'sample' or 'mine'). `later` is what I put off when
 * adding newer data, and until when (core/renew.ts). `opened` is the service whose page I went to from here to ask for a
 * copy, until I'm asked whether I did: kept, since the phone may close the app while I'm in the browser. `opens` counts
 * the times I opened the app or came back to it, so Today has someone else and another question each time. */
type Prefs = { look: Look; newestFirst: boolean; lock: boolean; name: string; ownWords: { of: string; lines: string[] } | null; later: PutOff; opened: string | null; opens: number; tapped: string[]; saved: Saved | null };
/** Away for less than this, I didn't really leave: Today stays as it was. */
const AWAY = 60_000;
/** A photo as it's kept on the phone: [id, day, lat, lon, place]. */
type Kept = [string, string, number | null, number | null, string | null];

type Value = {
  mode: Mode;
  source: Source | null;
  usesPhotos: boolean;
  access: Access;
  progress: { done: number; total: number } | null;
  importing: { label: string; done: number; total: number } | null;
  life: Life | null;
  /** what the downloads say, in the order they were read: Ask's records come from here, as on a computer */
  files: FileLife;
  towns: Towns | null;
  /** how far my chats go with each person (core/newer.ts: chatEnds); null in the made-up life, whose chats all end on one day */
  ends: Ends;
  /** today, by this phone's clock: checked again whenever the app comes back */
  today: string;
  photos: Map<string, PhotoRecord>;
  notes: Note[];
  /** with the plans these pages wrote whose day is over, and nobody said yet whether they happened (core/planned.ts) */
  everyNote: Note[];
  homes: Home[];
  downloads: Download[];
  me: string[];
  checklist: Record<string, SourceState>;
  problem: string | null;
  canReadPhotos: boolean;
  canAddFiles: boolean;
  look: Look;
  /** years on My life: the latest at the top, or the first */
  newestFirst: boolean;
  /** the name I typed for the top of Me, '' when I haven't */
  myNameTyped: string;
  /** sentences of my own from How I think, for the life that's open, or none yet */
  ownWords: string[];
  /** the app asks for my face, fingerprint or passcode (ui/Lock.tsx) */
  locked: boolean;
  /** what I put off when adding newer data, and until when: a service, or Today's card */
  later: PutOff;
  /** put it off until a day, or no longer with null */
  putOff: (what: string, until: string | null) => void;
  /** I'm leaving for a service's page to ask for my copy (null: I didn't get there) */
  setOpened: (id: string | null) => void;
  /** the service I went to since this was last asked, once: asking again gives null */
  takeOpened: () => string | null;
  changePrefs: (change: Partial<Prefs>) => void;
  /** how many times I opened the app or came back to it: Today's two rows change with it */
  opens: number;
  /** the ready questions on Me I tapped, the last one at the end (core/offer.ts) */
  tapped: string[];
  startWithPhotos: () => Promise<void>;
  startWithDownloads: () => Promise<void>;
  startWithSample: () => Promise<void>;
  /** whether something of my own is here already, also while I look at the made-up life */
  ownLife: boolean;
  /** from the made-up life to mine: back to what is here, or to Where to start */
  startMyOwn: () => Promise<void>;
  readAgain: () => Promise<void>;
  /** null when nothing was picked */
  addDownloads: () => Promise<Adding | null>;
  /** The file from Send to my phone on a computer. */
  addFromComputer: (link: ComputerLink) => Promise<Adding>;
  /** A file sent here from another app ("Selfkeeper" in its share sheet), by its place in the app's own inbox. */
  addShared: (uri: string) => Promise<Adding>;
  /** The parts I said yes to of a file no reader knows, under the name I gave it. */
  addLines: (from: string, file: string, parts: readonly AnyPart[]) => Promise<Adding>;
  removeDownload: (id: string) => Promise<void>;
  /** Health, my calendar, reminders and contacts, and what a shortcut handed over, which come in by themselves once they are on; off in the made-up life */
  phone: Phone;
  stops: Stops;
  /** reads again, with one of the files the app closed at, or (no id) the ones that were waiting; what went wrong, or null */
  tryAgain: (id?: string) => Promise<string | null>;
  /** I've seen that a file never came in */
  dropLost: () => void;
  setMe: (names: string[]) => Promise<void>;
  /** my own words by key (core/mine.ts): who someone is to me, a chapter's name, a note to myself */
  mine: Mine;
  /** keep my words under a key, or remove them with null or '' */
  setMine: (key: string, words: string | null) => void;
  /** takes a chat or a service out of everything, or back in (mineKey.out): my files are read again without it, or with it */
  takeOut: (key: string, out: boolean) => void;
  /** what my files say, before what this phone brings by itself: what can be taken out (app/out.tsx) */
  fromFiles: FileLife;
  /** everything I typed, as it is kept, for a file of my own (core/typed.ts) */
  typed: Typed;
  /** when I last saved it as a file on this phone; the made-up life has a day of its own */
  saved: Saved | null;
  saveNote: (note: Note) => void;
  deleteNote: (id: string) => void;
  saveHome: (home: Home) => void;
  deleteHome: (id: string) => void;
  mark: (id: string, state: SourceState | null) => void;
  startAgain: () => Promise<void>;
};

const LifeContext = createContext<Value | null>(null);

export function useLife(): Value {
  const value = useContext(LifeContext);
  if (!value) throw new Error('useLife outside LifeProvider');
  return value;
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Lets the screen show itself before work that holds the phone up. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

const NO_PHOTOS: PhotoRecord[] = [];
const SAMPLE = sampleFromJson(require('../data/sample-life.json'));

export function LifeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('loading');
  const [settings, setSettings] = useState<Settings>({ source: null, photos: false, me: [] });
  const [access, setAccess] = useState<Access>('not asked');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [importing, setImporting] = useState<{ label: string; done: number; total: number } | null>(null);
  const [towns, setTowns] = useState<Towns | null>(null);
  const [photoList, setPhotoList] = useState<PhotoRecord[]>([]);
  const [files, setFiles] = useState<FileLife>(() => new FileLife());
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [myNotes, setMyNotes] = useState<Note[]>([]);
  const [myHomes, setMyHomes] = useState<Home[]>([]);
  const [checklist, setChecklist] = useState<Record<string, SourceState>>({});
  const [problem, setProblem] = useState<string | null>(null);
  // The made-up life's notes and homes can be changed to try things out, but are never saved.
  const [myWords, setMyWords] = useState<Mine>({});
  const [sampleWords, setSampleWords] = useState<Mine>(() => sampleMine(localDay(Date.now()))); // tried on the made-up life: kept only until the app closes
  const [sampleNotes, setSampleNotes] = useState<Note[]>([]);
  const [sampleHomes, setSampleHomes] = useState<Home[]>([]);
  const reading = useRef(false);
  const [stops, setStops] = useState<Reading>(NOT_READING);
  const stopsNow = useRef<Reading>(NOT_READING);
  const downloadsNow = useRef<Download[]>([]);
  const filesNow = useRef(files);
  const joinsNow = useRef('');
  const wordsNow = useRef<Mine>({});
  const typedNow = useRef<Typed>({ mine: {}, notes: [], homes: [] });
  const turn = useRef<Promise<unknown>>(Promise.resolve()); // adding, removing and reading my files take turns
  const readWithout = useRef(''); // what the files were last read without
  const readBy = useRef<number | null>(null); // the readers' number they were last read with, null when nothing was kept
  const onScreen = useRef<(() => void)[]>([]); // who waits for what was read to be on screen
  const [today, setToday] = useState(() => localDay(Date.now()));
  const [prefs, setPrefs] = useState<Prefs>({ look: 'phone', newestFirst: false, lock: false, name: '', ownWords: null, later: {}, opened: null, opens: 0, tapped: [], saved: null }); // oldest first, like Claudia's timeline
  const prefsNow = useRef(prefs);
  const { phone, from: fromPhone, shortcuts, start: startPhone, refresh: refreshPhone, forget: forgetPhone } = usePhone();

  const changePrefs = useCallback((change: Partial<Prefs>) => {
    const next = { ...prefsNow.current, ...change };
    prefsNow.current = next;
    setPrefs(next);
    if (change.look) setLook(change.look);
    void save('prefs', next);
  }, []);

  const putOff = useCallback(
    (what: string, until: string | null) => {
      const { [what]: _, ...later } = prefsNow.current.later;
      changePrefs({ later: until ? { ...later, [what]: until } : later });
    },
    [changePrefs],
  );
  const setOpened = useCallback((id: string | null) => changePrefs({ opened: id }), [changePrefs]);
  const takeOpened = useCallback(() => {
    const { opened } = prefsNow.current;
    if (opened) changePrefs({ opened: null });
    return opened;
  }, [changePrefs]);

  const keepSettings = useCallback(async (next: Settings) => {
    setSettings(next);
    await save('settings', next);
  }, []);

  /** Reads the photo library: all of it the first time (shown), then again only if something changed. */
  const read = useCallback(
    async (shown: boolean, now: Settings) => {
      if (reading.current) return;
      reading.current = true;
      const deleted = sinceDeleted();
      try {
        const list = await loadTowns();
        setTowns(list);
        const fingerprint = await libraryFingerprint();
        if (!shown && fingerprint === now.library) return; // nothing new since last time
        if (shown) {
          setMode('reading');
          setProgress({ done: 0, total: 0 });
        }
        const records = await readPhotos(list, (done, total) => shown && setProgress({ done, total }));
        if (deleted()) return;
        setPhotoList(records);
        await save('photos', records.map((p): Kept => [p.id, p.day, p.lat ?? null, p.lon ?? null, p.place ?? null]));
        if (deleted()) return;
        await keepSettings({ ...now, library: fingerprint });
        if (deleted()) return;
        setMode('ready');
        setProblem(null);
      } catch (error) {
        if (deleted()) return;
        setProblem(`My photos couldn't be read. ${error instanceof Error ? error.message : ''}`.trim());
        setMode((m) => (m === 'reading' ? 'ready' : m));
      } finally {
        reading.current = false;
        setProgress(null);
      }
    },
    [keepSettings],
  );

  const keepStops = useCallback(async (next: Reading) => {
    stopsNow.current = next;
    setStops(next);
    await saveReading(next);
  }, []);

  const keepDownloads = useCallback(async (list: Download[]) => {
    downloadsNow.current = list;
    setDownloads(list);
    await saveDownloads(list);
  }, []);

  /** `work` once everything asked for before it is done: two readings at once would each lose what the other wrote down. */
  const inTurn = useCallback(<T,>(work: () => Promise<T>): Promise<T> => {
    const mine = turn.current.then(work);
    turn.current = mine.catch(() => undefined);
    return mine;
  }, []);

  // what was read is on screen: every screen has been drawn with it, and has done what it leaves for a moment later
  useEffect(() => {
    filesNow.current = files;
    const waiting = onScreen.current.splice(0);
    if (waiting.length) setTimeout(() => waiting.forEach((done) => done()), 0);
  }, [files]);

  /** Reads the kept downloads again, all together, as a computer reads a folder of exports: every one but those the app
   * closed at before. core/reading.ts has the rules. Null when everything was deleted meanwhile. Only inside inTurn. */
  const readDownloads = useCallback(
    async (me: string[], deleted: () => boolean): Promise<FileLife | null> => {
      const t = await loadTowns();
      if (deleted()) return null;
      const unread = new Set(stopsNow.current.fresh);
      const words = wordsNow.current;
      let leaving = leaveText(words);
      const leave = withNumbers(leaveFrom(leaving), filesNow.current.numbers); // a chat I took out stays out under another name too
      const done = await readSafely(stopsNow.current, downloadsNow.current, {
        write: keepStops,
        async read(some, at, shut) {
          const life = await readFiles(downloadFiles(some, at, shut), me, t, undefined, saidAbout(wordsNow.current), leave);
          for (const d of some) for (const [why, n] of d.left) bump(life.skipped, why, n);
          return life;
        },
        show: (life) =>
          new Promise((resolve) => {
            onScreen.current.push(resolve);
            // what I wrote about someone who has another name now goes along, before anything shows them
            const out = stillOut(wordsNow.current, filesNow.current, life);
            if (out.length) leaving = leaveText(out.reduce((all, [key, value]) => withMine(all, key, value), words)); // it was read without them already
            const along = [...carryOver(wordsNow.current, filesNow.current, life), ...out, ...hiddenAlong(wordsNow.current, filesNow.current, life)];
            if (along.length) {
              const next = along.reduce((words, [key, value]) => withMine(words, key, value), wordsNow.current);
              wordsNow.current = next;
              setMyWords(next);
              void save('mine', next);
            }
            setFiles(life);
          }),
        keep: (life) => {
          readWithout.current = leaving;
          readBy.current = READERS;
          return save('files-life', { ...(lifeToJson(life) as object), readers: READERS, out: leaving });
        },
        gone: deleted,
      });
      if (!done) return null;
      const old = outdated(done.state, downloadsNow.current);
      if (old.length) {
        await keepDownloads(downloadsNow.current.filter((d) => !old.includes(d)));
        for (const d of old) forgetDownload(d);
      }
      // a copy I asked for that has come is no longer waited for
      const now = downloadsNow.current;
      const come = new Set(now.filter((d) => unread.has(d.id) && !done.state.fresh.includes(d.id)).map((d) => d.label));
      setChecklist((marks) => {
        const left = withoutArrived(marks, done.life, now, come, localDay(Date.now()));
        if (left !== marks) void save('checklist', left);
        return left;
      });
      return done.life;
    },
    [keepDownloads, keepStops],
  );

  // Start: what was kept from last time shows at once; the library is checked again quietly for new photos.
  useEffect(() => {
    (async () => {
      const [raw, kept, notes, homes, marks, list, cached, looks, words, wasReading] = await Promise.all([
        load<{ source?: string | null; photos?: boolean; me?: string[]; library?: string }>('settings', {}),
        load<Kept[]>('photos', []),
        load<Note[]>('notes', []),
        load<Home[]>('homes', []),
        load<Record<string, SourceState>>('checklist', {}),
        loadDownloads(),
        load<{ readers?: number; out?: string } | null>('files-life', null),
        load<Partial<Prefs>>('prefs', {}),
        load<Mine>('mine', {}),
        loadReading(),
        startPhone(),
      ]);
      const chosen: Prefs = {
        look: looks.look === 'dark' || looks.look === 'light' ? looks.look : 'phone',
        newestFirst: looks.newestFirst === true,
        lock: looks.lock === true,
        name: typeof looks.name === 'string' ? looks.name : '',
        ownWords: looks.ownWords && Array.isArray(looks.ownWords.lines) ? { of: String(looks.ownWords.of), lines: looks.ownWords.lines.map(String) } : null,
        later: looks.later && typeof looks.later === 'object' ? Object.fromEntries(Object.entries(looks.later).filter(([, until]) => typeof until === 'string')) : {},
        opened: typeof looks.opened === 'string' ? looks.opened : null,
        opens: typeof looks.opens === 'number' ? looks.opens + 1 : 0,
        tapped: Array.isArray(looks.tapped) ? looks.tapped.map(String) : [],
        saved: looks.saved && typeof looks.saved.on === 'string' ? { on: looks.saved.on, print: String(looks.saved.print) } : null,
      };
      prefsNow.current = chosen;
      setPrefs(chosen);
      setLook(chosen.look);
      void save('prefs', chosen);
      // the first version kept { source: 'photos' }
      const now: Settings =
        raw.source === 'photos'
          ? { source: 'mine', photos: true, me: [], library: raw.library }
          : {
              source: raw.source === 'mine' || raw.source === 'sample' ? raw.source : null,
              photos: !!raw.photos,
              me: raw.me ?? [],
              library: raw.library,
            };
      setSettings(now);
      setMyNotes(notes);
      // older versions kept some words of my chats beside my own: only their marks stay (core/markof.ts)
      wordsNow.current = words && typeof words === 'object' ? withoutCopies(words) : {};
      if (wordsNow.current !== words) void save('mine', wordsNow.current);
      setMyWords(wordsNow.current);
      setMyHomes(homes);
      setChecklist(marks);
      downloadsNow.current = list;
      readBy.current = cached ? (cached.readers ?? 0) : null;
      setDownloads(list);
      const t = await loadTowns();
      setTowns(t);
      // what was read last time shows at once, whatever happened since. If the app closed while it was reading a file,
      // that file is left alone from now on. Everything else is read again only after the app has opened: when a file
      // was never read to the end, or the readers have learned something new since.
      const state = atStart(wasReading, list);
      if (wasReading.at) await keepStops(state).catch(() => undefined); // a full phone still opens
      else {
        stopsNow.current = state;
        setStops(state);
      }
      clearLeftovers(list, wasReading.at?.id);
      // a file another app sent and I never answered for goes, unless this start is what it came with
      const opened = await Linking.getInitialURL().catch(() => 'unknown');
      if (!opened || !/^(file:|unknown)/.test(opened)) clearShared();
      if (cached) {
        filesNow.current = lifeFromJson(cached);
        setFiles(filesNow.current);
      }
      const allowed = await photoAccess().catch((): Access => 'not asked');
      setAccess(allowed);
      if (now.source === 'mine') {
        if (now.photos && (allowed === 'all' || allowed === 'limited')) {
          setPhotoList(kept.map(([id, day, lat, lon, place]) => ({ id, day, lat, lon, place })));
          setMode('ready');
          read(kept.length === 0, now);
        } else setMode('ready');
      } else if (now.source === 'sample') setMode('ready');
      else setMode('welcome');
      void refreshPhone();
      if (wasReading.at) {
        // no name here: this shows over the lock too, and a file's name can say who I talk to
        Alert.alert('Selfkeeper closed while it was reading a file', 'It opened without that file. Everything it read before is here.', [
          { text: 'OK', style: 'cancel' },
          { text: 'See which file', onPress: () => goTo('/more') },
        ]);
      }
      // the same when the app closed before it had read them without what I took out
      readWithout.current = cached?.out ?? '';
      const asRead = !cached ? null : readWithout.current === leaveText(wordsNow.current) ? (cached.readers ?? 0) : 0;
      if (readsAtStart(state, list, asRead, READERS)) {
        setImporting({ label: 'my files again', done: 0, total: 0 });
        const deleted = sinceDeleted();
        await breathe();
        await inTurn(() => readDownloads(now.me, deleted))
          .catch(() => undefined) // what was read before is on screen
          .finally(() => setImporting(null));
      }
    })().catch((error) => {
      setProblem(String(error));
      setMode('welcome');
    });
  }, [inTurn, keepStops, read, readDownloads, refreshPhone, startPhone]);

  // Coming back to the app (after taking photos, or changing access in Settings): check for new photos, and for what is
  // new in Health and my calendar.
  const leftAt = useRef(0);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async (state) => {
      if (state === 'background') leftAt.current = Date.now();
      if (state === 'active') {
        if (leftAt.current && Date.now() - leftAt.current >= AWAY) changePrefs({ opens: prefsNow.current.opens + 1 });
        leftAt.current = 0;
        setToday(localDay(Date.now()));
        void refreshPhone();
      }
      if (state !== 'active' || settings.source !== 'mine' || !settings.photos) return;
      const now = await photoAccess();
      setAccess(now);
      if (now === 'all' || now === 'limited') read(false, settings);
    });
    return () => subscription.remove();
  }, [read, refreshPhone, settings, changePrefs]);

  // open past midnight: "Tomorrow" on a page has to be the right day
  useEffect(() => {
    const look = setInterval(() => {
      if (AppState.currentState === 'active') setToday(localDay(Date.now()));
    }, 20_000);
    return () => clearInterval(look);
  }, []);

  const startWithPhotos = useCallback(async () => {
    setProblem(null);
    const now = await askForPhotos();
    setAccess(now);
    if (now !== 'all' && now !== 'limited') return;
    const next: Settings = { ...settings, source: 'mine', photos: true, library: undefined };
    await keepSettings(next);
    await read(true, next);
  }, [keepSettings, read, settings]);

  /** Your own life, from downloads: photos stay in if you allowed them before. */
  const startWithDownloads = useCallback(async () => {
    const next: Settings = { ...settings, source: 'mine' };
    await keepSettings(next);
    setMode('ready');
    const allowed = next.photos ? await photoAccess() : 'none';
    if (allowed === 'all' || allowed === 'limited') {
      const kept = await load<Kept[]>('photos', []);
      setPhotoList(kept.map(([id, day, lat, lon, place]) => ({ id, day, lat, lon, place })));
      read(kept.length === 0, next);
    }
  }, [keepSettings, read, settings]);

  const startWithSample = useCallback(async () => {
    setTowns(await loadTowns());
    setSampleNotes([]);
    setSampleHomes([]);
    await keepSettings({ ...settings, source: 'sample' });
    setMode('ready');
  }, [keepSettings, settings]);

  /** What I typed on another phone comes in beside what I typed here, which stays as it is. Says what came, in words. */
  const bringTyped = useCallback(
    (from: Typed): string => {
      const { typed, line } = withTyped({ ...typedNow.current, mine: wordsNow.current, name: prefsNow.current.name }, from);
      typedNow.current = typed;
      setMyWords((wordsNow.current = typed.mine));
      setMyNotes(typed.notes);
      setMyHomes(typed.homes);
      save('mine', typed.mine);
      save('notes', typed.notes);
      save('homes', typed.homes);
      if (typed.name && typed.name !== prefsNow.current.name) changePrefs({ name: typed.name });
      return line;
    },
    [changePrefs],
  );

  /** Takes in files: the text parts of each are kept on the phone, then everything is read again together. A newer
   * file from Selfkeeper on a computer replaces the older one, so nothing is counted twice. One file that can't be taken
   * in doesn't keep the others out, and the picker's copies go in every case. */
  const addThese = useCallback(
    (picked: File[]): Promise<Adding> => {
      const deleted = sinceDeleted();
      const nothing: Adding = { came: null, problems: [] };
      return inTurn(async () => {
        const problems: string[] = [];
        const why = (error: unknown) => (error instanceof Error ? ` ${error.message}` : '');
        const strange: Looked[] = [];
        const came: { file: File; d: Download }[] = [];
        // a file no reader knows: what is in it is shown, and nothing of it is kept before I say so
        const lookAt = async (file: File, d: Download, onlyIf = false): Promise<boolean> => {
          setImporting({ label: file.name, done: 0, total: 0 });
          try {
            await keepStops({ ...stopsNow.current, at: { id: d.id, label: file.name }, begun: [], lost: null });
            const { entries, close } = await insideOf(file, d);
            const looked = await lookInto(file.name, entries, localDay(Date.now()), monthComesFirst()).finally(close);
            if (looked.parts.length) strange.push(looked);
            else if (!onlyIf) problems.push(cantRead(looked));
            return looked.parts.length > 0;
          } catch (error) {
            if (!onlyIf) problems.push(`${file.name} couldn't be read.${why(error)}`);
            return false;
          }
        };
        // one table or list that a reader took for its own, and found nothing in: read alone, with nothing left out
        const swallowed = async (d: Download, life: FileLife): Promise<boolean> =>
          d.files.length === 1 && /\.(?:csv|json|txt)$/i.test(d.label) && !isLifeFile(d.label) && life.taken.has(d.label) && !life.gave.get(d.label)?.size && saysNothing(await readFiles(downloadFiles([d]), settings.me, await loadTowns()));
        let added = 0;
        let already = false;
        let replaced = false;
        let back: string | null = null;
        try {
          if (picked.some((file) => isLifeFile(file.name)) && readsBefore(stopsNow.current, downloadsNow.current, readBy.current, READERS)) {
            setImporting({ label: 'my files again', done: 0, total: 0 });
            await readDownloads(settings.me, deleted).catch(() => undefined); // what was read before is on screen, and the new file comes in all the same
          }
          const outBefore = new Set(outs(wordsNow.current).map(({ key }) => key));
          for (const file of picked) {
            if (deleted()) return nothing;
            const typed = await typedIn(file);
            if (typed) {
              back = bringTyped(typed);
              forgetPicked([file]);
              continue;
            }
            const id = newDownloadId();
            const list = downloadsNow.current;
            // the file it takes the place of; its room and its name are free for the new one
            const others = isLifeFile(file.name) ? list.filter((d) => !isLifeFile(d.label)) : list;
            setImporting({ label: file.name, done: 0, total: 0 });
            let d: Download;
            try {
              await keepStops({ ...stopsNow.current, at: { id, label: file.name }, begun: [], lost: null });
              d = await addDownload(id, file, others, (done, total) => setImporting({ label: file.name, done, total }));
            } catch (error) {
              problems.push(`${file.name} couldn't be read.${why(error)}`);
              forgetPicked([file]);
              continue;
            }
            if (file.size > LOOKED_AT_AGAIN) forgetPicked([file]); // a small copy stays until the file is known; then they all go
            if (deleted()) {
              forgetDownload(d);
              return nothing;
            }
            const same = sameAs(d, list);
            if (!d.files.length || same) forgetDownload(d);
            if (!d.files.length && !same && maybeUnknown(d.left)) {
              await lookAt(file, d);
              continue;
            }
            const unread = stopsNow.current.stopped.some((one) => one.id === same?.id);
            const said = aboutFile(file.name, d, same?.label ?? null, unread);
            if (said) problems.push(said);
            already ||= !!same && !unread;
            if (!d.files.length || same) continue;
            added += 1;
            came.push({ file, d });
            replaced ||= others.length < list.length;
            await keepStops({ ...stopsNow.current, fresh: [...stopsNow.current.fresh, id] });
            await keepDownloads([...list, d]);
          }
          if (!added) return { came: back ? { line: back, see: null, button: null } : null, problems, already, strange };
          if (back) problems.unshift(back);
          setImporting({ label: 'everything together', done: 0, total: 0 });
          const before = filesNow.current;
          const life = await readDownloads(settings.me, deleted);
          // somebody of whom I took one chat out is one person with it in the new file: then all of it is out, and that is said
          for (const { key, what, name } of life ? outs(wordsNow.current) : []) {
            if (what === 'chat' && !outBefore.has(key) && before.people.has(name)) problems.push(`${name.replace(/ \(group\)$/u, '')} is out now. The new file has the chat I took out together with the rest of what we wrote. It can come back in “Take out a chat or a service”, under What's kept, and privacy.`);
          }
          // the computer's own file is never a stranger, also when a newer one stands in its place or a newer Selfkeeper made it
          const unknown = came.filter(({ d }) => life && !life.taken.has(d.label) && !isLifeFile(d.label) && maybeUnknown(d.left));
          for (const one of came) if (life && !unknown.includes(one) && (await swallowed(one.d, life)) && (await lookAt(one.file, one.d, true))) unknown.push(one);
          if (unknown.length && !deleted()) {
            await keepDownloads(downloadsNow.current.filter((d) => !unknown.some((one) => one.d.id === d.id)));
            for (const { file, d } of unknown) {
              if (!strange.some((one) => one.file === file.name)) await lookAt(file, d);
              forgetDownload(d);
            }
            if (deleted()) return nothing;
            if (unknown.length === came.length) return { came: back ? { line: back, see: null, button: null } : null, problems: problems.filter((one) => one !== back), already, strange };
          }
          // names I joined are one person in what is new too, so someone marked as died is known under each of them
          const [had, has] = life ? [joinSame(before, joinsNow.current), joinSame(life, joinsNow.current)] : [null, null];
          return { came: life && whatCame(before, life, replaced), newer: had && has && whatIsNew(had, has, localDay(Date.now())), problems, strange, funny: had && has ? whatIsFunny(had, has) : [] };
        } catch (error) {
          return deleted() ? nothing : { came: null, problems: [...problems, `That couldn't be read.${why(error)}`] };
        } finally {
          if (!deleted() && stopsNow.current.at) await keepStops({ ...stopsNow.current, at: null, begun: [] }).catch(() => undefined);
          forgetPicked(picked);
          setImporting(null);
        }
      });
    },
    [bringTyped, inTurn, keepDownloads, keepStops, readDownloads, settings.me],
  );

  const addDownloads = useCallback(async () => {
    const picked = await pickDownloads();
    return picked.length ? addThese(picked) : null;
  }, [addThese]);

  const addFromComputer = useCallback(
    async (link: ComputerLink): Promise<Adding> => {
      setImporting({ label: 'my life from the computer', done: 0, total: 0 });
      let file: File;
      try {
        file = await fetchFromComputer(link.url, link.name);
      } catch {
        setImporting(null);
        forgetFetched();
        return { came: null, problems: ['This phone couldn’t reach the computer. Both need to be on the same Wi-Fi, with the code still on the computer’s screen. Then I try again.'] };
      }
      try {
        return await addThese([file]);
      } finally {
        forgetFetched();
      }
    },
    [addThese],
  );

  const addShared = useCallback((uri: string) => addThese([new File(uri)]), [addThese]);

  const addLines = useCallback(
    async (from: string, file: string, parts: readonly AnyPart[]): Promise<Adding> => {
      try {
        return await addThese([await linesFile(`${cleanName(from)}.json`, JSON.stringify(keptLines(from, file, parts)))]);
      } finally {
        forgetFetched();
      }
    },
    [addThese],
  );

  const removeDownload = useCallback(
    (id: string) => {
      const deleted = sinceDeleted();
      return inTurn(async () => {
        const gone = downloadsNow.current.find((d) => d.id === id);
        if (!gone || deleted()) return;
        const was = stopsNow.current;
        const unread = was.stopped.some((one) => one.id === id && !one.shown);
        changePrefs({ ownWords: null }); // sentences How I think found, maybe in this file; it finds them again
        await keepDownloads(downloadsNow.current.filter((d) => d.id !== id));
        forgetDownload(gone);
        await keepStops({ ...was, fresh: was.fresh.filter((one) => one !== id), stopped: was.stopped.filter((one) => one.id !== id) });
        if (unread) return; // nothing on screen came from it
        setImporting({ label: 'everything else again', done: 0, total: 0 });
        await readDownloads(settings.me, deleted).finally(() => setImporting(null));
      }).catch(() => undefined);
    },
    [changePrefs, inTurn, keepDownloads, keepStops, readDownloads, settings.me],
  );

  const tryAgain = useCallback(
    (id?: string) => {
      const deleted = sinceDeleted();
      return inTurn(async () => {
        const was = stopsNow.current;
        const stopped = was.stopped.find((one) => one.id === id);
        setImporting({ label: stopped?.label ?? 'my files again', done: 0, total: 0 });
        try {
          await keepStops(again(was, id));
          await breathe();
          await readDownloads(settings.me, deleted);
          return null;
        } catch (error) {
          return `That couldn't be read. ${error instanceof Error ? error.message : ''}`.trim();
        } finally {
          setImporting(null);
        }
      });
    },
    [inTurn, keepStops, readDownloads, settings.me],
  );
  const dropLost = useCallback(() => void keepStops({ ...stopsNow.current, lost: null }).catch(() => undefined), [keepStops]);

  const setMe = useCallback(
    async (names: string[]) => {
      const next = { ...settings, me: names.map((n) => n.trim()).filter(Boolean) };
      await keepSettings(next);
      const deleted = sinceDeleted();
      await inTurn(() => readDownloads(next.me, deleted));
    },
    [inTurn, keepSettings, readDownloads, settings],
  );

  const sample = settings.source === 'sample';
  const usesPhotos = sample || (settings.source === 'mine' && settings.photos);
  const photos = sample ? SAMPLE.photos : usesPhotos ? photoList : NO_PHOTOS;
  const keptNotes = sample ? sampleNotes : myNotes; // with the ones that stand instead of a file's note
  const words = sample ? sampleWords : myWords;
  // what I took out is gone at once (core/without.ts), and my files are read again without it (takeOut)
  const leaving = useMemo(() => leaveText(words), [words]);
  const fromFiles = useMemo(() => without(sample ? SAMPLE.files : withShortcuts(files, shortcuts), leaveFrom(leaving)), [sample, files, shortcuts, leaving]);
  const handText = useMemo(() => handNames(words).join('\n'), [words]); // whom I added by hand: a contact with that name is theirs too
  const allFiles = useMemo(() => (sample ? fromFiles : withPhone(fromFiles, fromPhone, handText.split('\n').filter(Boolean))), [sample, fromFiles, fromPhone, handText]);
  // photos, a file, what came from the phone itself, or anything I typed
  const ownLife = settings.photos || !!downloads.length || !!files.read.size || !!files.people.size || (!sample && !!(allFiles.read.size || allFiles.people.size)) || !!myNotes.length || !!myHomes.length || !!Object.keys(myWords).length;
  const startMyOwn = useCallback(async () => {
    if (ownLife) await startWithDownloads();
    else setMode('welcome');
  }, [ownLife, startWithDownloads]);
  // two names I said are one person are one person everywhere (core/same.ts); a string, so the life is rebuilt only
  // when a join changes
  const joinsText = useMemo(() => sameText(words), [words]);
  useEffect(() => {
    joinsNow.current = joinsText;
  }, [joinsText]);
  // a line of a file that I put right or took out is as I say everywhere (core/fixes.ts)
  const fixes = useMemo(() => fixesText(words), [words]);
  const fileLife = useMemo(() => joinSame(withFixes(withoutChanged(allFiles, keptNotes), fixes), joinsText), [allFiles, keptNotes, fixes, joinsText]);
  const notes = useMemo(() => shownNotes(keptNotes), [keptNotes]);
  // a plan one of the pages wrote is no part of my story once its day is over, until I say that it happened
  const livedNotes = useMemo(() => lived(notes, today), [notes, today]);
  const homes = sample ? sampleHomes : myHomes;
  useEffect(() => {
    typedNow.current = { mine: myWords, notes: myNotes, homes: myHomes };
  }, [myWords, myNotes, myHomes]);

  // the towns I said were never my home and the trips that were none, as one text, so that other words of mine don't build my life again
  const notSo = useMemo(() => JSON.stringify({ homes: saidUnder(words, mineKey.notSo('home', '')).map(([town]) => town), trips: saidUnder(words, mineKey.notSo('trip', '')).map(([day]) => day) }), [words]);
  const built = useMemo(
    () => (towns && settings.source ? buildLife(photos, livedNotes, homes, towns, fileLife, JSON.parse(notSo) as NotSo) : null),
    [towns, settings.source, photos, livedNotes, homes, fileLife, notSo],
  );
  // whoever I added by hand is there for every page and every rule about people; the same life again until somebody is added or taken out
  const lasting = useMemo(() => withoutIsIt(words), [words]); // a yes or a no in Ask changes nothing of my life (saidyes.ts)
  const life = useMemo(() => built && lifeWithByHand(built, hideJoined(lasting, joinsText)), [built, lasting, joinsText]);
  const shownMine = useMemo(() => {
    const shown = hideJoined(words, joinsText);
    const all = withEx(shown);
    return life ? withDied(withMaybeGone(all, life), life, fileLife) : all;
  }, [words, joinsText, life, fileLife]);
  const photoMap = useMemo(() => new Map(photos.map((p) => [p.id, p] as const)), [photos]);
  const ends = useMemo(() => (sample ? null : chatEnds(fileLife, downloads, today, checklist)), [sample, fileLife, downloads, today, checklist]);

  const saveNote = useCallback(
    (note: Note) => {
      const update = (list: Note[]) => [...list.filter((n) => n.id !== note.id), note];
      if (sample) setSampleNotes(update);
      else
        setMyNotes((list) => {
          const next = update(list);
          save('notes', next);
          return next;
        });
    },
    [sample],
  );
  const deleteNote = useCallback(
    (id: string) => {
      // a note that stands instead of a file's note stays, as deleted, so the file's note doesn't come back
      const without = (list: Note[]) => list.flatMap((n) => (n.id !== id ? [n] : n.instead ? [{ ...n, removed: true }] : []));
      if (sample) setSampleNotes(without);
      else
        setMyNotes((list) => {
          const next = without(list);
          save('notes', next);
          return next;
        });
    },
    [sample],
  );
  const saveHome = useCallback(
    (home: Home) => {
      const update = (list: Home[]) => [...list.filter((h) => h.id !== home.id), home];
      if (sample) setSampleHomes(update);
      else
        setMyHomes((list) => {
          const next = update(list);
          save('homes', next);
          return next;
        });
    },
    [sample],
  );
  const deleteHome = useCallback(
    (id: string) => {
      if (sample) setSampleHomes((list) => list.filter((h) => h.id !== id));
      else
        setMyHomes((list) => {
          const next = list.filter((h) => h.id !== id);
          save('homes', next);
          return next;
        });
    },
    [sample],
  );
  const setMine = useCallback(
    (key: string, words: string | null) => {
      if (sample) return setSampleWords((now) => withMine(now, key, words));
      wordsNow.current = withMine(wordsNow.current, key, words);
      setMyWords(wordsNow.current);
      save('mine', wordsNow.current);
    },
    [sample],
  );
  const takeOut = useCallback(
    (key: string, out: boolean) => {
      setMine(key, out ? localDay(Date.now()) : null);
      if (sample) return;
      if (out) changePrefs({ ownWords: null }); // sentences How I think found, maybe in what goes; it finds them again
      const deleted = sinceDeleted();
      void inTurn(async () => {
        if (deleted() || !downloadsNow.current.length || readWithout.current === leaveText(wordsNow.current)) return; // read without it already
        setImporting({ label: 'my files again', done: 0, total: 0 });
        await breathe();
        await readDownloads(settings.me, deleted).finally(() => setImporting(null));
      }).catch(() => undefined);
    },
    [changePrefs, inTurn, readDownloads, sample, setMine, settings.me],
  );
  const mark = useCallback((id: string, state: SourceState | null) => {
    setChecklist((now) => {
      const next = { ...now };
      if (state) next[id] = state;
      else delete next[id];
      save('checklist', next);
      return next;
    });
  }, []);

  const startAgain = useCallback(async () => {
    // what is shown is emptied first, so a save asked meanwhile can only hold the new, empty life; a photo read still
    // running is let go (it drops what it finds), so "Use my photos" works again at once
    reading.current = false;
    setMyNotes([]);
    setMyWords((wordsNow.current = {}));
    setSampleWords(sampleMine(localDay(Date.now())));
    setMyHomes([]);
    setChecklist({});
    setDownloads([]);
    stopsNow.current = NOT_READING;
    downloadsNow.current = [];
    setStops(NOT_READING);
    void tellPhone([]).catch(() => undefined); // nor does the phone remind me of anything from here
    await forgetEverything();
    clearLeftovers(null); // the picker's copies too, if any were left
    clearShared();
    forgetPhone();
    // how the app looks and its lock stay; my name and my own sentences are part of what is forgotten
    prefsNow.current = { ...prefsNow.current, name: '', ownWords: null, later: {}, opened: null, opens: 0, tapped: [], saved: null };
    setPrefs(prefsNow.current);
    await save('prefs', prefsNow.current);
    setSettings({ source: null, photos: false, me: [] });
    setPhotoList([]);
    setFiles(new FileLife());
    setDownloads([]);
    setMyNotes([]);
    setMyWords((wordsNow.current = {}));
    setSampleWords(sampleMine(localDay(Date.now())));
    setMyHomes([]);
    setChecklist({});
    setSampleNotes([]);
    setSampleHomes([]);
    setMode('welcome');
  }, [forgetPhone]);

  const readAgain = useCallback(() => read(true, settings), [read, settings]);

  const stopsShown = useMemo((): Stops => ({ files: stops.stopped, lost: stops.lost, waits: waits(stops, downloads) }), [stops, downloads]);

  // a service I took out is none I still have to add, so nothing asks for a copy of it
  const shownList = useMemo(
    () => ({ ...(sample ? SAMPLE_MARKS : {}), ...checklist, ...Object.fromEntries(outs(words).flatMap(({ what, id, on }) => (what === 'service' ? [[id, { status: 'skip', on, out: true } satisfies SourceState]] : []))) }),
    [sample, checklist, words],
  );

  const typed = useMemo((): Typed => ({ mine: words, notes: keptNotes, homes, name: prefs.name }), [words, keptNotes, homes, prefs.name]);

  const value: Value = {
    mode,
    source: settings.source,
    usesPhotos,
    access,
    progress,
    importing,
    life,
    files: fileLife,
    ends,
    towns,
    today,
    photos: photoMap,
    notes: livedNotes,
    everyNote: notes,
    homes,
    downloads,
    me: settings.me,
    checklist: shownList,
    mine: shownMine,
    setMine,
    takeOut,
    fromFiles,
    typed,
    saved: sample ? SAMPLE_SAVED : prefs.saved,
    problem,
    canReadPhotos,
    canAddFiles: Platform.OS !== 'web',
    look: prefs.look,
    newestFirst: prefs.newestFirst,
    locked: prefs.lock,
    myNameTyped: prefs.name,
    ownWords: prefs.ownWords && prefs.ownWords.of === (settings.source ?? '') ? prefs.ownWords.lines : [],
    later: prefs.later,
    putOff,
    setOpened,
    takeOpened,
    changePrefs,
    opens: prefs.opens,
    tapped: prefs.tapped,
    startWithPhotos,
    startWithDownloads,
    startWithSample,
    ownLife,
    startMyOwn,
    readAgain,
    addDownloads,
    addFromComputer,
    addShared,
    addLines,
    removeDownload,
    phone,
    stops: stopsShown,
    tryAgain,
    dropLost,
    setMe,
    saveNote,
    deleteNote,
    saveHome,
    deleteHome,
    mark,
    startAgain,
  };
  return <LifeContext.Provider value={value}>{children}</LifeContext.Provider>;
}
