// Telling the phone what to remind me of (core/remind.ts). On an iPhone that is remind.ios.ts. Here is what stands in for it elsewhere:
// on Android there are no reminders yet, since the package for them brings Google's messaging service along, and Selfkeeper stays
// without it; in a browser the made-up life shows how they look, and nothing is ever said.

import { Platform } from 'react-native';

import type { Saying } from '../core/remind.ts';

/** Whether the phone lets Selfkeeper remind me: not asked yet, yes, or no. */
export type MayRemind = 'not asked' | 'yes' | 'no';

export const canRemind = Platform.OS === 'web';
export const mayRemind = async (): Promise<MayRemind> => 'no';
export const askToRemind = async (): Promise<MayRemind> => 'no';
/** The phone has exactly these from now on, or, with `keepOthers`, these too. */
export const tellPhone = async (_all: Saying[], _keepOthers = false): Promise<void> => undefined;
/** What happens when I tap one: called with the mark of its date, also when that tap opened the app. */
export const onReminder = (_open: (date: string) => void): (() => void) => () => undefined;
