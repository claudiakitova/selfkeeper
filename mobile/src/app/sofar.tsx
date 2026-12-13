// My life so far: the numbers (years, photos, people, messages, trips, countries, homes) and a few firsts and mosts.
// It opens from the first row under About me on My life.

import { useMemo } from 'react';
import { View } from 'react-native';

import { count, span, when } from '../core/dates.ts';
import { tripPlaces } from '../core/life.ts';
import { lifeSoFar } from '../core/moments.ts';
import { Card, Group, Label, Row, Screen, T, type IconName } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { Loading } from '../ui/start';
import type { Hue } from '../ui/theme';

const LOOK: Record<string, [IconName, Hue]> = {
  photo: ['photo', 'photo'],
  person: ['people', 'people'],
  people: ['people', 'people'],
  message: ['message', 'people'],
  trip: ['trip', 'trip'],
  countr: ['globe', 'place'],
  home: ['home', 'home'],
  post: ['post', 'post'],
  note: ['note', 'note'],
};

export default function SoFar() {
  const { life, photos } = useLife();
  const sofar = useMemo(() => (life ? lifeSoFar(life, photos) : null), [life, photos]);
  if (!life) return <Loading />;
  if (!sofar) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">Nothing with a date yet</T>
          <T kind="small" soft>
            The numbers show here once Selfkeeper has read your photos or a download.
          </T>
        </Card>
      </Screen>
    );
  }
  // "4,514 messages" → the number, and what it counts
  const numbers = sofar.facts.map((fact) => {
    const cut = fact.indexOf(' ');
    const what = fact.slice(cut + 1);
    const key = Object.keys(LOOK).find((k) => what.startsWith(k)) ?? 'note';
    return { n: fact.slice(0, cut), what, icon: LOOK[key][0], tint: LOOK[key][1] };
  });
  const firsts: { icon: IconName; tint: Hue; label: string; text: string }[] = [];
  if (sofar.firstPhoto) {
    const place = sofar.firstPhoto.place ? `, ${sofar.firstPhoto.place}` : '';
    firsts.push({ icon: 'camera', tint: 'photo', label: 'First photo', text: `${when(sofar.firstPhoto.day)}${place}` });
  }
  if (sofar.longestTrip) {
    const t = sofar.longestTrip;
    firsts.push({ icon: 'trip', tint: 'trip', label: 'Longest trip', text: `${tripPlaces(t)}, ${count(t.days, 'day')} (${span(t.start, t.end)})` });
  }
  if (sofar.closest) {
    firsts.push({
      icon: 'message',
      tint: 'people',
      label: 'Wrote most to',
      text: `${sofar.closest.name}, ${count(sofar.closest.messages, 'message')} since ${when(sofar.closest.since)}`,
    });
  }
  if (sofar.favouriteArtist) firsts.push({ icon: 'music', tint: 'music', label: 'Listened to most', text: sofar.favouriteArtist.name });
  return (
    <Screen padTop={false}>
      <View style={{ gap: 2 }}>
        <T kind="display">{sofar.span}</T>
      </View>
      <Label>In numbers</Label>
      <Group>
        {numbers.map((item, i) => (
          <Row key={item.what} icon={item.icon} tint={item.tint} title={`${item.n} ${item.what}`} last={i === numbers.length - 1} />
        ))}
      </Group>
      {firsts.length ? (
        <>
          <Label>Firsts and mosts</Label>
          <Group>
            {firsts.map((item, i) => (
              <Row key={item.label} icon={item.icon} tint={item.tint} title={item.text} detail={item.label} last={i === firsts.length - 1} />
            ))}
          </Group>
        </>
      ) : null}
    </Screen>
  );
}
