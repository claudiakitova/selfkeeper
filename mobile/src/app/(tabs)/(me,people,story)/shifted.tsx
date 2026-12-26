// What changed while I wasn't looking: two or three slow changes in how I live, each one plain sentence, with a bar for
// each year. Tapping a year shows one real thing of mine from it. "Keep this in my 2026" writes it down as a note of that
// year, with Undo in its place, and later the same place takes it out again. The rule for a change, and what is never shown, are in core/shifted.ts.

import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { changesOff, setChangesOff } from '../../../core/comesup.ts';
import type { Note } from '../../../core/life.ts';
import { marked, mineKey } from '../../../core/mine.ts';
import { CHANGED, goesUntil, lastYear, noteOf, oneFrom, type Shift } from '../../../core/shifted.ts';
import { Bars } from '../../../ui/ahead/bars';
import { DoneLine, Said, UNDO_UNTIL } from '../../../ui/ahead/parts';
import { useShifts } from '../../../ui/ahead/looking';
import { goTo } from '../../../ui/go';
import { Button, Card, Icon, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Head } from '../../../ui/story/rows';
import { useColors } from '../../../ui/theme';

export default function Shifted() {
  const { files, source, mine, setMine } = useLife();
  const { found, all, day } = useShifts();
  const [just, setJust] = useState<string[]>([]); // said a moment ago to be wrong: the way back stands in its place
  // the made-up life ended a while ago, and says so where it began
  const until = found?.length && source !== 'sample' ? goesUntil(found, files, day) : '';
  const ids = (found ?? []).map(({ id }) => id);
  const off = changesOff(mine, ids);
  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: 'What changed' }} />
      <View style={{ gap: 4 }}>
        <Head>
          <T kind="display">{CHANGED}</T>
        </Head>
        {found && !found.length ? null : <T soft>Slow changes over years. I didn’t notice them from one day to the next.</T>}
      </View>
      {!found ? <T soft>Looking over my years…</T> : null}
      {all?.map((shift) => {
        const key = mineKey.notSo('change', shift.id);
        if (!marked(mine, key)) return <Change key={shift.id} shift={shift} onWrong={() => (setJust([...just, shift.id]), setMine(key, shift.title))} />;
        return just.includes(shift.id) ? <DoneLine key={shift.id} title="I won’t see this one again." detail={shift.title} onUndo={() => setMine(key, null)} /> : null;
      })}
      {found && !found.length && !just.length ? (
        <Card>
          <T kind="subheading">Nothing here yet</T>
          <T soft>A change shows here when three years or more of my searches, my AI chats or my music tell of one.</T>
          <Button title="Add to my digital self" icon="download" onPress={() => goTo('/more')} />
        </Card>
      ) : null}
      {ids.length ? (
        <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
          {off ? (
            <T kind="small" soft>
              This isn’t on My story now. It comes back there when something else has changed.
            </T>
          ) : null}
          <Button title={off ? 'Show it on My story again' : 'Take this off My story'} kind="quiet" onPress={() => setMine(...setChangesOff(ids, !off))} />
        </View>
      ) : null}
      {until ? (
        <T kind="small" soft>
          {until}
        </T>
      ) : null}
    </Screen>
  );
}

/** One change: its sentence, its years, one from the year I tapped, and the note it can leave in my last year. */
function Change({ shift, onWrong }: { shift: Shift; onWrong: () => void }) {
  const { life, mine, notes, saveNote, deleteNote } = useLife();
  const c = useColors();
  const last = lastYear(shift);
  const [year, setYear] = useState(last);
  const one = useMemo(() => (life ? oneFrom(shift, year, life, mine) : null), [shift, year, life, mine]);
  const note = noteOf(shift);
  const kept = notes.find(({ id }) => id === note.id);
  const [just, setJust] = useState(false); // kept a moment ago: Undo, not "Remove it"
  const [took, setTook] = useState<Note | null>(null); // as I had it, with what I may have changed in it
  return (
    <>
      <Card>
        <View style={{ gap: 3 }}>
          <Head>
            <T kind="heading">{shift.title}</T>
          </Head>
          <T kind="small" soft>
            {shift.measure}
          </T>
        </View>
        <Bars bars={shift.bars.map(({ year: at, n }) => ({ key: at, title: at, n, say: `${at}, ${n} out of a hundred` }))} chosen={year} onChoose={setYear} />
        <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
          {one ? (
            <>
              <T kind="small" soft>
                {shift.over(year)}
              </T>
              <Said>{one}</Said>
            </>
          ) : null}
        </View>
        {shift.note ? (
          <T kind="tiny" soft>
            {shift.note}
          </T>
        ) : null}
        {kept || took ? null : (
          <Button
            title={`Keep this in my ${last}`}
            label={`Keep “${shift.title}” in my ${last}`}
            kind="plain"
            onPress={() => {
              saveNote(note);
              setJust(true);
            }}
          />
        )}
        {kept || took ? null : <Button title="This isn’t right" label={`“${shift.title}” isn’t right`} kind="quiet" onPress={onWrong} />}
        {kept && !just ? (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="check" size={16} color={c.accent} />
              <T kind="small">{`Kept in my ${last}.`}</T>
            </View>
            <Button
              title="Remove it"
              label={`Remove “${shift.title}” from my ${last}`}
              kind="quiet"
              onPress={() => {
                setTook(kept);
                deleteNote(note.id);
              }}
            />
          </View>
        ) : null}
      </Card>
      {kept && just ? <DoneLine title={`Kept in my ${last}.`} detail={shift.title} onUndo={() => (setTook(kept.title === note.title && kept.note === note.note ? null : kept), deleteNote(note.id), setJust(false))} /> : null}
      {took && !kept ? <DoneLine title={`I removed it from my ${last}.`} detail={UNDO_UNTIL} onUndo={() => (saveNote(took), setTook(null))} /> : null}
    </>
  );
}
