// A quick look for "good night, kiddo" and «привет, зайка» in a message: whether one of some words has nothing after it but a mark or the end
// of it. To take a message apart into its sentences and hold each to a list of a hundred names costs a phone half a millisecond, and a chat
// has thousands with "dear" or "love" in them, nearly all in the middle of a sentence. In doubt it says yes: between.ts looks for itself.
//
// Phone-only.

/** Letters and digits for certain, as small letters; 0 for any other sign. */
const known = (c: number): number => ((c > 96 && c < 123) || (c > 47 && c < 58) || (c > 0x42f && c < 0x450) ? c : c > 64 && c < 91 ? c + 32 : c > 0x40f && c < 0x430 ? c + 32 : c === 0x451 || c === 0x401 ? 0x435 : 0);
const isSpace = (c: number): boolean => c === 32 || c === 160 || c === 0x2002;
/** Every letter once, as greeting.ts counts them: "babyyy" is "baby". */
function squeezed(text: string, from: number, to: number): string {
  let out = '';
  let before = 0;
  for (let i = from; i < to; i++) { const c = known(text.charCodeAt(i)); if (c !== before) out += String.fromCharCode(c); before = c; }
  return out;
}

/** `last`: names, by the last word of each. `anywhere`: words that count wherever they stand. */
export function mayEndWith(last: Iterable<string>, anywhere: Iterable<string>): (text: string) => boolean {
  const [ends, all] = [new Set<string>(), new Set<string>()];
  for (const [list, into] of [[last, ends], [anywhere, all]] as const) for (const name of list) {
    let from = name.length;
    while (from > 0 && known(name.charCodeAt(from - 1))) from -= 1;
    // a name that ends with a letter this look doesn't know: then every message is looked at in full
    if (from === name.length) return () => true;
    into.add(squeezed(name, from, name.length));
  }
  return (text) => {
    for (let i = 0; i < text.length; ) {
      const c = text.charCodeAt(i);
      if (!known(c)) { if (c === 0x212a) return true; i += 1; continue; } // a sign that becomes a "k" in small letters
      let end = i + 1;
      while (end < text.length && known(text.charCodeAt(end))) end += 1;
      const word = squeezed(text, i, end);
      if (all.has(word)) return true;
      i = end;
      if (!ends.has(word)) continue;
      while (i < text.length && isSpace(text.charCodeAt(i))) i += 1;
      if (i >= text.length || !known(text.charCodeAt(i))) return true;
    }
    return false;
  };
}
