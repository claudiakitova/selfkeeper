// Ask about my life: a question in your own words, and what your life says. The search is Ask in src/core/ask.ts, the
// same as Selfkeeper on a computer. Where the phone has its own AI (Apple Intelligence, or Gemini Nano on Android), it also
// writes the answer on the phone, and a sentence stays only if it points to the lines it comes from. Every line opens its
// month. Where the phone can turn speech into text on the phone, a microphone in the field takes a spoken question
// (src/data/speech.ts).

import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { downloadModel, MODEL_NAME, modelStatus, PHONE_CHARS, writeOnPhone, type ModelStatus } from '../../modules/on-device-model';
import { answer, examples, records, type Answer, type Entry } from '../core/ask.ts';
import { when } from '../core/dates.ts';
import { listen, listenLanguage, stopListening, type Unheard } from '../data/speech';
import { Button, Card, Chip, Group, Icon, IconTile, Label, Screen, T, type IconName } from '../ui/kit';
import { useLife } from '../ui/LifeContext';
import { Loading } from '../ui/start';
import { useColors, type Hue } from '../ui/theme';

/** Each kind of line with its icon and color, as months show them. */
const LOOK: Record<string, [IconName, Hue]> = {
  'my note': ['note', 'note'],
  diary: ['diary', 'note'],
  'Facebook post': ['post', 'post'],
  'Instagram post': ['post', 'post'],
  'X post': ['post', 'post'],
  'Instagram story': ['camera', 'post'],
  comment: ['post', 'post'],
  trip: ['trip', 'trip'],
  calendar: ['calendar', 'calendar'],
  LinkedIn: ['work', 'work'],
  'book read': ['book', 'book'],
  'Keep note': ['note', 'note'],
  'AI chat': ['ai', 'time'],
  person: ['person', 'people'],
  messages: ['message', 'people'],
  photos: ['photo', 'photo'],
  'location history': ['visited', 'place'],
  period: ['cycle', 'mood'],
  mood: ['mood', 'mood'],
  time: ['time', 'time'],
  searches: ['search', 'search'],
  music: ['music', 'music'],
  watched: ['watch', 'watch'],
};

const byDay = (a: Entry, b: Entry) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0);

/** What to say when the microphone heard no question. */
const UNHEARD: Record<Unheard, string> = {
  'no-permission': 'To speak a question, allow the microphone for Selfkeeper in the phone’s Settings.',
  nothing: 'No words came through. Tap the microphone and try again.',
  language: 'This phone can’t turn speech into text in its language without the internet. Type the question instead.',
  failed: 'The microphone didn’t work this time. Type the question instead.',
};

export default function Ask() {
  const params = useLocalSearchParams<{ q?: string }>();
  const { life, files, notes, source } = useLife();
  const c = useColors();
  const found = useMemo(() => (life ? records(files, life, notes) : []), [life, files, notes]);
  const tries = useMemo(
    () => (life ? examples(life, source === 'sample' ? 'When did I meet Leo?' : undefined, found) : []),
    [life, source, found],
  );
  const [text, setText] = useState(params.q ?? '');
  const [result, setResult] = useState<Answer | null>(null);
  const [status, setStatus] = useState<ModelStatus>('none');
  const [writing, setWriting] = useState(false);
  const [failed, setFailed] = useState(false);
  const latest = useRef('');
  const fromLink = useRef(false);
  const [lang] = useState(listenLanguage); // null: no microphone on this phone
  const [listening, setListening] = useState(false);
  const [unheard, setUnheard] = useState<Unheard | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => {
    modelStatus().then(setStatus);
    return stopListening; // leaving the screen stops the microphone
  }, []);

  const run = useCallback(
    async (given: string) => {
      const question = given.trim();
      if (!question) return;
      Keyboard.dismiss(); // the answer needs the room
      latest.current = question;
      setText(question);
      setFailed(false);
      setWriting(false);
      const matches = await answer(found, question);
      setResult(matches);
      const now = await modelStatus();
      setStatus(now);
      if (matches.kind === 'nothing' || now !== 'ready') return;
      setWriting(true);
      try {
        const written = await answer(found, question, writeOnPhone, PHONE_CHARS);
        if (latest.current === question) setResult(written);
      } catch {
        if (latest.current === question) setFailed(true);
      } finally {
        if (latest.current === question) setWriting(false);
      }
    },
    [found],
  );

  // the microphone: what's heard fills the field, and the whole question is asked as soon as it's heard
  const speak = async () => {
    if (!lang) return;
    if (listening) {
      stop.current?.();
      return;
    }
    Keyboard.dismiss();
    setUnheard(null);
    const stopNow = await listen(lang, {
      words: (heard, final) => (final ? run(heard) : setText(heard)),
      done: () => {
        setListening(false);
        stop.current = null;
      },
      failed: (why) => {
        setListening(false);
        setUnheard(why);
      },
    });
    if (!stopNow) return;
    stop.current = stopNow;
    setListening(true);
  };

  // a question that comes with the link is asked at once
  useEffect(() => {
    if (!params.q || fromLink.current || !found.length) return;
    fromLink.current = true;
    run(params.q);
  }, [params.q, found.length, run]);

  if (!life) return <Loading />;
  return (
    <Screen padTop={false}>
      <View style={styles.ask}>
        <View style={[styles.field, { backgroundColor: c.field }]}>
          <Icon name="search" size={17} color={c.soft} />
          <TextInput
            style={[styles.input, { color: c.ink }]}
            value={text}
            onChangeText={setText}
            placeholder={listening ? 'Listening…' : (tries[0] ?? 'When did I meet Leo?')}
            placeholderTextColor={c.soft}
            returnKeyType="search"
            onSubmitEditing={() => run(text)}
            // a browser draws a frame around a field that has the focus; the screenshots are of a browser
            autoFocus={!params.q && Platform.OS !== 'web'}
            accessibilityLabel="Your question"
          />
          {lang ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Stop listening' : 'Speak your question'}
              onPress={speak}
              hitSlop={8}
              style={[styles.mic, { backgroundColor: listening ? c.accent : 'transparent' }]}
            >
              <Icon name={listening ? 'stop' : 'mic'} size={17} color={listening ? c.onAccent : c.accent} />
            </Pressable>
          ) : null}
        </View>
        <Button title="Ask" disabled={!text.trim()} onPress={() => run(text)} />
      </View>
      {unheard ? (
        <T kind="small" soft>
          {UNHEARD[unheard]}
        </T>
      ) : null}

      {result === null ? (
        <>
          <T kind="small" soft>
            Selfkeeper looks through everything it has on this phone: your notes, chats, posts, photos and more.
          </T>
          {tries.length ? (
            <View style={{ gap: 10 }}>
              <Label>Try asking</Label>
              <View style={styles.tries}>
                {tries.map((q) => (
                  <Chip key={q} title={q} onPress={() => run(q)} />
                ))}
              </View>
            </View>
          ) : null}
          <ModelLine status={status} changed={setStatus} />
        </>
      ) : null}

      {result?.kind === 'nothing' ? (
        <Card>
          <T kind="subheading">Nothing in your life matches that yet</T>
          <T kind="small" soft>
            Try other words: a name, a place or a year.
          </T>
        </Card>
      ) : null}

      {writing ? (
        <Card tint="accent" style={styles.row}>
          <ActivityIndicator color={c.accent} />
          <T kind="small" style={{ flex: 1 }}>
            {`${MODEL_NAME} is writing an answer on this phone…`}
          </T>
        </Card>
      ) : null}
      {failed ? (
        <T kind="small" soft>
          {`${MODEL_NAME} couldn’t write an answer this time. Here’s what matches.`}
        </T>
      ) : null}

      {result?.kind === 'written' ? <Written text={result.text} sources={result.sources} all={result.records} /> : null}
      {result?.kind === 'unsure' || result?.kind === 'unchecked' ? (
        <T kind="small" soft>
          {result.kind === 'unsure'
            ? `${MODEL_NAME} found no answer in your life. These come closest:`
            : `${MODEL_NAME} wrote something your life doesn’t back up, so it isn’t shown. These come closest:`}
        </T>
      ) : null}
      {result?.kind === 'found' || result?.kind === 'unsure' || result?.kind === 'unchecked' ? (
        <Matches top={result.top} all={result.records} />
      ) : null}
    </Screen>
  );
}

/** What the phone's own AI can do here, when there's something to say: on, turned off, or not on the phone yet. */
function ModelLine({ status, changed }: { status: ModelStatus; changed: (status: ModelStatus) => void }) {
  const c = useColors();
  const [getting, setGetting] = useState(false);
  const [problem, setProblem] = useState(false);
  const words = {
    ready: `${MODEL_NAME} writes the answer on this phone, from your life only.`,
    off: 'Turn on Apple Intelligence in Settings, and Selfkeeper will write answers too.',
    downloadable: 'Gemini Nano can write answers on this phone. Android downloads it from Google, once.',
    downloading: `${MODEL_NAME} is still downloading. Until it’s ready, Selfkeeper shows what matches.`,
    none: '',
  }[status];
  if (!words) return null;
  const get = async () => {
    setGetting(true);
    setProblem(false);
    try {
      await downloadModel();
    } catch {
      setProblem(true);
    } finally {
      setGetting(false);
      changed(await modelStatus());
    }
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <Icon name="ai" size={15} color={c.soft} />
        <T kind="small" soft style={{ flex: 1 }}>
          {getting ? 'Android is downloading Gemini Nano…' : words}
        </T>
      </View>
      {status === 'downloadable' && !getting ? <Button title="Get Gemini Nano" icon="download" kind="plain" onPress={get} /> : null}
      {problem ? (
        <T kind="small" soft>
          Gemini Nano couldn’t be downloaded now. Check the Wi-Fi and try again later.
        </T>
      ) : null}
    </View>
  );
}

/** The written answer, its numbers in the accent color, the lines they point to, and the rest of what matched, folded. */
function Written({ text, sources, all }: { text: string; sources: Entry[]; all: Entry[] }) {
  const c = useColors();
  const rest = all.filter((entry) => !sources.includes(entry));
  return (
    <>
      {/* a plain card: the accent color reads well on it (4.5:1 and more), and less well on the tinted one */}
      <Card>
        <Label color={c.accent}>Answer</Label>
        <T>
          {text.split(/(\[\d+\])/).map((part, i) =>
            /^\[\d+\]$/.test(part) ? (
              <T key={i} kind="small" style={{ color: c.accent, fontWeight: '700' }}>
                {part}
              </T>
            ) : (
              part
            ),
          )}
        </T>
        <T kind="tiny" soft>
          {`Written by ${MODEL_NAME} on this phone. Each number points to a line below.`}
        </T>
      </Card>
      <Label>From my life</Label>
      <Lines entries={sources} numbered />
      {rest.length ? <More entries={rest} /> : null}
    </>
  );
}

/** The closest line, the next closest by date, and the rest folded, oldest first, as the computer lists them. */
function Matches({ top, all }: { top: Entry[]; all: Entry[] }) {
  const next = top.slice(1).sort(byDay);
  const rest = all.filter((entry) => !top.includes(entry));
  return (
    <>
      <Label>Closest match</Label>
      <Lines entries={top.slice(0, 1)} big />
      {next.length ? (
        <>
          <Label>Also close</Label>
          <Lines entries={next} />
        </>
      ) : null}
      {rest.length ? <More entries={rest} /> : null}
    </>
  );
}

/** More lines that match, folded until asked for: long lists wait until they're wanted. */
function More({ entries }: { entries: Entry[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        title={open ? 'Show fewer' : `Show ${entries.length} more that match`}
        kind="quiet"
        onPress={() => setOpen(!open)}
      />
      {open ? <Lines entries={entries} /> : null}
    </>
  );
}

function Lines({ entries, numbered, big }: { entries: Entry[]; numbered?: boolean; big?: boolean }) {
  return (
    <Group>
      {entries.map((entry, i) => (
        <Line
          key={`${entry.day}${entry.kind}${i}`}
          entry={entry}
          n={numbered ? i + 1 : undefined}
          last={i === entries.length - 1}
          big={big}
        />
      ))}
    </Group>
  );
}

/** One line of a life: its kind's icon, the date and kind, and the words. It opens the month (or year) it's from. */
function Line({ entry, n, last, big }: { entry: Entry; n?: number; last?: boolean; big?: boolean }) {
  const c = useColors();
  const [icon, tint] = LOOK[entry.kind] ?? ['note', 'plain'];
  const open = () => router.push(entry.day.length >= 7 ? `/month/${entry.day.slice(0, 7)}` : `/year/${entry.day}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n ? `${n}. ` : ''}${when(entry.day)}, ${entry.kind}. ${entry.text}`}
      accessibilityHint={entry.day.length >= 7 ? 'Opens that month' : 'Opens that year'}
      onPress={open}
      style={({ pressed }) => [styles.line, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <IconTile name={icon} tint={tint} size={30} />
      <View style={[styles.words, { borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
        <T kind="small">
          {n ? <T kind="small" style={{ color: c.accent, fontWeight: '700' }}>{`[${n}]  `}</T> : null}
          <T kind="small" style={{ fontWeight: '700' }}>
            {when(entry.day)}
          </T>
          <T kind="small" soft>{`  ${entry.kind}`}</T>
        </T>
        <T kind={big ? 'body' : 'small'} lines={big ? undefined : 4}>
          {entry.text}
        </T>
      </View>
      <View style={{ paddingTop: 14 }}>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  field: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 12 },
  mic: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: -4 },
  input: { flex: 1, fontSize: 17, paddingVertical: 13 },
  tries: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingLeft: 16, paddingRight: 16, paddingTop: 12 },
  words: { flex: 1, gap: 3, paddingBottom: 12 },
});
