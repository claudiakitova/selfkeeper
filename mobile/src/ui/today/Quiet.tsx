// A quiet day for a loss: on the dates of someone I marked gone, Today is only this card under the date. Their name,
// who they were to me in my words, and one warm thing they wrote me when there is one (thisday.ts: wordsOf). No numbers,
// nothing to do; a tap opens their page, or, for someone who was never in my chats, a way to change what I said.

import { useState } from 'react';
import { View } from 'react-native';

import { theirDaySaid } from '../../core/theirday.ts';
import type { QuietDay } from '../../core/thisday.ts';
import { goTo } from '../go';
import { Card, T, TapCard } from '../kit';
import { Link } from './Memory';
import { NameMarks } from './NameMarks';
import { useColors } from '../theme';

export function Quiet({ day }: { day: QuietDay }) {
  const c = useColors();
  const [changing, setChanging] = useState(false);
  const words = day.words;
  const spoken = [day.name, day.is, day.why, words ? `${words.who}, ${theirDaySaid(words)}: ${words.text}` : ''].filter(Boolean).join('. ');
  const inside = (
    <>
      <View style={{ gap: 2 }}>
        <T kind="heading">{day.name}</T>
        {day.is ? <T soft>{day.is}</T> : null}
      </View>
      {words ? (
        <View style={{ gap: 4, borderLeftWidth: 3, borderLeftColor: c.line, paddingLeft: 12 }}>
          <T kind="tiny" soft>
            {`${words.who}, ${theirDaySaid(words)}`}
          </T>
          <T kind="body">{words.text}</T>
        </View>
      ) : null}
      <T kind="tiny" soft>
        {day.why}
      </T>
    </>
  );
  // someone who was never in my chats has no page to open: what I said about them is taken back here
  if (!day.page) {
    return (
      <Card style={{ gap: 14, paddingVertical: 20 }}>
        {inside}
        {changing ? <NameMarks who={day.name} /> : <Link title="Change what I said" hint={`What I said about ${day.name}`} onPress={() => setChanging(true)} />}
      </Card>
    );
  }
  return (
    <TapCard label={spoken} hint={`Opens my page about ${day.name}`} onPress={() => goTo({ pathname: '/person/[name]', params: { name: day.name } })} style={{ gap: 14, paddingVertical: 20 }}>
      {inside}
    </TapCard>
  );
}
