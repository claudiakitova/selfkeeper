// The height of a line in large text on Android. From Android 14 on, small letters grow more than large ones when somebody
// sets larger text, and a line's height counts as a large one: at 1.6 the letters of 17 become 24.6 and their line of 24
// only 29.6, so the lines sit on top of each other. On an iPhone both grow alike.
// The numbers are Android's own (FontScaleConverterFactory).

const SIZES = [8, 10, 12, 14, 18, 20, 24, 30, 100];
const GROWN: [scale: number, sizes: number[]][] = [
  [1, SIZES],
  [1.05, [8.4, 10.5, 12.6, 14.8, 18.6, 20.6, 24.4, 30, 100]],
  [1.1, [8.8, 11, 13.2, 15.6, 19.2, 21.2, 24.8, 30, 100]],
  [1.15, [9.2, 11.5, 13.8, 16.4, 19.8, 21.8, 25.2, 30, 100]],
  [1.2, [9.6, 12, 14.4, 17.2, 20.4, 22.4, 25.6, 30, 100]],
  [1.3, [10.4, 13, 15.6, 18.8, 21.6, 23.6, 26.4, 30, 100]],
  [1.5, [12, 15, 18, 22, 24, 26, 28, 30, 100]],
  [1.8, [14.4, 18, 21.6, 24.4, 27.6, 30.8, 32.8, 34.8, 100]],
  [2, [16, 20, 24, 26, 30, 34, 36, 38, 100]],
];

/** From one row of numbers to another: straight between two points, and in proportion before the first and after the last. */
function along(from: number[], to: number[], x: number): number {
  const at = from.findIndex((f) => x <= f);
  if (at === 0) return (x * to[0]) / from[0];
  if (at < 0) return (x * to[to.length - 1]) / from[from.length - 1];
  return to[at - 1] + ((to[at] - to[at - 1]) * (x - from[at - 1])) / (from[at] - from[at - 1]);
}

/** What the sizes become at this text setting, or null where everything grows alike. */
function grown(scale: number, android: number): number[] | null {
  if (android < 34 || scale < 1.03 || scale > 2) return null;
  const at = GROWN.findIndex(([s]) => scale <= s);
  const [low, small] = GROWN[at - 1];
  const [high, large] = GROWN[at];
  return small.map((s, i) => s + ((large[i] - s) * (scale - low)) / (high - low));
}

/** The line height to ask Android for, so that a line keeps the room around its letters that it has at normal size.
 * `most` is how many times their size the letters may grow at most. */
export function roomyLine(size: number, line: number, scale: number, android: number, most = Infinity): number {
  const to = grown(scale, android);
  if (!to) return line;
  const letters = Math.min(along(SIZES, to, size), size * most);
  return Math.max(line, along(to, SIZES, (letters * line) / size));
}

/** How large Android draws a size at this text setting. */
export const drawn = (size: number, scale: number, android: number): number => {
  const to = grown(scale, android);
  return to ? along(SIZES, to, size) : size * scale;
};
