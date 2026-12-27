// An answer's fields (the words, and the year when the question asks for one), and an answer I gave before: a row that
// opens in place to correct it or remove it, everywhere it landed. The rules are in core/questions.ts (yearProblem,
// changeAnswer).

import { useState } from 'react';
import { AccessibilityInfo, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { changeAnswer, yearProblem, type AskLife, type Question, type Told } from '../../core/questions.ts';
import { Button, Icon, T, useFieldWidth } from '../kit';
import { newId, useLife } from '../LifeContext';
import { useColors } from '../theme';

/** The fields of one answer. The edge is the soft ink: a field must be seen on its card in light and dark. */
export function AnswerFields({ question, words, year, onChange, problem }: {
  question: Question;
  words: string;
  year: string;
  onChange: (words: string, year: string) => void;
  /** what is wrong with the year, said under it */
  problem: string | null;
}) {
  const c = useColors();
  const wide = useFieldWidth(170);
  const field = [styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }];
  return (
    <>
      <TextInput
        style={[field, { minHeight: question.place ? 48 : 110, textAlignVertical: 'top' }]}
        value={words}
        onChangeText={(v) => onChange(v, year)}
        placeholder={question.hint}
        placeholderTextColor={c.soft}
        multiline
        autoCapitalize={question.place ? 'words' : 'sentences'}
        accessibilityLabel={question.words}
      />
      {question.askYear ? (
        <TextInput
          style={[field, wide]}
          value={year}
          onChangeText={(v) => onChange(words, v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          placeholder="Year, if I know"
          placeholderTextColor={c.soft}
          accessibilityLabel="The year, if I know it"
        />
      ) : null}
      {problem ? (
        <View accessibilityLiveRegion="polite" style={styles.problem}>
          <Icon name="info" size={16} color={c.ink} />
          <T kind="small" style={{ flex: 1 }}>
            {problem}
          </T>
        </View>
      ) : null}
    </>
  );
}

/** The fields filled with what I said, Save, and Remove (asked once more, in place). `onDone` gets the line to show. */
export function Correct({ told, a, onDone, onCancel }: { told: Told; a: AskLife; onDone: (said: string) => void; onCancel: () => void }) {
  const { mine, setMine, notes, homes, today, saveNote, deleteNote, saveHome, deleteHome } = useLife();
  const [words, setWords] = useState(told.words);
  const [year, setYear] = useState(told.year);
  const [problem, setProblem] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const { question } = told;
  const change = (now: { words: string; year: string } | null) => {
    const wrong = now && yearProblem(question, now.words, now.year, a, mine, today);
    if (wrong) {
      setProblem(wrong);
      AccessibilityInfo.announceForAccessibility(wrong);
      return;
    }
    const done = changeAnswer(told, now, a, mine, today, notes, homes, newId());
    for (const [key, value] of done.keep) setMine(key, value);
    if (done.saveNote) saveNote(done.saveNote);
    if (done.deleteNote) deleteNote(done.deleteNote);
    if (done.saveHome) saveHome(done.saveHome);
    if (done.deleteHome) deleteHome(done.deleteHome);
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility(done.said);
    onDone(done.said);
  };
  if (sure) {
    return (
      <View style={{ gap: 10 }}>
        <T>Remove what I said, here and everywhere it went?</T>
        <Button title="Remove it" kind="plain" onPress={() => change(null)} />
        <Button title="Keep it" kind="quiet" onPress={() => setSure(false)} />
      </View>
    );
  }
  const same = words.trim() === told.words.trim() && year === told.year;
  return (
    <View style={{ gap: 10 }}>
      <AnswerFields
        question={question}
        words={words}
        year={year}
        problem={problem}
        onChange={(w, y) => {
          setWords(w);
          setYear(y);
          setProblem(null);
        }}
      />
      <Button title="Save" onPress={() => change({ words, year })} disabled={!words.trim() || same} />
      <View style={styles.row}>
        <Button title="Remove it" kind="quiet" onPress={() => setSure(true)} />
        <Button title="Cancel" kind="quiet" onPress={onCancel} />
      </View>
    </View>
  );
}

/** One answer in the list: the question, my words, and a tap opens it to correct. */
export function ToldRow({ told, a, open, onOpen, onDone, last }: {
  told: Told;
  a: AskLife;
  open: boolean;
  onOpen: (open: boolean) => void;
  onDone: (said: string) => void;
  last: boolean;
}) {
  const c = useColors();
  const { question, words, year } = told;
  return (
    <View style={{ borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
      {open ? (
        <View style={{ gap: 10, padding: 16 }}>
          <T kind="subheading">{question.words}</T>
          <Correct told={told} a={a} onDone={onDone} onCancel={() => onOpen(false)} />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Opens my answer, to change or remove it"
          accessibilityState={{ expanded: false }}
          onPress={() => onOpen(true)}
          style={({ pressed }) => [styles.told, { backgroundColor: pressed ? c.field : 'transparent' }]}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <T kind="small" soft>
              {question.words}
            </T>
            <T>{year ? `${words}, ${year}` : words}</T>
          </View>
          <Icon name="note" size={15} color={c.soft} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
  problem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
  told: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10 },
});
