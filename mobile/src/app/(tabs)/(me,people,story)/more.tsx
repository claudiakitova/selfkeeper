// Add to my digital self: how much of it is in, the one next step, then every part by where it stands (waiting for a
// copy I asked for, ready to do now, needs a computer, in, not for me). What's in is folded to one line. Each service's card has plain steps, a button
// to where they start (the service's page in the browser, or the WhatsApp or Google Maps app), and "Add the file" to
// bring the download in. Selfkeeper reads it on the phone and keeps only the text parts.
// When what is in is months old, the same page is about newer copies instead (ui/add/again.tsx): the one to start with,
// how far each service goes, and what I wait for; services I never added are folded under them.

import { type Href, useLocalSearchParams } from 'expo-router';
import { useMemo, useState, type ContextType, type ReactNode } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { count, joined, when } from '../../../core/dates.ts';
import { nextWords, stages, STAGES, type Stage } from '../../../core/me.ts';
import { alsoIn, building, inWords, showBar, toldLine, type Part } from '../../../core/progress.ts';
import { holdings } from '../../../core/newer.ts';
import { canWaitLine, ending, isAgain, itsIn, putOffUntil, round, stoppedLine, waitingFor, worthLook } from '../../../core/renew.ts';
import { ALL_SOURCES, MORE_SOURCES, SOURCES, type Source, type SourceState } from '../../../core/sources.ts';
import { ItsIn, NothingNow, ReadingCard, ReadyCard, ServiceCard, ServiceRows, StartCard, StoppedNow, StoppedRows, WaitingRows } from '../../../ui/add/again';
import { askToRemove, CameIn, FunnyLine, StoppedFiles } from '../../../ui/add/cards';
import { FromThisPhone } from '../../../ui/add/phone';
import { StrangeFiles } from '../../../ui/add/unknown';
import { Asking, Steps, InRow, LOOK, PhotosCard, ReadingNow, SourceCard, useAsking } from '../../../ui/add/service';
import { goTo } from '../../../ui/go';
import { asHeader, Button, Card, Group, Icon, IconTile, Label, Screen, T } from '../../../ui/kit';
import { android } from '../../../ui/device';
import { useLife, type Adding } from '../../../ui/LifeContext';
import { Bar, Fold } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

export default function More() {
  const { checklist, life, source, usesPhotos, canAddFiles, canReadPhotos, startWithPhotos, addDownloads, importing, downloads, removeDownload, startMyOwn, ownLife, stops, mine, notes, homes, files, today, later, putOff, mark } =
    useLife();
  const c = useColors();
  const [result, setResult] = useState<{ n: number; adding: Adding | null }>({ n: 0, adding: null });
  const [showSkipped, setShowSkipped] = useState(false);
  // `first`: the service I came here for, open on top (People: "Add my chats")
  const { chat: withChat, first } = useLocalSearchParams<{ chat?: string; first?: string }>();
  const [chat, setChat] = useState(withChat === '1');
  const sample = source === 'sample';
  const built = useMemo(() => building(life?.read ?? new Map(), usesPhotos, checklist), [life, usesPhotos, checklist]);
  const next = sample ? null : built.next;
  const nextSource = next ? ALL_SOURCES.find((s) => s.id === next.id) : undefined;
  const groups = stages(built, SOURCES, nextSource?.id);
  // newer copies of what is in: which are worth it, and what I wait for
  const [doing, setDoing] = useState<string | null>(null);
  const [stopped, setStopped] = useState<{ id: string; was: SourceState | null } | null>(null); // the one I just said I don't use
  const now = useMemo(() => round(sample ? [] : holdings(files, downloads, today, checklist), later, today, mine), [sample, files, downloads, today, checklist, later, mine]);
  const title = useMemo(() => ending(files, now.worth, today)?.title, [files, now, today]);
  const again = isAgain(now, built.next === null);
  const asking = useAsking(!sample);
  const others = alsoIn(life?.read ?? new Map(), !built.parts.some((part) => part.state === 'in'));
  const told = toldLine(mine, notes.length, homes.length);
  const onTimeline = (s: Source) => s.reads.some((key) => (life?.read.get(key) ?? 0) > 0);
  const add = async () => {
    const adding = await addDownloads();
    if (!adding) return; // I picked nothing: what stands here, also a question about a file, stays
    // a new number starts the screen again from its top, where what came in is said: the button may be far below it
    setResult(({ n }) => ({ n: n + 1, adding }));
    setDoing(null);
    AccessibilityInfo.announceForAccessibility([itsIn(adding.newer, today, mine)?.title ?? adding.came?.line, ...adding.problems, adding.strange?.length ? 'Is this mine? What is it?' : ''].filter(Boolean).join(' '));
  };
  const canAdd = sample || !canAddFiles ? undefined : add;
  // what the steps end with, so they never stop at "they email me a link"
  const last = sample
    ? 'When the file is on this phone, I tap Add the file below and pick it. In the made-up life the button is off.'
    : 'When the file is on this phone, I tap Add the file below and pick it.';
  const cameFor = sample ? undefined : ALL_SOURCES.find((s) => s.id === first && !onTimeline(s));
  const card = (part: Part) => {
    if (part.id === cameFor?.id) return null; // it is on top
    if (part.id === 'photos') return <PhotosCard key="photos" part={part} photos={life?.photos ?? 0} onRead={canReadPhotos && !sample ? startWithPhotos : undefined} />;
    const s = ALL_SOURCES.find((x) => x.id === part.id);
    return s ? <SourceCard key={s.id} source={s} read={onTimeline(s)} add={canAdd} last={last} /> : null;
  };

  const stop = (id: string) => {
    setDoing(null);
    setStopped({ id, was: checklist[id] ?? null });
    mark(id, { status: 'skip', on: today });
    AccessibilityInfo.announceForAccessibility(stoppedLine(ALL_SOURCES.find((s) => s.id === id)?.name ?? ''));
  };
  const takeBack = (id: string, was: SourceState | null = null) => {
    setDoing(null);
    setStopped(null);
    mark(id, was);
  };
  const justStopped = stopped && now.stopped.find(({ source: s }) => s.id === stopped.id);

  const said = result.adding ? itsIn(result.adding.newer, today, mine) : null;
  const askedFor = asking?.away ? ALL_SOURCES.find((s) => s.id === asking.id) : undefined;
  const top = (
    <>
      {result.adding ? said && result.adding.newer ? <ItsIn said={said} newer={result.adding.newer} problems={result.adding.problems} /> : <CameIn adding={result.adding} /> : null}
      {result.adding ? <FunnyLine key={`funny${result.n}`} adding={result.adding} /> : null}
      {result.adding ? <StrangeFiles key={result.n} adding={result.adding} onAnswered={(adding) => setResult(({ n }) => ({ n: n + 1, adding }))} /> : null}
      {sample ? null : <StoppedFiles />}
      {justStopped ? <StoppedNow name={justStopped.source.name} onUndo={() => takeBack(justStopped.source.id, stopped.was)} /> : null}
      {asking && askedFor ? (
        <Card>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <IconTile name={LOOK[askedFor.id][0]} tint={LOOK[askedFor.id][1]} size={36} />
            <T kind="subheading" style={{ flex: 1 }}>
              {askedFor.name}
            </T>
          </View>
          <Asking.Provider value={asking}>
            <Steps source={askedFor} read={onTimeline(askedFor)} add={canAdd} last={last} />
          </Asking.Provider>
        </Card>
      ) : cameFor ? (
        <SourceCard source={cameFor} read={false} add={canAdd} last={last} startOpen />
      ) : null}
    </>
  );
  // in its place on the service's own card, unless it is on top already
  const inPlace = asking?.away ? null : asking;
  // diaries, more chats, films and books: one row, so that the page stays as long as it was. In my newer copies those that are in have rows of their own
  const beside = MORE_SOURCES.filter((s) => s.id !== cameFor?.id && !(android && s.id === 'journal') && !(again && onTimeline(s)));
  const elsewhere = beside.length ? (
    <Fold icon="plus" tint="plain" title={beside.length > 4 ? 'Diaries, more chats, films and books' : 'More I can add'} detail={joined(beside.map((s) => s.name))}>
      {beside.map((s) => (
        <SourceCard key={s.id} source={s} read={onTimeline(s)} add={canAdd} last={last} />
      ))}
    </Fold>
  ) : null;
  const addFile = !sample ? (
    <Card>
      <T kind="subheading">Add a file I downloaded</T>
      <T kind="small" soft>
        I pick the files from {android ? 'my Downloads or Google Drive' : 'Files or iCloud Drive'}: zip files as they came, a WhatsApp chat,
        Telegram&apos;s result.json, or what I typed on another phone. A file from any other app works too, when it has dates and words in it: Selfkeeper shows me some lines and asks before
        anything comes in. I can pick several at once. Selfkeeper keeps only the text parts, never the photos or videos
        inside.
      </T>
      {importing ? (
        <ReadingNow />
      ) : (
        <Button title="Add files" icon="download" kind={nextSource || again ? 'plain' : 'primary'} onPress={add} disabled={!canAddFiles} />
      )}
    </Card>
  ) : null;
  const filesAdded = downloads.length && !sample ? (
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
  ) : null;
  // WhatsApp hands over one chat at a time, so it is never finished: the way to the next chat stands outside what is in
  const whatsapp = ALL_SOURCES.find((s) => s.id === 'whatsapp');
  const another = whatsapp && onTimeline(whatsapp) ? (
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: chat }} onPress={() => setChat(!chat)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconTile name={LOOK.whatsapp[0]} tint={LOOK.whatsapp[1]} size={36} />
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="subheading">Add another chat</T>
          <T kind="small" soft>
            WhatsApp hands over one chat at a time
          </T>
        </View>
        <Icon name="plus" size={16} color={c.accent} />
      </Pressable>
      {chat ? <Steps source={whatsapp} read add={canAdd} last={last} /> : null}
    </Card>
  ) : null;
  if (again) {
    const isIn = (s: Source) => onTimeline(s) || built.parts.some((part) => part.id === s.id && part.state === 'in');
    const asked = waitingFor(checklist, isIn, now);
    const look = worthLook(asked, later, today);
    const waiting = asked.filter(({ source: s }) => s.id !== look?.source.id);
    // the one I do now, on a card of its own: the one I started, or while a copy is due one I can make here meanwhile
    const started = importing ? undefined : now.worth.find(({ source: s }) => s.id === doing);
    const meanwhile = look && !importing ? now.worth.find(({ source: s }) => s.now && !s.computer) : undefined;
    const alone = started ?? meanwhile;
    const rest = now.worth.filter((service) => service !== alone);
    const skip = (id: string) => {
      setDoing(null);
      putOff(id, putOffUntil(today));
    };
    const firstTime = built.parts.filter((part) => part.state === 'todo');
    const unused = built.parts.filter((part) => part.state === 'skip');
    return (
      <Page key={result.n} asking={inPlace}>
        {top}
        {importing ? (
          <ReadingCard />
        ) : look ? (
          <ReadyCard asked={look} onAdd={canAdd} />
        ) : started || said ? null : now.worth.length ? (
          <StartCard
            title={title ?? ''}
            worth={now.worth}
            going={asked.length > 0}
            onStart={() => setDoing(now.worth[0].source.id)}
            onFile={canAdd}
            onStop={() => stop(now.worth[0].source.id)}
          />
        ) : (
          <NothingNow now={now} waiting={asked.length > 0} />
        )}
        {alone ? (
          <>
            <Label>{started ? 'First' : 'I can do this one meanwhile'}</Label>
            <ServiceCard
              key={alone.source.id}
              service={alone}
              plain={!started}
              add={canAdd}
              last={last}
              onSkip={() => skip(alone.source.id)}
              onStop={() => stop(alone.source.id)}
              onClose={started ? () => setDoing(null) : undefined}
            />
          </>
        ) : null}
        {another}
        {started ? null : <FromThisPhone photos={usesPhotos} />}
        {waiting.length && !started ? (
          <>
            <Label>Waiting for a copy</Label>
            <WaitingRows asked={waiting} add={canAdd} last={last} />
          </>
        ) : null}
        {rest.length ? (
          <>
            <Label>{started ? 'Then' : 'Worth adding now'}</Label>
            <Group>
              <ServiceRows services={rest} add={canAdd} last={last} onSkip={skip} onStop={stop} />
            </Group>
          </>
        ) : null}
        {now.canWait.length ? (
          <Fold icon="time" tint="plain" title={now.canWait.length === 1 ? 'This can wait' : 'These can wait'} detail={canWaitLine(now.canWait, later, today)}>
            <Group>
              <ServiceRows services={now.canWait} add={canAdd} last={last} onStop={stop} />
            </Group>
          </Fold>
        ) : null}
        {waiting.length && started ? (
          <>
            <Label>Waiting for a copy</Label>
            <WaitingRows asked={waiting} add={canAdd} last={last} />
          </>
        ) : null}
        {started ? <FromThisPhone photos={usesPhotos} /> : null}
        {now.fresh.length ? (
          <>
            <Label>Up to date</Label>
            <Group>
              <ServiceRows services={now.fresh} done add={canAdd} last={last} onStop={stop} />
            </Group>
          </>
        ) : null}
        {firstTime.length ? (
          <Fold icon="plus" tint="plain" title="Not added yet" detail={inNames(firstTime)}>
            {firstTime.map(card)}
          </Fold>
        ) : null}
        {unused.length + now.stopped.length ? (
          <Fold icon="close" tint="plain" title="What I don't use" detail={inNames([...now.stopped.map(({ source: s }) => s), ...unused])}>
            {now.stopped.length ? (
              <Group>
                <StoppedRows services={now.stopped} onAgain={(id) => takeBack(id)} />
              </Group>
            ) : null}
            {unused.map(card)}
          </Fold>
        ) : null}
        {elsewhere}
        {importing ? null : addFile}
        {others ? (
          <T kind="small" soft>
            {asHeader(others)}
          </T>
        ) : null}
        {downloads.length ? (
          <Fold icon="archive" tint="plain" title="Files I added" detail={count(downloads.length, 'file')}>
            {filesAdded}
          </Fold>
        ) : null}
        <MyName />
      </Page>
    );
  }

  return (
    <Page key={result.n} asking={inPlace}>
      {top}
      <Card tint="accent">
        <T kind="heading">{inWords(built)}</T>
        {/* a bar only once three services are in: on the first day "0 of 13" says I failed */}
        {showBar(built) ? <Bar done={built.done} total={built.total} track={c.card} /> : null}
        {others ? <T kind="small">{asHeader(others)}</T> : null}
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
              {`This is the made-up life, with everything added. ${ownLife ? 'My own is here as I left it.' : 'My own starts with what I already have.'} Irene stays here to look at, in Settings.`}
            </T>
            {/* the one button that works here, so it's the one that stands out */}
            <Button
              title={ownLife ? 'Back to my own life' : 'Start with my own data'}
              onPress={startMyOwn}
              disabled={!canReadPhotos && !canAddFiles && !ownLife}
            />
            {!canReadPhotos && !canAddFiles && !ownLife ? (
              <T kind="tiny" soft>
                Starting with my own data works on a phone.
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

      {/* before the first service: one tap and no file, where WhatsApp takes four steps */}
      <FromThisPhone photos={false} />

      {nextSource ? (
        <>
          <Label>Next step</Label>
          <SourceCard source={nextSource} read={false} add={canAdd} last={last} startOpen />
        </>
      ) : null}

      {addFile}

      {another}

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
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showSkipped }}
                onPress={() => setShowSkipped(!showSkipped)}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                  {showSkipped ? 'Hide them' : `Show the ones I don't use (${parts.length})`}
                </T>
              </Pressable>
              {showSkipped ? parts.map(card) : null}
            </>
          ) : null}
        </View>
      ))}

      {elsewhere}

      {filesAdded}
      {!sample ? <MyName /> : null}
    </Page>
  );
}

/** The screen; a card on it whose service I just came back from asks whether I asked for the copy. */
function Page({ asking, children }: { asking: ContextType<typeof Asking>; children: ReactNode }) {
  return (
    <Asking.Provider value={asking}>
      <Screen padTop={false}>{children}</Screen>
    </Asking.Provider>
  );
}

/** "Photos, WhatsApp and 3 more": what's in, on the one line it is folded to. */
function inNames(parts: Pick<Part, 'name'>[]): string {
  const names = parts.map((part) => part.name);
  return names.length <= 3 ? joined(names) : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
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
        Selfkeeper usually works out which messages are mine, and I can leave this empty. If it gets it wrong, I write my
        name as it appears in my chats. Several spellings can go with commas between them.
      </T>
      <TextInput
        style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
        value={value}
        onChangeText={setValue}
        placeholder="My name"
        placeholderTextColor={c.soft}
        autoCapitalize="words"
        accessibilityLabel="My name in chats"
      />
      {changed ? <Button title="Save and read again" kind="plain" onPress={() => setMe(value.split(','))} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
});
