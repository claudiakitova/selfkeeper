// My messages and my notes, brought in with one shortcut (core/bring.ts has the rules and the words of the rows). One
// step is on the screen at a time: add the shortcut, then bring them in. Selfkeeper starts the shortcut itself, and
// Shortcuts comes back here when it is done. When it brought nothing, the page says why and what helps; the switch in
// Settings shows only after the phone said no. Once they are in: who I talked to, new ones, older ones, taking them out.

import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, StyleSheet, View } from 'react-native';

import { howFar, lately, lookedBack, NAME, openLink, SHORTCUT, unfinished, WITH_AUTOMATION, withWhom, type Kind, type Road } from '../../core/bring.ts';
import { addDays, count, localDay, when } from '../../core/dates.ts';
import { chatName } from '../../core/me.ts';
import { handShortcut } from '../../data/shortcutfile.ts';
import { useLife } from '../LifeContext';
import { goTo } from '../go';
import { Avatar, Button, Card, Group, Icon, IconTile, Label, Row, Screen, T } from '../kit';
import { Bar, Choice, Choices, Fold, Section } from '../me/parts';
import { hue, useColors } from '../theme';

const FINDS_MESSAGES = 26; // the iPhone's Shortcuts can find messages from this version on
const ALL = 36_500; // days: a hundred years
const RUNS_ITSELF = 27; // and a shortcut can have its automation inside from this one on
const version = Number.parseInt(String(Platform.Version), 10);

const open = (link: string) => void Linking.openURL(link).catch(() => undefined);

const openFile = () => void handShortcut().catch(() => Alert.alert('The file didn’t open', 'My phone may have no space left for it.'));

/** The shortcut once more: behind Apple's link, and the same one as a file for when Apple's server doesn't answer. */
function Again({ title, kind = 'outline' }: { title: string; kind?: 'primary' | 'outline' }) {
  return (
    <>
      <Button title={title} kind={kind} onPress={() => open(SHORTCUT!)} />
      <T kind="small">If Shortcuts says “Can’t connect to the Gallery”, Apple’s server isn’t answering. Selfkeeper has the same shortcut as a file: I open it, tap Shortcuts in the row of apps, then Add Shortcut.</T>
      <Button title="Open the file" kind="outline" onPress={openFile} />
    </>
  );
}

/** A numbered line of what I do in the phone's own apps. */
function Step({ n, children }: { n: number; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <View style={[styles.number, { backgroundColor: c.accent }]}>
        <T kind="tiny" style={{ color: c.onAccent, fontWeight: '700' }}>
          {String(n)}
        </T>
      </View>
      <View style={{ flex: 1, gap: 8 }}>{typeof children === 'string' ? <T kind="small">{children}</T> : children}</View>
    </View>
  );
}

/** How the phone's own question or switch looks, drawn, with what I tap in a ring. `alt` is read aloud instead. */
function Picture({ alt, children }: { alt: string; children: ReactNode }) {
  const c = useColors();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={alt} style={[styles.picture, { backgroundColor: c.field }]}>
      {children}
    </View>
  );
}

function Ring({ children, on }: { children: ReactNode; on?: boolean }) {
  const c = useColors();
  return <View style={[styles.ring, { borderColor: on ? c.accent : 'transparent', backgroundColor: c.card }]}>{children}</View>;
}

const AllowPicture = ({ kind }: { kind: Kind }) => (
  <Picture alt={`The phone asks if ${NAME} may share my ${kind} with Selfkeeper. I tap Always Allow.`}>
    <T kind="small" style={{ fontWeight: '600', textAlign: 'center' }}>{`Allow “${NAME}” to share ${kind} with “Selfkeeper”?`}</T>
    {['Don’t Allow', 'Allow Once', 'Always Allow'].map((words) => (
      <Ring key={words} on={words === 'Always Allow'}>
        <T kind="small" style={{ textAlign: 'center' }}>
          {words}
        </T>
      </Ring>
    ))}
  </Picture>
);

/** The switch, after the phone said that a shortcut hands over too much. */
function TheSwitch() {
  return (
    <>
      <Step n={1}>I open Settings with the button below. It shows Selfkeeper&apos;s page.</Step>
      <Step n={2}>The arrow at the top left leads to my apps (in Settings they are under Apps). There I tap Shortcuts, then Advanced.</Step>
      <Step n={3}>
        <T kind="small">I turn this on:</T>
        <Picture alt="The switch Allow Sharing Large Amounts of Data, turned on.">
          <Ring on>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T kind="small" style={{ flex: 1 }}>
                Allow Sharing Large Amounts of Data
              </T>
              <View style={[styles.track, { backgroundColor: hue.book }]}>
                <View style={styles.knob} />
              </View>
            </View>
          </Ring>
        </Picture>
      </Step>
      <T kind="tiny" soft>
        Sharing is the phone&apos;s word for one app handing things to another. They stay on this phone.
      </T>
      <Button title="Open Settings" kind="outline" onPress={() => void Linking.openSettings()} />
    </>
  );
}

/** What I may have seen last, when nothing came: each answer opens what helps with it. */
function WhatDidISee({ kind }: { kind: Kind }) {
  const { phone } = useLife();
  return (
    <>
      <Section>{phone.roads[kind].started ? 'If nothing comes, what did I see last?' : 'What did I see last?'}</Section>
      <Fold icon="lock" tint="time" title="“…which is not allowed”" detail="One switch is missing">
        <Card style={{ gap: 12 }}>
          <TheSwitch />
        </Card>
      </Fold>
      <Fold icon="close" tint="people" title="A question, and I tapped Don’t Allow" detail="My phone remembers that. I can take it back">
        <Card style={{ gap: 12 }}>
          <Step n={1}>{`In Shortcuts I open ${NAME} and tap the i for its details.`}</Step>
          <Step n={2}>I tap Privacy, then Reset Privacy.</Step>
          <Step n={3}>I come back, try again, and tap Always Allow.</Step>
          <Button title="Open the shortcut" kind="outline" onPress={() => open(openLink)} />
        </Card>
      </Fold>
      <Fold icon="search" tint="trip" title="The shortcut wasn’t there" detail={SHORTCUT ? 'I add it again' : 'It has to have its own name'}>
        <Card style={{ gap: 12 }}>
          <T kind="small">{`Selfkeeper looks for a shortcut with the name ${NAME}. With another name, or a number after it, it isn’t found.`}</T>
          {SHORTCUT ? <Again title="Add the shortcut again" /> : null}
        </Card>
      </Fold>
      <Fold icon="time" tint="book" title="It was still working" detail="I give it a minute">
        <Card>
          <T kind="small">{`A few hundred ${kind} take the shortcut some time. If I leave Shortcuts before it is done, it may stop.${phone.roads[kind].started ? ' What it brings shows up here by itself.' : ''}`}</T>
        </Card>
      </Fold>
    </>
  );
}

/** Why the last try brought nothing, and what helps. */
function Trouble({ kind, again }: { kind: Kind; again: () => void }) {
  const { phone } = useLife();
  const { end, said } = phone.roads[kind];
  if (end === 'refused') {
    return (
      <Card tint="note" style={{ gap: 12 }}>
        <T kind="heading" header>
          My phone stopped it
        </T>
        <T kind="small">{`I did nothing wrong. My phone stops a shortcut that hands over a lot at once, until I turn on one switch. I do this once.`}</T>
        <TheSwitch />
        <Button title="The switch is on, try again" onPress={again} />
      </Card>
    );
  }
  const [title, words] = {
    stopped: ['I stopped it', `Nothing changed, and my ${kind} are where they were.`],
    missing: ['The shortcut isn’t there', `Selfkeeper looked for one with the name ${NAME}, and my phone has none. With another name, or a number after it, it isn’t found.`],
    failed: ['The shortcut didn’t finish', `Nothing is broken, and my ${kind} are where they were.`],
    nothing: ['Nothing came in', `The shortcut ran, and handed over no ${kind}.`],
    unread: ['What came couldn’t be read', `There was no ${kind === 'messages' ? 'message' : 'note'} in what came. The shortcut may be an old one.`],
  }[end ?? 'nothing'];
  return (
    <>
      <Card tint="note" style={{ gap: 12 }}>
        <T kind="heading" header>
          {title}
        </T>
        <T kind="small">{words}</T>
        {end === 'failed' && said ? <T kind="small">{`My phone said: “${said}”`}</T> : null}
        {SHORTCUT && end === 'missing' ? <Again title="Add the shortcut" kind="primary" /> : null}
        <Button title="Try again" kind={SHORTCUT && end === 'missing' ? 'outline' : 'primary'} onPress={again} />
        {SHORTCUT && end === 'unread' ? <Button title="Get the newest shortcut" kind="outline" onPress={() => open(SHORTCUT!)} /> : null}
      </Card>
      {end === 'failed' || end === 'nothing' ? <WhatDidISee kind={kind} /> : null}
    </>
  );
}

/** "52 seconds", "3 minutes": how long a piece took. */
const howLong = (ms: number) => (ms < 100_000 ? count(Math.round(ms / 1000), 'second') : count(Math.round(ms / 60_000), 'minute'));

/** Messages come in pieces, since the phone finds about 500 at once: how far they are, and stopping or going on. */
function Pieces({ road, going }: { road: Road; going: () => void }) {
  const { phone } = useLife();
  const c = useColors();
  const [now] = useState(() => Date.now());
  const far = howFar(road, now);
  if (!far) return null;
  const { from, to, then, part } = far;
  const coming = phone.coming === 'messages';
  return (
    <Card tint="accent" style={{ gap: 12 }}>
      <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
        <T kind="heading" header>
          {coming || road.started ? 'Bringing them in, piece by piece' : 'Some are still missing'}
        </T>
        {from < to ? <T kind="small">{`In so far: ${when(from)} to ${when(to)}${then ? `, and from ${when(then)} on` : ''}`}</T> : null}
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}>
        <Bar done={part} total={1} track={c.card} />
      </View>
      <T kind="small">
        {coming ? 'The next piece starts in a few seconds.' : road.started ? 'Shortcuts is finding the next piece. If nothing happens, I start it again.' : 'My phone finds about 500 messages at a time. Selfkeeper goes on from there, piece after piece, until all are in.'}
      </T>
      {coming ? <Button title="Stop here" kind="outline" onPress={phone.stopBringing} /> : <Button title={road.started ? 'Start it again' : 'Go on'} kind={road.started ? 'outline' : 'primary'} onPress={going} />}
      {road.took > 5000 ? (
        <T kind="tiny" soft>
          {`The last piece took ${howLong(road.took)}.`}
        </T>
      ) : null}
    </Card>
  );
}

/** Who I talked to in the month that came in, and two questions I can ask now. */
function Lately() {
  const { phone, life, files } = useLife();
  const [now] = useState(() => Date.now());
  const found = lately(phone.shortcuts.messages, files.me, now);
  if (!found) return null;
  const first = found.people[0].name;
  return (
    <>
      <Section>{found.since ? `Who I talked to since ${when(found.since)}` : 'Who I talked to this month'}</Section>
      <Group>
        {found.people.slice(0, 5).map(({ name, n }, i, all) => {
          const person = life?.people.find((one) => one.name === name);
          return (
            <View key={name} style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14 }}>
              <Avatar name={name} size={36} />
              <View style={{ flex: 1 }}>
                <Row
                  title={person ? chatName(person) : name}
                  detail={count(n, 'message')}
                  last={i === all.length - 1}
                  onPress={person ? () => goTo({ pathname: '/person/[name]', params: { name } }) : undefined}
                />
              </View>
            </View>
          );
        })}
      </Group>
      <Card style={{ gap: 10 }}>
        <Label>I can ask now</Label>
        <Choices>
          {[`What did ${first} write?`, `What did I write to ${first}?`].map((q) => (
            <Choice key={q} title={q} onPress={() => goTo({ pathname: '/ask', params: { q } })} />
          ))}
        </Choices>
      </Card>
    </>
  );
}

/** New ones without me: the shortcut's automation, which came with it or which I add once. When it is on this stays, since
 * here is where I look for it. `once`: the shortcut asked while Selfkeeper was open, and the next opening tells whether it does so each time. */
function ByThemselves({ kind, on, once }: { kind: Kind; on: boolean; once: boolean }) {
  const there = on || WITH_AUTOMATION; // the block is in the shortcut already
  const steps = [
    'I open the shortcut with the button below. If its steps don’t show, I tap Edit, at the top right.',
    ...(there
      ? ['Next to Selfkeeper is Opened, I tap the arrow in the circle.']
      : [
          'I swipe up the box with Search, at the bottom. There I tap Automation, then App, further down.',
          'A new block is at the top: When App is Opened. I tap the word App and choose Selfkeeper.',
          'I tap the arrow in the circle next to Opened.',
        ]),
    on ? 'I turn off the first switch, Automation or Enabled.' : 'The first switch, Automation or Enabled, is on, and Notify is off.',
  ];
  return (
    <Fold icon="refresh" tint="book" title={`New ${kind} by themselves`} detail={on ? 'On. The shortcut runs whenever I open Selfkeeper' : once ? 'It ran once while Selfkeeper was open' : 'The shortcut can run whenever I open Selfkeeper'}>
      <Card style={{ gap: 12 }}>
        {on ? <T kind="small">It brings both my messages and my notes. This is how I turn it off:</T> : null}
        {once ? <T kind="small">If it does that the next time I open Selfkeeper too, it’s on, and this page says so. If not, these are the steps:</T> : null}
        {steps.map((step, i) => (
          <Step key={step} n={i + 1}>
            {step}
          </Step>
        ))}
        <Button title="Open the shortcut" kind="outline" onPress={() => open(openLink)} />
        {on ? null : (
          <T kind="tiny" soft>
            It brings both my messages and my notes, as far as I brought them in here before. I can turn it off the same way.
          </T>
        )}
        {!on && WITH_AUTOMATION && SHORTCUT ? <Button title="Selfkeeper isn’t in it? Get the newest one" kind="quiet" onPress={() => open(SHORTCUT!)} /> : null}
      </Card>
    </Fold>
  );
}

function First({ kind, bring }: { kind: Kind; bring: () => void }) {
  const { phone } = useLife();
  const messages = kind === 'messages';
  if (!phone.gotShortcut && SHORTCUT) {
    return (
      <>
        <Card style={{ gap: 12 }}>
          <Label>Step 1 of 2</Label>
          <T kind="heading" header>
            Add the shortcut
          </T>
          <T kind="small" soft>
            {`My phone gives my ${kind} to no app by itself. Its own Shortcuts app can find them and hand them to Selfkeeper, here on this phone.`}
          </T>
          <Step n={1}>In Shortcuts I tap Add Shortcut.</Step>
          <Step n={2}>Then I tap Selfkeeper, at the top left of the screen.</Step>
          <Button
            title="Open Shortcuts"
            onPress={() => {
              open(SHORTCUT!);
              phone.setGotShortcut(true);
            }}
          />
        </Card>
        <Button title="I have it already" kind="quiet" onPress={() => phone.setGotShortcut(true)} />
      </>
    );
  }
  return (
    <>
      <Card style={{ gap: 12 }}>
        {SHORTCUT ? <Label>Step 2 of 2</Label> : null}
        <T kind="heading" header>
          Bring them in
        </T>
        <T kind="small" soft>
          {messages ? 'Shortcuts opens, finds my messages of the last month and hands them over. That can take a minute, and then it comes back here.' : 'Shortcuts opens, finds my notes and hands them over as text, without pictures. Then it comes back here.'}
        </T>
        <T kind="small">My phone asks a few times. I tap Allow, or Always Allow when it&apos;s there:</T>
        <AllowPicture kind={kind} />
        {messages ? null : <T kind="small">Selfkeeper can&apos;t tell which notes hold passwords. If some do, I don&apos;t bring my notes.</T>}
        <Button title={messages ? 'Bring my messages' : 'Bring my notes'} onPress={bring} />
        <T kind="tiny" soft>
          {`My ${kind} stay on this phone.`}
        </T>
      </Card>
      {SHORTCUT ? (
        <Fold icon="search" tint="trip" title="I don’t have the shortcut yet" detail="Two ways to add it">
          <Card style={{ gap: 12 }}>
            <Again title="Open Shortcuts again" />
          </Card>
        </Fold>
      ) : null}
    </>
  );
}

export function BringPage() {
  const { what } = useLocalSearchParams<{ what?: string }>();
  const { phone, source, today, files, changePrefs } = useLife();
  const c = useColors();
  const kind: Kind = what === 'notes' ? 'notes' : 'messages';
  const messages = kind === 'messages';
  const { shown } = phone;
  useEffect(shown, [shown]);
  const other: Kind = messages ? 'notes' : 'messages';
  const title = <Stack.Screen options={{ title: messages ? 'Messages' : 'Notes' }} />;
  const closed = source === 'sample' ? `In the made-up life there are no ${kind} to bring. In my own life I do it here.`
    : !phone.canShortcut ? 'This phone has no Shortcuts app.'
    : messages && version < FINDS_MESSAGES ? `Shortcuts can find messages from iOS 26 on, and this iPhone has ${String(Platform.Version)}.` : null;
  if (closed) {
    return (
      <Screen padTop={false}>
        {title}
        <Card>
          <T kind="small">{closed}</T>
        </Card>
      </Screen>
    );
  }
  const road = phone.roads[kind];
  const days = messages ? phone.shortcuts.messages.map(([at]) => localDay(at)) : phone.shortcuts.notes.map(([day]) => day);
  const n = days.length;
  const bring = (back?: number) => void phone.bring(kind, back);
  const drop = () =>
    Alert.alert('Take them out?', `The ${kind} that came from this phone leave Selfkeeper, and no new ones come in. In ${messages ? 'Messages' : 'Notes'} they stay.`, [
      { text: 'Keep them', style: 'cancel' },
      { text: 'Take them out', style: 'destructive', onPress: () => (phone.dropShortcuts(kind), changePrefs({ ownWords: null })) }, // nor are their sentences on Me and in Something good
    ]);
  const last = road.at ? localDay(road.at) : null;
  const missing = messages && unfinished(road);
  const who = messages && n && !(missing && road.going) ? withWhom(phone.shortcuts.messages, files.me) : null;
  const begun = road.from ? localDay(road.from) : days[0];
  // as long as what is in doesn't go back that far, give or take two weeks
  const further = ([['3 months', 91], ['a year', 366], ['all of them', ALL]] as const).filter(([, back]) => (n || road.at) && begun > addDays(today, 14 - back));
  const goBack = (
    <Choices>
      {further.map(([title, back]) => (
        <Choice key={back} title={title} label={`Go back ${title}`} onPress={() => bring(back)} />
      ))}
    </Choices>
  );
  return (
    <Screen padTop={false}>
      {title}
      <T kind="title" header>
        {messages ? 'My messages' : 'My notes'}
      </T>
      {/* while the pieces come in, the card below says how far they are; the count is made again after the last one */}
      {n && !(missing && road.going) ? (
        <Card>
          <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile name={messages ? 'message' : 'note'} tint={messages ? 'people' : 'note'} />
            <View style={{ flex: 1, gap: 1 }}>
              <T>{`${count(n, messages ? 'message' : 'note')}, from ${when(days[0])}`}</T>
              {last && !missing ? (
                <T kind="tiny" soft>
                  {road.auto ? 'New ones come in by themselves when I open Selfkeeper' : last === today ? 'In up to today' : `In up to ${when(last)}`}
                </T>
              ) : null}
            </View>
            {last === today && !road.end && !missing ? <Icon name="check" size={16} color={hue.book} /> : null}
          </View>
          {who ? <T kind="small">{`${who}.`}</T> : null}
          {road.missed.length ? (
            <T kind="small">{`On ${when(road.missed[0])}${road.missed.length > 1 ? ` and ${count(road.missed.length - 1, 'more day')}` : ''} there were more messages than my phone finds at once, so not all of them are in.`}</T>
          ) : null}
        </Card>
      ) : null}

      {missing && !road.end ? (
        <>
          <Pieces road={road} going={() => bring()} />
          {road.started ? <WhatDidISee kind={kind} /> : null}
        </>
      ) : road.started ? (
        <>
          <Card tint="accent" style={{ gap: 12 }}>
            <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
              <T kind="heading" header>
                Waiting for the Shortcuts app
              </T>
              <T kind="small">{`What it brings shows up here by itself.${messages ? ' My phone finds about 500 messages at a time: with more, it goes there and back until all are in.' : ''}`}</T>
            </View>
            <Button title="Start it again" kind="outline" onPress={() => bring()} />
          </Card>
          <WhatDidISee kind={kind} />
        </>
      ) : road.end ? (
        <Trouble kind={kind} again={() => bring()} />
      ) : road.at && !n ? (
        <Card tint="note" style={{ gap: 12 }}>
          <T kind="small">{messages ? `The shortcut ran, and found no messages on this phone since ${when(begun)}.` : 'The shortcut ran, and found no notes on this phone.'}</T>
          {messages && further.length ? (
            <>
              <T>Look further back</T>
              {goBack}
            </>
          ) : null}
          <Button title="Try again" kind={messages && further.length ? 'outline' : 'primary'} onPress={() => bring(messages ? lookedBack(road) : ALL)} />
        </Card>
      ) : !n ? (
        <>
          <T soft>{messages ? 'Once they are in, I can ask who wrote what, and when' : 'What I wrote down, on the day I began it'}</T>
          <First kind={kind} bring={() => bring()} />
        </>
      ) : null}

      {n && !road.started && !road.end && !missing ? (
        <>
          {messages ? <Lately /> : null}
          <Button title={`Bring new ${kind}`} kind="outline" icon="refresh" onPress={() => bring()} />
          {version >= RUNS_ITSELF ? <ByThemselves kind={kind} on={road.auto} once={!road.auto && road.asked > 0} /> : null}
          {messages ? (
            <Card style={{ gap: 10 }}>
              <T>{further.length ? 'Go further back' : 'My phone found no older ones'}</T>
              {further.length ? goBack : null}
              {further.length ? (
                <T kind="small" soft>
                  My phone finds about 500 at a time, so this goes to Shortcuts and back until all are in. I can stop it and go on another day.
                </T>
              ) : null}
              <T kind="tiny" soft>
                {`${further.length ? 'They can also' : 'They can'} come from a backup of this iPhone, read by Selfkeeper on a computer. Such a backup leaves out messages that are kept in iCloud.`}
              </T>
            </Card>
          ) : null}
          {phone.roads[other].at || phone.shortcuts[other].length ? null : (
            <Group>
              <Row
                icon={messages ? 'note' : 'message'}
                tint={messages ? 'note' : 'people'}
                title={messages ? 'My notes too' : 'My messages too'}
                detail="The same shortcut brings them"
                onPress={() => goTo({ pathname: '/shortcuts', params: { what: other } })}
                arrow={false}
                right={<T kind="small" style={{ color: c.accent, fontWeight: '600' }}>Bring in</T>}
                last
              />
            </Group>
          )}
        </>
      ) : null}
      {n ? <Button title="Take them out" kind="plain" onPress={drop} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  number: { minWidth: 22, minHeight: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  picture: { borderRadius: 14, padding: 14, gap: 8 },
  ring: { borderWidth: 2, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  track: { width: 44, height: 26, borderRadius: 13, padding: 2, alignItems: 'flex-end' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
});
