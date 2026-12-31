// Every match of a pattern in a text, with its named groups. On a phone (Hermes) matchAll gives a match without its `groups`, and exec gives
// it with them, so a rule that reads a match by name asks here. `pattern` has the "g" flag. Phone-only.

export function everyMatch(pattern: RegExp, text: string): RegExpExecArray[] {
  const out: RegExpExecArray[] = [];
  const read = new RegExp(pattern.source, pattern.flags); // its own place in the text: the pattern may be in use around this
  for (let found = read.exec(text); found; found = read.exec(text)) {
    out.push(found);
    if (!found[0]) read.lastIndex += 1;
  }
  return out;
}
