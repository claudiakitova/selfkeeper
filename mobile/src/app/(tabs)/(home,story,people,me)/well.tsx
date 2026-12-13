// What made me well: my good and hard months, from my mood diary, set beside the rest of my life (src/core/well.ts;
// well.py on a computer). Counts only: it shows what went together, not what caused what, and it doesn't diagnose
// anything. A month opens when tapped.

import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { count, when } from '../../../core/dates.ts';
import { MIN_MONTHS, well, type Side } from '../../../core/well.ts';
import { Button, Card, Chip, Group, Label, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Loading } from '../../../ui/start';
import type { Hue } from '../../../ui/theme';

const LOOK: Record<string, [IconName, Hue]> = {
  Trips: ['trip', 'trip'],
  Sleep: ['moon', 'time'],
  Steps: ['visited', 'place'],
  People: ['people', 'people'],
  Work: ['work', 'work'],
  Homes: ['home', 'home'],
};

const counted = ([, months, good, hard]: Side) => `${good} of ${count(months, 'month')} good, ${hard} hard`;

export default function WhatMadeMeWell() {
  const { life, files } = useLife();
  const found = useMemo(() => (life ? well(files, life) : null), [files, life]);
  if (!life) return <Loading />;
  if (!found) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">Not enough to say yet</T>
          <T kind="small" soft>
            {`This needs a mood diary with ${MIN_MONTHS} months or more, each with 5 days or more. Add the file your mood diary app exports, for example Daylio or DailyBean.`}
          </T>
          <Button title="Add to my digital self" icon="download" onPress={() => router.push('/more')} />
        </Card>
      </Screen>
    );
  }
  const good = found.months.filter((month) => month[3] === 'good');
  const hard = found.months.filter((month) => month[3] === 'hard');
  return (
    <Screen padTop={false}>
      <T kind="small" soft>
        My good and hard months, from my mood diary, set beside the rest of my life. It shows what went together, not what
        caused what, and it doesn&apos;t diagnose anything.
      </T>
      <Label>{`${count(found.months.length, 'month')} in my mood diary`}</Label>
      <Group>
        <Row icon="sun" tint="trip" title={`${count(good.length, 'good month')}`} detail="The top third of my own months. They are listed at the bottom." />
        <Row icon="moon" tint="time" title={`${count(hard.length, 'hard month')}`} detail="The bottom third of my own months. They are listed at the bottom." last />
      </Group>

      {found.sides.map((beside) => {
        const [icon, tint] = LOOK[beside.what] ?? ['info', 'plain'];
        return (
          <View key={beside.what} style={{ gap: 10 }}>
            <Label>{beside.what}</Label>
            <Group>
              {beside.sides.map((side, i) => (
                <Row key={side[0]} icon={icon} tint={tint} title={side[0]} detail={counted(side)} last={i === beside.sides.length - 1} />
              ))}
            </Group>
          </View>
        );
      })}
      {found.sides.length ? null : (
        <T kind="small" soft>
          There&apos;s nothing to set them beside yet. Trips come from my photos, sleep and steps from Apple Health or Google
          Fit, people from my chats, and work from LinkedIn.
        </T>
      )}

      <Label>Good months</Label>
      <Months months={good.map((month) => month[0])} />
      <Label>Hard months</Label>
      <Months months={hard.map((month) => month[0])} />
    </Screen>
  );
}

/** Months to tap: each opens that month. */
function Months({ months }: { months: string[] }) {
  return (
    <View style={styles.chips}>
      {months.map((month) => (
        <Chip key={month} title={when(month)} onPress={() => router.push(`/month/${month}`)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
