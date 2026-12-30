// The town list ships as a gzip file (assets/towns.tsv.gz) and the shortcut as Apple's signed one
// (assets/shortcut/bring.shortcut), and the small model's word list as bytes (assets/words.bin), so Metro has to treat them as assets.
const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('gz', 'shortcut', 'bin');

// A file of src is opened when something of it is first used, not when the app starts: Ask alone has about 300 files of rules, and
// opening them takes a phone longer than showing the first screen. Only src: the packages open as Expo opens them, because some of
// them do something by themselves when they are opened. `import './file'` without a name still opens at once.
const src = path.join(__dirname, 'src') + path.sep;
const transformOptions = config.transformer.getTransformOptions;
config.transformer.getTransformOptions = async (...given) => {
  const { transform, ...rest } = await transformOptions(...given);
  return { ...rest, transform: { ...transform, inlineRequires: { blockList: new Proxy({}, { has: (_, file) => !String(file).startsWith(src) }) } } };
};

module.exports = config;
