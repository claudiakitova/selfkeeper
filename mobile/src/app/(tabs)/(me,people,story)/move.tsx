// Do I expect to move? I answer first; then I see how it went for other people of my age who said the same, from a US study, or no
// number when it has none for my age. In a year it asks once how it went. The rules and the study are in core/move.ts. Opened from Me.

import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { fileNotes } from '../../../core/about.ts';
import { dateIn, dayAhead, type Part } from '../../../core/ahead-me.ts';
import { mineKey } from '../../../core/mine.ts';
import { askOn, BORN_KEY, cameWords, hasNumbers, howWords, isDue, moves, myBirthYear, saidWords, SAYS, saying, study, thenWords, waiting, type Move } from '../../../core/move.ts';
import { DoneLine, HowOften } from '../../../ui/ahead/parts';
import { OpenRow, Small, useParts } from '../../../ui/ahead/writing';
import { Button, Card, Group, Heading, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices } from '../../../ui/me/parts';
import { Problem, YearField } from '../../../ui/story/when';

export default function MovePage() {
  const { mine, setMine, notes, files, today } = useLife();
  const { put, takeOut } = useParts('move');
  const all = useMemo(() => moves(mine, today), [mine, today]);
  const born = useMemo(() => myBirthYear(mine, [...notes, ...fileNotes(files)]), [mine, notes, files]);
  const [changes, setChanges] = useState(false);
  const [told, setTold] = useState<string | null>(null); // the answer I said just now how it went for
  const [took, setTook] = useState<{ back: () => void } | null>(null);

  const open = waiting(all);
  const due = open !== null && isDue(open, today);
  const now = told ? all.find(({ id, came }) => id === told && came) : undefined;
  const before = all.filter((one) => one.came !== null && one !== now);
  const other = hasNumbers(born, today) === false; // I'm of an age the study has nothing for

  // it asks on one day only: the first on which I see it
  const first = due && open.asked === null ? open.id : null;
  useEffect(() => {
    if (first) put(first, [['asked', today]]);
  }, [first, put, today]);

  const answer = (parts: Part[]) => {
    put(open && !due ? open.id : newId(), parts);
    setChanges(false);
    setTold(null);
    setTook(null);
  };

  return (
    <Screen padTop={false}>
      {took ? <DoneLine title="I took it out." onUndo={() => (took.back(), setTook(null))} /> : null}
      {now ? <DoneLine title={cameWords(now)} detail={`${thenWords(now)}.`} onUndo={() => (put(now.id, [['came', null]]), setTold(null))} /> : null}

      {due ? (
        <Card>
          <T soft>{`${saidWords(open, today)}.`}</T>
          <T kind="heading" header>
            {howWords(open, today)}
          </T>
          <Choices>
            <Choice title="Yes" onPress={() => (put(open.id, [['came', 'yes']]), setTold(open.id))} />
            <Choice title="No" onPress={() => (put(open.id, [['came', 'no']]), setTold(open.id))} />
          </Choices>
          <Button title="Take it out" kind="quiet" onPress={() => setTook({ back: takeOut(open.id) })} />
        </Card>
      ) : open && !changes ? (
        <>
          <Card>
            <T kind="subheading">{`${saidWords(open, today)}.`}</T>
            <T soft>{`It asks me how it went on ${dayAhead(askOn(open), today)}.`}</T>
            <Small>
              <Button title="Change my answer" kind="quiet" onPress={() => setChanges(true)} />
              <Button title="Take it out" kind="quiet" onPress={() => setTook({ back: takeOut(open.id) })} />
            </Small>
          </Card>
          <Others one={open} born={born} onBorn={(year) => setMine(BORN_KEY, year)} typed={mine[mineKey.part('move', 'me', 'born')] !== undefined} />
        </>
      ) : now ? (
        <Button title="Answer again for the next year" kind="plain" onPress={() => (setTold(null), setChanges(true))} />
      ) : (
        <Card>
          <T kind="heading" header>
            Do I expect to move within a year?
          </T>
          <Choices pick>
            {SAYS.map(({ value, title }) => (
              <Choice key={value} title={title} on={open?.said === value} onPress={() => answer(saying(value, today))} />
            ))}
          </Choices>
          <T kind="small" soft>
            {other ? 'In a year it asks me how it went.' : 'I answer first. Then I see how it went for other people who said the same.'}
          </T>
          {changes && open ? <Button title="Leave it as it was" kind="quiet" onPress={() => setChanges(false)} /> : null}
        </Card>
      )}

      {before.length ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <Heading title="What I said before" />
          <Group>
            {before.map((one, i) => (
              <OpenRow key={one.id} title={thenWords(one)} line={dateIn(one.on, today)} last={i === before.length - 1}>
                <Button title="Take it out" kind="quiet" onPress={() => setTook({ back: takeOut(one.id) })} />
              </OpenRow>
            ))}
          </Group>
        </View>
      ) : null}
    </Screen>
  );
}

/** How it went for others of my age who said the same. Without my year of birth, the way to say it; outside the study's ages, nothing. */
function Others({ one, born, onBorn, typed }: { one: Move; born: number | null; onBorn: (year: string | null) => void; typed: boolean }) {
  const { today } = useLife();
  const [asks, setAsks] = useState(false);
  const [year, setYear] = useState('');
  const [problem, setProblem] = useState('');
  const found = study(born, one.said, today);
  const change = typed ? <Button title={`I was born in ${born}. Change it`} kind="quiet" onPress={() => (onBorn(null), setYear(''), setAsks(true))} /> : null;
  if (found)
    return (
      <HowOften words={found.words} count={found.count} note={found.note}>
        {change}
      </HowOften>
    );
  if (born)
    return typed ? (
      <Card>
        <T kind="small" soft>
          The study I look this up in has nobody of my age.
        </T>
        {change}
      </Card>
    ) : null;
  const keep = () => {
    const n = Number(year);
    if (!/^(19|20)\d\d$/.test(year) || n > Number(today.slice(0, 4))) return setProblem('A year has four digits, like 1990.');
    onBorn(year);
  };
  return (
    <Card>
      <T>To see how it went for others, it needs the year I was born.</T>
      {asks ? (
        <>
          <YearField value={year} label="The year I was born" autoFocus onChange={(value) => (setYear(value), setProblem(''))} />
          <Problem words={problem} />
          <Button title="Keep it" disabled={!year} onPress={keep} />
        </>
      ) : (
        <Button title="Say when I was born" kind="quiet" onPress={() => setAsks(true)} />
      )}
    </Card>
  );
}
