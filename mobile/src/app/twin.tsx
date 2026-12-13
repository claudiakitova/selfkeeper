// My twin: write to it and it answers the way I would, or paste a message someone sent me and it drafts my reply. It
// learns from the replies I wrote in my chats, each with the message before it (src/core/twin.ts; twin.py on a computer).
// Where the phone has its own AI (Apple Intelligence, or Gemini Nano on Android), the AI writes the reply on the phone
// from my replies to messages like this one, and a sentence with a date or a number that isn't in my life is left out.
// On any phone it shows what I really answered before.

import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { MODEL_NAME, modelStatus, PHONE_CHARS, writeOnPhone, type ModelStatus } from '../../modules/on-device-model';
import { records } from '../core/ask.ts';
import { count, when } from '../core/dates.ts';
import { draft, latest, pairs, type Draft, type Pair, type Turn } from '../core/twin.ts';
import { Button, Card, Chip, Group, Label, Screen, Segmented, T } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { ModelLine, type ModelWords } from '../ui/model';
import { Loading } from '../ui/start';
import { type, useColors } from '../ui/theme';

type Mode = 'talk' | 'reply';
/** A message and what came back: what I answered before, then the AI's reply when there is one. */
type Said = { id: number; message: string; result: Draft; writing: boolean; failed: boolean };

const WORDS: ModelWords = {
  ready: `${MODEL_NAME} writes the reply on this phone, from my own replies.`,
  off: 'Turn on Apple Intelligence in Settings, and my twin will write new replies too.',
  downloadable: 'Gemini Nano can write new replies on this phone. Android downloads it from Google, once.',
  downloading: `${MODEL_NAME} is still downloading. Until it’s ready, my twin shows what I answered before.`,
};

export default function Twin() {
  // a link can bring a message: selfkeeper://twin?say=See you at 7? talks, and with &reply=Leo Hart drafts my reply to him
  const params = useLocalSearchParams<{ say?: string; reply?: string }>();
  const { life, files, notes, source } = useLife();
  const c = useColors();
  const found = useMemo(() => pairs(files), [files]);
  // my replies are already here, as what I answered before: the lines of my life come without the chat lines
  const lines = useMemo(() => (life ? records(files, life, notes, false) : []), [life, files, notes]);
  // the people I answered most: who a pasted message can be from
  const people = useMemo(() => {
    const replies = new Map<string, number>();
    for (const pair of found) replies.set(pair.person, (replies.get(pair.person) ?? 0) + 1);
    return [...replies].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [found]);
  // messages people really sent me, to try
  const tries = useMemo(() => {
    const said = latest(found, 8).map((pair) => pair.said.split('\n')[0]).filter((text) => text.length <= 40);
    return [...new Set(source === 'sample' ? ['See you at 7?', ...said] : said)].slice(0, 3);
  }, [found, source]);
  const [mode, setMode] = useState<Mode>(params.reply === undefined ? 'talk' : 'reply');
  const [text, setText] = useState(params.say ?? '');
  const [person, setPerson] = useState<string | null>(params.reply || null);
  const [status, setStatus] = useState<ModelStatus>('none');
  const [talk, setTalk] = useState<Said[]>([]);
  const [reply, setReply] = useState<Said | null>(null);
  const next = useRef(1);
  const fromLink = useRef(false);

  useEffect(() => {
    modelStatus().then(setStatus);
  }, []);

  const send = async (given: string) => {
    const message = given.trim();
    if (!message) return;
    Keyboard.dismiss(); // the reply needs the room
    const talking = mode === 'talk';
    const who = talking ? null : person;
    const id = next.current++;
    const show = (change: Partial<Said>) =>
      talking ? setTalk((all) => all.map((said) => (said.id === id ? { ...said, ...change } : said))) : setReply((said) => (said?.id === id ? { ...said, ...change } : said));
    // what I answered before shows at once
    const first: Said = { id, message, result: await draft(found, lines, message, undefined, who), writing: false, failed: false };
    if (talking) {
      setTalk((all) => [...all, first]);
      setText('');
    } else setReply(first);
    const now = await modelStatus();
    setStatus(now);
    if (now !== 'ready') return;
    show({ writing: true });
    try {
      const before: Turn[] = talking ? talk.flatMap((said): Turn[] => (said.result.kind === 'written' ? [[said.message, said.result.text]] : [])) : [];
      show({ result: await draft(found, lines, message, writeOnPhone, who, before, PHONE_CHARS), writing: false });
    } catch {
      show({ writing: false, failed: true });
    }
  };

  // a message that comes with the link is sent at once
  useEffect(() => {
    if (!params.say || fromLink.current || !found.length) return;
    fromLink.current = true;
    send(params.say);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.say, found.length]);

  if (!life) return <Loading />;
  if (!found.length) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="subheading">My twin has nothing to learn from yet</T>
          <T kind="small" soft>
            It learns how I write from my chats with one person at a time: Telegram, WhatsApp, Messenger, Instagram or text
            messages. Add one, and it reads every reply I wrote.
          </T>
          <Button title="Add chats, posts and music" icon="download" onPress={() => router.push('/more')} />
        </Card>
      </Screen>
    );
  }
  const talking = mode === 'talk';
  return (
    <Screen padTop={false}>
      <T kind="small" soft>
        {`My twin has read ${count(found.length, 'reply', 'replies')} I wrote to ${count(people.length, 'person', 'people')}. It answers the way I did, and nothing leaves this phone.`}
      </T>
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { title: 'Talk with my twin', value: 'talk' },
          { title: 'Draft a reply', value: 'reply' },
        ]}
      />

      {talking ? null : (
        <View style={{ gap: 10 }}>
          <Label>Who wrote it</Label>
          <View style={styles.chips}>
            {people.slice(0, 5).map((name) => (
              <Chip key={name} title={name} on={person === name} onPress={() => setPerson(person === name ? null : name)} />
            ))}
          </View>
        </View>
      )}
      <View style={[styles.field, { backgroundColor: c.field }]}>
        <TextInput
          style={[styles.input, { color: c.ink }, talking ? null : styles.tall]}
          value={text}
          onChangeText={setText}
          placeholder={talking ? 'Write to my twin' : 'Paste the message here'}
          placeholderTextColor={c.soft}
          multiline={!talking}
          returnKeyType={talking ? 'send' : 'default'}
          onSubmitEditing={talking ? () => send(text) : undefined}
          // a browser draws a frame around a field that has the focus; the screenshots are of a browser
          autoFocus={!params.say && Platform.OS !== 'web'}
          accessibilityLabel={talking ? 'A message to my twin' : 'The message to answer'}
        />
      </View>
      <Button title={talking ? 'Send' : status === 'ready' ? 'Write my reply' : 'Show what I answered'} disabled={!text.trim()} onPress={() => send(text)} />

      {(talking ? talk.length : reply) ? null : (
        <>
          {tries.length ? (
            <View style={{ gap: 10 }}>
              <Label>{talking ? 'Try writing' : 'Try one I got'}</Label>
              <View style={styles.chips}>
                {tries.map((message) => (
                  <Chip key={message} title={message} onPress={() => (talking ? send(message) : setText(message))} />
                ))}
              </View>
            </View>
          ) : null}
          <ModelLine status={status} changed={setStatus} words={WORDS} />
        </>
      )}

      {talking ? [...talk].reverse().map((said) => <Exchange key={said.id} said={said} />) : null}
      {!talking && reply ? <Reply said={reply} /> : null}
    </Screen>
  );
}

/** One turn of a talk: what I wrote on the right, and under it what my twin says, or what I once answered. */
function Exchange({ said }: { said: Said }) {
  const c = useColors();
  const { result } = said;
  const past = result.kind !== 'nothing' && result.examples.length ? result.examples[0] : null;
  return (
    <View style={{ gap: 8 }}>
      <View style={[styles.bubble, styles.mine, { backgroundColor: c.accentSoft }]}>
        <T>{said.message}</T>
      </View>
      {result.kind === 'written' ? (
        <View style={[styles.bubble, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <Label color={c.accent}>My twin</Label>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {result.text}
          </Text>
          <T kind="tiny" soft>{`Written by ${MODEL_NAME} on this phone, from my own replies.`}</T>
        </View>
      ) : said.writing ? (
        <Writing />
      ) : past ? (
        <View style={[styles.bubble, { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow }]}>
          <Label>{`What I answered ${past.person}`}</Label>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {past.reply}
          </Text>
          <T kind="tiny" soft>{`${when(past.day)}, to “${past.said.replace(/\n/g, ' ')}”`}</T>
        </View>
      ) : (
        <T kind="small" soft>
          I never answered a message like this one.
        </T>
      )}
      <Problem said={said} />
    </View>
  );
}

/** A drafted reply to a pasted message, to share or copy, and what I answered to messages like it. */
function Reply({ said }: { said: Said }) {
  const c = useColors();
  const { result } = said;
  const examples = result.kind === 'nothing' ? [] : result.examples;
  const share = (text: string) => Share.share({ message: text }).catch(() => undefined);
  return (
    <>
      {said.writing ? <Writing /> : null}
      {result.kind === 'written' ? (
        <Card>
          <Label color={c.accent}>My reply</Label>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {result.text}
          </Text>
          <T kind="tiny" soft>{`Written by ${MODEL_NAME} on this phone, from my own replies. Read it before sending.`}</T>
          <Button title="Share or copy" icon="share" kind="plain" onPress={() => share(result.text)} />
        </Card>
      ) : null}
      <Problem said={said} />
      {examples.length ? (
        <>
          <Label>What I answered to messages like this</Label>
          <Past examples={examples} />
        </>
      ) : said.writing || result.kind === 'written' ? null : (
        <Card>
          <T kind="subheading">I never answered a message like this one</T>
          <T kind="small" soft>
            Try a shorter message, or other words.
          </T>
        </Card>
      )}
    </>
  );
}

function Writing() {
  const c = useColors();
  return (
    <Card tint="accent" style={styles.row}>
      <ActivityIndicator color={c.accent} />
      <T kind="small" style={{ flex: 1 }}>
        {`${MODEL_NAME} is writing my reply on this phone…`}
      </T>
    </Card>
  );
}

/** Why there's no new reply, when the phone's AI tried: it failed, or what it wrote didn't pass the check. */
function Problem({ said }: { said: Said }) {
  if (said.failed) {
    return (
      <T kind="small" soft>
        {`${MODEL_NAME} couldn’t write a reply this time.`}
      </T>
    );
  }
  if (said.result.kind !== 'unchecked') return null;
  return (
    <T kind="small" soft>
      {`${MODEL_NAME} wrote a date or a number that isn’t in my life, so its reply isn’t shown.`}
    </T>
  );
}

/** What I really answered: who wrote what to me, my reply, and the day. The first three, the rest folded. */
function Past({ examples }: { examples: Pair[] }) {
  const c = useColors();
  const [all, setAll] = useState(false);
  const shown = all ? examples : examples.slice(0, 3);
  return (
    <>
      <Group>
        {shown.map((pair, i) => (
          <View
            key={`${pair.day}${pair.person}${i}`}
            accessible
            accessibilityLabel={`${pair.person} wrote: ${pair.said}. I answered: ${pair.reply}. ${when(pair.day)}`}
            style={[styles.past, { borderBottomWidth: i === shown.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
          >
            <T kind="small" soft>{`${pair.person} → me: ${pair.said.replace(/\n/g, ' ')}`}</T>
            <Text selectable style={[type.body, { color: c.ink }]}>
              {pair.reply}
            </Text>
            <T kind="tiny" soft>{`me → ${pair.person}, ${when(pair.day)}`}</T>
          </View>
        ))}
      </Group>
      {examples.length > 3 ? <Button title={all ? 'Show fewer' : `Show ${examples.length - 3} more`} kind="quiet" onPress={() => setAll(!all)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { borderRadius: 12, paddingHorizontal: 12 },
  input: { fontSize: 17, paddingVertical: 13 },
  tall: { minHeight: 96, textAlignVertical: 'top' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubble: { borderRadius: 18, borderCurve: 'continuous', borderWidth: 1, borderColor: 'transparent', padding: 14, gap: 6, maxWidth: '88%', alignSelf: 'flex-start' },
  mine: { alignSelf: 'flex-end' },
  past: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
});
