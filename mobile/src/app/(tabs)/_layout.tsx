// The tab bar: the three places in Selfkeeper, always at the bottom. Me comes first and is where the app opens: who I am
// and the notebook for today. Then My story (the past in order) and People (who I talked to). Each tab has its own stack
// of screens (the folders in brackets), so a year, a month or a person opens inside its tab and the bar stays. Before
// there's a life to show, the first screen or the photo reading takes the whole screen instead.

import type { Href } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useEffect, useState } from 'react';

import { useRulesSoon } from '../../ui/ahead/rules.ts';
import { goTo } from '../../ui/go';
import { useLife } from '../../ui/LifeContext';
import { Loading, Reading, Welcome } from '../../ui/start';
import { TabBar } from '../../ui/tabs';
import { useColors } from '../../ui/theme';

/** The phone closed the app while Shortcuts did what I had started: the app is on its first screen, and the page I left opens
 * over it. */
function useWhereIWas() {
  const { mode, phone } = useLife();
  const { show } = phone;
  useEffect(() => {
    if (mode !== 'ready' || !show) return undefined;
    const wait = setTimeout(() => goTo({ pathname: '/shortcuts', params: { what: show } }), 0); // once the tabs are there
    return () => clearTimeout(wait);
  }, [mode, show]);
}

/** What I picked on Where to start opens over Me, once the tabs are there. */
function useStart(): (page: Href) => void {
  const { mode } = useLife();
  const [page, setPage] = useState<Href | null>(null);
  useEffect(() => {
    if (mode !== 'ready' || !page) return undefined;
    const wait = setTimeout(() => {
      setPage(null);
      goTo(page);
    }, 0);
    return () => clearTimeout(wait);
  }, [mode, page]);
  return setPage;
}

export default function TabsLayout() {
  const { mode } = useLife();
  useWhereIWas();
  useRulesSoon(mode === 'ready'); // what Ask goes by, once the first screen stands
  const onStart = useStart();
  const c = useColors();
  const [hidden, setHidden] = useState(false); // a screen with its own field at the bottom hides the bar (ui/tabs.tsx)
  if (mode === 'loading') return <Loading />;
  if (mode === 'welcome') return <Welcome onStart={onStart} />;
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
        labelVisibilityMode="labeled" // Android names only the open tab otherwise
      >
        <NativeTabs.Trigger name="(me)">
          <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="account_circle" />
          <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(story)">
          <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="auto_stories" />
          <NativeTabs.Trigger.Label>My story</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(people)">
          <NativeTabs.Trigger.Icon sf={{ default: 'person.2', selected: 'person.2.fill' }} md="group" />
          <NativeTabs.Trigger.Label>People</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </TabBar.Provider>
  );
}
