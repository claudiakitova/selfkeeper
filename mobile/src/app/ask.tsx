// Ask: one conversation with my digital self, in two ways. About my life: a question in my own words, and what my life
// says, with the lines it comes from (Ask in src/core/ask.ts, the same as Selfkeeper on a computer). As me: my twin, who
// answers the way I would from the replies I wrote in my chats (src/core/twin.ts), and drafts my reply to a message
// someone sent me. Where the phone has its own AI (Apple Intelligence, or Gemini Nano on Android) it writes on the phone;
// on any phone the lines and the replies I really wrote show. Where the phone can turn speech into text on the phone,
// the microphone takes what I say (src/data/speech.ts). Both threads stay while the screen is open; nothing is saved.
//
// Links: /ask, /ask?q=<question> asks at once, /ask?listen=1 starts the microphone, /ask?mode=twin opens As me,
// &say=<message> talks to my twin at once, and with &reply=<person> drafts my reply to that person instead.

import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { modelStatus, PHONE_CHARS, writeOnPhone, type ModelStatus } from '../../modules/on-device-model';
import { answer, examples, records } from '../core/ask.ts';
import { count } from '../core/dates.ts';
import { draft, latest, pairs, type Turn } from '../core/twin.ts';
import { listen, listenLanguage, stopListening, type Unheard } from '../data/speech';
import { Composer } from '../ui/ask/composer';
import { followUps, LifeTurn, type Asked } from '../ui/ask/life';
import { TwinTurn, type Said } from '../ui/ask/twin';
import { LIFE_WORDS, TWIN_WORDS, UNHEARD } from '../ui/ask/words';
import { Button, Card, Chip, Label, Segmented, T } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { ModelLine } from '../ui/model';
import { Loading } from '../ui/start';
import { space, useColors } from '../ui/theme';

type Mode = 'life' | 'twin';
type Params = { q?: string; mode?: string; say?: string; reply?: string; listen?: string };

export default function Ask() {
  const params = useLocalSearchParams<Params>();
  const { life, files, notes, source } = useLife();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const header = useHeaderHeight();

  // ---------- what there is to ask ----------
  const found = useMemo(() => (life ? records(files, life, notes) : []), [life, files, notes]);
  const tries = useMemo(
    () => (life ? examples(life, source === 'sample' ? 'When did I meet Leo?' : undefined, found) : []),
    [life, source, found],
  );
  const replies = useMemo(() => pairs(files), [files]);
  // my replies are already here, as what I answered before: the lines of my life come without the chat lines
  const lines = useMemo(() => (life ? records(files, life, notes, false) : []), [life, files, notes]);
  // the people I answered most: who a pasted message can be from
  const people = useMemo(() => {
    const n = new Map<string, number>();
    for (const pair of replies) n.set(pair.person, (n.get(pair.person) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [replies]);
  // messages people really sent me, to try
  const messages = useMemo(() => {
    const got = latest(replies, 8).map((pair) => pair.said.split('\n')[0]).filter((text) => text.length <= 40);
    return [...new Set(source === 'sample' ? ['See you at 7?', ...got] : got)].slice(0, 3);
  }, [replies, source]);

  // ---------- the conversation ----------
  const [mode, setMode] = useState<Mode>(params.mode === 'twin' ? 'twin' : 'life');
  const [lifeText, setLifeText] = useState('');
  const [twinText, setTwinText] = useState('');
  const [asked, setAsked] = useState<Asked[]>([]);
  const [said, setSaid] = useState<Said[]>([]);
  const [drafting, setDrafting] = useState(params.reply !== undefined);
  const [person, setPerson] = useState<string | null>(params.reply || null);
  const [status, setStatus] = useState<ModelStatus>('none');
  const next = useRef(1);
  const fromLink = useRef(false);
  // the newest turn in view: its start at the top when it's long, the end otherwise
  const scroller = useRef<ScrollViewInstance>(null);
  const follow = useRef(true); // until I scroll myself
  const newest = useRef(0);
  const seen = useRef(0);

  useEffect(() => {
    modelStatus().then(setStatus);
    return stopListening; // leaving the screen stops the microphone
  }, []);

  const ask = useCallback(
    async (given: string) => {
      const question = given.trim();
      if (!question) return;
      Keyboard.dismiss(); // the answer needs the room
      const id = next.current++;
      const show = (change: Partial<Asked>) => setAsked((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
      setAsked((all) => [...all, { id, question, result: null, writing: false, failed: false }]);
      setLifeText('');
      follow.current = true;
      const matches = await answer(found, question);
      show({ result: matches });
      const now = await modelStatus();
      setStatus(now);
      if (matches.kind === 'nothing' || now !== 'ready') return;
      show({ writing: true });
      try {
        show({ result: await answer(found, question, writeOnPhone, PHONE_CHARS), writing: false });
      } catch {
        show({ writing: false, failed: true });
      }
    },
    [found],
  );

  const talk = async (given: string, asDraft: boolean, who: string | null) => {
    const message = given.trim();
    if (!message) return;
    Keyboard.dismiss(); // the reply needs the room
    const id = next.current++;
    const show = (change: Partial<Said>) => setSaid((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one)));
    // what I answered before shows at once
    const first: Said = {
      id,
      message,
      drafting: asDraft,
      person: asDraft ? who : null,
      result: await draft(replies, lines, message, undefined, asDraft ? who : null),
      writing: false,
      failed: false,
    };
    // the talk so far, for my twin to keep to it: only what I wrote to my twin, and only its own replies
    const before: Turn[] = asDraft
      ? []
      : said.flatMap((one): Turn[] => (!one.drafting && one.result.kind === 'written' ? [[one.message, one.result.text]] : []));
    setSaid((all) => [...all, first]);
    setTwinText('');
    if (asDraft) setDrafting(false); // the thread gets the room back; the person stays chosen for the next one
    follow.current = true;
    const now = await modelStatus();
    setStatus(now);
    if (now !== 'ready') return;
    show({ writing: true });
    try {
      show({ result: await draft(replies, lines, message, writeOnPhone, asDraft ? who : null, before, PHONE_CHARS), writing: false });
    } catch {
      show({ writing: false, failed: true });
    }
  };

  const send = (text: string) => (mode === 'life' ? ask(text) : talk(text, drafting, person));

  // ---------- the microphone: what's heard fills the field, and it's sent as soon as it's all heard ----------
  const [lang] = useState(listenLanguage); // null: no microphone on this phone
  const [listening, setListening] = useState(false);
  const [unheard, setUnheard] = useState<Unheard | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const sendNow = useRef(send);
  useEffect(() => {
    sendNow.current = send;
  });

  const speak = useCallback(async () => {
    if (!lang) return;
    if (stop.current) {
      stop.current();
      return;
    }
    Keyboard.dismiss();
    setUnheard(null);
    const fill = mode === 'life' ? setLifeText : setTwinText;
    const stopNow = await listen(lang, {
      words: (heard, final) => (final ? sendNow.current(heard) : fill(heard)),
      done: () => {
        setListening(false);
        stop.current = null;
      },
      failed: (why) => {
        setListening(false);
        stop.current = null;
        setUnheard(why);
      },
    });
    if (!stopNow) return;
    stop.current = stopNow;
    setListening(true);
  }, [lang, mode]);

  // ---------- what comes with the link happens at once ----------
  useEffect(() => {
    if (fromLink.current || !life) return;
    if (params.mode === 'twin' && params.say) {
      if (!replies.length) return;
      fromLink.current = true;
      talk(params.say, params.reply !== undefined, params.reply || null);
    } else if (params.q) {
      if (!found.length) return;
      fromLink.current = true;
      ask(params.q);
    } else if (params.listen) {
      fromLink.current = true;
      speak();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [life, found.length, replies.length]);

  // ---------- the keyboard: the field sits on it, without the room kept for the home indicator ----------
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboard(true));
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const toNewest = (contentHeight: number) => {
    if (!follow.current) return;
    const most = Math.max(0, contentHeight - seen.current);
    scroller.current?.scrollTo({ y: Math.min(most, Math.max(0, newest.current - 12)), animated: true });
  };
  const turnAt = (y: number) => {
    newest.current = y;
  };
  const switchTo = (to: Mode) => {
    stop.current?.();
    follow.current = true;
    setUnheard(null);
    setMode(to);
  };

  if (!life) return <Loading />;

  const thread = mode === 'life' ? asked : said;
  const lastId = thread.length ? thread[thread.length - 1].id : 0;
  const canTalk = replies.length > 0;
  const lifeNext = mode === 'life' && asked.length ? followUps(found, asked[asked.length - 1]) : [];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      keyboardVerticalOffset={Platform.OS === 'web' ? 0 : header}
    >
      <View style={styles.top}>
        <Segmented
          value={mode}
          onChange={switchTo}
          options={[
            { title: 'About my life', value: 'life' },
            { title: 'As me (my twin)', value: 'twin' },
          ]}
        />
      </View>
      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        contentContainerStyle={styles.thread}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onLayout={(event) => {
          seen.current = event.nativeEvent.layout.height;
        }}
        onContentSizeChange={(_, height) => toNewest(height)}
        onScrollBeginDrag={() => {
          follow.current = false;
        }}
      >
        {mode === 'life' ? (
          <>
            {asked.length ? null : (
              <LifeStart tries={tries} ask={ask} status={status} changed={setStatus} />
            )}
            {asked.map((one) => (
              <View key={one.id} onLayout={one.id === lastId ? (event) => turnAt(event.nativeEvent.layout.y) : undefined}>
                <LifeTurn asked={one} ask={ask} next={one.id === lastId ? lifeNext : undefined} />
              </View>
            ))}
          </>
        ) : canTalk ? (
          <>
            <T kind="tiny" soft>
              {`My twin has read ${count(replies.length, 'reply', 'replies')} I wrote to ${count(people.length, 'person', 'people')}. It answers the way I did, and nothing leaves this phone.`}
            </T>
            {said.length ? null : (
              <TwinStart
                messages={messages}
                drafting={drafting}
                use={(message) => (drafting ? setTwinText(message) : talk(message, false, null))}
                status={status}
                changed={setStatus}
              />
            )}
            {said.map((one) => (
              <View key={one.id} onLayout={one.id === lastId ? (event) => turnAt(event.nativeEvent.layout.y) : undefined}>
                <TwinTurn said={one} />
              </View>
            ))}
          </>
        ) : (
          <Card>
            <T kind="subheading">My twin has nothing to learn from yet</T>
            <T kind="small" soft>
              It learns how I write from my chats with one person at a time: Telegram, WhatsApp, Messenger, Instagram or text
              messages. Add one, and it reads every reply I wrote.
            </T>
            <Button title="Add chats, posts and music" icon="download" onPress={() => router.push('/more')} />
          </Card>
        )}
        {unheard ? (
          <T kind="small" soft>
            {UNHEARD[unheard]}
          </T>
        ) : null}
      </ScrollView>

      {mode === 'twin' && !canTalk ? null : (
        <Composer
          value={mode === 'life' ? lifeText : twinText}
          change={mode === 'life' ? setLifeText : setTwinText}
          send={() => send(mode === 'life' ? lifeText : twinText)}
          placeholder={
            listening
              ? 'Listening…'
              : mode === 'life'
                ? asked.length
                  ? 'Ask something else'
                  : 'Ask about my life'
                : drafting
                  ? person
                    ? `Paste what ${person} wrote`
                    : 'Paste the message here'
                  : 'Write to my twin'
          }
          label={mode === 'life' ? 'My question' : drafting ? 'The message to answer' : 'A message to my twin'}
          mic={lang && !(mode === 'twin' && drafting) ? { listening, press: speak } : null}
          drafting={
            mode === 'twin'
              ? {
                  on: drafting,
                  toggle: () => setDrafting(!drafting),
                  people,
                  person,
                  choose: setPerson,
                  button: status === 'ready' ? 'Write my reply' : 'Show what I answered',
                }
              : undefined
          }
          bottom={keyboard ? 10 : insets.bottom + 10}
          // a browser draws a frame around a field that has the focus; the screenshots are of a browser
          autoFocus={Platform.OS !== 'web' && !params.q && !params.say && !params.listen}
        />
      )}
    </KeyboardAvoidingView>
  );
}

/** Before the first question: what Ask looks through, questions to try, and what the phone's AI can do. */
function LifeStart({
  tries,
  ask,
  status,
  changed,
}: {
  tries: string[];
  ask: (question: string) => void;
  status: ModelStatus;
  changed: (status: ModelStatus) => void;
}) {
  return (
    <>
      <T kind="small" soft>
        Selfkeeper looks through everything it has on this phone: my notes, posts, photos, what I wrote in my chats and more.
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
      <ModelLine status={status} changed={changed} words={LIFE_WORDS} />
    </>
  );
}

/** Before the first message to my twin: messages people really sent me, to try, and what the phone's AI can do. */
function TwinStart({
  messages,
  drafting,
  use,
  status,
  changed,
}: {
  messages: string[];
  drafting: boolean;
  use: (message: string) => void;
  status: ModelStatus;
  changed: (status: ModelStatus) => void;
}) {
  return (
    <>
      {messages.length ? (
        <View style={{ gap: 10 }}>
          <Label>{drafting ? 'Try one I got' : 'Try writing'}</Label>
          <View style={styles.chips}>
            {messages.map((message) => (
              <Chip key={message} title={message} onPress={() => use(message)} />
            ))}
          </View>
        </View>
      ) : null}
      <ModelLine status={status} changed={changed} words={TWIN_WORDS} />
    </>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: space.gutter, paddingTop: 8, paddingBottom: 8 },
  thread: { paddingHorizontal: space.gutter, paddingTop: 8, paddingBottom: 20, gap: space.gap + 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
