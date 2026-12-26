// Where I lived: what I say, which wins (the phone's my_homes.csv), and Selfkeeper's guess from the photos for the rest. A guess that is
// wrong has "Not my home" beside it. A move I wrote about in a note can be added with one tap.
// /homes?say=1 opens the form at once, at the top: "Say where I lived" is what I tapped.

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { newsAbout, wroteOf } from '../../../core/about.ts';
import { monthTitle, when } from '../../../core/dates.ts';
import { homeRuns, type Home } from '../../../core/life.ts';
import { mineKey, saidUnder } from '../../../core/mine.ts';
import { formOfHome, homeForm, homeFormText, homeSaid, type HomeForm } from '../../../core/story.ts';
import { townAmong } from '../../../core/words.ts';
import { BackRow } from '../../../ui/ahead/parts';
import { Button, Card, Chip, Screen, T } from '../../../ui/kit';
import { newId, useLife } from '../../../ui/LifeContext';
import { useTyping } from '../../../ui/me/typing';
import { period } from '../../../ui/parts';
import { useStory } from '../../../ui/story/book';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';

export default function Homes() {
  const { life, files, notes, homes, saveHome, deleteHome, mine, setMine, source, today } = useLife();
  const { say } = useLocalSearchParams<{ say?: string }>();
  const story = useStory();
  const c = useColors();
  // what I type is kept if I leave before saving, and the form is open with it the next time (ui/me/typing.ts)
  const typing = useTyping('homes-typing', 'new', '', source === 'sample');
  const form = homeForm(typing.words);
  const [open, setOpen] = useState(say === '1');
  const [closed, setClosed] = useState(false); // saved or cancelled since what I typed came back
  const adding = open || (typing.cameBack && !closed);
  // the home of mine I'm changing; what I type then takes its place
  const [changing, setChanging] = useState<Home | null>(null);
  const [wrong, setWrong] = useState<{ at: keyof HomeForm; problem: string } | null>(null);
  const change = (part: Partial<HomeForm>) => {
    setWrong(null); // what was wrong is being fixed
    typing.setWords(homeFormText({ ...form, ...part }));
  };
  const runs = story ? homeRuns(story.life.homes) : [];
  const said = [...homes.map(({ place }) => place), ...files.toldHomes.map(([place]) => place)];
  const guessed = (town: string) => !said.some((place) => place === town || townAmong(place, [town]));
  const never = saidUnder(mine, mineKey.notSo('home', '')).map(([town]) => town);
  // I said a town wasn't my home, and nothing says where I lived then
  const unknown = never.length > 0 && !!life && [...life.months].some(([month, view]) => view.photos > 0 && !life.homes.has(month));
  const wrote = useMemo(() => wroteOf(notes, files), [notes, files]);
  const news = useMemo(() => newsAbout({ life, work: null, wrote, today }).home, [life, wrote, today]);

  const finish = () => {
    typing.done();
    typing.setWords('');
    setOpen(false);
    setClosed(true);
    setWrong(null);
    setChanging(null);
  };
  const changes = (home: Home) => {
    typing.setWords(homeFormText(formOfHome(home)));
    setChanging(home);
    setWrong(null);
    setOpen(true);
  };
  const add = () => {
    const said = homeSaid(form, today);
    if ('problem' in said) return setWrong(said);
    saveHome({ id: changing?.id ?? newId(), ...said.home });
    finish();
  };
  const problem = (at: keyof HomeForm) => <Problem words={wrong?.at === at ? wrong.problem : ''} />;

  return (
    <>
      <Screen padTop={false}>
        {adding ? (
          <Card>
            <T kind="subheading">{changing ? `${changing.place}: what should it say?` : 'Where did I live?'}</T>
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

        {news && !adding ? (
          <Card>
            <T>{`${news.day.length === 10 ? 'On' : 'In'} ${when(news.day)} I wrote: “${news.text.replace(/\.$/, '')}.”`}</T>
            <Button title={`Add ${news.place}${news.day.length >= 7 ? `, from ${monthTitle(news.day.slice(0, 7))}` : ''}`} kind="plain" onPress={() => saveHome({ id: newId(), place: news.place, from: news.day.slice(0, 7), until: '' })} />
          </Card>
        ) : null}

        {homes.length ? (
          <Card>
            <T kind="subheading">What I said</T>
            {[...homes].sort((a, b) => (a.from < b.from ? -1 : 1)).map((home) => (
              <View key={home.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <T style={{ flex: 1 }}>
                  {home.place}
                  <T kind="small" soft>{`  ${period(home.from, home.until)}`}</T>
                </T>
                {changing?.id === home.id ? null : (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Change ${home.place}`} style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }} onPress={() => changes(home)}>
                    <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                      Change
                    </T>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${home.place}`}
                  style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
                  onPress={() =>
                    Alert.alert(`Remove ${home.place}?`, 'Selfkeeper will guess this time from my photos again.', [
                      { text: 'Keep it', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => (deleteHome(home.id), changing?.id === home.id ? finish() : undefined) },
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
              <View key={`${run.place}${run.from}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, minHeight: 32 }}>
                <T style={{ flexGrow: 1 }}>
                  {run.place}
                  {/* the last one goes on, as the home I typed says itself */}
                  <T kind="small" soft>{`  ${period(run.from, run.until >= today.slice(0, 7) ? '' : run.until)}`}</T>
                </T>
                {guessed(run.place) ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`${run.place} is not my home`} hitSlop={6} style={{ minHeight: 44, justifyContent: 'center' }} onPress={() => setMine(mineKey.notSo('home', run.place), run.place)}>
                    <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                      Not my home
                    </T>
                  </Pressable>
                ) : null}
              </View>
            ))
          ) : (
            <T kind="small" soft>
              {never.length ? 'No other guess: my photos don’t keep coming back to another town.' : 'No guess yet: it needs photos with places from three months or more in one town.'}
            </T>
          )}
          {runs.some((run) => guessed(run.place)) ? (
            <T kind="tiny" soft>
              The guess is the town my photos keep coming back to, month after month. What I say wins.
            </T>
          ) : null}
        </Card>

        {never.length ? (
          <Card style={{ padding: 0, gap: 0 }}>
            <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
              <T kind="subheading">Not my home</T>
            </View>
            {never.map((town, i) => (
              <BackRow key={town} title={town} detail={unknown ? 'Then where did I live?' : 'Time there counts as a trip'} back="It was my home" last={i === never.length - 1} onPress={() => setMine(mineKey.notSo('home', town), null)} />
            ))}
          </Card>
        ) : null}
        {unknown && !adding ? (
          <T kind="small" soft>
            I don’t know where I lived then until I say it, with the button at the top. My trips stay as they were.
          </T>
        ) : null}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 44 },
});
