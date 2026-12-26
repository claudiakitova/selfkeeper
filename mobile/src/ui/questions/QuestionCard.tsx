// One question at a time, on its own page (app/.../question.tsx): the app asks one thing my phone never saw, in my voice,
// and I answer in a few words, with the year only when the question needs it. Save is the main button; "Not today",
// "I'd rather not say" and "Ask me something else" are quiet ones beside it. After I answer, the card says where my
// answer went, with a way to open it or change it, and offers a town as my home with one tap. A year that can't be is
// told, never dropped. Then it rests until tomorrow: no queue, no count, no streak. The rules are in core/questions.ts;
// this only draws them. Today shows the question as one row that opens this (ui/today/Rows.tsx).

import { type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Keyboard, StyleSheet, View } from 'react-native';

import {
  anotherQuestion, askKey, doneToday, doneWith, landing, pickQuestion, putOff, questionById, TIRED, timesPutOff, toldAs, undoPutOff, yearProblem,
  type AskLife, type Landing, type Question, type Told,
} from '../../core/questions.ts';
import { HelpAfter } from '../ask/HelpAfter';
import { goTo } from '../go';
import { asHeader, Button, Card, Icon, T } from '../kit';
import { newId, useLife } from '../LifeContext';
import { useColors } from '../theme';
import { AnswerFields, Correct } from './Answer';
import { useAnswerTyping, useBegun } from './typing';

type Landed = { id: string; landing: Landing; home: 'offered' | 'added' | 'no' };

/** `onShown` tells the page which answer the card shows, so the list under it doesn't say the same words again. */
export function QuestionCard({ a, onShown }: { a: AskLife; onShown: (id: string | null) => void }) {
  const { mine, setMine, saveNote, saveHome, today, opens } = useLife();
  const [turn] = useState(opens); // the question stays while the page is open, wherever I go meanwhile
  const begun = useBegun();
  // a question I asked for ("Ask me something else"), and the ones shown before it on this visit
  const [asked, setAsked] = useState<{ id: string; seen: string[] } | null>(null);
  const shown = useMemo(() => {
    const done = asked ? doneWith(asked.id, a, mine, today) : doneToday(a, mine, today);
    return done ? { done } : { ask: asked ? questionById(asked.id, a, mine) : pickQuestion(a, mine, today, turn, begun) };
  }, [a, mine, today, asked, turn, begun]);
  const done = 'done' in shown ? shown.done : null;
  const question = 'ask' in shown ? shown.ask : null;
  const nowId = done?.question.id ?? question?.id ?? null;
  const seen = useMemo(() => [...(asked?.seen ?? []), ...(nowId ? [nowId] : [])], [asked, nowId]);
  const next = useMemo(() => anotherQuestion(a, mine, today, seen), [a, mine, today, seen]);
  const askAnother = next
    ? () => {
        setAsked({ id: next.id, seen });
        AccessibilityInfo.announceForAccessibility(next.words);
      }
    : null;
  // what happened to my answer just now: kept only while the card is on screen
  const [landed, setLanded] = useState<Landed | null>(null);
  const answered = done?.outcome === 'answered' ? done.question.id : null;
  useEffect(() => onShown(answered), [answered, onShown]);

  if (done && done.outcome !== 'answered') {
    return (
      <Card>
        <T kind="subheading">{done.question.words}</T>
        <T kind="small">{done.outcome === 'never' ? 'This question won’t come again. In Settings I can bring it back.' : timesPutOff(done.question.id, mine) >= TIRED ? 'This question rests for a few months' : 'Another day, then. It will come back some time.'}</T>
        <View style={styles.row}>
          <Button
            title="Undo"
            kind="quiet"
            onPress={() => {
              for (const [key, words] of undoPutOff(done.question, mine)) setMine(key, words);
            }}
          />
          <Another onPress={askAnother} />
        </View>
      </Card>
    );
  }
  if (done) {
    const told = toldAs(done.question.id, a, mine);
    return told ? (
      <Answered
        key={told.question.id}
        told={told}
        a={a}
        landed={landed?.id === told.question.id ? landed : null}
        onHome={(add) => {
          if (!landed?.landing.home) return;
          if (add) {
            const { place, from, until, said } = landed.landing.home;
            const id = newId();
            saveHome({ id, place, from, until });
            setMine(askKey.home(told.question.id), id); // so correcting the answer corrects the home too
            AccessibilityInfo.announceForAccessibility(said);
          }
          setLanded({ ...landed, home: add ? 'added' : 'no' });
        }}
        onChanged={() => setLanded(null)}
        onAnother={askAnother}
      />
    ) : null;
  }
  if (!question) {
    return (
      <Card>
        <T kind="subheading">Nothing to ask today</T>
        <T soft>I can write a note about anything I remember</T>
        <Button title="Write a note" icon="note" onPress={() => goTo('/note')} />
        <Another onPress={askAnother} />
      </Card>
    );
  }
  return (
    <Ask
      key={question.id}
      question={question}
      onAnother={askAnother}
      wrong={(words, year) => yearProblem(question, words, year, a, mine, today)}
      onKeep={(words, year) => {
        const land = landing(question, words, year, a, mine, today);
        if (land.note) {
          const id = newId();
          saveNote({ id, ...land.note });
          setMine(askKey.note(question.id), id); // so correcting the answer corrects the note too
        }
        for (const [key, value] of land.keep) setMine(key, value);
        setLanded({ id: question.id, landing: land, home: land.home ? 'offered' : 'no' });
        Keyboard.dismiss();
        AccessibilityInfo.announceForAccessibility(land.home ? `${land.said} ${land.home.ask}` : land.said);
      }}
      onPutOff={(never) => {
        for (const [key, value] of putOff(question, today, never, mine)) setMine(key, value);
        Keyboard.dismiss();
      }}
    />
  );
}

function Ask({ question, wrong, onKeep, onPutOff, onAnother }: {
  question: Question;
  wrong: (words: string, year: string) => string | null;
  onKeep: (words: string, year: string) => void;
  onPutOff: (never: boolean) => void;
  onAnother: (() => void) | null;
}) {
  // kept if I leave before saving
  const { words, year, set, clear } = useAnswerTyping(question.id);
  const [problem, setProblem] = useState<string | null>(null);
  const save = () => {
    const found = wrong(words, year);
    setProblem(found);
    if (found) {
      AccessibilityInfo.announceForAccessibility(found);
      return;
    }
    onKeep(words, year);
    clear();
  };
  return (
    <Card>
      <T kind="heading" header>
        {question.words}
      </T>
      {question.why ? (
        <T kind="small" soft>
          {asHeader(question.why)}
        </T>
      ) : null}
      <AnswerFields
        question={question}
        words={words}
        year={year}
        problem={problem}
        onChange={(w, y) => {
          set(w, y);
          setProblem(null);
        }}
      />
      <Button title="Save" onPress={save} disabled={!words.trim()} />
      <View style={styles.row}>
        <Button title="Not today" kind="quiet" onPress={() => onPutOff(false)} />
        <Button
          title="I’d rather not say"
          kind="quiet"
          onPress={() => {
            clear(); // what I typed for it is not kept either
            onPutOff(true);
          }}
        />
        <Another onPress={onAnother} />
      </View>
    </Card>
  );
}

const Another = ({ onPress }: { onPress: (() => void) | null }) => (onPress ? <Button title="Ask me something else" kind="quiet" onPress={onPress} /> : null);

function Answered({ told, a, landed, onHome, onChanged, onAnother }: {
  told: Told;
  a: AskLife;
  landed: Landed | null;
  onHome: (add: boolean) => void;
  onChanged: () => void;
  onAnother: (() => void) | null;
}) {
  const c = useColors();
  const [changing, setChanging] = useState(false);
  const [changed, setChanged] = useState<string | null>(null);
  const land = landed?.landing;
  const home = land?.home;
  // one way on: where the answer went, or My story once a home is added there; what I told it is already on this page
  const went = land?.open && land.open.path !== '/question' ? land.open : null;
  const open = went ?? (home && landed?.home === 'added' ? { title: 'Open My story', path: '/story', params: undefined } : null);
  const offering = Boolean(home && landed?.home === 'offered');
  return (
    <>
    <Card>
      <T kind="subheading">{told.question.words}</T>
      {changing ? (
        <Correct
          told={told}
          a={a}
          onCancel={() => setChanging(false)}
          onDone={(said) => {
            setChanging(false);
            setChanged(said);
            onChanged();
          }}
        />
      ) : (
        <>
          <T>{told.year ? `${told.words}, ${told.year}` : told.words}</T>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Icon name="check" size={18} color={c.accent} />
            <T kind="small" style={{ flex: 1 }}>
              {changed ?? land?.said ?? 'Kept, in my own words.'}
            </T>
          </View>
          {offering && home ? (
            <View style={[styles.offer, { backgroundColor: c.note }]}>
              <T kind="subheading">{home.ask}</T>
              <Button title="Add it" icon="home" onPress={() => onHome(true)} />
              <Button title="Not now" kind="quiet" onPress={() => onHome(false)} />
            </View>
          ) : null}
          {home && landed?.home === 'added' ? <T kind="small">{home.said}</T> : null}
          {open && !offering ? <Button title={open.title} kind="plain" onPress={() => goTo((open.params ? { pathname: open.path, params: open.params } : open.path) as Href)} /> : null}
          <View style={styles.row}>
            <Button title="Change what I said" kind="quiet" onPress={() => setChanging(true)} />
            <Another onPress={onAnother} />
          </View>
        </>
      )}
    </Card>
    <HelpAfter words={told.words} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  offer: { gap: 10, padding: 12, borderRadius: 12 },
});
