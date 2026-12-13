// Someone to get back in touch with: a small card with their initials, when we last wrote, and how much we wrote. It
// opens their page, where my twin can draft the first message.

import { router } from 'expo-router';
import { View } from 'react-native';

import type { BackInTouch as Person } from '../../core/today.ts';
import { Avatar, Icon, Label, T, TapCard } from '../kit';
import { useColors } from '../theme';

export function BackInTouch({ person }: { person: Person }) {
  const c = useColors();
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <Label>Get back in touch</Label>
      <TapCard
        label={`${person.line}. ${person.detail}.`}
        hint={`Opens my page about ${person.name}`}
        onPress={() => router.push({ pathname: '/person/[name]', params: { name: person.name } })}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}
      >
        <Avatar name={person.name} size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="body">{person.line}</T>
          <T kind="tiny" soft>
            {person.detail}
          </T>
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
      </TapCard>
    </View>
  );
}
