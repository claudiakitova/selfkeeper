// Add to my digital self: how much of it is in, the one next step, then every part by where it stands (waiting for a
// copy I asked for, ready to do now, needs a computer, in, not for me). What's in is folded to one line. Each service's card has plain steps, a button
// to where they start (the service's page in the browser, or the WhatsApp or Google Maps app), and "Add the file" to
// bring the download in. Selfkeeper reads it on the phone and keeps only the text parts.

import { type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { AccessibilityInfo, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { count, joined, localDay, thousands, when } from '../../../core/dates.ts';
import { nextWords, stages, STAGES, type Stage } from '../../../core/me.ts';
import { alsoIn, building, inWords, showBar, toldLine, type Part } from '../../../core/progress.ts';
import { SOURCES, waitingLine, type Opener, type Source } from '../../../core/sources.ts';
import { askToRemove, CameIn, StoppedFiles } from '../../../ui/add/cards';
import { goTo } from '../../../ui/go';
import { Button, Card, Chip, Group, Icon, IconTile, Label, Screen, T, type IconName } from '../../../ui/kit';
import { android } from '../../../ui/device';
import { useLife, type Adding } from '../../../ui/LifeContext';
import { Bar, Fold } from '../../../ui/me/parts';
import { hue, useColors, type Hue } from '../../../ui/theme';

export default function More() {
  const { checklist, life, source, usesPhotos, canAddFiles, canReadPhotos, startWithPhotos, addDownloads, importing, downloads, removeDownload, startWithDownloads, stops, mine, notes, homes } =
    useLife();
  const c = useColors();
  const [result, setResult] = useState<{ n: number; adding: Adding | null }>({ n: 0, adding: null });
  const [showSkipped, setShowSkipped] = useState(false);
  const sample = source === 'sample';
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const next = sample ? null : built.next;
  const nextSource = next ? SOURCES.find((s) => s.id === next.id) : undefined;
  const groups = stages(built, SOURCES, nextSource?.id);
  const others = alsoIn(life?.read ?? new Map());
  const told = toldLine(mine, notes.length, homes.length);
  const onTimeline = (s: Source) => s.reads.some((key) => (life?.read.get(key) ?? 0) > 0);
  const add = async () => {
    setResult(({ n }) => ({ n, adding: null }));
    const adding = await addDownloads();
    if (!adding) return;
    // a new number starts the screen again from its top, where what came in is said: the button may be far below it
    setResult(({ n }) => ({ n: n + 1, adding }));
    AccessibilityInfo.announceForAccessibility([adding.came?.line, ...adding.problems].filter(Boolean).join(' '));
  };
  const canAdd = sample || !canAddFiles ? undefined : add;
  // what the steps end with, so they never stop at "they email me a link"
  const last = sample
    ? 'When the file is on this phone, I tap Add the file below and pick it. In the made-up life the button is off.'
    : 'When the file is on this phone, I tap Add the file below and pick it.';
  const card = (part: Part) => {
    if (part.id === 'photos') return <PhotosCard key="photos" part={part} photos={life?.photos ?? 0} onRead={canReadPhotos && !sample ? startWithPhotos : undefined} />;
    const s = SOURCES.find((x) => x.id === part.id);
    return s ? <SourceCard key={s.id} source={s} read={onTimeline(s)} add={canAdd} last={last} /> : null;
  };

  return (
    <Screen key={result.n} padTop={false}>
      {result.adding ? <CameIn adding={result.adding} /> : null}
      {sample ? null : <StoppedFiles />}
      <Card tint="accent">
        <T kind="heading">{inWords(built)}</T>
        {/* a bar only once three services are in: on the first day "0 of 12" says I failed */}
        {showBar(built) ? <Bar done={built.done} total={built.total} track={c.card} /> : null}
        {others ? <T kind="small">{others}</T> : null}
        {/* what no service has: what I told it myself, or that only I can tell it, opening today's question */}
        <Pressable accessibilityRole="button" accessibilityHint="Opens today's question and what I told it" style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => goTo('/question' as Href)}>
          <T kind="small">
            {told || 'Some things only I can tell it, like where I was born.'}{' '}
            <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
              {told ? 'See it' : 'Tell it'}
            </T>
          </T>
        </Pressable>
        {sample ? (
          <>
            <T kind="small">
              This is the made-up life, with everything added. My own starts with my photos, or with a file I downloaded. Mira stays
              here to look at, under Me.
            </T>
            {/* the one button that works here, so it's the one that stands out */}
            <Button
              title="Start my own life"
              icon={canReadPhotos ? 'camera' : undefined}
              onPress={canReadPhotos ? startWithPhotos : startWithDownloads}
              disabled={!canReadPhotos && !canAddFiles}
            />
            {!canReadPhotos && !canAddFiles ? (
              <T kind="tiny" soft>
                Starting my own life works on a phone.
              </T>
            ) : null}
          </>
        ) : next ? (
          <>
            <T kind="small">{nextWords(next).line}</T>
            {next.id === 'photos' && canReadPhotos ? <Button title={nextWords(next).button} icon="camera" onPress={startWithPhotos} /> : null}
          </>
        ) : (
          <T kind="small">
            Everything I use is in. A new copy every few months keeps my digital self up to date: add it the same way.
          </T>
        )}
      </Card>

      {nextSource ? (
        <>
          <Label>Next step</Label>
          <SourceCard source={nextSource} read={false} add={canAdd} last={last} startOpen />
        </>
      ) : null}

      {!sample ? (
        <Card>
          <T kind="subheading">Add a file I downloaded</T>
          <T kind="small" soft>
            I pick the files from {android ? 'my Downloads or Google Drive' : 'Files or iCloud Drive'}: zip files as they came, a WhatsApp chat,
            Telegram&apos;s result.json. I can pick several at once. Selfkeeper keeps only the text parts, never the photos or videos
            inside.
          </T>
          {importing ? (
            <ReadingNow />
          ) : (
            <Button title="Add files" icon="download" kind={nextSource ? 'plain' : 'primary'} onPress={add} disabled={!canAddFiles} />
          )}
        </Card>
      ) : null}

      {groups.map(({ stage, parts }) => stage === 'in' ? (
        <Fold key={stage} icon="check" tint="book" title={STAGES.find((s) => s.stage === stage)!.title} detail={inNames(parts)}>
          <Group>
            {parts.map((part, i) => (
              <InRow key={part.id} part={part} photos={life?.photos ?? 0} add={canAdd} then={last} last={i === parts.length - 1} />
            ))}
          </Group>
        </Fold>
      ) : (
        <View key={stage} style={{ gap: 12 }}>
          <StageHeading stage={stage} n={parts.length} />
          {stage !== 'skip' ? parts.map(card) : null}
          {stage === 'skip' ? (
            <>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: showSkipped }} onPress={() => setShowSkipped(!showSkipped)}>
                <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                  {showSkipped ? 'Hide them' : `Show the ones I don't use (${parts.length})`}
                </T>
              </Pressable>
              {showSkipped ? parts.map(card) : null}
            </>
          ) : null}
        </View>
      ))}

      <T kind="small" soft>
        VK isn&apos;t here: Selfkeeper can&apos;t read the copy VK gives yet.
      </T>

      {downloads.length && !sample ? (
        <Card>
          <T kind="subheading">Files I added</T>
          {downloads.map((d) => (
            <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <T kind="small" lines={1}>
                  {d.label}
                </T>
                <T kind="tiny" soft>
                  added {when(d.added)} · {stops.files.some((one) => one.id === d.id && !one.shown) ? 'not read' : `${count(d.files.length, 'file')} kept`}
                </T>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${d.label}`}
                style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
                disabled={!!importing}
                onPress={() => askToRemove(d.label, () => void removeDownload(d.id))}
              >
                <T kind="small" soft style={{ textDecorationLine: 'underline' }}>
                  remove
                </T>
              </Pressable>
            </View>
          ))}
        </Card>
      ) : null}
      {!sample ? <MyName /> : null}
    </Screen>
  );
}

/** "Photos, WhatsApp and 3 more": what's in, on the one line it is folded to. */
function inNames(parts: Part[]): string {
  const names = parts.map((part) => part.name);
  return names.length <= 3 ? joined(names) : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

/** What is being read, in place of the button that adds files. */
function ReadingNow() {
  const { importing } = useLife();
  if (!importing) return null;
  return (
    <T kind="small">
      Reading {importing.label}
      {importing.total ? ` · ${thousands(importing.done)} of ${thousands(importing.total)} files` : '…'}
    </T>
  );
}

function StageHeading({ stage, n }: { stage: Stage; n: number }) {
  const { title, detail } = STAGES.find((s) => s.stage === stage)!;
  return (
    <View style={{ gap: 2, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
        <T kind="heading" style={{ flex: 1 }}>
          {title}
        </T>
        <T kind="small" soft>
          {n}
        </T>
      </View>
      {detail ? (
        <T kind="small" soft>
          {detail}
        </T>
      ) : null}
    </View>
  );
}

function MyName() {
  const { me, setMe } = useLife();
  const c = useColors();
  const [value, setValue] = useState(me.join(', '));
  const changed = value.split(',').map((n) => n.trim()).filter(Boolean).join(', ') !== me.join(', ');
  return (
    <Card>
      <T kind="subheading">My name in chats</T>
      <T kind="small" soft>
        Selfkeeper usually works out which messages are mine. If it gets it wrong, I write my name as it appears in my chats.
        Several spellings can go with commas between them.
      </T>
      <TextInput
        style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
        value={value}
        onChangeText={setValue}
        placeholder="My name (I can leave it empty)"
        placeholderTextColor={c.soft}
        autoCapitalize="words"
        accessibilityLabel="My name in chats"
      />
      {changed ? <Button title="Save and read again" kind="plain" onPress={() => setMe(value.split(','))} /> : null}
    </Card>
  );
}

/** My photos as a part: in, with how many were read, or the button that reads them. */
function PhotosCard({ part, photos, onRead }: { part: Part; photos: number; onRead?: () => void }) {
  const isIn = part.state === 'in';
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <IconTile name="photo" tint="photo" size={36} />
        <View style={{ flex: 1, gap: 3 }}>
          <T kind="subheading">Photos</T>
          <T kind="small">Where and when I was, from the day and place of each photo</T>
          <Status tone={isIn ? 'book' : null}>{isIn ? (photos ? `In: ${count(photos, 'photo')}` : 'In my digital self') : 'Ready right away, on this phone'}</Status>
        </View>
      </View>
      {!isIn && onRead ? <Button title="Read my photos" icon="camera" onPress={onRead} /> : null}
    </Card>
  );
}

function Status({ tone, children }: { tone: Hue | null; children: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {tone ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: hue[tone] }} /> : null}
      <T kind="tiny" style={tone ? { flex: 1, color: tone === 'trip' ? c.ink : hue[tone], fontWeight: '700' } : undefined} soft={!tone}>
        {children}
      </T>
    </View>
  );
}

/** Each service's icon and color on its card. */
const LOOK: Record<string, [IconName, Hue]> = {
  google: ['globe', 'place'],
  instagram: ['camera', 'mood'],
  facebook: ['post', 'post'],
  spotify: ['music', 'book'],
  netflix: ['watch', 'watch'],
  linkedin: ['work', 'work'],
  x: ['post', 'plain'],
  whatsapp: ['message', 'book'],
  timeline: ['map', 'place'],
  chatgpt: ['ai', 'time'],
  goodreads: ['book', 'trip'],
  telegram: ['message', 'post'],
};

/** Where the steps start: the app or settings screen the button names, if the phone has it, else the page. */
async function openIt(opener: Opener) {
  try {
    if (android && opener.settings) return await Linking.sendIntent(opener.settings);
    if (opener.app) return await Linking.openURL(opener.app);
  } catch {
    // the app isn't on this phone: the page has the same steps
  }
  try {
    await Linking.openURL(opener.url);
  } catch {
    // no browser to open it in: nothing more to try
  }
}

function SourceCard({
  source,
  read,
  add,
  last,
  startOpen = false,
}: {
  source: Source;
  read: boolean;
  add?: () => void;
  /** the step after the service's own: adding the file here */
  last: string;
  startOpen?: boolean;
}) {
  const { checklist, today } = useLife();
  const [open, setOpen] = useState(startOpen);
  const state = checklist[source.id];
  const status = read
    ? 'In my digital self'
    : state?.status === 'asked'
      ? waitingLine(source, state.on, today)
      : state?.status === 'have'
        ? 'Downloaded: add the file'
        : state?.status === 'skip'
          ? "I don't use it"
          : source.wait;
  const [icon, tint] = LOOK[source.id] ?? (['download', 'plain'] as [IconName, Hue]);
  const tone: Hue | null = read ? 'book' : state?.status === 'asked' ? 'trip' : state?.status === 'have' ? 'place' : null;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}
      >
        <IconTile name={icon} tint={tint} size={36} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <T kind="subheading" style={{ flex: 1 }}>
              {source.name}
            </T>
            <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
              <Icon name="chevron" size={13} color={hue.plain} />
            </View>
          </View>
          <T kind="small">{source.gives}</T>
          <Status tone={tone}>{status}</Status>
        </View>
      </Pressable>
      {open ? <Steps source={source} read={read} add={add} last={last} /> : null}
    </Card>
  );
}

/** A service's steps, the button to where they start, "Add the file", and the marks I can set. Asking starts the count of days. */
function Steps({ source, read, add, last }: { source: Source; read: boolean; add?: () => void; last: string }) {
  const { checklist, mark, importing } = useLife();
  const state = checklist[source.id];
  const today = () => localDay(Date.now()); // read when a chip is pressed, not while drawing
  const opener = android && source.androidOpen ? source.androidOpen : source.open;
  const own = android && source.android ? source.android : source.steps;
  // a service whose own steps already end with adding the file doesn't say it twice
  const every = own.some((step) => /\badd it here\b/i.test(step)) ? own : [...own, last];
  // once I've asked, what is left to do is the last step; how to ask is a tap away
  const [all, setAll] = useState(false);
  const short = !read && state?.status === 'asked' && !all;
  const steps = short ? [last] : every;
  return (
    <View style={{ gap: 10 }}>
      {opener ? <Button title={opener.title} kind="plain" onPress={() => openIt(opener)} /> : null}
      {steps.map((step, i) => (
        <View key={step} style={{ flexDirection: 'row', gap: 8 }}>
          {short ? null : (
            <T kind="small" soft style={{ width: 18 }}>
              {i + 1}.
            </T>
          )}
          <T kind="small" style={{ flex: 1 }}>
            {step}
          </T>
        </View>
      ))}
      {short ? <Button title="How to ask again" kind="quiet" onPress={() => setAll(true)} /> : null}
      {importing && add ? <ReadingNow /> : <Button title="Add the file" onPress={add ?? (() => undefined)} disabled={!add} />}
      {!read ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {!source.computer && !source.now ? (
            <Chip
              title="I asked for it"
              on={state?.status === 'asked'}
              onPress={() => mark(source.id, state?.status === 'asked' ? null : { status: 'asked', on: today() })}
            />
          ) : null}
          <Chip
            title="I don't use it"
            on={state?.status === 'skip'}
            onPress={() => mark(source.id, state?.status === 'skip' ? null : { status: 'skip', on: today() })}
          />
        </View>
      ) : null}
    </View>
  );
}

/** A part that's in, as one line: a tap opens its steps, to add a newer copy. */
function InRow({ part, photos, add, then, last }: { part: Part; photos: number; add?: () => void; then: string; last?: boolean }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const source = SOURCES.find((s) => s.id === part.id);
  const [icon, tint] = source ? (LOOK[source.id] ?? (['download', 'plain'] as [IconName, Hue])) : (['photo', 'photo'] as [IconName, Hue]);
  const detail = source ? source.gives : photos ? count(photos, 'photo') : 'Where and when I was';
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={source ? { expanded: open } : undefined}
        disabled={!source}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [styles.inRow, { backgroundColor: pressed ? c.field : 'transparent' }]}
      >
        <IconTile name={icon} tint={tint} />
        <View style={[styles.inBody, { borderBottomWidth: last && !open ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
          <View style={{ flex: 1, gap: 1 }}>
            <T>{part.name}</T>
            <T kind="tiny" soft lines={1}>
              {detail}
            </T>
          </View>
          <Icon name="check" size={16} color={hue.book} />
          {source ? (
            <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
              <Icon name="chevron" size={13} color={c.faint} />
            </View>
          ) : null}
        </View>
      </Pressable>
      {open && source ? (
        <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }}>
          <Steps source={source} read add={add} last={then} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16 },
  inBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, paddingRight: 16 },
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
});
