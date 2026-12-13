// The parts of a person's page: our messages by year as bars, our busiest months, and my latest replies to them with
// the message before each. Every year and month opens on a tap.

import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { count, monthTitle, thousands, when } from '../core/dates.ts';
import type { Pair } from '../core/twin.ts';
import { Group, Icon, Row, T } from './kit';
import { type, useColors } from './theme';

/** One row a year: the year, a bar as long as that year's share, and the count. A year with messages opens it. */
export function YearBars({ years }: { years: { year: string; messages: number }[] }) {
  const c = useColors();
  const most = Math.max(1, ...years.map((y) => y.messages));
  return (
    <Group>
      {years.map(({ year, messages }, i) => {
        const body = (
          <View style={[styles.year, { borderBottomWidth: i === years.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
            <T kind="subheading" style={{ width: 52 }}>
              {year}
            </T>
            <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c.field, overflow: 'hidden' }}>
              {messages ? <View style={{ width: `${Math.max(3, (messages / most) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: c.accent }} /> : null}
            </View>
            <T kind="small" soft style={{ minWidth: 52, textAlign: 'right' }}>
              {messages ? thousands(messages) : 'none'}
            </T>
            <View style={{ width: 14 }}>{messages ? <Icon name="chevron" size={14} color={c.faint} /> : null}</View>
          </View>
        );
        if (!messages) return <View key={year} accessible accessibilityLabel={`${year}, no messages`}>{body}</View>;
        return (
          <Pressable
            key={year}
            accessibilityRole="button"
            accessibilityLabel={`${year}, ${count(messages, 'message')}`}
            accessibilityHint="Opens that year"
            onPress={() => router.push(`/year/${year}`)}
            style={({ pressed }) => ({ backgroundColor: pressed ? c.field : 'transparent' })}
          >
            {body}
          </Pressable>
        );
      })}
    </Group>
  );
}

/** Our busiest months, most first; each opens that month. */
export function MonthRows({ months }: { months: { month: string; messages: number }[] }) {
  return (
    <Group>
      {months.map(({ month, messages }, i) => (
        <Row
          key={month}
          title={monthTitle(month)}
          icon="calendar"
          tint="calendar"
          right={
            <T kind="small" soft>
              {count(messages, 'message')}
            </T>
          }
          onPress={() => router.push(`/month/${month}`)}
          last={i === months.length - 1}
        />
      ))}
    </Group>
  );
}

/** What they wrote, what I answered, and the day, as Ask shows my past replies. */
export function Replies({ found }: { found: Pair[] }) {
  const c = useColors();
  return (
    <Group>
      {found.map((pair, i) => (
        <View
          key={`${pair.day}${i}`}
          accessible
          accessibilityLabel={`${pair.person} wrote: ${pair.said}. I answered: ${pair.reply}. ${when(pair.day)}`}
          style={[styles.reply, { borderBottomWidth: i === found.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
        >
          <T kind="small" soft>{`${pair.person} → me: ${pair.said.replace(/\n/g, ' ')}`}</T>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {pair.reply}
          </Text>
          <T kind="tiny" soft>{`me → ${pair.person}, ${when(pair.day)}`}</T>
        </View>
      ))}
    </Group>
  );
}

const styles = StyleSheet.create({
  year: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, marginLeft: 16, paddingRight: 16 },
  reply: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
});
