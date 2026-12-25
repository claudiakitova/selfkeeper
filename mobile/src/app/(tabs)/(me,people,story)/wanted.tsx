// Places that keep coming up: towns I searched for or posted about again and again in the last months, but not where I live or was.
// Each has what I wrote and looked up, whether I've been there, and two things to say: I want to plan it, which makes a note of mine
// that My 2027 shows, or it's only a daydream, which keeps it quiet. One that isn't about the town goes, and says so in its place. The rules are in core/wanted.ts. Opened from Me.

import { useState } from 'react';
import { View } from 'react-native';

import { yearComing } from '../../../core/coming.ts';
import { monthTitle } from '../../../core/dates.ts';
import { thingsOf } from '../../../core/mine.ts';
import { beenThere, cameWords, lines, othersWords, planId, planMonths, planNote, wentWords, type Decided, type WantedPlace } from '../../../core/wanted.ts';
import { DoneLine, HowOften, RemovedRow } from '../../../ui/ahead/parts';
import { useWanted } from '../../../ui/ahead/wanted.ts';
import { InPlace, ShowAll, Small, useParts } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Label, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';

export default function WantedPage() {
  const { mine, today, saveNote, deleteNote } = useLife();
  const { at, places, went, said } = useWanted(true);
  const { put, takeOut } = useParts('place');
  const [open, setOpen] = useState<string | null | undefined>(undefined); // undefined: the first one I haven't said anything about
  const [out, setOut] = useState<string[]>([]); // what I left out just now
  const [back, setBack] = useState<Record<string, () => void>>({}); // what I put back just now, with the way to leave it out again

  const left = [...new Set([...thingsOf(mine, 'place').map(({ id }) => id).filter((name) => said(name)?.kind === 'out' && !out.includes(name)), ...Object.keys(back)])].sort((a, b) => a.localeCompare(b));
  const shown = (places ?? []).filter(({ name }) => said(name)?.kind !== 'out' || out.includes(name)).map((one) => ({ ...one, id: one.name }));
  const now = open === undefined ? shown.find(({ name }) => said(name) === null)?.name : open;

  if (!places || !at) return <Screen padTop={false}>{null}</Screen>;

  const undo = (name: string) => {
    if (said(name)?.kind === 'plan') deleteNote(planId(name));
    put(name, [['plan', null], ['dream', null], ['out', null]]);
    setOut(out.filter((one) => one !== name));
    setOpen(name);
  };
  const leaves = (name: string) => {
    const { [name]: _, ...others } = back;
    put(name, [['out', today]]);
    setOut([...out, name]);
    setBack(others);
    setOpen(null);
  };
  const putsBack = (name: string) => {
    setBack({ ...back, [name]: takeOut(name) });
    setOpen(name);
  };
  const notBack = (name: string) => {
    const { [name]: again, ...others } = back;
    again();
    setBack(others);
  };
  const card = (one: WantedPlace) =>
    out.includes(one.name) ? (
      <DoneLine title={`${one.name} is off this list.`} detail="Later it waits under “What I left out”." onUndo={() => undo(one.name)} />
    ) : one.name === now ? (
      <PlaceCard
        one={one}
        been={beenThere(at, one.name)}
        said={said(one.name)}
        onPlan={(month) => {
          saveNote(planNote(one.name, month));
          put(one.name, [['plan', month], ['dream', null]]);
          setOpen(one.name);
        }}
        onDream={() => (put(one.name, [['dream', today]]), setOpen(one.name))}
        onOut={() => leaves(one.name)}
        onUndo={() => undo(one.name)}
      />
    ) : null;

  return (
    <Screen padTop={false}>
      {shown.length ? (
        <>
          <InPlace some={shown} title={(one) => one.name} line={(one) => lineOf(one, said(one.name), today)} card={card} onOpen={(one) => setOpen(one.name)} />
          {went ? <HowOften words={wentWords(went)} count={went.top} note={othersWords(went)} /> : null}
        </>
      ) : (
        <Card>
          <T>No place keeps coming up now.</T>
          <T soft>A town I search for or write about in two of the last three months shows here.</T>
          <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
        </Card>
      )}
      {left.length ? (
        <Fold title="What I left out" icon="archive" tint="plain">
          <Group>
            {left.map((name, i) =>
              name in back ? (
                <RemovedRow key={name} title={`I put ${name} back.`} last={i === left.length - 1} onUndo={() => notBack(name)} />
              ) : (
                <Row key={name} title={name} last={i === left.length - 1} right={<Button title="Put it back" label={`Put ${name} back`} kind="quiet" onPress={() => putsBack(name)} />} />
              ),
            )}
          </Group>
        </Fold>
      ) : null}
    </Screen>
  );
}

const inMonth = (month: string, today: string) => (month.slice(0, 4) === today.slice(0, 4) ? monthTitle(month).replace(/ \d{4}$/, '') : monthTitle(month));
const lineOf = (one: WantedPlace, said: Decided, today: string) => (said?.kind === 'plan' ? `A plan for ${inMonth(said.month, today)}` : said?.kind === 'dream' ? 'A daydream' : cameWords(one).replace(/\.$/, ''));

/** One place: where it came up, whether I've been there, and what I say about it. */
function PlaceCard({ one, been, said, onPlan, onDream, onOut, onUndo }: { one: WantedPlace; been: string | null; said: Decided; onPlan: (month: string) => void; onDream: () => void; onOut: () => void; onUndo: () => void }) {
  const { today } = useLife();
  const [when, setWhen] = useState(false);
  const [all, setAll] = useState(false);
  const wrote = lines(one, today, Infinity);
  const some = all ? wrote : wrote.slice(0, 3);
  return (
    <>
      <Card>
        <T kind="heading" header>
          {one.name}
        </T>
        <T>{[cameWords(one), been].filter(Boolean).join(' ')}</T>
        <Label>What I wrote and looked up</Label>
        {some.map(({ text, when: day }) => (
          <View key={text} style={{ gap: 1 }}>
            <T>{text}</T>
            <T kind="tiny" soft>
              {day}
            </T>
          </View>
        ))}
        <ShowAll all={wrote.length} shown={some.length} every={all} onChange={setAll} />
        {said ? null : when ? (
          <>
            <T kind="subheading">When?</T>
            <Choices>
              {planMonths(today).map(({ month, title }) => (
                <Choice key={month} title={title} onPress={() => onPlan(month)} />
              ))}
            </Choices>
            <Button title="Not now" kind="quiet" onPress={() => setWhen(false)} />
          </>
        ) : (
          <>
            <Button title="I want to plan it" onPress={() => setWhen(true)} />
            <Button title="It’s only a daydream" kind="plain" onPress={onDream} />
            <Small>
              <Button title="It isn’t about this town" kind="quiet" onPress={onOut} />
            </Small>
          </>
        )}
      </Card>
      {said?.kind === 'plan' ? (
        <>
          <DoneLine title={`${one.name} in ${inMonth(said.month, today)} is a plan now.`} detail="It is a note of mine now, where I can add the day." onUndo={onUndo} />
          <Button title="Open the note" kind="plain" onPress={() => goTo({ pathname: '/note', params: { id: planId(one.name) } })} />
          {said.month.slice(0, 4) === yearComing(today) ? <Button title={`See it in My ${yearComing(today)}`} kind="plain" onPress={() => goTo('/ahead')} /> : null}
        </>
      ) : said?.kind === 'dream' ? (
        <DoneLine title="It stays a daydream." detail="It keeps its place in my list, without a question." onUndo={onUndo} />
      ) : null}
    </>
  );
}
