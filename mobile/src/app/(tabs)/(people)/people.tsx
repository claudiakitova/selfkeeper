// People: first my people, the same ones Me names (core/mypeople.ts, from about.ts): the ones I chose, and the app's guess
// for the rest, said to be a guess, each with "Yes, mine" to make it my choice. Someone who has died stays there as someone I
// remember. Then who I'm close to now and who I've drifted from (the last three
// months that have messages, against the same months a year before; never someone who has died or that I keep out of
// Today, and not at all when those months touch a time I handle with care), then everyone, A to Z or most messages
// first, with a field to find someone by any name I call them, and group chats apart. Every row is a name and one line: who
// they are to me in my words, else when we last wrote. A tap on someone opens a page about them, which has the rest. When my
// newest chats are months old, the heading says when they are from instead of "Lately". The top block shows or not by the
// same rule whatever the sort, so the screen keeps its shape; at large text names get rows of their own. Long lists show a
// first part, also while I search: one letter finds a thousand people. Under My people, one "Same person?" card asks about
// one likely pair of names at a time (ui/people/same.tsx). Whom I took off People is in no list here, only behind the last row
// of the page, where I put them back, and when I type the name.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, type ScrollViewInstance, useWindowDimensions, View } from 'react-native';

import { count } from '../../../core/dates.ts';
import type { Person } from '../../../core/life.ts';
import { chatName, driftLine, showInTouch, type Order } from '../../../core/me.ts';
import { lately } from '../../../core/moments.ts';
import { mineKey } from '../../../core/mine.ts';
import { birthdaysFound, firstName, headingWords, latelyHeading, latelyInCare, stacked as isStacked, wordsFit } from '../../../core/person.ts';
import { FIRST_PEOPLE, firstPart, guessWords, myPeopleNow, myPeopleWords, searchPeople, takenOff } from '../../../core/mypeople.ts';
import { isGone, numberFor, numberWords, offPeople, stillInTouch } from '../../../core/people.ts';
import { myMessages } from '../../../core/said.ts';
import { BackRow, DoneLine } from '../../../ui/ahead/parts';
import { AYearLater, WaitingForMe } from '../../../ui/ahead/people';
import { goTo } from '../../../ui/go';
import { Avatar, Button, Card, Group, IconTile, Label, Screen, Segmented, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Fold, FindField, PersonRow } from '../../../ui/me/parts';
import { buttonsUnder, MyPersonRow } from '../../../ui/people/parts';
import { SameCard } from '../../../ui/people/same';
import { SectionHeading, TitleHeading } from '../../../ui/person';
import { useColors } from '../../../ui/theme';

/** For someone who never wrote here: a page about them that I begin myself. */
const AddByHand = ({ name }: { name?: string }) => (
  <Button title={name ? `Add ${name}` : 'Add someone by hand'} icon="plus" kind="quiet" onPress={() => goTo({ pathname: '/someone', params: name ? { name } : {} })} />
);

export default function People() {
  const { life, files, ends, today, mine, setMine, phone } = useLife();
  const c = useColors();
  const [query, setQuery] = useState('');
  // A to Z by default: who matters is not who wrote most (her call to confirm)
  const { order: cameFor } = useLocalSearchParams<{ order?: string }>(); // from how many messages there are, on My life so far
  const [order, setOrder] = useState<Order>(cameFor === 'most' ? 'most' : 'name');
  const [came, setCame] = useState(cameFor);
  if (came !== cameFor) {
    setCame(cameFor);
    if (cameFor === 'most') setOrder('most');
  }
  // the search I asked to see all of ("" for everyone), else null: another letter starts short again
  const [openFor, setOpenFor] = useState<string | null>(null);
  // never names someone who has died or that I keep out of Today
  const recent = useMemo(() => {
    const found = life ? lately(life, today, {}, ends) : null;
    // nor a time I handle with care: the block names who I talked to then
    if (!found || latelyInCare(found.since, found.until, mine)) return null;
    return {
      ...found,
      people: stillInTouch(found.people, ([name]) => name, mine),
      newer: stillInTouch(found.newer, (name) => name, mine),
      drifted: stillInTouch(found.drifted, (d) => d.name, mine),
    };
  }, [life, ends, today, mine]);
  const found = useMemo(() => searchPeople(life?.people ?? [], query, order, mine), [life, query, order, mine]);
  // "In touch most" only when it isn't the same people as the first rows of Everyone, sorted by messages whatever the
  // order chosen: before, sorting A to Z made the block appear
  const inTouch = useMemo(() => showInTouch((recent?.people ?? []).map(([name]) => name), stillInTouch(life?.people ?? [], (person) => person.name, mine)), [recent, life, mine]);
  // the same people as on Me, my choice and the app's guess
  const ofMine = useMemo(() => (life ? myPeopleNow(life, mine, today) : []), [life, mine, today]);
  const guess = guessWords(ofMine);
  const off = useMemo(() => takenOff(life?.people ?? [], mine), [life, mine]);
  const [notMine, setNotMine] = useState<Person | null>(null); // whom I just said no to, to take that back
  const [added, setAdded] = useState<string | null>(null); // whom I just added, to offer a phone number for them
  const toCall = ofMine.find((one) => one.person.name === added && one.chosen && !isGone(mine, one.person.name) && !numberFor(mine, one.person.name, files.phones))?.person;
  const inMyWords = myPeopleWords(mine);
  const { width, fontScale } = useWindowDimensions();
  // everyone's birthday reads my calendar, notes, posts and replies once per life: done here just after People shows, so
  // the person I open next has their birthday at once
  useEffect(() => {
    if (!life) return;
    const handle = setTimeout(() => birthdaysFound(life, myMessages(files)), 0);
    return () => clearTimeout(handle);
  }, [life, files]);
  const stacked = isStacked(width, fontScale);
  // where "Same person?" stands, to take me there when I bring it back at the end of the page
  const scroller = useRef<ScrollViewInstance>(null);
  const sameAt = useRef(0);
  const under = buttonsUnder(ofMine, width, fontScale);

  if (!life?.people.length) {
    return (
      <Screen tab>
        <TitleHeading title="People" />
        <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <IconTile name="message" tint="people" />
          <View style={{ flex: 1, gap: 8 }}>
            <T kind="subheading">No chats yet</T>
            <T kind="small" soft>
              {`The people I talked to show here once my ${phone.offersShortcut ? 'messages' : 'WhatsApp, Telegram, Messenger or Instagram chats'} are in: who I’m close to now, who I’ve drifted from, and everyone since the first message`}
            </T>
            {phone.offersShortcut ? <Button title="Bring my messages" icon="message" onPress={() => goTo({ pathname: '/shortcuts', params: { what: 'messages' } })} /> : null}
            <Button title={phone.offersShortcut ? 'WhatsApp and others' : 'Add my chats'} icon={phone.offersShortcut ? undefined : 'download'} kind={phone.offersShortcut ? 'quiet' : 'primary'} onPress={() => goTo({ pathname: '/more', params: { first: 'whatsapp' } })} />
            <AddByHand />
          </View>
        </Card>
      </Screen>
    );
  }

  const byName = new Map(life.people.map((p) => [p.name, p]));
  const close = (recent?.people ?? []).map(([name, n]) => [byName.get(name), n] as const).filter((x): x is readonly [Person, number] => !!x[0]);
  // three faces side by side; a last name too long for a third of the card, and each gets a row
  const abreast = !stacked && wordsFit(close.map(([person]) => chatName(person)), (width - 78 - 8 * (close.length - 1)) / Math.max(1, close.length), 15 * fontScale);
  const heading = recent ? latelyHeading(recent.since, recent.until, today) : null;
  const newer = recent?.newer ?? [];
  const drifted = recent?.drifted ?? [];
  const open = (name: string) => goTo({ pathname: '/person/[name]', params: { name } });
  const searching = query.trim().length > 0;
  const shown = firstPart(found.people, query, openFor);
  const groups = firstPart(found.groups, query, openFor);
  const showAll = () => setOpenFor(query.trim());

  return (
    <Screen tab scroller={scroller}>
      <TitleHeading title="People" />

      <FindField value={query} onChange={setQuery} placeholder="Find someone" />

      {!searching && ofMine.length ? (
        <>
          <SectionHeading title="My people" label={headingWords('My people', ofMine.length, 'person', 'people')} />
          {inMyWords ? <T kind="small">{`What I wrote on Me: ${inMyWords}`}</T> : null}
          <Group>
            {ofMine.map((one, i) => (
              <MyPersonRow key={one.person.name} one={one} last={i === ofMine.length - 1} stacked={stacked} under={under} onAdded={setAdded} onNo={setNotMine} />
            ))}
          </Group>
          {/* asked on a good day, right after I chose them, so the hard day can call */}
          {toCall ? <Button title={numberWords(firstName(toCall)).add} icon="phone" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: toCall.name } })} /> : null}
          {guess ? (
            <T kind="small" soft>
              {guess}
            </T>
          ) : null}
        </>
      ) : null}

      {!searching && notMine && !ofMine.some((one) => one.person.name === notMine.name) ? (
        <DoneLine title={`${firstName(notMine)} isn’t one of my people`} detail={`On ${firstName(notMine)}’s page I can change that`} onUndo={() => (setMine(mineKey.personNotClose(notMine.name), null), setNotMine(null))} />
      ) : null}

      {!searching ? <WaitingForMe /> : null}

      {/* one likely pair at a time: the same person under two names, joined only when I say yes */}
      {!searching ? <SameCard life={life} stacked={stacked} onPlace={(y) => (sameAt.current = y)} /> : null}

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
                <View style={{ flexDirection: abreast ? 'row' : 'column', gap: 8 }}>
                  {close.map(([person, n]) => (
                    <Pressable
                      key={person.name}
                      accessibilityRole="button"
                      accessibilityLabel={`${chatName(person)}, ${count(n, 'message')} ${heading?.old ? 'in those months' : 'lately'}`}
                      onPress={() => open(person.name)}
                      style={({ pressed }) => ({
                        flex: abreast ? 1 : undefined,
                        flexDirection: abreast ? 'column' : 'row',
                        alignItems: 'center',
                        gap: abreast ? 6 : 12,
                        minHeight: 44,
                        paddingVertical: 6,
                        borderRadius: 14,
                        backgroundColor: pressed ? c.field : 'transparent',
                      })}
                    >
                      {stacked ? null : <Avatar name={chatName(person)} size={abreast ? 52 : 40} />}
                      <View style={abreast ? { alignItems: 'center', gap: 6 } : { flex: 1, gap: 2 }}>
                        <T kind="small" style={{ fontWeight: '600', textAlign: abreast ? 'center' : 'left' }}>
                          {chatName(person)}
                        </T>
                        <T kind="tiny" soft>
                          {count(n, 'message')}
                        </T>
                      </View>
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

      {searching ? (shown.length || found.groups.length ? null : <AddByHand name={query.trim()} />) : <AddByHand />}

      {shown.length < found.people.length ? <Button title={`Show all ${found.people.length}`} kind="plain" onPress={showAll} /> : shown.length > FIRST_PEOPLE ? <Button title="Show fewer" kind="plain" onPress={() => setOpenFor(null)} /> : null}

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
      {groups.length < found.groups.length ? <Button title={`Show all ${found.groups.length} group chats`} kind="plain" onPress={showAll} /> : null}
      {!searching ? <AYearLater /> : null}
      {!searching ? <SameCard life={life} stacked={stacked} atEnd onShow={() => scroller.current?.scrollTo({ y: Math.max(0, sameAt.current - 80), animated: true })} /> : null}
      {!searching && off.length ? (
        <Fold title="What I took off People" detail={count(off.length, 'name')} icon="archive" tint="plain">
          <Group>
            {off.map((person, i) => (
              <BackRow key={person.name} title={chatName(person)} last={i === off.length - 1} onPress={() => offPeople(mine, person.name, false).forEach(([key, words]) => setMine(key, words))} />
            ))}
          </Group>
        </Fold>
      ) : null}
    </Screen>
  );
}
