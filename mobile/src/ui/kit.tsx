// The few building blocks every screen uses: text, cards, buttons, rows, icons, chips and photo thumbnails.

import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { Children, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type HostInstance,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { photoUri } from '../data/photos';
import { InTab } from './tabs';
import { hue as hues, jitter, mostTimes, personColor, postcard, space, type, useColors, type Hue } from './theme';

type Kind = keyof typeof type;

/**
 * Android 15 and later counts how far a last letter sticks out when it breaks lines, but the width given to the words
 * doesn't, so "Add to my digital self" lost "self" and "Start the clock" lost "clock". A space that can't break, after
 * the letter, makes the room. In Android's font these are f, k and letters with an accent, and in italics nearly all.
 */
const sticksOut = (words: string, italic: boolean) => /(?:[fkк]|\p{M})$/iu.test(words.normalize('NFD')) || (italic && /[\p{L}\p{N}”’"?!)]$/u.test(words));
export function whole(words: ReactNode, italic = false): ReactNode {
  if (Platform.OS !== 'android') return words;
  if (typeof words === 'string') return sticksOut(words, italic) ? `${words}\u00A0` : words;
  if (!Array.isArray(words)) return words;
  const all = Children.toArray(words);
  const last = all.at(-1);
  return typeof last === 'string' && sticksOut(last, italic) ? [...all.slice(0, -1), `${last}\u00A0`] : words;
}

export function T({
  kind = 'body',
  soft,
  style,
  children,
  lines,
  header,
  most = 9,
}: {
  kind?: Kind;
  soft?: boolean;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  lines?: number;
  /** how many times their size the words may grow, where there is less than the whole width for them */
  most?: number;
  /** a heading: a screen reader can jump from one to the next */
  header?: boolean;
}) {
  const c = useColors();
  return (
    <Text
      accessibilityRole={header ? 'header' : undefined}
      numberOfLines={lines}
      maxFontSizeMultiplier={Math.min(most, mostTimes(kind, StyleSheet.flatten(style)?.fontSize))}
      style={[type[kind], { color: soft ? c.soft : c.ink }, style]}
    >
      {whole(children, StyleSheet.flatten(style)?.fontStyle === 'italic')}
    </Text>
  );
}

/** What says that somebody here is made up: in italics, so that it isn't read as a line of my own. */
export function MadeUp({ kind = 'small', children }: { kind?: Kind; children: ReactNode }) {
  return (
    <T kind={kind} soft style={{ fontStyle: 'italic' }}>
      {children}
    </T>
  );
}

/**
 * Android can draw the keyboard over the app, so a field low on a screen would be typed in unseen. This is how much of
 * the scrolling area the keyboard covers: the area ends above it, and Android then scrolls the field into view. It's
 * measured again when the area's size changes, because some Android versions shrink the window themselves. On an iPhone
 * the scroll view does this itself (`Screen`), and Ask, whose field is not in one, has its own way (ui/ask/above.tsx).
 */
function useKeyboardCover() {
  const area = useRef<HostInstance>(null);
  const top = useRef<number | null>(null); // where the keyboard starts, while it's up
  const [cover, setCover] = useState(0);
  const measure = useCallback(() => {
    if (top.current === null) return setCover(0);
    area.current?.measureInWindow((_x, y, _width, height) =>
      setCover(top.current === null ? 0 : Math.max(0, y + height - top.current)),
    );
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const shown = Keyboard.addListener('keyboardDidShow', (e) => {
      top.current = e.endCoordinates.screenY;
      measure();
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      top.current = null;
      measure();
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [measure]);
  return { area, cover, measure };
}

/**
 * A screen that scrolls. A tab's screen sits above the tab bar: on an iPhone the system makes room for the status bar
 * and the tab bar, on Android the tab bar already does, so only the top is padded here.
 */
/** `scroller`: for a page that takes me to a place on it. */
export function Screen({ children, padTop = true, tab = false, scroller }: { children: ReactNode; padTop?: boolean; tab?: boolean; scroller?: Ref<ScrollViewInstance> }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === 'ios';
  const android = Platform.OS === 'android';
  // In a browser the tabs float over the top of the page instead.
  const inTab = useContext(InTab); // a screen opened inside a tab: the tab bar is under it too
  // In a browser the tabs float over the top of the page, and the tabs' stack leaves room for them.
  const top = tab ? (ios || Platform.OS === 'web' ? 8 : insets.top + 8) : padTop ? insets.top + 12 : 12;
  const bottom = tab || inTab ? 36 : insets.bottom + 40;
  const { area, cover, measure } = useKeyboardCover();
  const scroll = (
    <ScrollView
      ref={scroller}
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: top, paddingBottom: bottom, gap: space.gap }}
      contentInsetAdjustmentBehavior={(tab || inTab) && ios ? 'automatic' : 'never'}
      // a button pressed while the keyboard is up works on the first tap, instead of only closing the keyboard
      keyboardShouldPersistTaps="handled"
      // an iPhone ends the page above the keyboard and brings the field I type in up to it. React Native then puts the
      // page where it was, and at the top of a tab it would stop under the clock if it weren't allowed past the edge
      automaticallyAdjustKeyboardInsets={ios}
      scrollToOverflowEnabled={ios}
    >
      {children}
    </ScrollView>
  );
  if (!android) return scroll; // on an iPhone the scroll view itself has to be the screen, for the tab bar's insets
  return (
    <View ref={area} collapsable={false} onLayout={measure} style={{ flex: 1, backgroundColor: c.bg, paddingBottom: cover }}>
      {scroll}
      {/* A page without a header scrolls under the clock, which Android draws straight over the words. */}
      {tab || padTop ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: c.bg }} /> : null}
    </View>
  );
}

/** A sentence that Ask says too, as a header or as the one line under it: without its period (tests/headers.test.ts). */
export const asHeader = (sentence: string): string => sentence.replace(/(?<!\.)\.$/u, '');
/** The one line under a title that may also be a paragraph: only one sentence loses its period. */
export const asLine = (text: string): string => (/[.!?…]["”’')]*\s+\S/u.test(text) ? text : asHeader(text));

/** A tab's big title, a line under it, and room for one button on the right. */
export function Title({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <View style={{ gap: 2, marginBottom: 2 }}>
      <View style={styles.title}>
        <T kind="title" header style={{ flex: 1 }} lines={2}>
          {title}
        </T>
        {children}
      </View>
      {sub ? (
        <T kind="small" soft>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

/** A heading over a part of a screen, with a short word on the right if there's more to say. */
export function Heading({ title, detail, label, children }: { title: string; detail?: string; label?: string; children?: ReactNode }) {
  // `label` is what a screen reader says for the whole heading, so a bare "6" on the right is heard with its noun
  return (
    <View style={styles.heading} accessible={label ? true : undefined} accessibilityRole={label ? 'header' : undefined} accessibilityLabel={label}>
      <T kind="heading" header={!label} style={{ flex: 1 }}>
        {title}
      </T>
      {detail ? (
        <T kind="small" soft>
          {detail}
        </T>
      ) : null}
      {children}
    </View>
  );
}

/** A small heading over a group of things, like "Trips". */
export function Label({ children, color }: { children: string; color?: string }) {
  return (
    <T kind="tiny" soft header style={[{ fontWeight: '600' }, color ? { color } : null]}>
      {children}
    </T>
  );
}

/** How wide a short field is, like the one for a year: wider when the phone's text is large, or its digits are cut off. */
export const useFieldWidth = (width: number) => ({ width: width * Math.max(1, useWindowDimensions().fontScale), maxWidth: '100%' as const });

/** The terracotta button with rounded ends, for the one thing a screen asks you to do. */
export function Pill({ title, onPress, label, icon }: { title: string; onPress: () => void; label?: string; icon?: IconName }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.pill, { backgroundColor: c.accent, opacity: pressed ? 0.75 : 1 }]}
    >
      {icon ? <Icon name={icon} size={15} color={c.onAccent} /> : null}
      <Text style={[type.small, { color: c.onAccent, fontWeight: '700' }]}>{whole(title)}</Text>
    </Pressable>
  );
}

export function Card({
  children,
  style,
  tint,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tint?: 'note' | 'accent';
}) {
  const c = useColors();
  const background = tint === 'note' ? c.note : tint === 'accent' ? c.accentSoft : c.card;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: background, borderColor: tint ? 'transparent' : c.border, boxShadow: tint ? 'none' : c.shadow },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** A card you can tap: the whole of it opens something. */
export function TapCard({
  children,
  onPress,
  label,
  hint,
  style,
}: {
  children: ReactNode;
  onPress: () => void;
  label?: string;
  hint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderColor: c.border, boxShadow: c.shadow, transform: [{ scale: pressed ? 0.985 : 1 }] },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

/** A tap that comes sooner than this after a button appeared was meant for what stood there before: the second one of a
 * double tap on "Keep it" landed on "It happened". */
const JUST_HERE = 350;

export function Button({
  title,
  label,
  onPress,
  kind = 'primary',
  disabled,
  icon,
}: {
  title: string;
  /** what a screen reader says instead, when two buttons on a page have the same words: "Remove The dentist" */
  label?: string;
  onPress: () => void;
  /** `outline` has an edge that shows on any card, in light and dark */
  kind?: 'primary' | 'plain' | 'outline' | 'quiet';
  disabled?: boolean;
  icon?: IconName;
}) {
  const c = useColors();
  const primary = kind === 'primary';
  const quiet = kind === 'quiet';
  // a button that can't be pressed is plain with gray words: still readable, never mistaken for the main one
  const color = disabled ? c.soft : primary ? c.onAccent : quiet ? c.accent : c.ink;
  const since = useRef(0);
  useEffect(() => {
    since.current = Date.now();
  }, []);
  const word = !/\s/u.test(title.trim()); // one word gets smaller when it doesn't fit, instead of breaking: "Ne-xt"
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (Date.now() - since.current >= JUST_HERE) onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        quiet
          ? { paddingHorizontal: 0, paddingVertical: 11, minHeight: 44, alignSelf: 'flex-start' }
          : kind === 'outline'
            ? { borderWidth: 1.5, borderColor: c.soft }
            : { backgroundColor: primary && !disabled ? c.accent : c.field },
        { opacity: pressed ? 0.75 : 1 },
      ]}
    >
      {icon ? <Icon name={icon} size={17} color={color} /> : null}
      <Text numberOfLines={word ? 1 : undefined} adjustsFontSizeToFit={word} minimumFontScale={0.4} style={[type.subheading, { color, textAlign: quiet ? 'left' : 'center', flexShrink: 1 }]}>
        {whole(title)}
      </Text>
    </Pressable>
  );
}

/** Counts one to a line in two columns ("242 photos", "5 Telegram chats"): easier to take in than one long sentence. */
export function Counts({ items }: { items: string[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>
      {items.map((item) => (
        <T key={item} kind="small" style={{ width: '50%', paddingRight: 8 }}>
          {item}
        </T>
      ))}
    </View>
  );
}

/** A group of rows on one card, like the iPhone's Settings. */
export function Group({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Card style={[{ paddingVertical: 4, paddingHorizontal: 0, gap: 0 }, style]}>{children}</Card>;
}

/** One line in a group: a colored icon, words, and an arrow when it opens something. */
export function Row({
  title,
  detail,
  icon,
  face,
  tint,
  onPress,
  last,
  right,
  arrow = true,
  danger,
}: {
  title: string;
  detail?: string;
  /** a person: their own circle instead of a sign */
  face?: string;
  icon?: IconName;
  tint?: Hue;
  onPress?: () => void;
  last?: boolean;
  right?: ReactNode;
  /** false when `right` says already what a tap does */
  arrow?: boolean;
  danger?: boolean;
}) {
  const c = useColors();
  const body = (
    <View style={styles.row}>
      {face ? <Avatar name={face} size={30} /> : icon ? <IconTile name={icon} tint={tint ?? 'plain'} /> : null}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 13,
          borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: c.line,
        }}
      >
        <View style={{ flex: 1, gap: 1 }}>
          <T kind="body" style={danger ? { color: c.bad } : null}>
            {title}
          </T>
          {detail ? (
            <T kind="tiny" soft>
              {detail}
            </T>
          ) : null}
        </View>
        {right}
        {onPress && arrow ? <Icon name="chevron" size={14} color={c.faint} /> : null}
      </View>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? c.field : 'transparent' })}>
      {body}
    </Pressable>
  );
}

export function Chip({ title, on, onPress }: { title: string; on?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      hitSlop={4}
      style={[styles.chip, { backgroundColor: on ? c.accent : c.field }]}
    >
      {on ? <Icon name="check" size={13} color={c.onAccent} /> : null}
      <Text style={[type.small, { flexShrink: 1, color: on ? c.onAccent : c.ink, fontWeight: on ? '700' : '500' }]}>{whole(title)}</Text>
    </Pressable>
  );
}

/** Two or three choices side by side, one of them on, like the iPhone's segmented control. The one that's on has a
 * check mark besides its fill and is spoken as chosen; each is a fingertip tall to the touch; and when the words are
 * too large for one line, the choices go onto a second one instead of being cut. */
export function Segmented<V extends string | boolean>({
  options,
  value,
  onChange,
}: {
  options: { title: string; value: V }[];
  value: V;
  onChange: (value: V) => void;
}) {
  const c = useColors();
  return (
    <View accessibilityRole="radiogroup" style={[styles.segments, { backgroundColor: c.field }]}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.title}
            accessibilityState={{ checked: on, selected: on }}
            onPress={() => onChange(option.value)}
            hitSlop={{ top: 6, bottom: 6 }}
            style={[styles.segment, { flexGrow: 1 }, on && { backgroundColor: c.card, boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.12)' }]}
          >
            {on ? <Icon name="check" size={11} color={c.ink} /> : null}
            <Text style={[type.tiny, { color: c.ink, fontWeight: on ? '700' : '500', flexShrink: 1, textAlign: 'center' }]}>{whole(option.title)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const ICONS = {
  place: { ios: 'mappin.and.ellipse', android: 'location_on' },
  home: { ios: 'house.fill', android: 'home' },
  people: { ios: 'person.2.fill', android: 'group' },
  person: { ios: 'person.fill', android: 'person' },
  message: { ios: 'bubble.left.and.bubble.right.fill', android: 'forum' },
  music: { ios: 'music.note', android: 'music_note' },
  book: { ios: 'book.fill', android: 'menu_book' },
  trip: { ios: 'airplane', android: 'flight' },
  note: { ios: 'pencil', android: 'edit' },
  photo: { ios: 'photo.on.rectangle', android: 'photo_library' },
  calendar: { ios: 'calendar', android: 'calendar_month' },
  cake: { ios: 'birthday.cake.fill', android: 'cake' },
  post: { ios: 'text.bubble.fill', android: 'chat' },
  watch: { ios: 'tv.fill', android: 'tv' },
  time: { ios: 'clock.fill', android: 'schedule' },
  mood: { ios: 'face.smiling', android: 'mood' },
  work: { ios: 'briefcase.fill', android: 'work' },
  search: { ios: 'magnifyingglass', android: 'search' },
  ai: { ios: 'sparkles', android: 'auto_awesome' },
  diary: { ios: 'book.closed.fill', android: 'book' },
  cycle: { ios: 'drop.fill', android: 'water_drop' },
  visited: { ios: 'figure.walk', android: 'directions_walk' },
  plus: { ios: 'plus', android: 'add' },
  chevron: { ios: 'chevron.right', android: 'chevron_right' },
  lock: { ios: 'lock.fill', android: 'lock' },
  map: { ios: 'map.fill', android: 'map' },
  restart: { ios: 'arrow.counterclockwise', android: 'restart_alt' },
  warning: { ios: 'exclamationmark.triangle.fill', android: 'warning' },
  trash: { ios: 'trash.fill', android: 'delete' },
  download: { ios: 'tray.and.arrow.down.fill', android: 'download' },
  code: { ios: 'chevron.left.forwardslash.chevron.right', android: 'code' },
  mail: { ios: 'envelope.fill', android: 'mail' },
  moon: { ios: 'moon.fill', android: 'dark_mode' },
  gear: { ios: 'gearshape', android: 'settings' },
  star: { ios: 'star.fill', android: 'star' },
  globe: { ios: 'globe.europe.africa.fill', android: 'public' },
  camera: { ios: 'camera.fill', android: 'photo_camera' },
  refresh: { ios: 'arrow.clockwise', android: 'refresh' },
  phone: { ios: 'phone.fill', android: 'call' },
  heart: { ios: 'heart.fill', android: 'favorite' },
  past: { ios: 'clock.arrow.circlepath', android: 'history' },
  sun: { ios: 'sun.max.fill', android: 'wb_sunny' },
  archive: { ios: 'archivebox.fill', android: 'inventory_2' },
  info: { ios: 'info.circle.fill', android: 'info' },
  mic: { ios: 'mic.fill', android: 'mic' },
  stop: { ios: 'stop.fill', android: 'stop' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  send: { ios: 'arrow.up', android: 'arrow_upward' },
  close: { ios: 'xmark', android: 'close' },
  check: { ios: 'checkmark', android: 'check' },
  bell: { ios: 'bell.fill', android: 'notifications' },
} as const;
export type IconName = keyof typeof ICONS;

/** An icon from the phone's own set: SF Symbols on an iPhone, Material Symbols on Android and in a browser. VoiceOver and
 * TalkBack pass it by: the words beside it say what it means, and its own name ("clock.arrow.circlepath") says nothing. A
 * button that is only an icon has a label of its own. */
export function Icon({ name, size = 17, color }: { name: IconName; size?: number; color?: string }) {
  const c = useColors();
  const icon = ICONS[name];
  return (
    <SymbolView
      name={{ ios: icon.ios, android: icon.android, web: icon.android }}
      size={size}
      tintColor={color ?? c.ink}
      weight="semibold"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      fallback={<View style={{ width: size, height: size }} />}
    />
  );
}

/** A rounded colored square with a white icon, the way Settings marks its rows. */
export function IconTile({ name, tint, size = 30 }: { name: IconName; tint: Hue; size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.27, backgroundColor: hues[tint] }]}>
      <Icon name={name} size={size * 0.55} color="#FFFFFF" />
    </View>
  );
}

/** A circle with someone's initials, in their own color. */
export function Avatar({ name, size = 42 }: { name: string; size?: number }) {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  const initials = ((words[0]?.[0] ?? '?') + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size / 2, backgroundColor: personColor(name) }]}>
      {/* the circle doesn't grow with the phone's text size, so its letters don't either */}
      <Text allowFontScaling={false} style={{ color: '#FFFFFF', fontWeight: '700', fontSize: size * 0.38 }}>
        {whole(initials)}
      </Text>
    </View>
  );
}

/** A day as a little calendar page: the month on top, the day under it. A date known only by its month has no `day`. */
export function DateBadge({ month, day }: { month: string; day: string }) {
  const c = useColors();
  return (
    <View style={[styles.badge, { backgroundColor: c.card, borderColor: c.line }]}>
      <Text style={[type.tiny, { color: c.accent, fontWeight: '600', fontSize: day ? 11 : 13, lineHeight: day ? 13 : 16 }]}>{month}</Text>
      {day ? <Text style={[type.number, { color: c.ink, fontSize: 19, lineHeight: 22 }]}>{day}</Text> : null}
    </View>
  );
}

/** A made-up photo as a postcard: a sky, a sun and two hills, in its place's colors. */
function Postcard({ id, place, width, height, radius }: { id: string; place?: string | null; width: number; height: number; radius: number }) {
  const p = postcard(place);
  const s = Math.max(width, height);
  const sun = s * (0.16 + 0.14 * jitter(id, 3));
  return (
    <View style={{ width, height, borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: p.sky }}>
      <View
        style={{
          position: 'absolute',
          width: sun,
          height: sun,
          borderRadius: sun,
          backgroundColor: p.sun,
          left: width * (0.12 + 0.6 * jitter(id, 7)),
          top: height * (0.1 + 0.22 * jitter(id, 11)),
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: s * 1.5,
          height: s,
          borderRadius: s,
          backgroundColor: p.back,
          left: -s * (0.2 + 0.5 * jitter(id, 13)),
          top: height * (0.5 + 0.12 * jitter(id, 17)),
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: s * 1.4,
          height: s,
          borderRadius: s,
          backgroundColor: p.front,
          left: s * (0.05 + 0.3 * jitter(id, 19)) - s * 0.2,
          top: height * (0.68 + 0.1 * jitter(id, 23)),
        }}
      />
    </View>
  );
}

/** A photo from the library, or a postcard for a made-up one. */
export function Thumb({
  id,
  size,
  height,
  place,
  sample,
  onPress,
  radius = 12,
  label = 'Open photo',
}: {
  id: string;
  size: number;
  height?: number;
  place?: string | null;
  sample?: boolean;
  onPress?: () => void;
  radius?: number;
  /** what a screen reader says for a photo that opens: "Photo, Dec 15, 2021, Berlin" */
  label?: string;
}) {
  const h = height ?? size;
  const body = sample ? (
    <Postcard id={id} place={place} width={size} height={h} radius={radius} />
  ) : (
    <Image
      source={{ uri: photoUri(id) }}
      style={{ width: size, height: h, borderRadius: radius, borderCurve: 'continuous' }}
      contentFit="cover"
      recyclingKey={id}
      cachePolicy="memory" // never a copy of my photo on the phone's storage
      transition={150}
    />
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="imagebutton" accessibilityLabel={label} onPress={onPress}>
      {body}
    </Pressable>
  );
}

export function Gap({ size = 8 }: { size?: number }) {
  return <View style={{ height: size }} />;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: space.radius, borderCurve: 'continuous', padding: 18, gap: 10 },
  button: {
    borderRadius: 27, // round ends on one line; on four lines of large text it stays a button and not a circle
    paddingVertical: 15,
    paddingHorizontal: 22,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16, paddingRight: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, borderCurve: 'continuous', paddingVertical: 9, paddingHorizontal: 15, minHeight: 38, maxWidth: '100%', justifyContent: 'center' },
  title: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  heading: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 10 },
  segments: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 10, padding: 2, gap: 2 },
  segment: {
    flexDirection: 'row',
    gap: 4,
    minHeight: 32,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: { alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  badge: {
    minWidth: 48,
    minHeight: 52,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
