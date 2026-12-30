// What Selfkeeper keeps, and privacy: what is sent (nothing) and what my phone's own backup does with it, in the same
// sentence as the introduction; who can read it (anyone who can open my phone, unless I turn on the lock); and whose
// words are in it (other people's too). Then everything it has read, a kind to a line with its months and where it came
// from (closed until asked for), what it left out and why, how it works out places, and the introduction again. Opened
// from Me.

import { useMemo, useState, type ReactNode } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { keptKinds, keptTotal, leftOutLines, myName, staysWords } from '../../../core/me.ts';
import { ownRecords } from '../../../core/mywords.ts';
import { building } from '../../../core/progress.ts';
import { askLife } from '../../../core/questions.ts';
import { SAMPLE_PERSON } from '../../../core/sample.ts';
import { savedLine, typedFile, typedLine, typedName, typedPrint } from '../../../core/typed.ts';
import { handOver } from '../../../data/typed';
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
          <T kind="small">Free, with no in-app purchases, no ads, no account and no tracking.</T>
          <T kind="small" soft>
            {android
              ? "To check the backup: the phone's own Settings, then Google, then Backup."
              : "To check the backup: the phone's own Settings, then my name at the top, then iCloud, then iCloud Backup."}
          </T>
        </Step>
        <Step icon="lock" tint="place" title="Anyone who can open my phone can read this" large={large}>
          <T kind="small">
            {locked ? 'The lock is on: Selfkeeper asks for me before it opens.' : 'Selfkeeper has a lock, in its own Settings. With it on, it asks for me before it opens.'}
          </T>
          {locked ? null : <Button title="Open Selfkeeper's Settings" kind="quiet" onPress={() => goTo('/settings')} />}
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
      {kinds.length ? (
        <Group>
          <Row icon="trash" tint="plain" title="Take out a chat or a service" detail="It goes from every page and from Ask, and I can bring it back" onPress={() => goTo('/out')} last />
        </Group>
      ) : null}

      <WhatITyped />

      {left.length ? (
        <>
          <Section>Left out</Section>
          <Card>
            <T kind="small" soft>
              What Selfkeeper didn&apos;t read, and why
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
          <T kind="tiny" soft>
            The small model that checks answers is mmarco-mMiniLMv2-L12-H384-v1 (Apache License 2.0), cut to Latin and Cyrillic
            letters. ONNX Runtime by Microsoft (MIT License) runs it.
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
          detail="Its code is open for anyone to check"
          onPress={() => Linking.openURL('https://github.com/claudiakitova/selfkeeper')}
          last
        />
      </Group>
    </Screen>
  );
}

/** My notes, lines and marks as a file of my own: everything else is in files or photos I have already. */
function WhatITyped() {
  const { typed, saved, changePrefs, life, files, me, myNameTyped, source, today } = useLife();
  const last = useMemo(() => savedLine(saved, typed), [saved, typed]);
  const [said, setSaid] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const line = typedLine(typed);
  const keep = async () => {
    setWorking(true);
    setSaid(null);
    try {
      const firsts = new Map((life?.people ?? []).map((person) => [person.name, person.first]));
      const own = ownRecords(typed.mine, askLife(life), (name) => firsts.get(name), today, files);
      const name = source === 'sample' ? SAMPLE_PERSON : myName(myNameTyped ? [myNameTyped] : me, files.me);
      if (await handOver(typedName(today), typedFile(typed, own, name, today))) {
        if (source !== 'sample') changePrefs({ saved: { on: today, print: typedPrint(typed) } });
        setSaid('The file is saved.');
      }
    } catch {
      setSaid('That didn’t work. I try again, or choose another place for it.');
    }
    setWorking(false);
  };
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <T kind="subheading" header>
          What I typed here
        </T>
        <T kind="small">{line ? `${line[0].toUpperCase()}${line.slice(1)}. As a file it opens in any browser, and Selfkeeper on another phone reads it back.` : 'Nothing yet. My notes, lines and marks can be saved as a file from here.'}</T>
        {line ? (
          <T kind="tiny" soft>
            Whoever has the file can read it. My photos and downloads aren&apos;t in it: those are files already.
          </T>
        ) : null}
      </View>
      {line ? <Button title="See and change it" icon="note" kind="outline" onPress={() => goTo('/wrote')} /> : null}
      {line ? <Button title="Save it as a file" icon="share" kind="outline" onPress={() => void keep()} disabled={working} /> : null}
      {last ? (
        <T kind="small" soft>
          {last}
        </T>
      ) : null}
      {said ? (
        <View accessibilityLiveRegion="polite">
          <T kind="small">{said}</T>
        </View>
      ) : null}
    </Card>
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
