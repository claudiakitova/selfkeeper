// Ask: a question about my life in my own words, and what my life says, with the lines it comes from (Ask in
// src/core/ask.ts, the same as Selfkeeper on a computer). Where the phone has its own AI (Apple Intelligence, or Gemini
// Nano on Android) it writes the answer on the phone; on any phone the lines show. Where the phone can turn speech into
// text on the phone, the microphone takes what I say (src/data/speech.ts). The thread stays while the screen is open;
// nothing is saved. My twin, who answers a message the way I would, has its own screen (twin.tsx).
//
// Links: /ask, /ask?q=<question> asks at once, /ask?listen=1 starts the microphone.

import { useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { modelStatus, PHONE_CHARS, writeOnPhone, type ModelStatus } from '../../modules/on-device-model';
import { answer, examples, records } from '../core/ask.ts';
import { Composer } from '../ui/ask/composer';
import { useKeyboardUp, useMic } from '../ui/ask/hooks';
import { Thread } from '../ui/ask/thread';
import { followUps, LifeTurn, type Asked } from '../ui/ask/life';
import { LIFE_WORDS, UNHEARD } from '../ui/ask/words';
import { Chip, Label, T } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { ModelLine } from '../ui/model';
import { Loading } from '../ui/start';
import { useColors } from '../ui/theme';

export default function Ask() {
  const params = useLocalSearchParams<{ q?: string; listen?: string }>();
  const { life, files, notes, source } = useLife();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const header = useHeaderHeight();

  const found = useMemo(() => (life ? records(files, life, notes) : []), [life, files, notes]);
  const tries = useMemo(
    () => (life ? examples(life, source === 'sample' ? 'When did I meet Leo?' : undefined, found) : []),
    [life, source, found],
  );

  const [text, setText] = useState('');
  const [asked, setAsked] = useState<Asked[]>([]);
  const [status, setStatus] = useState<ModelStatus>('none');
  const next = useRef(1);
  const fromLink = useRef(false);
  const keyboard = useKeyboardUp();

  useEffect(() => {
    modelStatus().then(setStatus);
  }, []);

  const ask = useCallback(
    async (given: string) => {
      const question = given.trim();
      if (!question) return;
      Keyboard.dismiss(); // the answer needs the room
      const id = next.current++;
      const show = (change: Partial<Asked>) => setAsked((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
      setAsked((all) => [...all, { id, question, result: null, writing: false, failed: false }]);
      setText('');
      const matches = await answer(found, question);
      show({ result: matches });
      const now = await modelStatus();
      setStatus(now);
      if (matches.kind === 'nothing' || now !== 'ready') return;
      show({ writing: true });
      try {
        show({
          result: await answer(found, question, writeOnPhone, PHONE_CHARS),
          writing: false,
        });
      } catch {
        show({ writing: false, failed: true });
      }
    },
    [found],
  );

  const { listening, unheard, speak, mic } = useMic(setText, ask);

  // what comes with the link happens at once
  useEffect(() => {
    if (fromLink.current || !life) return;
    if (params.q) {
      if (!found.length) return;
      fromLink.current = true;
      ask(params.q);
    } else if (params.listen) {
      fromLink.current = true;
      speak();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [life, found.length]);

  if (!life) return <Loading />;

  const lastId = asked.length ? asked[asked.length - 1].id : 0;
  const more = asked.length ? followUps(found, asked[asked.length - 1]) : [];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      keyboardVerticalOffset={Platform.OS === 'web' ? 0 : header}
    >
      <Thread
        turns={asked.map((one) => ({
          id: one.id,
          node: <LifeTurn asked={one} ask={ask} next={one.id === lastId ? more : undefined} />,
        }))}
        before={
          asked.length ? null : (
            <>
              <T kind="small" soft>
                Selfkeeper looks through everything it has on this phone: my notes, posts, photos, what I wrote in my chats and
                more.
              </T>
              {tries.length ? (
                <View style={{ gap: 10 }}>
                  <Label>Try asking</Label>
                  <View style={styles.chips}>
                    {tries.map((q) => (
                      <Chip key={q} title={q} onPress={() => ask(q)} />
                    ))}
                  </View>
                </View>
              ) : null}
              <ModelLine status={status} changed={setStatus} words={LIFE_WORDS} />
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
        send={() => ask(text)}
        placeholder={listening ? 'Listening…' : asked.length ? 'Ask something else' : 'Ask about my life'}
        label="My question"
        mic={mic}
        bottom={keyboard ? 10 : insets.bottom + 10}
        // a browser draws a frame around a field that has the focus; the screenshots are of a browser
        autoFocus={Platform.OS !== 'web' && !params.q && !params.listen}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
