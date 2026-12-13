// The full pages about my digital self (what it is, what it knows, what it gives me, under the hood, in my hands, how
// long it takes), opened again from What's kept, and privacy ("The introduction, again"), with Close on every page. The
// first launch shows only two short ones.

import { router } from 'expo-router';

import { INTRO, Pager } from '../ui/intro';

export default function Intro() {
  return <Pager pages={INTRO} done={() => router.back()} padTop={false} />;
}
