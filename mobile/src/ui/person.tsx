// The parts of People and a person's page: headings a screen reader knows are headings, our messages by year as bars,
// our busiest months (each opens on a tap), and my last answers to them with the message each answered.

import { StyleSheet, View } from 'react-native';

import { count, monthTitle, thousands, when } from '../core/dates.ts';
import { answeredLine } from '../core/person.ts';
import type { Pair } from '../core/twin.ts';
import { goTo } from './go';
import { Group, Heading, Row, T, Title } from './kit';
import { Text } from './text';
import { type, useColors } from './theme';

/**
 * A heading over a part of People or a person's page that a screen reader knows is a heading, and says with its count's
 * noun (`label`: "Everyone, 6 people") instead of a bare number.
 */
export function SectionHeading({ title, detail, label }: { title: string; detail?: string; label?: string }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={label ?? title}>
      <Heading title={title} detail={detail} />
    </View>
  );
}

/** A screen's big title that a screen reader knows is a heading, with the line under it said on its own. */
export function TitleHeading({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 2, marginBottom: 2 }}>
      <View accessible accessibilityRole="header" accessibilityLabel={title}>
        <Title title={title} />
      </View>
      {sub ? (
        <T kind="small" soft>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

/**
 * One row a year: the year, a bar as long as that year's share, and the count. The rows only show: a year's page is
 * about my whole year, not about the two of us, so a tap there would promise what it doesn't open. The year has its own
 * width, so at large text it stays whole and the bar takes what's left.
 */
export function YearBars({ years }: { years: { year: string; messages: number }[] }) {
  const c = useColors();
  const most = Math.max(1, ...years.map((y) => y.messages));
  return (
    <Group>
      {years.map(({ year, messages }, i) => (
        <View
          key={year}
          accessible
          accessibilityLabel={`${year}, ${messages ? count(messages, 'message') : 'no messages'}`}
          style={[styles.year, { borderBottomWidth: i === years.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
        >
          <T kind="subheading">{year}</T>
          <View style={{ flex: 1, minWidth: 24, height: 8, borderRadius: 4, backgroundColor: c.field, overflow: 'hidden' }}>
            {messages ? <View style={{ width: `${Math.max(3, (messages / most) * 100)}%`, height: '100%', borderRadius: 4, backgroundColor: c.accent }} /> : null}
          </View>
          <T kind="small" soft style={{ minWidth: 52, textAlign: 'right' }}>
            {messages ? thousands(messages) : 'none'}
          </T>
        </View>
      ))}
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
          onPress={() => goTo(`/month/${month}`)}
          last={i === months.length - 1}
        />
      ))}
    </Group>
  );
}

/** My answers, each with its day on top, my words as the main line and what they wrote, smaller, under it. `first` is
 * the name the page calls them by. */
export function Replies({ found, first }: { found: Pair[]; first?: string }) {
  const c = useColors();
  return (
    <Group>
      {found.map((pair, i) => (
        <View
          key={`${pair.day}${i}`}
          accessible
          accessibilityLabel={`${when(pair.day)}. I answered: ${pair.reply}. ${answeredLine(pair, first)}`}
          style={[styles.reply, { borderBottomWidth: i === found.length - 1 ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.line }]}
        >
          <T kind="small" style={{ fontWeight: '600' }}>
            {when(pair.day)}
          </T>
          <Text selectable style={[type.body, { color: c.ink }]}>
            {pair.reply}
          </Text>
          <T kind="small" soft>
            {answeredLine(pair, first)}
          </T>
        </View>
      ))}
    </Group>
  );
}

const styles = StyleSheet.create({
  year: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 12, marginLeft: 16, paddingRight: 16 },
  reply: { marginHorizontal: 16, paddingVertical: 12, gap: 3 },
});
