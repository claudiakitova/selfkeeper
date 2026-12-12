// How Selfkeeper works, how long it takes and what you get: the first screen's pages again, opened from My data.

import { router } from 'expo-router';

import { INTRO, Pager } from '../ui/intro';

export default function Intro() {
  return <Pager pages={INTRO} done={() => router.back()} padTop={false} />;
}
