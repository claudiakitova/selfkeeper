// What comes in by itself from this phone (core/phone.ts): Health and my calendar, kept beside my downloads and counted
// once, and Today's lines about them.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';

import { PHONE_EVENTS, PHONE_MOODS, PHONE_PERIODS } from '../src/core/itself.ts';
import { buildLife, countList } from '../src/core/life.ts';
import { endsLine, keptKinds } from '../src/core/me.ts';
import { holdings } from '../src/core/newer.ts';
import {
  calendarDays, calendarTogether, healthDays, healthFrom, healthTogether, hoursWords, lastNight, nextPlans, NO_HEALTH, withPhone, type Health, type PhoneEvent, type RawEvent,
} from '../src/core/phone.ts';
import { alsoIn } from '../src/core/progress.ts';
import { calendarEvents, FileLife, lifeToJson, readFiles } from '../src/core/readers.ts';
import { copiesEnd } from '../src/core/today.ts';
import { Towns } from '../src/core/places.ts';

const towns = new Towns(gunzipSync(readFileSync(new URL('../assets/towns.tsv.gz', import.meta.url))).toString('utf8'));
const at = (day: string, time = '12:00') => new Date(`${day}T${time}:00`).getTime();
const TODAY = '2026-12-23';

test('a night is the day I woke up, and the same minute counts once', () => {
  const { sleep } = healthDays(
    {
      steps: [], moods: [], flow: [],
      sleep: [
        [at('2026-12-21', '22:40'), at('2026-12-21', '23:30'), 0], // the start of the next day's night
        [at('2026-12-21', '23:30'), at('2026-12-22', '06:30'), 0],
        [at('2026-12-22', '05:00'), at('2026-12-22', '06:00'), 0], // inside the one before
        [at('2026-12-21', '23:00'), at('2026-12-22', '06:00'), 1], // the phone's own guess at the same night
        [at('2026-12-22', '06:30'), at('2026-12-22', '06:30'), 0], // nothing
      ],
    },
    TODAY,
  );
  assert.deepEqual(sleep, [['2026-12-22', 50 + 7 * 60]]);
});

test("today's steps wait until the day is over", () => {
  const { steps } = healthDays({ steps: [[at('2026-12-23', '00:00'), 900], [at('2026-12-22', '00:00'), 8000.7], [at('2026-12-21', '00:00'), 0]], sleep: [], moods: [], flow: [] }, TODAY);
  assert.deepEqual(steps, [['2026-12-22', 8000]]);
});

test("a day's mood is the one I gave the day, or the middle of its moments", () => {
  const { moods } = healthDays(
    { steps: [], sleep: [], flow: [], moods: [[at('2026-12-20'), 7, 0], [at('2026-12-20', '20:00'), 2, 1], [at('2026-12-21'), 7, 0], [at('2026-12-21', '15:00'), 4, 0], [at('2026-12-22'), 7, 1], [at('2026-12-22'), 9, 1]] },
    TODAY,
  );
  assert.deepEqual(moods, [['2026-12-20', 'bad'], ['2026-12-21', 'good'], ['2026-12-22', 'rad']]);
});

test('a period starts after ten days without one', () => {
  const flow = ['2026-11-02', '2026-11-03', '2026-11-05', '2026-12-01', '2026-12-02', '2026-12-02'].map((day) => at(day));
  assert.deepEqual(healthDays({ steps: [], sleep: [], moods: [], flow }, TODAY).periods, ['2026-11-02', '2026-12-01']);
});

test('Health read again: its latest word, and what a new phone no longer has stays', () => {
  const had: Health = { sleep: [['2020-01-01', 400], ['2026-12-10', 100], ['2026-12-20', 300]], steps: [['2026-12-20', 5000]], moods: [], periods: ['2026-11-02'] };
  assert.equal(healthFrom(NO_HEALTH, TODAY), null);
  assert.equal(healthFrom(had, null), null);
  assert.equal(healthFrom(had, TODAY), '2026-11-13');
  const part = healthTogether(had, { sleep: [['2026-11-13', 30], ['2026-12-10', 420], ['2026-12-23', 430]], steps: [], moods: [], periods: ['2026-11-13', '2026-12-01'] }, '2026-11-13');
  assert.deepEqual(part.sleep, [['2020-01-01', 400], ['2026-12-10', 420], ['2026-12-23', 430]], 'the first days of a part say nothing');
  assert.deepEqual(part.steps, [], 'deleted in Health');
  assert.deepEqual(part.periods, ['2026-11-02', '2026-12-01']);
  const whole = healthTogether(had, { ...NO_HEALTH, sleep: [['2026-12-10', 420]] }, null);
  assert.deepEqual(whole.sleep, [['2020-01-01', 400], ['2026-12-10', 420]]);
  assert.deepEqual(whole.steps, had.steps, 'nothing came, so nothing is known to be gone');
});

const event = (day: string, title: string, more: Partial<RawEvent> = {}): RawEvent => ({ calendar: 'home', title, from: at(day), until: at(day, '13:00'), allDay: false, repeats: false, ...more });

test('a repeating event is there once, a birthday on the last day it came around, and nothing still to come', () => {
  const days = calendarDays(
    [event('2026-12-24', 'Dentist'), event('2019-09-02', 'Choir', { repeats: true, last: at('2026-12-21') }), event('2000-03-04', "Mom's birthday", { repeats: true, last: at('2026-03-04') }), event('2026-12-22', ' Lunch\nwith Anna ')],
    TODAY,
  );
  assert.deepEqual(days, [['2019-09-02', 'Choir', 'home', true], ['2026-03-04', "Mom's birthday", 'home', true], ['2026-12-22', 'Lunch with Anna', 'home', false]]);
});

test('an iPhone that shows only the last weeks of my calendar takes nothing from what I had', () => {
  const had: PhoneEvent[] = [['2019-09-02', 'Choir', 'home', true], ['2025-03-04', "Mom's birthday", 'home', true], ['2026-05-01', 'Picnic', 'home', false], ['2026-12-15', 'Moved to another day', 'home', false]];
  const now: PhoneEvent[] = [['2026-11-23', 'Choir', 'home', true], ['2026-11-30', 'Movie', 'home', false], ['2026-12-01', "Mom's birthday", 'home', true], ['2026-12-16', 'Moved to another day', 'home', false]];
  assert.deepEqual(calendarTogether(had, now), [
    ['2019-09-02', 'Choir', 'home', true],
    ['2026-05-01', 'Picnic', 'home', false],
    ['2026-11-30', 'Movie', 'home', false],
    ['2026-12-01', "Mom's birthday", 'home', true],
    ['2026-12-16', 'Moved to another day', 'home', false],
  ]);
  assert.deepEqual(calendarTogether(had, []), had, 'a calendar that gives nothing takes nothing');
});

const HEALTH_FILE = `<?xml version="1.0"?>\n<HealthData locale="en_US">
<Record type="HKQuantityTypeIdentifierStepCount" sourceName="Watch" startDate="2025-06-01 09:00:00 +0000" endDate="2025-06-01 09:10:00 +0000" value="9000"/>
<Record type="HKQuantityTypeIdentifierStepCount" sourceName="Watch" startDate="2025-06-02 09:00:00 +0000" endDate="2025-06-02 09:10:00 +0000" value="100"/>
</HealthData>`;
const file = (name: string, content: string) => ({ name, read: async () => new TextEncoder().encode(content) });

test('with my downloads: a day, a night, a mood, a period and an event that are in both count once', async () => {
  const files = await readFiles(
    [
      file('export.zip/apple_health_export/export.xml', HEALTH_FILE),
      file('google.zip/irene.ics', 'BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:1\nDTSTART:20250601T100000Z\nSUMMARY:Lunch with Anna\nEND:VEVENT\nBEGIN:VEVENT\nUID:2\nDTSTART:20180105T100000Z\nSUMMARY:Choir\nEND:VEVENT\nEND:VCALENDAR'),
      file('moods.csv', 'full_date,mood\n2025-06-01,4\n'),
    ],
    [],
    towns,
  );
  const before = JSON.stringify(lifeToJson(files));
  const all = withPhone(files, {
    health: { steps: [['2025-06-01', 8000], ['2025-06-02', 7000], ['2026-12-22', 6000]], sleep: [['2026-12-23', 430]], moods: [['2025-06-02', 'rad'], ['2026-12-20', 'good']], periods: ['2026-12-01'] },
    events: [['2025-06-01', 'lunch with Anna', 'home', false], ['2025-06-01', 'Lunch with Anna', 'home', false], ['2019-01-04', 'Choir', 'home', true], ['2026-12-22', 'Dentist', 'home', false]],
  });
  assert.equal(JSON.stringify(lifeToJson(files)), before, 'what was read from my downloads is never touched');
  assert.deepEqual([...all.steps.get('2025-06')!], [['2025-06-01', 9000], ['2025-06-02', 7000]]);
  assert.equal(all.read.get('days of steps'), 3);
  assert.deepEqual(all.moods.get('2025-06'), [['2025-06-01', '4']], "a month of my mood diary stays in its own words");
  assert.equal(all.read.get(PHONE_MOODS), 1);
  assert.deepEqual(all.calendar.get('2025-06'), [['2025-06-01', 'Lunch with Anna'], ['2025-06-01', 'Lunch with Anna']], 'one of the two was in the file');
  assert.equal(all.calendar.get('2019-01'), undefined, 'a repeating event the file has');
  assert.equal(all.read.get(PHONE_EVENTS), 2);
  assert.equal(all.read.get('calendar events'), 2);
  assert.equal(withPhone(files, { health: NO_HEALTH, events: [] }), files);

  const life = buildLife([], [], [], towns, all);
  const lines = Object.fromEntries(keptKinds(life).map((kind) => [kind.what, `${kind.line}. ${kind.from}`]));
  assert.equal(lines['days of steps'], '3 days of steps, Jun 2025 to Dec 2026. From Apple Health or Google Fit');
  assert.equal(lines['calendar events'], '2 calendar events, Jan 2018 to Jun 2025. From Google Calendar, in my Google copy');
  assert.equal(lines[PHONE_EVENTS], '2 events from my calendar, Jun 2025 to Dec 2026. From the calendar on this phone');
  assert.equal(lines[PHONE_PERIODS], '1 period, Dec 2026. From Apple Health');
  assert.equal(alsoIn(all.read), "Also in: my mood diary, this phone's calendar, my moods in Health, my cycle, sleep and steps.");
  assert.ok(countList(all.read).includes('2 events from the calendar on this phone'));

  // what comes in by itself never hides that my copies are old, and is never asked for again
  assert.equal(copiesEnd(life, TODAY, all.held), '2025-06-02');
  assert.equal(endsLine(copiesEnd(life, TODAY, all.held), keptKinds(life)), 'My data runs to Jun 2, 2025.');
  const added = ['export.zip', 'google.zip', 'moods.csv'].map((label) => ({ label, added: '2025-06-03' }));
  assert.deepEqual(holdings(files, added, TODAY).map(({ id }) => id).sort(), ['google', 'health', 'moods']);
  assert.deepEqual(holdings(all, added, TODAY).map(({ id }) => id), ['moods'], 'Google had only my calendar');
});

test('a period Flo has too is one period', () => {
  const files = new FileLife();
  files.periods.set('2026-12', ['2026-12-02']);
  files.read.set('periods (Flo)', 1);
  const all = withPhone(files, { health: { ...NO_HEALTH, periods: ['2026-11-03', '2026-12-01'] }, events: [] });
  assert.deepEqual([...all.periods], [['2026-12', ['2026-12-02']], ['2026-11', ['2026-11-03']]]);
  assert.equal(all.read.get(PHONE_PERIODS), 1);
});

const clock = (ms: number) => new Date(ms).toTimeString().slice(0, 5);

test("what is next: the rest of today, two at most, or tomorrow's first", () => {
  const now = at(TODAY, '09:00');
  const day = [
    event(TODAY, 'Breakfast', { from: at(TODAY, '07:00'), until: at(TODAY, '08:00') }),
    event(TODAY, 'Gift wrapping week', { from: at('2026-12-20', '00:00'), until: at('2026-12-26', '00:00'), allDay: true }),
    event(TODAY, 'Lunch with Anna', { from: at(TODAY, '13:00'), until: at(TODAY, '14:00') }),
    event(TODAY, 'Call', { from: at(TODAY, '08:30'), until: at(TODAY, '09:30') }),
    event(TODAY, "Leo's birthday", { allDay: true, from: at(TODAY, '00:00'), until: at('2026-12-24', '00:00') }),
    event('2026-12-24', 'Train', { from: at('2026-12-24', '10:00'), until: at('2026-12-24', '12:00') }),
  ];
  const { plans, more } = nextPlans(day, now, {}, clock);
  assert.deepEqual(plans.map(({ title, when }) => [title, when]), [['Call', 'Now, until 09:30'], ['Lunch with Anna', 'Today at 13:00']]);
  assert.equal(more, 1);
  assert.deepEqual(nextPlans([day[5]], now, {}, clock).plans.map(({ title, when }) => [title, when]), [['Train', 'Tomorrow at 10:00']]);
  assert.deepEqual(nextPlans(day.slice(0, 1), now, {}, clock), { plans: [], more: 0 });
  assert.deepEqual(nextPlans([day[1]], now, {}, clock).plans.map(({ when }) => when), ['Today, all day']);
});

test('no plan names someone I marked gone or keep out of Today', () => {
  const now = at(TODAY, '09:00');
  const lunch = [event(TODAY, 'Lunch with Anna')];
  assert.equal(nextPlans(lunch, now, { 'person:Anna Berg:gone': 'yes' }, clock).plans.length, 0);
  assert.equal(nextPlans(lunch, now, { 'person:Leo Hart:gone': 'yes' }, clock).plans.length, 1);
});

test('last night beside my other nights, without calling it good or bad', () => {
  const nights = (minutes: number, last: number): Health['sleep'] => [...Array.from({ length: 10 }, (_, i): [string, number] => [`2026-12-${10 + i}`, minutes]), [TODAY, last]];
  assert.deepEqual(lastNight(nights(400, 430), TODAY), { title: 'I slept 7 h 10 min', detail: 'A little more than most nights this month' });
  assert.equal(lastNight(nights(400, 410), TODAY)!.detail, 'About the same as most nights this month');
  assert.equal(lastNight(nights(400, 300), TODAY)!.detail, 'Less than most nights this month');
  assert.equal(lastNight(nights(400, 350), TODAY)!.detail, 'A little less than most nights this month');
  assert.deepEqual(lastNight([[TODAY, 420]], TODAY), { title: 'I slept 7 h', detail: null });
  assert.equal(lastNight([[TODAY, 40]], TODAY), null, 'the watch was off');
  assert.equal(lastNight([['2026-12-22', 420]], TODAY), null);
  assert.equal(hoursWords(45), '45 min');
});

test('a calendar file read as before', () => {
  const life = new FileLife();
  calendarEvents(life, 'BEGIN:VEVENT\nDTSTART:20180105\nSUMMARY:Choir\nEND:VEVENT');
  assert.equal(life.itself.size, 0);
});
