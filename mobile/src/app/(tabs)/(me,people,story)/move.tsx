// Do I expect to move? I answer first; then I see how it went for other people of my age who said the same, from a US study, or no
// number when it has none for my age. In a year it asks once how it went. The rules and the study are in core/move.ts. Opened from Me.

import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { fileNotes } from '../../../core/about.ts';
import { dateIn, type Part } from '../../../core/ahead-me.ts';
import { askWords, BORN_KEY, cameWords, hasNumbers, howWords, isDue, moves, myBirthYear, NOBODY, saidWords, SAYS, saying, study, thenWords, waiting, type Move } from '../../../core/move.ts';
import { topNumbers } from '../../../core/me.ts';
import { DoneLine, HowOften, RemovedRow } from '../../../ui/ahead/parts';
import { OpenRow, RemovedCard, RemoveIt, Small, useParts, useRemoved } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Heading, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices } from '../../../ui/me/parts';
import { Problem, YearField } from '../../../ui/story/when';

export default function MovePage() {
  const { mine, setMine, notes, files, today } = useLife();
  const { put } = useParts('move');
  const gone = useRemoved('move');
  const all = useMemo(() => moves(gone.mine, today), [gone.mine, today]); // with what I removed on this page
  const { born, typed } = useMemo(() => {
    const told = [...notes, ...fileNotes(files)];
    return { born: myBirthYear(mine, told), typed: myBirthYear({ ...mine, [BORN_KEY]: '' }, told) === null };
  }, [mine, notes, files]);
  const [changes, setChanges] = useState(false);
  const [told, setTold] = useState<string | null>(null); // the answer I said just now how it went for
  const [fresh, setFresh] = useState(false); // I answered a moment ago: the field for my year stands open

  const open = waiting(all.filter((one) => !gone.is(one)));
  const removed = open ? undefined : all.find((one) => gone.is(one) && one.came === null); // a new answer stands in its place
  const due = open !== null && isDue(open, today);
  const now = told ? all.find(({ id, came }) => id === told && came) : undefined;
  const before = all.filter((one) => one.came !== null && one !== now);
  const other = hasNumbers(born, today) === false; // I'm of an age the study has nothing for
  const seen = born === null ? 'I answer first. Then, with the year I was born, I see how many people of my age who said the same moved.' : 'I answer first. Then I see how many of the people who said the same moved.';

  // it asks on one day only: the first on which I see it
  const first = due && open.asked === null ? open.id : null;
  useEffect(() => {
    if (first) put(first, [['asked', today]]);
  }, [first, put, today]);

  const whatOf = (one: Move) => `what I said on ${dateIn(one.on, today)}`;
  const answer = (parts: Part[]) => {
    put(open && !due ? open.id : newId(), parts);
    setChanges(false);
    setTold(null);
    setFresh(true);
  };

  return (
    <Screen padTop={false}>
      {removed ? <RemovedCard one={removed} gone={gone} /> : null}
      {now ? <DoneLine title={cameWords(now)} detail={thenWords(now)} onUndo={() => (put(now.id, [['came', null]]), setTold(null))} /> : null}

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
          <RemoveIt what={whatOf(open)} onPress={() => gone.remove(open)} />
        </Card>
      ) : open && !changes ? (
        <>
          <Card>
            <T kind="subheading">{saidWords(open, today)}</T>
            <T soft>{askWords(open, today)}</T>
            <Small>
              <Button title="Change my answer" kind="quiet" onPress={() => setChanges(true)} />
              <RemoveIt what={whatOf(open)} onPress={() => gone.remove(open)} />
            </Small>
          </Card>
          <Others one={open} born={born} onBorn={(year) => setMine(BORN_KEY, year)} typed={typed} fresh={fresh} />
          {study(born, open.said, today) ? <MyOwn /> : null}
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
            {other ? 'In a year it asks me how it went.' : seen}
          </T>
          {changes && open ? <Button title="Leave it as it was" kind="quiet" onPress={() => setChanges(false)} /> : null}
        </Card>
      )}

      {before.length ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <Heading title="What I said before" />
          <Group>
            {before.map((one, i) =>
              gone.is(one) ? (
                <RemovedRow key={one.id} last={i === before.length - 1} onUndo={() => gone.undo(one)} />
              ) : (
                <OpenRow key={one.id} title={thenWords(one)} line={dateIn(one.on, today)} last={i === before.length - 1}>
                  <RemoveIt what={whatOf(one)} onPress={() => gone.remove(one)} />
                </OpenRow>
              ),
            )}
          </Group>
        </View>
      ) : null}
    </Screen>
  );
}

/** How it went for others of my age who said the same. Without my year of birth, the way to say it; outside the study's ages, nothing.
 * `typed`: I said the year here and nowhere else, so here is where I change it. The old one stays until I keep another. */
function Others({ one, born, onBorn, typed, fresh }: { one: Move; born: number | null; onBorn: (year: string) => void; typed: boolean; fresh: boolean }) {
  const { today } = useLife();
  const [asks, setAsks] = useState(fresh && !born);
  const [year, setYear] = useState('');
  const [problem, setProblem] = useState('');
  const found = study(born, one.said, today);
  const asking = (on: boolean) => {
    setYear('');
    setProblem('');
    setAsks(on);
  };
  const keep = () => {
    if (!/^(19|20)\d\d$/.test(year)) return setProblem('A year has four digits, like 1990.');
    if (year > today.slice(0, 4)) return setProblem('That is still to come.');
    onBorn(year);
    asking(false);
  };
  const field = (
    <>
      {born ? <T kind="subheading">The year I was born</T> : null}
      <YearField value={year} label="The year I was born" autoFocus onChange={(value) => (setYear(value), setProblem(''))} />
      <Problem words={problem} />
      <Button title="Keep it" disabled={!year} onPress={keep} />
      <Button title={born ? 'Leave it as it was' : 'Not now'} kind="quiet" onPress={() => asking(false)} />
    </>
  );
  const change = !typed ? null : asks ? field : <Button title={`I was born in ${born}. Change it`} kind="quiet" onPress={() => asking(true)} />;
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
          {NOBODY}
        </T>
        {change}
      </Card>
    ) : null;
  return (
    <Card>
      <T>To see how many others moved, it needs the year I was born.</T>
      {asks ? field : <Button title="Say when I was born" kind="quiet" onPress={() => asking(true)} />}
    </Card>
  );
}

/** For someone who began with this question and has nothing of their own here yet: where the rest comes from. */
function MyOwn() {
  const { life, canAddFiles, canReadPhotos } = useLife();
  if (!life || topNumbers(life, 0).length || !(canAddFiles || canReadPhotos)) return null;
  return (
    <Card tint="accent">
      <T kind="subheading">These numbers are other people’s</T>
      <T kind="small">My own come from what I already have: photos, chats, posts and music. One at a time is enough.</T>
      <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
    </Card>
  );
}
