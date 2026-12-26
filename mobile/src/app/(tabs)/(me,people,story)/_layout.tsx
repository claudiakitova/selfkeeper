// The stack of screens inside each tab. The folder's name lists the three tabs, so every screen here (a year, a month,
// a person, Ask and the rest) exists in each of them: it opens inside the tab I'm in, and the tab bar stays. Each tab
// starts on its own screen, which lives in its own folder beside this one.

import { Stack, useNavigation, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import { InTab } from '../../../ui/tabs';
import { useColors } from '../../../ui/theme';

/** Where each tab starts. Me is the app's first screen (its index: the app opens there, at her word on Dec 13, 2026,
 * "it will be better if it opens on me, and me is the first tab"); the others start on the screen named after them.
 * A link from outside to a screen every tab has opens in the first folder by the alphabet, Me's. */
export const unstable_settings = {
  anchor: 'index',
  story: { anchor: 'story' },
  people: { anchor: 'people' },
  me: { anchor: 'index' },
};

const FIRST = ['index', 'story', 'people'];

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

/** Tapping the tab I'm already in goes back to its first screen, from however deep. An iPhone's tab bar does that by
 * itself; Android and the browser don't, so the tab's own stack does it here. In a browser the tab bar tells nobody
 * about a tap on the chosen tab, so the tap is read from the page, as the finger goes down: by the time it lifts, a
 * tab that was just switched to already counts as chosen, and its stack must stay as I left it. */
function useFirstScreenOnTabPress() {
  const navigation = useNavigation();
  const router = useRouter();
  useEffect(() => {
    const home = () => {
      if (navigation.isFocused() && router.canDismiss()) router.dismissAll();
    };
    const off = navigation.addListener('tabPress' as never, home);
    if (Platform.OS !== 'web' || typeof document === 'undefined') return off;
    const tapped = (event: Event) => {
      const tab = (event.target as Element | null)?.closest?.('[role="tab"]');
      if (tab?.getAttribute('aria-selected') === 'true') home();
    };
    document.addEventListener('pointerdown', tapped, true);
    return () => {
      off();
      document.removeEventListener('pointerdown', tapped, true);
    };
  }, [navigation, router]);
}

function Body() {
  const c = useColors();
  useFirstScreenOnTabPress();
  return (
    <Stack
      // a tab's own first screen (each tab has one of these three) has no header, and is "Back" to the screens over it
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: c.bg },
        headerTintColor: c.accent,
        headerTitleStyle: { color: c.ink },
        headerShadowVisible: false,
        headerBackTitle: 'Back',
        contentStyle: { backgroundColor: c.bg },
        ...(FIRST.includes(route.name) ? { headerShown: false, title: 'Back' } : {}),
      })}
    >
      <Stack.Screen name="year/[year]" options={{ title: '' }} />
      <Stack.Screen name="month/[month]" options={{ title: '' }} />
      <Stack.Screen name="day/[day]" options={{ title: '' }} />
      <Stack.Screen name="trip/[id]" options={{ title: '' }} />
      <Stack.Screen name="person/[name]" options={{ title: '' }} />
      <Stack.Screen name="today" options={{ title: 'Today' }} />
      <Stack.Screen name="data" options={{ title: 'My data' }} />
      <Stack.Screen name="ask" options={{ title: 'Ask' }} />
      <Stack.Screen name="think" options={{ title: 'How I think' }} />
      <Stack.Screen name="well" options={{ title: 'What made me well' }} />
      <Stack.Screen name="homes" options={{ title: 'Where I lived' }} />
      <Stack.Screen name="countries" options={{ title: 'Countries and towns' }} />
      <Stack.Screen name="more" options={{ title: 'Add to my digital self' }} />
      <Stack.Screen name="health" options={{ title: 'Health' }} />
      <Stack.Screen name="calendar" options={{ title: 'Calendar' }} />
      <Stack.Screen name="reminders" options={{ title: 'Reminders' }} />
      <Stack.Screen name="contacts" options={{ title: 'Contacts' }} />
      <Stack.Screen name="shortcuts" options={{ title: 'Messages' }} />
      <Stack.Screen name="sofar" options={{ title: 'My life so far' }} />
      <Stack.Screen name="counted" options={{ title: '' }} />
      <Stack.Screen name="undated" options={{ title: 'Date unknown' }} />
      <Stack.Screen name="wrote" options={{ title: 'Everything I wrote' }} />
      <Stack.Screen name="out" options={{ title: 'Take out a chat or a service' }} />
      <Stack.Screen name="kept" options={{ title: "What's kept, and privacy" }} />
      <Stack.Screen name="remembered" options={{ title: 'People I remember' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="comesup" options={{ title: 'What comes up by itself' }} />
      <Stack.Screen name="wanted" options={{ title: 'Places that keep coming up' }} />
      <Stack.Screen name="move" options={{ title: 'Do I expect to move?' }} />
      <Stack.Screen name="dread" options={{ title: 'What am I worried about?' }} />
      <Stack.Screen name="birthdays" options={{ title: 'Three birthdays' }} />
      <Stack.Screen name="someone" options={{ title: 'Add someone' }} />
      <Stack.Screen name="letters" options={{ title: 'A letter to myself' }} />
      <Stack.Screen name="wishes" options={{ title: 'Big things I want' }} />
      <Stack.Screen name="waiting" options={{ title: 'On my list' }} />
      <Stack.Screen name="silence" options={{ title: 'After a long silence' }} />
      <Stack.Screen name="noday" options={{ title: 'Plans with no day yet' }} />
      <Stack.Screen name="stay" options={{ title: 'How many still write a year later' }} />
      <Stack.Screen name="shifted" options={{ title: 'What changed' }} />
      <Stack.Screen name="quiet/[theme]" options={{ title: '' }} />
      <Stack.Screen name="told/[story]" options={{ title: '' }} />
    </Stack>
  );
}
