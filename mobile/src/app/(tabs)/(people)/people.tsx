// People: who I talked to. First who I'm close to now and who I've drifted from (the last three months that have
// messages, against the same months a year before), then everyone, most messages first or A to Z, with a field to
// find someone by name, and group chats apart. Every row is a name and one line: how much we wrote and when last. A
// tap on someone opens a page about them, which has the rest. When my newest chats are months old, the heading says
// when they are from instead of "Lately", and the line under People no longer says "close to now".

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { count } from '../../../core/dates.ts';
import type { Person } from '../../../core/life.ts';
import { chatName, driftLine, findPeople, showInTouch, type Order } from '../../../core/me.ts';
import { lately } from '../../../core/moments.ts';
import { latelyHeading } from '../../../core/person.ts';
import { Avatar, Button, Card, Group, Heading, IconTile, Label, Screen, Segmented, T, Title } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, PersonRow } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

/** How many people show before "Show everyone": a long life has a thousand. */
const FIRST = 40;

export default function People() {
  const { life, today } = useLife();
  const c = useColors();
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<Order>('most');
  const [all, setAll] = useState(false);
  const recent = useMemo(() => (life ? lately(life, today) : null), [life, today]);
  const found = useMemo(() => findPeople(life?.people ?? [], query, order), [life, query, order]);

  if (!life?.people.length) {
    return (
      <Screen tab>
        <Title title="People" />
        <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <IconTile name="message" tint="people" />
          <View style={{ flex: 1, gap: 8 }}>
            <T kind="subheading">No chats yet</T>
            <T kind="small" soft>
              The people I talked to show here once my WhatsApp, Telegram, Messenger or Instagram chats are in: who I&apos;m
              close to now, who I&apos;ve drifted from, and everyone since the first message.
            </T>
            <Button title="Add my chats" icon="download" onPress={() => router.push('/more')} />
          </View>
        </Card>
      </Screen>
    );
  }

  const byName = new Map(life.people.map((p) => [p.name, p]));
  const close = (recent?.people ?? []).map(([name, n]) => [byName.get(name), n] as const).filter((x): x is readonly [Person, number] => !!x[0]);
  const heading = recent ? latelyHeading(recent.since, recent.until, today) : null;
  const newer = recent?.newer ?? [];
  const drifted = recent?.drifted ?? [];
  const open = (name: string) => router.push({ pathname: '/person/[name]', params: { name } });
  const searching = query.trim().length > 0;
  const shown = all || searching ? found.people : found.people.slice(0, FIRST);
  const groups = all || searching ? found.groups : found.groups.slice(0, FIRST);

  // "In touch most" only when it isn't the same people as the first rows of Everyone
  const inTouch = showInTouch(
    close.map(([person]) => person.name),
    shown.map((person) => person.name),
  );
  const nowWords = heading && !heading.old ? "Who I talked to, and who I'm close to now." : 'Who I talked to.';

  return (
    <Screen tab>
      <Title title="People" sub={nowWords} />

      <FindField value={query} onChange={setQuery} placeholder="Find someone by name" />

      {!searching && (inTouch || newer.length || drifted.length) ? (
        <>
          <Heading title={heading?.title ?? 'Lately'} detail={heading?.detail} />
          <Card>
            {heading?.old ? (
              <T kind="tiny" soft>
                Adding newer copies of my chats brings this up to date.
              </T>
            ) : null}
            {inTouch ? (
              <>
                <Label>In touch most</Label>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {close.map(([person, n]) => (
                    <Pressable
                      key={person.name}
                      accessibilityRole="button"
                      accessibilityLabel={`${chatName(person)}, ${n} messages lately`}
                      onPress={() => open(person.name)}
                      style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 6, borderRadius: 14, backgroundColor: pressed ? c.field : 'transparent' })}
                    >
                      <Avatar name={chatName(person)} size={52} />
                      <T kind="small" lines={1} style={{ fontWeight: '600', textAlign: 'center' }}>
                        {chatName(person)}
                      </T>
                      <T kind="tiny" soft>
                        {count(n, 'message')}
                      </T>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            {newer.length ? (
              <>
                <Label>New in my life</Label>
                <T kind="small">{newer.join(', ')}</T>
              </>
            ) : null}
            {drifted.length ? (
              <>
                <Label>Drifted apart</Label>
                {drifted.map((d) => (
                  <Pressable
                    key={d.name}
                    accessibilityRole="button"
                    onPress={() => open(d.name)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                  >
                    <Avatar name={d.name} size={34} />
                    <View style={{ flex: 1 }}>
                      <T kind="small" style={{ fontWeight: '600' }}>
                        {d.name}
                      </T>
                      <T kind="tiny" soft>
                        {driftLine(d.then, d.now)}
                      </T>
                    </View>
                  </Pressable>
                ))}
              </>
            ) : null}
          </Card>
        </>
      ) : null}

      <Heading title={searching ? 'Found' : 'Everyone'} detail={`${found.people.length}`} />
      {!searching ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Segmented
            value={order}
            onChange={setOrder}
            options={[
              { title: 'Most messages', value: 'most' },
              { title: 'A to Z', value: 'name' },
            ]}
          />
        </View>
      ) : null}
      {shown.length ? (
        <Group>
          {shown.map((person, i) => (
            <PersonRow key={person.name} person={person} last={i === shown.length - 1} />
          ))}
        </Group>
      ) : (
        <T kind="small" soft>
          {searching ? `No one I wrote to is called "${query.trim()}".` : 'Only group chats so far.'}
        </T>
      )}

      {shown.length < found.people.length ? <Button title={`Show all ${found.people.length}`} kind="plain" onPress={() => setAll(true)} /> : null}

      {found.groups.length ? (
        <>
          <Heading title="Group chats" detail={`${found.groups.length}`} />
          <Group>
            {groups.map((person, i) => (
              <PersonRow key={person.name} person={person} last={i === groups.length - 1} />
            ))}
          </Group>
        </>
      ) : null}
      {groups.length < found.groups.length ? <Button title={`Show all ${found.groups.length} group chats`} kind="plain" onPress={() => setAll(true)} /> : null}
    </Screen>
  );
}
