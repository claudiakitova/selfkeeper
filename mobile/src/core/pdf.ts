// The words of a PDF: a bank statement, a printed diary, a letter. A PDF keeps letters with their places on the page, not lines, so the lines
// are put together here from what stands at the same height. A scanned page is a picture and has no words. Nothing leaves the phone.
//
// Phone-only.

import { inflateSync, Inflate } from 'fflate';

export type PdfText = { text: string; locked: boolean; pages: number };

type Ref = { ref: number };
type Name = { name: string };
type Dict = { [key: string]: Value };
type Stream = { dict: Dict; from: number; to: number };
type Value = number | string | boolean | null | Ref | Name | Value[] | { dict: Dict } | { text: string } | { op: string } | Stream;

const isRef = (value: Value | undefined): value is Ref => typeof value === 'object' && value !== null && 'ref' in value;
const isName = (value: Value | undefined): value is Name => typeof value === 'object' && value !== null && 'name' in value;
const isText = (value: Value | undefined): value is { text: string } => typeof value === 'object' && value !== null && 'text' in value;
const isDict = (value: Value | undefined): value is { dict: Dict } => typeof value === 'object' && value !== null && 'dict' in value;
const isStream = (value: Value | undefined): value is Stream => isDict(value) && 'from' in value;

const [PAGES, LETTERS] = [3000, 4_000_000];

/** Bytes as letters, one for one. */
function latin(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  return parts.join('');
}

const SPACE = ' \t\r\n\f\0';
const ENDS = `${SPACE}()<>[]{}/%`;

/** Reads the values a PDF is written in, one after another. */
class Reader {
  at: number;
  readonly s: string;
  constructor(s: string, at = 0) {
    this.s = s;
    this.at = at;
  }
  private skip(): void {
    const { s } = this;
    for (;;) {
      while (this.at < s.length && SPACE.includes(s[this.at])) this.at++;
      if (s[this.at] !== '%') return;
      while (this.at < s.length && s[this.at] !== '\n' && s[this.at] !== '\r') this.at++;
    }
  }
  /** Undefined at the end, and at a mark that closes a list. `inFile`: "3 0 R" points to another object, which it never does on a page. */
  next(inFile: boolean): Value | undefined {
    this.skip();
    const { s } = this;
    const ch = s[this.at];
    if (ch === undefined) return undefined;
    if (ch === '/') {
      const from = ++this.at;
      while (this.at < s.length && !ENDS.includes(s[this.at])) this.at++;
      return { name: s.slice(from, this.at).replace(/#([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))) };
    }
    if (ch === '(') return { text: this.words() };
    if (ch === '<' && s[this.at + 1] === '<') {
      this.at += 2;
      const dict: Dict = {};
      for (;;) {
        const key = this.next(inFile);
        if (key === undefined) break;
        if (!isName(key)) continue;
        const value = this.next(inFile);
        if (value === undefined) break;
        dict[key.name] = value;
      }
      if (s.startsWith('>>', this.at)) this.at += 2;
      return { dict };
    }
    if (ch === '<') {
      const end = s.indexOf('>', this.at);
      const hex = s.slice(this.at + 1, end < 0 ? s.length : end).replace(/[^0-9a-f]/gi, '');
      this.at = end < 0 ? s.length : end + 1;
      let out = '';
      for (let i = 0; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2).padEnd(2, '0'), 16));
      return { text: out };
    }
    if (ch === '[') {
      this.at++;
      const list: Value[] = [];
      for (let value = this.next(inFile); value !== undefined; value = this.next(inFile)) list.push(value);
      if (s[this.at] === ']') this.at++;
      return list;
    }
    if (ch === ']' || ch === '>') return undefined;
    if (ch === ')' || ch === '{' || ch === '}') {
      this.at++;
      return { op: ch };
    }
    const from = this.at;
    while (this.at < s.length && !ENDS.includes(s[this.at])) this.at++;
    const word = s.slice(from, this.at);
    if (/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(word)) {
      if (inFile && /^\d+$/.test(word)) {
        const ref = /^\s+\d+\s+R(?![A-Za-z])/.exec(s.slice(this.at, this.at + 24));
        if (ref) {
          this.at += ref[0].length;
          return { ref: Number(word) };
        }
      }
      return Number(word);
    }
    return word === 'true' ? true : word === 'false' ? false : word === 'null' ? null : { op: word };
  }
  private words(): string {
    const { s } = this;
    const out: string[] = [];
    let deep = 1;
    for (this.at++; this.at < s.length; this.at++) {
      const ch = s[this.at];
      if (ch === '\\') {
        const next = s[++this.at];
        const octal = /^[0-7]{1,3}/.exec(s.slice(this.at, this.at + 3))?.[0];
        if (octal) {
          out.push(String.fromCharCode(parseInt(octal, 8) & 255));
          this.at += octal.length - 1;
        } else if (next === '\r' && s[this.at + 1] === '\n') this.at++;
        else if (next !== '\n' && next !== '\r') out.push(({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' } as Record<string, string>)[next] ?? next ?? '');
        continue;
      }
      if (ch === '(') deep++;
      else if (ch === ')' && --deep === 0) {
        this.at++;
        break;
      }
      out.push(ch);
    }
    return out.join('');
  }
}

/** The file's objects, wherever they are: said where they begin, or found by looking for them, as a damaged file needs. */
class Pdf {
  private readonly objects = new Map<number, Value>();
  private readonly bytes: Uint8Array;
  private readonly s: string;
  locked = false;
  root: Dict | null = null;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
    this.s = latin(bytes);
    const { s } = this;
    const begins = /(?:^|[^\d])(\d{1,10})\s+\d{1,5}\s+obj\b/g;
    for (let hit = begins.exec(s); hit; hit = begins.exec(s)) {
      const reader = new Reader(s, begins.lastIndex);
      const value = reader.next(true);
      if (value === undefined) continue;
      const begun = isDict(value) ? /^\s*stream(\r\n|\n|\r)/.exec(s.slice(reader.at, reader.at + 32)) : null;
      if (begun && isDict(value)) {
        const from = reader.at + begun[0].length;
        const long = value.dict.Length;
        let to = typeof long === 'number' ? from + long : -1;
        if (to < 0 || !/^\s*endstream/.test(s.slice(to, to + 20))) to = s.indexOf('endstream', from);
        if (to < 0) to = s.length;
        this.objects.set(Number(hit[1]), { dict: value.dict, from, to });
        begins.lastIndex = to;
      } else {
        this.objects.set(Number(hit[1]), value);
        begins.lastIndex = Math.max(begins.lastIndex, reader.at);
      }
    }
    for (const at of placesOf(s, 'trailer')) this.head(new Reader(s, at + 7).next(true));
    for (const value of [...this.objects.values()]) if (isStream(value) && isName(value.dict.Type) && value.dict.Type.name === 'XRef') this.head(value);
    if (this.locked) return;
    for (const value of [...this.objects.values()]) if (isStream(value) && isName(value.dict.Type) && value.dict.Type.name === 'ObjStm') this.unpack(value);
    if (!this.root) for (const value of this.objects.values()) if (isDict(value) && isName(value.dict.Type) && value.dict.Type.name === 'Catalog') this.root = value.dict;
  }
  private head(value: Value | undefined): void {
    if (!isDict(value)) return;
    if (value.dict.Encrypt) this.locked = true;
    if (isRef(value.dict.Root)) this.wanted = value.dict.Root;
  }
  private wanted: Ref | null = null;
  private unpack(stream: Stream): void {
    const s = latin(this.open(stream));
    const [many, first] = [Number(this.at(stream.dict.N)), Number(this.at(stream.dict.First))];
    const reader = new Reader(s);
    const places: [number, number][] = [];
    for (let i = 0; i < many; i++) {
      const [n, at] = [reader.next(false), reader.next(false)];
      if (typeof n !== 'number' || typeof at !== 'number') break;
      places.push([n, at]);
    }
    for (const [n, at] of places) {
      if (this.objects.has(n)) continue;
      const value = new Reader(s, first + at).next(true);
      if (value !== undefined) this.objects.set(n, value);
    }
  }
  at(value: Value | undefined): Value | undefined {
    for (let i = 0; i < 8 && isRef(value); i++) value = this.objects.get(value.ref);
    return value;
  }
  dict(value: Value | undefined): Dict {
    const found = this.at(value);
    return isDict(found) ? found.dict : {};
  }
  catalog(): Dict {
    const root = this.dict(this.wanted ?? undefined);
    return Object.keys(root).length ? root : (this.root ?? {});
  }
  open(stream: Stream): Uint8Array {
    let bytes = this.bytes.subarray(stream.from, stream.to);
    const list = (value: Value | undefined): (Value | undefined)[] => {
      const found = this.at(value);
      return Array.isArray(found) ? found.map((one) => this.at(one)) : found === undefined ? [] : [found];
    };
    const hows = list(stream.dict.Filter ?? stream.dict.F);
    const abouts = list(stream.dict.DecodeParms ?? stream.dict.DP);
    hows.forEach((how, i) => {
      const name = isName(how) ? how.name : '';
      if (name === 'FlateDecode' || name === 'Fl') bytes = unpredict(inflated(bytes), this.dict(abouts[i]));
      else if (name === 'ASCII85Decode' || name === 'A85') bytes = from85(bytes);
      else if (name === 'ASCIIHexDecode' || name === 'AHx') bytes = Uint8Array.from((latin(bytes).split('>')[0].replace(/[^0-9a-f]/gi, '').match(/../g) ?? []).map((hex) => parseInt(hex, 16)));
      else bytes = new Uint8Array(0); // pictures, and ways nobody writes words in anymore
    });
    return bytes;
  }
  /** The pages in their order, each with what it has from the ones above it. */
  pages(): Dict[] {
    const out: Dict[] = [];
    const seen = new Set<Dict>();
    const walk = (value: Value | undefined, above: Dict) => {
      const node = this.dict(value);
      if (seen.has(node) || out.length >= PAGES) return;
      seen.add(node);
      const own = { ...node, Resources: node.Resources ?? above.Resources ?? null };
      const kids = this.at(node.Kids);
      if (Array.isArray(kids)) for (const kid of kids) walk(kid, own);
      else if (node.Contents) out.push(own);
    };
    walk(this.catalog().Pages, {});
    if (!out.length) for (const value of this.objects.values()) if (isDict(value) && isName(value.dict.Type) && value.dict.Type.name === 'Page') out.push(value.dict);
    return out;
  }
}

function placesOf(s: string, word: string): number[] {
  const out: number[] = [];
  for (let at = s.indexOf(word); at >= 0; at = s.indexOf(word, at + word.length)) out.push(at);
  return out;
}

/** What a damaged end cuts off is lost, what came before it isn't. */
function inflated(bytes: Uint8Array): Uint8Array {
  const zlib = (bytes[0] & 15) === 8 && ((bytes[0] << 8) | bytes[1]) % 31 === 0;
  const raw = zlib ? bytes.subarray(2) : bytes;
  try {
    return inflateSync(raw);
  } catch {
    const parts: Uint8Array[] = [];
    try {
      const inflate = new Inflate((chunk) => parts.push(chunk));
      for (let i = 0; i < raw.length; i += 1024) inflate.push(raw.subarray(i, i + 1024), false);
    } catch {
      // the rest is damaged
    }
    const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    parts.reduce((at, part) => (out.set(part, at), at + part.length), 0);
    return out;
  }
}

function unpredict(bytes: Uint8Array, how: Dict): Uint8Array {
  if (typeof how.Predictor !== 'number' || how.Predictor < 10) return bytes;
  const wide = (typeof how.Columns === 'number' ? how.Columns : 1) * (typeof how.Colors === 'number' ? how.Colors : 1);
  const rows = Math.floor(bytes.length / (wide + 1));
  const out = new Uint8Array(rows * wide);
  for (let r = 0; r < rows; r++) {
    const kind = bytes[r * (wide + 1)];
    for (let i = 0; i < wide; i++) {
      const [left, up, corner] = [i ? out[r * wide + i - 1] : 0, r ? out[(r - 1) * wide + i] : 0, i && r ? out[(r - 1) * wide + i - 1] : 0];
      const p = left + up - corner;
      const near = Math.abs(p - left) <= Math.abs(p - up) && Math.abs(p - left) <= Math.abs(p - corner) ? left : Math.abs(p - up) <= Math.abs(p - corner) ? up : corner;
      out[r * wide + i] = bytes[r * (wide + 1) + 1 + i] + [0, left, up, (left + up) >> 1, near][kind];
    }
  }
  return out;
}

function from85(bytes: Uint8Array): Uint8Array {
  const out: number[] = [];
  let group: number[] = [];
  const close = (count: number) => {
    const n = group.reduce((sum, digit) => sum * 85 + digit, 0);
    for (let i = 0; i < count; i++) out.push(Math.floor(n / 256 ** (3 - i)) % 256);
    group = [];
  };
  for (const byte of bytes) {
    if (byte === 126) break;
    if (byte === 122 && !group.length) out.push(0, 0, 0, 0);
    else if (byte >= 33 && byte <= 117 && group.push(byte - 33) === 5) close(4);
  }
  if (group.length > 1) {
    const count = group.length - 1;
    while (group.length < 5) group.push(84);
    close(count);
  }
  return new Uint8Array(out);
}

// ---------- letters ----------

/** What the letters from 128 on are in the way Windows writes, and Apple's. */
const WINDOWS = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•\u2013\u2014˜™š›œ\u009džŸ';
const APPLE = 'ÄÅÇÉÑÖÜáàâäãåçéèêëíìîïñóòôöõúùûü†°¢£§•¶ß®©™´¨≠ÆØ∞±≤≥¥µ∂∑∏π∫ªºΩæø¿¡¬√ƒ≈∆«»…\u00a0ÀÃÕŒœ\u2013\u2014“”‘’÷◊ÿŸ⁄€‹›ﬁﬂ‡·‚„‰ÂÊÁËÈÍÎÏÌÓÔ\uf8ffÒÚÛÙıˆ˜¯˘˙˚¸˝˛ˇ';
const NAMED: Record<string, string> = {
  space: ' ', nbspace: ' ', period: '.', comma: ',', colon: ':', semicolon: ';', hyphen: '-', minus: '-', endash: '\u2013', emdash: '\u2014', parenleft: '(', parenright: ')', bracketleft: '[', bracketright: ']', slash: '/', backslash: '\\', underscore: '_', exclam: '!', question: '?', quotesingle: "'", quotedbl: '"', quoteright: '’', quoteleft: '‘', quotedblleft: '“', quotedblright: '”', ampersand: '&', percent: '%', dollar: '$', numbersign: '#', asterisk: '*', plus: '+', equal: '=', less: '<', greater: '>', at: '@', bullet: '•', ellipsis: '…', Euro: '€', sterling: '£', yen: '¥', degree: '°', section: '§', fi: 'fi', fl: 'fl', ff: 'ff', ffi: 'ffi', ffl: 'ffl', germandbls: 'ß', ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', oslash: 'ø', Oslash: 'Ø', aring: 'å', Aring: 'Å', dotlessi: 'ı', bar: '|', tilde: '~',
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
};
const OVER: Record<string, string> = { acute: '\u0301', grave: '\u0300', circumflex: '\u0302', dieresis: '\u0308', tilde: '\u0303', cedilla: '\u0327', caron: '\u030c', ring: '\u030a', macron: '\u0304', ogonek: '\u0328', breve: '\u0306', dotaccent: '\u0307', hungarumlaut: '\u030b' };
/** A letter by the name a font gives it: "eacute", "uni0416", "a". */
function letterOf(name: string): string {
  if (Object.hasOwn(NAMED, name)) return NAMED[name];
  if (/^[a-z]+(?:_[a-z]+)+$/i.test(name)) return name.split('_').map(letterOf).join(''); // "f_i", two letters drawn as one
  if (/^[A-Za-z]$/.test(name)) return name;
  const code = /^(?:uni|u)([0-9A-F]{4,6})/.exec(name)?.[1];
  if (code) return String.fromCodePoint(Math.min(0x10ffff, parseInt(code, 16)));
  const [, letter, mark] = /^([A-Za-z])([a-z]+)$/.exec(name) ?? [];
  return mark && Object.hasOwn(OVER, mark) ? `${letter}${OVER[mark]}`.normalize('NFC') : '';
}

type Font = { wide: 1 | 2; letter: (code: number) => string; width: (code: number) => number };

function mapOf(cmap: string): { map: Map<number, string>; wide: 1 | 2 } {
  const map = new Map<number, string>();
  const number = (hex: string) => parseInt(hex.replace(/\s/g, ''), 16);
  const words = (hex: string) => (hex.replace(/\s/g, '').match(/.{1,4}/g) ?? []).map((four) => String.fromCharCode(parseInt(four, 16))).join('');
  let long = 0;
  for (const [, block] of cmap.matchAll(/begincodespacerange([\s\S]*?)endcodespacerange/g)) for (const [, from] of block.matchAll(/<([^>]*)>\s*<[^>]*>/g)) long = Math.max(long, from.replace(/\s/g, '').length);
  for (const [, block] of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const [, code, to] of block.matchAll(/<([^>]*)>\s*<([^>]*)>/g)) map.set(number(code), words(to));
  for (const [, block] of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const [, a, b, to, list] of block.matchAll(/<([^>]*)>\s*<([^>]*)>\s*(?:<([^>]*)>|\[([^\]]*)\])/g)) {
      const [from, until] = [number(a), Math.min(number(b), number(a) + 65_535)];
      const each = list ? [...list.matchAll(/<([^>]*)>/g)].map(([, one]) => words(one)) : null;
      const start = to ? words(to) : '';
      for (let code = from; code <= until; code++) map.set(code, each ? (each[code - from] ?? '') : `${start.slice(0, -1)}${String.fromCharCode(start.charCodeAt(start.length - 1) + code - from)}`);
    }
  }
  return { map, wide: long > 2 ? 2 : 1 };
}

function fontOf(pdf: Pdf, dict: Dict): Font {
  const told = pdf.at(dict.ToUnicode);
  const cmap = isStream(told) ? mapOf(latin(pdf.open(told))) : null;
  const composite = isName(dict.Subtype) && dict.Subtype.name === 'Type0';
  const widths = new Map<number, number>();
  if (composite) {
    const kids = pdf.at(dict.DescendantFonts);
    const under = pdf.dict(Array.isArray(kids) ? kids[0] : undefined);
    const usual = pdf.at(under.DW);
    const list = pdf.at(under.W);
    if (Array.isArray(list)) {
      for (let i = 0; i < list.length; ) {
        const [from, next] = [Number(pdf.at(list[i])), pdf.at(list[i + 1])];
        if (Array.isArray(next)) {
          next.forEach((one, n) => widths.set(from + n, Number(pdf.at(one))));
          i += 2;
        } else {
          for (let code = from; code <= Math.min(Number(next), from + 65_535); code++) widths.set(code, Number(pdf.at(list[i + 2])));
          i += 3;
        }
      }
    }
    return { wide: 2, letter: (code) => cmap?.map.get(code) ?? '', width: (code) => widths.get(code) ?? (typeof usual === 'number' ? usual : 1000) };
  }
  const list = pdf.at(dict.Widths);
  const first = Number(pdf.at(dict.FirstChar) ?? 0);
  if (Array.isArray(list)) list.forEach((one, n) => widths.set(first + n, Number(pdf.at(one))));
  const encoding = pdf.at(dict.Encoding);
  const base = isName(encoding) ? encoding.name : isDict(encoding) && isName(encoding.dict.BaseEncoding) ? encoding.dict.BaseEncoding.name : '';
  const own = new Map<number, string>();
  const changes = isDict(encoding) ? pdf.at(encoding.dict.Differences) : null;
  if (Array.isArray(changes)) {
    let code = 0;
    for (const one of changes) {
      if (typeof one === 'number') code = one;
      else if (isName(one)) own.set(code++, letterOf(one.name));
    }
  }
  const scale = isName(dict.Subtype) && dict.Subtype.name === 'Type3' ? 1000 * Math.abs(Number((pdf.at(dict.FontMatrix) as Value[] | undefined)?.[0] ?? 0.001)) : 1;
  const plain = (code: number) => (code < 32 ? '' : code < 128 ? String.fromCharCode(code) : base === 'MacRomanEncoding' ? (APPLE[code - 128] ?? '') : code < 160 ? WINDOWS[code - 128] : String.fromCharCode(code));
  return { wide: 1, letter: (code) => cmap?.map.get(code) ?? own.get(code) ?? plain(code), width: (code) => (widths.get(code) ?? 500) * scale };
}

// ---------- pages ----------

type Grid = [number, number, number, number, number, number];
const times = (a: Grid, b: Grid): Grid => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
type Piece = { x: number; y: number; end: number; size: number; text: string };

function piecesOf(pdf: Pdf, content: string, resources: Dict, start: Grid, fonts: Map<Dict, Font>, out: Piece[], deep: number): void {
  const reader = new Reader(content);
  let [grid, saved]: [Grid, { grid: Grid; font: Font | null; size: number }[]] = [start, []];
  let [line, here]: [Grid, Grid] = [
    [1, 0, 0, 1, 0, 0],
    [1, 0, 0, 1, 0, 0],
  ];
  let font: Font | null = null;
  let [size, lead, apart, gap, stretch, rise] = [1, 0, 0, 0, 1, 0];
  let held: Value[] = [];
  const n = (i: number) => (typeof held[i] === 'number' ? held[i] : 0);
  const move = (x: number, y: number) => {
    line = times([1, 0, 0, 1, x, y], line);
    here = line;
  };
  const show = (codes: string) => {
    if (!font) return;
    const from = times([size * stretch, 0, 0, size, 0, rise], times(here, grid));
    let [text, along] = ['', 0];
    for (let i = 0; i + font.wide <= codes.length; i += font.wide) {
      const code = font.wide === 2 ? (codes.charCodeAt(i) << 8) | codes.charCodeAt(i + 1) : codes.charCodeAt(i);
      text += font.letter(code);
      along += ((font.width(code) / 1000) * size + apart + (font.wide === 1 && code === 32 ? gap : 0)) * stretch;
    }
    here = times([1, 0, 0, 1, along, 0], here);
    const to = times(here, grid);
    if (text) out.push({ x: from[4], y: from[5], end: to[4], size: Math.hypot(from[2], from[3]) || 1, text });
  };
  for (;;) {
    const value = reader.next(false);
    if (value === undefined) {
      if (reader.at >= content.length) break;
      reader.at++; // a mark that closes nothing
      continue;
    }
    if (typeof value !== 'object' || value === null || !('op' in value)) {
      if (held.push(value) > 64) held = held.slice(-32);
      continue;
    }
    const last = held[held.length - 1];
    switch (value.op) {
      case 'q': saved.push({ grid, font, size }); break;
      case 'Q': ({ grid, font, size } = saved.pop() ?? { grid, font, size }); break;
      case 'cm': grid = times([n(0), n(1), n(2), n(3), n(4), n(5)], grid); break;
      case 'BT': line = here = [1, 0, 0, 1, 0, 0]; break;
      case 'Tm': line = here = [n(0), n(1), n(2), n(3), n(4), n(5)]; break;
      case 'Td': move(n(0), n(1)); break;
      case 'TD': lead = -n(1); move(n(0), n(1)); break;
      case 'T*': move(0, -lead); break;
      case 'TL': lead = n(0); break;
      case 'Tc': apart = n(0); break;
      case 'Tw': gap = n(0); break;
      case 'Tz': stretch = n(0) / 100; break;
      case 'Ts': rise = n(0); break;
      case 'Tf': {
        size = n(1);
        const dict = isName(held[0]) ? pdf.dict(pdf.dict(resources.Font)[held[0].name]) : {};
        font = fonts.get(dict) ?? fontOf(pdf, dict);
        fonts.set(dict, font);
        break;
      }
      case 'Tj': if (isText(last)) show(last.text); break;
      case "'": move(0, -lead); if (isText(last)) show(last.text); break;
      case '"': [gap, apart] = [n(0), n(1)]; move(0, -lead); if (isText(last)) show(last.text); break;
      case 'TJ':
        if (Array.isArray(last)) for (const one of last) {
          if (isText(one)) show(one.text);
          else if (typeof one === 'number') here = times([1, 0, 0, 1, (-one / 1000) * size * stretch, 0], here);
        }
        break;
      case 'Do': {
        const form = isName(last) ? pdf.at(pdf.dict(resources.XObject)[last.name]) : undefined;
        if (deep < 4 && isStream(form) && isName(form.dict.Subtype) && form.dict.Subtype.name === 'Form') {
          const matrix = pdf.at(form.dict.Matrix);
          const own = Array.isArray(matrix) && matrix.length === 6 ? (matrix.map(Number) as Grid) : ([1, 0, 0, 1, 0, 0] as Grid);
          piecesOf(pdf, latin(pdf.open(form)), form.dict.Resources ? pdf.dict(form.dict.Resources) : resources, times(own, grid), fonts, out, deep + 1);
        }
        break;
      }
      case 'BI': { // a picture inside the page
        const end = /\sEI(?=\s)/g;
        end.lastIndex = reader.at;
        reader.at = end.exec(content) ? end.lastIndex : content.length;
        break;
      }
    }
    held = [];
  }
}

/** What stands at one height is a line, from left to right, with a space where there is one to see. */
function linesOf(pieces: Piece[]): string[] {
  const rows: { y: number; size: number; pieces: Piece[] }[] = [];
  let row: (typeof rows)[number] | undefined;
  for (const piece of pieces) {
    if (!row || Math.abs(row.y - piece.y) > Math.max(1, Math.min(row.size, piece.size) * 0.4)) {
      row = rows.find((one) => Math.abs(one.y - piece.y) <= Math.max(1, Math.min(one.size, piece.size) * 0.4));
      if (!row) rows.push((row = { y: piece.y, size: piece.size, pieces: [] }));
    }
    row.pieces.push(piece);
  }
  return rows.sort((a, b) => b.y - a.y).map(({ pieces: all }) => {
    let [text, end] = ['', NaN];
    for (const piece of all.sort((a, b) => a.x - b.x)) {
      const space = piece.x - end;
      if (text && space > piece.size * 1.5) text += '  ';
      else if (text && space > piece.size * 0.15 && !/\s$/.test(text) && !/^\s/.test(piece.text)) text += ' ';
      text += piece.text;
      end = Math.max(piece.end, piece.x);
    }
    return text.trim();
  });
}

/** The words of a PDF, a line for each of its lines and an empty one between pages. */
export function readableText(bytes: Uint8Array): PdfText {
  const pdf = new Pdf(bytes);
  if (pdf.locked) return { text: '', locked: true, pages: 0 };
  const fonts = new Map<Dict, Font>();
  const out: string[] = [];
  let letters = 0;
  const pages = pdf.pages();
  for (const page of pages) {
    const found = pdf.at(page.Contents);
    const streams = (Array.isArray(found) ? found.map((one) => pdf.at(one)) : [found]).filter(isStream);
    const pieces: Piece[] = [];
    try {
      piecesOf(pdf, streams.map((one) => latin(pdf.open(one))).join('\n'), pdf.dict(page.Resources), [1, 0, 0, 1, 0, 0], fonts, pieces, 0);
    } catch {
      // a page that can't be read doesn't keep the others out
    }
    for (const line of linesOf(pieces)) {
      out.push(line);
      letters += line.length;
    }
    out.push('');
    if (letters > LETTERS) break;
  }
  return { text: out.join('\n'), locked: false, pages: pages.length };
}
