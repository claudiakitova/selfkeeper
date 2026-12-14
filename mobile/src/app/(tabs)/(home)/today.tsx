// Today: the page for this date. Under the date, one line about today that I can write, then this day in every year
// my life covers, one line a year, newest first; then what's coming up (the next birthday of someone living always),
// someone to get back in touch with, the one next step in building my digital self, and a quiet line when my data stops
// long before today. Each part only when it has something. A note I just saved shows at the top until I leave.
// On the dates of someone I marked gone, the page is quiet: only them under the date, and my line.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';

import { summary } from '../../../core/ask.ts';
import type { Note } from '../../../core/life.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { anyoneGone, marksOf, quietDays, yearLines } from '../../../core/thisday.ts';
import type { Mine } from '../../../core/mine.ts';
import { askExample, backInTouch, dailyQuestions, dataEnd, dataNotice, dateLabel, greeting, newNote, upcoming, yearlyDates, type Coming } from '../../../core/today.ts';
import { Label, Pill, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { sharedRecords } from '../../../ui/records';
import { Loading } from '../../../ui/start';
import { AskField } from '../../../ui/today/AskField';
import { BackInTouch } from '../../../ui/today/BackInTouch';
import { BuildingCard, SampleCard } from '../../../ui/today/Building';
import { ComingUp } from '../../../ui/today/ComingUp';
import { AddPhotos, DataEnds, Importing, LimitedPhotos, NothingYet, Saved } from '../../../ui/today/Notices';
import { DayLine } from '../../../ui/today/DayLine';
import { Quiet } from '../../../ui/today/Quiet';
import { ThisDay } from '../../../ui/today/ThisDay';

export default function Today() {
  const { life, files, notes, mine, today, source, access, usesPhotos, photos, checklist, importing, canReadPhotos, startWithPhotos, readAgain } =
    useLife();
  const sample = source === 'sample';
  // the hour for the greeting, looked at again whenever I come back to the app or to this tab
  const [hour, setHour] = useState(() => new Date().getHours());
  const look = useCallback(() => setHour(new Date().getHours()), []);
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

  const found = useMemo(() => (life ? sharedRecords(files, life, notes) : []), [life, files, notes]);
  const questions = useMemo(() => (life ? dailyQuestions(life, found, today) : []), [life, found, today]);
  // The example's answer needs Ask's word index, which on a life of real size takes a phone over a second to build the
  // first time. So Today shows first, and the example comes a moment after; Ask then finds the index ready.
  const [example, setExample] = useState<ReturnType<typeof askExample>>(null);
  useEffect(() => {
    if (!life) return undefined;
    let on = true;
    const wait = setTimeout(() => {
      const next = askExample(life, today, (question) => summary(found, question, today)?.text ?? null, questions);
      if (on) setExample(next);
    }, 400);
    return () => {
      on = false;
      clearTimeout(wait);
    };
  }, [life, found, today, questions]);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  // this day in other years: from the index of moments built once for the life (Me has usually built it already)
  const years = useMemo(() => (life ? yearLines(life, today, placeOf, files.replies, mine) : { lines: [], years: 0 }), [life, today, placeOf, files, mine]);
  // Who is gone or quiet, as one string: typing my line about today never sets off the slow parts again.
  const marksKey = marksOf(mine);
  const marks = useMemo(() => JSON.parse(marksKey) as Mine, [marksKey]);
  // The parts that read every line (birthdays, what's coming up, where my data ends) are worked out a moment after
  // Today shows, once for the day, and kept.
  const [later, setLater] = useState<{ for: string; dates: Coming[]; end: string | null; ends: string | null } | null>(null);
  useEffect(() => {
    if (!life) return undefined;
    let on = true;
    const wait = setTimeout(() => {
      const dates = yearlyDates(life, today, files.replies, files.me);
      const next = { for: today, dates, end: dataEnd(life, today), ends: dataNotice(life, today) };
      if (on) setLater(next);
    }, 50);
    return () => {
      on = false;
      clearTimeout(wait);
    };
  }, [life, today, files]);
  const ready = later?.for === today ? later : null;
  const soon = useMemo(() => (life && ready ? upcoming(life, today, 3, files.replies, files.me, ready.dates, marks) : []), [life, today, files, ready, marks]);
  const lost = useMemo(() => (life && ready ? backInTouch(life, today, marks, ready.end) : null), [life, today, ready, marks]);
  const ends = ready?.ends ?? null;
  const quiet = useMemo(() => (life && ready ? quietDays(life, today, marks, files.replies, ready.dates, ready.end) : []), [life, today, marks, files, ready]);
  // with someone marked gone, the years wait for the birthdays, so a quiet day never shows the ordinary page first
  const waiting = !ready && anyoneGone(marks);
  const now = useMemo(() => (life ? building(life.read, usesPhotos, checklist) : null), [life, usesPhotos, checklist]);
  if (!life || !now) return <Loading />;

  const name = sample ? SAMPLE_PERSON.split(' ')[0] : undefined;
  const photosNext = now.next?.why === 'photos';
  const heading = (
    <View accessible accessibilityRole="header">
      <T kind="title">{dateLabel(today)}</T>
    </View>
  );
  if (quiet.length) {
    // a quiet day: the date, them, and my line; nothing to ask, nothing coming up, nobody to get in touch with
    return (
      <Screen tab>
        <View style={{ gap: 2 }}>
          <Label>{greeting(hour, name)}</Label>
          {heading}
        </View>
        {quiet.map((day) => (
          <Quiet key={day.name} day={day} />
        ))}
        <DayLine today={today} />
      </Screen>
    );
  }
  return (
    <Screen tab>
      <View style={{ gap: 2 }}>
        {/* the Note button sits beside the greeting, or under it when the words are large */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 6 }}>
          <View style={{ flexShrink: 1 }}>
            <Label>{greeting(hour, name)}</Label>
          </View>
          <Pill title="Note" icon="plus" label="Add a note: a moment, or a plan" onPress={() => router.push('/note')} />
        </View>
        {heading}
      </View>

      {saved ? <Saved note={saved} today={today} /> : null}

      <DayLine today={today} />

      {questions.length || example ? <Label>Worth asking today</Label> : null}
      <AskField field={false} questions={questions} example={example} />

      {!sample && usesPhotos && access === 'limited' ? <LimitedPhotos onPicked={readAgain} /> : null}
      {importing ? <Importing {...importing} /> : null}
      {!sample && !usesPhotos && canReadPhotos && !photosNext ? <AddPhotos onAdd={startWithPhotos} /> : null}
      {life.years.length === 0 ? <NothingYet /> : null}

      {waiting ? null : (
        <>
          <ThisDay lines={years.lines} years={years.years} sample={sample} placeOf={placeOf} />
          <ComingUp items={soon} />
          {lost ? <BackInTouch person={lost} /> : null}
        </>
      )}

      {sample ? null : <BuildingCard now={now} onPhotos={canReadPhotos ? startWithPhotos : null} />}
      {ends ? <DataEnds line={ends} /> : null}
      {sample ? <SampleCard onStart={canReadPhotos ? startWithPhotos : null} /> : null}
    </Screen>
  );
}
