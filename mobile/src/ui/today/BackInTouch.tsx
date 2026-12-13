// Someone to get back in touch with: a small card with their initials, when we last wrote, and how much we wrote. It
// opens their page, where my twin can draft the first message.

import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import type { BackInTouch as Person } from '../../core/today.ts';
import { Avatar, Icon, T, TapCard } from '../kit';
import { useColors } from '../theme';
import { SectionLabel } from './SectionLabel';

export function BackInTouch({ person }: { person: Person }) {
  const c = useColors();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <SectionLabel>Get back in touch</SectionLabel>
      <TapCard
        label={`${person.line}. ${person.detail}.`}
        hint={`Opens my page about ${person.name}`}
        onPress={() => router.push({ pathname: '/person/[name]', params: { name: person.name } })}
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 8, paddingVertical: 14 }}
      >
        <Avatar name={person.name} size={44} />
        {/* beside the initials, or under them when the words are large: never squeezed to a letter a line */}
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 190 * Math.max(1, fontScale), flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T kind="body">{person.line}</T>
            <T kind="tiny" soft>
              {person.detail}
            </T>
          </View>
          <Icon name="chevron" size={14} color={c.faint} />
        </View>
      </TapCard>
    </View>
  );
}
