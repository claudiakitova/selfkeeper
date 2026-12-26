// Under what I just kept, when it may mean that I'm in danger: the same help as in Ask (Help.tsx). A diary keeps every line of mine,
// so nothing here is held back or asked twice; the ways to reach a person now simply stand under it. Shows nothing for any other words.

import { inDanger, inHurt } from '../../core/ahead-me.ts';
import { urgent } from '../../core/danger.ts';
import { useLife } from '../LifeContext';
import { Help } from './Help';
import { langOf } from './say';

/** Whether these words of mine need it. */
export function useNeedsHelp(words: string): boolean {
  const { mine } = useLife();
  return !!words.trim() && inDanger(words, 'other', mine);
}

export function HelpAfter({ words }: { words: string }) {
  const needed = useNeedsHelp(words);
  return needed ? <Help lang={langOf(words)} hurt={inHurt(words)} now={urgent(words)} /> : null;
}
