// The small model for Ask (modules/small-model): its files are too big for git, so they are put in place here, when the native projects are
// made from app.json (npx expo prebuild), by hand, on GitHub and in Expo's cloud alike. See small-model/files.js.
const path = require('path');

const { withDangerousMod } = require('expo/config-plugins');

const { filesFor } = require('./small-model/files.js');

module.exports = function withSmallModel(config) {
  for (const platform of ['ios', 'android']) {
    config = withDangerousMod(config, [
      platform,
      async (c) => {
        await filesFor(platform, path.join(c.modRequest.projectRoot, 'modules', 'small-model'));
        return c;
      },
    ]);
  }
  return config;
};
