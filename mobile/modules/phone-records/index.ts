// Health, the calendar, reminders and contacts on this phone (ios/PhoneRecordsModule.swift): it only reads, and only after I turned them on
// and the phone asked me. It needs a build of the app: in Expo Go, in a browser and on Android there is none, and the
// screens don't offer it.

import { requireOptionalNativeModule } from 'expo';

import type { PhoneCalendar, RawContact, RawEvent, RawHealth, RawReminders, RawWaiting } from '../../src/core/phone.ts';

export type Access = 'all' | 'none' | 'not asked';

type PhoneRecords = {
  hasHealth(): boolean;
  askHealth(): Promise<void>;
  readHealth(since: number): Promise<RawHealth>;
  calendarAccess(): Access;
  askCalendar(): Promise<Access>;
  calendars(): Promise<PhoneCalendar[]>;
  events(from: number, until: number, each: boolean): Promise<RawEvent[]>;
  remindersAccess(): Access;
  askReminders(): Promise<Access>;
  reminders(since: number, until: number): Promise<RawReminders>;
  /** not in a build before 0.2.1 */
  waitingReminders?(): Promise<RawWaiting[]>;
  contactsAccess(): Access;
  askContacts(): Promise<Access>;
  contacts(): Promise<RawContact[]>;
  clock24(): boolean;
  leaveOutOfBackup(path: string): Promise<void>;
};

export const phoneRecords = requireOptionalNativeModule<PhoneRecords>('PhoneRecords');
