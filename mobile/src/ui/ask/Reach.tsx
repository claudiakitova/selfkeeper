// "Write to someone close": one tap opens my messages with a sentence that is ready (core/reachout.ts), for a day when finding
// words is too much. It stands with the ways to reach a person (Help.tsx) and on the page for a hard day.

import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { reachOut, writesRussian } from '../../core/reachout.ts';
import { openMessages } from '../ahead/waiting';
import { Button, T } from '../kit';
import { useLife } from '../LifeContext';
import { Text } from '../text';
import { type, useColors } from '../theme';
import type { Lang } from './say.ts';

export function Reach({ lang = 'en' }: { lang?: Lang }) {
  const [failed, setFailed] = useState(false);
  const { files } = useLife();
  const c = useColors();
  const { title, under, failed: sorry } = reachOut(lang === 'ru');
  // the page speaks the language of my question, the message the one my people read
  const theirs = useMemo(() => lang === 'ru' || writesRussian(files), [lang, files]);
  const { words } = reachOut(theirs);
  return (
    <View style={{ gap: 6 }}>
      <Button title={title} icon="message" kind="plain" onPress={() => void openMessages(words).then((how) => setFailed(how === 'failed'))} />
      <Text selectable style={[type.small, { color: c.soft }]}>
        {theirs ? `«${words}»` : `“${words}”`}
      </Text>
      <T kind="small" soft>
        {failed ? sorry : under}
      </T>
    </View>
  );
}
