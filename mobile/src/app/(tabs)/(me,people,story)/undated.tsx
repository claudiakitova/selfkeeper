// Date unknown: the shows I watched and the books I read when nothing says which day or year. A tap on one opens a
// small form right there to say when: a year is enough, a second year when I'm not sure, a month if I know it, and a
// line of my own. Then it leaves this list, shows in that year in My story, and the next one opens in its place, so a
// long list goes quickly. "I don't remember" puts it at the end of the page, and My story no longer counts it. What I said is listed at the end, to change or take back. Opened from My story, under the
// years, from a year or a month that shows one, and from a line in Ask (/undated?find=<title>).

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { mineKey } from '../../../core/mine.ts';
import { dontKnow, findUndated, NOT_KNOWN, saidItems, undatedItems, type Undated } from '../../../core/undated.ts';
import { keptWhen, saidWhen, whenForm, whenFormOf, whenFormText, whenSaid, type When, type WhenForm } from '../../../core/when.ts';
import { Button, Card, Icon, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, Section, useLargeText } from '../../../ui/me/parts';
import { useTyping } from '../../../ui/me/typing';
import { More } from '../../../ui/story/more';
import { MonthRow, Problem, YearField } from '../../../ui/story/when';
import { useColors } from '../../../ui/theme';

const FEW = 20; // titles of a kind shown before "Show more"
const keyOf = (item: Undated) => mineKey.when(item.kind, item.title);

type Row = { item: Undated; when: When | null };

export default function DateUnknown() {
  const { files, mine } = useLife();
  const { find } = useLocalSearchParams<{ find?: string }>();
  const [query, setQuery] = useState(find ?? '');
  const [open, setOpen] = useState<string | null>(null); // the one I'm saying when about
  const all = useMemo(() => undatedItems(files, mine), [files, mine]);
  const said = useMemo(() => saidItems(files, mine), [files, mine]);
  const shown = useMemo(() => findUndated(all, query), [all, query]);
  const found = useMemo(() => {
    const titles = new Set(findUndated(said.map((one) => one.item), query));
    return said.filter((one) => titles.has(one.item));
  }, [said, query]);
  const rows = (kind: Undated['kind']): Row[] => shown.filter((item) => item.kind === kind && !dontKnow(mine, item)).map((item) => ({ item, when: null }));
  const nothing = !shown.length && !found.length;
  return (
    <>
      <Screen padTop={false}>
        {all.length ? (
          <T kind="small" soft>
            I watched or read these, but nothing says when. If I remember, even roughly, I can say it here.
          </T>
        ) : null}
        {all.length + said.length > 10 || find ? <FindField value={query} onChange={setQuery} placeholder="Find a title" /> : null}
        <Titles title="Shows" rows={rows('show')} open={open} setOpen={setOpen} />
        <Titles title="Books" rows={rows('book')} open={open} setOpen={setOpen} />
        <Titles title="I don’t remember when" rows={shown.filter((item) => dontKnow(mine, item)).map((item) => ({ item, when: null }))} open={open} setOpen={setOpen} />
        <Titles title="I said when" rows={found} open={open} setOpen={setOpen} />
        {nothing ? (
          <Card>
            <T kind="small">{all.length || said.length ? 'No title like that here.' : 'Nothing here. Everything I watched and read has a date.'}</T>
          </Card>
        ) : null}
      </Screen>
    </>
  );
}

function Titles({ title, rows, open, setOpen }: { title: string; rows: Row[]; open: string | null; setOpen: (key: string | null) => void }) {
  const c = useColors();
  const large = useLargeText(); // "Say when" goes under the title then, so the title keeps its words whole
  if (!rows.length) return null;
  /** After one is kept, the one under it opens in its place, unless I'm only changing one. */
  const next = (i: number) => (rows[i].when ? null : rows[i + 1] ? keyOf(rows[i + 1].item) : null);
  return (
    <>
      <Section>{title}</Section>
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        <More items={rows} first={FEW}>
          {({ item, when }, i) => {
            const key = keyOf(item);
            const on = open === key;
            const under = [when ? whenSaid(when) : '', when?.line || item.detail].filter(Boolean).join(' · ');
            const link = on ? null : (
              <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
                {when ? 'Change' : 'Say when'}
              </T>
            );
            return (
              <View key={`${key}${item.detail}`} style={{ borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: c.line }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={under ? `${item.title}, ${under}` : item.title}
                  accessibilityHint={when ? 'Opens it, to change when' : 'Opens it, to say when'}
                  accessibilityState={{ expanded: on }}
                  onPress={() => setOpen(on ? null : key)}
                  style={({ pressed }) => [styles.title, { minHeight: 48, opacity: pressed ? 0.6 : 1 }]}
                >
                  <Icon name={item.kind === 'show' ? 'watch' : 'book'} size={18} color={c.soft} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <T>{item.title}</T>
                    {under ? (
                      <T kind="tiny" soft>
                        {under}
                      </T>
                    ) : null}
                    {large ? link : null}
                  </View>
                  {large ? null : link}
                </Pressable>
                {on ? <SayWhen key={key} item={item} was={when} onDone={(kept) => setOpen(kept ? next(i) : null)} /> : null}
              </View>
            );
          }}
        </More>
      </Card>
    </>
  );
}

/** When I watched or read one of them. `was` is what I said before. */
function SayWhen({ item, was, onDone }: { item: Undated; was: When | null; onDone: (kept: boolean) => void }) {
  const { mine, setMine, source, today } = useLife();
  const c = useColors();
  const key = keyOf(item);
  // what I type is kept if I leave before saving, and is there when I open this one again (ui/me/typing.ts)
  const typing = useTyping('when-typing', key, whenFormText(whenForm(was)), source === 'sample');
  const form = whenFormOf(typing.words);
  const [problem, setProblem] = useState('');
  const change = (part: Partial<WhenForm>) => {
    setProblem(''); // what was wrong is being fixed
    typing.setWords(whenFormText({ ...form, ...part }));
  };
  const keep = () => {
    const told = saidWhen(form, today, was);
    if ('problem' in told) return setProblem(told.problem);
    typing.done();
    setMine(key, keptWhen(told.when));
    AccessibilityInfo.announceForAccessibility(`Kept. ${item.title}, ${whenSaid(told.when)}.`);
    onDone(true);
  };
  const leave = () => {
    typing.done();
    onDone(false);
  };
  return (
    <View style={styles.form}>
      <T kind="small" soft>
        {item.kind === 'show' ? 'The year I watched it. Two years if I’m not sure.' : 'The year I read it. Two years if I’m not sure.'}
      </T>
      <MonthRow label="Month" month={form.until ? '' : form.month} onChange={(month) => change({ month, until: '' })}>
        <YearField label="Year" value={form.from} onChange={(from) => change({ from })} autoFocus />
        <T kind="small" soft>
          to
        </T>
        <YearField label="To the year, if I’m not sure" value={form.until} onChange={(until) => change({ until })} />
      </MonthRow>
      <TextInput
        style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }]}
        value={form.line}
        onChangeText={(line) => change({ line })}
        placeholder="A few words of my own, if I want"
        placeholderTextColor={c.soft}
        returnKeyType="done"
        onSubmitEditing={keep}
        accessibilityLabel="A few words of my own, if I want"
      />
      <Problem words={problem} />
      <Button title="Save" onPress={keep} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 }}>
        <Button title="Not now" kind="quiet" onPress={leave} />
        {was || dontKnow(mine, item) ? null : (
          <Button
            title="I don’t remember"
            kind="quiet"
            onPress={() => {
              typing.done();
              setMine(key, NOT_KNOWN);
              onDone(true);
            }}
          />
        )}
        {was ? (
          <Button
            title="Take it back"
            kind="quiet"
            onPress={() => {
              setMine(key, null);
              leave();
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  form: { gap: 12, paddingBottom: 14 },
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 44 },
});
