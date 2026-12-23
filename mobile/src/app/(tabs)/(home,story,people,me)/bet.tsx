// My steps bet: my digital self guesses whether I'll walk more today than yesterday, or this week than last week, and so
// do I (src/core/bets.ts). Its guess is closed until mine is in and the day or the week is over; then this page says who
// was right. Steps come in from Health by themselves. Losing costs nothing, and it says plainly how often it is right.

import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { guessingDay } from '../../../core/ahead.ts';
import { betFor, betNotes, lastSteps, monday, opened, openedWords, openNow, opensWhen, question, seal, sealed, scoreWords, tally, wasWords, type Bet, type BetKind } from '../../../core/bets.ts';
import { dayNumber, when } from '../../../core/dates.ts';
import { mineKey, said } from '../../../core/mine.ts';
import { goTo } from '../../../ui/go';
import { Button, Card, Icon, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold, Section } from '../../../ui/me/parts';
import { Loading } from '../../../ui/start';
import { useColors } from '../../../ui/theme';

const SHOWN = 10; // how many bets that are over show

export default function MyStepsBet() {
  const { life, mine, setMine, source, today: now, phone } = useLife();
  const sample = source === 'sample';
  const today = life ? guessingDay(now, sample, life.people) : now;
  const [hour] = useState(() => new Date().getHours()); // the hour the page opened
  // on the made-up life it is always the morning after her last steps, so there is something to try
  const open = useMemo(() => openNow(today, sample ? 9 : hour), [today, sample, hour]);
  const bets = useMemo(() => (life ? open.map(({ kind, at }) => betFor(life, kind, at)).filter((bet) => bet !== null) : []), [life, open]);
  const over = useMemo(() => (life ? opened(life, mine, today) : []), [life, mine, today]);
  const title = <Stack.Screen options={{ title: 'My steps bet' }} />;
  if (!life) return <>{title}<Loading /></>;

  const last = lastSteps(life, today);
  const fresh = last !== null && dayNumber(today) - dayNumber(last) <= 2;
  const waiting = (['day', 'week'] as const)
    .map((kind) => ({ kind, at: kind === 'day' ? today : monday(today) }))
    .filter(({ kind, at }) => sealed(mine, kind, at) && !bets.some((bet) => bet.kind === kind));
  const { my, its, of } = tally(over);
  const close = (bet: Bet, more: boolean) => {
    const key = mineKey.bet(bet.kind, bet.at);
    setMine(key, said(seal(mine, bet, more), key) ?? null);
  };

  return (
    <Screen padTop={false}>
      {title}
      <T kind="display">Do I know myself better than it does?</T>
      <T soft>My digital self guesses from my past steps, and I guess too. I see its guess once the steps are in.</T>

      {bets.map((bet) => (
        <OneBet key={bet.kind + bet.at} bet={bet} was={wasWords(life, bet)} mine={sealed(mine, bet.kind, bet.at)?.my ?? null} sample={sample} close={(more) => close(bet, more)} />
      ))}
      {waiting.map(({ kind, at }) => (
        <Closed key={kind + at} kind={kind} my={sealed(mine, kind, at)!.my} sample={sample} />
      ))}

      {!bets.length && !waiting.length ? (
        <Card>
          <T kind="subheading">{fresh ? 'The next bet opens in the morning' : last ? `My newest steps are from ${when(last)}` : 'No steps yet'}</T>
          <T kind="small" soft>
            {fresh ? 'I can bet on a day until noon, and on a week on its Monday and Tuesday. It needs yesterday’s steps and a few weeks before them.' : 'The bet needs yesterday’s steps. With Health turned on, new days come in when I open Selfkeeper.'}
          </T>
          {!fresh && phone.can.health ? <Button title="Steps from Health" icon="heart" onPress={() => goTo('/health')} /> : null}
        </Card>
      ) : null}

      {over.length ? (
        <>
          <Section>So far</Section>
          <Card>
            <View accessible accessibilityLabel={`I was right ${my} of ${of} times. My digital self was right ${its} of ${of} times.`} style={{ flexDirection: 'row', gap: 14 }}>
              <Tally n={my} of={of} who="I was right" />
              <Tally n={its} of={of} who="My digital self was right" />
            </View>
          </Card>
          {over.slice(0, SHOWN).map((bet) => (
            <Card key={bet.kind + bet.at} style={{ gap: 2 }}>
              <T kind="small" soft>{bet.kind === 'day' ? when(bet.at) : `The week of ${when(bet.at)}`}</T>
              <T>{openedWords(bet)}</T>
            </Card>
          ))}
        </>
      ) : null}

      <Fold icon="info" tint="plain" title="How it guesses" detail="Plain counting, on this phone">
        {betNotes.map((note) => (
          <T key={note} kind="small" soft>{note}</T>
        ))}
      </Fold>
    </Screen>
  );
}

/** A bet I can still make, or the one I just made. */
function OneBet({ bet, was, mine, sample, close }: { bet: Bet; was: string; mine: boolean | null; sample: boolean; close: (more: boolean) => void }) {
  const [chosen, setChosen] = useState<boolean | null>(null);
  if (mine !== null) return <Closed kind={bet.kind} my={mine} sample={sample} />;
  return (
    <Card style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <T kind="heading" header>{question(bet.kind)}</T>
        <T kind="small" soft>{was}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Lock />
        <T kind="small" style={{ flex: 1 }}>{`Its guess is in, and closed. ${scoreWords(bet.kind, bet.score)}`}</T>
      </View>
      <Choices pick>
        <Choice title="More" label="My guess: more" on={chosen === true} onPress={() => setChosen(true)} />
        <Choice title="Less" label="My guess: less" on={chosen === false} onPress={() => setChosen(false)} />
      </Choices>
      <Button title="Close my guess" icon="lock" disabled={chosen === null} onPress={() => chosen !== null && close(chosen)} />
    </Card>
  );
}

/** Both guesses are in. Mine can be read, its guess stays closed. The made-up life has no tomorrow, and says so. */
function Closed({ kind, my, sample }: { kind: BetKind; my: boolean; sample: boolean }) {
  return (
    <Card tint="accent">
      <View accessible style={{ flexDirection: 'row', gap: 12 }}>
        <Lock />
        <View style={{ flex: 1, gap: 4 }}>
          <T kind="subheading">{question(kind)}</T>
          <T>{`I said ${my ? 'more' : 'less'}. Its guess is closed.`}</T>
          <T kind="small" soft>{sample ? "Irene's steps end here, so this one stays closed. With my own steps it opens." : opensWhen(kind)}</T>
        </View>
      </View>
    </Card>
  );
}

function Lock() {
  const c = useColors();
  return <View style={{ paddingTop: 2 }}><Icon name="lock" size={18} color={c.accent} /></View>;
}

function Tally({ n, of, who }: { n: number; of: number; who: string }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T kind="display" style={{ color: c.accent }}>{`${n} of ${of}`}</T>
      <T kind="small" soft>{who}</T>
    </View>
  );
}
