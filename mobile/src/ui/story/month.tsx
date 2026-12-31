// A month, in labeled parts: my own words first, then trips (each opening its own page), where I was, the people I
// talked to, what I listened to, watched and read, how my days went, and what I wrote and looked up. Long and personal
// lists stay folded. Parts with nothing in them aren't shown. A person I talked to opens their page, most first and
// with no counts (the order says who was most); past five, "Show 3 more" opens the rest in place. A note, a diary line
// or a post with its day opens that day.

import { useMemo, useState, type ReactNode } from 'react';
import { Pressable } from 'react-native';

import { count, when, whole } from '../../core/dates.ts';
import { eventsIn } from '../../core/events.ts';
import { sleepLine, stepsLine, type MonthView } from '../../core/life.ts';
import { covered, noSearch } from '../../core/secret.ts';
import { moodSaid } from '../../core/story.ts';
import { goTo } from '../go';
import { useLife } from '../LifeContext';
import { Avatar, Icon, T } from '../kit';
import { useColors } from '../theme';
import { DayFolded, NoteOfMonth } from '../day/parts';
import { Fact, Folded } from '../parts';
import { dayClock } from '../usePhone';
import { More } from './more';
import { OwnRow } from './own';
import { Section, TripRows } from './rows';

const short = (text: string, length: number) => (text.length > length ? `${text.slice(0, length)}…` : text);
/** Words of mine in a list, or a glimpse of them. */
const cut = (text: string, length: number) => short(covered(text), length);

/** My notes, my lines about its days and my diary: the words I wrote myself, at the top, with the add button where a note goes. Nothing at all
 * when the month has none of them: the screen shows a small link to add one instead. */
export function MyWords({ month, add }: { month: MonthView; add: ReactNode }) {
  const lines = (month.own ?? []).filter((own) => own.kind === 'line');
  if (!month.notes.length && !month.diary.length && !lines.length) return null;
  return (
    <Section label="My notes" tint="note">
      <More items={month.notes}>{(note) => <NoteOfMonth key={note.id} note={note} />}</More>
      <More items={lines}>{(own) => <OwnRow key={own.key} own={own} />}</More>
      {month.diary.length ? (
        <DayFolded
          icon="diary"
          tint="note"
          noun={['diary day', 'diary days']}
          glimpse={cut(month.diary[0][1], 70)}
          items={month.diary.map(([day, text], i) => ({ key: `${day}${i}`, day, when: when(day), text: cut(text, 600) }))}
        />
      ) : null}
      {add}
    </Section>
  );
}

const TALK = 5; // people shown before "Show more"

/** The people I talked to most this month, each opening their page; the rest open in place. */
function Talked({ talk }: { talk: [string, number][] }) {
  const c = useColors();
  const [all, setAll] = useState(false);
  const shown = all ? talk : talk.slice(0, TALK);
  return (
    <>
      {shown.map(([name]) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityHint="Opens a page about them"
          onPress={() => goTo({ pathname: '/person/[name]', params: { name } })}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, opacity: pressed ? 0.6 : 1 })}
        >
          <Avatar name={name} size={34} />
          <T kind="small" style={{ flex: 1 }}>
            {name}
          </T>
          <Icon name="chevron" size={14} color={c.faint} />
        </Pressable>
      ))}
      {talk.length > TALK ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: all }}
          onPress={() => setAll(!all)}
          style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}
        >
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {all ? 'Show fewer' : `Show ${talk.length - TALK} more`}
          </T>
        </Pressable>
      ) : null}
    </>
  );
}

/** `opened`: the time I handle with care that this month's page asked me about before it showed, if it did. */
export function MonthParts({ month, opened }: { month: MonthView; opened?: string }) {
  const { files, life } = useLife();
  const time = month.hours.filter(([, h]) => h >= 0.5).slice(0, 4);
  const captions = month.stories.filter(([, caption]) => caption);
  const where = month.places.length || month.visited.length;
  const told = (month.own ?? []).filter((own) => own.kind !== 'line'); // what I said I watched or read then
  const culture = month.music.length || month.watched.length || month.books.length || told.length;
  const days = month.moods.length || month.sleep.size || month.steps.size || time.length || month.periods.length;
  const wrote = month.posts.length || month.stories.length || month.comments.length || month.kept.length;
  const workouts = month.did.filter(([, kind]) => kind === 'workout');
  const calls = month.did.filter(([, kind]) => kind === 'call');
  const ticked = month.did.filter(([, kind]) => kind === 'reminder');
  const others = [...new Set((month.other ?? []).map(([, from]) => from))]; // services no reader knows, each a list of its own
  const events = life ? eventsIn(life.months, month.month) : [];
  const searches = useMemo(() => month.searches.filter(([query]) => !noSearch(query)), [month]); // a key or a number I pasted is no search
  const lookedUp = events.length || searches.length || month.asked.length;
  return (
    <>
      <TripRows trips={month.trips} label={month.trips.length === 1 ? 'Trip' : 'Trips'} opened={opened} />

      {where ? (
        <Section label="Where I was">
          {month.places.length ? (
            <Fact label="where" icon="place" tint="place">
              {month.places
                .slice(0, 5)
                .map(([name]) => name)
                .join(', ')}
            </Fact>
          ) : null}
          {month.visited.length ? (
            <Fact label="visited" icon="visited" tint="place">
              {month.visited
                .slice(0, 6)
                .map(([name]) => name)
                .join(', ')}
            </Fact>
          ) : null}
        </Section>
      ) : null}

      {month.work.length ? (
        <Section label="Work">
          {month.work.map(([day, what]) => (
            <Fact key={day + what} label="work" icon="work" tint="work">
              {what}
              {files.read.has('LinkedIn positions') ? (
                <T kind="small" soft>
                  {' (LinkedIn)'}
                </T>
              ) : null}
            </Fact>
          ))}
        </Section>
      ) : null}

      {month.talk.length ? (
        <Section label="Who I talked to" detail="most first">
          <Talked talk={month.talk} />
        </Section>
      ) : null}

      {culture ? (
        <Section label="What I listened to, watched and read">
          {month.music.length ? (
            <Fact label="listened to" icon="music" tint="music">
              {month.music
                .slice(0, 5)
                .map(([name]) => name)
                .join(', ')}
            </Fact>
          ) : null}
          {month.watched.length ? (
            <Fact label="watched" icon="watch" tint="watch">
              {month.watched
                .slice(0, 5)
                .map(([name]) => name)
                .join(', ')}
            </Fact>
          ) : null}
          {month.books.map(([day, title, author]) => (
            <Fact key={day + title} label="read" icon="book" tint="book">
              {title}
              {author ? <T kind="small" soft>{` by ${author}`}</T> : null}
            </Fact>
          ))}
          <More items={told}>{(own) => <OwnRow key={own.key} own={own} />}</More>
        </Section>
      ) : null}

      {days ? (
        <Section label="My days">
          {month.moods.length ? (
            <Fact label="mood" icon="mood" tint="mood">
              {moodSaid(month.moods)}
            </Fact>
          ) : null}
          {month.sleep.size ? (
            <Fact label="sleep" icon="moon" tint="time">
              {`Slept ${sleepLine(month.sleep)}`}
            </Fact>
          ) : null}
          {month.steps.size ? (
            <Fact label="steps" icon="visited" tint="photo">
              {stepsLine(month.steps)}
            </Fact>
          ) : null}
          {time.length ? (
            <Fact label="time" icon="time" tint="time">
              {time.map(([activity, hours], i) => (
                <T kind="small" key={activity}>
                  {i ? ', ' : ''}
                  {activity}
                  <T kind="small" soft>{` (${whole(hours)} h)`}</T>
                </T>
              ))}
            </Fact>
          ) : null}
          {month.periods.length ? (
            <Fact label="period" icon="cycle" tint="mood">
              {`Period: ${month.periods.map(when).join(', ')}`}
            </Fact>
          ) : null}
        </Section>
      ) : null}

      {wrote ? (
        <Section label="What I posted and wrote">
          {month.posts.length ? (
            <DayFolded
              icon="post"
              tint="post"
              noun={['post', 'posts']}
              glimpse={cut(month.posts[0][2], 70)}
              items={month.posts.map(([day, place, text], i) => ({ key: `${day}${i}`, day, when: `${when(day)} · ${place}`, text: cut(text, 600) }))}
            />
          ) : null}
          {captions.length ? (
            <DayFolded
              icon="camera"
              tint="post"
              noun={['story', 'stories']}
              glimpse={cut(captions[0][1], 70)}
              items={captions.map(([day, text], i) => ({ key: `${day}${i}`, day, when: when(day), text: cut(text, 300) }))}
            />
          ) : month.stories.length ? (
            <Fact label="stories" icon="camera" tint="post">
              {count(month.stories.length, 'story', 'stories')}
            </Fact>
          ) : null}
          {month.comments.length ? (
            <DayFolded
              icon="post"
              tint="post"
              noun={['comment', 'comments']}
              glimpse={cut(month.comments[0][2], 70)}
              items={month.comments.map(([day, place, text], i) => ({ key: `${day}${i}`, day, when: `${when(day)} · ${place}`, text: cut(text, 400) }))}
            />
          ) : null}
          {month.kept.length ? (
            <DayFolded
              icon="note"
              tint="note"
              noun={['kept note', 'kept notes']}
              glimpse={cut(month.kept[0][1], 70)}
              items={month.kept.map(([day, text], i) => ({ key: `${day}${i}`, day, when: when(day), text: cut(text, 300) }))}
            />
          ) : null}
        </Section>
      ) : null}

      {others.length ? (
        <Section label="From other apps">
          {others.map((from) => {
            const lines = (month.other ?? []).filter((line) => line[1] === from);
            return (
              <DayFolded
                key={from}
                icon="archive"
                tint="plain"
                noun={[`line from ${from}`, `lines from ${from}`]}
                glimpse={cut(lines[0][2], 70)}
                items={lines.map(([day, , text], i) => ({ key: `${day}${i}`, day, when: when(day), text: cut(text, 400) }))}
              />
            );
          })}
        </Section>
      ) : null}

      {month.did.length ? (
        <Section label="What I did">
          {workouts.length ? (
            <Folded
              icon="heart"
              tint="people"
              noun={['workout', 'workouts']}
              glimpse={short(workouts[0][2], 70)}
              items={workouts.map(([day, , text], i) => ({ key: `${day}${i}`, day, when: when(day), text }))}
            />
          ) : null}
          {calls.length ? (
            <Folded
              icon="phone"
              tint="time"
              noun={['call', 'calls']}
              glimpse={short(calls[0][2], 70)}
              items={calls.map(([day, , text], i) => ({ key: `${day}${i}`, day, when: when(day), text }))}
            />
          ) : null}
          {ticked.length ? (
            <Folded
              icon="check"
              tint="book"
              noun={['reminder ticked off', 'reminders ticked off']}
              glimpse={short(ticked[0][2], 70)}
              items={ticked.map(([day, , text], i) => ({ key: `${day}${i}`, day, when: when(day), text: short(text, 200) }))}
            />
          ) : null}
        </Section>
      ) : null}

      {lookedUp ? (
        <Section label="My calendar and searches">
          {events.length ? (
            <Folded
              icon="calendar"
              tint="calendar"
              noun={['event', 'events']}
              glimpse={short(events[0].text, 70)}
              items={events.map(({ day, days, time, text }, i) => ({ key: `${day}${i}`, when: `${when(day)}${time ? ` · ${dayClock(time)}` : ''}${days > 1 ? ` · ${days} days this month` : ''}`, text: short(text, 200) }))}
            />
          ) : null}
          {searches.length ? (
            <Folded
              icon="search"
              tint="search"
              noun={['search', 'searches']}
              glimpse={short(searches[0][0], 70)}
              items={searches.slice(0, 40).map(([query, n]) => ({ key: query, text: n > 1 ? `${query} (${n})` : query }))}
            />
          ) : null}
          {month.asked.length ? (
            <Folded
              icon="ai"
              tint="time"
              noun={['AI chat', 'AI chats']}
              glimpse={short(month.asked[0][1], 70)}
              items={month.asked.map(([day, title], i) => ({ key: `${day}${i}`, when: when(day), text: title }))}
            />
          ) : null}
        </Section>
      ) : null}
    </>
  );
}
