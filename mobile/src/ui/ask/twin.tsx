// As me: my twin answers the way I would, from the replies I wrote in my chats (src/core/twin.ts). Two kinds of turns
// share the thread, and they look like the chats they stand for. When I write to my twin, my words are on the right and
// my twin answers on the left. When someone sent me a message, their message is on the left with their initials, as in
// my chat with them, and the reply drafted for me is on the right, to share or copy.

import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { when } from '../../core/dates.ts';
import type { Draft, Pair } from '../../core/twin.ts';
import { Avatar, Button, Card, Group, Label, T } from '../kit';
import { type, useColors } from '../theme';
import { Mine, Theirs, Turn, Writing } from './thread';

/** A message and what came back: what I answered before, then the AI's reply when there is one. With `drafting`, the
 * message is one someone sent me (`person`, when I said who), and the reply is mine to send them. */
export type Said = {
  id: number;
  message: string;
  drafting: boolean;
  person: string | null;
  result: Draft;
  writing: boolean;
  failed: boolean;
};

export function TwinTurn({ said }: { said: Said }) {
  return said.drafting ? <DraftTurn said={said} /> : <TalkTurn said={said} />;
}

/** I write to my twin, and it answers the way I would, or shows what I once answered. */
function TalkTurn({ said }: { said: Said }) {
  const c = useColors();
  const { result } = said;
  const past = result.kind !== 'nothing' && result.examples.length ? result.examples[0] : null;
  return (
    <Turn>
      <Mine>{said.message}</Mine>
      {result.kind === 'written' ? (
        <Theirs>
          <Label color={c.accent}>My twin</Label>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {result.text}
          </Text>
          <T kind="tiny" soft>{`Written by ${MODEL_NAME} on this phone, from my own replies.`}</T>
        </Theirs>
      ) : said.writing ? (
        <Writing what="my reply" />
      ) : past ? (
        <Theirs>
          <Label>{`What I answered ${past.person}`}</Label>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {past.reply}
          </Text>
          <T kind="tiny" soft>{`${when(past.day)}, to “${past.said.replace(/\n/g, ' ')}”`}</T>
        </Theirs>
      ) : (
        <T kind="small" soft>
          I never answered a message like this one.
        </T>
      )}
      <Problem said={said} />
    </Turn>
  );
}

/** Someone's message on the left, as in my chat with them, and my drafted reply on the right. */
function DraftTurn({ said }: { said: Said }) {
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
          <T kind="tiny" soft>{`${who} → me`}</T>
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
          <T kind="tiny" soft>{`Written by ${MODEL_NAME} on this phone, from my own replies. Read it before sending.`}</T>
          <Button title="Share or copy" icon="share" kind="plain" onPress={() => share(result.text)} />
        </Card>
      ) : null}
      <Problem said={said} />
      {examples.length ? (
        <>
          <Label>What I answered to messages like this</Label>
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
            <T kind="small" soft>{`${pair.person} → me: ${pair.said.replace(/\n/g, ' ')}`}</T>
            <Text selectable style={[type.body, { color: c.ink }]}>
              {pair.reply}
            </Text>
            <T kind="tiny" soft>{`me → ${pair.person}, ${when(pair.day)}`}</T>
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
