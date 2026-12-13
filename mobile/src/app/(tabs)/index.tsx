// My life: the first screen, in order. A field to ask a question, this day in other years, the three things about
// me (my life so far, how I think, my twin), then every year as one line that opens it. Words only: photos wait inside
// the years and months, where they belong.

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { count, thousands } from '../../core/dates.ts';
import type { YearView } from '../../core/life.ts';
import { lifeSoFar, onThisDay, type Moment } from '../../core/moments.ts';
import { SAMPLE_PERSON } from '../../core/sample.ts';
import { choosePhotos } from '../../data/photos';
import { Button, Card, Group, Icon, IconTile, Label, Pill, Row, Screen, Segmented, T, Title, type IconName } from '../../ui/kit';
import { useLife } from '../../ui/LifeContext';
import { yearFacts } from '../../ui/parts';
import { Loading } from '../../ui/start';
import { useColors, type Hue } from '../../ui/theme';

export default function MyLife() {
  const { life, today, source, access, usesPhotos, startWithPhotos, canReadPhotos, readAgain, importing, photos, newestFirst, changePrefs } =
    useLife();
  const sofar = useMemo(() => (life ? lifeSoFar(life, photos) : null), [life, photos]);
  const days = useMemo(() => (life ? onThisDay(life, today) : []), [life, today]);
  if (!life) return <Loading />;
  const sample = source === 'sample';
  const years = newestFirst ? [...life.years].reverse() : life.years;
  return (
    <Screen tab>
      <Title
        title={sample ? `${SAMPLE_PERSON.split(' ')[0]}'s life` : 'My life'}
        sub={sofar ? [sofar.span, life.photos ? count(life.photos, 'photo') : ''].filter(Boolean).join(' · ') : undefined}
      >
        <Pill title="Note" icon="plus" label="Add a note: a moment, or a plan" onPress={() => router.push('/note')} />
      </Title>
      <AskBar />

      {sample ? (
        <Card tint="accent" style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <IconTile name="ai" tint="people" />
          <View style={{ flex: 1, gap: 10 }}>
            <T kind="small">
              This is {SAMPLE_PERSON}, a made-up person. Tap a year, then a month. Notes you add here are only for trying
              things out.
            </T>
            {canReadPhotos ? <Button title="Start my own life" icon="camera" onPress={startWithPhotos} /> : null}
          </View>
        </Card>
      ) : null}
      {!sample && usesPhotos && access === 'limited' ? (
        <Card tint="note">
          <T kind="small">
            Selfkeeper sees only the photos you picked. To see your whole life, allow all photos in Settings, under
            Selfkeeper → Photos.
          </T>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            <Button title="Open Settings" kind="plain" onPress={() => Linking.openSettings()} />
            <Button title="Pick photos" kind="plain" onPress={() => choosePhotos().then(readAgain)} />
          </View>
        </Card>
      ) : null}
      {importing ? (
        <Card tint="note">
          <T kind="small">
            Reading {importing.label}
            {importing.total ? ` · ${thousands(importing.done)} of ${thousands(importing.total)} files` : '…'}
          </T>
        </Card>
      ) : null}

      {days.length ? <OnThisDay days={days} /> : null}

      <Label>About me</Label>
      <Group>
        {sofar ? (
          <Row
            icon="past"
            tint="time"
            title="My life so far"
            detail={sofar.facts.slice(0, 3).join(' · ')}
            onPress={() => router.push('/sofar')}
          />
        ) : null}
        <Row icon="diary" tint="note" title="How I think" detail="My big choices and what matters to me" onPress={() => router.push('/think')} />
        <Row icon="message" tint="post" title="My twin" detail="Answers a message the way I would" onPress={() => router.push('/twin')} last />
      </Group>

      {!sample && !usesPhotos && canReadPhotos ? (
        <Card>
          <T kind="subheading">Add your photos</T>
          <T kind="small" soft>
            Photos show where you were each month, your trips and your homes. Selfkeeper reads only their day and place.
          </T>
          <Button title="Use my photos" icon="camera" kind="plain" onPress={startWithPhotos} />
        </Card>
      ) : null}

      {life.years.length === 0 ? (
        <Card>
          <T kind="subheading">Nothing with a date yet</T>
          <T kind="small" soft>
            Add your chats, posts and music, or write a note of your own. Your timeline starts with the first thing that has
            a date.
          </T>
          <Button title="Add chats, posts and music" icon="download" kind="plain" onPress={() => router.push('/more')} />
        </Card>
      ) : (
        <>
          <View style={styles.years}>
            <Label>Year by year</Label>
            <Segmented
              value={newestFirst}
              onChange={(value) => changePrefs({ newestFirst: value })}
              options={[
                { title: 'Oldest first', value: false },
                { title: 'Newest first', value: true },
              ]}
            />
          </View>
          <Group>
            {years.map((year, i) => (
              <YearRow key={year.year} year={year} last={i === years.length - 1} />
            ))}
          </Group>
        </>
      )}
    </Screen>
  );
}

/** A diary line stays folded on the first screen, and opens in its month: personal text waits until it's asked for. */
const shown = (moment: Moment) => (moment.kind === 'diary' ? 'From my diary' : moment.text);

/** The way into Ask: a field that says what it's for, at the top, where Photos and Journal keep their search. */
function AskBar() {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ask about my life"
      accessibilityHint="Opens a screen to ask a question about your life"
      onPress={() => router.push('/ask')}
      style={({ pressed }) => [styles.ask, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow, opacity: pressed ? 0.85 : 1 }]}
    >
      <Icon name="search" size={18} color={c.accent} />
      <T soft style={{ flex: 1 }} lines={1}>
        Ask about my life
      </T>
    </Pressable>
  );
}

const ICONS: Record<string, [IconName, Hue]> = {
  trip: ['trip', 'trip'],
  note: ['note', 'note'],
  first: ['message', 'people'],
  post: ['post', 'post'],
  book: ['book', 'book'],
  calendar: ['calendar', 'calendar'],
  diary: ['diary', 'note'],
  photos: ['photo', 'photo'],
};

/** This day in other years, one line each: how long ago and what happened. A line opens its month. */
function OnThisDay({ days }: { days: ReturnType<typeof onThisDay> }) {
  const [all, setAll] = useState(false);
  const list = all ? days : days.slice(0, 3);
  return (
    <>
      <Label>On this day</Label>
      <Group>
        {list.map((day, i) => {
          const words = day.moments.filter((m) => m.kind !== 'photos');
          const shots = day.moments.find((m) => m.kind === 'photos')?.photoIds ?? [];
          const [icon, tint] = ICONS[words[0]?.kind ?? 'photos'] ?? ['past', 'plain'];
          return (
            <Row
              key={day.day}
              icon={icon}
              tint={tint}
              title={`${count(day.yearsAgo, 'year')} ago`}
              detail={words.length ? shown(words[0]) : `${count(shots.length, 'photo')} · ${day.day.slice(0, 4)}`}
              onPress={() => router.push(`/month/${day.day.slice(0, 7)}`)}
              last={i === list.length - 1}
            />
          );
        })}
      </Group>
      {days.length > 3 ? <Button title={all ? 'Show fewer' : `Show ${days.length - 3} more`} kind="quiet" onPress={() => setAll(!all)} /> : null}
    </>
  );
}

/** A year as one line: the year, where home was, and what it holds. It opens the year. */
function YearRow({ year, last }: { year: YearView; last: boolean }) {
  const c = useColors();
  const facts = yearFacts(year);
  const first = year.yearNotes.length ? year.yearNotes.map((n) => n.title).join(' · ') : year.home;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${year.year}. ${first ?? ''}. ${facts}`}
      accessibilityHint="Opens that year"
      onPress={() => router.push(`/year/${year.year}`)}
      style={({ pressed }) => [styles.year, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <T kind="heading" style={styles.number}>
        {year.year}
      </T>
      <View style={[styles.yearWords, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <View style={{ flex: 1, gap: 2 }}>
          {first ? <T lines={2}>{first}</T> : null}
          {facts ? (
            <T kind="tiny" soft>
              {facts}
            </T>
          ) : null}
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 13 },
  years: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 6 },
  year: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16 },
  number: { width: 66, fontVariant: ['tabular-nums'] },
  yearWords: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingRight: 16, minHeight: 58 },
});
