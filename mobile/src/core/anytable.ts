// A table of a service no reader knows (anyfile.ts): which column is the day, which ones say something, and one plain line for each row.
// "Morning run. Activity type: Run. Distance: 5.01". Numbers of the service's own, links, addresses of devices and the like are left out:
// they say nothing to me. Columns are told by their names, and where a name says nothing, by what stands in them.
//
// Phone-only.

import { dayAtStart, dayOfClock, orderOf, type DayFound } from './anydate.ts';
import { squash } from './text.ts';

export type Table = { name: string; header: string[]; rows: string[][] };
/** Lines with their days. `either`: the days are written so that day and month could be the other way around. `undated`: rows without one. */
export type Lined = { lines: [day: string, text: string][]; undated: number; either: boolean };

/** "activityId", "activity_id" and "Activity ID" are the same name. */
export const named = (header: string): string => squash(header.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').replace(/[_\-.:/]+/g, ' ')).toLowerCase();

const DATED = /^(?:date|day|time|timestamp|ts|when|start|begin|created?|sent|posted|published|pub ?date|added|completed|watched|played|listened|visited|logged|purchased?|ordered|booking|transaction|datum|fecha|data|дата|день|время|создан)|(?:date|time|timestamp| at| on|дата)$/u;
const LATER = /updat|modif|edit|\bend|finish|expir|\bdue\b|until|birth|export|delet|\blast\b|\bnext\b|renew|zone|duration|elapsed|moving|total/u;
const NOISE = /(?:^| )(?:ids?|uuid|guid|hash|sha\d*|md5|url|uri|links?|href|permalink|ip|ip address|token|password|secret|session|cookie|user agent|device|browser|platform|os|lat|lon|lng|latitude|longitude|coordinates?|time ?zone|tz|etag|checksum|version|locale|language|lang|filename|file|path|mime|type id|index|row|guid|slug|avatar|icon|image|thumbnail|photo|picture|media|attachments?|color|colour|status code|email|e mail|phone|iban|bic|swift|account number|card number)(?: |$)/u;
const TITLED = /^(?:title|subject|name|headline|activity name|workout name|track name|song|artist|place|place name|merchant|payee|recipient|sender|author|from|who|event|habit|exercise|recipe|movie|film|book|podcast|episode|show|course|lesson|summary|heading|auftraggeber.*|beg[uü].*nstigter.*|empf[aä]n?.*nger.*|counterparty|beneficiary|contact|chat|тема|название|имя|кто|получатель|отправитель)$/u;
const SAID = /(?:^| )(?:text|body|content|contents|message|comment|comments|description|note|notes|caption|memo|details?|entry|answer|review|post|status|thought|reflection|selftext|quote|plain ?text|value|purpose|zweck|verwendungszweck|текст|сообщение|комментарий|описание|заметка)(?: |$)/u;

const A_LINK = /^(?:https?:|www\.|data:|mailto:|file:)/i;
const AN_ID = /^(?=.*\d)[0-9a-f]{8}-?[0-9a-f-]{8,}$|^[A-Za-z0-9_\-+/=]{24,}$/i;
const YES_NO = /^(?:true|false|yes|no|y|n|0|1|null|none|nan|undefined|-|n\/a)$/i;
const A_NUMBER = /^[-+]?[\d.,  ]*\d(?: ?%| ?\p{L}{1,3}| ?[€$£₽¥])?$|^[€$£¥₽] ?[-+]?[\d.,]+$/u;
const LETTERS = /\p{L}{2}/u;

const LOOKED = 400; // rows that tell what a column is
export const LONGEST = 1200; // letters of one line
const [WORDS, NUMBERS_] = [3, 4]; // more columns than that make a line nobody reads

type Column = { at: number; name: string; label: string; kind: 'words' | 'number' | 'nothing'; long: number };

function look(table: Table, at: number, rows: readonly string[][]): Column {
  const name = named(table.header[at] ?? '');
  const some = rows.map((row) => squash(row[at] ?? '')).filter(Boolean);
  // a name written for people stays as it is ("Betrag (EUR)"), one written for programs is made readable ("activityType")
  const label = name && /\s/.test(table.header[at].trim()) ? squash(table.header[at]) : name ? name[0].toUpperCase() + name.slice(1) : '';
  const nothing: Column = { at, name, label, kind: 'nothing', long: 0 };
  if (!some.length || NOISE.test(name)) return nothing;
  const share = (test: (one: string) => boolean) => some.filter(test).length / some.length;
  if (share((one) => A_LINK.test(one) || AN_ID.test(one)) > 0.5 || share((one) => YES_NO.test(one)) > 0.8) return nothing;
  if (/^(?:\w+ )?(?:type|kind|object|verb|status)$/.test(name) && new Set(some).size === 1) return nothing;
  if (rows.length > 4 && some.length === rows.length && new Set(some).size === 1 && !SAID.test(name) && !TITLED.test(name)) return nothing; // the same in every row
  const long = some.reduce((sum, one) => sum + one.length, 0) / some.length;
  if (share((one) => A_NUMBER.test(one)) > 0.7) return share((one) => /^\d{7,}$/.test(one)) > 0.5 || !name ? nothing : { at, name, label, kind: 'number', long };
  return share((one) => LETTERS.test(one)) > 0.4 ? { at, name, label, kind: 'words', long } : nothing;
}

/** The days a column has, row by row, or null when it is no column of days. */
function daysIn(rows: readonly string[][], at: number, name: string, monthFirst: boolean, last: number): { days: (string | null)[]; either: boolean; share: number } | null {
  const cells = rows.map((row) => (row[at] ?? '').trim());
  const sample = cells.filter(Boolean).slice(0, LOOKED);
  if (!sample.length) return null;
  const clock = DATED.test(name) || !name;
  const read = (first: boolean) => (cell: string): DayFound | null => {
    if (/^\d{8}$/.test(cell) && !clock) return null;
    const found = cell.length > 60 ? null : dayAtStart(cell, first, last);
    if (found) return found;
    const day = clock || name === 'ms' ? dayOfClock(cell, last) : null;
    return day ? { day, end: cell.length, two: null } : null;
  };
  const tried = sample.map(read(monthFirst));
  const good = tried.filter((one): one is DayFound => !!one && one.end > 0);
  if (sample.filter((cell) => cell.length > 60).length > sample.length / 5) return null;
  const known = cells.map(read(monthFirst)).filter((one): one is DayFound => !!one);
  const order = orderOf(known);
  const first = order ? order === 'month' : monthFirst;
  const days = cells.map((cell) => read(first)(cell)?.day ?? null);
  const share = Math.max(good.length, days.slice(0, LOOKED).filter(Boolean).length) / sample.length;
  return share >= 0.7 ? { days, either: !order && known.some(({ two }) => !!two && two[0] !== two[1]), share } : null;
}

const cut = (text: string): string => (text.length > LONGEST ? `${text.slice(0, LONGEST).replace(/\s+\S*$/u, '')}…` : text);

/** What a table says, a line a row. Null when it has no column of days. */
export function linesOfTable(table: Table, monthFirst: boolean, last: number): Lined | null {
  const { rows } = table;
  const wide = Math.max(table.header.length, ...rows.slice(0, LOOKED).map((row) => row.length));
  const sample = rows.slice(0, LOOKED);
  let best: { at: number; days: (string | null)[]; either: boolean; score: number } | null = null;
  const dated = new Set<number>();
  for (let at = 0; at < wide; at++) {
    const name = named(table.header[at] ?? '');
    const found = daysIn(rows, at, name, monthFirst, last);
    if (!found) continue;
    dated.add(at);
    const some = found.days.filter(Boolean).length / Math.max(1, rows.length);
    const score = (DATED.test(name) ? 2 : 0) - (LATER.test(name) ? 3 : 0) + some * 2 - at / 100;
    if (!best || score > best.score) best = { at, days: found.days, either: found.either, score };
  }
  if (!best) return null;
  const columns = Array.from({ length: wide }, (_, at) => at).filter((at) => !dated.has(at)).map((at) => look(table, at, sample)).filter(({ kind }) => kind !== 'nothing');
  const words = columns.filter(({ kind }) => kind === 'words');
  const longest = (list: Column[]) => [...list].sort((a, b) => b.long - a.long)[0];
  const lead = words.find(({ name }) => TITLED.test(name)) ?? (table.header.some(Boolean) ? longest(words.filter(({ name }) => SAID.test(name))) : undefined) ?? words.find(({ long }) => long > 2) ?? words[0];
  const others = words.filter((one) => one !== lead);
  const said = longest(others.filter(({ name }) => SAID.test(name))) ?? (table.header.some(Boolean) ? undefined : longest(others));
  const more = [...others.filter((one) => one !== said).slice(0, WORDS), ...columns.filter(({ kind }) => kind === 'number').slice(0, NUMBERS_)];
  const lines: Lined['lines'] = [];
  let undated = 0;
  rows.forEach((row, n) => {
    const cell = (one: Column | undefined) => (one ? squash(plainWords(row[one.at] ?? '')) : '');
    const [first, second] = [cell(lead), cell(said)];
    const extra = more.map((one) => [one.label, cell(one)]).filter(([, value]) => value && !/^(?:null|none|nan|undefined|-)$/i.test(value) && value !== first).map(([label, value]) => (label ? `${label}: ${value}` : value));
    const main = [first, second].filter(Boolean).join(': ');
    const text = [main, ...extra].filter(Boolean).reduce((all, one) => (all ? `${all}${/[.!?…:]$/u.test(all) ? '' : '.'} ${one}` : one), '');
    if (!text) return;
    const day = best.days[n];
    if (day) lines.push([day, cut(text)]);
    else undated += 1;
  });
  return { lines, undated, either: best.either };
}

/** A cell can hold a page's own marks: "<p>Hello &amp; goodbye</p>". */
export function plainWords(text: string): string {
  return /<\/?[a-z][^>]*>|&[a-z#0-9]+;/i.test(text) ? unmarked(text) : text;
}
const ENDS = /<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6]|\/td|\/th|hr|\/blockquote|\/section|\/article|\/dt|\/dd)\b[^>]*>/gi;
const NAMES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '\u2013', mdash: '\u2014', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bull: '•', middot: '·', euro: '€' };
/** The words of a web page, a line for each of its blocks. */
export function unmarked(html: string): string {
  return html
    .replace(/<(script|style|head|svg|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(ENDS, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
      if (name[0] !== '#') return Object.hasOwn(NAMES, name.toLowerCase()) ? NAMES[name.toLowerCase()] : whole;
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    });
}
