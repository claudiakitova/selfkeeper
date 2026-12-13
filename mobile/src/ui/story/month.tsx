// A month, in labeled parts: my own words first, then trips, where I was, the people I talked to, what I listened to,
// watched and read, how my days went, and what I wrote and looked up. Long and personal lists stay folded. Parts with
// nothing in them aren't shown. A person I talked to opens their page.

import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { count, when, whole } from '../../core/dates.ts';
import { moodLine, sleepLine, stepsLine, type MonthView } from '../../core/life.ts';
import { Avatar, Icon, T } from '../kit';
import { useColors } from '../theme';
import { Fact, Folded, NoteLine, TripLine } from '../parts';
import { Section } from './rows';

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length)}…` : text);

/** My notes and diary: the words I wrote myself, at the top. The add button sits here, where a note goes. */
export function MyWords({ month, add }: { month: MonthView; add: ReactNode }) {
  return (
    <Section label="My notes" tint="note">
      {month.notes.map((note) => (
        <NoteLine key={note.id} note={note} />
      ))}
      {month.diary.length ? (
        <Folded
          icon="diary"
          tint="note"
          noun={['diary day', 'diary days']}
          glimpse={cut(month.diary[0][1], 70)}
          items={month.diary.map(([day, text], i) => ({ key: `${day}${i}`, when: when(day), text: cut(text, 600) }))}
        />
      ) : null}
      {!month.notes.length && !month.diary.length ? (
        <T kind="small" soft>
          Nothing in my own words for this month yet.
        </T>
      ) : null}
      {add}
    </Section>
  );
}

export function MonthParts({ month }: { month: MonthView }) {
  const c = useColors();
  const time = month.hours.filter(([, h]) => h >= 0.5).slice(0, 4);
  const captions = month.stories.filter(([, caption]) => caption);
  const where = month.places.length || month.visited.length;
  const culture = month.music.length || month.watched.length || month.books.length;
  const days = month.moods.length || month.sleep.size || month.steps.size || time.length || month.periods.length;
  const wrote = month.posts.length || month.stories.length || month.comments.length || month.kept.length;
  const lookedUp = month.calendar.length || month.searches.length || month.asked.length;
  return (
    <>
      {month.trips.length ? (
        <Section label={month.trips.length === 1 ? 'Trip' : 'Trips'}>
          {month.trips.map((trip) => (
            <TripLine key={trip.start} trip={trip} />
          ))}
        </Section>
      ) : null}

      {where ? (
        <Section label="Where I was">
          {month.places.length ? (
            <Fact label="where" icon="place" tint="place">
              {month.places.slice(0, 5).map(([name, n], i) => (
                <T kind="small" key={name}>
                  {i ? ', ' : ''}
                  {name}
                  <T kind="small" soft>{` (${count(n, 'photo')})`}</T>
                </T>
              ))}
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
              <T kind="small" soft>
                {' (LinkedIn)'}
              </T>
            </Fact>
          ))}
        </Section>
      ) : null}

      {month.talk.length ? (
        <Section label="Who I talked to" detail="most messages first">
          {month.talk.slice(0, 5).map(([name, n]) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${count(n, 'message')}`}
              accessibilityHint="Opens a page about them"
              onPress={() => router.push({ pathname: '/person/[name]', params: { name } })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.6 : 1 })}
            >
              <Avatar name={name} size={34} />
              <T kind="small" style={{ flex: 1 }} lines={1}>
                {name}
              </T>
              <T kind="small" soft>
                {count(n, 'message')}
              </T>
              <Icon name="chevron" size={14} color={c.faint} />
            </Pressable>
          ))}
          {month.talk.length > 5 ? (
            <T kind="small" soft>
              And {count(month.talk.length - 5, 'more chat')}.
            </T>
          ) : null}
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
        </Section>
      ) : null}

      {days ? (
        <Section label="My days">
          {month.moods.length ? (
            <Fact label="mood" icon="mood" tint="mood">
              {`Mood ${moodLine(month.moods)}`}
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
            <Folded
              icon="post"
              tint="post"
              noun={['post', 'posts']}
              glimpse={cut(month.posts[0][2], 70)}
              items={month.posts.map(([day, place, text], i) => ({ key: `${day}${i}`, when: `${when(day)} · ${place}`, text: cut(text, 600) }))}
            />
          ) : null}
          {captions.length ? (
            <Folded
              icon="camera"
              tint="post"
              noun={['story', 'stories']}
              glimpse={cut(captions[0][1], 70)}
              items={captions.map(([day, text], i) => ({ key: `${day}${i}`, when: when(day), text: cut(text, 300) }))}
            />
          ) : month.stories.length ? (
            <Fact label="stories" icon="camera" tint="post">
              {count(month.stories.length, 'story', 'stories')}
            </Fact>
          ) : null}
          {month.comments.length ? (
            <Folded
              icon="post"
              tint="post"
              noun={['comment', 'comments']}
              glimpse={cut(month.comments[0][2], 70)}
              items={month.comments.map(([day, place, text], i) => ({ key: `${day}${i}`, when: `${when(day)} · ${place}`, text: cut(text, 400) }))}
            />
          ) : null}
          {month.kept.length ? (
            <Folded
              icon="note"
              tint="note"
              noun={['kept note', 'kept notes']}
              glimpse={cut(month.kept[0][1], 70)}
              items={month.kept.map(([day, text], i) => ({ key: `${day}${i}`, when: when(day), text: cut(text, 300) }))}
            />
          ) : null}
        </Section>
      ) : null}

      {lookedUp ? (
        <Section label="My calendar and searches">
          {month.calendar.length ? (
            <Folded
              icon="calendar"
              tint="calendar"
              noun={['event', 'events']}
              glimpse={cut(month.calendar[0][1], 70)}
              items={month.calendar.map(([day, text], i) => ({ key: `${day}${i}`, when: when(day), text: cut(text, 200) }))}
            />
          ) : null}
          {month.searches.length ? (
            <Folded
              icon="search"
              tint="search"
              noun={['search', 'searches']}
              glimpse={cut(month.searches[0][0], 70)}
              items={month.searches.slice(0, 40).map(([query, n]) => ({ key: query, text: n > 1 ? `${query} (${n})` : query }))}
            />
          ) : null}
          {month.asked.length ? (
            <Folded
              icon="ai"
              tint="time"
              noun={['AI chat', 'AI chats']}
              glimpse={cut(month.asked[0][1], 70)}
              items={month.asked.map(([day, title], i) => ({ key: `${day}${i}`, when: when(day), text: title }))}
            />
          ) : null}
        </Section>
      ) : null}
    </>
  );
}
