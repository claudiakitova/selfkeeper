// What Selfkeeper keeps, and privacy: in two steps, what Selfkeeper sends (nothing) and what my phone's own backup does
// with it, then everything it has read, a kind to a line with its months and where it came from (closed until asked
// for), what it left out and why, how it works out places, and the introduction again. Opened from Me.

import { router } from 'expo-router';
import { useMemo } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { keptKinds, keptTotal, leftOutLines } from '../../../core/me.ts';
import { building } from '../../../core/progress.ts';
import { android } from '../../../ui/device';
import { Card, Group, IconTile, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Fold, Section, useLargeText } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

export default function Kept() {
  const { life, usesPhotos, checklist } = useLife();
  const c = useColors();
  const large = useLargeText(); // with large text the words get the whole width
  const kinds = useMemo(() => (life ? keptKinds(life) : []), [life]);
  const services = useMemo(
    () => building(life?.read ?? new Map(), usesPhotos, checklist).parts.filter((part) => part.id !== 'photos' && part.state === 'in').length,
    [life, usesPhotos, checklist],
  );
  const left = life ? leftOutLines(life.read, life.skipped) : [];

  return (
    <Screen padTop={false}>
      <Card>
        <View style={styles.step}>
          {large ? null : <IconTile name="lock" tint="book" />}
          <View style={{ flex: 1, gap: 2 }}>
            <View accessible accessibilityRole="header">
              <T kind="subheading">Selfkeeper sends nothing</T>
            </View>
            <T kind="small">It has no account, no ads and no tracking. What it reads and keeps stays on this phone.</T>
          </View>
        </View>
        <View style={styles.step}>
          {large ? null : <IconTile name="archive" tint="plain" />}
          <View style={{ flex: 1, gap: 2 }}>
            <View accessible accessibilityRole="header">
              <T kind="subheading">My phone&apos;s backup copies it</T>
            </View>
            <T kind="small">
              {`My phone backs up its apps, Selfkeeper too, to wherever I set its backup to go: ${android ? 'Google' : 'iCloud'}, or nowhere if backup is off. Selfkeeper doesn't choose this; my phone does.`}
            </T>
            <T kind="small" soft>
              {android
                ? 'To check: Settings, then Google, then Backup.'
                : 'To check: Settings, then my name at the top, then iCloud, then iCloud Backup.'}
            </T>
          </View>
        </View>
      </Card>

      <Section>My data</Section>
      <Fold icon="archive" tint="work" title="Everything Selfkeeper has read" detail={keptTotal(kinds, services)}>
        <Card style={{ gap: 0, paddingVertical: 6 }}>
          {kinds.length ? (
            kinds.map((kind, i) => (
              <View
                key={kind.what}
                accessible
                accessibilityLabel={`${kind.line}. ${kind.from}`}
                style={[styles.kind, { borderBottomWidth: i === kinds.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
              >
                <T kind="small">{kind.line}</T>
                <T kind="tiny" soft>
                  {kind.from}
                </T>
              </View>
            ))
          ) : (
            <T kind="small" soft>
              Nothing yet. My photos and downloads show here once they&apos;re read.
            </T>
          )}
        </Card>
      </Fold>

      {left.length ? (
        <>
          <Section>Left out</Section>
          <Card>
            <T kind="small" soft>
              What Selfkeeper didn&apos;t read, and why.
            </T>
            {left.map((line) => (
              <T key={line} kind="small">
                {line}
              </T>
            ))}
          </Card>
        </>
      ) : null}

      <Fold icon="map" tint="place" title="How it works out places">
        <Card>
          <T kind="small">
            A photo&apos;s place is named after the town that best explains it, from a list of every town with more than
            15,000 people. Home is the town my photos keep coming back to, month after month. A new town becomes home after
            about three months there; shorter stays somewhere else are trips. Towns within 30 km of home count as home, so a
            day in the next town isn&apos;t a trip. If home is wrong, I can say where I lived under Places, and that wins.
          </T>
          <T kind="tiny" soft>
            Town names from GeoNames (geonames.org), CC BY 4.0.
          </T>
        </Card>
      </Fold>

      <Group>
        <Row
          icon="info"
          tint="plain"
          title="The introduction, again"
          detail="Six short pages on what Selfkeeper knows, how it works and what stays mine"
          onPress={() => router.push('/intro')}
        />
        <Row
          icon="lock"
          tint="book"
          title="Privacy policy"
          detail="Opens selfkeeper.app in my browser"
          onPress={() => Linking.openURL('https://selfkeeper.app/privacy/')}
        />
        <Row
          icon="code"
          tint="plain"
          title="Selfkeeper on GitHub"
          detail="Free, and its code is open for anyone to check"
          onPress={() => Linking.openURL('https://github.com/claudiakitova/selfkeeper')}
          last
        />
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  kind: { gap: 1, paddingVertical: 9 },
});
