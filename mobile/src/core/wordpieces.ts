// How the small checker on the phone (core/smallcheck.ts) reads a text: as numbers of pieces of words. The pieces and how likely each one is
// come from the model's own list (assets/words.bin, made by scripts/make_words.py); this cuts a text the way the model was taught with: of all
// the ways to cut a word into pieces of the list, the likeliest.
//
// Phone only, so there is no Python twin.

export type WordPieces = { cut: (text: string) => number[]; size: number };

/** Begins a text, ends one, and stands for letters the list doesn't have. */
export const START = 0;
export const END = 2;
export const UNKNOWN = 3;
/** Stands before a word, for the space. */
const SPACE = '\u2581';
/** How much less likely than the rarest piece a letter is that the list doesn't have. */
const UNLIKELY = 10;
/** Letters that take no room, such as the one that joins two emoji: the model was taught with a space there. */
const UNSEEN = /[\u200b-\u200f]/gu;
/** How many words are kept cut. */
const KEPT = 20000;

/** The list as it lies in the file: how many pieces (4 bytes), how likely each is (4 bytes each), then the pieces, one a line. */
export function wordPiecesFrom(file: Uint8Array): WordPieces {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const size = view.getUint32(0, true);
  const likely = Float64Array.from({ length: size }, (_, i) => view.getFloat32(4 + i * 4, true));
  const pieces = new TextDecoder().decode(file.subarray(4 + size * 4)).split('\n');
  const number = new Map<string, number>();
  let longest = 1;
  let rarest = 0;
  for (let i = UNKNOWN + 1; i < size; i++) {
    number.set(pieces[i], i);
    longest = Math.max(longest, pieces[i].length);
    rarest = Math.min(rarest, likely[i]);
  }
  const unknown = rarest - UNLIKELY;
  const known = new Map<string, number[]>();

  const word = (text: string): number[] => {
    const before = known.get(text);
    if (before) return before;
    // best[i]: how likely the likeliest way to cut the first i letters is; from[i] and by[i]: where its last piece begins, and which it is
    const best = new Float64Array(text.length + 1).fill(-Infinity);
    const from = new Int32Array(text.length + 1).fill(-1);
    const by = new Int32Array(text.length + 1);
    best[0] = 0;
    for (let at = 0; at < text.length; ) {
      const letter = text.codePointAt(at)! > 0xffff ? 2 : 1;
      let alone = false;
      for (let to = at + letter; to <= text.length && to - at <= longest; to++) {
        const piece = number.get(text.slice(at, to));
        if (piece === undefined) continue;
        if (to === at + letter) alone = true;
        const how = best[at] + likely[piece];
        if (from[to] < 0 || how > best[to]) [best[to], from[to], by[to]] = [how, at, piece];
      }
      const to = at + letter;
      if (!alone && (from[to] < 0 || best[at] + unknown > best[to])) [best[to], from[to], by[to]] = [best[at] + unknown, at, UNKNOWN];
      at = to;
    }
    const out: number[] = [];
    // unknown letters one after another are one unknown
    for (let to = text.length; to > 0; to = from[to]) if (by[to] !== UNKNOWN || out[out.length - 1] !== UNKNOWN) out.push(by[to]);
    out.reverse();
    if (known.size >= KEPT) known.clear();
    known.set(text, out);
    return out;
  };
  return { size, cut: (text) => text.replace(UNSEEN, ' ').normalize('NFKC').split(/\s+/u).filter(Boolean).flatMap((one) => word(SPACE + one)) };
}

/** A question with a line, the way the model takes them. A line that is too long is cut at its end. */
export function asPair(pieces: WordPieces, question: string, line: string, most = 256): number[] {
  const asked = pieces.cut(question).slice(0, 64);
  return [START, ...asked, END, END, ...pieces.cut(line).slice(0, most - 4 - asked.length), END];
}
