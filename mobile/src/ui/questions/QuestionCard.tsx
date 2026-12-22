// One question a day, as a card: the app asks one thing my phone never saw, in my voice, and I answer in a few words.
// On Today it is light, under On this day: the question, one field (and the year only when the question needs it), Save
// and Not today. After I answer, the card says where my answer went, with a way to open it, and offers a town as my
// home with one tap. Then it rests until tomorrow: no queue, no count, no streak. The rules are in core/questions.ts;
// this only draws them. `full` is the longer page (app/.../question.tsx): a bigger field, "I'd rather not say", and
// "Ask me something else", the only way a question about someone who has died comes up.

import { type Href } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { fileNotes } from '../../core/about.ts';
import { QUESTION_LABEL, questionChoices } from '../../core/today.ts';
import { mineKey } from '../../core/mine.ts';
import {
  anotherQuestion, askLife, cardToday, doneToday, doneWith, landing, pickQuestion, putOff, questionById, undoPutOff, type Landing, type Question,
} from '../../core/questions.ts';
import { goTo } from '../go';
import { Button, Card, Icon, Label, T } from '../kit';
import { SectionLabel } from '../today/SectionLabel';
import { newId, useLife } from '../LifeContext';
import { useColors } from '../theme';
import { useAnswerTyping } from './typing';

export function QuestionCard({ full = false }: { full?: boolean }) {
  const { life, mine, setMine, saveNote, saveHome, today, notes, files } = useLife();
  // my notes tell when I was born, read the way Me reads them (about.bornYear): they are few
  const a = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  // on the full page only: a question I asked for ("Ask me something else"), and the ones shown before it on this visit
  const [asked, setAsked] = useState<{ id: string; seen: string[] } | null>(null);
  const shown = useMemo(() => {
    if (asked) {
      const done = doneWith(asked.id, a, mine, today);
      return done ? { done } : { ask: questionById(asked.id, a, mine) };
    }
    // the card on Today never shows a question about someone who has died (cardToday); the page I opened myself does
    if (!full) return cardToday(a, mine, today);
    const done = doneToday(a, mine, today);
    return done ? { done } : { ask: pickQuestion(a, mine, today) };
  }, [a, mine, today, asked, full]);
  const done = shown && 'done' in shown ? shown.done : null;
  const question = shown && 'ask' in shown ? shown.ask : null;
  const nowId = done?.question.id ?? question?.id ?? null;
  const seen = useMemo(() => [...(asked?.seen ?? []), ...(nowId ? [nowId] : [])], [asked, nowId]);
  const next = useMemo(() => (full ? anotherQuestion(a, mine, today, seen) : null), [full, a, mine, today, seen]);
  const askAnother = next
    ? () => {
        setAsked({ id: next.id, seen });
        AccessibilityInfo.announceForAccessibility(next.words);
      }
    : null;
  // what happened to my answer just now: kept only while the card is on screen
  const [landed, setLanded] = useState<{ id: string; landing: Landing; home: 'offered' | 'added' | 'no' } | null>(null);

  if (done) {
    return (
      <Done
        full={full}
        question={done.question}
        outcome={done.outcome}
        words={done.words}
        landed={landed?.id === done.question.id ? landed : null}
        onHome={(add) => {
          if (!landed?.landing.home) return;
          if (add) {
            const { place, from, until, said } = landed.landing.home;
            saveHome({ id: newId(), place, from, until });
            AccessibilityInfo.announceForAccessibility(said);
          }
          setLanded({ ...landed, home: add ? 'added' : 'no' });
        }}
        onUndo={() => {
          for (const key of undoPutOff(done.question)) setMine(key, null);
        }}
        onAnother={askAnother}
      />
    );
  }
  if (!question) return null;
  return (
    <Ask
      key={question.id}
      question={question}
      full={full}
      onAnother={askAnother}
      onKeep={(words, year) => {
        const land = landing(question, words, year, a, mine, today);
        if (land.note) saveNote({ id: newId(), ...land.note });
        for (const [key, value] of land.keep) setMine(key, value);
        setLanded({ id: question.id, landing: land, home: land.home ? 'offered' : 'no' });
        Keyboard.dismiss();
        AccessibilityInfo.announceForAccessibility(land.home ? `${land.said} ${land.home.ask}` : land.said);
      }}
      onPutOff={(never) => {
        for (const [key, value] of putOff(question, today, never)) setMine(key, value);
        Keyboard.dismiss();
      }}
    />
  );
}

function Ask({
  question,
  full,
  onKeep,
  onPutOff,
  onAnother,
}: {
  question: Question;
  full: boolean;
  onKeep: (words: string, year: string) => void;
  onPutOff: (never: boolean) => void;
  onAnother: (() => void) | null;
}) {
  const c = useColors();
  // what I type is shared with the other screen showing this question, and kept if I leave
  const { words, year, set, clear } = useAnswerTyping(question.id);
  const field = [styles.field, { backgroundColor: c.field, color: c.ink }];
  const ready = words.trim().length > 0;
  const keep = () => {
    onKeep(words, year);
    clear();
  };
  const choices = questionChoices(full);
  return (
    <Framed full={full}>
      {full ? (
        <T kind="heading" header>
          {question.words}
        </T>
      ) : (
        // on Today the question itself opens its own page, with the bigger field and the other choices; what I typed goes
        // with it (ui/questions/typing.ts)
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={question.words}
          accessibilityHint="Opens the question on its own page"
          onPress={() => goTo('/question' as Href)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
        >
          <View style={{ flexShrink: 1 }}>
            <T kind="subheading" header>
              {question.words}
            </T>
          </View>
          <Icon name="chevron" size={14} color={c.faint} />
        </Pressable>
      )}
      {question.why ? (
        <T kind="small" soft>
          {question.why}
        </T>
      ) : null}
      <TextInput
        style={[field, full ? { minHeight: 140, textAlignVertical: 'top' } : null]}
        value={words}
        onChangeText={(v) => set(v, year)}
        placeholder={question.hint}
        placeholderTextColor={c.soft}
        multiline={full}
        returnKeyType={full ? 'default' : 'done'}
        onSubmitEditing={full || !ready ? undefined : keep}
        autoCapitalize={question.place ? 'words' : 'sentences'}
        accessibilityLabel={question.words}
      />
      {question.askYear ? (
        <TextInput
          style={[field, { width: 140 }]}
          value={year}
          onChangeText={(v) => set(words, v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          placeholder="Year, if I know"
          placeholderTextColor={c.soft}
          accessibilityLabel="The year, if I know it"
        />
      ) : null}
      {full ? <Button title={choices[0]} onPress={keep} disabled={!ready} /> : null}
      <View style={styles.row}>
        {/* on Today, Save is the accent word beside Not today: the card asks, it doesn't push */}
        {full ? null : <Button title={choices[0]} kind="quiet" onPress={keep} disabled={!ready} />}
        <Button title={choices[1]} kind={full ? 'quiet' : 'plain'} onPress={() => onPutOff(false)} />
        {choices[2] ? (
          <Button
            title={choices[2]}
            kind="quiet"
            onPress={() => {
              clear(); // what I typed for it is not kept either
              onPutOff(true);
            }}
          />
        ) : null}
        {onAnother ? <Button title="Ask me something else" kind="quiet" onPress={onAnother} /> : null}
      </View>
    </Framed>
  );
}

/** The card with its name: on the page, inside the card; on Today, above it like the other parts of Today. */
function Framed({ full, children }: { full: boolean; children: ReactNode }) {
  if (full) {
    return (
      <Card>
        <Label>{QUESTION_LABEL}</Label>
        {children}
      </Card>
    );
  }
  return (
    <View style={{ gap: 10, marginTop: 4 }}>
      <SectionLabel>{QUESTION_LABEL}</SectionLabel>
      <Card tint="note">{children}</Card>
    </View>
  );
}

function Done({
  full,
  question,
  outcome,
  words,
  landed,
  onHome,
  onUndo,
  onAnother,
}: {
  full: boolean;
  question: Question;
  outcome: 'answered' | 'later' | 'never';
  words: string | null;
  landed: { landing: Landing; home: 'offered' | 'added' | 'no' } | null;
  onHome: (add: boolean) => void;
  onUndo: () => void;
  onAnother: (() => void) | null;
}) {
  const c = useColors();
  // on the page I opened myself I can ask for another now; on Today the card rests until tomorrow
  const tomorrow = onAnother ? (
    <Button title="Ask me something else" kind="quiet" onPress={onAnother} />
  ) : (
    <T kind="small" soft>
      Another question tomorrow.
    </T>
  );
  if (outcome !== 'answered') {
    return (
      <Framed full={full}>
        <T kind="subheading">{question.words}</T>
        <T kind="small">{outcome === 'later' ? 'Another day, then. It will come back some time.' : 'I won’t ask that again.'}</T>
        <Button title="Undo" kind="quiet" onPress={onUndo} />
        {onAnother ? tomorrow : null}
      </Framed>
    );
  }
  const land = landed?.landing;
  const home = land?.home;
  // one way on: where the answer went, or My story once a home is added there
  const open = land?.open ?? (home && landed?.home === 'added' ? { title: 'Open My story', path: '/story', params: undefined } : null);
  return (
    <Framed full={full}>
      <T kind="subheading">{question.words}</T>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <Icon name="check" size={18} color={c.accent} />
        <T style={{ flex: 1 }}>{land ? land.said : `Kept: “${words ?? ''}”`}</T>
      </View>
      {home && landed?.home === 'offered' ? (
        <View style={[styles.offer, { backgroundColor: full ? c.note : c.card }]}>
          <T kind="subheading">{home.ask}</T>
          <Button title="Add it" icon="home" onPress={() => onHome(true)} />
          <Button title="Not now" kind="quiet" onPress={() => onHome(false)} />
        </View>
      ) : null}
      {home && landed?.home === 'added' ? <T>{home.said}</T> : null}
      {open && landed?.home !== 'offered' ? <Button title={open.title} kind="plain" onPress={() => goTo((open.params ? { pathname: open.path, params: open.params } : open.path) as Href)} /> : null}
      {tomorrow}
    </Framed>
  );
}

/** What I said to the questions so far, newest first, for the page: [question, my words]. */
export function useToldSoFar(): { id: string; words: string }[] {
  const { mine } = useLife();
  return useMemo(
    () =>
      Object.keys(mine)
        .filter((key) => key.startsWith(mineKey.answer('')))
        .map((key) => ({ id: key.slice(mineKey.answer('').length), words: mine[key] }))
        .reverse(),
    [mine],
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  offer: { gap: 10, padding: 12, borderRadius: 12 },
});
