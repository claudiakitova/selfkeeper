// A file of a service Selfkeeper has never seen (core/anyfile.ts): some of its lines with their days, and the question whether this is mine and
// what it is. Nothing of it is in before I say so, and what I leave out never comes in.

import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, TextInput, View } from 'react-native';

import { cleanName, either as canTurn, otherWay, staysOut, type AnyPart, type Looked } from '../../core/anyfile.ts';
import type { AnyLine } from '../../core/anytable.ts';
import { count, when } from '../../core/dates.ts';
import { covered } from '../../core/secret.ts';
import { Button, Card, Chip, IconTile, T } from '../kit';
import { useLife, type Adding } from '../LifeContext';
import { useColors } from '../theme';

const SHOWN = 3;

/** Every file of this kind among the ones I just added, each with its own question. */
/** `onAnswered`: the page takes over what came of it, together with the files still waiting for an answer, and shows it at its top. */
export function StrangeFiles({ adding, onAnswered }: { adding: Adding; onAnswered: (next: Adding) => void }) {
  const files = adding.strange ?? [];
  return files.map((looked, i) => <Unknown key={`${looked.file}${i}`} looked={looked} onAnswered={(next) => onAnswered({ ...next, strange: [...(next.strange ?? []), ...files.filter((one) => one !== looked)] })} />);
}

/** Three lines to know a file by: one from each of its times, so that three of one day don't stand for all of it. */
function someOf(parts: readonly AnyPart[]): AnyLine[] {
  const lines = parts.flatMap((part) => part.lines).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  if (lines.length <= SHOWN) return lines;
  return Array.from({ length: SHOWN }, (_, i) => lines[Math.round((i * (lines.length - 1)) / (SHOWN - 1))]);
}

function Unknown({ looked, onAnswered }: { looked: Looked; onAnswered: (next: Adding) => void }) {
  const { addLines, today, importing } = useLife();
  const c = useColors();
  const [parts, setParts] = useState(looked.parts);
  const [name, setName] = useState(looked.guess);
  const [working, setWorking] = useState(false);

  const on = parts.filter((part) => part.on);
  const lines = on.reduce((n, part) => n + part.lines.length, 0);
  const from = cleanName(name);
  const either = on.some(canTurn);
  const days = on.flatMap((part) => (part.lines.length ? [part.lines[0][0], part.lines[part.lines.length - 1][0]] : [])).sort();
  const add = async () => {
    setWorking(true);
    const adding = await addLines(from, looked.file, parts);
    AccessibilityInfo.announceForAccessibility([adding.came?.line, ...adding.problems].filter(Boolean).join(' '));
    onAnswered(adding);
  };
  const no = () => onAnswered({ came: null, problems: [`Nothing from ${looked.file} came in, and the file isn't kept on this phone.`] });
  const span = days.length ? (days[0] === days[days.length - 1] ? when(days[0]) : `${when(days[0])} to ${when(days[days.length - 1])}`) : '';

  return (
    <Card tint="accent" style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconTile name="archive" tint="plain" size={36} />
        <T kind="heading" header style={{ flex: 1 }}>
          Is this mine? What is it?
        </T>
      </View>
      <T kind="small">{`Selfkeeper doesn't know which app “${looked.file}” comes from, but it found days and words in it. Here are some of them.`}</T>
      {lines ? (
        <View style={{ gap: 10 }}>
          {someOf(on).map(([day, text], i) => (
            <View key={`${day}${i}`} style={{ gap: 1 }}>
              <T kind="tiny" soft>
                {when(day)}
              </T>
              <T kind="body" lines={2}>
                {covered(text)}
              </T>
            </View>
          ))}
          <T kind="small" soft>
            {`${count(lines, 'line')}, ${span}`}
          </T>
        </View>
      ) : null}
      {staysOut(parts).map((line) => (
        <T key={line} kind="small" soft>
          {line}
        </T>
      ))}
      {either ? (
        <View style={{ gap: 8 }}>
          <T kind="small">These days can be read two ways: the month first, or the day first. When they look wrong, I turn them around.</T>
          <Button title="Turn day and month around" icon="refresh" kind="plain" onPress={() => setParts(parts.map((part) => (part.on ? otherWay(part, today) : part)))} />
        </View>
      ) : null}
      {parts.length > 1 ? (
        <View style={{ gap: 8 }}>
          <T kind="small">What comes in. I tap what I don&apos;t want.</T>
          <View style={styles.chips}>
            {parts.map((part, i) => (
              <Chip
                key={`${part.name}${i}`}
                title={`${part.name || 'the rest'} (${part.lines.length})`}
                on={part.on}
                onPress={() => setParts(parts.map((one) => (one === part ? { ...one, on: !one.on } : one)))}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <T kind="small">{from ? 'What I call it' : 'What I call it. It needs a name before it goes in.'}</T>
        <TextInput
          style={[styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }]}
          value={name}
          onChangeText={setName}
          placeholder="My running app, my bank, my old diary"
          placeholderTextColor={c.soft}
          accessibilityLabel="What I call it"
          returnKeyType="done"
          maxLength={40}
        />
      </View>
      <Button title={working ? 'Adding…' : 'It’s mine, add it'} icon="download" onPress={() => void add()} disabled={!from || !lines || !!importing || working} />
      <View style={{ alignSelf: 'center' }}>
        <Button title="Not this one" kind="quiet" onPress={no} disabled={working} />
      </View>
      <T kind="small" soft>
        The lines go to their days in my story, and Ask finds them. I can take them out again under Files I added.
      </T>
    </Card>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { fontSize: 17, borderWidth: 1, borderRadius: 14, borderCurve: 'continuous', paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 },
});
