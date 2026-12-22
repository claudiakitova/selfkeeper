// Where I lived: what I say, which wins (the phone's my_homes.csv), and Selfkeeper's guess from the photos for the rest.
// /homes?say=1 opens the form at once, at the top: "Say where I lived" is what I tapped.

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { homeRuns } from '../../../core/life.ts';
import { homeForm, homeFormText, homeSaid, type HomeForm } from '../../../core/story.ts';
import { Button, Card, Chip, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { useTyping } from '../../../ui/me/typing';
import { period } from '../../../ui/parts';
import { useStory } from '../../../ui/story/book';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';

export default function Homes() {
  const { life, homes, saveHome, deleteHome, source, today } = useLife();
  const { say } = useLocalSearchParams<{ say?: string }>();
  const story = useStory();
  const c = useColors();
  // what I type is kept if I leave before saving, and the form is open with it the next time (ui/me/typing.ts)
  const typing = useTyping('homes-typing', 'new', '', source === 'sample');
  const form = homeForm(typing.words);
  const [open, setOpen] = useState(say === '1');
  const [closed, setClosed] = useState(false); // saved or cancelled since what I typed came back
  const adding = open || (typing.cameBack && !closed);
  const [wrong, setWrong] = useState<{ at: keyof HomeForm; problem: string } | null>(null);
  const change = (part: Partial<HomeForm>) => {
    setWrong(null); // what was wrong is being fixed
    typing.setWords(homeFormText({ ...form, ...part }));
  };
  const runs = story ? homeRuns(story.life.homes) : [];

  const finish = () => {
    typing.done();
    typing.setWords('');
    setOpen(false);
    setClosed(true);
    setWrong(null);
  };
  const add = () => {
    const said = homeSaid(form, today);
    if ('problem' in said) return setWrong(said);
    saveHome({ id: newId(), ...said.home });
    finish();
  };
  const problem = (at: keyof HomeForm) => <Problem words={wrong?.at === at ? wrong.problem : ''} />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen padTop={false}>
        {adding ? (
          <Card>
            <T kind="subheading">Where did I live?</T>
            <TextInput
              style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
              value={form.place}
              onChangeText={(text) => change({ place: text })}
              placeholder="Town"
              placeholderTextColor={c.soft}
              accessibilityLabel="Town"
              autoCapitalize="words"
            />
            {life?.towns.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {life.towns.slice(0, 8).map((town) => (
                  <Chip key={town} title={town} on={form.place === town} onPress={() => change({ place: town })} />
                ))}
              </View>
            ) : null}
            {problem('place')}
            <T kind="small" soft>
              From
            </T>
            <MonthRow label="Month I moved there" month={form.fromMonth} onChange={(fromMonth) => change({ fromMonth })}>
              <YearField label="Year I moved there" value={form.fromYear} onChange={(fromYear) => change({ fromYear })} />
            </MonthRow>
            {problem('fromYear')}
            <T kind="small" soft>
              Until (empty if I still live there)
            </T>
            <MonthRow label="Month I left" month={form.untilMonth} onChange={(untilMonth) => change({ untilMonth })}>
              <YearField label="Year I left" value={form.untilYear} onChange={(untilYear) => change({ untilYear })} />
            </MonthRow>
            {problem('untilYear')}
            <Button title="Save" onPress={add} />
            <Button title="Cancel" kind="quiet" onPress={finish} />
          </Card>
        ) : (
          <Button title={homes.length ? 'Add another home' : 'Say where I lived'} kind="plain" onPress={() => setOpen(true)} />
        )}

        {homes.length ? (
          <Card>
            <T kind="subheading">What I said</T>
            {[...homes].sort((a, b) => (a.from < b.from ? -1 : 1)).map((home) => (
              <View key={home.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <T style={{ flex: 1 }}>
                  {home.place}
                  <T kind="small" soft>{`  ${period(home.from, home.until)}`}</T>
                </T>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${home.place}`}
                  style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() =>
                    Alert.alert(`Remove ${home.place}?`, 'Selfkeeper will guess this time from my photos again.', [
                      { text: 'Keep it', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => deleteHome(home.id) },
                    ])
                  }
                >
                  <T kind="small" soft style={{ textDecorationLine: 'underline' }}>
                    remove
                  </T>
                </Pressable>
              </View>
            ))}
          </Card>
        ) : null}

        <Card>
          <T kind="subheading">{homes.length ? 'Home, all together' : 'Selfkeeper’s guess'}</T>
          {runs.length ? (
            runs.map((run) => (
              <T key={`${run.place}${run.from}`}>
                {run.place}
                <T kind="small" soft>{`  ${period(run.from, run.until)}`}</T>
              </T>
            ))
          ) : (
            <T kind="small" soft>
              No guess yet: it needs photos with places.
            </T>
          )}
          <T kind="tiny" soft>
            The guess is the town my photos keep coming back to, month after month. What I say wins.
          </T>
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 44 },
});
