// What made me well: one plain sentence about my best and lowest months (src/core/well.ts: plainly), the months
// themselves to tap (three of each, the rest on asking), and the counts behind the sentence folded under "See how I
// worked it out". Best and lowest are the top and bottom third of my own months, so a lowest month can still have been a
// good one, and the screen says so where the list is. It shows what went together, not what caused what, and it doesn't
// diagnose anything. A month in a time I keep with care is not offered to tap, and someone I marked gone or quiet is never
// named in a comparison (core/well.ts: withMarks, monthsShown).

import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { count, when } from '../../../core/dates.ts';
import { fewer, MIN_MONTHS, monthsShown, plainly, well, withMarks, type Side } from '../../../core/well.ts';
import { goTo } from '../../../ui/go';
import { asHeader, Button, Card, Group, Row, Screen, T, type IconName } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold, Section } from '../../../ui/me/parts';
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

const counted = ([, months, good, hard]: Side) => `${good} of ${count(months, 'month')} among my best, ${hard} among my lowest`;

export default function WhatMadeMeWell() {
  const { life, files, mine } = useLife();
  const read = useMemo(() => (life ? well(files, life) : null), [files, life]);
  const found = useMemo(() => (read ? withMarks(read, mine) : null), [read, mine]);
  if (!life) return <Loading />;
  if (!found) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">Not enough to say yet</T>
          <T kind="small" soft>
            {`This needs a mood diary with ${MIN_MONTHS} months or more, each with 5 days or more. Add the file my mood diary app exports, for example Daylio or DailyBean.`}
          </T>
          <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
        </Card>
      </Screen>
    );
  }
  const good = monthsShown(found.months, 'good', mine);
  const low = monthsShown(found.months, 'hard', mine);
  const each = Math.floor(found.months.length / 3);
  const [sentence] = plainly(found.sides);
  return (
    <Screen padTop={false}>
      <T kind="small" soft>
        Patterns in my own months, not causes. It doesn&apos;t diagnose anything. For medical advice, I ask a doctor.
      </T>
      <Card>
        <T kind="heading">{asHeader(sentence)}</T>
        {found.sides.length ? null : (
          <T kind="small" soft>
            There&apos;s nothing to set them beside yet. Trips come from my photos, sleep and steps from Apple Health or Google
            Fit, people from my chats, and work from LinkedIn.
          </T>
        )}
      </Card>

      <Section>My best months</Section>
      <Months months={good} list="one of my best months" />
      <Section>My lowest months</Section>
      <T kind="small" soft>
        Lowest compared with my own months, not bad ones: a lower month can still have been a good one
      </T>
      <Months months={low} list="one of my lowest months" />

      <Fold icon="info" tint="plain" title="See how I worked it out" detail="The counts behind these words">
        <T kind="small" soft>
          {`My best months are the top third of my own months by average mood in my mood diary, my lowest months the bottom third: ${each} of each, out of ${count(found.months.length, 'month')}.`}
        </T>
        {fewer(found).map((words) => (
          <T key={words} kind="small" soft>
            {words}
          </T>
        ))}
        {found.sides.map((beside) => {
          const [icon, tint] = LOOK[beside.what] ?? ['info', 'plain'];
          return (
            <View key={beside.what} style={{ gap: 10 }}>
              <Section>{beside.what}</Section>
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

/** How many months show before "Show all". */
const FIRST = 3;

/** Months to tap, the clearest first: three, then all on asking. Each opens that month and says which list it is in. */
function Months({ months, list }: { months: string[]; list: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? months : months.slice(0, FIRST);
  return (
    <View style={{ gap: 4 }}>
      <Choices>
        {shown.map((month) => (
          <Choice key={month} title={when(month)} label={`${when(month)}, ${list}`} onPress={() => goTo(`/month/${month}`)} />
        ))}
      </Choices>
      {months.length > FIRST ? (
        <Button title={all ? 'Show fewer' : `Show all ${months.length}`} kind="quiet" onPress={() => setAll(!all)} />
      ) : null}
    </View>
  );
}
