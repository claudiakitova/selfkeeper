// A note of my own: a moment in my words, dated by a year, a month or a day. Notes come first in every month, and a
// note on a day inside a trip describes the trip. They are the phone's my_events.csv. A note that came from a file I
// added can be changed or deleted here too: the phone keeps my version instead, and the file stays as it is.
// What I type is kept as a draft (core/note.ts) until I save or clear it, so going back never loses it. After Save the
// screen says so for a moment before it closes. A new note starts with today's date, or with the day, month or year it
// was opened for (core/note.ts: startDate, changedDate).

import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, StyleSheet, TextInput, View } from 'react-native';

import { monthTitle, noteDate, SHORT } from '../core/dates.ts';
import { findNote, noteKey, type Person } from '../core/life.ts';
import { birthdayProblem, birthdayYear, changedDate, dateProblem, draftKey, hasWords, NEEDS_ANSWER, noteWords, onlyAsks, savedWhere, startDate, withDraft, withoutDraft, type NoteDraft, type NoteDrafts } from '../core/note.ts';
import { meantBy, wroteTheyDied } from '../core/over.ts';
import { deathIn } from '../core/whose.ts';
import { asksGone, isGone } from '../core/people.ts';
import { savedByMe } from '../core/planned.ts';
import { canBefore, dropReminder, remindId, reminderOf, setReminder } from '../core/remind.ts';
import { SAMPLE_PERSON } from '../core/sample.ts';
import { birthdayTitle, saysBirthday } from '../core/writedown.ts';
import { canRemind } from '../data/remind';
import { forgotten, load, save } from '../data/store';
import { HelpAfter, useNeedsHelp } from '../ui/ask/HelpAfter';
import { goTo } from '../ui/go';
import { Button, Icon, MadeUp, Screen, T } from '../ui/kit';
import { newId, useLife } from '../ui/LifeContext';
import { Choice, Choices } from '../ui/me/parts';
import { hourNow, NOTHING_CHOSEN, RemindChoice, type Chosen } from '../ui/me/remind';
import { AskGone } from '../ui/people/parts';
import { Problem } from '../ui/story/when';
import { useColors } from '../ui/theme';

const DRAFTS = 'note-drafts';
/** How long "Saved" stays before the screen closes by itself. */
const SAVED_FOR = 1500;

export default function NoteEditor() {
  const params = useLocalSearchParams<{ id?: string; date?: string; title?: string; text?: string; birthday?: string; asked?: string; when?: string }>();
  const { life, notes, saveNote, deleteNote, today, source, mine: said, setMine } = useLife();
  const c = useColors();
  // found once: saving a file's note changes the ids of the others
  const [existing] = useState(() => notes.find((n) => n.id === params.id) ?? (life && params.id ? findNote(life, params.id) : undefined));
  // a note from a file gets a note on the phone that stands instead of it
  const mine = () =>
    existing?.fromFile ? { id: newId(), instead: noteKey(existing) } : existing ? { id: existing.id, instead: existing.instead } : { id: newId() };
  // what the note says before I change anything: a draft is kept only when it differs from this
  const [first] = useState<NoteDraft>(() => ({
    ...startDate(existing?.date ?? params.date ?? '', today, !existing && params.when === '1'),
    title: existing?.title ?? params.title ?? '',
    text: existing?.note ?? params.text ?? '',
  }));
  const birthday = !existing && params.birthday === '1';
  const given = birthday || (!existing && !!params.title); // a note sent here from Notes (shared.tsx), or begun in Ask, on a person's page or in My 2027
  const question = given && params.asked === '1' && params.when !== '1' ? first.title.trim() : null; // a question about when is answered by the date
  const [year, setYear] = useState(first.year);
  const [month, setMonth] = useState(first.month);
  const [day, setDay] = useState(first.day);
  const [title, setTitle] = useState(first.title);
  const [text, setText] = useState(first.text);
  const [problem, setProblem] = useState<{ at: 'title' | 'date'; words: string } | null>(null);
  // today is only where a new note starts; another year or month I give drops the rest of it
  const guess = existing || params.date || !first.year ? null : first;
  const changeDate = (part: Partial<Pick<NoteDraft, 'year' | 'month' | 'day'>>) => {
    const next = changedDate({ year, month, day }, part, guess);
    setYear(next.year);
    setMonth(next.month);
    setDay(next.day);
    setProblem(null); // what was wrong is being fixed
  };
  // a plan with a day can have a reminder; what I choose here is kept with Save, under the plan's own id
  const planKey = (id: string) => `plan ${id}`;
  const [had] = useState(() => (existing ? reminderOf(said, planKey(existing.id)) : null));
  const [remind, setRemind] = useState<Chosen>(had ?? NOTHING_CHOSEN);
  const [kept, setKept] = useState(false); // the words came back from a draft
  const [saved, setSaved] = useState<string | null>(null); // where the saved note is now: "April 2024"
  const [moved, setMoved] = useState<string | null>(null); // the month or year the note went to, when I changed its date
  const key = draftKey(given ? 'sent' : existing?.id);
  const drafts = useRef<NoteDrafts | null>(null); // null until loaded: nothing is written over drafts not yet read
  const closed = useRef(false); // saved or deleted: no draft after that

  // the draft I left, if there is one
  useEffect(() => {
    let live = true;
    void load<NoteDrafts>(DRAFTS, {}).then((all) => {
      if (!live) return;
      drafts.current = all;
      const draft = given && all[key]?.title !== first.title ? null : all[key]; // what was sent just now, not what was sent before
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
  }, [key, given, first]);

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
    setProblem(null);
    dropDraft();
  };

  // back to where I came from; opened by a link, with nothing behind it, to My story
  const left = useRef(false); // once: "Done" tapped just as the screen closes by itself doesn't go back twice
  const close = () => {
    if (left.current) return;
    left.current = true;
    if (router.canGoBack()) router.back();
    else router.replace('/(story)/story');
  };

  // "Saved" stays a moment, then the screen closes by itself, unless the ways to reach a person now stand on it: only about these days,
  // a memory from years ago is a memory
  const says = `${title}\n${text}`;
  const heavy = useNeedsHelp(says) && (noteDate(year, month, day) ?? '') >= today.slice(0, (noteDate(year, month, day) ?? '').length <= 4 ? 4 : 7);
  // "Dad died" names nobody, and one of my people is my dad: the screen stays and asks whether it was him, as his page does. In the
  // first days the ways to reach a person stand here instead, and only his page asks
  const written = noteDate(year, month, day);
  const found = saved && !heavy && !had && written && deathIn(says) ? meantBy(life?.people ?? [], said, written) : null;
  const [meant, setMeant] = useState<Person | null>(null);
  if (found && !meant && asksGone(said, found.name, today)) setMeant(found);
  useEffect(() => {
    if (!saved) return;
    AccessibilityInfo.announceForAccessibility(`Saved. My note is in ${saved}.`);
    if (heavy || meant) return;
    const later = setTimeout(close, SAVED_FOR);
    return () => clearTimeout(later);
  }, [saved, heavy, meant]);

  const field = [styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }];

  // a day still to come makes it a plan; while the date is being typed, the one it was opened with counts
  const say = noteWords(noteDate(year, month, day) ?? existing?.date ?? params.date ?? null, today, birthday);
  const whole = noteDate(year, month, day);
  const planDay = whole?.length === 10 && !dateProblem(year, month, day, true, today) ? whole : null;
  const done = () => {
    const date = noteDate(birthday ? birthdayYear(month, day, today) : year, month, day);
    // "Leo" is enough for a birthday, and what isn't read as one would never come up
    const called = birthday && title !== first.title ? birthdayTitle(title) : title.trim();
    if (!called || (birthday && !saysBirthday(called, life?.people ?? []))) return setProblem({ at: 'title', words: say.missing });
    if (onlyAsks(question, title, text)) return setProblem({ at: 'title', words: NEEDS_ANSWER });
    const wrong = birthday ? (date?.length === 10 ? null : birthdayProblem(month, day)) : dateProblem(year, month, day, Boolean(date), today);
    if (wrong || !date) return setProblem({ at: 'date', words: wrong ?? '' });
    closed.current = true;
    const own = mine();
    saveNote(savedByMe(existing, { ...own, date, title: called, note: text.trim() }, today));
    if (had && existing) keepAll(dropReminder(remindId(planKey(existing.id))));
    if (canRemind && !birthday && date.length === 10) keepAll(setReminder({ key: planKey(own.id), day: date }, remind.before.filter((one) => canBefore(date, hourNow(today)).includes(one)), remind.shown === true));
    dropDraft();
    // a note that left the month (or year) I opened it from says where it went, so it doesn't seem to vanish
    const place = (day: string) => day.slice(0, day.length >= 7 ? 7 : 4);
    if (existing && place(existing.date) !== place(date)) setMoved(place(date));
    else setSaved(savedWhere(date));
  };

  const keepAll = (words: [key: string, words: string | null][]) => words.forEach(([key, value]) => setMine(key, value));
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
          if (existing && had) keepAll(dropReminder(remindId(planKey(existing.id))));
          close();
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
          I changed its date, so it moved from where I opened it
        </T>
        <Button title={`Open ${name}`} onPress={open} />
        <Button title="Done" kind="plain" onPress={close} />
      </Screen>
    );
  }

  if (saved) {
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: 'Saved' }} />
        <Done words="Saved" />
        <T soft>{say.saved(saved)}</T>
        {heavy ? <HelpAfter words={says} /> : null}
        {meant ? isGone(said, meant.name) ? <T>{`${meant.name} is with the people I remember.`}</T> : <AskGone person={meant} wrote={wroteTheyDied(said, meant.name)} /> : null}
        <Button title="Done" kind="plain" onPress={close} />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: existing ? 'Change a note' : say.screen }} />
      <Screen padTop={false}>
        <T kind="small" soft>
          {say.about}
        </T>
        {/* on the first evening I may write something true here, and look for it later */}
        {source === 'sample' ? <MadeUp>{`This is the life of ${SAMPLE_PERSON}, who is made up. What you write here goes away when the app closes.`}</MadeUp> : null}
        {kept ? (
          <View style={[styles.kept, { backgroundColor: c.note }]}>
            <T kind="small" style={{ flex: 1, minWidth: 160 }}>
              I kept what I wrote last time, before I left this screen.
            </T>
            <Choice title="Clear" label="Clear: drop what I wrote and start again" onPress={clear} />
          </View>
        ) : null}
        <View accessible accessibilityRole="header">
          <T kind="subheading">{say.what}</T>
        </View>
        <TextInput
          style={field}
          value={title}
          onChangeText={(words) => (setTitle(words), setProblem(null))}
          placeholder={say.like}
          placeholderTextColor={c.soft}
          returnKeyType="next"
          accessibilityLabel={say.what}
        />
        <Problem words={problem?.at === 'title' ? problem.words : ''} />
        <TextInput
          style={[field, { minHeight: 80, textAlignVertical: 'top' }]}
          value={text}
          onChangeText={(words) => (setText(words), setProblem(null))}
          placeholder={question ? 'My answer' : 'More about it, if I like'}
          placeholderTextColor={c.soft}
          multiline
          accessibilityLabel={question ? 'My answer' : 'More about it'}
        />
        <View accessible accessibilityRole="header">
          <T kind="subheading">When</T>
        </View>
        <T kind="small" soft>
          {birthday ? 'The day and the month.' : guess ? 'Today, or any other day. The year alone is enough.' : 'The year, then the month and the day if I know them.'}
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          {birthday ? null : (
            <TextInput
              style={[field, { minWidth: 100 }]}
              value={year}
              onChangeText={(v) => changeDate({ year: v.replace(/\D/g, '').slice(0, 4) })}
              keyboardType="number-pad"
              placeholder="Year"
              placeholderTextColor={c.soft}
              accessibilityLabel="Year"
            />
          )}
          <TextInput
            style={[field, { minWidth: 100 }]}
            value={day}
            onChangeText={(v) => changeDate({ day: v.replace(/\D/g, '').slice(0, 2) })}
            keyboardType="number-pad"
            placeholder="Day"
            placeholderTextColor={c.soft}
            accessibilityLabel={birthday ? 'Day of the month' : 'Day of the month, if I know it'}
          />
        </View>
        <Choices pick>
          {birthday ? null : <Choice title="Don't know" label="Month: don't know" on={!month} onPress={() => changeDate({ month: '', day: '' })} />}
          {SHORT.map((name, i) => (
            <Choice key={name} title={name} label={MONTHS[i]} on={month === String(i + 1)} onPress={() => changeDate({ month: String(i + 1) })} />
          ))}
        </Choices>
        <Problem words={problem?.at === 'date' ? problem.words : ''} />
        {canRemind && !birthday && planDay && canBefore(planDay, hourNow(today)).length ? (
          <>
            <View accessible accessibilityRole="header">
              <T kind="subheading">Remind me</T>
            </View>
            <RemindChoice date={{ text: title.trim() || 'my plan', why: text, day: planDay, birthday: false }} chosen={remind} onChange={setRemind} />
          </>
        ) : null}
        <Button title="Save" onPress={done} />
        <T kind="tiny" soft>
          {source === 'sample' ? 'I can leave and come back while the app is open.' : 'I can leave and come back. My words will still be here.'}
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
    </>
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
