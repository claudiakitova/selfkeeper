// Three tabs: Me, My story and People. Today is a page behind Me, so its words and links still lead somewhere, and what
// Me says about the rest of the day is true to its date.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { BEGINS, shortLine, SLOTS } from '../src/core/about.ts';
import { todayRow } from '../src/core/me.ts';
import { notebookTitle } from '../src/core/thisday.ts';

const src = new URL('../src/', import.meta.url);
const all = (readdirSync(src, { recursive: true }) as string[]).map((file) => file.replaceAll('\\', '/')).filter((file) => /\.tsx?$/.test(file));
const read = (file: string) => readFileSync(new URL(file.replaceAll('[', '%5B').replaceAll(']', '%5D'), src), 'utf8');

test('there are three tabs, Me first, and each has its folder', () => {
  const tabs = [...read('app/(tabs)/_layout.tsx').matchAll(/<NativeTabs\.Trigger name="([^"]+)"/g)].map(([, name]) => name);
  assert.deepEqual(tabs, ['(me)', '(story)', '(people)']);
  for (const tab of tabs) assert.ok(all.some((file) => file.startsWith(`app/(tabs)/${tab}/`)), tab);
  const shared = readdirSync(new URL('app/(tabs)/', src)).find((folder) => folder.includes(','));
  assert.deepEqual(shared?.slice(1, -1).split(',').sort(), ['me', 'people', 'story']);
});

test('every link in the app opens a screen that is there', () => {
  const screens = all.filter((file) => file.startsWith('app/')).map((file) => `/${file.slice(4).replace(/\.tsx?$/, '').replace(/\([^)]*\)\//g, '').replace(/(^|\/)index$/, '')}`);
  const lost: string[] = [];
  let links = 0;
  for (const file of all) {
    for (const [, path] of read(file).matchAll(/(?:goTo\(|pathname: |router\.(?:push|replace|navigate)\()['"`](\/[^'"`]*)['"`]/g)) {
      links++;
      if (path.startsWith('/${')) continue; // Health, Calendar, Reminders and Contacts share one line
      const [plain] = path.replace(/\([^)]*\)\//g, '').split('?');
      const parts = plain.split('/');
      const found = screens.some((screen) => {
        const is = screen.split('/');
        return is.length === parts.length && is.every((part, i) => part === parts[i] || (part.startsWith('[') && !!parts[i]));
      });
      if (!found) lost.push(`${file}: ${path}`);
    }
  }
  assert.ok(links > 60, String(links));
  assert.deepEqual(lost, []);
});

test('the row "Today" on Me names what is behind it, two things at most', () => {
  const none = { plan: null, soon: null, ending: null, years: true };
  assert.equal(todayRow(none), 'This day in my other years');
  assert.equal(todayRow({ ...none, years: false }), 'A question for me');
  const plan = { title: 'Lunch with Anna', when: 'Today at 13:00' };
  const soon = { text: "Anna's birthday", when: 'in 3 days' };
  assert.equal(todayRow({ ...none, plan }), 'Lunch with Anna, today at 13:00');
  assert.equal(todayRow({ ...none, plan, soon }), "Lunch with Anna, today at 13:00 · Anna's birthday, in 3 days");
  assert.equal(todayRow({ plan, soon, ending: '2026', years: true }), "Lunch with Anna, today at 13:00 · Anna's birthday, in 3 days");
  assert.equal(todayRow({ ...none, ending: '2026' }), 'My 2026 in a few lines');
  // the same thing in my calendar and in a note is said once, and a plan's own "plan" isn't said
  assert.equal(todayRow({ ...none, plan: { title: 'Dentist', when: 'Tomorrow at 09:00' }, soon: { text: 'dentist', when: 'plan · tomorrow' } }), 'Dentist, tomorrow at 09:00');
  assert.equal(todayRow({ ...none, soon: { text: 'Move to Leipzig', when: 'plan · in 5 days' } }), 'Move to Leipzig, in 5 days');
});

test('the left page of the notebook is headed true to its date', () => {
  assert.equal(notebookTitle({ over: '4 years ago today', day: '2022-12-24' }), 'This day in 2022');
  assert.equal(notebookTitle({ over: '4 years ago this week', day: '2022-12-22' }), 'This week in 2022');
  assert.equal(notebookTitle({ over: '1 year ago this month', day: '2025-12-02' }), 'This month in 2025');
  // from this year, or from another time of the year: its own date
  assert.equal(notebookTitle({ over: '3 months ago', day: '2026-09-20' }), 'Sep 20, 2026');
  assert.equal(notebookTitle({ over: '2 years ago', day: '2024-08-12' }), 'Aug 12, 2024');
});

test('a line about me is short on Me, with where it comes from beside it, and my own words stay as I wrote them', () => {
  assert.deepEqual(shortLine({ text: 'LinkedIn says I work at Lumen Studio as a senior designer.', source: 'from LinkedIn', mine: false }), { text: 'I work at Lumen Studio', from: 'LinkedIn' });
  assert.deepEqual(shortLine({ text: 'My list of jobs says I work at Lumen Studio as a senior designer.', source: 'started in Jun 2024', mine: false }), { text: 'I work at Lumen Studio', from: 'my list of jobs' });
  assert.deepEqual(shortLine({ text: 'I live in Berlin.', source: 'from my homes', mine: false }), { text: 'I live in Berlin', from: 'from my homes' });
  assert.deepEqual(shortLine({ text: "I'm Pixel's person.", source: null, mine: true }), { text: "I'm Pixel's person.", from: null });
  // an empty line begins a sentence I can go on with
  for (const slot of SLOTS) assert.match(BEGINS[slot], /^(?:I|My|What) .+[a-z]$/);
});
