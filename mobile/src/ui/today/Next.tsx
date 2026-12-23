// On top of Today, small, once Health, Calendar or Reminders is on: what is next, and last night. A plan opens my
// calendar, a reminder the page about Reminders; last night opens the Health page, where it can be left out of Today.

import { Linking } from 'react-native';

import type { Plan } from '../../core/phone.ts';
import { goTo } from '../go';
import { Group, Row } from '../kit';

const APPLE = Date.UTC(2001, 0, 1); // the phone's calendar counts seconds from here

export function Next({ plans, more, night }: { plans: Plan[]; more: number; night: { title: string; detail: string | null } | null }) {
  if (!plans.length && !night) return null;
  const open = (at: number) => void Linking.openURL(`calshow:${Math.floor((at - APPLE) / 1000)}`).catch(() => undefined);
  return (
    <Group>
      {plans.map((plan, i) => (
        <Row
          key={plan.key}
          icon={plan.reminder ? 'check' : 'calendar'}
          tint={plan.reminder ? 'book' : 'place'}
          title={plan.title}
          detail={more && i === plans.length - 1 ? `${plan.when}, and ${more} more after it` : plan.when}
          onPress={() => (plan.reminder ? goTo('/reminders') : open(plan.at))}
          last={!night && i === plans.length - 1}
        />
      ))}
      {night ? <Row icon="moon" tint="time" title={night.title} detail={night.detail ?? undefined} onPress={() => goTo('/health')} last /> : null}
    </Group>
  );
}
