// A hard day: one calm page in large type, nothing to type and no numbers. Who I am and today's date, the way to urgent help, my own
// note to myself, then one person with one button that calls them, the others as quieter rows, and something good
// to look at. What it shows, and who comes first, is worked out in core/hardday.ts. Calling opens the phone's own dialer
// with the number I typed on that person's page, or the one in my contacts; the app itself calls no one. Without a number the button shows what they
// wrote to me, when there are kind words of theirs, and adding a number is a small link for a good day. Below, my
// other notes and lines, and the way to write them.

import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { dayInWords } from '../../../core/about.ts';
import { hardDay } from '../../../core/hardday.ts';
import { calledMe, myName } from '../../../core/me.ts';
import { saidUnder } from '../../../core/mine.ts';
import { keepTheirWords, outOfCare } from '../../../core/people.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { pairs } from '../../../core/twin.ts';
import { young } from '../../../core/young.ts';
import { CallButton } from '../../../ui/Call';
import { Reach } from '../../../ui/ask/Reach';
import { goTo } from '../../../ui/go';
import { asHeader, Button, Card, Label, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useAbout } from '../../../ui/me/about';
import { BIG, FirstPerson, OtherPeople } from '../../../ui/me/hard';

const pageOf = (name: string) => goTo({ pathname: '/person/[name]', params: { name } });

export default function HardDay() {
  const { source, me, files, life, myNameTyped, mine, today } = useLife();
  const { drafts } = useAbout();
  const name = source === 'sample' ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
  const day = useMemo(() => hardDay(life, mine, today, drafts, files.phones, (name) => young(files, name)), [life, files, mine, today, drafts]);
  const hasNotes = saidUnder(mine, 'self:').length > 0;
  const { first } = day;
  // whether someone I can't call from here has written something kind to me: it reads our chat, so just after the page shows
  const asks = first && !first.phone ? first.name : null;
  const [kind, setKind] = useState<{ who: string; has: boolean } | null>(null);
  useEffect(() => {
    if (!asks) return undefined;
    const wait = setTimeout(() => setKind({ who: asks, has: outOfCare(keepTheirWords(pairs(files), { name: asks, group: false }), mine).length > 0 }), 0);
    return () => clearTimeout(wait);
  }, [asks, files, mine]);
  const words = kind?.who === asks ? kind?.has : undefined;

  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: 'A hard day' }} />
      <View style={{ gap: 4 }}>
        {name ? <T kind="title" header>{`I'm ${calledMe(source === 'sample' ? '' : myNameTyped, name, files.me)}`}</T> : null}
        <T style={BIG}>{`Today is ${dayInWords(today)}`}</T>
        {day.home ? <T style={BIG}>{asHeader(day.home)}</T> : null}
      </View>

      {/* how to reach a person now, when it is more than a hard day (ui/ask/Help.tsx): on every phone it is there without scrolling */}
      <Button title="I need urgent help" icon="phone" kind="outline" onPress={() => goTo('/help')} />

      {day.note ? (
        <Card tint="note" style={{ gap: 6 }}>
          <Label>My note to myself</Label>
          <T style={BIG}>{day.note}</T>
        </Card>
      ) : null}

      {first ? (
        <Card style={{ gap: 14 }}>
          <FirstPerson person={first} onOpen={() => pageOf(first.name)} />
          {first.phone ? (
            <CallButton name={first.shown} number={first.phone} />
          ) : words === undefined ? (
            <View style={styles.wait} />
          ) : words ? (
            <Button title={`See what ${first.shown} wrote to me`} kind="plain" onPress={() => goTo({ pathname: '/person/[name]', params: { name: first.name, words: '1' } })} />
          ) : null}
          {day.addNumber ? <Button title={`Add a number for ${day.addNumber.shown}`} icon="phone" kind="quiet" onPress={() => goTo({ pathname: '/person/[name]', params: { name: first.name, number: '1' } })} /> : null}
        </Card>
      ) : null}
      <OtherPeople people={day.others} remembered={day.remembered} onOpen={pageOf} />
      <Reach />

      {life?.years.length ? <Button title="Show me something good" icon="heart" kind="plain" onPress={() => goTo('/good')} /> : null}

      {day.more.length ? (
        <View style={styles.more}>
          {day.more.map((words) => (
            <Card key={words} tint="note">
              <T style={BIG}>{words}</T>
            </Card>
          ))}
        </View>
      ) : null}

      {/* for a good day, small and last: what this page can still get from me */}
      <View style={styles.more}>
        {hasNotes ? null : (
          <T kind="small" soft>
            On a good day I can write a few words here for a day like this one.
          </T>
        )}
        <Button title={hasNotes ? 'Change my notes' : 'Write a note to myself'} kind="quiet" onPress={() => goTo('/self')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  more: { gap: 12, marginTop: 10 },
  wait: { minHeight: 50 }, // the button's place, so nothing moves when it comes
});
