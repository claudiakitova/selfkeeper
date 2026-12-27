// Write first: Ask opened for someone I haven't written to in a while (Today's "Get back in touch", a person's page),
// with /ask?reply=<name>&first=1. They didn't write, so there is nothing to paste: the screen shows how I wrote to them
// last, and with the phone's own AI a first message drafted from that. Selfkeeper keeps my replies to the messages
// people sent me, not the messages I started a talk with, so how I opened a talk can't be shown, and the screen says so.

import { Share, StyleSheet, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { when } from '../../core/dates.ts';
import type { First } from '../../core/twin.ts';
import { Button, Card, Label, T } from '../kit';
import { Text } from '../text';
import { type, useColors } from '../theme';
import { Writing } from './thread';
import { Past } from './twin';

export function WriteFirst({
  person,
  last,
  result,
  writing,
  failed,
  canWrite,
  write,
}: {
  person: string;
  /** the day of our last message, either way */
  last: string | null;
  result: First | null;
  writing: boolean;
  failed: boolean;
  /** the phone's own AI is there to draft a first message */
  canWrite: boolean;
  write: () => void;
}) {
  const c = useColors();
  const examples = result && result.kind !== 'nothing' ? result.examples : [];
  const share = (text: string) => Share.share({ message: text }).catch(() => undefined);
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 6 }}>
        <T>{`I write to ${person} first. Here is how I wrote to ${person} last, to start from.`}</T>
        {last ? <T kind="small" soft>{`${person} and I last wrote on ${when(last)}.`}</T> : null}
      </View>
      {writing ? <Writing text={`${MODEL_NAME} is writing a first message on this phone…`} /> : null}
      <View aria-live="polite" style={{ gap: 10 }}>
        {result?.kind === 'written' ? (
          <Card style={styles.reply}>
            <Label color={c.accent}>{`A first message to ${person}`}</Label>
            <Text selectable style={[type.body, { color: c.ink }]}>
              {result.text}
            </Text>
            <T kind="tiny" soft>{`Written by ${MODEL_NAME} on this phone, from my own replies. Nothing is sent: I read it, then share or copy it myself.`}</T>
            <Button title="Share or copy" icon="share" kind="plain" onPress={() => share(result.text)} />
          </Card>
        ) : null}
        {failed ? <T kind="small" soft>{`${MODEL_NAME} couldn’t write a first message this time.`}</T> : null}
        {result?.kind === 'unchecked' ? (
          <T kind="small" soft>{`${MODEL_NAME} wrote a date or a number that isn’t in my life, so its message isn’t shown.`}</T>
        ) : null}
      </View>
      {canWrite && examples.length && result?.kind !== 'written' && !writing ? (
        <Button title={`Draft a first message to ${person}`} icon="message" onPress={write} />
      ) : null}
      {examples.length ? (
        <>
          <Label>{`My last replies to ${person}`}</Label>
          <Past examples={examples} />
          <T kind="small" soft>
            Selfkeeper keeps my replies to messages people sent me, not the messages I started a talk with, so these are the
            closest it has.
          </T>
        </>
      ) : result?.kind === 'nothing' ? (
        <Card>
          <T kind="subheading">{`I have no replies to ${person} on this phone`}</T>
          <T kind="small" soft>
            Selfkeeper learns from my replies in chats with one person at a time. With none to {person}, there&apos;s nothing to
            start from yet.
          </T>
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  reply: { alignSelf: 'flex-end', maxWidth: '88%', borderBottomRightRadius: 6 },
});
