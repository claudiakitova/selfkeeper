// The whole app: the tabs, with the screens that open inside them (in (tabs)), and the few screens that cover
// everything, tab bar included: a photo, a note being written, the pages about Selfkeeper, and what comes from my computer.

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '../data/remind'; // opened at once: on an iPhone it says how a reminder shows while the app is open
import { KeepReminders } from '../ui/KeepReminders';
import { LifeProvider } from '../ui/LifeContext';
import { Lock } from '../ui/Lock';
import { isDark, useColors } from '../ui/theme';

export default function Layout() {
  const c = useColors();
  return (
    <SafeAreaProvider>
      <LifeProvider>
        <StatusBar style={isDark(c) ? 'light' : 'dark'} />
        <Lock>
          <ThemeProvider value={isDark(c) ? DarkTheme : DefaultTheme}>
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
              <Stack.Screen name="+not-found" options={{ headerShown: false }} />
              <Stack.Screen name="photo/[id]" options={{ title: '' }} />
              <Stack.Screen name="twin" options={{ title: 'Ask' }} />
              <Stack.Screen name="add" options={{ title: 'From my computer' }} />
              <Stack.Screen name="shared" options={{ title: 'Add to my digital self' }} />
              <Stack.Screen name="intro" options={{ title: '' }} />
              <Stack.Screen name="line" options={{ presentation: 'modal', title: 'A line from my files' }} />
              <Stack.Screen name="note" options={{ presentation: 'modal', title: 'A note of my own' }} />
            </Stack>
            <KeepReminders />
          </ThemeProvider>
        </Lock>
      </LifeProvider>
    </SafeAreaProvider>
  );
}
