// A quick look at a text before the patterns for passwords, codes and cards (secret.ts). Those take a phone a third of a millisecond a
// message, and one question can ask it of thirty thousand. Every one of them needs a word like "password", four digits close together, a
// long run of letters with a digit or a sign in it, "=", or a link: a text with none of these holds no secret. It reads each letter once,
// and in doubt it says yes, for then the patterns decide.
//
// Phone only, so there is no Python twin.

/** How the words of secret.ts begin, in small letters. A word there with another beginning belongs here too (tests/maysecret.test.ts). */
const BEGINNINGS = ['pass', 'pasw', 'pw', 'psw', 'pin ', 'cvv', 'cvc', 'code', 'wifi', 'wi-f', 'contrase', 'kennw', 'senha', 'парол', 'порол', 'праол', 'пас', 'пин', 'код', 'вай', 'гасло'];
const BY_LETTER: (string[] | null)[] = Array.from({ length: 0x500 }, () => null);
for (const one of BEGINNINGS) (BY_LETTER[one.charCodeAt(0)] ??= []).push(one);

/** In small letters, and the wider space between two messages (ask.ts: NEXT) as a space. */
const small = (c: number): number => (c > 64 && c < 91 ? c + 32 : c > 0x40f && c < 0x430 ? c + 32 : c === 0x2002 ? 32 : c);
const begins = (text: string, at: number, word: string): boolean => {
  for (let i = 1; i < word.length; i++) if (small(text.charCodeAt(at + i)) !== word.charCodeAt(i)) return false;
  return true;
};
/** ş and ł, of a Turkish and a Polish password, and the signs that a pattern takes for an s, a k and some Russian letters. */
const isRare = (c: number): boolean => c === 0x15e || c === 0x15f || c === 0x141 || c === 0x142 || c === 0x17f || c === 0x212a || (c > 0x1c7f && c < 0x1c89);
const LONG = 10; // letters, digits, "_" and "-" in a row

export function maySecret(text: string): boolean {
  let letter = false; // a letter for certain stands before this one, so no word begins here
  let digits = 0; // that stand at most three apart
  let lastDigit = -9;
  let run = 0; // letters, digits, "_" and "-" in a row, and whether there is more in it than a word has
  let odd = false;
  let long = false;
  for (let i = 0; i < text.length; i++) {
    const typed = text.charCodeAt(i);
    // inside a word, where most of a text is
    if (letter && typed > 96 && typed < 123) {
      run += 1;
      if (run >= LONG) { if (odd) return true; long = true; }
      if (typed === 119 && begins(text, i, 'www.')) return true;
      continue;
    }
    if (letter && typed > 0x42f && typed < 0x450) { run = 0; odd = false; continue; }
    const c = small(typed);
    const digit = c > 47 && c < 58;
    if (digit) {
      digits = i - lastDigit < 4 ? digits + 1 : 1;
      if (digits > 3) return true;
      lastDigit = i;
    }
    if (c === 61 || (c === 47 && text.charCodeAt(i + 1) === 47) || (c === 119 && begins(text, i, 'www.')) || (c > 0x140 && isRare(c))) return true; // 61 is "=", 47 "/"
    const latin = c > 96 && c < 123;
    if (latin || digit || c === 95 || c === 45) {
      run += 1;
      if (!latin || (typed < 97 && run > 1)) odd = true;
      if (run >= LONG) { if (odd) return true; long = true; }
    } else { run = 0; odd = false; }
    if (!letter && c < 0x500) { const some = BY_LETTER[c]; if (some) for (const one of some) if (begins(text, i, one)) return true; }
    letter = latin || (c > 0x42f && c < 0x450) || c === 0x451;
  }
  return long && lastDigit >= 0;
}
