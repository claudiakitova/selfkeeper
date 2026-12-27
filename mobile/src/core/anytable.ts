// A table of a service no reader knows (anyfile.ts): which column is the day, which ones say something, and one plain line for each row.
// "Morning run. Activity type: Run. Distance: 5.01". Numbers of the service's own, links, addresses of devices and the like are left out:
// they say nothing to me. Columns are told by their names, and where a name says nothing, by what stands in them.
//
// Phone-only.

import { dayAtStart, dayOfClock, orderOf, swapped, type DayFound } from './anydate.ts';
import { squash } from './text.ts';

export type Table = { name: string; header: string[]; rows: string[][] };
/** A line with its day. `other`: the day it is when day and month are the other way around, where it is written so that both can be. */
export type AnyLine = [day: string, text: string, other?: string];
/** Lines with their days. `undated`: rows without one. `cut`: lines too long to be kept whole. */
export type Lined = { lines: AnyLine[]; undated: number; cut: number };

/** "activityId", "activity_id" and "Activity ID" are the same name. */
export const named = (header: string): string => squash(header.replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').replace(/[_\-.:/]+/g, ' ')).toLowerCase();

const DATED = /^(?:date|day|time|timestamp|ts|when|start|begin|created?|sent|posted|published|pub ?date|added|completed|watched|played|listened|visited|logged|purchased?|ordered|booking|transaction|datum|fecha|data|дата|день|время|создан)|(?:date|time|timestamp| at| on|дата)$/u;
const LATER = /updat|modif|edit|\bend|finish|expir|\bdue\b|until|export|delet|\blast\b|\bnext\b|renew|zone|duration|elapsed|moving|total/u;
/** Days that are never the day of a line: a birthday in a list of people, the end of a card. */
const NOT_ITS_DAY = /birth|\bborn\b|\bdob\b|geburt|naissance|nacimiento|nascita|nascimento|рожд|expir|valid|renew|until|\bdue\b/u;
/** Whose words a row has, also when it is an address or a number of theirs: without it they would look like mine. */
const SENDER = /^(?:sender|from|author|user|by|nick|handle|who|participant)$|(?:^| )(?:sender|from|author|user|posted|sent|nick|screen|display|real|full) ?(?:name|id|e ?mail|e mail|address|by|handle|number|phone)$/u;
/** What opens something of mine. It never comes in, and a table with passwords in it doesn't at all. */
const SECRET = /(?:^| )(?:pins?|pin ?code|пин|пин код|cvv2?|cvc2?|ssn|social security(?: number| no)?|api ?keys?|(?:private|secret|access) ?keys?|secrets?|tokens?|otp|2fa|recovery codes?|backup codes?|seed phrase|mnemonic|clave|geheimzahl)(?: |$)/u;
const PASSWORD = /(?:^| )(?:pass ?words?|passwd|pwd|passwort|kennwort|pass ?phrase|mot de passe|contrase[nñ]a|senha|wachtwoord|has[lł]o|parola|пароль|パスワード|密码|totp)(?: |$)/u;
/** Whether a table is a list of passwords. */
export const hasPasswords = ({ header }: Table): boolean => header.some((name) => PASSWORD.test(named(name)));
const NOISE = /(?:^| )(?:ids?|uuid|guid|hash|sha\d*|md5|url|uri|links?|href|permalink|ip|ip address|token|password|secret|session|cookie|user agent|device|browser|platform|os|lat|lon|lng|latitude|longitude|coordinates?|time ?zone|tz|etag|checksum|version|locale|language|lang|filename|file|path|mime|type id|index|row|guid|slug|avatar|icon|image|thumbnail|photo|picture|media|attachments?|color|colour|status code|email|e mail|phone|iban|bic|swift|account number|card number)(?: |$)/u;
const TITLED = /^(?:title|subject|name|headline|activity name|workout name|track name|song|artist|place|place name|merchant|payee|recipient|sender|author|from|who|event|habit|exercise|recipe|movie|film|book|podcast|episode|show|course|lesson|summary|heading|auftraggeber.*|beg[uü].*nstigter.*|empf[aä]n?.*nger.*|counterparty|beneficiary|contact|chat|тема|название|имя|кто|получатель|отправитель)$/u;
const SAID = /(?:^| )(?:text|body|content|contents|message|comment|comments|description|note|notes|caption|memo|details?|entry|answer|review|post|status|thought|reflection|selftext|quote|plain ?text|value|purpose|zweck|verwendungszweck|текст|сообщение|комментарий|описание|заметка)(?: |$)/u;

const A_LINK = /^(?:https?:|www\.|data:|mailto:|file:|otpauth:)/i;
const AN_ID = /^(?=.*\d)[0-9a-f]{8}-?[0-9a-f-]{8,}$|^[A-Za-z0-9_\-+/=]{24,}$/i;
const YES_NO = /^(?:true|false|yes|no|y|n|0|1|null|none|nan|undefined|-|n\/a)$/i;
const A_NUMBER = /^[-+]?[\d.,  ]*\d(?: ?%| ?\p{L}{1,3}| ?[€$£₽¥])?$|^[€$£¥₽] ?[-+]?[\d.,]+$/u;
const LETTERS = /\p{L}{2}/u;

const LOOKED = 400; // rows that tell what a column is
export const LONGEST = 20_000; // letters of one line: a day in a diary can be long
const [WORDS, NUMBERS_] = [3, 4]; // more columns than that make a line nobody reads

type Column = { at: number; name: string; label: string; kind: 'words' | 'number' | 'nothing'; long: number };

function look(table: Table, at: number, rows: readonly string[][]): Column {
  const name = named(table.header[at] ?? '');
  const some = rows.map((row) => squash(row[at] ?? '')).filter(Boolean);
  // a name written for people stays as it is ("Betrag (EUR)"), one written for programs is made readable ("activityType")
  const label = name && /\s/.test(table.header[at].trim()) ? squash(table.header[at]) : name ? name[0].toUpperCase() + name.slice(1) : '';
  const nothing: Column = { at, name, label, kind: 'nothing', long: 0 };
  if (!some.length || NOISE.test(name) || SECRET.test(name) || PASSWORD.test(name)) return nothing;
  const share = (test: (one: string) => boolean) => some.filter(test).length / some.length;
  if (share((one) => A_LINK.test(one) || AN_ID.test(one)) > 0.5 || share((one) => YES_NO.test(one)) > 0.8) return nothing;
  if (/^(?:\w+ )?(?:type|kind|object|verb|status)$/.test(name) && new Set(some).size === 1) return nothing;
  if (rows.length > 4 && some.length === rows.length && new Set(some).size === 1 && !SAID.test(name) && !TITLED.test(name)) return nothing; // the same in every row
  const long = some.reduce((sum, one) => sum + one.length, 0) / some.length;
  if (share((one) => A_NUMBER.test(one)) > 0.7) return share((one) => /^\d{7,}$/.test(one)) > 0.5 || !name ? nothing : { at, name, label, kind: 'number', long };
  return share((one) => LETTERS.test(one)) > 0.4 ? { at, name, label, kind: 'words', long } : nothing;
}

/** The days a column has, row by row, or null when it is no column of days. */
function daysIn(rows: readonly string[][], at: number, name: string, monthFirst: boolean, last: number): { days: (string | null)[]; others: (string | undefined)[]; share: number } | null {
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
  const all = cells.map(read(first));
  const days = all.map((one) => one?.day ?? null);
  const share = Math.max(good.length, days.slice(0, LOOKED).filter(Boolean).length) / sample.length;
  return share >= 0.7 ? { days, others: order ? [] : all.map(turned), share } : null;
}

/** The day when day and month change places, where the numbers could be either. */
export const turned = (one: DayFound | null): string | undefined => (one?.two && one.two[0] !== one.two[1] && Math.max(...one.two) <= 12 ? swapped(one.day) : undefined);
/** Puts a line in, and says so when it is too long to be kept whole. */
export function keepLine(into: Lined, day: string, text: string, other?: string): void {
  const long = text.length > LONGEST;
  if (long) into.cut += 1;
  const said = long ? `${text.slice(0, LONGEST).replace(/[\ud800-\udbff]$|\s+\S{0,40}$/u, '')}…` : text;
  into.lines.push(other ? [day, said, other] : [day, said]);
}
/** Someone by an address or a number of theirs. A long one says nothing in full. */
const whoIs = (value: string): string => (AN_ID.test(value) || value.length > 40 ? `someone …${value.slice(-4)}` : value);

/** What a table says, a line a row. Null when it has no column of days. */
export function linesOfTable(table: Table, monthFirst: boolean, last: number): Lined | null {
  const { rows } = table;
  const wide = Math.max(table.header.length, ...rows.slice(0, LOOKED).map((row) => row.length));
  const sample = rows.slice(0, LOOKED);
  let best: { at: number; days: (string | null)[]; others: (string | undefined)[]; score: number } | null = null;
  const dated = new Set<number>();
  for (let at = 0; at < wide; at++) {
    const name = named(table.header[at] ?? '');
    const found = daysIn(rows, at, name, monthFirst, last);
    if (!found) continue;
    dated.add(at);
    if (NOT_ITS_DAY.test(name)) continue;
    const some = found.days.filter(Boolean).length / Math.max(1, rows.length);
    const score = (DATED.test(name) ? 2 : 0) - (LATER.test(name) ? 3 : 0) + some * 2 - at / 100;
    if (!best || score > best.score) best = { at, days: found.days, others: found.others, score };
  }
  if (!best) return null;
  const columns = Array.from({ length: wide }, (_, at) => at).filter((at) => !dated.has(at)).map((at) => look(table, at, sample)).filter(({ kind }) => kind !== 'nothing');
  const words = columns.filter(({ kind }) => kind === 'words');
  const longest = (list: Column[]) => [...list].sort((a, b) => b.long - a.long)[0];
  const byName = words.some(({ name }) => SENDER.test(name));
  const said_ = words.some(({ name }) => SAID.test(name));
  // nobody's name, but an address or a number that isn't the same in every row: whose words these are is said all the same
  const sender = byName || !said_ ? undefined : table.header.map((name, at) => ({ at, name: named(name) })).find(({ at, name }) => SENDER.test(name) && new Set(sample.map((row) => squash(row[at] ?? '')).filter(Boolean)).size > 1);
  const someone: Column | undefined = sender && { ...sender, label: '', kind: 'words', long: 0 };
  const lead = someone ?? words.find(({ name }) => TITLED.test(name)) ?? (table.header.some(Boolean) ? longest(words.filter(({ name }) => SAID.test(name))) : undefined) ?? words.find(({ long }) => long > 2) ?? words[0];
  const others = words.filter((one) => one !== lead);
  const said = longest(others.filter(({ name }) => SAID.test(name))) ?? (table.header.some(Boolean) ? undefined : longest(others));
  const more = [...others.filter((one) => one !== said).slice(0, WORDS), ...columns.filter(({ kind }) => kind === 'number').slice(0, NUMBERS_)];
  const out: Lined = { lines: [], undated: 0, cut: 0 };
  rows.forEach((row, n) => {
    const cell = (one: Column | undefined) => (one ? squash(plainWords(row[one.at] ?? '')) : '');
    const [first, second] = [someone ? whoIs(cell(lead)) : cell(lead), cell(said)];
    const extra = more.map((one) => [one.label, cell(one)]).filter(([, value]) => value && !/^(?:null|none|nan|undefined|-)$/i.test(value) && value !== first).map(([label, value]) => (label ? `${label}: ${value}` : value));
    const main = [first, second].filter(Boolean).join(': ');
    const text = [main, ...extra].filter(Boolean).reduce((all, one) => (all ? `${all}${/[.!?…:]$/u.test(all) ? '' : '.'} ${one}` : one), '');
    if (!text) return;
    const day = best.days[n];
    if (day) keepLine(out, day, text, best.others[n]);
    else out.undated += 1;
  });
  return out;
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
