// What made me well: one or two plain sentences about my good and hard months (src/core/well.ts: plainly), the months
// themselves to tap, and the counts behind the sentences folded under "See how I worked it out". It shows what went
// together, not what caused what, and it doesn't diagnose anything.

import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { count, when } from '../../../core/dates.ts';
import { MIN_MONTHS, plainly, well, type Side } from '../../../core/well.ts';
import { Button, Card, Chip, Group, Label, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Fold } from '../../../ui/me/parts';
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
        Patterns in my own months, not causes. It doesn&apos;t diagnose anything.
      </T>
      <Card>
        {plainly(found.sides).map((sentence) => (
          <T key={sentence} kind="heading">
            {sentence}
          </T>
        ))}
        {found.sides.length ? null : (
          <T kind="small" soft>
            There&apos;s nothing to set them beside yet. Trips come from my photos, sleep and steps from Apple Health or Google
            Fit, people from my chats, and work from LinkedIn.
          </T>
        )}
      </Card>

      <Label>My good months</Label>
      <Months months={good.map((month) => month[0])} />
      <Label>My hard months</Label>
      <Months months={hard.map((month) => month[0])} />

      <Fold icon="info" tint="plain" title="See how I worked it out" detail="The counts behind these words">
        <T kind="small" soft>
          {`My good months are the top third of my own months in my mood diary, my hard months the bottom third: ${good.length} of each, out of ${count(found.months.length, 'month')}.`}
        </T>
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
      </Fold>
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
