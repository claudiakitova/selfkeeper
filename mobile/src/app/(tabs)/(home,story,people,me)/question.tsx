// Today's question with room to write more, and what I told it before, newest first. Opened from "Write more" on the
// question card, and from where my answer went when it has no year or place to go to.

import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { askLife, questionById } from '../../../core/questions.ts';
import { Button, Card, Heading, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { QuestionCard, useToldSoFar } from '../../../ui/questions/QuestionCard';

const FIRST = 20;

export default function QuestionPage() {
  const { life, mine } = useLife();
  const told = useToldSoFar();
  const a = useMemo(() => askLife(life), [life]);
  const [all, setAll] = useState(false);
  const shown = all ? told : told.slice(0, FIRST);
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
                    {questionById(id, a, mine)?.words ?? ''}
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
