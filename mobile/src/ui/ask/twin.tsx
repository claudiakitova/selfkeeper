// A reply drafted in Ask: someone's message on the left with their initials, as in my chat with them, and under it the
// reply drafted for me on the right, to share or copy, then what I really answered to messages like it. The screen's own
// words are in the message's language (say.ts).

import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { MODEL_NAME } from '../../../modules/on-device-model';
import { hurtBy, urgent } from '../../core/danger.ts';
import { when } from '../../core/dates.ts';
import type { Draft, Pair } from '../../core/twin.ts';
import { Avatar, Button, Card, Group, Label, T } from '../kit';
import { Text } from '../text';
import { type, useColors } from '../theme';
import { Help } from './Help';
import { dateIn, fold, langOf, twinWords, type Lang } from './say.ts';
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
  const examples = 'examples' in result ? result.examples : [];
  const lang = langOf(said.message);
  const say = twinWords(lang, MODEL_NAME, 'examples' in result ? result : {});
  const share = (text: string) => Share.share({ message: text }).catch(() => undefined);
  return (
    <Turn>
      <View style={styles.from}>
        <Avatar name={said.person ?? 'Someone'} size={32} />
        <View style={{ flex: 1, gap: 4 }}>
          <T kind="tiny" soft>{say.wrote(said.person)}</T>
          <Theirs tint="field">
            <Text selectable style={[type.body, { color: c.ink }]}>
              {said.message}
            </Text>
          </Theirs>
        </View>
      </View>
      {result.kind === 'danger' ? <Help lang={lang} worried hurt={hurtBy(said.message)} now={urgent(said.message)} who={said.person} /> : null}
      {said.writing ? <Writing text={say.writing} /> : null}
      {/* a new reply or a new result is read out by a screen reader when it comes */}
      <View aria-live="polite" style={styles.turn}>
        {result.kind === 'written' ? (
          <Card style={styles.reply}>
            <Label color={c.accent}>{say.myReply(said.person)}</Label>
            <Text selectable style={[type.body, { color: c.ink }]}>
              {result.text}
            </Text>
            <T kind="tiny" soft>{say.written}</T>
            <Button title={say.share} icon="share" kind="plain" onPress={() => share(result.text)} />
          </Card>
        ) : null}
        {said.failed ? (
          <T kind="small" soft>
            {say.failed}
          </T>
        ) : result.kind === 'unchecked' ? (
          <T kind="small" soft>
            {say.unchecked}
          </T>
        ) : null}
        {examples.length ? (
          <>
            <Label>{say.heading}</Label>
            <Past examples={examples} lang={lang} />
          </>
        ) : said.writing || result.kind === 'written' || result.kind === 'danger' ? null : (
          <Card>
            <T kind="subheading">{say.never}</T>
            <T kind="small" soft>
              {say.lookFor}
            </T>
          </Card>
        )}
      </View>
    </Turn>
  );
}

/** What I really answered: who wrote what to me, my reply, and the day. The first three, the rest folded. */
export function Past({ examples, lang = 'en' }: { examples: Pair[]; lang?: Lang }) {
  const c = useColors();
  const [all, setAll] = useState(false);
  const shown = all ? examples : examples.slice(0, 3);
  const say = twinWords(lang, MODEL_NAME);
  const wrote = (pair: Pair) => (pair.wrote ? dateIn(lang, when(pair.wrote)) : '');
  return (
    <>
      <Group>
        <View role="list">
          {shown.map((pair, i) => (
            <View
              key={`${pair.day}${pair.person}${i}`}
              accessible
              role="listitem"
              accessibilityLabel={`${say.theyWrote(pair.person, pair.said, wrote(pair))}. ${say.answered(dateIn(lang, when(pair.day)))}: ${pair.reply}.`}
              style={[styles.past, { borderBottomWidth: i === shown.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
            >
              <T kind="small" soft>{say.theyWrote(pair.person, pair.said, wrote(pair))}</T>
              <Text selectable style={[type.body, { color: c.ink }]}>
                {pair.reply}
              </Text>
              <T kind="tiny" soft>{say.answered(dateIn(lang, when(pair.day)))}</T>
            </View>
          ))}
        </View>
      </Group>
      {examples.length > 3 ? <Button title={fold(lang, all, examples.length - 3)} kind="quiet" onPress={() => setAll(!all)} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  from: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: '92%' },
  reply: { alignSelf: 'flex-end', maxWidth: '88%', borderBottomRightRadius: 6 },
  past: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
  turn: { gap: 10 },
});
