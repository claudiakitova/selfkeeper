// The town list ships as a gzip file (assets/towns.tsv.gz) and the shortcut as Apple's signed one
// (assets/shortcut/bring.shortcut), so Metro has to treat both as assets.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('gz', 'shortcut');

module.exports = config;
