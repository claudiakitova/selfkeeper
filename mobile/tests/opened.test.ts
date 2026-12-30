// A release build opens a file of src when something of it is first used (metro.config.js), so the first screen doesn't wait for Ask's rules.
// A file that does something by itself while it opens has to be known here, with what opens it in time.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const mobile = fileURLToPath(new URL('..', import.meta.url));
const read = (file: string) => readFileSync(join(mobile, 'src', file), 'utf8');

test('only the files of src wait until they are used; a package opens as Expo opens it', async () => {
  const { transformer } = createRequire(import.meta.url)('../metro.config.js');
  const { transform } = await transformer.getTransformOptions([], { dev: false, hot: false, platform: 'ios' }, async () => []);
  const { blockList } = transform.inlineRequires;
  assert.equal(join(mobile, 'src', 'core', 'asked.ts') in blockList, false);
  assert.equal(join(mobile, 'node_modules', 'expo', 'src', 'Expo.ts') in blockList, true);
  assert.equal(join(mobile, 'modules', 'small-model', 'index.ts') in blockList, true);
  assert.equal(transform.experimentalImportSupport, true); // what Expo had set stays
});

test('a file that does something by itself while it opens is opened in time', () => {
  const does = readdirSync(join(mobile, 'src'), { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('core/')) // core only fills its own lists
    .filter((file) => /^(?:void |await )?[A-Za-z_$][\w$.?]*\(/m.test(read(file)));
  assert.deepEqual(does.sort(), ['data/remind.ios.ts', 'ui/LifeContext.tsx'], 'a new one needs `import "./file"` in app/_layout.tsx, or a call where it is needed');
  assert.match(read('app/_layout.tsx'), /^import '\.\.\/data\/remind';/m); // before a reminder can come
  assert.match(read('app/_layout.tsx'), /<LifeProvider>/); // LifeContext.tsx sets the clock of days before anything of mine is read
});

test('the files the first screen needs open without the search or what answers in Ask', () => {
  // values taken from another file while this one opens: the others wait
  const opensAtOnce = read('core/retold.ts').match(/^(?:export )?const [^=]+= (?:new Set\()?words\(/m);
  assert.equal(opensAtOnce, null);
});
