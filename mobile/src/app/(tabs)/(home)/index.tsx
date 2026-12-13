// Today: why I open Selfkeeper today. Asking my digital self is the main thing, with two questions that change every
// day; then memories from this day in other years, what's coming up, someone to get back in touch with, the one next
// step in building my digital self, and a quiet line when my data stops long before today. Each part only when it has
// something.

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, View } from 'react-native';

import { records } from '../../../core/ask.ts';
import { building } from '../../../core/progress.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { backInTouch, dailyQuestions, dataEnd, dataEndLine, dateLabel, greeting, memories, memoryPages, upcoming } from '../../../core/today.ts';
import { Label, Pill, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Loading } from '../../../ui/start';
import { AskField } from '../../../ui/today/AskField';
import { BackInTouch } from '../../../ui/today/BackInTouch';
import { BuildingCard, SampleCard } from '../../../ui/today/Building';
import { ComingUp } from '../../../ui/today/ComingUp';
import { AddPhotos, DataEnds, Importing, LimitedPhotos, NothingYet } from '../../../ui/today/Notices';
import { OnThisDay } from '../../../ui/today/OnThisDay';

export default function Today() {
  const { life, files, notes, today, source, access, usesPhotos, photos, checklist, importing, canReadPhotos, startWithPhotos, readAgain } =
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
  const found = useMemo(() => (life ? records(files, life, notes) : []), [life, files, notes]);
  const questions = useMemo(() => (life ? dailyQuestions(life, found, today) : []), [life, found, today]);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  const memory = useMemo(() => (life ? memories(life, today, placeOf) : { days: [], shift: 0 }), [life, today, placeOf]);
  const cards = useMemo(() => memoryPages(memory.days, placeOf), [memory, placeOf]);
  const soon = useMemo(() => (life ? upcoming(life, today) : []), [life, today]);
  const lost = useMemo(() => (life ? backInTouch(life, today) : null), [life, today]);
  const ends = useMemo(() => (life ? dataEndLine(dataEnd(life, today), today) : null), [life, today]);
  const now = useMemo(() => (life ? building(life.read, usesPhotos, checklist) : null), [life, usesPhotos, checklist]);
  if (!life || !now) return <Loading />;

  const name = sample ? SAMPLE_PERSON.split(' ')[0] : undefined;
  const photosNext = now.next?.why === 'photos';
  return (
    <Screen tab>
      <View style={{ gap: 2 }}>
        {/* the Note button sits beside the date, so the greeting keeps one line */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Label>{dateLabel(today)}</Label>
          </View>
          <Pill title="Note" icon="plus" label="Add a note: a moment, or a plan" onPress={() => router.push('/note')} />
        </View>
        <T kind="title" lines={2}>
          {greeting(hour, name)}
        </T>
      </View>

      <AskField questions={questions} />

      {!sample && usesPhotos && access === 'limited' ? <LimitedPhotos onPicked={readAgain} /> : null}
      {importing ? <Importing {...importing} /> : null}
      {!sample && !usesPhotos && canReadPhotos && !photosNext ? <AddPhotos onAdd={startWithPhotos} /> : null}
      {life.years.length === 0 ? <NothingYet /> : null}

      {cards.length ? <OnThisDay cards={cards} near={memory.days.some((day) => day.shift !== 0)} sample={sample} placeOf={placeOf} /> : null}
      <ComingUp items={soon} />
      {lost ? <BackInTouch person={lost} /> : null}

      {sample ? null : <BuildingCard now={now} onPhotos={canReadPhotos ? startWithPhotos : null} />}
      {ends ? <DataEnds line={ends} /> : null}
      {sample ? <SampleCard onStart={canReadPhotos ? startWithPhotos : null} /> : null}
    </Screen>
  );
}
