// What Selfkeeper keeps, and privacy: that nothing leaves the phone and where its backup goes, then everything it has
// read (closed until asked for), what it left out and why, how it works out places, and how Selfkeeper works. Opened
// from Me.

import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { count } from '../../../core/dates.ts';
import { countList } from '../../../core/life.ts';
import type { Counter } from '../../../core/readers.ts';
import { Card, Counts, Group, IconTile, Label, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Fold } from '../../../ui/me/parts';

/** The counts whose name says they were left out ("retweets left out") belong with what was left out, not what was read. */
const leftOut = (what: string) => what.endsWith(' left out');

export default function Kept() {
  const { life } = useLife();
  const [places, setPlaces] = useState(false);
  const all: Counter = new Map([...(life?.photos ? [['photos', life.photos] as [string, number]] : []), ...(life?.read ?? [])]);
  const read = countList(new Map([...all].filter(([what]) => !leftOut(what))));
  const left = [...countList(new Map([...all].filter(([what]) => leftOut(what)))), ...(life ? countList(life.skipped) : [])];

  return (
    <Screen padTop={false}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconTile name="lock" tint="book" />
          <T kind="subheading" style={{ flex: 1 }}>
            Nothing leaves this phone
          </T>
        </View>
        <T kind="small">Selfkeeper sends nothing anywhere: it has no account, no ads and no tracking.</T>
        <T kind="small">
          Like every app&apos;s data, what it keeps is part of this phone&apos;s own backup. That goes wherever I set my
          phone&apos;s backup to go (iCloud or Google, if I turned that on) and nowhere else.
        </T>
      </Card>

      <Label>My data</Label>
      <Fold icon="archive" tint="work" title="Everything Selfkeeper has read" detail={read.length ? count(read.length, 'kind of thing', 'kinds of things') : 'Nothing yet'}>
        <Card>
          {read.length ? (
            <Counts items={read} />
          ) : (
            <T kind="small" soft>
              Nothing yet. My photos and downloads show here once they&apos;re read.
            </T>
          )}
        </Card>
      </Fold>

      {left.length ? (
        <>
          <Label>Left out</Label>
          <Card>
            <T kind="small" soft>
              What Selfkeeper didn&apos;t read, and why.
            </T>
            {left.map((line) => (
              <T key={line} kind="small">
                {line
                  .replace(/^(\S+) retweets? left out$/, '$1 retweets: other people’s words, so not mine')
                  .replace(
                    'photos in downloads (Selfkeeper reads the photos on your phone)',
                    'copies of photos inside my downloads. They are not read twice: my photos come from this phone’s library',
                  )}
              </T>
            ))}
          </Card>
        </>
      ) : null}

      <Group>
        <Row icon="map" tint="place" title="How it works out places" onPress={() => setPlaces(!places)} last={!places} />
        {places ? (
          <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 8 }}>
            <T kind="small">
              A photo&apos;s place is named after the town that best explains it, from a list of every town with more than
              15,000 people. Home is the town my photos keep coming back to, month after month. A new town becomes home after
              about three months there; shorter stays somewhere else are trips. Towns within 30 km of home count as home, so a
              day in the next town isn&apos;t a trip. If home is wrong, I can say where I lived under Places, and that wins.
            </T>
            <T kind="tiny" soft>
              Town names from GeoNames (geonames.org), CC BY 4.0.
            </T>
          </View>
        ) : null}
        <Row
          icon="info"
          tint="plain"
          title="How Selfkeeper works"
          detail="What it keeps from my photos and downloads, and what's under the hood"
          onPress={() => router.push('/intro')}
        />
        <Row
          icon="code"
          tint="plain"
          title="Selfkeeper on GitHub"
          detail="Free and open source: anyone can check it"
          onPress={() => Linking.openURL('https://github.com/claudiakitova/selfkeeper')}
          last
        />
      </Group>
    </Screen>
  );
}
