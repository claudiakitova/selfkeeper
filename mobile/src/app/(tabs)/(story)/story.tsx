// My story: my years, one line each, the newest first, under the places I lived. Trips and places are other views of the
// same story, behind "Where I've been": /story?view=trips and /story?view=places.

import { router, useLocalSearchParams } from 'expo-router';
import { Linking, View } from 'react-native';

import { careOf } from '../../../core/chapters.ts';
import { thousands } from '../../../core/dates.ts';
import { undatedLine } from '../../../core/undated.ts';
import { choosePhotos } from '../../../data/photos';
import { LookingBack, NameAStory } from '../../../ui/ahead/story';
import { goTo } from '../../../ui/go';
import { Button, Card, Screen, Segmented, T, Title } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Loading } from '../../../ui/start';
import { useStory } from '../../../ui/story/book';
import { BornRow } from '../../../ui/story/own';
import { Head, RowCard } from '../../../ui/story/rows';
import { YearNumbers } from '../../../ui/story/numbers';
import { DateUnknownRow, PlacesView, TripsView } from '../../../ui/story/views';

type View3 = 'years' | 'trips' | 'places';
const VIEWS: View3[] = ['years', 'trips', 'places'];

export default function MyStory() {
  const { files, mine, source, access, usesPhotos, canReadPhotos, startWithPhotos, readAgain, importing, checklist, mark, today } = useLife();
  const noPhotos = checklist.photos?.status === 'skip'; // also: the few I picked are enough
  const enough = () => mark('photos', { status: 'skip', on: today });
  const story = useStory();
  const life = story?.life;
  const params = useLocalSearchParams<{ view?: string }>();
  const view: View3 = VIEWS.includes(params.view as View3) ? (params.view as View3) : 'years';
  if (!life) return <Loading />;
  const sample = source === 'sample';
  const empty = life.years.length === 0;
  const undated = undatedLine(files, mine);
  return (
    <Screen tab>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        {/* on a phone a title takes only the width it is given, and next to a button that would be none */}
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 150 }}>
          <Head>
            <Title title={view === 'years' || empty ? 'My story' : "Where I've been"} />
          </Head>
        </View>
        {!empty && view === 'years' ? <Button title="Where I've been" kind="quiet" onPress={() => router.setParams({ view: 'trips' })} /> : null}
      </View>
      {!empty && view !== 'years' ? (
        <Segmented
          value={view}
          onChange={(next) => router.setParams({ view: next === 'years' ? undefined : next })}
          options={[
            { title: 'Years', value: 'years' },
            { title: 'Trips', value: 'trips' },
            { title: 'Places', value: 'places' },
          ]}
        />
      ) : null}

      {!sample && usesPhotos && access === 'limited' && !noPhotos ? (
        <Card tint="note">
          <T kind="small">
            Selfkeeper sees only the photos I picked. To see my whole story, allow all photos in Settings, under Selfkeeper →
            Photos.
          </T>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button title="Open Settings" kind="plain" onPress={() => Linking.openSettings()} />
            <Button title="Pick photos" kind="plain" onPress={() => choosePhotos().then(readAgain)} />
            <Button title="That’s how I want it" kind="quiet" onPress={enough} />
          </View>
        </Card>
      ) : null}
      {importing ? (
        <Card tint="note">
          <T kind="small">
            Reading {importing.label}
            {importing.total ? ` · ${thousands(importing.done)} of ${thousands(importing.total)} files` : '…'}
          </T>
        </Card>
      ) : null}

      {empty && story?.born && !careOf(mine, story.born.year || '0000') ? (
        <RowCard>
          <BornRow born={story.born} next="" />
        </RowCard>
      ) : null}
      {empty ? (
        <Card style={{ gap: 12 }}>
          <T kind="heading">Nothing with a date yet</T>
          <T soft>
            My story starts with the first thing that has a date: a photo, a chat, a post, or a note I write myself. Then it
            fills in year by year.
          </T>
          {!usesPhotos && canReadPhotos ? <Button title="Use my photos" icon="camera" onPress={startWithPhotos} /> : null}
          <Button title="Add to my digital self" icon="download" kind={!usesPhotos && canReadPhotos ? 'plain' : 'primary'} onPress={() => goTo('/more')} />
          <Button title="Write a note" icon="note" kind="plain" onPress={() => goTo('/note')} />
        </Card>
      ) : view === 'trips' ? (
        <TripsView life={life} />
      ) : view === 'places' ? (
        <PlacesView life={life} />
      ) : (
        <>
          <LookingBack />
          <YearNumbers life={life} />
          <NameAStory />
        </>
      )}

      {empty && undated ? (
        <RowCard>
          <DateUnknownRow first line={undated} />
        </RowCard>
      ) : null}

      {!empty && view === 'years' && !sample && !usesPhotos && canReadPhotos && !noPhotos ? (
        <Card>
          <T kind="subheading">Add my photos</T>
          <T kind="small" soft>
            Photos give each year its picture, and show where I lived and my trips. Selfkeeper reads only their day and place.
          </T>
          <Button title="Use my photos" icon="camera" kind="plain" onPress={startWithPhotos} />
          <Button title="Not my photos" kind="quiet" onPress={enough} />
        </Card>
      ) : null}
    </Screen>
  );
}
