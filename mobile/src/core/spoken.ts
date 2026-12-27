// What a voice reads of a line made of several pieces. An iPhone reads a box's own label instead of what stands in it,
// so the label has to carry the words too.

/** The words inside some elements, in their order: texts, numbers, lists of them and the elements around them. */
export function wordsIn(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(wordsIn).join('');
  return typeof node === 'object' && node !== null && 'props' in node ? wordsIn((node.props as { children?: unknown }).children) : '';
}

/** "where: Tokyo, Kyoto", and only the words when they begin with the label themselves ("Period: Nov 3"). */
export function spokenFact(label: string, node: unknown): string {
  const words = wordsIn(node).trim();
  return !words ? label : words.toLowerCase().startsWith(label.toLowerCase()) ? words : `${label}: ${words}`;
}
