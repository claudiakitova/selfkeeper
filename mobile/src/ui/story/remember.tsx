// The years I remember, as a page: each year a small label and my own words large under it, each opening the note to
// change it; and at the end one gentle question at a time about a year with nothing: "What do I remember about 1990?".

import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { rememberedNote, type PageYear } from '../../core/chapters.ts';
import { when } from '../../core/dates.ts';
import { goTo } from '../go';
import { Button, Card, Icon, T } from '../kit';
import { newId, useLife } from '../LifeContext';
import { useTyping } from '../me/typing';
import { useColors } from '../theme';
import { OwnRow } from './own';
import { Head } from './rows';

const NOTES = 4; // notes of one year shown on the page; the year's own page has the rest

/** One year I only remember: the year as a small label that opens it, then what I wrote, in my words. */
export function RememberedYear({ year, closed }: { year: PageYear; closed?: string | null }) {
  const c = useColors();
  const own = year.own.slice(0, Math.max(0, NOTES - year.notes.length));
  const more = year.notes.length + year.own.length - Math.min(NOTES, year.notes.length) - own.length;
  // `closed`: my line for a year I keep closed ('' when I wrote none); null or left out when it isn't closed
  const isClosed = closed !== undefined && closed !== null;
  const openYear = () => goTo(`/year/${year.year}`);
  return (
    <View style={{ gap: 6 }}>
      {/* the year takes a tap; a screen reader hears it as a heading, then the arrow as its own button */}
      <Pressable
        accessible={false}
        onPress={openYear}
        style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 2 }}
      >
        <Head>
          <T kind="small" soft style={{ fontWeight: '700', letterSpacing: 0.4 }}>
            {year.year}
          </T>
        </Head>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${year.year}`}
          accessibilityHint={isClosed ? 'Opens the year. It asks me first.' : 'Opens the year'}
          onPress={openYear}
          style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="chevron" size={13} color={c.faint} />
        </Pressable>
      </Pressable>
      {isClosed ? (
        // a year I keep closed shows only my own line for it, if I wrote one
        closed ? <T style={styles.words}>{closed}</T> : null
      ) : (
        year.notes.slice(0, NOTES).map((note) => (
          <Pressable
            key={note.id}
            accessibilityRole="button"
            accessibilityHint="Change this note"
            onPress={() => goTo({ pathname: '/note', params: { id: note.id } })}
            style={({ pressed }) => ({ gap: 2, paddingVertical: 4, minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
          >
            {note.date.length > 4 ? (
              <T kind="tiny" soft>
                {when(note.date)}
              </T>
            ) : null}
            <T style={styles.words}>{note.title}</T>
            {note.note ? <T>{note.note}</T> : null}
          </Pressable>
        ))
      )}
      {isClosed ? null : own.map((one) => <OwnRow key={one.key} own={one} />)}
      {!isClosed && more > 0 ? (
        <Pressable accessibilityRole="button" onPress={openYear} style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {`More from ${year.year}`}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/** One question at a time about a year with nothing; what I write is kept as a note of mine for that year. The next
 * question comes only after I answer or pass this one. */
export function Remember({ years }: { years: string[] }) {
  const [passed, setPassed] = useState<string[]>([]);
  const [saved, setSaved] = useState('');
  const year = years.find((y) => !passed.includes(y));
  if (!year) return null;
  // one card per year, so what I typed about a year is kept for that year (ui/me/typing.ts)
  return <RememberCard key={year} year={year} saved={saved} onKept={setSaved} onPass={() => { setPassed([...passed, year]); setSaved(''); }} />;
}

function RememberCard({ year, saved, onKept, onPass }: { year: string; saved: string; onKept: (year: string) => void; onPass: () => void }) {
  const { saveNote, source } = useLife();
  const c = useColors();
  // what I type is kept if I leave before keeping it, and is there again when I come back to this year
  const { words, setWords, done } = useTyping('remember-typing', year, '', source === 'sample');
  const keep = () => {
    if (!words.trim()) return;
    saveNote({ id: newId(), date: year, ...rememberedNote(words) });
    done();
    setWords('');
    onKept(year);
    AccessibilityInfo.announceForAccessibility(`Kept in ${year}.`);
  };
  return (
    <Card tint="note" style={{ gap: 10, marginTop: 8 }}>
      {saved ? (
        <T kind="small" soft>
          {`Kept in ${saved}.`}
        </T>
      ) : null}
      <Head>
        <T kind="subheading">{`What do I remember about ${year}?`}</T>
      </Head>
      <TextInput
        style={[styles.field, { backgroundColor: c.card, color: c.ink }]}
        value={words}
        onChangeText={setWords}
        placeholder="A few words are enough"
        placeholderTextColor={c.soft}
        multiline
        accessibilityLabel={`What I remember about ${year}`}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <View style={{ flexGrow: 1 }}>
          <Button title="Keep it" onPress={keep} disabled={!words.trim()} />
        </View>
        <View style={{ flexGrow: 1 }}>
          <Button title="Another year" kind="plain" onPress={onPass} />
        </View>
      </View>
    </Card>
  );
}

/** A quiet link to the question page, where what the app can't know is told in my own words: under a chapter with no
 * home known, and under a year with nothing in my words. */
export function TellIt() {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens a question to answer in my own words"
      onPress={() => goTo('/question')}
      style={{ alignSelf: 'flex-start', minHeight: 44, minWidth: 44, paddingHorizontal: 4, justifyContent: 'center' }}
    >
      <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
        Tell it
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  words: { fontSize: 20, lineHeight: 28 },
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 80, textAlignVertical: 'top' },
});
