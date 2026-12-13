// A reply drafted in Ask: someone's message on the left with their initials, as in my chat with them, and under it the
// reply drafted for me on the right, to share or copy, then what I really answered to messages like it.

import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { when } from '../../core/dates.ts';
import type { Draft, Pair } from '../../core/twin.ts';
import { Avatar, Button, Card, Group, Label, T } from '../kit';
import { type, useColors } from '../theme';
import { Theirs, Turn, Writing } from './thread';

/** A message someone sent me (`person`, when I said who) and what came back: what I answered before, then the AI's
 * reply when there is one. */
export type Said = {
  id: number;
  message: string;
  person: string | null;
  result: Draft;
  writing: boolean;
  failed: boolean;
};

/** Someone's message on the left, as in my chat with them, and my drafted reply on the right. */
export function TwinTurn({ said }: { said: Said }) {
  const c = useColors();
  const { result } = said;
  const examples = result.kind === 'nothing' ? [] : result.examples;
  const who = said.person ?? 'Someone';
  const share = (text: string) => Share.share({ message: text }).catch(() => undefined);
  return (
    <Turn>
      <View style={styles.from}>
        <Avatar name={who} size={32} />
        <View style={{ flex: 1, gap: 4 }}>
          <T kind="tiny" soft>{`${who} wrote`}</T>
          <Theirs tint="field">
            <Text selectable style={[type.body, { color: c.ink }]}>
              {said.message}
            </Text>
          </Theirs>
        </View>
      </View>
      {said.writing ? <Writing what="my reply" /> : null}
      {result.kind === 'written' ? (
        <Card style={styles.reply}>
          <Label color={c.accent}>{said.person ? `My reply to ${said.person}` : 'My reply'}</Label>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {result.text}
          </Text>
          <T kind="tiny" soft>{`Written by ${MODEL_NAME} on this phone, from my own replies. Nothing is sent: I read it, then share or copy it myself.`}</T>
          <Button title="Share or copy" icon="share" kind="plain" onPress={() => share(result.text)} />
        </Card>
      ) : null}
      <Problem said={said} />
      {examples.length ? (
        <>
          <Label>{result.kind !== 'nothing' && result.loose ? 'The closest messages I answered' : 'What I answered to messages like this'}</Label>
          <Past examples={examples} />
        </>
      ) : said.writing || result.kind === 'written' ? null : (
        <Card>
          <T kind="subheading">I never answered a message like this one</T>
          <T kind="small" soft>
            Try a shorter message, or other words.
          </T>
        </Card>
      )}
    </Turn>
  );
}

/** Why there's no new reply, when the phone's AI tried: it failed, or what it wrote didn't pass the check. */
function Problem({ said }: { said: Said }) {
  if (said.failed) {
    return (
      <T kind="small" soft>
        {`${MODEL_NAME} couldn’t write a reply this time.`}
      </T>
    );
  }
  if (said.result.kind !== 'unchecked') return null;
  return (
    <T kind="small" soft>
      {`${MODEL_NAME} wrote a date or a number that isn’t in my life, so its reply isn’t shown.`}
    </T>
  );
}

/** What I really answered: who wrote what to me, my reply, and the day. The first three, the rest folded. */
function Past({ examples }: { examples: Pair[] }) {
  const c = useColors();
  const [all, setAll] = useState(false);
  const shown = all ? examples : examples.slice(0, 3);
  return (
    <>
      <Group>
        {shown.map((pair, i) => (
          <View
            key={`${pair.day}${pair.person}${i}`}
            accessible
            accessibilityLabel={`${pair.person} wrote: ${pair.said}. I answered: ${pair.reply}. ${when(pair.day)}`}
            style={[styles.past, { borderBottomWidth: i === shown.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
          >
            <T kind="small" soft>{`${pair.person} wrote: ${pair.said}`}</T>
            <Text selectable style={[type.body, { color: c.ink }]}>
              {pair.reply}
            </Text>
            <T kind="tiny" soft>{`I answered, ${when(pair.day)}`}</T>
          </View>
        ))}
      </Group>
      {examples.length > 3 ? <Button title={all ? 'Show fewer' : `Show ${examples.length - 3} more`} kind="quiet" onPress={() => setAll(!all)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  from: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: '92%' },
  reply: { alignSelf: 'flex-end', maxWidth: '88%', borderBottomRightRadius: 6 },
  past: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
});
