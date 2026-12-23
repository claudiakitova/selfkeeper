// What comes in by itself from this phone: the rows on the Add page (Photos, Health, Calendar, Reminders, Contacts,
// Messages and notes), and the page behind each but the first. Off, the page says what would come in and has one button;
// on, how much came in, what of it to show, and turning it off, with a choice whether what came in stays. Messages and
// notes come through the Shortcuts app, so their page has the shortcuts instead of a switch.

import { useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, View } from 'react-native';

import { count, localDay, when } from '../../core/dates.ts';
import { useLife } from '../LifeContext';
import { goTo } from '../go';
import { Button, Card, Group, Icon, IconTile, Row, Screen, T, type IconName } from '../kit';
import { Choice, Choices, Section } from '../me/parts';
import { hue, useColors, type Hue } from '../theme';
import { WHAT, type What } from '../usePhone';

/** "Comes in by itself": Photos (once they are in use), and the rest as far as this phone has it. */
export function ComesByItself({ photos }: { photos: boolean }) {
  const { phone, source, access, canReadPhotos } = useLife();
  const c = useColors();
  const check = <Icon name="check" size={16} color={hue.book} />;
  const some = access === 'limited';
  const all = access === 'all' || (!some && !canReadPhotos);
  if (source === 'sample') return null;
  const rows = WHAT.filter((what) => phone.can[what]);
  // until there are shortcuts to add, the row shows only when something already came through one, read or not
  const cameIn = shortcutsLine(phone.shortcuts);
  const shortcuts = phone.canShortcut && (SHORTCUTS_OUT || phone.shortcutUnread || cameIn !== null);
  if (!rows.length && !photos) return null;
  return (
    <>
      <Section>Comes in by itself</Section>
      <Group>
        {photos ? (
          <Row
            icon="photo"
            tint="photo"
            title="Photos"
            detail={some ? 'Only the photos I picked' : all ? 'New ones come in by themselves' : 'New ones need my permission, in Settings'}
            right={all ? check : null}
            last={!rows.length}
          />
        ) : null}
        {rows.map((what, i) => {
          const { icon, tint, title, detail } = ROWS[what];
          const on = phone.on[what];
          return (
            <Row
              key={what}
              icon={icon}
              tint={tint}
              title={title}
              detail={on ? (what === 'health' && phone.askAgain ? 'Workouts can come in too' : 'What is new comes in by itself') : detail}
              last={i === rows.length - 1 && !shortcuts}
              onPress={() => goTo(`/${what}`)}
              arrow={on}
              right={
                on ? (
                  check
                ) : (
                  <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                    Turn on
                  </T>
                )
              }
            />
          );
        })}
        {shortcuts ? (
          <Row
            icon="message"
            tint="note"
            title="Messages and notes"
            detail={phone.shortcutUnread ? 'What came last couldn’t be read' : (cameIn ?? 'With the Shortcuts app')}
            onPress={() => goTo('/shortcuts')}
            arrow
            right={cameIn && !phone.shortcutUnread ? check : null}
            last
          />
        ) : null}
      </Group>
    </>
  );
}
const ROWS: Record<What, { icon: IconName; tint: Hue; title: string; detail: string }> = {
  health: { icon: 'heart', tint: 'people', title: 'Health', detail: 'Sleep, steps, workouts, mood and cycle' },
  calendar: { icon: 'calendar', tint: 'place', title: 'Calendar', detail: 'What I did and what is coming' },
  reminders: { icon: 'check', tint: 'book', title: 'Reminders', detail: 'What I got done and what is due' },
  contacts: { icon: 'person', tint: 'trip', title: 'Contacts', detail: 'Birthdays and phone numbers' },
};

type Line = { icon: IconName; tint: Hue; title: string; detail?: string | null };

/** "1,204 nights, from Sep 3, 2016", or that nothing of it is there. */
const cameLine = (days: string[], word: string) => (days.length ? `${count(days.length, word)}, from ${when(days[0])}` : 'Nothing yet');

export function HealthPage() {
  const { phone } = useLife();
  const on = phone.on.health;
  const { sleep, steps, moods, periods, workouts } = phone.health;
  const first = (days: [string, ...unknown[]][]) => days.map(([day]) => day);
  const nothing = on && phone.busy !== 'health' && !sleep.length && !steps.length && !moods.length && !periods.length && !workouts.length;
  return (
    <FromPhone
      what="health"
      title="My sleep, steps and workouts, without files"
      lines={[
        { icon: 'moon', tint: 'time', title: 'Sleep, night by night', detail: on ? cameLine(first(sleep), 'night') : null },
        { icon: 'visited', tint: 'book', title: 'Steps, day by day', detail: on ? cameLine(first(steps), 'day') : null },
        { icon: 'heart', tint: 'people', title: 'Workouts, with how far and how long', detail: on ? (phone.askAgain ? 'Not yet' : cameLine(first(workouts), 'workout')) : null },
        { icon: 'mood', tint: 'mood', title: 'Mood, if I log it in Health', detail: on ? cameLine(first(moods), 'day') : null },
        { icon: 'cycle', tint: 'people', title: 'My cycle, if it is there', detail: on ? cameLine(periods, 'period') : null },
      ]}
      about="All the years that are in Health come in, and new days add themselves when I open Selfkeeper."
      asks="The phone asks next, and I choose what to allow. Selfkeeper only reads. It changes nothing in Health, and nothing leaves this phone."
    >
      {phone.askAgain ? (
        <Card tint="accent">
          <T kind="small">Workouts are new here. The phone asks me about them once more, then all of them come in. Where I ran isn&apos;t read, only how far.</T>
          <Button title={phone.busy === 'health' ? 'Reading Health…' : 'Add my workouts'} onPress={() => void phone.turnOn('health')} disabled={phone.busy === 'health'} />
        </Card>
      ) : null}
      {nothing ? (
        <Card tint="note">
          <T kind="small">Nothing came from Health. If I didn&apos;t allow it, I can change that in the phone&apos;s Settings, under Health.</T>
        </Card>
      ) : null}
      {sleep.length ? (
        <Card>
          <T>Last night on Today</T>
          <Choices pick>
            <Choice title="Show it" label="Last night on Today: show it" on={phone.night} onPress={() => phone.showNight(true)} />
            <Choice title="Leave it out" label="Last night on Today: leave it out" on={!phone.night} onPress={() => phone.showNight(false)} />
          </Choices>
        </Card>
      ) : null}
      <T kind="small" soft>
        What comes from Health stays out of the phone&apos;s iCloud backup.
      </T>
    </FromPhone>
  );
}

export function CalendarPage() {
  const { phone } = useLife();
  const on = phone.on.calendar;
  return (
    <FromPhone
      what="calendar"
      title="My calendar, without files"
      lines={[
        { icon: 'calendar', tint: 'place', title: 'What I did, on its day', detail: on ? cameLine(phone.events.map(([day]) => day), 'event') : null },
        { icon: 'time', tint: 'time', title: 'What is next, on Today', detail: on ? 'The rest of today, or the first thing tomorrow' : null },
      ]}
      about="All the years that are in my calendar on this phone come in, and new days add themselves when I open Selfkeeper. An event that repeats is there once."
      asks="The phone asks next, and calls it full access, because it has no choice for reading only. Selfkeeper only reads: it changes nothing in my calendar and sends it nowhere."
    >
      {phone.calendars.length ? (
        <>
          <Section>Which calendars</Section>
          <Card style={{ gap: 16 }}>
            {phone.calendars.map((one) => (
              <View key={one.id} style={{ gap: 8 }}>
                <T kind="small">{one.title}</T>
                <Choices pick>
                  <Choice title="In" label={`${one.title}: in`} on={one.on} onPress={() => phone.showCalendar(one.id, true)} />
                  <Choice title="Leave it out" label={`${one.title}: leave it out`} on={!one.on} onPress={() => phone.showCalendar(one.id, false)} />
                </Choices>
              </View>
            ))}
            <T kind="tiny" soft>
              Calendars I only follow, like holidays, are left out until I put them in.
            </T>
          </Card>
        </>
      ) : null}
    </FromPhone>
  );
}

export function RemindersPage() {
  const { phone } = useLife();
  const on = phone.on.reminders;
  return (
    <FromPhone
      what="reminders"
      title="What I got done, from Reminders"
      lines={[
        { icon: 'check', tint: 'book', title: 'What I ticked off, on that day', detail: on ? cameLine(phone.done.map(([day]) => day), 'reminder') : null },
        { icon: 'time', tint: 'time', title: 'What is due, on Today', detail: on ? 'Today, or the first thing tomorrow' : null },
      ]}
      about="The reminders I ticked off come in from all my lists, as far back as the phone has them, and new ones add themselves when I open Selfkeeper."
      asks="The phone asks next, and calls it full access, because it has no choice for reading only. Selfkeeper only reads: it changes nothing in Reminders and sends them nowhere."
    />
  );
}

export function ContactsPage() {
  const { phone, files } = useLife();
  const on = phone.on.contacts;
  const n = files.born.size;
  const numbers = files.phones.size;
  return (
    <FromPhone
      what="contacts"
      title="Birthdays and numbers, from my contacts"
      lines={[
        { icon: 'star', tint: 'trip', title: 'Birthdays, on their page and on Today', detail: on ? (n ? `Of ${count(n, 'person', 'people')} in my chats` : 'Nobody in my chats has one in my contacts') : null },
        { icon: 'phone', tint: 'people', title: 'Their number, to call them', detail: on ? (numbers ? `Of ${count(numbers, 'person', 'people')} in my chats` : 'Nobody in my chats has one in my contacts') : null },
      ]}
      about="Only for the people I have chats with, when the name is the same in both. A birthday I add to a contact later comes in when I open Selfkeeper."
      asks="The phone asks next, and I can choose all my contacts or only some. Selfkeeper reads names, birthdays and numbers, nothing else. It changes nothing and sends them nowhere."
    />
  );
}

/** "412 messages and 38 notes came in", or null when nothing did. */
function shortcutsLine({ messages, notes }: { messages: unknown[]; notes: unknown[] }): string | null {
  const parts = [messages.length ? count(messages.length, 'message') : '', notes.length ? count(notes.length, 'note') : ''].filter(Boolean);
  return parts.length ? `${parts.join(' and ')} came in` : null;
}

const SHORTCUTS = 'https://selfkeeper.app/shortcuts/'; // site/build.py makes this page
const SHORTCUTS_OUT: boolean = false; // true once that page has shortcuts that were tried on an iPhone
const FINDS_MESSAGES = 26; // the iPhone's Shortcuts can find messages from this version on

export function ShortcutsPage() {
  const { phone, source } = useLife();
  const { messages, notes } = phone.shortcuts;
  const version = Number.parseInt(String(Platform.Version), 10);
  const get = () => void Linking.openURL(SHORTCUTS).catch(() => undefined);
  const drop = () =>
    Alert.alert('Take them out?', 'The messages and notes that came through Shortcuts leave Selfkeeper. In Messages and Notes they stay.', [
      { text: 'Keep them', style: 'cancel' },
      { text: 'Take them out', style: 'destructive', onPress: phone.dropShortcuts },
    ]);
  if (source === 'sample' || !phone.canShortcut) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="small">{source === 'sample' ? 'In the made-up life there are no messages to bring. In my own life I do it here.' : 'This phone has no Shortcuts app.'}</T>
        </Card>
      </Screen>
    );
  }
  const came = [
    { icon: 'message' as const, tint: 'people' as const, title: 'Messages', days: messages.map(([at]) => localDay(at)), word: 'message' },
    { icon: 'note' as const, tint: 'note' as const, title: 'Notes', days: notes.map(([day]) => day), word: 'note' },
  ];
  return (
    <Screen padTop={false}>
      <T kind="title" header>
        My messages and notes, with Shortcuts
      </T>
      <Card style={{ gap: 14 }}>
        {came.map((line) => (
          <View key={line.title} accessible accessibilityLabel={`${line.title}. ${cameLine(line.days, line.word)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile name={line.icon} tint={line.tint} />
            <View style={{ flex: 1, gap: 1 }}>
              <T>{line.title}</T>
              <T kind="tiny" soft>
                {cameLine(line.days, line.word)}
              </T>
            </View>
          </View>
        ))}
        <T kind="small" soft>
          The iPhone gives messages and notes to no app by itself. Its own Shortcuts app can find them and hand them to Selfkeeper, all on this phone.
        </T>
      </Card>
      {phone.shortcutUnread ? (
        <Card tint="note" style={{ gap: 8 }}>
          <T>What came last couldn’t be read</T>
          <T kind="small">A shortcut ran, but there was no message or note in what it gave me. A note needs its date, title and text, and a message its date, chat and text.</T>
        </Card>
      ) : null}
      {version >= FINDS_MESSAGES ? (
        <Card style={{ gap: 12 }}>
          <T>Messages of the last 7 days</T>
          <T kind="small" soft>
            For the years before, a backup of this iPhone read by Selfkeeper on a computer has everything.
          </T>
          <Button title="Get the shortcut for messages" icon="download" onPress={get} />
        </Card>
      ) : (
        <Card tint="note">
          <T kind="small">Shortcuts can find messages from iOS 26 on, and this iPhone has {String(Platform.Version)}.</T>
        </Card>
      )}
      <Card style={{ gap: 12 }}>
        <T>My notes, on the day I began them</T>
        <T kind="small" soft>
          All notes come in as text, without pictures. If some hold passwords, I leave this out.
        </T>
        <Button title="Get the shortcut for notes" icon="download" onPress={get} />
      </Card>
      <Card style={{ gap: 8 }}>
        <T>Then</T>
        <T kind="small">1. A page opens in the browser, and there I add the shortcut.</T>
        <T kind="small">2. In the iPhone’s Settings, under Shortcuts and then Advanced, I turn on Allow Sharing Large Amounts of Data. Without it the phone stops when there are more than a few.</T>
        <T kind="small">3. In Shortcuts I tap the shortcut, and the phone asks if it may hand them to Selfkeeper.</T>
        <T kind="small">4. I come back here, and they are in.</T>
        <T kind="small" soft>
          I can run it again any day. What came before counts once.
        </T>
      </Card>
      {messages.length || notes.length ? <Button title="Take them out" kind="plain" onPress={drop} /> : null}
    </Screen>
  );
}

function FromPhone({ what, title, lines, about, asks, children }: { what: What; title: string; lines: Line[]; about: string; asks: string; children?: ReactNode }) {
  const { phone, source } = useLife();
  const [problem, setProblem] = useState<string | null>(null);
  const name = ROWS[what].title;
  const on = phone.on[what];
  const busy = phone.busy === what;
  const turnOn = async () => {
    setProblem(null);
    setProblem(await phone.turnOn(what));
  };
  const turnOff = () =>
    Alert.alert(`Turn off ${name}?`, 'No new days come in. What came in so far can stay in my life, or go.', [
      { text: 'Leave it on', style: 'cancel' },
      { text: 'Turn off, keep what came in', onPress: () => phone.turnOff(what, true) },
      { text: 'Turn off and take it out', style: 'destructive', onPress: () => phone.turnOff(what, false) },
    ]);
  if (source === 'sample' || !phone.can[what]) {
    return (
      <Screen padTop={false}>
        <Card>
          <T kind="small">{source === 'sample' ? `In the made-up life there is no ${name} to read. In my own life I turn it on here.` : `This phone can't bring ${name} by itself.`}</T>
        </Card>
      </Screen>
    );
  }
  return (
    <Screen padTop={false}>
      <T kind="title" header>
        {title}
      </T>
      <Card style={{ gap: 14 }}>
        {lines.map((line) => (
          <View key={line.title} accessible accessibilityLabel={[line.title, line.detail].filter(Boolean).join('. ')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <IconTile name={line.icon} tint={line.tint} />
            <View style={{ flex: 1, gap: 1 }}>
              <T>{line.title}</T>
              {line.detail ? (
                <T kind="tiny" soft>
                  {busy ? 'Reading…' : line.detail}
                </T>
              ) : null}
            </View>
          </View>
        ))}
        <T kind="small" soft>
          {about}
        </T>
      </Card>
      {problem ? (
        <Card tint="note">
          <View accessibilityLiveRegion="polite">
            <T kind="small">{problem}</T>
          </View>
          {what !== 'health' && !on ? <Button title="Open Settings" kind="plain" onPress={() => void Linking.openSettings()} /> : null}
        </Card>
      ) : null}
      {on ? (
        <>
          {children}
          <Button title={`Turn off ${name}`} kind="plain" onPress={turnOff} disabled={busy} />
        </>
      ) : (
        <>
          <Button title={busy ? `Reading ${name}…` : `Turn on ${name}`} onPress={() => void turnOn()} disabled={busy} />
          <T kind="small" soft>
            {asks}
          </T>
          <Card style={{ gap: 2 }}>
            <T>Turn it off later</T>
            <T kind="tiny" soft>
              Here, or in the phone&apos;s Settings. I choose if what came in stays.
            </T>
          </Card>
        </>
      )}
    </Screen>
  );
}
