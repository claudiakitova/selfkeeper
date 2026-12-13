// The stack of screens inside each tab. The folder's name lists the four tabs, so every screen here (a year, a month,
// a person, Ask and the rest) exists in each of them: it opens inside the tab I'm in, and the tab bar stays. Each tab
// starts on its own screen, which lives in its own folder beside this one.

import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';

import { InTab } from '../../../ui/tabs';
import { useColors } from '../../../ui/theme';

/** Where each tab starts: Today (the home folder, first by the alphabet, so a link from outside opens there) on its
 * index, the others on the screen named after them. */
export const unstable_settings = {
  anchor: 'index',
  story: { anchor: 'story' },
  people: { anchor: 'people' },
  me: { anchor: 'me' },
};

export default function TabStack() {
  const c = useColors();
  // in a browser the tabs float over the top of the page: the screens start under them
  return (
    <InTab.Provider value>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: Platform.OS === 'web' ? 72 : 0 }}>
        <Body />
      </View>
    </InTab.Provider>
  );
}

function Body() {
  const c = useColors();
  return (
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
      <Stack.Screen name="index" options={{ headerShown: false, title: 'Back' }} />
      <Stack.Screen name="story" options={{ headerShown: false, title: 'Back' }} />
      <Stack.Screen name="people" options={{ headerShown: false, title: 'Back' }} />
      <Stack.Screen name="me" options={{ headerShown: false, title: 'Back' }} />
      <Stack.Screen name="year/[year]" options={{ title: '' }} />
      <Stack.Screen name="month/[month]" options={{ title: '' }} />
      <Stack.Screen name="day/[day]" options={{ title: '' }} />
      <Stack.Screen name="person/[name]" options={{ title: '' }} />
      <Stack.Screen name="ask" options={{ title: 'Ask' }} />
      <Stack.Screen name="think" options={{ title: 'How I think' }} />
      <Stack.Screen name="well" options={{ title: 'What made me well' }} />
      <Stack.Screen name="homes" options={{ title: 'Where I lived' }} />
      <Stack.Screen name="more" options={{ title: 'Add to my digital self' }} />
      <Stack.Screen name="sofar" options={{ title: 'My life so far' }} />
      <Stack.Screen name="kept" options={{ title: "What's kept, and privacy" }} />
    </Stack>
  );
}
