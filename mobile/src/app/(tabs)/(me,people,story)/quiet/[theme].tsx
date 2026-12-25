// A big theme that went quiet: the months it came up by half year, the last thing I wrote about it, and how often such a
// theme came back in my own past. "Pick it up again" asks which day and makes a plan of mine; "Let it rest" never brings it
// up again. Both are undone in the same place, and the themes I let rest wait at the end of the page. The rules are in
// core/quiet.ts.

import { Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import { monthTitle } from '../../../../core/dates.ts';
import { againLine, BIG_LINE, cameBackWords, daysToPick, doneThemes, doneWith, lastOver, LET_IT_REST, markOf, pickUp, planId, quietTitle, RESTING, unmark, type QuietTheme } from '../../../../core/quiet.ts';
import { inSentence, themeOf, type Theme } from '../../../../core/themes.ts';
import { Bars } from '../../../../ui/ahead/bars';
import { useQuiet } from '../../../../ui/ahead/looking';
import { DoneLine, HowOften, Said } from '../../../../ui/ahead/parts';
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
    AccessibilityInfo.announceForAccessibility(againLine(on));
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
          <T kind="subheading">Which day?</T>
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
              AccessibilityInfo.announceForAccessibility(RESTING);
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

/** What I let rest, to bring back. Not the one on the page, which has its own Undo. */
function Resting({ but }: { but: string }) {
  const { mine, setMine } = useLife();
  const c = useColors();
  const [back, setBack] = useState<{ theme: Theme; at: number; marks: [key: string, words: string][] } | null>(null); // the one I just brought back, and where it stood
  const all = doneThemes(mine).filter(({ id }) => id !== but && id !== back?.theme.id);
  if (!all.length && !back) return null;
  const bring = (theme: Theme, at: number) => {
    const marks = unmark(theme.id);
    setBack({ theme, at, marks: marks.map(([key]) => [key, mine[key] ?? '']) });
    for (const [key, words] of marks) setMine(key, words);
    AccessibilityInfo.announceForAccessibility(`${theme.name} may come up again.`);
  };
  const undo = () => {
    for (const [key, words] of back?.marks ?? []) setMine(key, words);
    setBack(null);
  };
  const some = back ? [all.slice(0, back.at), all.slice(back.at)] : [all];
  return (
    <>
      <Section>I’m letting these rest</Section>
      {some.map((part, i) => (
        <Fragment key={i}>
          {i && back ? <DoneLine title={`${back.theme.name} may come up again.`} onUndo={undo} /> : null}
          {part.length ? (
            <Group>
              {part.map((theme, n) => (
                <Row key={theme.id} title={theme.name} right={<T style={{ color: c.accent, fontWeight: '600' }}>Bring back</T>} arrow={false} last={n === part.length - 1} onPress={() => bring(theme, all.indexOf(theme))} />
              ))}
            </Group>
          ) : null}
        </Fragment>
      ))}
    </>
  );
}
