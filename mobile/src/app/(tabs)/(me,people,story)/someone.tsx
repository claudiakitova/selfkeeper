// Someone I add by hand (core/byhand.ts): Grandma who never wrote a message, a neighbor, someone from before phones. A name, and who
// they are to me if I want to say it; the rest is on their own page, which opens next. When my chats have that name already, their
// page is offered first, so nobody is here twice. Opened from the end of People, and from a search there that finds nobody.

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { adding, already } from '../../../core/byhand.ts';
import { nameProblem } from '../../../core/same.ts';
import { chatName } from '../../../core/me.ts';
import { firstName } from '../../../core/person.ts';
import { Button, Card, Label, MadeUp, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { Loading } from '../../../ui/start';
import { Problem } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';

export default function Someone() {
  const { name: given } = useLocalSearchParams<{ name?: string }>();
  const { life, mine, setMine, today, source } = useLife();
  const c = useColors();
  const [name, setName] = useState(given ?? '');
  const [who, setWho] = useState('');
  const [problem, setProblem] = useState('');
  const [here, setHere] = useState<ReturnType<typeof already>>(null); // who my chats have by that name
  if (!life) return <Loading />;
  const open = (one: string) => router.replace({ pathname: '/person/[name]', params: { name: one } });
  const keep = (another: boolean) => {
    const wrong = nameProblem(name);
    if (wrong) return setProblem(wrong);
    const has = already(name, life.people, mine);
    if (has && !(another && has.how === 'like')) return setHere(has);
    const one = adding(name, who, today);
    one.writes.forEach(([key, words]) => setMine(key, words));
    open(one.name);
  };
  const field = [styles.field, { backgroundColor: c.field, borderColor: c.soft, color: c.ink }];
  const first = here ? firstName(here.person) : '';
  return (
    <Screen padTop={false}>
      <T soft>For someone who never wrote to me here: a grandmother, a neighbor, a friend from before phones.</T>
      {source === 'sample' ? <MadeUp>Irene Brooks is made up. What I write here goes back when the app closes.</MadeUp> : null}
      <Card style={{ gap: 12 }}>
        <Label>Name</Label>
        <TextInput
          style={field}
          value={name}
          onChangeText={(text) => (setName(text), setProblem(''), setHere(null))}
          placeholder="Like: Aunt Rose"
          placeholderTextColor={c.soft}
          accessibilityLabel="Name"
        />
        <Problem words={problem} />
        <Label>Who they are to me</Label>
        <TextInput style={field} value={who} onChangeText={setWho} placeholder="Like: my mother’s sister" placeholderTextColor={c.soft} accessibilityLabel="Who they are to me" />
        {here ? null : <Button title="Keep it" onPress={() => keep(false)} disabled={!name.trim()} />}
        <T kind="small" soft>
          Only the name is needed. A birthday and a number go on their page, which opens next.
        </T>
      </Card>
      {here ? (
        <Card style={{ gap: 10 }}>
          <T>{here.how === 'same' ? `${chatName(here.person)} is here already.` : `${chatName(here.person)} is in People already. Is it the same ${first}?`}</T>
          <Button title={here.how === 'same' ? `Open ${first}’s page` : `Yes, open ${first}’s page`} onPress={() => open(here.person.name)} />
          {here.how === 'like' ? <Button title={`No, another ${first}`} kind="plain" onPress={() => keep(true)} /> : null}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, lineHeight: 23, minHeight: 48 },
});
