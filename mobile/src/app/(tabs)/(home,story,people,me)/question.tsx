// Today's question with room to write more, and what I told it before, newest first. Opened from "Write more" on the
// question card, and from where my answer went when it has no year or place to go to.

import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { fileNotes } from '../../../core/about.ts';
import { askLife, questionById } from '../../../core/questions.ts';
import { Button, Card, Heading, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { QuestionCard, useToldSoFar } from '../../../ui/questions/QuestionCard';

const FIRST = 20;

export default function QuestionPage() {
  const { life, mine, notes, files } = useLife();
  const told = useToldSoFar();
  const a = useMemo(() => askLife(life, [...notes, ...fileNotes(files)]), [life, notes, files]);
  const [all, setAll] = useState(false);
  const shown = useMemo(() => (all ? told : told.slice(0, FIRST)), [all, told]);
  // the question's words once per answer shown, not per render (a gone person's in the past tense)
  const asked = useMemo(() => new Map(shown.map(({ id }) => [id, questionById(id, a, mine)?.words ?? ''])), [shown, a, mine]);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: 'A question for me' }} />
      <Screen padTop={false}>
        <QuestionCard full />
        {told.length ? (
          <>
            <Heading title="What I told it before" />
            <Card>
              {shown.map(({ id, words }) => (
                <View key={id} style={{ gap: 2 }}>
                  <T kind="small" soft>
                    {asked.get(id)}
                  </T>
                  <T>{words}</T>
                </View>
              ))}
            </Card>
            {told.length > FIRST && !all ? <Button title="Show the rest" kind="quiet" onPress={() => setAll(true)} /> : null}
          </>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
