// Date unknown: the shows I watched and the books I read when nothing says which day or year. A list to look through and
// search, and nothing else: these belong to no month, so they show here and in Ask, not in my years. Opened from My
// story, under the years, and from a line in Ask (/undated?find=<title>).

import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { count } from '../../../core/dates.ts';
import { findUndated, undatedItems, type Undated } from '../../../core/undated.ts';
import { Button, Card, Icon, Screen, T } from '../../../ui/kit';
import { useLife } from '../../../ui/LifeContext';
import { FindField, Section } from '../../../ui/me/parts';
import { useColors } from '../../../ui/theme';

const FEW = 20; // titles of a kind shown before "Show all"

export default function DateUnknown() {
  const { files } = useLife();
  const { find } = useLocalSearchParams<{ find?: string }>();
  const [query, setQuery] = useState(find ?? '');
  const all = useMemo(() => undatedItems(files), [files]);
  const shown = useMemo(() => findUndated(all, query), [all, query]);
  const shows = shown.filter((item) => item.kind === 'show');
  const books = shown.filter((item) => item.kind === 'book');
  return (
    <Screen padTop={false}>
      <T kind="small" soft>
        I watched or read these, but nothing says when. They aren&apos;t in my years.
      </T>
      {all.length > 10 || find ? <FindField value={query} onChange={setQuery} placeholder="Find a title" /> : null}
      <Titles title="Shows" items={shows} one="show" />
      <Titles title="Books" items={books} one="book" />
      {shown.length ? null : (
        <Card>
          <T kind="small">{all.length ? 'No title like that here.' : 'Nothing here. Everything I watched and read has a date.'}</T>
        </Card>
      )}
    </Screen>
  );
}

function Titles({ title, items, one }: { title: string; items: Undated[]; one: string }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const rows = open ? items : items.slice(0, FEW);
  return (
    <>
      <Section>{title}</Section>
      <Card style={{ gap: 0, paddingVertical: 6 }}>
        {rows.map((item, i) => (
          <View
            key={`${item.title}${item.detail}`}
            accessible
            accessibilityLabel={item.detail ? `${item.title}, ${item.detail}` : item.title}
            style={[styles.title, { borderBottomWidth: i === rows.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
          >
            <Icon name={item.kind === 'show' ? 'watch' : 'book'} size={18} color={c.soft} />
            <View style={{ flex: 1, gap: 1 }}>
              <T>{item.title}</T>
              {item.detail ? (
                <T kind="tiny" soft>
                  {item.detail}
                </T>
              ) : null}
            </View>
          </View>
        ))}
      </Card>
      {items.length > FEW ? (
        <Button title={open ? 'Show fewer' : `Show all ${count(items.length, one)}`} kind="quiet" onPress={() => setOpen(!open)} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  title: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
});
