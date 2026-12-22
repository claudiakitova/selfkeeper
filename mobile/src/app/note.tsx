// A note of my own: a moment in my words, dated by a year, a month or a day. Notes come first in every month, and a
// note on a day inside a trip describes the trip. They are the phone's my_events.csv. A note that came from a file I
// added can be changed or deleted here too: the phone keeps my version instead, and the file stays as it is.
// What I type is kept as a draft (core/note.ts) until I save or clear it, so going back never loses it. After Save the
// screen says so for a moment before it closes.

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';

import { monthTitle, noteDate, SHORT } from '../core/dates.ts';
import { findNote, noteKey } from '../core/life.ts';
import { dateProblem, draftKey, hasWords, savedWhere, withDraft, withoutDraft, type NoteDraft, type NoteDrafts } from '../core/note.ts';
import { forgotten, load, save } from '../data/store';
import { goTo } from '../ui/go';
import { Button, Icon, Screen, T } from '../ui/kit';
import { newId, useLife } from '../ui/LifeContext';
import { Choice, Choices } from '../ui/me/parts';
import { useColors } from '../ui/theme';

const DRAFTS = 'note-drafts';
/** How long "Saved" stays before the screen closes by itself. */
const SAVED_FOR = 1500;

export default function NoteEditor() {
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const { life, notes, saveNote, deleteNote } = useLife();
  const c = useColors();
  // found once: saving a file's note changes the ids of the others
  const [existing] = useState(() => notes.find((n) => n.id === params.id) ?? (life && params.id ? findNote(life, params.id) : undefined));
  // a note from a file gets a note on the phone that stands instead of it
  const mine = () =>
    existing?.fromFile ? { id: newId(), instead: noteKey(existing) } : existing ? { id: existing.id, instead: existing.instead } : { id: newId() };
  const start = existing?.date ?? params.date ?? '';
  // what the note says before I change anything: a draft is kept only when it differs from this
  const [first] = useState<NoteDraft>(() => ({
    year: start.slice(0, 4) || String(new Date().getFullYear()),
    month: start.length >= 7 ? String(Number(start.slice(5, 7))) : '',
    day: start.length === 10 ? String(Number(start.slice(8, 10))) : '',
    title: existing?.title ?? '',
    text: existing?.note ?? '',
  }));
  const [year, setYear] = useState(first.year);
  const [month, setMonth] = useState(first.month);
  const [day, setDay] = useState(first.day);
  const [title, setTitle] = useState(first.title);
  const [text, setText] = useState(first.text);
  const [problem, setProblem] = useState('');
  const [kept, setKept] = useState(false); // the words came back from a draft
  const [saved, setSaved] = useState<string | null>(null); // where the saved note is now: "April 2024"
  const [moved, setMoved] = useState<string | null>(null); // the month or year the note went to, when I changed its date
  const key = draftKey(existing?.id);
  const drafts = useRef<NoteDrafts | null>(null); // null until loaded: nothing is written over drafts not yet read
  const closed = useRef(false); // saved or deleted: no draft after that

  // the draft I left, if there is one
  useEffect(() => {
    let live = true;
    void load<NoteDrafts>(DRAFTS, {}).then((all) => {
      if (!live) return;
      drafts.current = all;
      const draft = all[key];
      if (!draft || !hasWords(draft)) return;
      setYear(draft.year);
      setMonth(draft.month);
      setDay(draft.day);
      setTitle(draft.title);
      setText(draft.text);
      setKept(true);
    });
    return () => {
      live = false;
    };
  }, [key]);

  // what I type is kept a moment after I stop typing, and at once when I leave the screen
  const now = useRef<NoteDraft>(first);
  const lifeNow = useRef(forgotten()); // "Delete everything" since this screen opened: its draft is not written back
  useEffect(() => {
    now.current = { year, month, day, title, text };
  }, [year, month, day, title, text]);
  const keep = useCallback(() => {
    if (!drafts.current || closed.current || lifeNow.current !== forgotten()) return;
    drafts.current = withDraft(drafts.current, key, now.current, first);
    void save(DRAFTS, drafts.current);
  }, [key, first]);
  useEffect(() => {
    const later = setTimeout(keep, 400);
    return () => clearTimeout(later);
  }, [year, month, day, title, text, keep]);
  useEffect(() => keep, [keep]);

  const dropDraft = () => {
    if (!drafts.current || lifeNow.current !== forgotten()) return;
    drafts.current = withoutDraft(drafts.current, key);
    void save(DRAFTS, drafts.current);
  };

  const clear = () => {
    setYear(first.year);
    setMonth(first.month);
    setDay(first.day);
    setTitle(first.title);
    setText(first.text);
    setKept(false);
    setProblem('');
    dropDraft();
  };

  // "Saved" stays a moment, then the screen closes by itself
  useEffect(() => {
    if (!saved) return;
    AccessibilityInfo.announceForAccessibility(`Saved. My note is in ${saved}.`);
    const later = setTimeout(() => router.back(), SAVED_FOR);
    return () => clearTimeout(later);
  }, [saved]);

  const field = [styles.field, { backgroundColor: c.field, color: c.ink }];

  const done = () => {
    const date = noteDate(year, month, day);
    const wrong = dateProblem(year, month, day, Boolean(date));
    if (wrong || !date) {
      setProblem(wrong ?? '');
      return;
    }
    if (!title.trim()) {
      setProblem('Write what happened, in a few words.');
      return;
    }
    closed.current = true;
    saveNote({ ...mine(), date, title: title.trim(), note: text.trim() });
    dropDraft();
    // a note that left the month (or year) I opened it from says where it went, so it doesn't seem to vanish
    const place = (day: string) => day.slice(0, day.length >= 7 ? 7 : 4);
    if (existing && place(existing.date) !== place(date)) setMoved(place(date));
    else setSaved(savedWhere(date));
  };

  const remove = () =>
    Alert.alert('Delete this note?', existing?.title, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          closed.current = true;
          dropDraft();
          if (existing?.fromFile) saveNote({ ...mine(), date: existing.date, title: existing.title, note: existing.note, removed: true });
          else if (existing) deleteNote(existing.id);
          router.back();
        },
      },
    ]);

  if (moved) {
    const name = moved.length === 7 ? monthTitle(moved) : moved;
    const open = () => {
      router.back();
      goTo(moved.length === 7 ? `/month/${moved}` : `/year/${moved}`);
    };
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: 'Saved' }} />
        <Done words="Saved" />
        <T kind="subheading">{`This note is now in ${name}`}</T>
        <T kind="small" soft>
          I changed its date, so it moved from where I opened it.
        </T>
        <Button title={`Open ${name}`} onPress={open} />
        <Button title="Done" kind="plain" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (saved) {
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: 'Saved' }} />
        <Done words="Saved" />
        <T soft>{`My note is in ${saved}.`}</T>
        <Button title="Done" kind="plain" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: existing ? 'Change a note' : 'A note of my own' }} />
      <Screen padTop={false}>
        <T kind="small" soft>
          What happened, in my words: a move, a job, a person, a birth, a loss. My notes come first in each month.
        </T>
        {kept ? (
          <View style={[styles.kept, { backgroundColor: c.note }]}>
            <T kind="small" style={{ flex: 1, minWidth: 160 }}>
              I kept what I wrote last time, before I left this screen.
            </T>
            <Choice title="Clear" label="Clear: drop what I wrote and start again" onPress={clear} />
          </View>
        ) : null}
        <View accessible accessibilityRole="header">
          <T kind="subheading">What happened</T>
        </View>
        <TextInput
          style={field}
          value={title}
          onChangeText={setTitle}
          placeholder="A few words, like: Met Leo"
          placeholderTextColor={c.soft}
          returnKeyType="next"
          accessibilityLabel="What happened"
        />
        <TextInput
          style={[field, { minHeight: 80, textAlignVertical: 'top' }]}
          value={text}
          onChangeText={setText}
          placeholder="More about it, if I like"
          placeholderTextColor={c.soft}
          multiline
          accessibilityLabel="More about it"
        />
        <View accessible accessibilityRole="header">
          <T kind="subheading">When</T>
        </View>
        <T kind="small" soft>
          The year, then the month and the day if I know them.
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <TextInput
            style={[field, { minWidth: 100 }]}
            value={year}
            onChangeText={(v) => setYear(v.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            placeholder="Year"
            placeholderTextColor={c.soft}
            accessibilityLabel="Year"
          />
          <TextInput
            style={[field, { minWidth: 100 }]}
            value={day}
            onChangeText={(v) => setDay(v.replace(/\D/g, '').slice(0, 2))}
            keyboardType="number-pad"
            placeholder="Day"
            placeholderTextColor={c.soft}
            accessibilityLabel="Day of the month, if I know it"
          />
        </View>
        <Choices pick>
          <Choice title="Don't know" label="Month: don't know" on={!month} onPress={() => (setMonth(''), setDay(''))} />
          {SHORT.map((name, i) => (
            <Choice key={name} title={name} label={MONTHS[i]} on={month === String(i + 1)} onPress={() => setMonth(String(i + 1))} />
          ))}
        </Choices>
        {problem ? <T kind="small" style={{ color: c.bad }}>{problem}</T> : null}
        <Button title="Save" onPress={done} />
        <T kind="tiny" soft>
          What I type is kept until I save it, even if I leave this screen.
        </T>
        {existing ? (
          // apart from Save, so a slip of the thumb doesn't reach it; it still asks before deleting
          <View style={{ marginTop: 36, gap: 4, alignItems: 'center' }}>
            <Button title="Delete this note" kind="quiet" onPress={remove} />
            <T kind="tiny" soft>
              It asks me once more before deleting.
            </T>
          </View>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

/** "Saved", with a check mark, at the top of the screen that follows Save. */
function Done({ words }: { words: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityRole="header" accessibilityLabel={words}>
      <Icon name="check" size={22} color={c.accent} />
      <T kind="heading">{words}</T>
    </View>
  );
}

/** The months' full names, for a screen reader: "March", not "Mar". */
const MONTHS = SHORT.map((_, i) => monthTitle(`2000-${String(i + 1).padStart(2, '0')}`).slice(0, -5));

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
  kept: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12 },
});
