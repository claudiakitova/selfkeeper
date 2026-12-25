// Places that keep coming up: towns I searched for or posted about again and again in the last months, but not where I live or was.
// Each has what I wrote and looked up, whether I've been there, and two things to say: I want to plan it, which makes a note of mine
// that My 2027 shows, or it's only a daydream, which keeps it quiet. The rules are in core/wanted.ts. Opened from Me.

import { useState } from 'react';
import { View } from 'react-native';

import { yearComing } from '../../../core/coming.ts';
import { monthTitle } from '../../../core/dates.ts';
import { thingsOf } from '../../../core/mine.ts';
import { beenThere, cameWords, lines, othersWords, planId, planMonths, planNote, wentWords, type Decided, type WantedPlace } from '../../../core/wanted.ts';
import { DoneLine, HowOften } from '../../../ui/ahead/parts';
import { useWanted } from '../../../ui/ahead/wanted.ts';
import { Small, useParts } from '../../../ui/ahead/writing';
import { goTo } from '../../../ui/go';
import { Button, Card, Group, Label, Row, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Choice, Choices, Fold } from '../../../ui/me/parts';

export default function WantedPage() {
  const { mine, today, saveNote, deleteNote } = useLife();
  const { at, places, went, said } = useWanted(true);
  const { put } = useParts('place');
  const [open, setOpen] = useState<string | null | undefined>(undefined); // undefined: the first one I haven't said anything about

  const left = thingsOf(mine, 'place').filter(({ id }) => said(id)?.kind === 'out');
  const shown = (places ?? []).filter(({ name }) => said(name)?.kind !== 'out');
  const now = open === undefined ? shown.find(({ name }) => said(name) === null)?.name : open;
  const place = shown.findIndex(({ name }) => name === now);

  if (!places || !at) return <Screen padTop={false}>{null}</Screen>;

  const undo = (name: string) => {
    if (said(name)?.kind === 'plan') deleteNote(planId(name));
    put(name, [['plan', null], ['dream', null], ['out', null]]);
    setOpen(name);
  };
  const rows = (some: WantedPlace[]) =>
    some.length ? (
      <Group>
        {some.map((one, i) => (
          <Row key={one.name} title={one.name} detail={lineOf(one, said(one.name), today)} last={i === some.length - 1} onPress={() => setOpen(one.name)} />
        ))}
      </Group>
    ) : null;

  return (
    <Screen padTop={false}>
      {shown.length ? (
        <>
          {rows(place < 0 ? shown : shown.slice(0, place))}
          {place < 0 ? null : (
            <PlaceCard
              key={shown[place].name}
              one={shown[place]}
              been={beenThere(at, shown[place].name)}
              said={said(shown[place].name)}
              onPlan={(month) => {
                const { name } = shown[place];
                saveNote(planNote(name, month));
                put(name, [['plan', month], ['dream', null]]);
                setOpen(name);
              }}
              onDream={() => (put(shown[place].name, [['dream', today]]), setOpen(shown[place].name))}
              onOut={() => (put(shown[place].name, [['out', today]]), setOpen(null))}
              onUndo={() => undo(shown[place].name)}
            />
          )}
          {place < 0 ? null : rows(shown.slice(place + 1))}
          {went ? <HowOften words={wentWords(went)} count={went.top} note={othersWords(went)} /> : null}
        </>
      ) : (
        <Card>
          <T>No place keeps coming up now.</T>
          <T soft>A town I search for or write about in two of the last three months shows here.</T>
          <Button title="Add to my digital self" kind="plain" onPress={() => goTo('/more')} />
        </Card>
      )}
      {left.length ? (
        <Fold title="What I left out" icon="archive" tint="plain">
          <Group>
            {left.map(({ id }, i) => (
              <Row key={id} title={id} last={i === left.length - 1} right={<Button title="Put it back" kind="quiet" onPress={() => undo(id)} />} />
            ))}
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
  const wrote = lines(one, today, 20);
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
        {wrote.length > 3 ? <Button title={all ? 'Show fewer' : 'See all of them'} kind="quiet" onPress={() => setAll(!all)} /> : null}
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
