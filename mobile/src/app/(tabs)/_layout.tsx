// The tab bar: the four places in Selfkeeper, always at the bottom. Today is what I open the app for, My story is the
// past in order, People is who I talked to, and Me is who I am and what Selfkeeper keeps. Each tab has its own stack
// of screens (the folders in brackets), so a year, a month or a person opens inside its tab and the bar stays. Before
// there's a life to show, the first screen or the photo reading takes the whole screen instead.

import { NativeTabs } from 'expo-router/native-tabs';
import { useState } from 'react';

import { useLife } from '../../ui/LifeContext';
import { Loading, Reading, Welcome } from '../../ui/start';
import { TabBar } from '../../ui/tabs';
import { useColors } from '../../ui/theme';

export default function TabsLayout() {
  const { mode } = useLife();
  const c = useColors();
  const [hidden, setHidden] = useState(false); // a screen with its own field at the bottom hides the bar (ui/tabs.tsx)
  if (mode === 'loading') return <Loading />;
  if (mode === 'welcome') return <Welcome />;
  if (mode === 'reading') return <Reading />;
  return (
    <TabBar.Provider value={setHidden}>
      <NativeTabs
        hidden={hidden}
        tintColor={c.accent}
        iconColor={{ default: c.soft, selected: c.accent }}
        labelStyle={{ default: { color: c.soft }, selected: { color: c.accent } }}
        backgroundColor={c.card}
        indicatorColor={c.accentSoft}
      >
        <NativeTabs.Trigger name="(home)">
          <NativeTabs.Trigger.Icon sf="calendar" md="today" />
          <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(story)">
          <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="auto_stories" />
          <NativeTabs.Trigger.Label>My story</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(people)">
          <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} md="group" />
          <NativeTabs.Trigger.Label>People</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(me)">
          <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="account_circle" />
          <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </TabBar.Provider>
  );
}
