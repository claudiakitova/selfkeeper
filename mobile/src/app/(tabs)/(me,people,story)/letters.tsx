// A letter to myself: I write it, choose when it opens, and close it. While it is closed the page says only when I wrote it and until when it
// is closed. One whose day has come stands open on top, and once I have seen it, it goes to the ones before. The rules are in
// core/letters.ts. Opened from Me and from its date on My 2027.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { dateIn, RISKY } from '../../../core/ahead-me.ts';
import { OPENS_IN, letters, opensOn, sealed, sealedWords, sealing, unread, wroteWords, type Letter, type OpensIn } from '../../../core/letters.ts';
import { RemovedRow, Said } from '../../../ui/ahead/parts';
import { OnlyMine, OpenRow, RemovedCard, RemoveIt, ShowAll, Small, upTo, useApart, useParts, useRemoved, Write } from '../../../ui/ahead/writing';
import { Button, Card, Group, Heading, Icon, Label, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { Choice, Choices } from '../../../ui/me/parts';

/** This many of the ones before show at first. */
const FIRST = 3;

export default function LettersPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { today } = useLife();
  const apart = useApart();
  const { put } = useParts('toself');
  const gone = useRemoved('toself');
  const all = useMemo(() => letters(gone.mine, today, apart), [gone.mine, today, apart]); // with what I removed on this page
  const [reading] = useState(() => unread(all).map((one) => one.id)); // what has opened, on top until I leave
  const [writes, setWrites] = useState(false);
  const [every, setEvery] = useState(false);

  // what is open here is read, and Me says no more of it
  const next = unread(all).find((one) => !gone.is(one))?.id ?? null;
  useEffect(() => {
    if (next) put(next, [['seen', today]]);
  }, [next, put, today]);

  const open = all.filter((one) => reading.includes(one.id) || one.id === next);
  const closed = sealed(all);
  const held = all.filter(({ risky }) => risky);
  const past = all.filter((one) => one.seen && !open.includes(one));
  const some = every ? past : past.slice(0, upTo(past, FIRST, (one) => gone.is(one) || one.id === id));
  const empty = !closed.length && !open.length;
  return (
    <>
      <Stack.Screen options={{ title: closed.length + past.length + open.length > 1 ? 'Letters to myself' : 'A letter to myself' }} />
      <Screen padTop={false}>
        {open.map((one) => (gone.is(one) ? <RemovedCard key={one.id} one={one} gone={gone} /> : <Opened key={one.id} one={one} onOut={() => gone.remove(one)} />))}
        {closed.map((one) => (gone.is(one) ? <RemovedCard key={one.id} one={one} gone={gone} /> : <Closed key={one.id} one={one} onOut={() => gone.remove(one)} />))}
        {held.map((one) => (gone.is(one) ? <RemovedCard key={one.id} one={one} gone={gone} /> : <OnlyMine key={one.id} on={one.on} words={[one.text]} onOut={() => gone.remove(one)} />))}
        {writes || empty ? (
          <NewOne
            first={empty && !past.length}
            onNotNow={empty ? undefined : () => setWrites(false)}
            onClose={(words, opens, risky) => {
              put(newId(), [...sealing(words, opens, today), ...(risky ? [RISKY] : [])]);
              setWrites(false);
            }}
          />
        ) : (
          <Button title="Write another one" icon="plus" kind="plain" onPress={() => setWrites(true)} />
        )}
        {past.length ? (
          <View style={styles.past}>
            <Heading title="The ones before" />
            <Group>
              {some.map((one, i) =>
                gone.is(one) ? (
                  <RemovedRow key={one.id} last={i === some.length - 1} onUndo={() => gone.undo(one)} />
                ) : (
                  <OpenRow key={one.id} title={wroteWords(one, today)} line={`It opened on ${dateIn(one.opens, today)}`} last={i === some.length - 1} startOpen={one.id === id}>
                    <Said>{one.text}</Said>
                    <Small>
                      <RemoveIt what={`the letter from ${dateIn(one.on, today)}`} onPress={() => gone.remove(one)} />
                    </Small>
                  </OpenRow>
                ),
              )}
            </Group>
            <ShowAll all={past.length} shown={some.length} every={every} onChange={setEvery} />
          </View>
        ) : null}
      </Screen>
    </>
  );
}

/** A new one, when it opens, and the button that closes it. */
function NewOne({ first, onNotNow, onClose }: { first: boolean; onNotNow?: () => void; onClose: (words: string, opens: string, risky: boolean) => void }) {
  const { today } = useLife();
  const [in_, setIn] = useState<OpensIn>('year');
  const opens = opensOn(in_, today);
  return (
    <Card>
      <Write
        typing="toself:new"
        field="dread"
        label="My letter to myself"
        placeholder="What do I want to tell myself, or ask?"
        tall
        button={`Close it until ${dateIn(opens, today)}`}
        anyway="Keep it all the same"
        onClose={onNotNow}
        onKeep={(words, risky) => onClose(words, opens, risky)}
      >
        {first ? (
          <T kind="small" soft>
            It stays closed until its day. Then it is on Me.
          </T>
        ) : null}
        <View style={{ gap: 10 }}>
          <Label>When does it open?</Label>
          <Choices pick>
            {OPENS_IN.map(({ id, title }) => (
              <Choice key={id} title={title} on={in_ === id} onPress={() => setIn(id)} />
            ))}
          </Choices>
        </View>
      </Write>
    </Card>
  );
}

/** One that is closed: when I wrote it, and until when. My words show when I ask for them, here in the same place. */
function Closed({ one, onOut }: { one: Letter; onOut: () => void }) {
  const { today } = useLife();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <View style={styles.closed}>
        <Icon name={open ? 'mail' : 'lock'} size={16} />
        <T kind="subheading" style={{ flex: 1 }}>{sealedWords(one, today)}</T>
      </View>
      <T soft>{wroteWords(one, today)}</T>
      {open ? <Said>{one.text}</Said> : null}
      <Small>
        <Button title={open ? 'Close it again' : 'Open it now'} kind="quiet" onPress={() => setOpen(!open)} />
        <RemoveIt what={`the letter from ${dateIn(one.on, today)}`} onPress={onOut} />
      </Small>
    </Card>
  );
}

/** One whose day has come: my words. */
function Opened({ one, onOut }: { one: Letter; onOut: () => void }) {
  const { today } = useLife();
  return (
    <Card>
      <T kind="small" soft>{wroteWords(one, today)}</T>
      <Said>{one.text}</Said>
      <Small>
        <RemoveIt what={`the letter from ${dateIn(one.on, today)}`} onPress={onOut} />
      </Small>
    </Card>
  );
}

const styles = StyleSheet.create({
  past: { gap: 10, marginTop: 6 },
  closed: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
