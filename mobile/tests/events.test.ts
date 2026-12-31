// The hours of my calendar and the days of what repeats: on a day, in a month, and in Ask. The people here are made up.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { eventsIn, eventsOn, hourWords } from '../src/core/events.ts';
import type { CalendarRow } from '../src/core/readers.ts';
import { repeatDays } from '../src/core/repeats.ts';
import { each, small } from './small.ts';

const rows: CalendarRow[] = [
  ['2024-05-03', 'Dinner with Anna', '19:30'], ['2024-05-03', 'Day off'], ['2025-02-11', 'Dentist', '08:15'], ['2026-01-20', 'Dentist'], ['2027-02-02', 'Dentist', '16:00'],
  ['2026-01-06', 'Yoga', '18:30', '2026-01-13 2026-01-20 2026-01-27 2026-02-03 2026-05-26'],
];

test('the days a rule names', () => {
  const days = (rule: string, start: string, last: string, until: [string, string] | null = null, time = '18:30') => repeatDays(rule, start, time, last, until);
  assert.deepEqual(days('FREQ=WEEKLY;BYDAY=TU,TH', '2026-01-06', '2026-01-20'), ['2026-01-08', '2026-01-13', '2026-01-15', '2026-01-20']);
  assert.deepEqual(days('FREQ=WEEKLY;INTERVAL=2;COUNT=3', '2026-01-06', '2027-01-01'), ['2026-01-20', '2026-02-03']);
  assert.deepEqual(days('FREQ=MONTHLY;BYDAY=-1FR', '2026-01-30', '2026-04-30'), ['2026-02-27', '2026-03-27', '2026-04-24']);
  assert.deepEqual(days('FREQ=MONTHLY', '2026-01-31', '2026-06-01'), ['2026-03-31', '2026-05-31'], 'no February 31');
  assert.deepEqual(days('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', '2026-01-30', '2026-03-31'), ['2026-02-27', '2026-03-31'], 'the last working day');
  assert.deepEqual(days('FREQ=YEARLY', '2024-02-29', '2029-01-01'), ['2028-02-29']);
  assert.deepEqual(days('FREQ=DAILY', '2026-01-01', '2026-02-01', ['2026-01-03', '18:00']), ['2026-01-02'], 'the third is after the end');
  assert.deepEqual(days('FREQ=HOURLY', '2026-01-01', '2026-02-01'), []);
  assert.deepEqual(days('FREQ=YEARLY;BYWEEKNO=20', '2026-05-11', '2029-01-01'), []);
  assert.equal(days('FREQ=DAILY', '1900-01-01', '2100-01-01').length, 11999, 'thirty years at most');
});

test('a day has its events by the hour, a repeating one on each of its days, and a month has that one once', () => {
  const months = new Map([['2024-05', { calendar: rows.slice(0, 2) }], ['2025-02', { calendar: rows.slice(2, 3) }], ['2026-01', { calendar: [rows[5], rows[3]] }]]);
  assert.deepEqual(eventsOn(months, '2024-05-03').map(({ text, time }) => [text, time]), [['Day off', ''], ['Dinner with Anna', '19:30']]);
  assert.deepEqual(eventsOn(months, '2026-01-20'), [{ text: 'Dentist', time: '', on: '2026-01-20' }, { text: 'Yoga', time: '18:30', on: '2026-01-06' }]);
  assert.deepEqual(eventsOn(months, '2026-05-26').map(({ on }) => on), ['2026-01-06'], 'a month with nothing else of mine');
  assert.deepEqual(eventsOn(months, '2026-05-27'), []);
  assert.deepEqual(eventsIn(months, '2026-01').map(({ day, days, text }) => [day, days, text]), [['2026-01-06', 4, 'Yoga'], ['2026-01-20', 1, 'Dentist']]);
  assert.deepEqual(eventsIn(months, '2026-02').map(({ day, days, text }) => [day, days, text]), [['2026-02-03', 1, 'Yoga']]);
  assert.deepEqual([hourWords('19:30'), hourWords('00:05'), hourWords('12:00'), hourWords('08:05', true)], ['7:30 PM', '12:05 AM', '12:00 PM', '8:05']);
});

test('Ask counts a repeating event on its days, knows the last one, and says the hour', async () => {
  await each(small({ today: '2027-01-05', calendar: rows }), [
    ['how many times did i go to yoga in january 2026', /^My calendar has it on 4 days in Jan(?:uary)? 2026, the last on Jan 27, 2026\.$/u],
    ['how many times did i do yoga', /on 6 days, the last on May 26, 2026/u],
    ['when was my last yoga', /May 26, 2026/u],
    ['сколько раз я ходила на йогу', /./u],
    ['what time was dinner with anna', 'My calendar has “Dinner with Anna” at 7:30 PM on May 3, 2024.'],
    ['what time is my yoga', 'My calendar has “Yoga” at 6:30 PM on May 26, 2026.'],
    ['what time is my dentist appointment', 'My calendar has “Dentist” at 4:00 PM on Feb 2, 2027.'],
    ['what time was the dentist in 2025', 'My calendar has “Dentist” at 8:15 AM on Feb 11, 2025.'],
    ['what time was the dentist', 'My calendar has “Dentist” on Jan 20, 2026, without an hour.'],
    ['what time was the movie', /^\?/u],
    ['what was on my calendar on may 3 2024', 'My calendar has “Day off” and “Dinner with Anna” at 7:30 PM on May 3, 2024.'],
    ['what was on my calendar on may 4 2024', '? My calendar has nothing then.'],
    ['anything on my calendar in january 2026', 'My calendar has “Yoga” at 6:30 PM on 4 days and “Dentist” on Jan 20, 2026.'],
    ['what is on my calendar in march', "? I haven't written anything down for March 2027."],
    ['что было в моём календаре 11 февраля 2025', 'В моём календаре 11 февраля 2025: «Dentist» в 8:15.'],
  ]);
});
