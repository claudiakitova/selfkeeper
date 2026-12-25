// "Write to someone close": one tap opens my messages with a sentence that is ready (core/reachout.ts), for a day when finding
// words is too much. It stands with the ways to reach a person (Help.tsx) and on the page for a hard day.

import { useState } from 'react';
import { View } from 'react-native';

import { reachOut } from '../../core/reachout.ts';
import { openMessages } from '../ahead/waiting';
import { Button, T } from '../kit';
import type { Lang } from './say.ts';

export function Reach({ lang = 'en' }: { lang?: Lang }) {
  const [failed, setFailed] = useState(false);
  const { title, words, under, failed: sorry } = reachOut(lang === 'ru');
  return (
    <View style={{ gap: 6 }}>
      <Button title={title} icon="message" kind="plain" onPress={() => void openMessages(words).then((how) => setFailed(how === 'failed'))} />
      <T kind="small" soft>
        {`${lang === 'ru' ? `«${words}»` : `“${words}”`} ${failed ? sorry : under}`}
      </T>
    </View>
  );
}
