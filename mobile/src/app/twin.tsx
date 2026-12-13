// My twin: someone sent me a message, and my twin drafts my reply the way I'd write it, from the replies I wrote in my
// chats (src/core/twin.ts). I paste or type the message and can say who wrote it; their message shows on the left, as in
// my chat with them, and my reply on the right, to share or copy. Where the phone has its own AI (Apple Intelligence, or
// Gemini Nano on Android) it writes a new reply on the phone; on any phone what I answered to messages like it shows.
// The thread stays while the screen is open; nothing is saved.
//
// Links: /twin, /twin?say=<message> drafts at once, &reply=<person> says who wrote it.

import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { modelStatus, PHONE_CHARS, writeOnPhone, type ModelStatus } from '../../modules/on-device-model';
import { records } from '../core/ask.ts';
import { count } from '../core/dates.ts';
import { draft, latest, pairs, type Turn } from '../core/twin.ts';
import { Composer, Who } from '../ui/ask/composer';
import { useKeyboardUp, useMic } from '../ui/ask/hooks';
import { Thread } from '../ui/ask/thread';
import { TwinTurn, type Said } from '../ui/ask/twin';
import { TWIN_WORDS, UNHEARD } from '../ui/ask/words';
import { Button, Card, Chip, Label, Screen, T } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { ModelLine } from '../ui/model';
import { Loading } from '../ui/start';
import { useColors } from '../ui/theme';

export default function Twin() {
  const params = useLocalSearchParams<{ say?: string; reply?: string }>();
  const { life, files, notes, source } = useLife();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const header = useHeaderHeight();

  const replies = useMemo(() => pairs(files), [files]);
  // my replies are already here, as what I answered before: the lines of my life come without the chat lines
  const lines = useMemo(() => (life ? records(files, life, notes, false) : []), [life, files, notes]);
  // the people I answered most: who a message can be from
  const people = useMemo(() => {
    const n = new Map<string, number>();
    for (const pair of replies) n.set(pair.person, (n.get(pair.person) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [replies]);
  // messages people really sent me, to try
  const messages = useMemo(() => {
    const got = latest(replies, 8)
      .map((pair) => pair.said.split('\n')[0])
      .filter((text) => text.length <= 40);
    return [...new Set(source === 'sample' ? ['See you at 7?', ...got] : got)].slice(0, 3);
  }, [replies, source]);

  const [text, setText] = useState('');
  const [said, setSaid] = useState<Said[]>([]);
  const [person, setPerson] = useState<string | null>(params.reply || null);
  const [status, setStatus] = useState<ModelStatus>('none');
  const next = useRef(1);
  const fromLink = useRef(false);
  const keyboard = useKeyboardUp();

  useEffect(() => {
    modelStatus().then(setStatus);
  }, []);

  const reply = async (given: string, who: string | null) => {
    const message = given.trim();
    if (!message) return;
    Keyboard.dismiss(); // the reply needs the room
    const id = next.current++;
    const show = (change: Partial<Said>) => setSaid((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
    // what I answered before shows at once
    const first: Said = {
      id,
      message,
      person: who,
      result: await draft(replies, lines, message, undefined, who),
      writing: false,
      failed: false,
    };
    // what the same person wrote before, and the replies drafted to it, for my twin to keep to the talk
    const before: Turn[] = said.flatMap((one): Turn[] =>
      one.person === who && one.result.kind === 'written' ? [[one.message, one.result.text]] : [],
    );
    setSaid((all) => [...all, first]);
    setText('');
    const now = await modelStatus();
    setStatus(now);
    if (now !== 'ready') return;
    show({ writing: true });
    try {
      show({
        result: await draft(replies, lines, message, writeOnPhone, who, before, PHONE_CHARS),
        writing: false,
      });
    } catch {
      show({ writing: false, failed: true });
    }
  };

  const { listening, unheard, mic } = useMic(setText, (heard) => reply(heard, person));

  // a message that comes with the link is answered at once
  useEffect(() => {
    if (fromLink.current || !life || !params.say || !replies.length) return;
    fromLink.current = true;
    reply(params.say, params.reply || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [life, replies.length]);

  if (!life) return <Loading />;

  if (!replies.length) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">My twin has nothing to learn from yet</T>
          <T kind="small" soft>
            It learns how I write from my chats with one person at a time: Telegram, WhatsApp, Messenger, Instagram or text
            messages. Add one, and it reads every reply I wrote.
          </T>
          <Button title="Add to my digital self" icon="download" onPress={() => router.push('/more')} />
        </Card>
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      keyboardVerticalOffset={Platform.OS === 'web' ? 0 : header}
    >
      <Thread
        turns={said.map((one) => ({
          id: one.id,
          node: <TwinTurn said={one} />,
        }))}
        before={
          said.length ? null : (
            <>
              <View style={{ gap: 6 }}>
                <T>Someone wrote to me? I paste the message below, and my twin drafts my reply the way I&apos;d write it.</T>
                <T kind="small" soft>
                  {`It has read ${count(replies.length, 'reply', 'replies')} I wrote to ${count(people.length, 'person', 'people')}. Nothing leaves this phone.`}
                </T>
              </View>
              {messages.length ? (
                <View style={{ gap: 10 }}>
                  <Label>Try a message I got</Label>
                  <View style={styles.chips}>
                    {messages.map((message) => (
                      <Chip key={message} title={message} onPress={() => reply(message, person)} />
                    ))}
                  </View>
                </View>
              ) : null}
              <ModelLine status={status} changed={setStatus} words={TWIN_WORDS} />
            </>
          )
        }
        after={
          unheard ? (
            <T kind="small" soft>
              {UNHEARD[unheard]}
            </T>
          ) : null
        }
      />

      <Composer
        value={text}
        change={setText}
        send={() => reply(text, person)}
        placeholder={listening ? 'Listening…' : person ? `Paste what ${person} wrote` : 'Paste a message I got'}
        label="The message to answer"
        mic={mic}
        multiline
        above={<Who people={people} person={person} choose={setPerson} />}
        bottom={keyboard ? 10 : insets.bottom + 10}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
