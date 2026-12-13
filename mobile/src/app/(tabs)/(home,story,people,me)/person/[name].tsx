// A page about one person I wrote to, or one group chat: the name and one line on since when and how much, a button to
// draft my reply to them (never sent), what I wrote to them lately, my own notes and posts that name them, and then,
// folded, when we talked (by year and our busiest months). Parts with nothing in them aren't shown. People, Me and a
// month's "Who I talked to" open it.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { records } from '../../../../core/ask.ts';
import { chatName } from '../../../../core/me.ts';
import { busiestMonths, busiestToShow, byYear, canDraft, firstName, lastReplies, mentions, personLine, repliesHeading, stacked as isStacked } from '../../../../core/person.ts';
import { pairs } from '../../../../core/twin.ts';
import { Lines } from '../../../../ui/ask/lines';
import { Avatar, Button, Card, Screen, T } from '../../../../ui/kit';
import { useLife } from '../../../../ui/LifeContext';
import { Fold } from '../../../../ui/me/parts';
import { MonthRows, Replies, SectionHeading, YearBars } from '../../../../ui/person';
import { type, useColors } from '../../../../ui/theme';

const FIRST = 5; // notes and posts shown before "Show more"
const STEP = 20; // how many more each tap shows

export default function PersonPage() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const { life, files, notes } = useLife();
  const [shown, setShown] = useState(FIRST);
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const stacked = isStacked(width, fontScale);
  const person = life?.people.find((p) => p.name === name);
  const lines = useMemo(() => (life ? records(files, life, notes, false) : []), [life, files, notes]);
  const found = useMemo(() => pairs(files), [files]);
  const named = useMemo(() => (person ? mentions(lines, person) : []), [lines, person]);

  if (!life || !person) {
    return (
      <Screen padTop={false}>
        <Card style={{ gap: 10 }}>
          <T kind="subheading">{name ? `I can't find ${name} in my chats` : "I can't find this person in my chats"}</T>
          <T kind="small" soft>
            The chat may have been removed, or the link is wrong.
          </T>
          <Button title="Back to People" icon="people" onPress={() => (router.canGoBack() ? router.back() : router.replace('/people'))} />
        </Card>
      </Screen>
    );
  }

  const title = chatName(person);
  const first = firstName(person);
  const years = byYear(files.talk, person.name);
  const months = busiestToShow(busiestMonths(files.talk, person.name));
  const replies = lastReplies(found, person);
  const more = Math.min(STEP, named.length - shown);

  return (
    <Screen padTop={false}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: stacked ? 10 : 16 }}>
        <Avatar name={title} size={stacked ? 56 : 72} />
        <View style={{ flex: stacked ? undefined : 1, gap: 2 }}>
          <Text accessibilityRole="header" style={[type.display, { color: c.ink }]}>
            {title}
          </Text>
          {person.group ? (
            <T kind="small" soft>
              Group chat
            </T>
          ) : null}
        </View>
      </View>
      <T soft>{personLine(person)}</T>

      {canDraft(found, person) ? (
        <View style={{ gap: 6 }}>
          <Button title={`Draft my reply to ${first}`} icon="message" onPress={() => router.push({ pathname: '/ask', params: { reply: person.name } })} />
          <T kind="tiny" soft style={{ textAlign: 'center' }}>
            Only a draft, for me to read. Nothing is sent.
          </T>
        </View>
      ) : null}

      {replies.length ? (
        <>
          <SectionHeading title={repliesHeading(person, replies)} />
          <Replies found={replies} />
        </>
      ) : null}

      {named.length ? (
        <>
          <SectionHeading title={`My notes and posts that name ${first}`} />
          <Lines entries={named.slice(0, shown)} />
          {more > 0 ? <Button title={`Show ${more} more`} kind="quiet" onPress={() => setShown(shown + STEP)} /> : null}
        </>
      ) : null}

      {years.length ? (
        <Fold icon="calendar" tint="calendar" title="When we talked" detail={months.length ? 'Messages each year, and our busiest months' : 'Messages each year'}>
          <YearBars years={years} />
          {months.length ? (
            <>
              <SectionHeading title="The months we talked most" />
              <MonthRows months={months} />
            </>
          ) : null}
        </Fold>
      ) : null}
    </Screen>
  );
}
