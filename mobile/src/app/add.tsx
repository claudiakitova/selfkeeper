// "Open in Selfkeeper" from Send to my phone on a computer: selfkeeper://add?from=<the file's link on the home Wi-Fi>.
// One tap brings everything the computer read straight in, as if picked under Add files.

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { fromComputer, isLifeFile } from '../core/link.ts';
import { Button, Card, IconTile, Screen, T } from '../ui/kit';
import { CameIn, FunnyLine } from '../ui/add/cards';
import { useLife, type Adding } from '../ui/LifeContext';

export default function Add() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const link = fromComputer(typeof from === 'string' ? from : undefined);
  const { source, canAddFiles, downloads, importing, addFromComputer, startWithDownloads } = useLife();
  const [state, setState] = useState<'ready' | 'working' | 'done' | 'failed'>('ready');
  const [said, setSaid] = useState<Adding | null>(null);
  const before = downloads.some((d) => d.files.some((f) => isLifeFile(f.name)));

  if (!link || !canAddFiles) {
    return (
      <Screen padTop={false}>
        <Card>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <IconTile name="lock" tint="plain" />
            <T kind="subheading" style={{ flex: 1 }}>
              {link ? 'I open this link on my phone' : 'This link isn’t from my computer'}
            </T>
          </View>
          <T kind="small" soft>
            Selfkeeper takes a file only from Selfkeeper on a computer on the same Wi-Fi. On the computer I make my page, press
            Send to my phone, and scan the code with this phone&apos;s camera.
          </T>
        </Card>
      </Screen>
    );
  }

  const add = async () => {
    setState('working');
    setSaid(null);
    if (source !== 'mine') await startWithDownloads();
    const adding = await addFromComputer(link);
    setSaid(adding);
    setState(adding.came || adding.already ? 'done' : 'failed');
  };

  return (
    <Screen padTop={false}>
      <Card>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <IconTile name="download" tint="post" />
          <T kind="subheading" style={{ flex: 1 }}>
            {state === 'done' ? 'It’s in' : 'My life from my computer'}
          </T>
        </View>
        {state === 'done' ? (
          <T kind="small" soft>
            Everything Selfkeeper read on my computer is on this phone now. When I add something there, I press Send to my phone
            again, and the newer file takes the place of this one. The computer keeps its copy, my-life.selfkeeper.json, until I
            delete it.
          </T>
        ) : (
          <>
            <T kind="small" soft>
              Selfkeeper on my computer is sending what it read: chats, posts, music, places and more. It comes over my Wi-Fi from{' '}
              {link.host}, and Selfkeeper sends it nowhere from here.
            </T>
            <T kind="small">The file isn&apos;t encrypted on the way, so I do this only on a Wi-Fi I trust.</T>
            {source !== 'mine' ? (
              <T kind="small" soft>
                It becomes my own life here. The made-up life stays in Settings.
              </T>
            ) : before ? (
              <T kind="small" soft>
                It replaces the file I added from a computer before.
              </T>
            ) : null}
          </>
        )}
        {state === 'working' ? (
          <T kind="small">{importing ? `Getting ${importing.label}…` : 'Getting it from my computer…'}</T>
        ) : state === 'done' ? (
          <Button title="See my life" onPress={() => router.replace('/')} />
        ) : (
          <Button title={state === 'failed' ? 'Try again' : 'Add it'} icon="download" onPress={add} />
        )}
      </Card>
      {said ? <CameIn adding={said} /> : null}
      {said ? <FunnyLine adding={said} /> : null}
    </Screen>
  );
}
