// One line of my files that isn't right (from the page of its day, from "This isn't right" under an answer in Ask, or from Everything I
// wrote): where it came from, and what I can say about it. It was another day, the words are wrong, it isn't mine, it didn't happen. What
// I say is kept beside the files (core/fixes.ts): no newer copy undoes it, and one tap brings back what the file says.

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { noteDate, when } from '../core/dates.ts';
import { asISay, canChange, fixSaid, forGood, keptAs, lineAt, reasonsFor, reasonWords, sourceOf, sourceWords, type FileLine } from '../core/fixes.ts';
import { startDate } from '../core/note.ts';
import { SAMPLE_PERSON } from '../core/sample.ts';
import { shorten } from '../core/story.ts';
import { DoneLine, Said } from '../ui/ahead/parts';
import { Button, Card, Group, MadeUp, Row, Screen, T, useFieldWidth } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { MonthRow, Problem, YearField } from '../ui/story/when';
import { useColors } from '../ui/theme';

const LONG = 400;

export default function LineOfMyFiles() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { files, mine, setMine, source } = useLife();
  const [open, setOpen] = useState<'day' | 'words' | null>(null);
  const line = key ? lineAt(files, mine, key) : null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(story)/story'));
  if (!line) {
    return (
      <Screen padTop={false}>
        <T>This line isn’t in my files anymore.</T>
        <Button title="Done" kind="plain" onPress={close} />
      </Screen>
    );
  }
  const from = sourceOf(files, line.kind, line.file.day, line.file.words);
  const good = forGood(from);
  const { fix } = line;
  const said = fix && !fix.said.out ? fix.said : null;
  const put = (day: string, words: string) => {
    const next = { out: false as const, day: day === line.file.day ? '' : day, words };
    setMine(line.key, next.day || next.words ? keptAs(next) : null);
    setOpen(null);
  };
  return (
    <Screen padTop={false}>
      <View style={{ gap: 6 }}>
        <Said>{shorten(line.words, LONG)}</Said>
        <T kind="small">{when(line.day)}</T>
        <T kind="small" soft>
          {sourceWords(from)}
        </T>
      </View>
      {fix ? (
        <DoneLine title={fix.said.out ? fixSaid(fix) : 'My word'} detail={fix.said.out ? 'It’s gone from My story and from Ask. The file still has it.' : fixSaid(fix)} undo="Bring back what the file says" onUndo={() => (setMine(line.key, null), setOpen(null))} />
      ) : null}
      {source === 'sample' ? <MadeUp>{`${SAMPLE_PERSON} is made up. What I change here goes back when the app closes.`}</MadeUp> : null}
      {fix?.said.out ? null : open === 'day' ? (
        <AnotherDay line={line} onKeep={(day) => put(day, said?.words ?? '')} onCancel={() => setOpen(null)} />
      ) : open === 'words' ? (
        <OtherWords line={line} onKeep={(words) => put(asISayDay(line), words)} onCancel={() => setOpen(null)} />
      ) : (
        <>
          <T kind="subheading" header>
            What isn’t right?
          </T>
          <Group>
            {canChange(line.kind) ? <Row icon="calendar" tint="calendar" title="It was another day" onPress={() => setOpen('day')} /> : null}
            {canChange(line.kind) ? <Row icon="note" tint="note" title="The words are wrong" onPress={() => setOpen('words')} /> : null}
            {reasonsFor(line.kind).map((why, i, all) => (
              <Row key={why} icon="close" tint="plain" title={reasonWords(line.kind, why)} detail="It goes, and I can bring it back" last={i === all.length - 1} onPress={() => setMine(line.key, keptAs({ out: true, why }))} />
            ))}
          </Group>
          <T kind="small" soft>
            {`Only this line changes, here in Selfkeeper. The file stays as it is.${good ? ` ${good}` : ''}`}
          </T>
        </>
      )}
      {fix ? <Button title="Done" kind="plain" onPress={close} /> : null}
    </Screen>
  );
}

const asISayDay = (line: FileLine) => (line.fix ? asISay(line.fix).day : line.file.day);

function AnotherDay({ line, onKeep, onCancel }: { line: FileLine; onKeep: (day: string) => void; onCancel: () => void }) {
  const c = useColors();
  const wide = useFieldWidth(80);
  const [first] = useState(() => startDate(line.day, line.day));
  const [[year, month, day], setDate] = useState([first.year, first.month, first.day]);
  const [problem, setProblem] = useState('');
  const change = (next: [string, string, string]) => (setDate(next), setProblem(''));
  const keep = () => {
    const date = noteDate(year, month, day);
    if (date?.length !== 10) return setProblem('I need the year, the month and the day.');
    onKeep(date);
  };
  return (
    <Card style={{ gap: 12 }}>
      <T kind="subheading" header>
        Which day was it?
      </T>
      <MonthRow label="Month" month={month} onChange={(next) => change([year, next, day])}>
        <YearField label="Year" value={year} onChange={(next) => change([next, month, day])} />
        <TextInput
          style={[styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }, wide]}
          value={day}
          onChangeText={(words) => change([year, month, words.replace(/\D/g, '').slice(0, 2)])}
          keyboardType="number-pad"
          placeholder="Day"
          placeholderTextColor={c.soft}
          accessibilityLabel="Day of the month"
        />
      </MonthRow>
      <Problem words={problem} />
      <Button title="Save" onPress={keep} />
      <Button title="Leave it" kind="quiet" onPress={onCancel} />
    </Card>
  );
}

function OtherWords({ line, onKeep, onCancel }: { line: FileLine; onKeep: (words: string) => void; onCancel: () => void }) {
  const c = useColors();
  const [words, setWords] = useState(line.own);
  return (
    <Card style={{ gap: 12 }}>
      <T kind="subheading" header>
        What should it say?
      </T>
      <TextInput
        style={[styles.field, styles.long, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }]}
        value={words}
        onChangeText={setWords}
        multiline
        accessibilityLabel="What it should say"
      />
      <Button title="Save" onPress={() => onKeep(words.trim())} disabled={!words.trim() || words.trim() === line.own.trim()} />
      <Button title="Leave it" kind="quiet" onPress={onCancel} />
    </Card>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 44 },
  long: { minHeight: 80, textAlignVertical: 'top' },
});
