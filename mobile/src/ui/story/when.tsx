// The fields that say when, for a home and for a show or a book: a year, and a month if I know it. The months wait
// behind "Add the month", so nothing on the screen moves while I type a year.

import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { MONTH_CHOICES } from '../../core/when.ts';
import { T, useFieldWidth } from '../kit';
import { Choice, Choices } from '../me/parts';
import { useColors } from '../theme';

/** A year, four digits. */
export function YearField({ value, onChange, label, autoFocus }: { value: string; onChange: (year: string) => void; label: string; autoFocus?: boolean }) {
  const c = useColors();
  const wide = useFieldWidth(100);
  return (
    <TextInput
      style={[styles.field, { backgroundColor: c.field, borderWidth: 1, borderColor: c.soft, color: c.ink }, wide]}
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, 4))}
      keyboardType="number-pad"
      placeholder="Year"
      placeholderTextColor={c.soft}
      accessibilityLabel={label}
      autoFocus={autoFocus}
    />
  );
}

/** `year` and whatever else stands in its row, then the month: a chip that opens the twelve, and says the one I chose. */
export function MonthRow({ month, onChange, children, label }: { month: string; onChange: (month: string) => void; children: ReactNode; label: string }) {
  const [open, setOpen] = useState(false);
  const chosen = MONTH_CHOICES.find((one) => one.value === month)?.name;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {children}
        <Choice
          title={chosen ?? 'Add the month'}
          label={chosen ? `${label}: ${chosen}. Change it` : `${label}: add the month, if I know it`}
          onPress={() => setOpen(!open)}
        />
      </View>
      {open ? (
        <Choices pick>
          <Choice title="Don't know" label={`${label}: don't know`} on={!month} onPress={() => (onChange(''), setOpen(false))} />
          {MONTH_CHOICES.map(({ name, value }) => (
            <Choice key={name} title={name} label={`${label}: ${name}`} on={month === value} onPress={() => (onChange(value), setOpen(false))} />
          ))}
        </Choices>
      ) : null}
    </View>
  );
}

/** What is wrong with a field, right under it, said at once by a screen reader. */
export function Problem({ words }: { words: string }) {
  const c = useColors();
  if (!words) return null;
  return (
    <View accessible accessibilityRole="alert" accessibilityLiveRegion="polite">
      <T kind="small" style={{ color: c.bad }}>
        {words}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 17, minHeight: 44 },
});
