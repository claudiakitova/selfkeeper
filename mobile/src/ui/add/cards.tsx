// What the Add screens say after a file: what came in and where to see it, what went wrong with one of them, and the
// file Selfkeeper closed at, with "Try again" and "Remove it" (core/reading.ts, core/came.ts).

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';

import type { See } from '../../core/came.ts';
import { when } from '../../core/dates.ts';
import { mayLaugh } from '../../core/funny.ts';
import { firstName } from '../../core/about.ts';
import { Said } from '../ahead/parts';
import { goTo } from '../go';
import { asLine, Button, Card, IconTile, T } from '../kit';
import { useLife, type Adding } from '../LifeContext';

function open(see: See) {
  if (see.to === 'person') goTo({ pathname: '/person/[name]', params: { name: see.name } });
  else if (see.to === 'undated') goTo('/undated');
  else router.navigate(see.to === 'people' ? '/(people)/people' : '/(story)/story');
}

/** What the files I just added brought, and what I should know about each that didn't come in whole. */
export function CameIn({ adding }: { adding: Adding }) {
  const { came, problems, newer } = adding;
  const see = came?.see;
  // with a service that was here before, what is new in it, counted once; for first copies, what came in
  const line = newer && (newer.services.some((one) => !one.first) || (!newer.services.length && !see)) ? newer.line : came?.line;
  if (!line && !problems.length) return null;
  return (
    <Card tint="note">
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <IconTile name={came ? 'check' : 'info'} tint={came ? 'book' : 'plain'} />
        <View style={{ flex: 1, gap: 6 }}>
          {line ? <T kind="subheading">{asLine(line)}</T> : null}
          {problems.map((line) => (
            <T key={line} kind="small">
              {line}
            </T>
          ))}
        </View>
      </View>
      {see && came.button ? <Button title={came.button} onPress={() => open(see)} /> : null}
    </Card>
  );
}

/** One line out of what came in that made somebody laugh, with the way to its day and to another one. Nothing when there is none. */
export function FunnyLine({ adding }: { adding: Adding }) {
  const { mine, files } = useLife();
  const [n, setN] = useState(0);
  const all = useMemo(() => mayLaugh(adding.funny ?? [], mine, files.moods), [adding, mine, files]);
  if (!all.length) return null;
  const { text, day, who } = all[n % all.length];
  return (
    <Card>
      <T kind="small" soft>
        {who ? `${firstName(who)} laughed at this on ${when(day)}` : `I laughed about this on ${when(day)}`}
      </T>
      <Said>{text}</Said>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28 }}>
        <Button title="Open that day" kind="quiet" onPress={() => goTo({ pathname: '/day/[day]', params: { day } })} />
        {all.length > 1 ? <Button title="Another one" kind="quiet" onPress={() => setN(n + 1)} /> : null}
      </View>
    </Card>
  );
}

/** Asks once before a file I added goes: what it brought goes with it. */
export function askToRemove(label: string, remove: () => void) {
  Alert.alert(`Remove ${label}?`, 'What it added leaves my story. My own copy of the file stays where I keep it.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: remove },
  ]);
}

/** The files Selfkeeper closed at while reading. Nothing when there are none. */
export function StoppedFiles() {
  const { stops, tryAgain, removeDownload, dropLost, importing } = useLife();
  const [said, setSaid] = useState<string | null>(null);
  const again = async (id?: string) => {
    setSaid(null);
    setSaid(await tryAgain(id));
  };
  const busy = !!importing;
  if (!stops.files.length && !stops.lost && !stops.waits && !said) return null;
  return (
    <>
      {stops.files.map((file) => (
        <Card key={file.id}>
          <T kind="subheading">{`Selfkeeper closed while it was reading ${file.label}`}</T>
          <T kind="small">
            {file.shown ? 'What this file added before is still here, and so is everything else.' : 'This file is not in yet. Everything it read before is here.'} It
            may be too big for this phone. Selfkeeper on a computer can read it, and Send to my phone brings it here.
          </T>
          <Button title="Try again" icon="refresh" onPress={() => void again(file.id)} disabled={busy} />
          <Button title="Remove it" kind="plain" onPress={() => askToRemove(file.label, () => void removeDownload(file.id))} disabled={busy} />
        </Card>
      ))}
      {stops.lost ? (
        <Card>
          <T kind="subheading">{`Selfkeeper closed while it was taking in ${stops.lost}`}</T>
          <T kind="small">
            Nothing of it is in. I can add it once more. If it closes again, Selfkeeper on a computer can read it, and Send to my phone
            brings it here.
          </T>
          <Button title="OK" kind="plain" onPress={dropLost} />
        </Card>
      ) : null}
      {stops.waits ? (
        <Card>
          <T kind="small">It closed twice in a row, so my other new files wait until I say so.</T>
          <Button title="Read the others" onPress={() => void again()} disabled={busy} />
        </Card>
      ) : null}
      {said ? <T kind="small">{said}</T> : null}
    </>
  );
}
