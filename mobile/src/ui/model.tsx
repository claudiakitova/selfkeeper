// What the phone's own AI can do on a screen, when there's something to say: it's on, it's turned off, or it isn't on
// the phone yet (Android can download Gemini Nano). Ask and My twin share it, each with its own words.

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { downloadModel, modelStatus, type ModelStatus } from '../../modules/on-device-model';
import { Button, Icon, T } from './kit';
import { useColors } from './theme';

/** What to say for each state of the phone's AI; a phone without one says nothing. */
export type ModelWords = Record<Exclude<ModelStatus, 'none'>, string>;

export function ModelLine({ status, changed, words }: { status: ModelStatus; changed: (status: ModelStatus) => void; words: ModelWords }) {
  const c = useColors();
  const [getting, setGetting] = useState(false);
  const [problem, setProblem] = useState(false);
  if (status === 'none') return null;
  const get = async () => {
    setGetting(true);
    setProblem(false);
    try {
      await downloadModel();
    } catch {
      setProblem(true);
    } finally {
      setGetting(false);
      changed(await modelStatus());
    }
  };
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        <Icon name="ai" size={15} color={c.soft} />
        <T kind="small" soft style={{ flex: 1 }}>
          {getting ? 'Android is downloading Gemini Nano…' : words[status]}
        </T>
      </View>
      {status === 'downloadable' && !getting ? <Button title="Get Gemini Nano" icon="download" kind="plain" onPress={get} /> : null}
      {problem ? (
        <T kind="small" soft>
          Gemini Nano couldn’t be downloaded now. Check the Wi-Fi and try again later.
        </T>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
