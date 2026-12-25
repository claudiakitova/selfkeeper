// Urgent help, on a page of its own: how to reach a person now (ui/ask/Help.tsx), the same that Ask shows for words that
// may mean I'm in danger. Opened from the last row of the hard day.

import { Stack } from 'expo-router';

import { Help } from '../../../ui/ask/Help';
import { Screen } from '../../../ui/kit';

export default function UrgentHelp() {
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: 'Urgent help' }} />
      <Help came />
    </Screen>
  );
}
