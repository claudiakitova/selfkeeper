// A big theme that went quiet: the months it came up by half year, the last thing I wrote about it, and how often such a
// theme came back in my own past. "Pick it up again" asks which day and makes a plan of mine; "Let it rest" never brings it
// up again. Both are undone in the same place. The themes I let rest wait at the end of the page, to bring back, and on a page
// of their own, /quiet/rest, that My story opens from under my years. The rules are in core/quiet.ts.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { monthTitle } from '../../../../core/dates.ts';
import { againLine, BIG_LINE, cameBackWords, daysToPick, doneThemes, doneWith, lastOver, LET_IT_REST, markOf, pickUp, planId, quietTitle, REST, RESTING, unmark, type QuietTheme } from '../../../../core/quiet.ts';
import type { Mine } from '../../../../core/mine.ts';
import { inSentence, themeOf } from '../../../../core/themes.ts';
import { Bars } from '../../../../ui/ahead/bars';
import { useQuiet } from '../../../../ui/ahead/looking';
import { DoneLine, HowOften, RemovedRow, Said } from '../../../../ui/ahead/parts';
import { Button, Card, Group, Row, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Choice, Choices, Section } from '../../../../ui/me/parts';
import { Head } from '../../../../ui/story/rows';
import { useColors } from '../../../../ui/theme';

export default function QuietPage() {
  const { theme: id = '' } = useLocalSearchParams<{ theme: string }>();
  const { all, back } = useQuiet();
  const theme = themeOf(id);
  const one = all?.find((some) => some.theme.id === id);
  if (id === REST)
    return (
      <Screen padTop={false}>
        <Stack.Screen options={{ title: 'What I let rest' }} />
        <Resting but="" alone />
      </Screen>
    );
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: theme?.name ?? '' }} />
      {!all ? <T soft>Looking over my years…</T> : null}
      {one ? <Quiet one={one} back={back ? cameBackWords(back) : null} count={back} /> : null}
      {all && !one ? (
        <Card>
          <T>{theme ? `Nothing to say about ${inSentence(theme)} now.` : 'Nothing here now.'}</T>
        </Card>
      ) : null}
      {all ? <Resting but={one ? id : ''} /> : null}
    </Screen>
  );
}

function Quiet({ one, back, count }: { one: QuietTheme; back: string | null; count: ReturnType<typeof useQuiet>['back'] }) {
  const { life, mine, today, setMine, saveNote, deleteNote } = useLife();
  const [asking, setAsking] = useState(false);
  const { theme, bars, last, until } = one;
  const { state, day } = markOf(mine, one, today);
  const pick = (on: string) => {
    const { marks, note } = pickUp(theme, on);
    for (const [key, words] of marks) setMine(key, words);
    saveNote(note);
    setAsking(false);
  };
  const undo = () => {
    if (day) deleteNote(planId(theme.id, day));
    for (const [key, words] of unmark(theme.id)) setMine(key, words);
  };
  return (
    <>
      <View style={{ gap: 4 }}>
        <Head>
          <T kind="display">{quietTitle(one, today)}</T>
        </Head>
        <T soft>{BIG_LINE}</T>
      </View>
      {last ? (
        <Card>
          <T kind="small" soft>
            {lastOver(last, life?.people ?? [], today)}
          </T>
          <Said>{last.text}</Said>
        </Card>
      ) : null}
      {state === 'again' ? <DoneLine title={`${againLine(day!)}.`} detail="It’s a plan of mine now." onUndo={undo} /> : null}
      {state === 'done' ? <DoneLine title={`${RESTING}.`} detail="It won’t come up again. Everything I wrote about it stays in my story." onUndo={undo} /> : null}
      {state === 'open' && asking ? (
        <Card>
          <T kind="subheading" header>
            Which day?
          </T>
          <Choices>
            {daysToPick(today).map(([title, on]) => (
              <Choice key={title} title={title} label={`${title}, ${againLine(on).replace('Again on ', '')}`} onPress={() => pick(on)} />
            ))}
          </Choices>
          <Button title="Not now" kind="quiet" onPress={() => setAsking(false)} />
        </Card>
      ) : null}
      {state === 'open' && !asking ? (
        <View style={{ gap: 10 }}>
          <Button title="Pick it up again" onPress={() => setAsking(true)} />
          <Button
            title={LET_IT_REST}
            kind="plain"
            onPress={() => {
              const [key, words] = doneWith(theme.id, today);
              setMine(key, words);
            }}
          />
        </View>
      ) : null}
      <Card>
        <T kind="small" soft>
          Months it came up, by half year
        </T>
        <Bars bars={bars.map(({ key, title, n }) => ({ key, title, n, say: `${title}, ${n === 1 ? '1 month' : `${n} months`}` }))} most={6} />
        {until ? (
          <T kind="tiny" soft>
            {`My copies go until ${monthTitle(until)}.`}
          </T>
        ) : null}
      </Card>
      {back && count && state !== 'done' ? <HowOften words={back} count={count} /> : null}
    </>
  );
}

/** What I let rest, to bring back. Not the one on the page (`but`), which has its own Undo. `alone`: on the page of its own. */
function Resting({ but, alone }: { but: string; alone?: boolean }) {
  const { mine, setMine } = useLife();
  const c = useColors();
  const [back, setBack] = useState<Mine>({}); // the marks of those I just brought back: each stays in its place, with Undo
  const all = doneThemes({ ...mine, ...back }).filter(({ id }) => id !== but);
  if (!all.length)
    return alone ? (
      <Card>
        <T>Nothing here now.</T>
      </Card>
    ) : null;
  const marks = (id: string) => unmark(id).map(([key]) => key);
  const bring = (id: string) => {
    setBack({ ...back, ...Object.fromEntries(marks(id).flatMap((key) => (mine[key] ? [[key, mine[key]]] : []))) });
    for (const key of marks(id)) setMine(key, '');
  };
  const undo = (id: string) => {
    for (const key of marks(id)) if (back[key]) setMine(key, back[key]);
    setBack(Object.fromEntries(Object.entries(back).filter(([key]) => !marks(id).includes(key))));
  };
  return (
    <>
      {alone ? <T soft>They don’t come up again until I bring them back.</T> : <Section>What I let rest</Section>}
      <Group>
        {all.map(({ id, name }, i) =>
          marks(id).some((key) => back[key]) ? (
            <RemovedRow key={id} title={`${name} may come up again.`} last={i === all.length - 1} onUndo={() => undo(id)} />
          ) : (
            <Row key={id} title={name} right={<T style={{ color: c.accent, fontWeight: '600' }}>Bring back</T>} arrow={false} last={i === all.length - 1} onPress={() => bring(id)} />
          ),
        )}
      </Group>
    </>
  );
}
