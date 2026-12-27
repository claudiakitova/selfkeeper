// A file of a service no reader knows (readers.ts): Reddit, Strava, Notion, a bank, a diary app. Whatever it is made of, most of it is one of
// a few things: tables, data (JSON, XML), words, pages, routes. Out of each comes the same: a day and a line. The page shows some of them and
// asks whether this is mine and where it is from (ui/add/unknown.tsx), and only what I say yes to is kept, as a small file of its own
// (LINES_FILE), so nothing here is guessed at again later and the file itself needn't stay. The files Selfkeeper knows never come here.
//
// Photos, videos, sound and databases are left alone. Phone-only.

import { hasPasswords, linesOfTable, LONGEST, named, plainWords, unmarked, type AnyLine, type Lined, type Table } from './anytable.ts';
import { linesOfText } from './anytext.ts';
import { count, thousands } from './dates.ts';
import { readableText } from './pdf.ts';
import { baseName, decode, squash } from './text.ts';
import { listZip, readZipEntry } from './zip.ts';

export type AnyEntry = { name: string; size: number; read: () => Promise<Uint8Array> | Uint8Array };
/** One kind of thing in the file: "comments", "activities". `on`: it goes in unless I say no. `later`: lines of days still to come, which
 * stay out as the days are read now. `cut`: lines too long to be kept whole. */
export type AnyPart = { name: string; lines: AnyLine[]; later: AnyLine[]; undated: number; cut: number; on: boolean };
/** Why nothing came of a file: its pages are pictures, it has a password, it is a list of passwords, it has words and no days, or nothing at all. */
export type Why = 'pictures' | 'locked' | 'secret' | 'no days' | 'nothing';
export type Looked = { file: string; guess: string; parts: AnyPart[]; why: Why | null };

const MB = 1024 * 1024;
const [ONE, ALL] = [30 * MB, 90 * MB]; // of a file's insides, unpacked
export const MOST = 20_000; // lines of one service, the newest
const PARTS = 12;

const TABLES = new Set(['.csv', '.tsv', '.tab']);
const PAGES = new Set(['.txt', '.md', '.markdown', '.text', '.log', '.rtf', '.html', '.htm', '.xhtml', '.docx', '.odt', '.pdf', '.eml']);
const DATA = new Set(['.json', '.jsonl', '.ndjson', '.js', '.xml', '.gpx', '.tcx', '.kml', '.rss', '.enex', '.plist', '.opml']);
const endingOf = (name: string): string => /\.[a-z0-9]{1,8}$/i.exec(baseName(name))?.[0].toLowerCase() ?? '';
/** Whether a file can have something here, by its name. */
export const canLook = (name: string): boolean => {
  const ending = endingOf(name);
  return TABLES.has(ending) || PAGES.has(ending) || DATA.has(ending) || ending === '.xlsx' || ending === '.zip';
};
const hiddenAway = (name: string): boolean => /(?:^|\/)(?:__MACOSX|\.[^/]+|node_modules|assets|fonts|css|js)\//i.test(`/${name}`) || /(?:^|\/)(?:\.[^/]+|readme[^/]*|licen[sc]e[^/]*|manifest\.json|package\.json)$/i.test(name);

type Bag = { tables: Table[]; pages: Lined & { count: number }; locked: boolean; pictures: boolean; /** a list of passwords, which stays out */ secret: boolean; /** the sites its links go to, each with how many */ sites: Map<string, number> };

/** What a file nobody knows says. `entries` are the files inside it, or itself alone. `today` is the last day there can be. */
export async function lookInto(file: string, entries: readonly AnyEntry[], today: string, monthFirst: boolean): Promise<Looked> {
  const last = Number(today.slice(0, 4)) + 1; // plans for next year have days too: they are counted, and stay out
  const bag: Bag = { tables: [], pages: { lines: [], undated: 0, cut: 0, count: 0 }, locked: false, pictures: false, secret: false, sites: new Map() };
  let used = 0;
  const open = async (list: readonly AnyEntry[], deep: number): Promise<void> => {
    for (const entry of list) {
      if (!canLook(entry.name) || hiddenAway(entry.name) || entry.size > ONE || used + entry.size > ALL) continue;
      used += entry.size;
      try {
        const bytes = await entry.read();
        if (endingOf(entry.name) === '.zip') {
          if (deep < 1) await open(await insideOf(bytes, entry.name), deep + 1);
        } else await take(bag, entry.name, bytes, monthFirst, last);
      } catch {
        // one damaged file inside doesn't keep the others out
      }
    }
  };
  await open(entries, 0);
  const parts = partsOf(bag, today, monthFirst, last);
  const undated = parts.some((part) => part.undated) || bag.pages.undated > 0;
  const some = parts.filter(({ lines }) => lines.length);
  return { file, guess: guessName(file, siteOf(bag.sites)), parts: some, why: some.length ? null : bag.locked ? 'locked' : bag.secret ? 'secret' : bag.pictures ? 'pictures' : undated ? 'no days' : 'nothing' };
}

/** The files inside a zip that is held whole. */
export async function insideOf(bytes: Uint8Array, name = ''): Promise<AnyEntry[]> {
  const source = { size: bytes.length, read: async (offset: number, length: number) => bytes.subarray(offset, offset + length) };
  return (await listZip(source)).filter((entry) => !entry.name.endsWith('/')).map((entry) => ({ name: name ? `${name}/${entry.name}` : entry.name, size: entry.size, read: () => readZipEntry(source, entry, ONE) }));
}

async function take(bag: Bag, name: string, bytes: Uint8Array, monthFirst: boolean, last: number): Promise<void> {
  const ending = endingOf(name);
  const page = (words: string) => {
    const { lines, undated, cut } = linesOfText(name, words, monthFirst, last);
    for (const line of lines) bag.pages.lines.push(line);
    bag.pages.undated += undated;
    bag.pages.cut += cut;
    bag.pages.count += 1;
  };
  if (ending === '.xlsx') bag.tables.push(...(await sheetsOf(bytes)));
  else if (ending === '.docx' || ending === '.odt') page(await officeText(bytes, ending));
  else if (ending === '.pdf') {
    const { text, locked, pages } = readableText(bytes);
    if (locked) bag.locked = true;
    else if (/\p{L}{2}/u.test(text)) page(text);
    else if (pages) bag.pictures = true;
  } else {
    const text = textFrom(bytes);
    linksIn(text, bag.sites);
    if (TABLES.has(ending)) bag.tables.push(tableOf(name, text));
    else if (ending === '.html' || ending === '.htm' || ending === '.xhtml') {
      // a menu or a frame is a table too: only one with days in it is what the page has to say
      const tables = tablesIn(name, text).filter((table) => hasPasswords(table) || linesOfTable(table, monthFirst, last)?.lines.length);
      if (tables.length) bag.tables.push(...tables);
      else page(unmarked(text));
    } else if (ending === '.eml') bag.tables.push(mailOf(text));
    else if (ending === '.rtf') page(rtfText(text));
    else if (ending === '.gpx' || ending === '.tcx') bag.tables.push(...routesOf(name, text));
    else if (/^\s*</.test(text) && DATA.has(ending)) gather(bag, partName(name), treeOf(text), last);
    else if (DATA.has(ending)) for (const data of dataOf(text)) gather(bag, partName(name), data, last);
    else if (looksLikeTable(text)) {
      // a chat with tabs and a diary with commas look like a table as well, but have no column of days
      const table = tableOf(name, text);
      const lined = hasPasswords(table) ? null : linesOfTable(table, monthFirst, last);
      if (hasPasswords(table) || (lined && lined.lines.length > lined.undated)) bag.tables.push(table);
      else page(text);
    } else page(text);
  }
}

/** Text in the way it was saved: UTF-16 has its mark, and what isn't UTF-8 is read the old Windows way (oneByte). */
function textFrom(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return wide(bytes, 0);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return wide(bytes, 1);
  const text = decode(bytes);
  // a letter of an old program is one byte, which means nothing in UTF-8
  return (text.includes('\ufffd') && !decode(bytes.subarray(0, 4)).includes('\0') ? oneByte(bytes) : text).replace(/^\ufeff/, '');
}
/** What Windows wrote before UTF-8: for the west of Europe (1252), or in Cyrillic (1251) when most of the letters are of the upper half. */
const WEST = '€\ufffd‚ƒ„…†‡ˆ‰Š‹Œ\ufffdŽ\ufffd\ufffd‘’“”•\u2013\u2014˜™š›œ\ufffdžŸ';
const EAST = 'ЂЃ‚ѓ„…†‡€‰Љ‹ЊЌЋЏђ‘’“”•\u2013\u2014\ufffd™љ›њќћџ\u00a0ЎўЈ¤Ґ¦§Ё©Є«¬\u00ad®Ї°±Ііґµ¶·ё№є»јЅѕї';
export function oneByte(bytes: Uint8Array, cyrillic?: boolean): string {
  let [plain, upper] = [0, 0];
  if (cyrillic === undefined) for (const b of bytes) if (b >= 0xc0) upper += 1; else if ((b | 32) >= 97 && (b | 32) <= 122) plain += 1;
  const east = cyrillic ?? upper > plain;
  const one = (b: number) => (b < 0x80 ? b : east ? (b >= 0xc0 ? 0x410 + b - 0xc0 : EAST.charCodeAt(b - 0x80)) : b < 0xa0 ? WEST.charCodeAt(b - 0x80) : b);
  const out: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) out.push(String.fromCharCode(...Array.from(bytes.subarray(i, i + 8192), one)));
  return out.join('');
}
function wide(bytes: Uint8Array, big: 0 | 1): string {
  const out: string[] = [];
  for (let i = 2; i + 1 < bytes.length; i += 2) out.push(String.fromCharCode(big ? (bytes[i] << 8) | bytes[i + 1] : bytes[i] | (bytes[i + 1] << 8)));
  return out.join('');
}

// ---------- tables ----------

const BETWEEN = [',', ';', '\t', '|'];
/** Rows of a table with any mark between its cells, and quotes around those that need them. */
export function cellsOf(text: string, mark: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let [cell, quoted, begun] = ['', false, false];
  const endRow = () => {
    row.push(cell);
    if (row.some((one) => one.trim())) rows.push(row);
    [row, cell, begun] = [[], '', false];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') cell += text[i++];
      else quoted = false;
    } else if (ch === '"' && !begun) [quoted, begun] = [true, true];
    else if (ch === mark) [cell, begun] = [(row.push(cell), ''), false];
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else {
      cell += ch;
      if (ch !== ' ') begun = true;
    }
  }
  if (cell || row.length) endRow();
  return rows;
}

/** The mark that cuts the first lines into the same number of cells, the most of them. */
function markOf(text: string): { mark: string; cells: number; even: number } {
  const head = text.slice(0, 20_000);
  let best = { mark: ',', cells: 1, even: 0 };
  for (const mark of BETWEEN) {
    const rows = cellsOf(head, mark).slice(0, 40);
    const sizes = new Map<number, number>();
    for (const { length } of rows) if (length > 1) sizes.set(length, (sizes.get(length) ?? 0) + 1);
    for (const [cells, times] of sizes) if (times * Math.min(cells, 8) > best.even * Math.min(best.cells, 8)) best = { mark, cells, even: times };
  }
  return best;
}
const looksLikeTable = (text: string): boolean => {
  const { cells, even } = markOf(text);
  const lines = text.slice(0, 20_000).split(/\r?\n/).filter((line) => line.trim()).slice(0, 40).length;
  return cells > 2 && even > 3 && even > lines * 0.8;
};

/** A bank puts lines of its own above the table: the table begins with the first row as wide as most are. */
function tableOf(name: string, text: string): Table {
  const { mark, cells } = markOf(text);
  const rows = cellsOf(text, mark);
  const from = Math.max(0, rows.findIndex((row) => row.length >= cells));
  return withHeader(partName(name), rows.slice(from));
}
const VALUE = /^(?:[-+]?[\d.,:/ T-]+(?:Z|[ap]m)?|https?:.*)$/i;
/** The first row names the columns, unless it already has a day, a number or a link in it. */
function withHeader(name: string, rows: string[][]): Table {
  const [head = [], ...rest] = rows;
  const names = head.filter((cell) => cell.trim());
  const isHeader = names.length > 0 && !names.some((cell) => VALUE.test(cell.trim()) && /\d/.test(cell)) && names.every((cell) => cell.length < 60) && rest.length > 0;
  return isHeader ? { name, header: head.map((cell) => cell.trim()), rows: rest } : { name, header: [], rows };
}

function tablesIn(name: string, html: string): Table[] {
  const out: Table[] = [];
  for (const [, inside] of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table\s*>/gi)) {
    const rows = [...inside.matchAll(/<tr\b[^>]*>([\s\S]*?)(?:<\/tr\s*>|(?=<tr\b))/gi)].map(([, row]) => [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)(?:<\/t[dh]\s*>|(?=<t[dh]\b)|$)/gi)].map(([, cell]) => squash(unmarked(cell))));
    const some = rows.filter((row) => row.length > 1 && row.some(Boolean));
    if (some.length > 2) out.push(withHeader(partName(name), some));
  }
  return out;
}

// ---------- data ----------

type Dict = Record<string, unknown>;
const isDict = (value: unknown): value is Dict => typeof value === 'object' && value !== null && !Array.isArray(value);

/** What a .json holds; one thing a line in a .jsonl; and in a .js, what stands after "=". */
function dataOf(text: string): unknown[] {
  try {
    return [JSON.parse(text)];
  } catch {
    const from = text.search(/=\s*[[{]/);
    if (from >= 0 && from < 200) {
      try {
        return [JSON.parse(text.slice(text.slice(from).search(/[[{]/) + from).replace(/;\s*$/, ''))];
      } catch {
        // not that either
      }
    }
    const each = text.split(/\r?\n/).filter((line) => /^\s*[[{]/.test(line)).flatMap((line) => {
      try {
        return [JSON.parse(line) as unknown];
      } catch {
        return [];
      }
    });
    return each.length ? [each] : [];
  }
}

const DEEP = 8;
/** Every list of things in some data, each as a table: the things' names are its columns, and what is inside a thing goes beside it. */
function gather(bag: Bag, name: string, data: unknown, last: number, deep = 0): void {
  if (deep > DEEP) return;
  if (Array.isArray(data)) {
    const things = data.filter(isDict);
    if (things.length) {
      bag.tables.push(ofThings(name, things));
      for (const thing of things) inner(bag, name, thing, last, deep);
    } else for (const one of data) if (Array.isArray(one)) gather(bag, name, one, last, deep + 1);
    return;
  }
  if (!isDict(data)) return;
  const values = Object.entries(data);
  const things = values.filter((one): one is [string, Dict] => isDict(one[1]));
  // {"2024-05-03": {…}, "2024-05-04": {…}} or {"2024-05-03": "Rain"}: the names are the days
  if (values.length > 1 && values.filter(([key]) => /^\d{4}-\d\d-\d\d/.test(key)).length > values.length * 0.8) {
    bag.tables.push(ofThings(name, values.map(([key, value]) => ({ date: key, ...(isDict(value) ? value : { text: Array.isArray(value) ? value.filter((one) => typeof one !== 'object').join(', ') : value }) }))));
    return;
  }
  if (things.length > 2 && things.length > values.length * 0.8) {
    bag.tables.push(ofThings(name, things.map(([, thing]) => thing)));
    for (const [, thing] of things) inner(bag, name, thing, last, deep);
    return;
  }
  if (deep === 0) bag.tables.push(ofThings(name, [data])); // one thing alone: a note, an entry
  inner(bag, name, data, last, deep);
}
function inner(bag: Bag, name: string, thing: Dict, last: number, deep: number): void {
  for (const [key, value] of Object.entries(thing)) {
    if (Array.isArray(value) ? value.some((one) => typeof one === 'object') : isDict(value) && Object.values(value).some((one) => typeof one === 'object' && one !== null)) gather(bag, /^(?:items?|data|list|entries|results?|children|channel|root|rows?|records?)$/i.test(key) ? name : named(key), value, last, deep + 1);
  }
}

const COLUMNS = 40;
function ofThings(name: string, things: readonly Dict[]): Table {
  const header: string[] = [];
  const at = new Map<string, number>();
  const rows = things.map((thing) => {
    const row: string[] = [];
    const put = (key: string, value: unknown, deep: number) => {
      if (value === null || value === undefined || value === '') return;
      if (isDict(value)) {
        if (deep < 2) for (const [under, one] of Object.entries(value)) put(/^(?:value|text|#text|content|name|_text|when|\$)$/i.test(under) ? key : `${key} ${under}`, one, deep + 1);
        return;
      }
      if (Array.isArray(value)) {
        const plain = value.filter((one) => typeof one === 'string' || typeof one === 'number');
        if (!plain.length) return;
        value = plain.slice(0, 8).join(', ');
      }
      let place = at.get(key);
      if (place === undefined) {
        if (header.length >= COLUMNS) return;
        at.set(key, (place = header.push(key) - 1));
      }
      row[place] = row[place] ? `${row[place]} ${String(value)}` : String(value);
    };
    for (const [key, value] of Object.entries(thing)) put(key, value, 0);
    return row;
  });
  return { name, header, rows: rows.map((row) => Array.from({ length: header.length }, (_, i) => row[i] ?? '')) };
}

// ---------- XML ----------

/** XML as the same kind of data JSON is: a thing with its marks and what is inside, lists where a name comes again. */
export function treeOf(xml: string): unknown {
  const root: Dict = {};
  const stack: { tag: string; node: Dict; text: string }[] = [{ tag: '', node: root, text: '' }];
  const put = (into: Dict, tag: string, value: unknown) => {
    const had = into[tag];
    if (had === undefined) into[tag] = value;
    else if (Array.isArray(had)) had.push(value);
    else into[tag] = [had, value];
  };
  const close = () => {
    const done = stack.pop() as (typeof stack)[number];
    const words = done.text.trim();
    const empty = !Object.keys(done.node).length;
    if (!empty && words) done.node['#text'] = words;
    if (!empty || words) put(stack[stack.length - 1].node, done.tag, empty ? words : done.node);
  };
  const marks = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<[?!][^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const [, raw, ends, begins, about, alone, words] of xml.matchAll(marks)) {
    const here = stack[stack.length - 1];
    if (raw !== undefined) here.text += raw;
    else if (words !== undefined) here.text += /&/.test(words) ? unmarked(words) : words;
    else if (begins) {
      const node: Dict = Object.create(null) as Dict;
      for (const [, key, a, b] of (about ?? '').matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) if (!key.startsWith('xmlns')) node[local(key)] = plainWords(a ?? b ?? '');
      stack.push({ tag: local(begins), node, text: '' });
      if (alone) close();
    } else if (ends && stack.length > 1) close();
  }
  while (stack.length > 1) close();
  return root;
}
const local = (tag: string): string => (/^(?:content:encoded)$/i.test(tag) ? 'content' : tag.slice(tag.indexOf(':') + 1));

// ---------- routes ----------

const EARTH = 6371;
const turn = (degrees: number) => (degrees * Math.PI) / 180;
/** Kilometers between two places on earth. */
function apart([a, b]: readonly [number, number], [c, d]: readonly [number, number]): number {
  const h = Math.sin(turn(c - a) / 2) ** 2 + Math.cos(turn(a)) * Math.cos(turn(c)) * Math.sin(turn(d - b) / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.min(1, Math.sqrt(h)));
}
const far = (km: number): string => (km >= 0.1 ? `, ${km < 10 ? km.toFixed(1) : Math.round(km)} km` : '');
const took = (ms: number): string => (ms >= 60_000 && ms < 36 * 3_600_000 ? `, ${ms < 3_600_000 ? `${Math.round(ms / 60_000)} min` : `${Math.floor(ms / 3_600_000)} h ${Math.round((ms % 3_600_000) / 60_000)} min`}` : '');

/** One line for each route: "Morning run, 5.0 km, 31 min". Where it went stays out: the day and how far are what I look for. */
function routesOf(name: string, xml: string): Table[] {
  const rows: string[][] = [];
  const first = (inside: string, tag: string) => squash(plainWords(new RegExp(`<(?:\\w+:)?${tag}\\b[^>]*>([^<]*(?:<!\\[CDATA\\[[\\s\\S]*?\\]\\]>)?)`, 'i').exec(inside)?.[1].replace(/<!\[CDATA\[|\]\]>/g, '') ?? ''));
  for (const [, inside] of xml.matchAll(/<(?:trk|rte)\b[^>]*>([\s\S]*?)<\/(?:trk|rte)\s*>/gi)) {
    const points = [...inside.matchAll(/<(?:trkpt|rtept)\b([^>]*)>/gi)].map(([, about]): [number, number] => [Number(/lat="([^"]+)"/i.exec(about)?.[1]), Number(/lon="([^"]+)"/i.exec(about)?.[1])]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
    const times = [...inside.matchAll(/<time>([^<]+)<\/time>/gi)].map(([, at]) => at.trim());
    const km = points.reduce((sum, point, i) => (i ? sum + apart(points[i - 1], point) : 0), 0);
    const day = times[0] ?? first(xml.slice(0, 3000), 'time');
    const about = [first(inside.replace(/<trkseg[\s\S]*/i, ''), 'name'), first(inside.replace(/<trkseg[\s\S]*/i, ''), 'type')].filter((one) => /\p{L}/u.test(one));
    rows.push([day, `${about.join(', ') || 'A route'}${far(km)}${times.length > 1 ? took(Date.parse(times[times.length - 1]) - Date.parse(times[0])) : ''}`]);
  }
  for (const [, about, inside] of xml.matchAll(/<Activity\b([^>]*)>([\s\S]*?)<\/Activity\s*>/gi)) {
    const sum = (tag: string) => [...inside.replace(/<Track\b[\s\S]*?<\/Track\s*>/gi, '').matchAll(new RegExp(`<${tag}>([\\d.]+)</${tag}>`, 'gi'))].reduce((all, [, n]) => all + Number(n), 0);
    rows.push([first(inside, 'Id'), `${/Sport="([^"]+)"/i.exec(about)?.[1] ?? 'A workout'}${far(sum('DistanceMeters') / 1000)}${took(sum('TotalTimeSeconds') * 1000)}`]);
  }
  return rows.length ? [{ name: 'routes', header: ['date', 'title'], rows }] : [];
}

// ---------- office files, mail ----------

const OFFICE_DATE = /[yd]/i;
async function sheetsOf(bytes: Uint8Array): Promise<Table[]> {
  const files = new Map((await insideOf(bytes)).map((entry) => [entry.name, entry]));
  const read = async (name: string) => (files.has(name) ? textFrom(await files.get(name)!.read()) : '');
  const inTags = (xml: string) => [...xml.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(([, words]) => unmarked(words)).join('');
  const shared = [...(await read('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, inside]) => inTags(inside.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')));
  const styles = await read('xl/styles.xml');
  const book = await read('xl/workbook.xml');
  const own = new Set([...styles.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].filter(([, , code]) => OFFICE_DATE.test(code.replace(/\[[^\]]*\]|"[^"]*"|&quot;.*?&quot;/g, ''))).map(([, n]) => Number(n)));
  const isDate = [...(/<cellXfs\b[\s\S]*?<\/cellXfs>/.exec(styles)?.[0] ?? '').matchAll(/<xf\b[^>]*numFmtId="(\d+)"/g)].map(([, n]) => (Number(n) >= 14 && Number(n) <= 17) || Number(n) === 22 || own.has(Number(n)));
  const from = /date1904="(?:1|true)"/.test(book) ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const names = [...book.matchAll(/<sheet\b[^>]*name="([^"]*)"/g)].map(([, name]) => unmarked(name));
  const out: Table[] = [];
  for (let n = 1; files.has(`xl/worksheets/sheet${n}.xml`); n++) {
    const rows: string[][] = [];
    for (const [, inside] of (await read(`xl/worksheets/sheet${n}.xml`)).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const row: string[] = [];
      for (const [, about, cell] of inside.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const place = /r="([A-Z]+)\d+"/.exec(about)?.[1] ?? '';
        const at = place ? [...place].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1 : row.length;
        const [type, style, value] = [/\bt="(\w+)"/.exec(about)?.[1], Number(/\bs="(\d+)"/.exec(about)?.[1] ?? -1), /<v>([\s\S]*?)<\/v>/.exec(cell ?? '')?.[1] ?? ''];
        if (at > 200) continue;
        row[at] = type === 's' ? (shared[Number(value)] ?? '') : type === 'inlineStr' ? inTags(cell ?? '') : isDate[style] && Number(value) > 0 ? new Date(from + Math.floor(Number(value)) * 86_400_000).toISOString().slice(0, 10) : unmarked(value);
      }
      const whole = Array.from(row, (cell) => cell ?? '');
      if (whole.some((cell) => cell.trim())) rows.push(whole);
    }
    const most = Math.max(0, ...rows.slice(0, 40).map((row) => row.filter(Boolean).length));
    const start = rows.findIndex((row) => row.filter(Boolean).length >= Math.max(2, most * 0.6));
    if (start >= 0) out.push(withHeader(named(names[n - 1] ?? 'sheet'), rows.slice(start)));
  }
  return out;
}

async function officeText(bytes: Uint8Array, ending: string): Promise<string> {
  const files = await insideOf(bytes);
  const main = files.find(({ name }) => name === (ending === '.docx' ? 'word/document.xml' : 'content.xml'));
  if (!main) return '';
  const xml = textFrom(await main.read());
  if (ending === '.odt') return unmarked(xml.replace(/[\r\n]+/g, ' ').replace(/<text:(?:tab|s)\b[^>]*\/>/g, ' ').replace(/<\/text:(?:p|h)>|<text:line-break\/>/g, '<br>'));
  return unmarked(xml.replace(/<w:(?:instrText|delText)\b[\s\S]*?<\/w:(?:instrText|delText)>/g, '').replace(/<w:tab\/>/g, ' ').replace(/<\/w:p>|<w:br\b[^>]*\/>/g, '<br>'));
}

/** Rich text without what tells how it looks. */
function rtfText(rtf: string): string {
  const cyrillic = /\\ansicpg1251\b/.test(rtf);
  return rtf
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|\*)[^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*\}/g, '')
    .replace(/\\u(-?\d+)\s?(?:\\'[0-9a-f]{2}|\?)?/gi, (_, n: string) => String.fromCharCode((Number(n) + 65536) % 65536))
    .replace(/\\'([0-9a-f]{2})/gi, (_, n: string) => oneByte(new Uint8Array([parseInt(n, 16)]), cyrillic))
    .replace(/\\(?:par|line|row)\b ?/g, '\n')
    .replace(/\\tab\b ?/g, ' ')
    .replace(/\\([\\{}])/g, '$1')
    .replace(/\\[a-z]+-?\d* ?|[{}]/gi, '');
}

/** An email I saved: its day, whom it is from, what it is about and what it says. */
function mailOf(text: string): Table {
  const [head, ...rest] = text.split(/\r?\n\r?\n/);
  const heads = head.replace(/\r?\n[ \t]+/g, ' ');
  const of = (name: string) => unwrapped(new RegExp(`^${name}:\\s*(.*)$`, 'im').exec(heads)?.[1] ?? '');
  const body = rest.join('\n\n');
  const edge = /boundary="?([^";\r\n]+)/i.exec(heads)?.[1];
  const parts = edge ? body.split(`--${edge}`) : [`${heads}\n\n${body}`];
  const plain = parts.find((part) => /content-type:\s*text\/plain/i.test(part)) ?? (edge ? '' : parts[0]);
  const at = plain.search(/\r?\n\r?\n/);
  const words = at < 0 ? '' : plain.slice(at).trim();
  const how = /content-transfer-encoding:\s*(\S+)/i.exec(plain.slice(0, Math.max(0, at)))?.[1].toLowerCase();
  return { name: 'emails', header: ['date', 'title', 'body'], rows: [[of('Date'), [of('From').replace(/\s*<[^>]*>/g, '').replace(/"/g, ''), of('Subject')].filter(Boolean).join(', '), how === 'base64' ? textFrom(fromBase64(words)) : how === 'quoted-printable' ? quoted(words) : words]] };
}
const unwrapped = (text: string): string => text.replace(/=\?[^?]+\?([bq])\?([^?]*)\?=\s*/gi, (_, how: string, words: string) => (/b/i.test(how) ? textFrom(fromBase64(words)) : quoted(words.replace(/_/g, ' '))));
function quoted(text: string): string {
  const bytes: number[] = [];
  const plain = text.replace(/=\r?\n/g, '');
  for (let i = 0; i < plain.length; i++) {
    const hex = plain[i] === '=' ? /^[0-9a-f]{2}/i.exec(plain.slice(i + 1, i + 3))?.[0] : undefined;
    if (hex) [i] = [(bytes.push(parseInt(hex, 16)), i + 2)];
    else bytes.push(...utf8(plain[i]));
  }
  return textFrom(new Uint8Array(bytes));
}
const utf8 = (ch: string): number[] => (ch.charCodeAt(0) < 128 ? [ch.charCodeAt(0)] : [63]);
const LETTERS64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function fromBase64(text: string): Uint8Array {
  const out: number[] = [];
  let [bits, held] = [0, 0];
  for (const ch of text) {
    const n = LETTERS64.indexOf(ch);
    if (n < 0) continue;
    held = (held << 6) | n;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((held >> bits) & 255);
    }
  }
  return new Uint8Array(out);
}

// ---------- what comes out ----------

/** "comments" out of "reddit/comments.csv", "general" out of "general/2024-05-03.json". */
function partName(name: string): string {
  const parts = name.split('/').map((one) => one.replace(/\.[a-z0-9]{1,8}$/i, ''));
  for (const one of parts.reverse()) {
    const plain = named(one.replace(/[ _-]+[0-9a-f]{12,}$/i, '').replace(/[ _-]*\(?\d[\d ._-]*\)?$/u, ''));
    if (/\p{L}{3}/u.test(plain)) return plain;
  }
  return '';
}

/** What a service writes down about its own work, not about me: it stays out unless I want it. */
const ITS_OWN = /(?:^| )(?:logs?|logins?|log ins?|sessions?|devices?|security|ads?|adverts?|advertis\w*|consents?|settings?|preferences?|permissions?|cookies?|ip|ips|tokens?|account|profile|payment methods?|impressions?|clicks?|views?|metadata|statistics|subscriptions?|follow\w*|blocked|friends?|invit\w*|votes?|terms|agreements?|notifications?|linked|user|channels?|tags?|servers?|members?|emojis?)(?: |$)/u;

function partsOf(bag: Bag, today: string, monthFirst: boolean, last: number): AnyPart[] {
  // the same table in many files (a chat a file, a month a file) is one
  const tables = new Map<string, Table>();
  for (const table of bag.tables) {
    const key = `${table.name}\n${table.header.join('\n')}`;
    const had = tables.get(key);
    if (had) for (const row of table.rows) had.rows.push(row);
    else tables.set(key, { ...table, rows: [...table.rows] });
  }
  const parts = new Map<string, AnyPart>();
  const put = (name: string, { lines, undated, cut }: Lined) => {
    const had = parts.get(name);
    if (!had) parts.set(name, { name, lines: [...lines], later: [], undated, cut, on: true });
    else join(had, { lines, later: [], undated, cut });
  };
  for (const table of tables.values()) {
    if (hasPasswords(table)) {
      bag.secret = true;
      continue;
    }
    const lined = linesOfTable(table, monthFirst, last);
    if (lined) put(table.name, lined);
    else if (table.rows.length > 1) bag.pages.undated += bag.pages.count ? 0 : table.rows.length; // for the reason, when nothing else is found
  }
  if (bag.pages.count) put(bag.pages.count > 1 ? 'pages' : '', bag.pages);
  for (const part of parts.values()) {
    const seen = new Set<string>();
    const once = part.lines.map(([day, text, other]): AnyLine => (other ? [day, withoutCards(text), other] : [day, withoutCards(text)])).filter(([day, text]) => !seen.has(`${day}\n${text}`) && !!seen.add(`${day}\n${text}`));
    Object.assign(part, sorted(once, today));
    part.on = !ITS_OWN.test(part.name);
  }
  const all = [...parts.values()].filter((part) => part.lines.length || part.undated).sort((a, b) => Number(b.on) - Number(a.on) || b.lines.length - a.lines.length);
  if (!all.some((part) => part.on && part.lines.length)) for (const part of all.slice(0, 1)) part.on = true;
  // more parts than anybody chooses from: the small ones stand together, those that come in and those that don't apart
  const out = all.slice(0, PARTS);
  for (const on of [true, false]) {
    const rest = all.slice(PARTS).filter((part) => part.on === on);
    if (!rest.length) continue;
    const one: AnyPart = { name: `${rest.length} more`, lines: [], later: [], undated: 0, cut: 0, on };
    for (const part of rest) join(one, part);
    out.push({ ...one, ...sorted([...one.lines, ...one.later], today) });
  }
  return out;
}
function join(into: AnyPart, { lines, later, undated, cut }: Omit<AnyPart, 'name' | 'on'>): void {
  for (const line of lines) into.lines.push(line);
  for (const line of later) into.later.push(line);
  into.undated += undated;
  into.cut += cut;
}
/** The lines in the order of their days, and apart from them those of days still to come. */
function sorted(lines: readonly AnyLine[], today: string): Pick<AnyPart, 'lines' | 'later'> {
  const all = [...lines].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  return { lines: all.filter(([day]) => day <= today), later: all.filter(([day]) => day > today) };
}

/** The number of a bank card is nobody's memory: only its end stays. */
const withoutCards = (text: string): string => text.replace(/(?<![\d\p{L}.,])[3-6]\d{3}([ -]?)\d{4}\1\d{4}\1\d{3,4}(?![\d\p{L}])/gu, (number) => (isCard(number) ? `…${number.slice(-4)}` : number));
function isCard(number: string): boolean {
  const digits = [...number.replace(/\D/g, '')].reverse().map(Number);
  return digits.reduce((sum, n, i) => sum + (i % 2 ? (n > 4 ? n * 2 - 9 : n * 2) : n), 0) % 10 === 0;
}

const WELL_KNOWN: [RegExp, string][] = [
  [/strava/i, 'Strava'], [/reddit/i, 'Reddit'], [/discord/i, 'Discord'], [/notion/i, 'Notion'], [/slack/i, 'Slack'], [/viber/i, 'Viber'], [/duolingo/i, 'Duolingo'], [/garmin/i, 'Garmin'], [/fitbit/i, 'Fitbit'], [/pinterest/i, 'Pinterest'],
  [/evernote|\.enex/i, 'Evernote'], [/obsidian/i, 'Obsidian'], [/bear/i, 'Bear'], [/mastodon/i, 'Mastodon'], [/bluesky|bsky/i, 'Bluesky'], [/tumblr/i, 'Tumblr'], [/line[-_ ]?chat|^\[line\]/i, 'LINE'], [/kakao/i, 'KakaoTalk'], [/vk/i, 'VK'], [/uber/i, 'Uber'],
  [/amazon/i, 'Amazon'], [/apple[-_ ]?music/i, 'Apple Music'], [/last\.?fm/i, 'Last.fm'], [/trakt/i, 'Trakt'], [/foursquare|swarm/i, 'Swarm'], [/paypal/i, 'PayPal'], [/revolut/i, 'Revolut'], [/sleep[-_ ]?cycle/i, 'Sleep Cycle'], [/oura/i, 'Oura'], [/whoop/i, 'WHOOP'], [/tinder/i, 'Tinder'], [/hinge/i, 'Hinge'], [/bumble/i, 'Bumble'],
];
const SAYS_NOTHING = /^(?:my|the|export|exports|exported|data|download|downloads|archive|backup|takeout|file|files|copy|new|all|history|report|user|account|personal|information|info|request|gdpr|csv|json|xml|zip|pdf|part|of|full|list|document|untitled|scan|img|\d.*)$/i;
/** Counts where the first links of a file go: comments from Reddit all link to reddit.com. */
function linksIn(text: string, sites: Map<string, number>): void {
  let n = 0;
  for (const [, host] of text.slice(0, 200_000).matchAll(/https?:\/\/([a-z0-9.-]{4,80})/gi)) {
    const site = host.toLowerCase().split('.').slice(-2).join('.');
    sites.set(site, (sites.get(site) ?? 0) + 1);
    if ((n += 1) >= 300) return;
  }
}
/** The site most of the links go to, when there are enough of them to tell. */
function siteOf(sites: Map<string, number>): string {
  const all = [...sites.values()].reduce((a, b) => a + b, 0);
  const [site, n] = [...sites].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  return n >= 5 && n >= all * 0.6 ? site : '';
}
/** Where a file is from, as far as its name tells, or `site`, where its links go: I can write something else. */
export function guessName(file: string, site = ''): string {
  const known = WELL_KNOWN.find(([name]) => name.test(file)) ?? WELL_KNOWN.find(([name]) => name.test(site));
  if (known) return known[1];
  const words = named(baseName(file).replace(/\.[a-z0-9]{1,8}$/i, '').replace(/\s*\(\d+\)$/, '')).split(' ').filter((word) => word && !SAYS_NOTHING.test(word) && !/^[0-9a-f]{6,}$/.test(word)).slice(0, 3);
  const name = words.join(' ');
  return name ? name[0].toUpperCase() + name.slice(1) : '';
}

/** Whether some of its days could be read the other way. */
export const either = (part: AnyPart): boolean => part.lines.some((line) => line[2]) || part.later.some((line) => line[2]);
/** The same part with day and month changed over in the days that can be either; doing it again brings back what was there. */
export const otherWay = (part: AnyPart, today: string): AnyPart => ({ ...part, ...sorted([...part.lines, ...part.later].map(([day, text, other]): AnyLine => (other ? [other, text, day] : [day, text])), today) });

// ---------- what is kept ----------

/** The file Selfkeeper makes of the lines I said yes to: one of its own, so that every reading finds the same. */
export type LinesFile = { selfkeeper: 'lines'; version: 1; from: string; file: string; lines: [day: string, text: string][] };
export const isLinesFile = (data: unknown): data is LinesFile => isDict(data) && data.selfkeeper === 'lines' && typeof data.from === 'string' && Array.isArray(data.lines);

/** What of a file doesn't come in, and why, for the question about it: "30 more have no date and stay out." Nothing is left out in silence. */
export function staysOut(parts: readonly AnyPart[]): string[] {
  const on = parts.filter((part) => part.on);
  const sum = (of: (part: AnyPart) => number) => on.reduce((n, part) => n + of(part), 0);
  const [undated, later, long, older] = [sum((part) => part.undated), sum((part) => part.later.length), sum((part) => part.cut), sum((part) => part.lines.length) - MOST];
  return [
    undated ? `${count(undated, 'more has', 'more have')} no date and ${undated === 1 ? 'stays' : 'stay'} out.` : '',
    later ? `${count(later, 'line is', 'lines are')} of a day still to come and ${later === 1 ? 'stays' : 'stay'} out.` : '',
    older > 0 ? `The newest ${thousands(MOST)} come in. The ${thousands(older)} before them stay out.` : '',
    long ? `${count(long, 'line is', 'lines are')} longer than ${thousands(LONGEST)} letters, and only the beginning comes in.` : '',
  ].filter(Boolean);
}

/** What I am told when nothing came of a file. */
export function cantRead({ file, why }: Pick<Looked, 'file' | 'why'>): string {
  const reason = {
    pictures: `The pages of ${file} are pictures of words, and Selfkeeper can't read those yet.`,
    locked: `${file} is locked with a password, so Selfkeeper can't read it.`,
    secret: `${file} is a list of passwords, and those stay out of Selfkeeper.`,
    'no days': `Selfkeeper found no dates in ${file}, so it can't tell where in my life it goes.`,
    nothing: `Selfkeeper can't read ${file} yet.`,
  }[why ?? 'nothing'];
  return `${reason} Nothing from it came in, and the file isn't kept on this phone.`;
}

const NAME = 40;
/** A name as I typed it, fit to stand in a line: "Reddit". */
export const cleanName = (typed: string): string => squash(typed.replace(/[\p{Cc},:/\\]+/gu, ' ')).slice(0, NAME).trim().replace(/\.selfkeeper$/i, ' selfkeeper'); // that ending is the computer's own file
/** The lines of what I said yes to, the newest when there are more than a phone keeps. */
const chosen = (parts: readonly AnyPart[]): AnyLine[] => parts.filter((part) => part.on).flatMap((part) => part.lines).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).slice(-MOST);

export function keptLines(from: string, file: string, parts: readonly AnyPart[]): LinesFile {
  return { selfkeeper: 'lines', version: 1, from: cleanName(from), file, lines: chosen(parts).map(([day, text]) => [day, text]) };
}
