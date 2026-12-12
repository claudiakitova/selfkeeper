// Your digital self, under the hood, how long it takes and what it gives you: the first screen's pages again, opened
// from My data.

import { router } from 'expo-router';

import { INTRO, Pager } from '../ui/intro';

export default function Intro() {
  return <Pager pages={INTRO} done={() => router.back()} padTop={false} />;
}
