// A hard day: one calm page in large type with nothing to type and no numbers. Who I am (my About me lines, my own
// words first), today's date in words, something good to look at (one button), my people with what each is to me when
// I wrote it, and my notes to myself. Each person opens their page; nothing here calls or sends anything (the life has no phone
// numbers, and Selfkeeper sends nothing). Large type that still wraps; one tap back.

import { Stack } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { dayInWords, firstName, hardDayPeople, mineFirst } from '../../../core/about.ts';
import { myName } from '../../../core/me.ts';
import { saidUnder } from '../../../core/mine.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { goTo } from '../../../ui/go';
import { Avatar, Button, Card, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useAbout } from '../../../ui/me/about';
import { useColors } from '../../../ui/theme';

/** Larger than the screen's usual body, and never bold: easy to read when reading is hard. */
const BIG = { fontSize: 24, lineHeight: 33 };

export default function HardDay() {
  const { source, me, files, myNameTyped, mine, today } = useLife();
  const c = useColors();
  const { drafts, lines } = useAbout(true); // no one I said has died is named on a hard day
  const name = source === 'sample' ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
  const people = useMemo(() => hardDayPeople(mine, drafts.people?.people ?? []), [mine, drafts]);
  const notes = useMemo(() => saidUnder(mine, 'self:'), [mine]);

  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: 'A hard day' }} />
      {name ? <T kind="title" header>{`I'm ${firstName(name)}.`}</T> : null}
      <T style={BIG}>{`Today is ${dayInWords(today)}.`}</T>

      {lines.length ? (
        <View style={styles.part}>
          {mineFirst(lines).map((line) => (
            <T key={line.slot} style={BIG}>
              {line.text}
            </T>
          ))}
        </View>
      ) : null}

      <Button title="Something good" icon="heart" onPress={() => goTo('/good')} />

      {people.length ? (
        <View style={styles.part}>
          <T kind="heading" header>
            My people
          </T>
          {people.map((person) => (
            <Card key={person.name}>
              <View style={styles.person}>
                <Avatar name={person.shown} size={52} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T style={[BIG, { fontWeight: '600' }]}>{person.shown}</T>
                  {person.is ? <T style={{ fontSize: 20, lineHeight: 28 }}>{person.is}</T> : null}
                </View>
              </View>
              <Button
                title={`Open ${person.shown}'s page`}
                kind="plain"
                onPress={() => goTo({ pathname: '/person/[name]', params: { name: person.name } })}
              />
            </Card>
          ))}
        </View>
      ) : null}

      <View style={styles.part}>
        <T kind="heading" header>
          Notes to myself
        </T>
        {notes.length ? (
          notes.map(([id, words]) => (
            <Card key={id} tint="note">
              <T style={BIG}>{words}</T>
            </Card>
          ))
        ) : (
          <>
            <T style={{ fontSize: 20, lineHeight: 28, color: c.soft }}>
              On a good day I can write a few words here for a day like this one.
            </T>
            <Button title="Notes to myself" kind="quiet" onPress={() => goTo('/self')} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  part: { gap: 12, marginTop: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
});
