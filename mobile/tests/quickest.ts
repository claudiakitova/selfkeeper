/** How long it takes, in milliseconds: the quickest of three runs, since a busy computer slows one of them and a slow
 * function all three. */
export function quickest(run: () => unknown): number {
  const took = [1, 2, 3].map(() => {
    const at = performance.now();
    run();
    return performance.now() - at;
  });
  return Math.min(...took);
}
