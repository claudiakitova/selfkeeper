// The whole app: the tabs, with the screens that open inside them (in (tabs)), and the few screens that cover
// everything, tab bar included: a photo, a note being written, the pages about Selfkeeper, and what comes from my computer.

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LifeProvider } from '../ui/LifeContext';
import { Lock } from '../ui/Lock';
import { useColors } from '../ui/theme';

export default function Layout() {
  const c = useColors();
  return (
    <SafeAreaProvider>
      <LifeProvider>
        <StatusBar style="auto" />
        <Lock>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: c.bg },
              headerTintColor: c.accent,
              headerTitleStyle: { color: c.ink },
              headerShadowVisible: false,
              headerBackTitle: 'Back',
              contentStyle: { backgroundColor: c.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
            <Stack.Screen name="photo/[id]" options={{ title: '' }} />
            <Stack.Screen name="twin" options={{ title: 'Ask' }} />
            <Stack.Screen name="add" options={{ title: 'From my computer' }} />
            <Stack.Screen name="shared" options={{ title: 'Add to my digital self' }} />
            <Stack.Screen name="intro" options={{ title: '' }} />
            <Stack.Screen name="note" options={{ presentation: 'modal', title: 'A note of my own' }} />
          </Stack>
        </Lock>
      </LifeProvider>
    </SafeAreaProvider>
  );
}
