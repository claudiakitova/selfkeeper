// The phones run the app on an engine of their own (Hermes), which refuses a few patterns that the computer takes: one group name used
// twice, a flag for a part of a pattern, the "v" flag. A pattern like that stops the app as it opens, and no other test here can see it.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const root = new URL('../src/', import.meta.url);
const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).map((name) => name.replaceAll('\\', '/')).filter((name) => /\.tsx?$/.test(name));

/** What the phone's engine wouldn't take in this pattern, or null. */
function refused(source: string, flags: string): string | null {
  const names = [...source.matchAll(/(?<!\\)(?:\\\\)*\(\?<([\p{L}_$][\p{L}\p{N}_$]*)>/gu)].map(([, name]) => name);
  const twice = names.find((name, n) => names.indexOf(name) !== n);
  if (twice) return `the group "${twice}" twice`;
  if (/(?<!\\)(?:\\\\)*\(\?[ims]*-?[ims]+:/.test(source)) return 'a flag for a part of it';
  return flags.includes('v') ? 'the v flag' : null;
}

test('what the phone’s engine refuses is seen', () => {
  assert.equal(refused('(?<who>a)|(?<who>b)', 'u'), 'the group "who" twice');
  assert.equal(refused('(?i:a)b', 'u'), 'a flag for a part of it');
  assert.equal(refused('a', 'v'), 'the v flag');
  assert.equal(refused('(?<who>a)|(?<what>b)(?:c)(?<!d)(?<=e)(?=f)', 'iu'), null);
});

test('every pattern written in the app', () => {
  const found: string[] = [];
  let seen = 0;
  for (const name of files) {
    const file = ts.createSourceFile(name, readFileSync(new URL(name, root), 'utf8'), ts.ScriptTarget.Latest, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const walk = (node: ts.Node): void => {
      if (ts.isRegularExpressionLiteral(node)) {
        const end = node.text.lastIndexOf('/');
        const why = refused(node.text.slice(1, end), node.text.slice(end + 1));
        seen += 1;
        if (why) found.push(`${name}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${why}`);
      }
      ts.forEachChild(node, walk);
    };
    walk(file);
  }
  assert.ok(seen > 1000, String(seen));
  assert.deepEqual(found, []);
});

test('every pattern put together as the app opens', async () => {
  const Real = globalThis.RegExp;
  const found = new Set<string>();
  let [seen, at] = [0, ''];
  const Watched = new Proxy(Real, {
    construct(real, args, target) {
      const made = Reflect.construct(real, args, target === Watched ? real : target) as RegExp;
      const why = refused(made.source, made.flags);
      seen += 1;
      if (why) found.add(`${/src\/(core\/[\w-]+\.ts:\d+)(?=:\d+\)?\n(?!.*src\/core\/words\.ts))/.exec(new Error().stack?.replaceAll('\\', '/').split('\n').slice(2).join('\n') ?? '')?.[1] ?? at}: ${why}: ${made.source.slice(0, 60)}`);
      return made;
    },
  });
  globalThis.RegExp = Watched;
  try {
    for (const name of files.filter((one) => /^core\/[\w-]+\.ts$/.test(one))) {
      at = name;
      await import(new URL(name, root).href);
    }
  } finally {
    globalThis.RegExp = Real;
  }
  assert.ok(seen > 1000, String(seen));
  assert.deepEqual([...found], []);
});
