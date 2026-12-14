// Today: why I open Selfkeeper today. Asking my digital self is the main thing, with one question and its answer from
// my own numbers and two questions about this time of year, all changing every day; then memories from around this day
// in other years (another first memory every day), what's coming up (the next birthday always), someone to get back in
// touch with, the one next step in building my digital self, and a quiet line when my data stops long before today.
// Each part only when it has something. A note I just saved shows at the top until I leave.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, View } from 'react-native';

import { summary } from '../../../core/ask.ts';
import type { Note } from '../../../core/life.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { yearLines } from '../../../core/thisday.ts';
import { askExample, backInTouch, dailyQuestions, dataNotice, dateLabel, greeting, newNote, upcoming } from '../../../core/today.ts';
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
  const soon = useMemo(() => (life ? upcoming(life, today, 3, files.replies, files.me) : []), [life, today, files]);
  const lost = useMemo(() => (life ? backInTouch(life, today) : null), [life, today]);
  const ends = useMemo(() => (life ? dataNotice(life, today) : null), [life, today]);
  const now = useMemo(() => (life ? building(life.read, usesPhotos, checklist) : null), [life, usesPhotos, checklist]);
  if (!life || !now) return <Loading />;

  const name = sample ? SAMPLE_PERSON.split(' ')[0] : undefined;
  const photosNext = now.next?.why === 'photos';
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
        <View accessible accessibilityRole="header">
          <T kind="title">{dateLabel(today)}</T>
        </View>
      </View>

      {saved ? <Saved note={saved} today={today} /> : null}

      <DayLine today={today} />

      {questions.length || example ? <Label>Worth asking today</Label> : null}
      <AskField field={false} questions={questions} example={example} />

      {!sample && usesPhotos && access === 'limited' ? <LimitedPhotos onPicked={readAgain} /> : null}
      {importing ? <Importing {...importing} /> : null}
      {!sample && !usesPhotos && canReadPhotos && !photosNext ? <AddPhotos onAdd={startWithPhotos} /> : null}
      {life.years.length === 0 ? <NothingYet /> : null}

      <ThisDay lines={years.lines} years={years.years} sample={sample} placeOf={placeOf} />
      <ComingUp items={soon} />
      {lost ? <BackInTouch person={lost} /> : null}

      {sample ? null : <BuildingCard now={now} onPhotos={canReadPhotos ? startWithPhotos : null} />}
      {ends ? <DataEnds line={ends} /> : null}
      {sample ? <SampleCard onStart={canReadPhotos ? startWithPhotos : null} /> : null}
    </Screen>
  );
}
