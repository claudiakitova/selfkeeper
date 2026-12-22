// One photo on its own, with the way to the photo before and after in the set it was opened from (a month, a trip, a
// day): swipe on a phone, the arrow buttons under it (or the arrow keys) in a browser. The way back is a named button.

import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { PanResponder, Platform, Pressable, useWindowDimensions, View } from 'react-native';

import { when } from '../../core/dates.ts';
import { photoBack, photoSet, photoStep } from '../../core/story.ts';
import { photoUri } from '../../data/photos';
import { Icon, Screen, T, Thumb } from '../../ui/kit';
import { useLife } from '../../ui/LifeContext';
import { photoName } from '../../ui/story/rows';
import { hue, space, useColors } from '../../ui/theme';

export default function Photo() {
  const { id, set } = useLocalSearchParams<{ id: string; set?: string }>(); // a library ID, which can hold slashes
  const { life, photos, source } = useLife();
  const { width, height } = useWindowDimensions();
  const c = useColors();
  const photo = photos.get(id);
  const side = Math.min(width - space.gutter * 2, 700);
  const ids = useMemo(() => (life ? photoSet(set, id, life, (p) => photos.get(p)) : [id]), [life, set, id, photos]);
  const step = photoStep(ids, id);
  const back = photoBack(set, life?.trips ?? []);
  const { before, after } = step;

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_, g) => {
          if (g.dx < -50 && after) router.setParams({ id: after });
          else if (g.dx > 50 && before) router.setParams({ id: before });
        },
      }),
    [before, after],
  );

  // in a browser, the arrow keys step too
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && before) router.setParams({ id: before });
      if (e.key === 'ArrowRight' && after) router.setParams({ id: after });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [before, after]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen padTop={false}>
      <Stack.Screen options={{ title: photo ? when(photo.day) : '', headerBackTitle: back === 'Back' ? 'Back' : back.replace('Back to ', '') }} />
      <View {...swipe.panHandlers} accessible accessibilityRole="image" accessibilityLabel={photoName(photo)}>
        {source === 'sample' ? (
          <Thumb id={id} size={side} radius={16} sample place={photo?.place} />
        ) : (
          <Image
            source={{ uri: photoUri(id) }}
            style={{ width: side, height: Math.min(side * 1.33, height * 0.7), borderRadius: 16, borderCurve: 'continuous' }}
            contentFit="contain"
            cachePolicy="memory" // never a copy of my photo on the phone's storage
          />
        )}
      </View>

      {step.place ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <StepButton label="Previous photo" side="before" onPress={before ? () => router.setParams({ id: before }) : undefined} />
          <T soft style={{ flex: 1, textAlign: 'center' }}>
            {step.place}
          </T>
          <StepButton label="Next photo" side="after" onPress={after ? () => router.setParams({ id: after }) : undefined} />
        </View>
      ) : null}

      {photo ? <T kind="display">{when(photo.day)}</T> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="place" size={15} color={hue.place} />
        <T soft>{photo?.place ?? 'No place was saved with this photo.'}</T>
      </View>
      {source === 'sample' ? (
        <T kind="small" soft>
          A made-up photo.
        </T>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={goBack}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: 6,
          minHeight: 44,
          paddingVertical: 10,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <View style={{ transform: [{ scaleX: -1 }] }}>
          <Icon name="chevron" size={14} color={c.accent} />
        </View>
        <T style={{ color: c.accent, fontWeight: '600' }}>{back}</T>
      </Pressable>
    </Screen>
  );
}

/** A round arrow button, 48 points, that steps to the photo before or after; dimmed and silent at the ends. */
function StepButton({ label, side, onPress }: { label: string; side: 'before' | 'after'; onPress?: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.card,
        borderWidth: 1,
        borderColor: c.border,
        opacity: !onPress ? 0.35 : pressed ? 0.7 : 1,
      })}
    >
      <View style={side === 'before' ? { transform: [{ scaleX: -1 }] } : null}>
        <Icon name="chevron" size={18} color={c.accent} />
      </View>
    </Pressable>
  );
}
