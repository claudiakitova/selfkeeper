// Today's question with room to write, and what I told it before, newest first: each answer opens in place, to correct
// it or remove it everywhere it went. Opened from the question's row on Today; with `told`, only the answers.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { fileNotes } from '../../../core/about.ts';
import { comesUp, setComesUp } from '../../../core/comesup.ts';
import { askLife, toldSoFar } from '../../../core/questions.ts';
import { DoneLine } from '../../../ui/ahead/parts';
import { Button, Card, Group, Heading, Screen, T } from '../../../ui/kit';
import { goTo } from '../../../ui/go';
import { useLife } from '../../../ui/LifeContext';
import { ToldRow } from '../../../ui/questions/Answer';
import { QuestionCard } from '../../../ui/questions/QuestionCard';

const FIRST = 20;

export default function QuestionPage() {
  const { told: only } = useLocalSearchParams<{ told?: string }>();
  const { life, mine, setMine, notes, files } = useLife();
  const asked = comesUp(mine, 'questions');
  const a = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  const told = useMemo(() => toldSoFar(a, mine), [a, mine]);
  const [onCard, setOnCard] = useState<string | null>(null); // the answer the card above shows
  const [open, setOpen] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const [all, setAll] = useState(false);
  const before = useMemo(() => told.filter((item) => item.question.id !== onCard), [told, onCard]);
  const shown = all ? before : before.slice(0, FIRST);
  return (
    <>
      <Stack.Screen options={{ title: only ? 'What I told it' : 'A question for me' }} />
      <Screen padTop={false}>
        {only ? null : <QuestionCard a={a} onShown={setOnCard} />}
        {only ? null : asked ? (
          <Button title="Don’t ask me questions" kind="quiet" onPress={() => setMine(...setComesUp('questions', false))} />
        ) : (
          <DoneLine title="Today won’t ask me questions." detail="In Settings, under What comes up by itself, I can turn them on again. Here I can still answer one." onUndo={() => setMine(...setComesUp('questions', true))} />
        )}
        {before.length && !only ? <Heading title="What I told it before" /> : null}
        {said ? <T kind="small">{said}</T> : null}
        {shown.length ? (
          <Group>
            {shown.map((item, i) => (
              <ToldRow
                key={item.question.id}
                told={item}
                a={a}
                open={open === item.question.id}
                onOpen={(on) => {
                  setOpen(on ? item.question.id : null);
                  setSaid('');
                }}
                onDone={(words) => {
                  setOpen(null);
                  setSaid(words);
                }}
                last={i === shown.length - 1}
              />
            ))}
          </Group>
        ) : null}
        {before.length > FIRST && !all ? <Button title="Show the rest" kind="quiet" onPress={() => setAll(true)} /> : null}
        {only && !told.length ? (
          <Card>
            <T>I haven’t answered any questions yet.</T>
            <Button title="Answer one" onPress={() => goTo('/question')} />
          </Card>
        ) : null}
      </Screen>
    </>
  );
}
