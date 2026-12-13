// Today: what I open Selfkeeper for. For now only the way into Ask; the screen is being built.

import { router } from 'expo-router';

import { when } from '../../core/dates.ts';
import { Button, Screen, Title } from '../../ui/kit';
import { useLife } from '../../ui/LifeContext';

export default function Today() {
  const { today } = useLife();
  return (
    <Screen tab>
      <Title title="Today" sub={when(today)} />
      <Button title="Ask about my life" icon="search" onPress={() => router.push('/ask')} />
    </Screen>
  );
}
