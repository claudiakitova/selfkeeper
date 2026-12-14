// Where I lived: Selfkeeper's guess from the photos, and what you say, which wins (the phone's my_homes.csv).

import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { noteDate, SHORT } from '../../../core/dates.ts';
import { homeRuns } from '../../../core/life.ts';
import { homeForm, homeFormText, type HomeForm } from '../../../core/story.ts';
import { Button, Card, Chip, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { useTyping } from '../../../ui/me/typing';
import { period } from '../../../ui/parts';
import { useColors } from '../../../ui/theme';

export default function Homes() {
  const { life, homes, saveHome, deleteHome, source } = useLife();
  const c = useColors();
  // what I type is kept if I leave before saving, and the form is open with it the next time (ui/me/typing.ts)
  const typing = useTyping('homes-typing', 'new', '', source === 'sample');
  const form = homeForm(typing.words);
  const change = (part: Partial<HomeForm>) => typing.setWords(homeFormText({ ...form, ...part }));
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState(false); // saved or cancelled since what I typed came back
  const adding = open || (typing.cameBack && !closed);
  const [problem, setProblem] = useState('');
  const runs = life ? homeRuns(life.homes) : [];
  const field = [styles.field, { backgroundColor: c.field, color: c.ink }];
  const { place, fromYear, fromMonth, untilYear, untilMonth } = form;

  const finish = () => {
    typing.done();
    typing.setWords('');
    setOpen(false);
    setClosed(true);
    setProblem('');
  };
  const add = () => {
    const from = noteDate(fromYear, fromMonth, '');
    const until = untilYear ? noteDate(untilYear, untilMonth, '') : '';
    if (!place.trim()) return setProblem('Write the town, as the timeline shows it.');
    if (!from) return setProblem('Write the year I moved there, like 2015.');
    if (until === null) return setProblem('Write the year I left with four digits, or leave it empty.');
    if (until && (until.length === 4 ? `${until}-12` : until) < (from.length === 4 ? `${from}-01` : from)) {
      return setProblem('I left before I moved there. Check the years.');
    }
    saveHome({ id: newId(), place: place.trim(), from, until });
    finish();
  };

  return (
    <Screen padTop={false}>
      <T soft>
        Selfkeeper guesses home from the town my photos keep coming back to, month after month. A new town becomes home
        after about three months there; shorter stays are trips. If it guessed wrong, I say where I lived: that always wins.
      </T>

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
      </Card>

      {adding ? (
        <Card>
          <T kind="subheading">Where did I live?</T>
          <TextInput
            style={field}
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
                <Chip key={town} title={town} on={place === town} onPress={() => change({ place: town })} />
              ))}
            </View>
          ) : null}
          <T kind="small" soft>From</T>
          <YearMonth form={form} year="fromYear" month="fromMonth" change={change} />
          <T kind="small" soft>Until (empty if I still live there)</T>
          <YearMonth form={form} year="untilYear" month="untilMonth" change={change} />
          {problem ? <T kind="small" style={{ color: c.bad }}>{problem}</T> : null}
          <Button title="Save" onPress={add} />
          <Button title="Cancel" kind="quiet" onPress={finish} />
        </Card>
      ) : (
        <Button title="Say where I lived" kind="plain" onPress={() => setOpen(true)} />
      )}
    </Screen>
  );
}

/** The year, and then the month, of one end of the home I'm saying. */
function YearMonth({
  form,
  year,
  month,
  change,
}: {
  form: HomeForm;
  year: 'fromYear' | 'untilYear';
  month: 'fromMonth' | 'untilMonth';
  change: (part: Partial<HomeForm>) => void;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      <TextInput
        style={[styles.field, { backgroundColor: c.field, color: c.ink, width: 100 }]}
        value={form[year]}
        onChangeText={(v) => change({ [year]: v.replace(/\D/g, '').slice(0, 4) })}
        keyboardType="number-pad"
        placeholder="Year"
        placeholderTextColor={c.soft}
        accessibilityLabel="Year"
      />
      {form[year].length === 4 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Chip title="Any month" on={!form[month]} onPress={() => change({ [month]: '' })} />
          {SHORT.map((name, i) => (
            <Chip key={name} title={name} on={form[month] === String(i + 1)} onPress={() => change({ [month]: String(i + 1) })} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17 },
});

