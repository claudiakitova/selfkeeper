// What Selfkeeper keeps, and privacy: that nothing leaves the phone, what it has read, what it left out and why, how
// it works out places, and how Selfkeeper works. Opened from Me.

import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';

import { countList } from '../../../core/life.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { Card, Counts, Group, IconTile, Label, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';

export default function Kept() {
  const { life, source } = useLife();
  const [places, setPlaces] = useState(false);
  const sample = source === 'sample';
  const read = life ? countList(new Map([...(life.photos ? [['photos', life.photos] as [string, number]] : []), ...life.read])) : [];
  const left = life ? countList(life.skipped) : [];

  return (
    <Screen padTop={false}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconTile name="lock" tint="book" />
          <T kind="subheading" style={{ flex: 1 }}>
            Nothing leaves this phone
          </T>
        </View>
        <T kind="small">
          Selfkeeper has no account, no ads and no tracking, and sends nothing anywhere. My photos are never copied, changed or
          deleted.
        </T>
        <T kind="small">
          It keeps the day and place of each photo; the text parts of the downloads I add (chats, posts, lists), never their
          photos or videos; and the notes, homes and plans I write. It&apos;s all kept in Selfkeeper on this phone, and goes
          into the phone&apos;s own backup like every app&apos;s data.
        </T>
      </Card>

      <Label>{sample ? `What Selfkeeper read for ${SAMPLE_PERSON.split(' ')[0]}` : 'What Selfkeeper has read'}</Label>
      <Card>
        {read.length ? (
          <Counts items={read} />
        ) : (
          <T kind="small" soft>
            Nothing yet. My photos and downloads show here once they&apos;re read.
          </T>
        )}
      </Card>

      {left.length ? (
        <>
          <Label>Left out</Label>
          <Card>
            <T kind="small" soft>
              Files in my downloads that Selfkeeper didn&apos;t read, and why.
            </T>
            {left.map((line) => (
              <T key={line} kind="small">
                {line.replace(
                  'photos in downloads (Selfkeeper reads the photos on your phone)',
                  'copies of photos inside my downloads. They are not read twice: my photos come from this phone\u2019s library',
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
        <Row icon="info" tint="plain" title="How Selfkeeper works" detail="My digital self, and what's under the hood" onPress={() => router.push('/intro')} />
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
