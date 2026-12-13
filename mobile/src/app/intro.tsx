// The first screen's pages again (your digital self, what it knows, what it gives you, under the hood, in your hands, how
// long it takes), opened from My data.

import { router } from 'expo-router';

import { INTRO, Pager } from '../ui/intro';

export default function Intro() {
  return <Pager pages={INTRO} done={() => router.back()} padTop={false} />;
}
