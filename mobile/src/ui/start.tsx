// Before the tabs: the first screen, reading the photos, and the moment while the phone's copy loads.

import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import { thousands } from '../core/dates.ts';
import { android } from './device';
import { FIRST, Pager, Prints } from './intro';
import { Button, Card, Gap, IconTile, Screen, T } from './kit';
import { useLife } from './LifeContext';
import { useColors } from './theme';

export function Loading() {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={c.soft} />
    </View>
  );
}

/** The first screen: two short pages (what your digital self is, and that it stays yours), then where to start.
 * Someone who was already asked for their photos, or hit a problem, opens on Where to start, where the answer is. */
export function Welcome() {
  const { access, problem, canReadPhotos } = useLife();
  const pages = [...FIRST, { name: 'Where to start', body: <WhereToStart /> }];
  const asked = canReadPhotos && access === 'none';
  return <Pager pages={pages} skip start={problem || asked ? pages.length - 1 : 0} />;
}

function WhereToStart() {
  const { startWithPhotos, startWithDownloads, startWithSample, access, problem, canReadPhotos, canAddFiles } = useLife();
  const c = useColors();
  return (
    <>
      <View style={{ gap: 8 }}>
        <T kind="display">Where to start</T>
        <T soft>
          Start with your photos: in a minute or two they give you your months, homes and trips. Chats, posts and music can
          come later, one at a time, whenever you like.
        </T>
      </View>
      <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <IconTile name="lock" tint="book" />
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="subheading">Nothing leaves this phone</T>
          <T kind="small" soft>
            No account, no cloud. Selfkeeper reads the day and place of each photo and keeps what it finds on this phone.
            Your photos are never copied, changed or sent anywhere.
          </T>
        </View>
      </Card>
      <Gap size={2} />
      {canReadPhotos && access === 'none' ? (
        <>
          <T kind="small" soft>
            Selfkeeper can&apos;t see your photos. You can allow it in Settings, under{' '}
            {android ? 'Apps → Selfkeeper → Permissions' : 'Selfkeeper → Photos'}.
          </T>
          <Button title="Open Settings" onPress={() => Linking.openSettings()} />
        </>
      ) : (
        <Button title="Start with my photos" icon="camera" onPress={startWithPhotos} disabled={!canReadPhotos} />
      )}
      {!canReadPhotos ? (
        <T kind="small" soft>
          Photos can be read only on a phone. Here you can look at the made-up life.
        </T>
      ) : null}
      {/* on a phone, photos are the one main button and the made-up life the second; where photos can't be read, the
          made-up life is the one that works, so it is the main one */}
      <Button title="Look around a made-up life first" kind={canReadPhotos ? 'plain' : 'primary'} onPress={startWithSample} />
      {canAddFiles ? <Button title="Start with a copy of my data instead" kind="quiet" onPress={startWithDownloads} /> : null}
      {problem ? (
        <T kind="small" style={{ color: c.bad }}>
          {problem}
        </T>
      ) : null}
    </>
  );
}

export function Reading() {
  const { progress } = useLife();
  const c = useColors();
  const total = progress?.total ?? 0;
  const done = Math.min(progress?.done ?? 0, total);
  return (
    <Screen>
      <Gap size={60} />
      <Prints />
      <T kind="display">Reading your photos</T>
      <T soft>
        {total ? `${thousands(done)} of ${thousands(total)}` : 'Starting…'} · Only the day and place of each one.
      </T>
      <View style={[styles.bar, { backgroundColor: c.field }]}>
        <View style={{ width: `${total ? (done / total) * 100 : 3}%`, backgroundColor: c.accent, height: '100%', borderRadius: 4 }} />
      </View>
      <T kind="small" soft>
        A big library can take a minute or two. You can leave the app open and come back.
      </T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { height: 8, borderRadius: 4, overflow: 'hidden', marginVertical: 8 },
});
