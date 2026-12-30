// dates that a file of mine says wrong or in the way of my country: 25/12/2023 is Christmas, and month 33 is no month
import assert from 'node:assert/strict';
import test from 'node:test';

import { FileLife, readFiles, whatsappMessages } from '../src/core/readers.ts';
import { Towns } from '../src/core/places.ts';

const enc = new TextEncoder();
const TOWNS = new Towns('');
const read = (files: Record<string, string>): Promise<FileLife> => readFiles(Object.entries(files).map(([name, text]) => ({ name, read: () => enc.encode(text) })), ['Irene Brooks'], TOWNS);
const netflix = async (...rows: string[]) => {
  const life = await read({ 'NetflixViewingHistory.csv': `Title,Date\n${rows.map((date, i) => `Show ${i + 1},${date}`).join('\n')}\n` });
  return Object.fromEntries([...life.watched].flatMap(([month, shows]) => [...shows.keys()].map((show) => [show, month])));
};

test("Netflix's list says the month first in the US and the day first in most countries", async () => {
  assert.deepEqual(await netflix('12/25/23', '12/3/23'), { 'Show 1': '2023-12', 'Show 2': '2023-12' });
  assert.deepEqual(await netflix('25/12/2023', '03/12/2023', '02/11/2023'), { 'Show 1': '2023-12', 'Show 2': '2023-12', 'Show 3': '2023-11' });
  // no number over 12: the list is newest first, and only one way of reading it goes back in time
  assert.deepEqual(await netflix('05/09/2023', '11/08/2023', '09/08/2023', '12/07/2023'), { 'Show 1': '2023-09', 'Show 2': '2023-08', 'Show 3': '2023-08', 'Show 4': '2023-07' });
  assert.deepEqual(await netflix('9/5/2023', '8/11/2023', '8/9/2023', '7/12/2023'), { 'Show 1': '2023-09', 'Show 2': '2023-08', 'Show 3': '2023-08', 'Show 4': '2023-07' });
  // nothing tells: the month first, as before
  assert.deepEqual(await netflix('6/1/26'), { 'Show 1': '2026-06' });
  assert.deepEqual(await netflix('25.12.23', '03-12-2023', '2023/11/2', '2023-10-31'), { 'Show 1': '2023-12', 'Show 2': '2023-12', 'Show 3': '2023-11', 'Show 4': '2023-10' });
  assert.deepEqual(await netflix('2/30/23', '2/28/23'), { 'Show 2': '2023-02' });
});

test('a day that is in no calendar is left out, and a book read on one has no date', async () => {
  const life = await read({
    'goodreads_library_export.csv': 'Title,Author,Date Read,Exclusive Shelf\nMiddlemarch,George Eliot,2024/83/00,read\nEmma,Jane Austen,2024/02/29,read\n',
    'calendar.ics': 'BEGIN:VEVENT\nDTSTART:20243303T122400Z\nSUMMARY:Dentist\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART:20240303T122400Z\nSUMMARY:Lunch\nEND:VEVENT\n',
    'instagram/posts_1.json': JSON.stringify([{ title: {}, creation_timestamp: 1709468640, media: [] }, { title: 'Sun', creation_timestamp: 1709468640, media: [] }]),
  });
  assert.deepEqual([...life.books.values()].flat(), [['2024-02-29', 'Emma', 'Jane Austen']]);
  assert.deepEqual(life.undatedBooks, [['Middlemarch', 'George Eliot']]);
  assert.deepEqual([...life.calendar.values()].flat(), [['2024-03-03', 'Lunch', '12:24']]);
  assert.deepEqual([...life.posts.values()].flat().map((post) => post[2]), ['(a post without a caption)', 'Sun']);
});

test('a short WhatsApp chat with no number over 12 is read the way it runs forward in time', () => {
  const days = (...dates: string[]) => whatsappMessages(dates.map((date, i) => `${date}, 6:1${i} pm - Zoe: Hello ${i}`).join('\n')).map((one) => one[0]);
  assert.deepEqual(days('05/01/2024', '03/02/2024', '02/03/2024'), ['2024-01-05', '2024-02-03', '2024-03-02']); // Britain writes pm too
  assert.deepEqual(days('1/5/24', '2/3/24', '3/2/24'), ['2024-01-05', '2024-02-03', '2024-03-02']);
  assert.deepEqual(days('3/4/24', '3/5/24'), ['2024-03-04', '2024-03-05']); // both ways run forward: am and pm speak for the month
  assert.deepEqual(days('1/25/24', '1/5/24'), ['2024-01-25', '2024-01-05']); // a number over 12 is stronger than the order
});

test('an evening in the zone of the calendar stays on its day', async () => {
  const party = 'BEGIN:VEVENT\nDTSTART:20270101T020000Z\nSUMMARY:Party at Nora\'s\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20270101\nSUMMARY:Day off\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART;TZID=America/Chicago:20261231T090000\nSUMMARY:Dentist\nEND:VEVENT\n';
  const days = async (zone: string) => [...(await read({ 'calendar.ics': `BEGIN:VCALENDAR\n${zone}${party}END:VCALENDAR\n` })).calendar.values()].flat().map(([day, title]) => `${day} ${title}`).sort();
  assert.deepEqual(await days('X-WR-TIMEZONE:America/Chicago\n'), ['2026-12-31 Dentist', '2026-12-31 Party at Nora\'s', '2027-01-01 Day off']);
  assert.deepEqual(await days('X-WR-TIMEZONE:Europe/Berlin\n'), ['2026-12-31 Dentist', '2027-01-01 Day off', '2027-01-01 Party at Nora\'s']);
  assert.deepEqual(await days(''), ['2026-12-31 Dentist', '2027-01-01 Day off', '2027-01-01 Party at Nora\'s']); // no zone in the file: as it is written
});
