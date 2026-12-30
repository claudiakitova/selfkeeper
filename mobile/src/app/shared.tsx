// A file another app sent here ("Selfkeeper" in its share sheet): what it is, and "Add it". It is read as if picked
// under Add files; "Not this one" deletes the copy the phone made. Nothing is read before I say so.

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { itsIn } from '../core/renew.ts';
import { isNote, noteIn, sharedFile, sharedWords } from '../core/shared.ts';
import { clearShared, sharedText } from '../data/imports';
import { ItsIn } from '../ui/add/again';
import { CameIn, FunnyLine } from '../ui/add/cards';
import { StrangeFiles } from '../ui/add/unknown';
import { goTo } from '../ui/go';
import { Avatar, Button, Card, IconTile, Screen, T } from '../ui/kit';
import { useLife, type Adding } from '../ui/LifeContext';

export default function SharedFile() {
  const { file } = useLocalSearchParams<{ file?: string }>();
  const shared = sharedFile(typeof file === 'string' ? file : undefined);
  // each file is a page of its own: a second chat sent while the first is on screen starts over
  return <Page key={file} shared={shared} />;
}

function Page({ shared }: { shared: ReturnType<typeof sharedFile> }) {
  const { source, importing, addShared, startWithDownloads, today, mine } = useLife();
  const [working, setWorking] = useState(false);
  const [adding, setAdding] = useState<Adding | null>(null);

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!shared) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">This isn&apos;t a file I sent here</T>
          <T kind="small" soft>
            In another app I tap Share and choose Selfkeeper. Or I pick a file myself under Add to my digital self.
          </T>
          <Button title="Add to my digital self" onPress={() => goTo('/more')} />
        </Card>
      </Screen>
    );
  }

  const words = sharedWords(shared);
  const add = async () => {
    setWorking(true);
    try {
      if (source !== 'mine') await startWithDownloads();
      setAdding(await addShared(shared.uri));
    } finally {
      setWorking(false);
    }
  };
  // a note from Notes has no date in its file: it opens as a note of mine, where I check the day before I save it
  if (isNote(shared)) {
    const open = async () => {
      setWorking(true);
      try {
        if (source !== 'mine') await startWithDownloads();
        const note = noteIn(await sharedText(shared.uri), shared.name);
        clearShared();
        router.replace({ pathname: '/note', params: note });
      } finally {
        setWorking(false);
      }
    };
    return (
      <Screen padTop={false}>
        <Card tint="accent" style={{ gap: 14 }}>
          <T kind="heading" header>
            {shared.name.replace(/\.[^.]+$/, '')}
          </T>
          <T kind="small">A note I sent here. Its file doesn&apos;t say when I wrote it, so I choose the day before I save it.</T>
          <Button title="Add it as a note" icon="note" onPress={() => void open()} disabled={working} />
        </Card>
      </Screen>
    );
  }
  if (adding) {
    const said = itsIn(adding.newer, today, mine);
    // a file's answer starts the page over, so what came in is at the top of the screen
    return (
      <Screen key={adding.strange?.length ?? 0} padTop={false}>
        {said && adding.newer ? <ItsIn said={said} newer={adding.newer} problems={adding.problems} /> : <CameIn adding={adding} />}
        <FunnyLine adding={adding} />
        <StrangeFiles adding={adding} onAnswered={setAdding} />
        <Button title={adding.came || adding.already || adding.strange?.length ? 'Go to my life' : 'Close'} kind="plain" onPress={leave} />
      </Screen>
    );
  }
  return (
    <Screen padTop={false}>
      <Card tint="accent" style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          {words.person ? <Avatar name={words.person} /> : <IconTile name="download" tint="post" size={42} />}
          <View style={{ flex: 1, gap: 1 }}>
            <T kind="heading" header>
              {words.title}
            </T>
            {words.from ? (
              <T kind="small" soft>
                {words.from}
              </T>
            ) : null}
          </View>
        </View>
        <T kind="small">{words.text}</T>
        {source === 'sample' ? <T kind="small">It starts my own life here. The made-up life stays in Settings.</T> : null}
        {working || importing ? (
          <T kind="small" soft>
            {importing ? `Reading ${importing.label}…` : 'Reading…'}
          </T>
        ) : (
          <>
            <Button title="Add it" icon="download" onPress={() => void add()} />
            <View style={{ alignSelf: 'center' }}>
              <Button
                title="Not this one"
                kind="quiet"
                onPress={() => {
                  clearShared();
                  leave();
                }}
              />
            </View>
          </>
        )}
      </Card>
      <T kind="small" soft>
        Only the text is kept, and it stays on this phone.
      </T>
    </Screen>
  );
}
