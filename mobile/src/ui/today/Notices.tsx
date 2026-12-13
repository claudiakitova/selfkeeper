// The notices a first screen needs, under the Ask field so they never push it down: photos I picked only, a file being
// read, photos not added yet, and nothing with a date yet. A note I just saved, at the top. And one quiet line at the
// bottom when my data is old or some of it ends early, with a clear link to add newer data.

import { router } from 'expo-router';
import { Linking, Pressable, View } from 'react-native';

import { thousands } from '../../core/dates.ts';
import type { Note } from '../../core/life.ts';
import { savedNote } from '../../core/today.ts';
import { choosePhotos } from '../../data/photos';
import { Button, Card, Icon, T } from '../kit';
import { useColors } from '../theme';

export function LimitedPhotos({ onPicked }: { onPicked: () => void }) {
  return (
    <Card tint="note">
      <T kind="small">
        Selfkeeper sees only the photos you picked. To see your whole life, allow all photos in Settings, under Selfkeeper →
        Photos.
      </T>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Button title="Open Settings" kind="plain" onPress={() => Linking.openSettings()} />
        <Button title="Pick photos" kind="plain" onPress={() => choosePhotos().then(onPicked)} />
      </View>
    </Card>
  );
}

export function Importing({ label, done, total }: { label: string; done: number; total: number }) {
  return (
    <Card tint="note">
      <T kind="small">
        Reading {label}
        {total ? ` · ${thousands(done)} of ${thousands(total)} files` : '…'}
      </T>
    </Card>
  );
}

export function AddPhotos({ onAdd }: { onAdd: () => void }) {
  return (
    <Card>
      <T kind="subheading">Add your photos</T>
      <T kind="small" soft>
        Photos show where you were each month, your trips and your homes. Selfkeeper reads only their day and place.
      </T>
      <Button title="Use my photos" icon="camera" kind="plain" onPress={onAdd} />
    </Card>
  );
}

export function NothingYet() {
  return (
    <Card>
      <T kind="subheading">Nothing with a date yet</T>
      <T kind="small" soft>
        Add your chats, posts and music, or write a note of your own. My story starts with the first thing that has a date.
      </T>
    </Card>
  );
}

/** A small link in the accent color with an arrow, at least a fingertip tall. */
function LinkLine({ title, hint, onPress }: { title: string; hint: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}
    >
      <T kind="small" style={{ color: c.accent, fontWeight: '600', flexShrink: 1 }}>
        {title}
      </T>
      <Icon name="chevron" size={13} color={c.accent} />
    </Pressable>
  );
}

/** Right after I save a note: what I saved, and a link to the day (or month) it belongs to. */
export function Saved({ note, today }: { note: Note; today: string }) {
  const said = savedNote(note, today);
  const day = said.day;
  const month = said.month;
  const go = day ? () => router.push({ pathname: '/day/[day]', params: { day } }) : month ? () => router.push(`/month/${month}`) : null;
  return (
    <Card tint="note" style={{ gap: 2, paddingVertical: 12 }}>
      <View accessibilityLiveRegion="polite">
        <T kind="small">{said.line}</T>
      </View>
      {go && said.link ? <LinkLine title={said.link} hint="Opens where my note is" onPress={go} /> : null}
    </Card>
  );
}

/** The quiet lines at the bottom of Today when my data stops long before today, or one kind of it ends early, and a
 * clear link to where newer data comes in. */
export function DataEnds({ line }: { line: string }) {
  return (
    <View style={{ marginTop: 8, paddingHorizontal: 4, gap: 2 }}>
      <T kind="small" soft>
        {line}
      </T>
      <LinkLine title="Add newer data" hint="Opens Add to my digital self" onPress={() => router.push('/more')} />
    </View>
  );
}
