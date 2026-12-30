// What the build needs for the small model that checks an answer (modules/small-model) and git doesn't have, because it is too big:
//   the model itself, the same file for iPhone and Android
//   Microsoft's engine for iPhone, ONNX Runtime: its framework and its headers. (Android gets the same version from Maven: build.gradle.)
// Each is one version from one address and is checked before it is used. This runs on the computer that builds the app, never on a phone.
const { Buffer } = require('buffer');
const { execFileSync } = require('child_process');
const { createHash } = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

/** mmarco-mMiniLMv2-L12-H384-v1 (Apache License 2.0), cut to the pieces of words in Latin and Cyrillic letters. */
const MODEL = {
  name: 'small-check.onnx',
  url: 'https://github.com/claudiakitova/selfkeeper/releases/download/small-check-1/small-check.onnx',
  sha256: 'd703587185f04f81c1fcba58ce91294fd6313c20966ec7f139021c8708e06bd8',
};
/** ONNX Runtime (MIT License). A new version is changed here, in ios/SmallModel.podspec and in android/build.gradle. */
const ENGINE = {
  name: 'ONNX Runtime 1.24.3',
  url: 'https://api.nuget.org/v3-flatcontainer/microsoft.ml.onnxruntime/1.24.3/microsoft.ml.onnxruntime.1.24.3.nupkg',
  sha512: '6eb8cc89cf4a516dd79c69479437dcd8ce9132a508dd8933a7aa6e823f8b7a274dd3c1b258fa97506812c9193851d27ab44332f7e8b40251ea57034d91d0b29c',
};
const PLACES = { ios: ['ios'], android: ['android', 'src', 'main', 'assets'] };

const sum = (kind, bytes) => createHash(kind).update(bytes).digest('hex');
const isRight = (file, sha256) => fs.existsSync(file) && sum('sha256', fs.readFileSync(file)) === sha256;

/** What is at an address, tried three times: a server that is busy for a moment doesn't end the build. */
async function download(url) {
  for (let again = 2; ; again--) {
    try {
      const reply = await fetch(url, { signal: AbortSignal.timeout(600_000) });
      if (reply.ok) return Buffer.from(await reply.arrayBuffer());
      if (again === 0 || reply.status < 500) throw Object.assign(new Error(`the server answered ${reply.status}`), { last: true });
    } catch (error) {
      if (again === 0 || error.last) throw error;
    }
    await new Promise((done) => setTimeout(done, 5000));
  }
}

/** A file from its address, only if it is the very one that is expected. */
async function checked({ name, url, ...sums }, get) {
  let bytes;
  try {
    bytes = await get(url);
  } catch (error) {
    throw new Error(`The build needs ${name}, and it can't be had from ${url}: ${error.message}`);
  }
  const [kind, expected] = Object.entries(sums)[0];
  const got = sum(kind, bytes);
  if (got !== expected) throw new Error(`${name} from ${url} is not the file this app was tested with. Its ${kind} is ${got}, and ${expected} is expected.`);
  return bytes;
}

/** Puts the model where the build of `platform` looks for it: from the other platform's folder when it is there, or from its address. */
async function putModel(folder, platform, get, model) {
  const at = (one) => path.join(folder, ...PLACES[one], model.name);
  const file = at(platform);
  if (isRight(file, model.sha256)) return;
  const near = Object.keys(PLACES).map(at).find((other) => other !== file && isRight(other, model.sha256));
  const bytes = near ? fs.readFileSync(near) : await checked(model, get);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}

function unpack(zip, into, only = []) {
  try {
    execFileSync('unzip', ['-q', '-o', zip, ...only, '-d', into], { stdio: 'pipe' });
  } catch (error) {
    throw new Error(error.code === 'ENOENT' ? 'The build needs the program "unzip", and this computer has none.' : `${path.basename(zip)} can't be unpacked: ${error.stderr || error.message}`);
  }
}

/** Puts the engine's framework and headers into ios/. `ort/from.txt` says which package they are from, and is written last. */
async function putEngine(folder, get, engine) {
  const ios = path.join(folder, 'ios');
  const [framework, headers] = [path.join(ios, 'onnxruntime.xcframework'), path.join(ios, 'ort')];
  const from = path.join(headers, 'from.txt');
  if (fs.existsSync(path.join(framework, 'Info.plist')) && fs.existsSync(from) && fs.readFileSync(from, 'utf8') === engine.sha512) return;
  const bytes = await checked(engine, get);
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'small-model-'));
  try {
    const [zip, inside] = [path.join(work, 'engine.zip'), path.join(work, 'runtimes', 'ios', 'native', 'onnxruntime.xcframework.zip')];
    fs.writeFileSync(zip, bytes);
    unpack(zip, work, ['runtimes/ios/native/onnxruntime.xcframework.zip', 'build/native/include/*.h']);
    unpack(inside, path.join(work, 'framework'));
    for (const old of [framework, headers]) fs.rmSync(old, { recursive: true, force: true });
    // as it is, with the links a framework may have inside
    fs.cpSync(path.join(work, 'framework', 'onnxruntime.xcframework'), framework, { recursive: true, verbatimSymlinks: true });
    fs.cpSync(path.join(work, 'build', 'native', 'include'), headers, { recursive: true });
    for (const needed of [path.join(framework, 'Info.plist'), path.join(headers, 'onnxruntime_cxx_api.h')]) if (!fs.existsSync(needed)) throw new Error(`${engine.name} came without ${path.basename(needed)}.`);
    fs.writeFileSync(from, engine.sha512);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

/** All that the build of `platform` needs in the folder of the module. What is there already and right is not fetched again. */
async function filesFor(platform, folder, { get = download, model = MODEL, engine = ENGINE } = {}) {
  await putModel(folder, platform, get, model);
  if (platform === 'ios') await putEngine(folder, get, engine);
}

module.exports = { filesFor, MODEL, ENGINE };
