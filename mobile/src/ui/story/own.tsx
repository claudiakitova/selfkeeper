// What I typed on the phone, as My story shows it: my line about a day (it opens the day), and a show or a book I said I
// watched or read (it opens Date unknown, where I can change it).

import { Pressable, View } from 'react-native';

import type { Own } from '../../core/life.ts';
import type { Born } from '../../core/own.ts';
import { covered } from '../../core/secret.ts';
import { ownSaid, ownWhen } from '../../core/story.ts';
import { goTo } from '../go';
import { Icon, T } from '../kit';
import { hue, useColors } from '../theme';
import { PictureRow } from './rows';

export function OwnRow({ own }: { own: Own }) {
  const c = useColors();
  const line = own.kind === 'line';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${covered(ownSaid(own))}. ${ownWhen(own)}`}
      accessibilityHint={line ? 'Opens that day' : 'Opens it, to change when'}
      onPress={() => goTo(line ? { pathname: '/day/[day]', params: { day: own.date } } : { pathname: '/undated', params: { find: own.title } })}
      style={({ pressed }) => ({ flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44, paddingVertical: 10, paddingHorizontal: line ? 12 : 0, opacity: pressed ? 0.6 : 1 })}
    >
      {/* under my notes it lines up with them, beside a day's facts with those */}
      <View style={{ width: line ? 15 : 20, alignItems: 'center', paddingTop: 2 }}>
        <Icon name={line ? 'note' : own.kind === 'show' ? 'watch' : 'book'} size={15} color={hue[line ? 'note' : own.kind === 'show' ? 'watch' : 'book']} />
      </View>
      <T kind="small" style={{ flex: 1 }}>
        {covered(ownSaid(own))}
        <T kind="small" soft>{`  ${ownWhen(own)}`}</T>
      </T>
      <View style={{ paddingTop: 4 }}>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

/** At the start of My story: that I was born, in my words, and the year the story goes on from. Nothing about the years
 * between, since nothing here knows them. */
export function BornRow({ born, next }: { born: Born; next: string }) {
  return (
    <PictureRow
      first
      cover={null}
      icon="star"
      title={born.title}
      line={born.line || undefined}
      extra={next && born.year && next > born.year ? `The next thing here is from ${next}.` : undefined}
      hint="Opens what I said about it"
      onPress={() => goTo(born.path as never)}
    />
  );
}
