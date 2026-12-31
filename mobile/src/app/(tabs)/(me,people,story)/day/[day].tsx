// One day, today too: the date and how long ago, the line I wrote about it on Today, where I was (and the trip it was part of), that day's photos, what I wrote, what
// was in my calendar, a first message or a book, and my replies in chats that day. Each part only when it has
// something. Then the day before and the day after that have something, and the whole month. Each part's name is a
// heading for a screen reader; a reply opens that person's page. A day in a year or month I handle with care asks
// first, as the year, month and trip pages do, wherever it was opened from; the day before or after asks too when it
// steps into such a time, and not again while I walk inside one I chose to open. A birthday of someone who isn't in my
// chats has no page of theirs: here I can say that they have died, or take it back.

import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { dayOff, setDayOff } from '../../../../core/comesup.ts';
import { count, joined, monthTitle, SHORT, when } from '../../../../core/dates.ts';
import { careToAsk, carriedOpen, dayHeading, dayNumbers, wroteFirstTo, daysWithSomething, dayView, neighbors, realDay, talkDays } from '../../../../core/day.ts';
import { mineKey, said } from '../../../../core/mine.ts';
import { calledIn, strangersBorn } from '../../../../core/today.ts';
import { DoneLine } from '../../../../ui/ahead/parts';
import { DayPhotos, DaySection, DaySteps, FileFact, MyLine, ReplyLine, WroteLine } from '../../../../ui/day/parts';
import { goTo } from '../../../../ui/go';
import { Icon, Screen, T, type IconName } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Fact } from '../../../../ui/parts';
import { useStory } from '../../../../ui/story/book';
import { CareGate } from '../../../../ui/story/care';
import { More } from '../../../../ui/story/more';
import { space, useColors, type Hue } from '../../../../ui/theme';
import { Link } from '../../../../ui/today/Memory';
import { NameMarks } from '../../../../ui/today/NameMarks';
import { SectionLabel } from '../../../../ui/today/SectionLabel';
import { dayClock } from '../../../../ui/usePhone';

/** How a line of "What I did" looks, by its kind. */
const DID: Record<string, { label: string; icon: IconName; tint: Hue }> = {
  workout: { label: 'workout', icon: 'heart', tint: 'people' },
  call: { label: 'call', icon: 'phone', tint: 'time' },
  reminder: { label: 'done', icon: 'check', tint: 'book' },
};

export default function DayScreen() {
  // `opened`: the time in care I already chose to open, carried by a step to the day before or after inside it
  const { day: given, opened: carried } = useLocalSearchParams<{ day: string; opened?: string }>();
  const { life, files, photos, today, mine, setMine } = useLife();
  const c = useColors();
  const day = realDay(given);
  const placeOf = useCallback((id: string) => photos.get(id)?.place, [photos]);
  const view = useMemo(() => (life && day ? dayView(life, files, day, today, placeOf) : null), [life, files, day, today, placeOf]);
  const days = useMemo(() => (life ? daysWithSomething(life, files, today, mine) : []), [life, files, today, mine]);
  const strangers = useMemo(() => (life && day && view ? strangersBorn(life, mine, day, view.calendar, view.wrote) : []), [life, day, view, mine]);
  const numbers = useMemo(() => (day ? dayNumbers(files, day) : []), [files, day]);
  const talked = useMemo(() => (day ? wroteFirstTo(files, day) : []), [files, day]);
  const story = useStory();
  const [openedHere, setOpenedHere] = useState<string[]>([]);
  const opened = carried ? [...openedHere, carried] : openedHere;
  if (!life || !day || !view) {
    return (
      <Screen padTop={false}>
        <T soft>Nothing here yet.</T>
      </Screen>
    );
  }
  const { before, after } = neighbors(days, day);
  const month = day.slice(0, 7);
  const hasMonth = life.months.has(month) || !!story?.life.months.has(month); // my line alone makes its month in My story
  // the day before or after on its button: "Dec 10" in the same year, "Dec 10, 2022" in another
  const near = (other: string) => (other.startsWith(day.slice(0, 4)) ? `${SHORT[Number(other.slice(5, 7)) - 1]} ${Number(other.slice(8, 10))}` : when(other));
  const heading = dayHeading(day, today);
  const trip = view.trip;
  const line = said(mine, mineKey.day(day));
  const ask = careToAsk(mine, day, opened, view.replies.flatMap((reply) => reply.days));
  const step = (to: string) => router.replace({ pathname: '/day/[day]', params: { day: to, opened: carriedOpen(mine, day, to, opened, { from: talkDays(files, day), to: talkDays(files, to) }) } });

  if (ask) {
    return (
      <Screen padTop={false}>
        <CareGate title={heading.title} time={ask} beside={!day.startsWith(ask)} onOpen={() => setOpenedHere([...openedHere, ask])} />
      </Screen>
    );
  }

  return (
    <Screen padTop={false}>
      <View style={{ gap: 2 }} accessible accessibilityRole="header" accessibilityLabel={heading.spoken}>
        <T kind="title">{heading.title}</T>
        <T soft>{heading.under}</T>
      </View>

      {view.empty && !line && !numbers.length && !talked.length ? <T soft>{day === today ? 'Nothing in my records for today yet.' : 'Nothing in my records for this day.'}</T> : null}

      <MyLine key={day} day={day} today={today} />

      {view.places.length || trip ? (
        <DaySection label="Where I was">
          {view.places.length ? (
            <Fact label="where" icon="place" tint="place">
              {view.places.map(([name]) => name).join(', ')}
            </Fact>
          ) : null}
          {trip ? (
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Opens the trip"
              onPress={() => goTo(`/trip/${trip.start}`)}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ width: 20, alignItems: 'center' }}>
                <Icon name="trip" size={15} color={c.accent} />
              </View>
              <T kind="small" style={{ flex: 1 }}>
                {view.tripLine}
              </T>
              <Icon name="chevron" size={14} color={c.faint} />
            </Pressable>
          ) : null}
        </DaySection>
      ) : null}

      {view.photoIds.length ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <View style={{ paddingHorizontal: 4 }}>
            <SectionLabel>{view.photoIds.length === 1 ? 'My photo that day' : `My ${count(view.photoIds.length, 'photo')} that day`}</SectionLabel>
          </View>
          <DayPhotos ids={view.photoIds} />
        </View>
      ) : null}

      {view.wrote.length ? (
        <DaySection label="What I wrote" tint="note">
          <More items={view.wrote}>{(line) => <WroteLine key={line.key} from={line.from} title={line.title} text={line.text} note={line.note} line={line.kind ? { kind: line.kind, day, words: line.words ?? line.text } : null} />}</More>
        </DaySection>
      ) : null}

      {view.calendar.length ? (
        <DaySection label="In my calendar">
          {view.events.map(({ text, time, on }, i) => (
            <FileFact key={`${i}${text}`} label="calendar" icon="calendar" tint="calendar" line={{ kind: 'calendar', day: on, words: text }}>
              {time ? `${dayClock(time)} · ${text}` : text}
            </FileFact>
          ))}
        </DaySection>
      ) : null}

      {view.did.length ? (
        <DaySection label="What I did">
          {view.did.map((one) => (
            <FileFact key={one.key} label={DID[one.kind].label} icon={DID[one.kind].icon} tint={DID[one.kind].tint} line={{ kind: one.kind, day, words: one.kind === 'reminder' ? `Done: ${one.text}` : one.text }}>
              {one.text}
            </FileFact>
          ))}
        </DaySection>
      ) : null}

      {strangers.map((who) => (
        <DaySection key={who} label={`About ${calledIn(who)}`}>
          <NameMarks who={who} />
        </DaySection>
      ))}

      {view.also.length ? (
        <DaySection label={line || view.places.length || trip || view.photoIds.length || view.wrote.length || view.calendar.length || view.did.length || strangers.length ? 'Also that day' : 'That day'}>
          {view.also.map((item) =>
            item.person ? (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityHint={`Opens my page about ${item.person}`}
                onPress={() => goTo({ pathname: '/person/[name]', params: { name: item.person as string } })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
              >
                <View style={{ width: 20, alignItems: 'center' }}>
                  <Icon name="message" size={15} color={c.accent} />
                </View>
                <T kind="small" style={{ flex: 1 }}>
                  {item.text}
                </T>
                <Icon name="chevron" size={14} color={c.faint} />
              </Pressable>
            ) : (
              <FileFact key={item.key} label="book" icon="book" tint="book" line={{ kind: 'book read', day, words: item.text.replace(/^Finished /, '') }}>
                {item.text}
              </FileFact>
            ),
          )}
        </DaySection>
      ) : null}

      {talked.length ? (
        <DaySection label="In chats">
          <Fact label="chats" icon="message" tint="people">
            {`Messages with ${joined(talked.map((name) => name.replace(/ \(group\)$/, '')))}`}
          </Fact>
        </DaySection>
      ) : null}

      {numbers.length ? (
        <DaySection label="My day in numbers">
          {numbers.map(({ key, text }) => (
            <Fact key={key} label={key} icon={key === 'steps' ? 'visited' : key === 'sleep' ? 'moon' : 'mood'} tint={key === 'mood' ? 'mood' : 'time'}>
              {text}
            </Fact>
          ))}
        </DaySection>
      ) : null}

      {view.replies.length ? (
        <DaySection label="My replies in chats">
          <More items={view.replies}>
            {({ key, ...reply }) => <ReplyLine key={key} {...reply} />}
          </More>
        </DaySection>
      ) : null}

      {day === today || view.empty ? <Link title="Write a note" hint="Opens a note with this date" onPress={() => goTo({ pathname: '/note', params: { date: day } })} /> : null}

      {day < today && !view.empty ? (
        dayOff(mine, day) ? (
          <DoneLine title="This day doesn’t come up by itself" detail="It stays in My story and in Ask" onUndo={() => setMine(...setDayOff(day, false))} />
        ) : (
          <Link title="Don’t bring this day up" hint="It won’t be a memory on Me and Today. It stays in My story and in Ask" onPress={() => setMine(...setDayOff(day, true))} />
        )
      ) : null}

      <DaySteps
        before={before ? { title: near(before), go: () => step(before) } : undefined}
        after={after ? { title: near(after), go: () => step(after) } : undefined}
        up={hasMonth ? { title: `All of ${monthTitle(month)}`, go: () => router.navigate(`/month/${month}`) } : undefined}
      />
      <View style={{ height: space.gap }} />
    </Screen>
  );
}
