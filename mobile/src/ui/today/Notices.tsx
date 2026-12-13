// The notices a first screen needs, under the Ask field so they never push it down: photos I picked only, a file being
// read, photos not added yet, and nothing with a date yet. And one quiet line at the bottom when my data is old.

import { router } from 'expo-router';
import { Linking, Pressable, View } from 'react-native';

import { thousands } from '../../core/dates.ts';
import { choosePhotos } from '../../data/photos';
import { Button, Card, T } from '../kit';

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

/** One quiet line at the bottom of Today when my data stops long before today. A tap opens where newer copies come in. */
export function DataEnds({ line }: { line: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens Add to my digital self"
      onPress={() => router.push('/more')}
      hitSlop={6}
      style={({ pressed }) => ({ marginTop: 8, paddingHorizontal: 4, opacity: pressed ? 0.6 : 1 })}
    >
      <T kind="small" soft>
        {line}
      </T>
    </Pressable>
  );
}
