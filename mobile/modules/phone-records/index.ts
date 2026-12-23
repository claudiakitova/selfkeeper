// Health and the calendar on this phone (ios/PhoneRecordsModule.swift): it only reads, and only after I turned them on
// and the phone asked me. It needs a build of the app: in Expo Go, in a browser and on Android there is none, and the
// screens don't offer it.

import { requireOptionalNativeModule } from 'expo';

import type { PhoneCalendar, RawEvent, RawHealth } from '../../src/core/phone.ts';

export type CalendarAccess = 'all' | 'none' | 'not asked';

type PhoneRecords = {
  hasHealth(): boolean;
  askHealth(): Promise<void>;
  readHealth(since: number): Promise<RawHealth>;
  calendarAccess(): CalendarAccess;
  askCalendar(): Promise<CalendarAccess>;
  calendars(): Promise<PhoneCalendar[]>;
  events(from: number, until: number, each: boolean): Promise<RawEvent[]>;
  clock24(): boolean;
  leaveOutOfBackup(path: string): Promise<void>;
};

export const phoneRecords = requireOptionalNativeModule<PhoneRecords>('PhoneRecords');
