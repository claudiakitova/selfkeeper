// What comes in by itself from this phone: the rows on the Add page (Photos, Health, Calendar), and the page behind
// each of the last two. Off, the page says what would come in and has one button; on, how much came in, what of it to
// show, and turning it off, with a choice whether what came in stays.

import { useState, type ReactNode } from 'react';
import { Alert, Linking, View } from 'react-native';

import { count, when } from '../../core/dates.ts';
import { useLife } from '../LifeContext';
import { goTo } from '../go';
import { Button, Card, Group, Icon, IconTile, Row, Screen, T, type IconName } from '../kit';
import { Choice, Choices, Section } from '../me/parts';
import { hue, useColors, type Hue } from '../theme';
import type { What } from '../usePhone';

/** "Comes in by itself": Photos (once they are in use), Health and Calendar, as far as this phone has them. */
export function ComesByItself({ photos }: { photos: boolean }) {
  const { phone, source, access, canReadPhotos } = useLife();
  const c = useColors();
  const check = <Icon name="check" size={16} color={hue.book} />;
  const some = access === 'limited';
  const all = access === 'all' || (!some && !canReadPhotos);
  if (source === 'sample') return null;
  const rows = (['health', 'calendar'] as const).filter((what) => phone.can[what]);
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
          const { icon, title, detail } = ROWS[what];
          const on = phone.on[what];
          return (
            <Row
              key={what}
              icon={icon}
              tint={what === 'health' ? 'people' : 'place'}
              title={title}
              detail={on ? 'New days come in by themselves' : detail}
              last={i === rows.length - 1}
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
      </Group>
    </>
  );
}
const ROWS: Record<What, { icon: IconName; title: string; detail: string }> = {
  health: { icon: 'heart', title: 'Health', detail: 'Sleep, steps, mood and cycle' },
  calendar: { icon: 'calendar', title: 'Calendar', detail: 'What I did and what is coming' },
};

type Line = { icon: IconName; tint: Hue; title: string; detail?: string | null };

/** "1,204 nights, from Sep 3, 2016", or that nothing of it is there. */
const cameLine = (days: string[], word: string) => (days.length ? `${count(days.length, word)}, from ${when(days[0])}` : 'Nothing yet');

export function HealthPage() {
  const { phone } = useLife();
  const on = phone.on.health;
  const { sleep, steps, moods, periods } = phone.health;
  const first = (days: [string, ...unknown[]][]) => days.map(([day]) => day);
  const nothing = on && phone.busy !== 'health' && !sleep.length && !steps.length && !moods.length && !periods.length;
  return (
    <FromPhone
      what="health"
      title="My sleep and steps, without files"
      lines={[
        { icon: 'moon', tint: 'time', title: 'Sleep, night by night', detail: on ? cameLine(first(sleep), 'night') : null },
        { icon: 'visited', tint: 'book', title: 'Steps, day by day', detail: on ? cameLine(first(steps), 'day') : null },
        { icon: 'mood', tint: 'mood', title: 'Mood, if I log it in Health', detail: on ? cameLine(first(moods), 'day') : null },
        { icon: 'cycle', tint: 'people', title: 'My cycle, if it is there', detail: on ? cameLine(periods, 'period') : null },
      ]}
      about="All the years that are in Health come in, and new days add themselves when I open Selfkeeper."
      asks="The phone asks next, and I choose what to allow. Selfkeeper only reads. It changes nothing in Health, and nothing leaves this phone."
    >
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

function FromPhone({ what, title, lines, about, asks, children }: { what: What; title: string; lines: Line[]; about: string; asks: string; children: ReactNode }) {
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
          {what === 'calendar' && !on ? <Button title="Open Settings" kind="plain" onPress={() => void Linking.openSettings()} /> : null}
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
