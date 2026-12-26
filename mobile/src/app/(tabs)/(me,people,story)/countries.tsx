// One country on my list of countries and towns, with all its towns: each can be renamed, moved to another country or taken off, and one
// that is missing added. Without a name (/countries) it is where I add a country or a town. Only the list changes (core/been.ts).

import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { addBeen, before, changeFirst, changeLand, changeTown, offTheList, partTowns, saidFirst, takeLandOff, takeTownsOff, townsOf, yearsThere, type BeenForm, type Done, type MyTown, type Writes, type Wrong } from '../../../core/been.ts';
import type { Life } from '../../../core/life.ts';
import { countryLine } from '../../../core/story.ts';
import { BackRow, DoneLine } from '../../../ui/ahead/parts';
import { Button, Card, Icon, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { useLargeText } from '../../../ui/me/parts';
import { useTyping } from '../../../ui/me/typing';
import { Loading } from '../../../ui/start';
import { NO_COUNTRY, useBeen } from '../../../ui/story/been';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';
import { Link } from '../../../ui/today/Memory';

export default function Countries() {
  const { life } = useLife();
  const { name = '' } = useLocalSearchParams<{ name?: string }>();
  return life ? <Page key={name} life={life} name={name} /> : <Loading />;
}

function Page({ life, name }: { life: Life; name: string }) {
  const { mine, setMine, today } = useLife();
  const { list, places } = useBeen(life);
  // the country may get another name while I'm here
  const [open, setOpen] = useState(name === NO_COUNTRY ? '' : name);
  const [adding, setAdding] = useState(!name);
  const [town, setTown] = useState<string | null>(null);
  const [asking, setAsking] = useState<'name' | 'first' | null>(null);
  const [done, setDone] = useState<{ title: string; undo: Writes; open: string } | null>(null);
  const one = name ? list.find(({ country }) => country === open) : undefined;
  const towns = one ? townsOf(one, places, mine) : [];
  const off = offTheList(places, mine, list).filter(({ country }) => !name || country === open);
  const title = open || 'Other places';

  const write = (writes: Writes) => writes.forEach(([key, words]) => setMine(key, words));
  const change = (said: string, writes: Writes, to = open) => {
    setDone(writes.length ? { title: said, undo: before(writes, mine), open } : null);
    write(writes);
    setOpen(to);
    setTown(null);
    setAsking(null);
    setAdding(false);
  };
  /** Writes it down and says so, or gives back what is wrong with it. */
  const put = (said: Done | Wrong, words: (done: Done) => string, stay = false): Wrong | null => {
    if ('problem' in said) return said;
    change(words(said), said.writes, stay ? open : said.country);
    return null;
  };
  const undo = () => {
    if (!done) return;
    write(done.undo);
    setOpen(done.open);
    setDone(null);
  };
  const line = one ? countryLine(one) : '';

  return (
    <Screen padTop={false}>
      {name ? (
        <View style={{ gap: 2 }}>
          <T kind="title" header>
            {title}
          </T>
          {line ? <T soft>{line}</T> : null}
        </View>
      ) : null}

      {done ? <DoneLine title={done.title} onUndo={undo} /> : null}

      {name && !one && !done ? <T soft>{`${title} isn’t on my list.`}</T> : null}

      {towns.length ? (
        <Card style={{ padding: 0, gap: 0 }}>
          {towns.map((each, i) =>
            town === each.town ? (
              <EditTown
                key={each.town}
                each={each}
                country={open}
                first={!i}
                onCancel={() => setTown(null)}
                onSave={(form) => put(changeTown(each, form, places, mine), (now) => `It’s ${now.town}${now.country === open ? '' : `, in ${now.country}`} now.`, true)}
                onOff={() => change(`${each.town} is off my list.`, takeTownsOff([each], places, mine))}
                onPart={() => change('They’re towns of their own again.', partTowns(each, mine))}
              />
            ) : (
              <TownRow key={each.town} each={each} when={life ? yearsThere(each, life, mine) : ''} first={!i} onPress={() => setTown(each.town)} />
            ),
          )}
        </Card>
      ) : null}

      {adding ? (
        <AddForm
          key={open}
          country={open}
          onCancel={name ? () => setAdding(false) : undefined}
          onSave={(form, sure) => put(addBeen(form, places, mine, today, sure), (now) => `${[now.town, now.country].filter(Boolean).join(', ')} is on my list.`, true)}
        />
      ) : (
        <Button title={name && open ? `Add a town in ${open}` : name ? 'Add a town' : 'Add another'} icon="place" kind="plain" onPress={() => (setDone(null), setAdding(true))} />
      )}

      {one && open && asking === 'name' ? (
        <RenameLand country={open} onCancel={() => setAsking(null)} onSave={(words) => put(changeLand(open, words, places, mine), (now) => `It’s ${now.country} now.`)} />
      ) : null}
      {one && open && asking === 'first' ? (
        <FirstThere
          country={open}
          said={saidFirst(open, places, mine)}
          onCancel={() => setAsking(null)}
          onSave={(form) => put(changeFirst(open, form, places, mine, today), () => (form.year ? 'It’s changed.' : 'It goes by my photos and trips again.'))}
        />
      ) : null}
      {one && open && !asking ? (
        <View style={{ paddingHorizontal: 4 }}>
          <Link title="Change the country’s name" hint="Its towns go with it" onPress={() => setAsking('name')} />
          {one.homes.length ? null : <Link title={one.first ? 'Change when I was first there' : 'Say when I was first there'} onPress={() => setAsking('first')} />}
          <Link title={`Take ${open} off my list`} hint="With its towns" onPress={() => change(`${open} is off my list.`, takeLandOff(one, places, mine))} />
        </View>
      ) : null}

      {off.length ? (
        <Card style={{ padding: 0, gap: 0 }}>
          <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
            <T kind="subheading">What I took off</T>
          </View>
          {off.map((each, i) => (
            <BackRow
              key={`${each.country} ${each.title}`}
              title={each.title}
              detail={each.detail === open ? '' : each.detail}
              last={i === off.length - 1}
              onPress={() => change(`${each.title} is on my list again.`, each.writes)}
            />
          ))}
        </Card>
      ) : null}

      <T kind="tiny" soft style={{ paddingHorizontal: 4 }}>
        This changes my list and the number of countries. My photos and trips keep their places.
      </T>
    </Screen>
  );
}

function TownRow({ each, when, first, onPress }: { each: MyTown; /** the years I was there */ when: string; first: boolean; onPress: () => void }) {
  const c = useColors();
  const large = useLargeText();
  const also = [when, alsoCalled(each)].filter(Boolean).join('. ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[each.town, also].filter(Boolean).join('. ')}
      accessibilityHint="Opens this town, to change it or take it off"
      onPress={onPress}
      style={({ pressed }) => [styles.town, large ? { flexDirection: 'column', alignItems: 'flex-start', gap: 6 } : null, { borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderTopColor: c.line, opacity: pressed ? 0.6 : 1 }]}
    >
      <View style={[large ? null : { flex: 1 }, { gap: 2 }]}>
        <T>{each.town}</T>
        {also ? (
          <T kind="small" soft>
            {also}
          </T>
        ) : null}
      </View>
      <T style={{ color: c.accent, fontWeight: '600' }}>Change</T>
    </Pressable>
  );
}

const alsoCalled = ({ also }: MyTown): string => (also.length ? `${also.join(', ')} in my photos` : '');

function Field({ label, value, onChange, autoFocus }: { label: string; value: string; onChange: (words: string) => void; autoFocus?: boolean }) {
  const c = useColors();
  return (
    <TextInput
      style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
      value={value}
      onChangeText={onChange}
      placeholder={label}
      placeholderTextColor={c.soft}
      accessibilityLabel={label}
      autoCapitalize="words"
      autoCorrect={false}
      autoFocus={autoFocus}
    />
  );
}

function EditTown({ each, country, first, onSave, onOff, onPart, onCancel }: {
  each: MyTown;
  country: string;
  first: boolean;
  onSave: (form: { town: string; country: string }) => Wrong | null;
  onOff: () => void;
  onPart: () => void;
  onCancel: () => void;
}) {
  const c = useColors();
  const [form, setForm] = useState({ town: each.town, country });
  const [wrong, setWrong] = useState<Wrong | null>(null);
  const change = (part: Partial<typeof form>) => {
    setWrong(null);
    setForm({ ...form, ...part });
  };
  return (
    <View style={{ padding: 16, gap: 10, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderTopColor: c.line }}>
      <T kind="small" soft>
        Town
      </T>
      <Field label="Town" value={form.town} onChange={(town) => change({ town })} />
      <Problem words={wrong?.at === 'town' ? wrong.problem : ''} />
      <T kind="small" soft>
        Country
      </T>
      <Field label={country ? 'Country' : 'Country, if I know it'} value={form.country} onChange={(land) => change({ country: land })} />
      <Problem words={wrong?.at === 'country' ? wrong.problem : ''} />
      <Button title="Save" onPress={() => setWrong(onSave(form))} />
      <Button title={`Take ${each.town} off my list`} kind="outline" onPress={onOff} />
      {each.apart ? <Button title="These are two towns" kind="quiet" onPress={onPart} /> : null}
      <Button title="Cancel" kind="quiet" onPress={onCancel} />
    </View>
  );
}

function RenameLand({ country, onSave, onCancel }: { country: string; onSave: (words: string) => Wrong | null; onCancel: () => void }) {
  const [words, setWords] = useState(country);
  const [wrong, setWrong] = useState<Wrong | null>(null);
  return (
    <Card>
      <T kind="subheading">Change the country’s name</T>
      <Field label="Country" value={words} onChange={(text) => (setWrong(null), setWords(text))} autoFocus />
      <Problem words={wrong?.problem ?? ''} />
      <Button title="Save" onPress={() => setWrong(onSave(words))} />
      <Button title="Cancel" kind="quiet" onPress={onCancel} />
    </Card>
  );
}

function FirstThere({ country, said, onSave, onCancel }: { country: string; said: string; onSave: (form: { year: string; month: string }) => Wrong | null; onCancel: () => void }) {
  const [form, setForm] = useState({ year: said.slice(0, 4), month: said.slice(5, 7).replace(/^0/, '') });
  const [wrong, setWrong] = useState<Wrong | null>(null);
  const change = (part: Partial<typeof form>) => {
    setWrong(null);
    setForm({ ...form, ...part });
  };
  return (
    <Card>
      <T kind="subheading">{`When was I first in ${country}?`}</T>
      <MonthRow label="Month I was first there" month={form.month} onChange={(month) => change({ month })}>
        <YearField label="Year I was first there" value={form.year} onChange={(year) => change({ year })} autoFocus />
      </MonthRow>
      <Problem words={wrong?.problem ?? ''} />
      {said ? (
        <T kind="small" soft>
          With no year here, it goes by my photos and trips.
        </T>
      ) : null}
      <Button title="Save" onPress={() => setWrong(onSave(form))} />
      <Button title="Cancel" kind="quiet" onPress={onCancel} />
    </Card>
  );
}

const EMPTY: BeenForm = { country: '', town: '', year: '', month: '' };
/** The form as one string, the way half-typed words are kept (ui/me/typing.ts). */
const formOf = (words: string, country: string): BeenForm => {
  try {
    return { ...EMPTY, country, ...(JSON.parse(words || '{}') as Partial<BeenForm>) };
  } catch {
    return { ...EMPTY, country };
  }
};

function AddForm({ country, onSave, onCancel }: { country: string; onSave: (form: BeenForm, sure: boolean) => Wrong | null; onCancel?: () => void }) {
  const { source } = useLife();
  const typing = useTyping('countries-typing', country || 'new', '', source === 'sample');
  const [wrong, setWrong] = useState<Wrong | null>(null);
  const form = formOf(typing.words, country);
  const change = (part: Partial<BeenForm>) => {
    setWrong(null);
    typing.setWords(JSON.stringify({ ...form, ...part }));
  };
  const finish = () => {
    typing.done();
    typing.setWords('');
  };
  const save = (sure: boolean) => {
    const problem = onSave(form, sure);
    setWrong(problem);
    if (!problem) finish();
  };
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="place" size={17} />
        <T kind="subheading" style={{ flex: 1 }}>
          {country ? `A town in ${country}` : 'A country or a town I’ve been to'}
        </T>
      </View>
      {country ? null : (
        <>
          <Field label="Country" value={form.country} onChange={(words) => change({ country: words })} />
          <Problem words={wrong?.at === 'country' ? wrong.problem : ''} />
        </>
      )}
      <Field label={country ? 'Town' : 'Town, if I want to add one'} value={form.town} onChange={(words) => change({ town: words })} />
      <Problem words={wrong?.at === 'town' || (country && wrong?.at === 'country') ? wrong.problem : ''} />
      <T kind="small" soft>
        The first time I was there, if I remember
      </T>
      <MonthRow label="Month I was first there" month={form.month} onChange={(month) => change({ month })}>
        <YearField label="Year I was first there" value={form.year} onChange={(year) => change({ year })} />
      </MonthRow>
      <Problem words={wrong?.at === 'year' ? wrong.problem : ''} />
      <Button title="Add it to my list" onPress={() => save(false)} />
      {wrong?.sure ? <Button title="It’s a country, add it" kind="outline" onPress={() => save(true)} /> : null}
      {onCancel ? <Button title="Cancel" kind="quiet" onPress={() => (finish(), onCancel())} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 44 },
  town: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16, paddingVertical: 10 },
});
