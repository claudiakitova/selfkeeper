// Building my digital self: how many parts are in, a thin bar, and the one next step with a button that goes there.
// In the made-up life, a short notice that this is Mira instead.

import { router } from 'expo-router';
import { View } from 'react-native';

import type { Building } from '../../core/progress.ts';
import { SAMPLE_PERSON } from '../../core/sample.ts';
import { addedWords } from '../../core/me.ts';
import { nextStep } from '../../core/today.ts';
import { Card, Pill, T } from '../kit';
import { useColors } from '../theme';

export function BuildingCard({ now, onPhotos }: { now: Building; onPhotos: (() => void) | null }) {
  const c = useColors();
  if (!now.next) return null;
  const step = nextStep(now.next);
  const go = now.next.why === 'photos' && onPhotos ? onPhotos : () => router.push('/more');
  const share = now.total ? now.done / now.total : 0;
  return (
    <Card tint="accent" style={{ marginTop: 8, gap: 12 }}>
      <T kind="subheading">{addedWords(now)}</T>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: now.total, now: now.done }}
        style={{ height: 8, borderRadius: 4, backgroundColor: c.card, overflow: 'hidden' }}
      >
        <View style={{ width: `${Math.max(share * 100, now.done ? 4 : 0)}%`, height: '100%', borderRadius: 4, backgroundColor: c.accent }} />
      </View>
      {/* the button beside the sentence, or under it when the words are large */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 10 }}>
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180 }}>
          <T kind="small">{step.text}</T>
        </View>
        <Pill title={step.button} onPress={go} />
      </View>
    </Card>
  );
}

export function SampleCard({ onStart }: { onStart: (() => void) | null }) {
  return (
    <Card tint="accent" style={{ marginTop: 8, gap: 12 }}>
      <T kind="small">
        {`This is ${SAMPLE_PERSON}, a made-up person. Notes you add here are only for trying things out.`}
      </T>
      {onStart ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Pill title="Start my own life" icon="camera" onPress={onStart} />
        </View>
      ) : null}
    </Card>
  );
}
