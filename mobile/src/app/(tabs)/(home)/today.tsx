// Today: the page for this date. The date, what is next in my calendar and last night (when I turned those on), one
// memory of this day in another year told whole (a talk with both sides, my own words, or a photo with its place), one
// line about today that I can write, how many guesses about the month that is over came true, someone to write to and
// one question for me, a birthday or a plan in the next two weeks, and where my data ends or that a copy I asked for may be ready. Each part only when it has something. The
// list of years is behind "Another year". While my life has no memory to tell yet, the next step in building it stands
// there instead. A note I just saved shows at the top until I leave. On the dates of someone I marked gone, the page
// is quiet: only them under the date, and my line.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';

import { fileNotes } from '../../../core/about.ts';
import { monthOver, overWords } from '../../../core/ahead.ts';
import type { Note } from '../../../core/life.ts';
import { lastNight, nextPlans } from '../../../core/phone.ts';
import type { Mine } from '../../../core/mine.ts';
import { building } from '../../../core/progress.ts';
import { askLife, cardToday } from '../../../core/questions.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { anyoneGone, marksOf, memories, memoryWords, quietDays, weekInOtherYears, yearLines, type MemoryCard } from '../../../core/thisday.ts';
import { holdings } from '../../../core/newer.ts';
import { yearEnd } from '../../../core/yearend.ts';
import { putOffUntil, readyLine, round, todayCard, waitingFor, type Round } from '../../../core/renew.ts';
import { myMessages } from '../../../core/said.ts';
import { hardMonth } from '../../../core/surprise.ts';
import { backInTouch, copiesEnd, dataEndLine, dateLabel, greeting, newNote, upcoming, yearlyDates, type Coming } from '../../../core/today.ts';
import { goTo } from '../../../ui/go';
import { Card, Label, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { nextMonthDay, useNextMonth } from '../../../ui/me/useNextMonth';
import { useBegun } from '../../../ui/questions/typing';
import { Loading } from '../../../ui/start';
import { BuildingCard, SampleCard } from '../../../ui/today/Building';
import { ComingUp } from '../../../ui/today/ComingUp';
import { DayLine } from '../../../ui/today/DayLine';
import { Memory } from '../../../ui/today/Memory';
import { Next } from '../../../ui/today/Next';
import { AddNewer, AddPhotos, CopyReady, DataEnds, Importing, LimitedPhotos, NothingYet, Saved } from '../../../ui/today/Notices';
import { Quiet } from '../../../ui/today/Quiet';
import { Rows } from '../../../ui/today/Rows';
import { ThisDay } from '../../../ui/today/ThisDay';
import { Week } from '../../../ui/today/Week';
import { YearEnd } from '../../../ui/today/YearEnd';
import { clock } from '../../../ui/usePhone';

export default function Today() {
  const { life, files, ends: chats, downloads, notes, mine, today, source, access, usesPhotos, photos, checklist, importing, canReadPhotos, startWithPhotos, readAgain, later: put, putOff, phone, opens } =
    useLife();
  const sample = source === 'sample';
  useNextMonth();
  // the time, for the greeting and what is next, looked at again whenever I come back to the app or to this tab
  const [time, setTime] = useState(() => Date.now());
  const hour = new Date(time).getHours();
  const look = useCallback(() => setTime(Date.now()), []);
  useFocusEffect(look);
  useEffect(() => {
    const back = AppState.addEventListener('change', (state) => (state === 'active' ? look() : undefined));
    return () => back.remove();
  }, [look]);

  // a note saved while I was away from this tab (on the Note screen): shown at the top until I leave Today again
  const known = useRef<Set<string> | null>(null);
  const [saved, setSaved] = useState<Note | null>(null);
  useEffect(() => {
    if (known.current) {
      const fresh = newNote(known.current, notes);
      if (fresh) setSaved(fresh);
    }
    known.current = new Set(notes.map((note) => note.id));
  }, [notes]);
  useFocusEffect(useCallback(() => () => setSaved(null), []));

  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  // Who is gone or quiet and which years and months I handle with care, as one string, and the same with my lines about
  // other days: typing my line about today never sets off the slow parts again.
  const marksKey = marksOf(mine);
  const marks = useMemo(() => JSON.parse(marksKey) as Mine, [marksKey]);
  const wordsKey = memoryWords(mine, today);
  const words = useMemo(() => JSON.parse(wordsKey) as Mine, [wordsKey]);
  // The parts that read every line (birthdays, where my data ends) are worked out a moment after Today shows, once for
  // the day, and kept; so is the memory, again when a mark changes.
  const [later, setLater] = useState<{ for: string; dates: Coming[]; end: string | null; copies: Round | null } | null>(null);
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => {
      const end = copiesEnd(life, today, files.held);
      // which newer copies are worth asking for, only when what I added has ended a while ago or I asked for one; never
      // in the made-up life
      const asked = Object.values(checklist).some(({ status }) => status === 'asked');
      const copies = sample || !(asked || dataEndLine(end, today)) ? null : round(holdings(files, downloads, today, checklist), put, today, marks);
      setLater({ for: today, dates: yearlyDates(life, today, myMessages(files), files.me), end, copies });
    }, 50);
    return () => clearTimeout(wait);
  }, [life, today, files, downloads, sample, checklist, put, marks]);
  const ready = later?.for === today ? later : null;
  const [told, setTold] = useState<{ for: string; cards: MemoryCard[] } | null>(null);
  const toldFor = `${today}\n${wordsKey}`;
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => setTold({ for: toldFor, cards: memories(life, today, placeOf, files.replies, words).cards }), 0);
    return () => clearTimeout(wait);
  }, [life, today, placeOf, files, words, toldFor]);
  const cards = told?.for === toldFor ? told.cards : null;
  const ending = useMemo(() => (life ? yearEnd(life, marks, today, (id) => photos.get(id)) : null), [life, marks, today, photos]);

  // the list of years, once I asked for it, until another day
  const [listFor, setListFor] = useState('');
  const list = listFor === today;
  const years = useMemo(() => (life && list ? yearLines(life, today, placeOf, files.replies, words) : []), [life, list, today, placeOf, files, words]);
  const week = useMemo(() => (life && list ? weekInOtherYears(life, today, placeOf, files.replies, words) : []), [life, list, today, placeOf, files, words]);

  const soon = useMemo(() => (life && ready ? upcoming(life, today, 2, myMessages(files), files.me, ready.dates, marks) : []), [life, today, files, ready, marks]);
  const lost = useMemo(() => (life && ready ? backInTouch(life, today, marks, chats, opens) : null), [life, today, ready, marks, chats, opens]);
  // how the guesses I kept about last month went, once this month has begun, until I've looked (the page puts it off)
  const guessed = useMemo(() => JSON.stringify(Object.fromEntries(Object.entries(mine).filter(([key]) => key.startsWith('ahead:')))), [mine]);
  const over = useMemo(() => {
    const went = life && ready && !sample && !((put.ahead ?? '') > today) ? monthOver({ ...marks, ...(JSON.parse(guessed) as Mine) }, life, files, today, chats) : null;
    return life && went && !hardMonth(life, files, marks, went.month) ? went : null; // a hard month isn't brought up here
  }, [life, files, chats, today, ready, sample, put, marks, guessed]);
  const quiet = useMemo(() => (life && ready ? quietDays(life, today, marks, files.replies, ready.dates, chats) : []), [life, today, marks, files, ready, chats]);
  const asks = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  const begun = useBegun();
  const card = useMemo(() => cardToday(asks, mine, today, opens, begun), [asks, mine, today, opens, begun]);
  // with someone marked gone, the page waits for the birthdays, so a quiet day never shows the ordinary page first
  const waiting = !ready && anyoneGone(marks);
  const next = useMemo(() => (sample ? { plans: [], more: 0 } : nextPlans(phone.next, time, marks, clock)), [sample, phone, time, marks]);
  const night = useMemo(() => (sample || !phone.on.health || !phone.night ? null : lastNight(phone.health.sleep, today)), [sample, phone, today]);
  const now = useMemo(() => (life ? building(life.read, usesPhotos, checklist) : null), [life, usesPhotos, checklist]);
  if (!life || !now) return <Loading />;

  const top = (
    <View style={{ gap: 2 }}>
      <Label>{greeting(hour, sample ? SAMPLE_PERSON.split(' ')[0] : undefined)}</Label>
      <View accessible accessibilityRole="header">
        <T kind="title">{dateLabel(today)}</T>
      </View>
    </View>
  );
  if (quiet.length) {
    // a quiet day: the date, them, and my line; nothing to ask, nothing coming up, nobody to get in touch with
    return (
      <Screen tab>
        {top}
        {quiet.map((day) => (
          <Quiet key={day.name} day={day} />
        ))}
        <DayLine today={today} />
      </Screen>
    );
  }
  const empty = life.years.length === 0;
  const photosNext = now.next?.why === 'photos';
  // a copy I asked for that may be here: one quiet line, unless the card about the next step says it already
  const isIn = ({ id }: { id: string }) => now.parts.some((part) => part.id === id && part.state === 'in');
  const toldAbove = cards?.length === 0 && now.next?.why === 'waiting';
  const copy = ready?.copies && !importing && !toldAbove ? readyLine(waitingFor(checklist, isIn, ready.copies), put, today) : null;
  // where what I added ends: a small line after three months, a card after six, and nothing for three after "Not now".
  // The line about a copy takes their place; one that is long overdue leaves the card where it is.
  const old = ready?.copies && (!copy || copy.late) ? todayCard(files, ready.copies, ready.end, put, today, usesPhotos && (access === 'all' || !canReadPhotos)) : null;
  const ends = ready && !sample && !old && !copy && !(put.today > today) ? dataEndLine(ready.end, today) : null;
  // someone with a birthday or a plan coming is not also "someone to write to"
  const person = lost && !soon.some((item) => item.person === lost.name) ? lost : null;
  return (
    <Screen tab>
      {top}
      {saved ? <Saved note={saved} today={today} /> : null}
      {importing ? <Importing {...importing} /> : null}
      {waiting ? null : <Next plans={next.plans} more={next.more} night={night} />}

      {ending && !waiting ? <YearEnd end={ending} sample={sample} placeOf={placeOf} /> : null}
      {waiting || empty ? null : cards === null ? (
        <Card style={{ minHeight: 220 }}>{null}</Card> // its place, for the moment it takes to choose it
      ) : cards.length ? (
        <Memory key={toldFor} cards={cards} sample={sample} placeOf={placeOf} onAll={list ? null : () => setListFor(today)} />
      ) : null}
      {list && !waiting ? (
        <>
          <ThisDay lines={years} sample={sample} placeOf={placeOf} />
          <Week years={week} />
        </>
      ) : null}

      <DayLine today={today} />

      {waiting ? null : (
        <>
          <Rows
            over={over && { title: overWords(over), detail: `My ${over.month.slice(0, 4)}, as my digital self saw it coming`, onPress: () => { putOff('ahead', nextMonthDay(today)); goTo({ pathname: '/ahead', params: { month: over.month } }); } }}
            person={person}
            question={card && 'ask' in card ? card.ask.words : null}
          />
          <ComingUp items={soon} />
        </>
      )}

      {/* nothing to tell yet: what would give Today something to tell */}
      {empty ? <NothingYet /> : null}
      {!sample && cards?.length === 0 ? (
        <>
          {!usesPhotos && canReadPhotos && !photosNext ? <AddPhotos onAdd={startWithPhotos} /> : null}
          <BuildingCard now={now} onPhotos={canReadPhotos ? startWithPhotos : null} />
        </>
      ) : null}
      {!sample && usesPhotos && access === 'limited' ? <LimitedPhotos onPicked={readAgain} /> : null}
      {old ? <AddNewer {...old} onNotNow={() => putOff('today', putOffUntil(today))} /> : null}
      {copy && !old ? <CopyReady line={copy.line} /> : null}
      {ends ? <DataEnds line={ends} /> : null}
      {sample ? <SampleCard onStart={canReadPhotos ? startWithPhotos : null} /> : null}
    </Screen>
  );
}
