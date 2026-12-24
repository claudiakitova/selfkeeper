// My year ahead ("My 2027"): what I'll probably do next year, guessed from my own past (src/core/ahead.ts). First who I'll
// still be writing to at the end of the year, then the dates when round numbers come, then the next month, then how much of
// everything. In the second half of a year New Year's Eve comes first of all. Every guess has ten dots: how often the same guess would have been right in my past. I can keep the
// guesses: from then on the page shows those, and says which came true as newer data comes in. The chance beside a
// person is about a habit, and the page says so. Worked out a moment after the page opens, so it opens at once.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import {
  aroundWords, bigWords, called, chanceWords, COUNTED, fairWords, goingOn, guessingDay, guessWords, howMany, keptFor, keptWords,
  lookAhead, lowWords, monthly, monthOver, monthsKept, outcome, overWords, NEEDED, outOfTen, soFar, stayed, stayedWords, WITHOUT_IT, yearAhead, yearShown, yearsToShow, type Ahead, type Fair, type Guess, type Outcome, type What,
} from '../../../core/ahead.ts';
import { MONTH_NAMES, SHORT, monthTitle, thousands, when } from '../../../core/dates.ts';
import type { Life } from '../../../core/life.ts';
import { aboutWhat, backWords, lookBack, partTitle, stayedThen, thenWords, type LookedBack } from '../../../core/lookback.ts';
import { mineKey } from '../../../core/mine.ts';
import { lately, muchWords, underIt, type Surprise } from '../../../core/surprise.ts';
import { speaksToday } from '../../../core/thisday.ts';
import { goTo } from '../../../ui/go';
import { Button, Card, Icon, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Bar, Choice, Choices, Fold, Section, useLargeText } from '../../../ui/me/parts';
import { nextMonthDay, useNextMonth } from '../../../ui/me/useNextMonth';
import { Loading } from '../../../ui/start';
import { useColors } from '../../../ui/theme';

const FIRST = 8; // how many people show before "Show all"

export default function MyYearAhead() {
  const { life, files, ends, mine, setMine, source, today, later: put, putOff } = useLife();
  useNextMonth();
  const day = life ? guessingDay(today, source === 'sample', life.people) : today;
  const [chosen, setChosen] = useState<string | null>(null);
  const asked = useLocalSearchParams<{ month?: string }>().month; // a month Today told about: in January, one of last year
  const year = chosen ?? (asked && keptFor(mine, asked.slice(0, 4)) ? asked.slice(0, 4) : yearShown(mine, day));
  const years = yearsToShow(mine, day);
  const kept = useMemo(() => keptFor(mine, year), [mine, year]);
  const unseen = useMemo(() => (life ? lately(life, files, mine, day) : []), [life, files, mine, day]);
  const [fresh, setFresh] = useState<Ahead | null>(null);
  const [back, setBack] = useState<LookedBack | null>(null); // what it would have said before, while nothing I kept can be told
  useEffect(() => {
    if (!life) return undefined;
    const wait = setTimeout(() => {
      setBack(lookBack(life, files, mine, day, ends));
      if (!kept) setFresh(lookAhead(life, files, mine, day, ends));
    }, 0);
    return () => clearTimeout(wait);
  }, [life, files, ends, mine, day, kept]);
  // the single months I have guesses for: one kept with the year, and one kept before each month after it
  const months = useMemo(() => (kept ? monthsKept(mine, year) : []), [mine, year, kept]);
  const [monthChosen, setMonthChosen] = useState<string | null>(asked ?? null);
  // seen here, so Today needn't say it: how the month that is over went
  const over = useMemo(() => (life && kept ? monthOver(mine, life, files, day, ends) : null), [life, files, ends, mine, day, kept]);
  useEffect(() => {
    if (over && !((put.ahead ?? '') > day)) putOff('ahead', nextMonthDay(day));
  }, [over, put, day, putOff]);
  const [again, setAgain] = useState(false);
  const [all, setAll] = useState(false);
  const large = useLargeText();
  const title = <Stack.Screen options={{ title: `My ${year}` }} />;
  const ahead = kept ?? fresh;
  if (!life || !ahead) return <>{title}<Loading /></>;
  if (!howMany(ahead)) {
    return (
      <Screen padTop={false}>
        {title}
        <Card>
          <T kind="subheading">Not enough to guess from yet</T>
          <T kind="small" soft>
            {`My digital self guesses from my own past. ${goingOn(ends) ? `${goingOn(ends)} ${WITHOUT_IT}` : NEEDED}`}
          </T>
          <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
        </Card>
        <Unseen months={unseen} people={life.people} />
      </Screen>
    );
  }
  const came = (guess: Guess): Outcome => (kept ? outcome(guess, life, files, day, ends, (name) => speaksToday(mine, name)) : { was: null, told: null });
  const people = ahead.stay?.people ?? [];
  const low = ahead.stay && people.length ? lowWords(ahead.stay) : null;
  const before = stayedWords(ahead.stay?.all);
  const about = Math.round(people.reduce((sum, { chance }) => sum + chance, 0));
  const shown = months.find(({ month }) => month === monthChosen) ?? months.find(({ month }) => month === day.slice(0, 7)) ?? months[months.length - 1];
  const guesses = shown ? [...ahead.guesses.filter((g) => !monthly(g)), ...shown.guesses] : ahead.guesses;
  const dates = ahead.guesses.filter((g) => g.kind === 'round').sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const eve = ahead.guesses.filter((g) => g.kind === 'eve' || g.kind === 'eveWith');
  const month = guesses.filter((g) => g.kind === 'first' || g.kind === 'two' || g.kind === 'back');
  const counted = (Object.keys(COUNTED) as What[])
    .map((what) => ({ what, of: guesses.filter((g) => 'what' in g && g.what === what).sort((a, b) => Number(a.kind === 'year') - Number(b.kind === 'year')) }))
    .filter(({ of }) => of.length);
  const monthName = MONTH_NAMES[Number((shown?.month ?? ahead.month).slice(5, 7)) - 1];

  const later = months.filter((one) => one.month !== ahead.month).flatMap((one) => one.guesses); // kept after the year's, month by month
  const results = [...[...ahead.guesses, ...later].map((guess) => came(guess).was), ...people.map(({ name }) => (kept ? stayed(name, year, life, day, ends) : null))];
  // how the month shown went, once it is over
  const known = (shown?.guesses ?? []).map((guess) => came(guess).was).filter((was) => was !== null);
  const went = shown && shown.month < day.slice(0, 7) && known.length ? `${overWords({ month: shown.month, right: known.filter(Boolean).length, of: known.length })}.` : '';
  // one month: the guesses about it, and how much of everything; first on the page when I came for that month
  const here = !!asked && months.some((one) => one.month === asked);
  const aMonth = (
    <>
      {months.length > 1 ? (
        <>
          <Section>Month by month</Section>
          <Choices pick>
            {months.map(({ month: each }) => (
              <Choice key={each} title={MONTH_NAMES[Number(each.slice(5, 7)) - 1]} on={each === shown?.month} onPress={() => setMonthChosen(each)} />
            ))}
          </Choices>
          {shown && (went || shown.on !== kept?.on) ? (
            <T kind="small" soft>
              {[shown.on === kept?.on ? '' : `Guessed on ${when(shown.on)}, before ${monthName} began.`, went].filter(Boolean).join(' ')}
            </T>
          ) : null}
        </>
      ) : null}
      {month.length ? <Section>{`My ${monthName}`}</Section> : null}
      {month.map((guess) => (
        <OneGuess key={guess.kind} big={bigWords(guess, life.people)} words={guessWords(guess, life.people)} score={guess.score} came={came(guess)} />
      ))}

      {counted.length ? <Section>How much of everything</Section> : null}
      {counted.map(({ what, of }) => (
        <Card key={what} style={{ gap: 12 }}>
          <T kind="subheading" header>{COUNTED[what][0].toUpperCase() + COUNTED[what].slice(1)}</T>
          <View style={{ flexDirection: large ? 'column' : 'row', gap: 14 }}>
            {of.map((guess) => (
              <View key={guess.kind} accessible accessibilityLabel={`${guessWords(guess, life.people)} ${fairWords(guess.score)}.${cameWords(came(guess))}`} style={{ flex: large ? undefined : 1, gap: 4 }}>
                <T kind="tiny" soft>{guess.kind === 'year' ? `All of ${year}` : guess.kind === 'than' ? `Than ${SHORT[Number(guess.at.slice(5, 7)) - 1]} ${Number(guess.at.slice(0, 4)) - 1}` : `In ${monthName}`}</T>
                <Big small>{bigWords(guess, life.people)}</Big>
                <Dots score={guess.score} />
                <T kind="tiny" soft>{guess.kind === 'year' ? `${thousands(guess.past)} in my last 12 months` : guess.kind === 'than' ? `it was ${thousands(guess.before)}` : 'or more'}</T>
                <Came how={came(guess)} />
              </View>
            ))}
          </View>
        </Card>
      ))}
    </>
  );

  return (
    <Screen padTop={false}>
      {title}
      {years.length > 1 ? (
        <Choices pick>
          {years.map((each) => (
            <Choice key={each} title={each} on={each === year} onPress={() => { setAgain(false); setAll(false); setChosen(each); }} />
          ))}
        </Choices>
      ) : null}
      <T kind="display">{`My ${year}, before it happens`}</T>
      <T soft>
        {`My digital self guessed this from my own past${ahead.from ? `, up to ${monthTitle(ahead.from)}` : ''}. The dots show how often the same guess would have been right before.`}
      </T>
      {kept ? (
        <Card tint="note">
          <T kind="subheading">{`Kept on ${when(kept.on)}`}</T>
          <T kind="small">
            {`${soFar(results)} Newer chats, photos and steps open the rest.${day.slice(0, 7) < `${year}-12` ? ' Before each month begins, my digital self adds its guesses about it.' : ''}`}
          </T>
        </Card>
      ) : (
        <Card tint="note">
          <T kind="small">{`I can keep these guesses as they are today. As ${year} goes by, this page says which came true.`}</T>
          <Button title="Keep these guesses" icon="lock" onPress={() => setMine(mineKey.ahead(year), keptWords(ahead, day))} />
        </Card>
      )}

      {back && results.every((was) => was === null) ? <Before back={back} people={life.people} /> : null}

      {here ? aMonth : null}

      {eve.length ? <Section>{"New Year's Eve"}</Section> : null}
      {eve.map((guess) => (
        <OneGuess key={guess.kind} big={bigWords(guess, life.people)} words={guessWords(guess, life.people)} score={guess.score} yearly came={came(guess)} />
      ))}

      {ahead.stay && people.length ? (
        <Card tint="accent" style={{ gap: 14 }}>
          <T kind="heading" header>{`Who will I still be writing to at the end of ${year}?`}</T>
          <View>
            <Big>{`${about} of ${people.length}`}</Big>
            <T kind="small">{`I write with ${people.length === 1 ? 'one person' : `${people.length} people`} now.${before ? ` In my past, ${before}.` : ''}`}</T>
          </View>
          {(all ? people : people.slice(0, FIRST)).map(({ name, chance }) => {
            const was = kept ? stayed(name, year, life, day, ends) : null;
            const short = called(name, life.people);
            const words = was === null ? chanceWords(chance) : was ? 'we still write' : 'we stopped for now';
            return (
              <View key={name} accessible accessibilityLabel={`${short}: ${Math.round(chance * 100)} percent, ${words}`} style={{ gap: 5 }}>
                <View style={{ flexDirection: large ? 'column' : 'row', justifyContent: 'space-between', gap: large ? 0 : 12 }}>
                  <T style={{ fontWeight: '600', flexShrink: 1 }}>{short}</T>
                  <T kind="small" soft>{`${Math.round(chance * 100)}%, ${words}`}</T>
                </View>
                <Bar done={chance} total={1} track="rgba(130, 110, 95, 0.2)" />
              </View>
            );
          })}
          {people.length > FIRST ? <Button title={all ? 'Show fewer' : `Show all ${people.length}`} kind="quiet" onPress={() => setAll(!all)} /> : null}
          {low ? <T kind="tiny" soft>{low}</T> : null}
          {goingOn(ends, ahead.stay) && !kept ? <T kind="tiny" soft>{goingOn(ends, ahead.stay)}</T> : null}
        </Card>
      ) : ahead.from && !kept ? (
        <T kind="small" soft>{goingOn(ends) ? `${goingOn(ends)} ${WITHOUT_IT}` : `Who I'll still be writing to at the end of ${year} takes three to four years of chats to guess.`}</T>
      ) : null}

      {dates.length ? <Section>{`Dates in my ${year}`}</Section> : null}
      {dates.map((guess) => (
        <OneGuess key={guessWords(guess, life.people)} over={aroundWords(guess.at, year)} big={bigWords(guess, life.people)} words={guessWords(guess, life.people)} score={guess.score} came={came(guess)} />
      ))}

      {here ? null : aMonth}

      <Unseen months={unseen} people={life.people} />

      <Fold icon="info" tint="plain" title="How it guesses" detail="Plain counting, on this phone">
        <T kind="small" soft>
          It goes back to earlier months of my life and makes the same guess, knowing only what came before. Then it counts how often it was right. A guess that was seldom right isn&apos;t shown.
        </T>
        <T kind="small" soft>
          For people it counts how often I was still writing, that much later, with someone I had written with in as many months of a year.
        </T>
        <T kind="small" soft>
          It knows my habits, not my plans or why things change. It doesn&apos;t guess about health or moods, and it leaves out anyone I keep out of Today.
        </T>
      </Fold>
      {kept && year === yearAhead(day) ? (
        again ? (
          <Card>
            <T kind="small">{`The guesses I kept on ${when(kept.on)} will be gone, and new ones made from my data as it is now.`}</T>
            <Button title="Guess again" kind="outline" onPress={() => { setAgain(false); setFresh(null); setChosen(year); setMine(mineKey.ahead(year), null); }} />
            <Button title="Keep the ones I have" onPress={() => setAgain(false)} />
          </Card>
        ) : (
          <Button title="Guess again from newer data" kind="quiet" onPress={() => setAgain(true)} />
        )
      ) : null}
    </Screen>
  );
}

/** The months that broke my habits, each with what it was, when my data says it, or a place to write it down. */
function Unseen({ months, people }: { months: Surprise[]; people: Life['people'] }) {
  if (!months.length) return null;
  return (
    <>
      <Section>{"What it didn't see coming"}</Section>
      {months.map((one) => {
        const known = one.places.length || one.note || one.who;
        return (
          <Card key={one.month}>
            <View accessible style={{ gap: 5 }}>
              <T kind="small" style={{ fontWeight: '600' }}>{monthTitle(one.month)}</T>
              <Big>{muchWords(one.much[0])}</Big>
              <T>{underIt(one, people)}</T>
            </View>
            {known ? (
              <Button title="See that month" icon="calendar" kind="quiet" onPress={() => goTo(`/month/${one.month}`)} />
            ) : (
              <Button title="What was that?" icon="note" kind="quiet" onPress={() => goTo({ pathname: '/note', params: { date: one.month } })} />
            )}
          </Card>
        );
      })}
    </>
  );
}

const cameWords = ({ was, told }: Outcome) => `${was === null ? '' : was ? ' It happened.' : " It didn't happen."}${told ? ` ${told}` : ''}`;

/** What it would have said about the last month and the last year that are over, and how that went: one row with the
 * count on it, closed at first. */
function Before({ back, people }: { back: LookedBack; people: Life['people'] }) {
  const c = useColors();
  return (
    <Fold icon="time" tint="time" title="What it would have said before" detail={`About ${aboutWhat(back.parts)}: ${backWords(back.parts).toLowerCase()}`}>
      {back.parts.map((part) => (
        <Card key={part.about} style={{ gap: 12 }}>
          <T kind="subheading" header>{partTitle(part)}</T>
          {part.guesses.map((one) => {
            const words = thenWords(one, part.about, people);
            return (
              <View key={words} accessible accessibilityLabel={`${words}${cameWords(one)}`} style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ paddingTop: 3 }}>
                  <Icon name={one.was ? 'check' : 'close'} size={13} color={one.was ? c.accent : c.soft} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <T kind="small">{words}</T>
                  {one.told ? <T kind="small" soft>{one.told}</T> : null}
                </View>
              </View>
            );
          })}
          {part.about === back.people?.year ? <T kind="small">{stayedThen(back)}</T> : null}
        </Card>
      ))}
    </Fold>
  );
}

/** The large word of a guess, in the app's own color. */
function Big({ children, small }: { children: ReactNode; small?: boolean }) {
  const c = useColors();
  return <T kind={small ? 'heading' : 'display'} style={{ color: c.accent }}>{children}</T>;
}

/** Ten dots, filled as many times in ten as it was right. */
function Dots({ score }: { score: Fair }) {
  const c = useColors();
  const n = outOfTen(score);
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: 10 }, (_, i) => (
        <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i < n ? c.accent : c.line }} />
      ))}
    </View>
  );
}

/** Whether a kept guess came true, once it is known, and what it turned out to be. A year that goes on says how far it is. */
function Came({ how: { was, told } }: { how: Outcome }) {
  const c = useColors();
  if (was === null) return told ? <T kind="small" soft>{told}</T> : null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name={was ? 'check' : 'close'} size={12} color={was ? c.accent : c.soft} />
      <T kind="small" style={{ fontWeight: '600', flexShrink: 1 }}>{told ?? (was ? 'It happened' : "It didn't")}</T>
    </View>
  );
}

function OneGuess({ over, big, words, score, yearly, came }: { over?: string; big: string; words: string; score: Fair; yearly?: boolean; came: Outcome }) {
  return (
    <Card>
      <View accessible accessibilityLabel={`${over ? `${over}. ` : ''}${words} ${fairWords(score, yearly)}.${cameWords(came)}`} style={{ gap: 5 }}>
        {over ? <T kind="small" style={{ fontWeight: '600' }}>{over}</T> : null}
        <Big>{big}</Big>
        <T>{words}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 2, marginTop: 4 }}>
          <Dots score={score} />
          <T kind="tiny" soft>{fairWords(score, yearly)}</T>
        </View>
        <Came how={came} />
      </View>
    </Card>
  );
}
