// A made-up life to look around with: Irene Brooks, who doesn't exist (Berlin, 2019–2026), the toolkit's demo person
// (demo/make_demo.py). Her photos come from the demo's Google Takeout, everything else from the rest of her exports,
// read by the app's own readers into src/data/sample-life.json (scripts/make_sample.ts).

import { sampleChores, sampleReminders } from './chores.ts';
import { sampleDreads } from './dread.ts';
import { sampleLetters } from './letters.ts';
import type { PhotoRecord } from './life.ts';
import type { Mine } from './mine.ts';
import { sampleMove } from './move.ts';
import type { WaitingReminder } from './phone.ts';
import type { Towns } from './places.ts';
import type { SourceState } from './sources.ts';
import { sampleStories } from './retold.ts';
import type { Saved } from './typed.ts';
import { sampleWishes } from './wishes.ts';
import { dayOf, FileLife, lifeFromJson } from './readers.ts';
import { decode } from './text.ts';
import { listZip, readZipEntry } from './zip.ts';

export const SAMPLE_PERSON = 'Irene Brooks';
/** The day Irene saved what she typed as a file. She wrote more after it. */
export const SAMPLE_SAVED: Saved = { on: '2026-12-01', print: '' };
/** The one service Irene doesn't use: everything else is in. */
export const SAMPLE_MARKS: Record<string, SourceState> = { claude: { status: 'skip', on: '2026-12-01' } };
/** What every screen says of the made-up life. */
export const SAMPLE_WORDS = `${SAMPLE_PERSON} is made up. You can look around and try things here. Nothing you write is kept.`;

/** What Irene wrote down here herself and what waits in her reminders, by the day it is now, so that the pages about what
 * is ahead of her aren't empty. Tried out and changed, it lasts until the app closes, like everything in her life. */
export function sampleMine(today: string): Mine {
  return { ...sampleDreads(today), ...sampleLetters(today), ...sampleWishes(today), ...sampleMove(today), ...sampleChores(today), ...sampleStories(today) };
}
export function sampleWaiting(today: string): WaitingReminder[] {
  return sampleReminders(today);
}

type Kept = [string, string, number | null, number | null, string | null];
type SampleJson = { photos: Kept[]; files: unknown };

/** Her photos (Takeout's .json next to each one dates and places it) and what her other files say, as JSON. */
export async function sampleJson(takeout: Uint8Array, files: unknown, towns: Towns): Promise<string> {
  const source = { size: takeout.length, read: async (offset: number, length: number) => takeout.subarray(offset, offset + length) };
  const entries = await listZip(source);
  const names = new Set(entries.map((e) => e.name));
  const photos: Kept[] = [];
  for (const entry of [...entries].sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (!entry.name.endsWith('.jpg') || !names.has(`${entry.name}.json`)) continue;
    const sidecar = JSON.parse(decode(await readZipEntry(source, entries.find((e) => e.name === `${entry.name}.json`)!)));
    const day = dayOf(sidecar.photoTakenTime?.timestamp);
    const { latitude: lat = null, longitude: lon = null } = sidecar.geoData ?? {};
    if (day) photos.push([`sample-${photos.length}`, day, lat, lon, towns.placeName(lat, lon)]);
  }
  return `${JSON.stringify({ photos, files } satisfies SampleJson)}\n`;
}

export function sampleFromJson(json: unknown): { photos: PhotoRecord[]; files: FileLife } {
  const data = json as SampleJson;
  return {
    photos: data.photos.map(([id, day, lat, lon, place]) => ({ id, day, lat, lon, place })),
    files: lifeFromJson(data.files),
  };
}
