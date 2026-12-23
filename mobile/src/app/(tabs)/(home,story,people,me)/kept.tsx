// What Selfkeeper keeps, and privacy: what is sent (nothing) and what my phone's own backup does with it, in the same
// sentence as the introduction; who can read it (anyone who can open my phone, unless I turn on the lock); and whose
// words are in it (other people's too). Then everything it has read, a kind to a line with its months and where it came
// from (closed until asked for), what it left out and why, how it works out places, and the introduction again. Opened
// from Me.

import { useMemo, type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { keptKinds, keptTotal, leftOutLines, staysWords } from '../../../core/me.ts';
import { building } from '../../../core/progress.ts';
import { android } from '../../../ui/device';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, IconTile, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Fold, Section, useLargeText } from '../../../ui/me/parts';
import { useColors, type Hue } from '../../../ui/theme';

export default function Kept() {
  const { life, usesPhotos, checklist, locked, phone, source } = useLife();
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
        <Step icon="archive" tint="book" title="Where my life is kept" large={large}>
          <T kind="small">{staysWords(android)}</T>
          {phone.on.health && source === 'mine' ? <T kind="small">What comes from Health on this phone is left out of that copy.</T> : null}
          <T kind="small">No account, no ads and no tracking.</T>
          <T kind="small" soft>
            {android
              ? 'To check the backup: Settings, then Google, then Backup.'
              : 'To check the backup: Settings, then my name at the top, then iCloud, then iCloud Backup.'}
          </T>
        </Step>
        <Step icon="lock" tint="place" title="Anyone who can open my phone can read this" large={large}>
          <T kind="small">
            {locked ? 'The lock is on: Selfkeeper asks for me before it opens.' : 'There is a lock in Settings. With it on, Selfkeeper asks for me before it opens.'}
          </T>
          {locked ? null : <Button title="Open Settings" kind="quiet" onPress={() => goTo('/settings')} />}
        </Step>
        <Step icon="people" tint="people" title="Other people's words are here too" large={large}>
          <T kind="small">My chats hold what others wrote to me, with their names. I think of them before I show this to anyone.</T>
        </Step>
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
          detail="What Selfkeeper knows, how it works, and that I decide"
          onPress={() => goTo('/intro')}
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

/** One thing to know, with its icon; with large text the words get the whole width. */
function Step({ icon, tint, title, large, children }: { icon: IconName; tint: Hue; title: string; large: boolean; children: ReactNode }) {
  return (
    <View style={styles.step}>
      {large ? null : <IconTile name={icon} tint={tint} />}
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="subheading" header>
          {title}
        </T>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  kind: { gap: 1, paddingVertical: 9 },
});
