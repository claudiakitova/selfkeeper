// What the cards of a turn need besides the reply itself: the question, the life it was asked of, and what the page does for them.

import { createContext } from 'react';

import type { Entry, Marks } from '../../core/ask.ts';
import type { LeadLife } from '../../core/lead.ts';
import type { YesOrNo } from '../../core/saidyes.ts';

export type AboutTurn = {
  question: string;
  /** the same with what it takes from the question before it, as Ask read it (core/asked.ts) */
  meant: string;
  life: LeadLife;
  marks: Marks;
  /** keeps my yes or no to a line under this question (core/saidyes.ts) */
  keep: (question: string, meant: string, line: Entry, which: YesOrNo) => void;
  /** an iPhone's screen reader has to be told what a tap brought */
  announce: (text: string) => void;
};
export const About = createContext<AboutTurn | null>(null);
