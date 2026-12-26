// My life so far: since when, where my data ends (and the kinds that end sooner, like sleep and steps), a few firsts
// and mosts, then all the numbers (photos, people, messages, trips, countries, homes, posts, notes). The numbers live
// here and not on Me, and each opens what it counts. It opens from "My life so far" on Me. A first or most that my marks keep out (someone who has
// died or that I keep quiet, a time I keep with care) is left out, not replaced (core/me.ts: soFarShown).

import type { Href } from 'expo-router';
import { useMemo } from 'react';

import { count, span, when } from '../../../core/dates.ts';
import { tripPlaces } from '../../../core/life.ts';
import { endsLine, keptKinds, soFarShown } from '../../../core/me.ts';
import { lifeSoFar } from '../../../core/moments.ts';
import { copiesEnd, dataEnd } from '../../../core/today.ts';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Section } from '../../../ui/me/parts';
import { Loading } from '../../../ui/start';
import type { Hue } from '../../../ui/theme';

/** How a number looks, and the page that has what it counts. */
const LOOK: Record<string, [IconName, Hue, Href]> = {
  photo: ['photo', 'photo', '/counted?what=photos'],
  person: ['people', 'people', '/(people)/people'],
  people: ['people', 'people', '/(people)/people'],
  message: ['message', 'people', '/(people)/people?order=most'],
  trip: ['trip', 'trip', '/(story)/story?view=trips'],
  countr: ['globe', 'place', '/(story)/story?view=places'],
  home: ['home', 'home', '/homes'],
  post: ['post', 'post', '/counted?what=posts'],
  note: ['note', 'note', '/counted?what=notes'],
};

export default function SoFar() {
  const { life, files, photos, today, mine } = useLife();
  const all = useMemo(() => (life ? lifeSoFar(life, photos, {}, mine) : null), [life, photos, mine]);
  const sofar = useMemo(() => (all ? { ...all, ...soFarShown(all, mine) } : null), [all, mine]);
  const ends = useMemo(() => {
    if (!life) return null;
    const lastPhoto = [...life.photosByDay.keys()].reduce((last, day) => (day > last && day <= today ? day : last), '');
    return endsLine(copiesEnd(life, today, files.held) ?? dataEnd(life, today), keptKinds(life), lastPhoto);
  }, [life, files, today]);
  if (!life) return <Loading />;
  if (!sofar) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">Nothing with a date yet</T>
          <T kind="small" soft>
            The numbers show here once Selfkeeper has read my photos or a download
          </T>
          <Button title="Add to my digital self" onPress={() => goTo('/more')} />
        </Card>
      </Screen>
    );
  }
  // "4,514 messages" → the number, and what it counts; first person, as everywhere on Me
  const numbers = sofar.facts.map((fact) => {
    const cut = fact.indexOf(' ');
    const what = fact.slice(cut + 1).replace(/ of your own$/, ' of my own');
    const key = Object.keys(LOOK).find((k) => what.startsWith(k)) ?? 'note';
    return { n: fact.slice(0, cut), what, icon: LOOK[key][0], tint: LOOK[key][1], open: LOOK[key][2] };
  });
  const firsts: { icon: IconName; tint: Hue; label: string; text: string; open?: string }[] = [];
  if (sofar.firstPhoto) {
    const place = sofar.firstPhoto.place ? `, ${sofar.firstPhoto.place}` : '';
    firsts.push({ icon: 'camera', tint: 'photo', label: 'First photo', text: `${when(sofar.firstPhoto.day)}${place}`, open: `/month/${sofar.firstPhoto.day.slice(0, 7)}` });
  }
  if (sofar.longestTrip) {
    const t = sofar.longestTrip;
    firsts.push({
      icon: 'trip',
      tint: 'trip',
      label: 'Longest trip',
      text: `${tripPlaces(t)}, ${count(t.days, 'day')} (${span(t.start, t.end)})`,
      open: `/trip/${t.start}`,
    });
  }
  if (sofar.closest) {
    firsts.push({
      icon: 'message',
      tint: 'people',
      label: 'Wrote most with',
      text: `${sofar.closest.name}, ${count(sofar.closest.messages, 'message')} since ${when(sofar.closest.since)}`,
      open: `/person/${encodeURIComponent(sofar.closest.name)}`,
    });
  }
  if (sofar.favouriteArtist) firsts.push({ icon: 'music', tint: 'music', label: 'Listened to most', text: sofar.favouriteArtist.name });
  return (
    <Screen padTop={false}>
      <T kind="display">{sofar.span}</T>
      {ends ? (
        <T kind="small" soft>
          {ends}
        </T>
      ) : null}
      {firsts.length ? (
        <>
          <Section>Firsts and mosts</Section>
          <Group>
            {firsts.map((item, i) => {
              const open = item.open;
              return (
                <Row
                  key={item.label}
                  icon={item.icon}
                  tint={item.tint}
                  title={item.text}
                  detail={item.label}
                  onPress={open ? () => goTo(open as never) : undefined}
                  last={i === firsts.length - 1}
                />
              );
            })}
          </Group>
        </>
      ) : null}
      <Section>In numbers</Section>
      <Group>
        {numbers.map((item, i) => (
          <Row key={item.what} icon={item.icon} tint={item.tint} title={`${item.n} ${item.what}`} onPress={() => goTo(item.open)} last={i === numbers.length - 1} />
        ))}
      </Group>
    </Screen>
  );
}
