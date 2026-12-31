// The files of the small model that a build brings in by itself (plugins/small-model/files.js): each is checked, and a build without the right
// one stops and says which. The files here are made up; nothing is fetched.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';

import { strToU8, zipSync } from 'fflate';

const { filesFor, MODEL, ENGINE } = createRequire(import.meta.url)('../plugins/small-model/files.js');
const root = new URL('..', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const sum = (kind: string, bytes: Uint8Array) => createHash(kind).update(bytes).digest('hex');

const [IOS, ANDROID] = [join('ios', 'small-check.onnx'), join('android', 'src', 'main', 'assets', 'small-check.onnx')];
const weights = strToU8('the numbers of a model');
const zipped = (header = 'onnxruntime_cxx_api.h') => zipSync({
  'runtimes/ios/native/onnxruntime.xcframework.zip': zipSync({ 'onnxruntime.xcframework/Info.plist': strToU8('<plist/>'), 'onnxruntime.xcframework/ios-arm64/onnxruntime.framework/onnxruntime': strToU8('code') }),
  [`build/native/include/${header}`]: strToU8('// a header'),
  'runtimes/win-x64/native/onnxruntime.dll': strToU8('not for a phone'),
});
/** An empty module folder, and the two addresses with what they give. */
function build(t: TestContext, { model = weights, engine = zipped() }: { model?: Uint8Array | null; engine?: Uint8Array } = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'small-model-test-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const asked: string[] = [];
  const get = async (url: string) => {
    asked.push(url);
    const bytes = url === 'model' ? model : engine;
    if (!bytes) throw new Error('the server answered 404');
    return Buffer.from(bytes);
  };
  const what = { get, model: { name: 'small-check.onnx', url: 'model', sha256: sum('sha256', weights) }, engine: { name: 'ONNX Runtime', url: 'engine', sha512: sum('sha512', engine) } };
  return { folder, asked, what, has: (file: string) => existsSync(join(folder, file)) };
}
const noUnzip = spawnSync('unzip', ['-v']).error ? 'this computer has no unzip' : false;

test('a build gets the model and the engine once, each where the module looks for it', { skip: noUnzip }, async (t) => {
  const { folder, asked, what, has } = build(t);
  await filesFor('ios', folder, what);
  assert.deepEqual(asked, ['model', 'engine']);
  for (const file of [IOS, 'ios/onnxruntime.xcframework/Info.plist', 'ios/onnxruntime.xcframework/ios-arm64/onnxruntime.framework/onnxruntime', 'ios/ort/onnxruntime_cxx_api.h']) assert.ok(has(file), file);
  await filesFor('ios', folder, what);
  await filesFor('android', folder, what); // the same model, from the folder beside it
  assert.deepEqual(asked, ['model', 'engine']);
  assert.deepEqual(readFileSync(join(folder, ANDROID)), Buffer.from(weights));
});

test('Android needs only the model, its engine comes with Gradle', async (t) => {
  const { folder, asked, what, has } = build(t);
  await filesFor('android', folder, what);
  assert.deepEqual(asked, ['model']);
  assert.ok(has(ANDROID) && !has('ios'));
});

test('a file that is damaged or another version is never used', { skip: noUnzip }, async (t) => {
  const other = build(t, { model: strToU8('another model') });
  await assert.rejects(filesFor('android', other.folder, other.what), /small-check\.onnx from model is not the file this app was tested with\. Its sha256 is \p{ASCII_Hex_Digit}{64}/u);
  assert.ok(!other.has(ANDROID));
  const engine = build(t);
  engine.what.engine.sha512 = 'another';
  await assert.rejects(filesFor('ios', engine.folder, engine.what), /ONNX Runtime from engine is not the file/u);
  assert.ok(!engine.has('ios/onnxruntime.xcframework'));
  // one that lies there already is put right
  const old = build(t);
  await filesFor('android', old.folder, old.what);
  writeFileSync(join(old.folder, ANDROID), 'half of it');
  await filesFor('android', old.folder, old.what);
  assert.deepEqual(readFileSync(join(old.folder, ANDROID)), Buffer.from(weights));
});

test('a build that can get no file stops and says which, and from where', { skip: noUnzip }, async (t) => {
  const none = build(t, { model: null });
  await assert.rejects(filesFor('android', none.folder, none.what), /The build needs small-check\.onnx, and it can't be had from model: the server answered 404/u);
  const without = build(t, { engine: zipped('another.h') });
  await assert.rejects(filesFor('ios', without.folder, without.what), /ONNX Runtime came without onnxruntime_cxx_api\.h/u);
});

test('the addresses, the versions and the checksums belong together', () => {
  assert.match(MODEL.url, /^https:\/\/github\.com\/claudiakitova\/selfkeeper\/releases\/download\/[^/]+\/small-check\.onnx$/u);
  assert.match(MODEL.sha256, /^[0-9a-f]{64}$/u);
  assert.match(ENGINE.sha512, /^[0-9a-f]{128}$/u);
  const version = /onnxruntime-android:([\d.]+)/u.exec(read('modules/small-model/android/build.gradle'))?.[1];
  assert.equal(ENGINE.url, `https://api.nuget.org/v3-flatcontainer/microsoft.ml.onnxruntime/${version}/microsoft.ml.onnxruntime.${version}.nupkg`);
  assert.ok(read('modules/small-model/ios/SmallModel.podspec').includes(`version ${version}`));
  assert.ok(JSON.parse(read('app.json')).expo.plugins.includes('./plugins/with-small-model.js'));
  // too big for git, so git is told to leave them out
  const left = read('.gitignore').split(/\r?\n/u);
  for (const big of ['ios/small-check.onnx', 'ios/onnxruntime.xcframework/', 'ios/ort/', 'android/src/main/assets/']) assert.ok(left.includes(`/modules/small-model/${big}`), big);
});
