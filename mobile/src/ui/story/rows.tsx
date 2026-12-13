// The pieces My story, a year and a month are made of: a row with one picture, a labeled section, one big picture,
// and the way on to the time before and after.

import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Card, Icon, Label, T, Thumb, type IconName } from '../kit';
import { useLife } from '../LifeContext';
import { space, useColors } from '../theme';

/** A small square picture for a row: a photo, or a quiet tile with an icon when there's no photo. */
export function Cover({ id, size = 56, icon = 'note' }: { id: string | null; size?: number; icon?: IconName }) {
  const { photos, source } = useLife();
  const c = useColors();
  if (id) return <Thumb id={id} size={size} radius={14} sample={source === 'sample'} place={photos.get(id)?.place} />;
  return (
    <View style={[styles.blank, { width: size, height: size, backgroundColor: c.field }]}>
      <Icon name={icon} size={size * 0.38} color={c.faint} />
    </View>
  );
}

/**
 * One row on a card: a picture, a title, a short line under it, and an arrow. The whole row opens what it shows.
 * `counts` is a small line under everything, the same on every row of a list ("1 photo · 65 messages").
 */
export function PictureRow({
  cover,
  icon,
  title,
  line,
  extra,
  counts,
  label,
  hint,
  onPress,
  first,
}: {
  cover: string | null;
  icon?: IconName;
  title: string;
  line?: string;
  extra?: string;
  counts?: string;
  label?: string;
  hint?: string;
  onPress: () => void;
  first?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? [title, line, extra, counts].filter(Boolean).join('. ')}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.field : 'transparent' }]}
    >
      <Cover id={cover} icon={icon} />
      <View style={[styles.rowText, { borderTopColor: c.line, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="subheading" style={{ fontSize: 19, lineHeight: 24, fontWeight: '700' }} lines={1}>
            {title}
          </T>
          {line ? (
            <T kind="small" soft lines={2}>
              {line}
            </T>
          ) : null}
          {extra ? (
            <T kind="small" lines={2}>
              {extra}
            </T>
          ) : null}
          {counts ? (
            <T kind="tiny" soft lines={1}>
              {counts}
            </T>
          ) : null}
        </View>
        <Icon name="chevron" size={14} color={c.faint} />
      </View>
    </Pressable>
  );
}

/** Rows together on one white card, like Settings. */
export function RowCard({ children }: { children: ReactNode }) {
  return <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>{children}</Card>;
}

/** A labeled part of a screen: a small heading over a card. */
export function Section({ label, detail, children, tint }: { label: string; detail?: string; children: ReactNode; tint?: 'note' }) {
  const c = useColors();
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 4 }}>
        <View style={{ flex: 1 }}>
          <Label>{label}</Label>
        </View>
        {detail ? (
          <T kind="tiny" style={{ color: c.soft }}>
            {detail}
          </T>
        ) : null}
      </View>
      <Card tint={tint} style={{ gap: 12 }}>
        {children}
      </Card>
    </View>
  );
}

/** One big picture across the screen, with what and where under it. Tap it to see the photo on its own. */
export function BigPicture({ id, caption }: { id: string; caption?: string }) {
  const { photos, source } = useLife();
  const window = useWindowDimensions();
  const c = useColors();
  const width = Math.min(window.width, 700) - space.gutter * 2;
  const photo = photos.get(id);
  return (
    <View style={{ gap: 6 }}>
      <Thumb
        id={id}
        size={width}
        height={Math.round(width * 0.62)}
        radius={space.radius}
        sample={source === 'sample'}
        place={photo?.place}
        onPress={() => router.push({ pathname: '/photo/[id]', params: { id } })}
      />
      {caption ? (
        <T kind="tiny" style={{ color: c.soft, paddingHorizontal: 4 }}>
          {caption}
        </T>
      ) : null}
    </View>
  );
}

/** The way on: the time before and after, as two buttons, and one more line under them (the whole year). */
export function StepLinks({
  before,
  after,
  up,
}: {
  before?: { title: string; go: () => void };
  after?: { title: string; go: () => void };
  up?: { title: string; go: () => void };
}) {
  const c = useColors();
  const step = (item: { title: string; go: () => void } | undefined, side: 'before' | 'after') =>
    item ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${side === 'before' ? 'Before' : 'After'}: ${item.title}`}
        onPress={item.go}
        style={({ pressed }) => [styles.step, { backgroundColor: c.card, boxShadow: c.shadow, borderColor: c.border, opacity: pressed ? 0.8 : 1 }]}
      >
        {side === 'before' ? (
          <View style={{ transform: [{ scaleX: -1 }] }}>
            <Icon name="chevron" size={14} color={c.accent} />
          </View>
        ) : null}
        <T kind="subheading" style={{ color: c.accent, flexShrink: 1, textAlign: side === 'before' ? 'left' : 'right' }} lines={1}>
          {item.title}
        </T>
        {side === 'after' ? <Icon name="chevron" size={14} color={c.accent} /> : null}
      </Pressable>
    ) : (
      <View style={{ flex: 1 }} />
    );
  return (
    <View style={{ gap: 10, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {step(before, 'before')}
        {step(after, 'after')}
      </View>
      {up ? (
        <Pressable accessibilityRole="button" onPress={up.go} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 6 }}>
          <T kind="small" style={{ color: c.accent, fontWeight: '600' }}>
            {up.title}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { borderRadius: 14, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 14 },
  rowText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 14, minHeight: 80 },
  step: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
});
