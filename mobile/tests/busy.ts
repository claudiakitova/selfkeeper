// Irene's life with the noise of a real one: namesakes, group chats, a work calendar, music and films with people's names in them.
// All of it is made up, and the same on every run.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import { records } from '../src/core/ask.ts';
import { lifeToAsk } from '../src/core/asked.ts';
import { buildLife } from '../src/core/life.ts';
import { withDied } from '../src/core/over.ts';
import { Towns } from '../src/core/places.ts';
import { readFiles, type ExportFile } from '../src/core/readers.ts';
import { withMaybeGone } from '../src/core/same.ts';
import { sampleFromJson, sampleMine } from '../src/core/sample.ts';
import { pairs } from '../src/core/twin.ts';
import { exportEntries, folderFiles } from './walk.ts';

const root = new URL('../', import.meta.url);
export const TOWNS = new Towns(gunzipSync(readFileSync(new URL('assets/towns.tsv.gz', root))).toString('utf8'));
const sample = sampleFromJson(JSON.parse(readFileSync(new URL('src/data/sample-life.json', root), 'utf8')));
export const TODAY = '2026-12-26';

let at = 7;
const next = (n: number): number => {
  at = (at * 16807) % 2147483647;
  return at % n;
};
const two = (n: number): string => String(n).padStart(2, '0');
const day = (): [number, number, number] => [2019 + next(8), 1 + next(11), 1 + next(28)];

/** People with the names of hers, names that are words, and strangers. */
const OTHERS = ['Leo Martin', 'Anna K', 'Anna from yoga', 'Daniel (plumber)', 'Sofia', 'Nina B', 'Grace Hill', 'Will Park', 'Mark Twain Tours', 'May Chen', 'Summer Lee', 'Paris Dunn',
  'Berlin Landlord', 'Dr. Vogel', 'Roman', 'Vera', 'Joy', 'Chase Bank', 'Mom of Emil', 'Jordan', 'Georgia Wells', 'Christian', 'Florence', 'Augusta', 'Rose', 'Victoria', 'Santiago', 'Sydney Moss'];
const SMALL = ['ok', 'See you there', 'Thanks a lot', 'running late, sorry', 'Can you send the invoice?', 'Leo says hi', 'my grandpa died last year', 'I moved to Paris', 'We got married in Rome', 'Anna is my sister',
  'happy birthday!!', 'I am pregnant', 'she broke up with him', 'I love you guys', 'How is your mom?', 'Is Pixel a dog or a cat?', 'I got the job', 'he turned 40 yesterday', 'we are in Lisbon', 'Leo is my boss'];

function chat(name: string, people: string[], n: number): ExportFile {
  const rows: string[] = [];
  const days = Array.from({ length: n }, day).sort((a, b) => a[0] * 400 + a[1] * 31 + a[2] - (b[0] * 400 + b[1] * 31 + b[2]));
  days.forEach(([y, m, d], i) => {
    const who = i % 3 === 0 ? 'Irene Brooks' : people[next(people.length)];
    // Irene's own words here are small talk: what the others say about their lives must not become hers
    rows.push(`[${y}-${two(m)}-${two(d)}, ${two(8 + (i % 12))}:${two(next(60))}:00] ${who}: ${who === 'Irene Brooks' ? SMALL[next(5)] : SMALL[next(SMALL.length)]}`);
  });
  const text = new TextEncoder().encode(rows.join('\n'));
  return { name: `WhatsApp Chat - ${name}.zip/_chat.txt`, read: () => text };
}

function calendar(): ExportFile {
  const titles = ['Leo / Irene sync', 'Sprint review', 'Anna K 1:1', 'Lunch with Leo M', 'Daniel plumber', 'Birthday party of the twins (kids of a client)', 'Call Mom of Emil', 'Flight simulator demo', 'Paris team standup', 'Wedding expo stand', 'Moving the server', 'Doctor Who night', 'Summer party planning'];
  const events = Array.from({ length: 900 }, (_, i) => {
    const [y, m, d] = day();
    return `BEGIN:VEVENT\nUID:busy-${i}\nDTSTART:${y}${two(m)}${two(d)}T${two(9 + (i % 8))}0000Z\nSUMMARY:${titles[next(titles.length)]}\nEND:VEVENT`;
  });
  const text = new TextEncoder().encode(`BEGIN:VCALENDAR\n${events.join('\n')}\nEND:VCALENDAR`);
  return { name: 'work.ics', read: () => text };
}

export function noise(): ExportFile[] {
  at = 7;
  return [
    ...OTHERS.map((name) => chat(name, [name], 30 + next(60))),
    chat('Uni friends', ['Leo Martin', 'Grace Hill', 'Will Park', 'Anna K', 'Roman'], 1500),
    chat('House 12', ['Berlin Landlord', 'Rose', 'Joy', 'Vera'], 600),
    calendar(),
  ];
}

/** Everything Ask needs, for Irene as she is (`busy` false) or with the noise. */
export async function irene(busy: boolean) {
  const { photos } = sample;
  const hers = await exportEntries(folderFiles(new URL('../demo/exports', root)), new Map());
  const files = await readFiles([...hers, ...(busy ? noise() : [])], ['Irene Brooks'], TOWNS);
  const life = buildLife(photos, [], [], TOWNS, files);
  const mine = withDied(withMaybeGone(sampleMine(TODAY), life), life, files);
  return lifeToAsk({ life, files, notes: [], mine, today: TODAY, name: 'Irene Brooks', records: records(files, life, []), pairs: pairs(files) });
}
