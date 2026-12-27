// Telling an iPhone what to remind me of (core/remind.ts). The phone keeps the reminders itself and says them with the app closed. Nothing
// goes over the internet: only the parts of the package that work on the phone are taken in. Its main file would also bring what
// signs an app up for messages from a server, so each part is named here.

import { getLastNotificationResponse, clearLastNotificationResponse, addNotificationResponseReceivedListener } from 'expo-notifications/build/NotificationsEmitter';
import { setNotificationHandler } from 'expo-notifications/build/NotificationsHandler';
import { getPermissionsAsync, requestPermissionsAsync } from 'expo-notifications/build/NotificationPermissions';
import { SchedulableTriggerInputTypes, type NotificationResponse } from 'expo-notifications/build/Notifications.types';
import { cancelScheduledNotificationAsync } from 'expo-notifications/build/cancelScheduledNotificationAsync';
import { dismissAllNotificationsAsync } from 'expo-notifications/build/dismissAllNotificationsAsync';
import { getAllScheduledNotificationsAsync } from 'expo-notifications/build/getAllScheduledNotificationsAsync';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';

import { isSaying, type Saying } from '../core/remind.ts';
import type { MayRemind } from './remind';

export type { MayRemind };
export const canRemind = true;

// one that comes while the app is open shows at the top of the screen as well
setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

const asked = ({ granted, canAskAgain }: { granted: boolean; canAskAgain: boolean }): MayRemind => (granted ? 'yes' : canAskAgain ? 'not asked' : 'no');
export const mayRemind = async (): Promise<MayRemind> => asked(await getPermissionsAsync());
export const askToRemind = async (): Promise<MayRemind> => asked(await requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));

let turn: Promise<unknown> = Promise.resolve(); // two at once would each count on what the other takes away
/** The phone has exactly these from now on: what is there already stays, what isn't among them goes, unless I `keepOthers`. */
export function tellPhone(all: Saying[], keepOthers = false): Promise<void> {
  const mine = turn.then(async () => {
    const there = new Set((await getAllScheduledNotificationsAsync()).map(({ identifier }) => identifier).filter(isSaying));
    const wanted = new Set(all.map(({ id }) => id));
    for (const id of there) if (!wanted.has(id) && !keepOthers) await cancelScheduledNotificationAsync(id);
    if (!all.length && !keepOthers) return void (await dismissAllNotificationsAsync()); // after "Delete everything" none is left on the screen either
    if ((await mayRemind()) !== 'yes') return;
    for (const { id, day, hour, title, body, date } of all) {
      if (there.has(id)) continue;
      // by the clock of wherever I am that day, not of where I am now
      const [year, month, dayOfMonth] = day.split('-').map(Number);
      await scheduleNotificationAsync({
        identifier: id,
        content: { title, body, sound: 'default', data: { date } },
        trigger: { type: SchedulableTriggerInputTypes.CALENDAR, year, month, day: dayOfMonth, hour, minute: 0, repeats: false },
      });
    }
  });
  turn = mine.catch(() => undefined);
  return mine;
}

export function onReminder(open: (date: string) => void): () => void {
  const opened = (response: NotificationResponse | null) => {
    const date = response?.notification.request.content.data?.date;
    if (typeof date !== 'string') return;
    clearLastNotificationResponse(); // or the next start would open it again
    open(date);
  };
  opened(getLastNotificationResponse());
  const listening = addNotificationResponseReceivedListener(opened);
  return () => listening.remove();
}
