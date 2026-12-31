// Before the tabs: the first screen, reading the photos, and the moment while the phone's copy loads.

import type { Href } from 'expo-router';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import { thousands } from '../core/dates.ts';
import { android } from './device';
import { FIRST, Pager, Prints } from './intro';
import { Button, Gap, Group, Row, Screen, T } from './kit';
import { useLife } from './LifeContext';
import { useColors } from './theme';
import { WHAT } from './usePhone';

export function Loading() {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={c.soft} />
    </View>
  );
}

/** The first screen: four short pages (intro.tsx), then where to start. They say "you", and the buttons already "my": what comes
 * after them is written as "I", and the second page says so.
 * Someone who was already asked for their photos, hit a problem, or comes from the made-up life opens on Where to start.
 * `onStart` hears which page opens once the tabs are there. */
export function Welcome({ onStart }: { onStart: (page: Href) => void }) {
  const { access, problem, canReadPhotos, source } = useLife();
  const pages = [...FIRST, { name: 'Where to start', body: <WhereToStart onStart={onStart} /> }];
  const asked = canReadPhotos && access === 'none';
  return <Pager pages={pages} skip start={problem || asked || source === 'sample' ? pages.length - 1 : 0} />;
}

/** The ways in, each a row that says what comes of it. Photos are the quickest and stand first, but nobody has to begin with them.
 * The last one needs nothing of mine: I say whether I expect to move and see how it went for others (move.tsx). */
function WhereToStart({ onStart }: { onStart: (page: Href) => void }) {
  const { startWithPhotos, startWithDownloads, startWithSample, access, problem, canReadPhotos, canAddFiles, phone } = useLife();
  const c = useColors();
  const denied = canReadPhotos && access === 'none';
  const here: string[] = [...WHAT.filter((what) => phone.can[what]), ...(phone.offersShortcut ? ['messages', 'notes'] : [])];
  const begin = (page: Href) => {
    onStart(page);
    void startWithDownloads();
  };
  return (
    <>
      <View style={{ gap: 8 }}>
        <T kind="display">Where to start</T>
        <T soft>Pick one. The rest can come in later, one at a time.</T>
      </View>
      {canReadPhotos || canAddFiles ? (
        <Group>
          {canReadPhotos && !denied ? (
            <Row
              icon="camera"
              tint="photo"
              title="Photos"
              detail="Your homes, trips and months, in a minute or two. It reads only the day and place of each photo."
              onPress={startWithPhotos}
            />
          ) : null}
          {here.length ? (
            <Row icon="calendar" tint="calendar" title={denied ? 'From this phone' : 'More from this phone'} detail={`${listed(here)}. You turn on each one yourself.`} onPress={() => begin('/more')} />
          ) : null}
          <Row
            icon="message"
            tint="people"
            title="Chats, posts and music"
            detail="A WhatsApp chat can come in right away. For Google, Instagram or Spotify you ask for a copy first, and some take up to a month."
            onPress={() => begin({ pathname: '/more', params: { first: 'whatsapp' } })}
          />
          <Row icon="note" tint="note" title="Something you write" detail="Something that happened, today or years ago" onPress={() => begin('/note')} />
          <Row icon="home" tint="place" title="Will I move?" detail="One question and the year you were born. The numbers are for people from 20 to 42." onPress={() => begin('/move')} last />
        </Group>
      ) : (
        <T kind="small" soft>
          Your own life starts on a phone. Here you can look at the made-up one.
        </T>
      )}
      {denied ? (
        <>
          <T kind="small" soft>
            Selfkeeper can&apos;t see your photos. You can allow it in Settings, under{' '}
            {android ? 'Apps → Selfkeeper → Permissions' : 'Selfkeeper → Photos'}.
          </T>
          <Button title="Open Settings" kind="plain" onPress={() => Linking.openSettings()} />
        </>
      ) : null}
      {problem ? (
        <T kind="small" style={{ color: c.bad }}>
          {problem}
        </T>
      ) : null}
      <Button title="Look around a made-up life first" kind={canReadPhotos || canAddFiles ? 'plain' : 'primary'} onPress={startWithSample} />
      {canAddFiles ? <Button title="Decide later" kind="quiet" onPress={startWithDownloads} /> : null}
    </>
  );
}

/** "Health, calendar and contacts" */
const listed = (names: string[]) => {
  const all = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return all[0].toUpperCase() + all.slice(1);
};

export function Reading() {
  const { progress } = useLife();
  const c = useColors();
  const total = progress?.total ?? 0;
  const done = Math.min(progress?.done ?? 0, total);
  return (
    <Screen>
      <Gap size={60} />
      <Prints />
      <T kind="display">Reading my photos</T>
      <T soft>
        {total ? `${thousands(done)} of ${thousands(total)}` : 'Starting…'} · Only the day and place of each one
      </T>
      <View style={[styles.bar, { backgroundColor: c.field }]}>
        <View style={{ width: `${total ? (done / total) * 100 : 3}%`, backgroundColor: c.accent, height: '100%', borderRadius: 4 }} />
      </View>
      <T kind="small" soft>
        A big library can take a minute or two. I can leave the app open and come back.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', marginVertical: 8 },
});
