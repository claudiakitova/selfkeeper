// People: first the few I chose as my people (or, until I've chosen, an invitation to, with the ones I wrote with most
// in my last year as suggestions I add one by one), then who I'm close to now and who I've drifted from (the last three
// months that have messages, against the same months a year before; never someone who has died or that I keep out of
// Today, and not at all when those months touch a time I handle with care), then everyone, A to Z or most messages
// first, with a field to find someone by name, and group chats apart. Every row is a name and one line: who they are to
// me in my words, else when we last wrote. A tap on someone opens a page about them, which has the rest. When my newest
// chats are months old, the heading says when they are from instead of "Lately". The top block shows or not by the same
// rule whatever the sort, so the screen keeps its shape; at large text names get rows of their own. Under My people, one
// "Same person?" card asks about one likely pair of names at a time (ui/people/same.tsx).
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { count } from '../../../core/dates.ts';
import type { Person } from '../../../core/life.ts';
import { chatName, driftLine, findPeople, showInTouch, type Order } from '../../../core/me.ts';
import { lately } from '../../../core/moments.ts';
import { birthdaysKept, headingWords, latelyHeading, latelyInCare, stacked as isStacked } from '../../../core/person.ts';
import { marked, mineKey } from '../../../core/mine.ts';
import { MY_PEOPLE_ASKED, myPeople, stillInTouch, suggestClose } from '../../../core/people.ts';
import { Avatar, Button, Card, Group, IconTile, Label, Screen, Segmented, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, PersonRow } from '../../../ui/me/parts';
import { SameCard } from '../../../ui/people/same';
import { SectionHeading, TitleHeading } from '../../../ui/person';
import { useColors } from '../../../ui/theme';

/** How many people show before "Show everyone": a long life has a thousand. */
const FIRST = 40;

export default function People() {
  const { life, files, today, mine, setMine } = useLife();
  const c = useColors();
  const [query, setQuery] = useState('');
  // A to Z by default: who matters is not who wrote most (her call to confirm)
  const [order, setOrder] = useState<Order>('name');
  const [picking, setPicking] = useState(false);
  const [all, setAll] = useState(false);
  // never names someone who has died or that I keep out of Today
  const recent = useMemo(() => {
    const found = life ? lately(life, today) : null;
    // nor a time I handle with care: the block names who I talked to then
    if (!found || latelyInCare(found.since, found.until, mine)) return null;
    return {
      ...found,
      people: stillInTouch(found.people, ([name]) => name, mine),
      newer: stillInTouch(found.newer, (name) => name, mine),
      drifted: stillInTouch(found.drifted, (d) => d.name, mine),
    };
  }, [life, today, mine]);
  const found = useMemo(() => findPeople(life?.people ?? [], query, order), [life, query, order]);
  // "In touch most" only when it isn't the same people as the first rows of Everyone, sorted by messages whatever the
  // order chosen: before, sorting A to Z made the block appear
  const inTouch = useMemo(() => showInTouch((recent?.people ?? []).map(([name]) => name), life?.people ?? []), [recent, life]);
  // the few I chose, on top; one look per person, so a life of a thousand people stays quick
  const chosen = useMemo(() => myPeople(life?.people ?? [], mine), [life, mine]);
  const inviting = !!life && (picking || (!chosen.length && !marked(mine, MY_PEOPLE_ASKED)));
  const offered = useMemo(() => (inviting && life ? suggestClose(life, mine) : []), [inviting, life, mine]);
  const { width, fontScale } = useWindowDimensions();
  // everyone's birthday reads my calendar, notes, posts and replies once per life: done here just after People shows, so
  // the person I open next has their birthday at once
  useEffect(() => {
    if (!life) return;
    const handle = setTimeout(() => birthdaysKept(life, files.replies), 0);
    return () => clearTimeout(handle);
  }, [life, files]);
  const stacked = isStacked(width, fontScale);

  if (!life?.people.length) {
    return (
      <Screen tab>
        <TitleHeading title="People" />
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

  const add = (name: string) => {
    setPicking(true);
    setMine(mineKey.personClose(name), 'yes');
  };
  const doneAsking = () => {
    setPicking(false);
    setMine(MY_PEOPLE_ASKED, 'yes');
  };

  return (
    <Screen tab>
      <TitleHeading title="People" />

      <FindField value={query} onChange={setQuery} placeholder="Find someone" />

      {!searching && chosen.length ? (
        <>
          <SectionHeading title="My people" label={headingWords('My people', chosen.length, 'person', 'people')} />
          <Group>
            {chosen.map((person, i) => (
              <PersonRow key={person.name} person={person} last={i === chosen.length - 1} stacked={stacked} />
            ))}
          </Group>
        </>
      ) : null}

      {!searching && inviting && (offered.length || picking) ? (
        <Card style={{ gap: 10 }}>
          {chosen.length ? null : <T kind="subheading" header>My people</T>}
          <T kind="small">
            {chosen.length
              ? 'Anyone else? I can add more from here or from anyone\'s page.'
              : 'I can keep the few people who matter most at the top. The ones I wrote with most in my last year of chats:'}
          </T>
          {offered.map((name) => {
            const person = byName.get(name);
            const shownName = person ? chatName(person) : name;
            return (
              <View key={name} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, minHeight: 44 }}>
                {stacked ? null : <Avatar name={shownName} size={34} />}
                <T style={{ flex: 1, minWidth: 120 }}>{shownName}</T>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${shownName} to my people`}
                  onPress={() => add(name)}
                  style={({ pressed }) => ({ minHeight: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.field, opacity: pressed ? 0.75 : 1 })}
                >
                  <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                    Add
                  </T>
                </Pressable>
              </View>
            );
          })}
          <Button title={chosen.length ? 'Done' : 'Not now'} kind="quiet" onPress={doneAsking} />
        </Card>
      ) : null}

      {/* one likely pair at a time: the same person under two names, joined only when I say yes */}
      {!searching ? <SameCard life={life} stacked={stacked} /> : null}

      {!searching && (inTouch || newer.length || drifted.length) ? (
        <>
          <SectionHeading title={heading?.title ?? 'Lately'} detail={heading?.detail} label={[heading?.title ?? 'Lately', heading?.detail].filter(Boolean).join(', ')} />
          <Card>
            {heading?.old ? (
              <T kind="tiny" soft>
                Adding newer copies of my chats brings this up to date.
              </T>
            ) : null}
            {inTouch ? (
              <>
                <Label>In touch most</Label>
                <View style={{ flexDirection: stacked ? 'column' : 'row', gap: 8 }}>
                  {close.map(([person, n]) => (
                    <Pressable
                      key={person.name}
                      accessibilityRole="button"
                      accessibilityLabel={`${chatName(person)}, ${count(n, 'message')} ${heading?.old ? 'in those months' : 'lately'}`}
                      onPress={() => open(person.name)}
                      style={({ pressed }) => ({
                        flex: stacked ? undefined : 1,
                        alignItems: stacked ? 'flex-start' : 'center',
                        gap: stacked ? 2 : 6,
                        minHeight: 44,
                        paddingVertical: 6,
                        borderRadius: 14,
                        backgroundColor: pressed ? c.field : 'transparent',
                      })}
                    >
                      {stacked ? null : <Avatar name={chatName(person)} size={52} />}
                      <T kind="small" style={{ fontWeight: '600', textAlign: stacked ? 'left' : 'center' }}>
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
                    accessibilityLabel={`${d.name}, ${driftLine(d.then, d.now)}`}
                    onPress={() => open(d.name)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}
                  >
                    {stacked ? null : <Avatar name={d.name} size={34} />}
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

      <SectionHeading
        title={searching ? 'Found' : 'Everyone'}
        detail={`${found.people.length}`}
        label={headingWords(searching ? 'Found' : 'Everyone', found.people.length, 'person', 'people', searching ? '' : order === 'most' ? 'most messages first' : 'A to Z')}
      />
      {!searching ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Segmented
            value={order}
            onChange={setOrder}
            options={[
              { title: 'A to Z', value: 'name' },
              { title: 'Most messages', value: 'most' },
            ]}
          />
        </View>
      ) : null}
      {shown.length ? (
        <Group>
          {shown.map((person, i) => (
            <PersonRow key={person.name} person={person} last={i === shown.length - 1} stacked={stacked} />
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
          <SectionHeading title="Group chats" detail={`${found.groups.length}`} label={headingWords('Group chats', found.groups.length, 'group chat', 'group chats')} />
          <Group>
            {groups.map((person, i) => (
              <PersonRow key={person.name} person={person} last={i === groups.length - 1} stacked={stacked} />
            ))}
          </Group>
        </>
      ) : null}
      {groups.length < found.groups.length ? <Button title={`Show all ${found.groups.length} group chats`} kind="plain" onPress={() => setAll(true)} /> : null}
    </Screen>
  );
}
